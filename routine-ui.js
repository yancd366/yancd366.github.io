import {esc,icon} from './ui.js';
import {places} from './catalog.js';
import {sceneById} from './movement-scenes.js';
import {showFormError} from './form-layout.js';
import {routineSelection,routinePreview,routineOptions,setRoutineLink,useRoutine,preferencesFor} from './routine-links.js';

export function sceneRoutineButton(s,scene){
 const selected=preferencesFor(s,scene);
 if(!selected&&!scene.routineKey&&!routineOptions(s).length)return '';
 return '<button type="button" class="secondary full scene-routine" data-use-routine="'+esc(scene.id)+'">'+
   (selected?'<span>'+esc(selected.title)+'</span><small>'+esc(selected.kind)+' · 第 '+selected.number+' 版</small>':'从专项或模板选')+icon('chevron')+'</button>';
}
function quickChoices(preview){
 const last=routineSelection(preview,'last'),fav=routineSelection(preview,'favorite');
 if(!last.length&&!fav.length)return '';
 const button=(key,label)=>'<button type="button" class="secondary" aria-pressed="'+(key==='eligible')+'" data-routine-select="'+key+'">'+esc(label)+'</button>';
 return '<div class="routine-choices" role="group" aria-label="本次快速勾选">'+
   (last.length?button('last','上次实做 '+last.length):'')+
   (fav.length?button('favorite','我的常用 '+fav.length):'')+button('eligible','恢复默认')+'</div>'+
   '<span class="sr-only" data-routine-hint aria-live="polite"></span>';
}
export function chooseRoutine(sceneId,{getState,showModal,commit,render,navigate,toast,getRequest}){
 const initial=getState(),scene=sceneId&&sceneById(initial,sceneId),choices=routineOptions(initial);
 const title=scene?'按场景选清单':'选择本次训练';
 const options=choices.map(r=>'<option value="'+esc(r.key)+'" '+(r.key===scene?.routineKey?'selected':'')+'>'+esc(r.kind+' · '+r.title+' · 第 '+r.number+' 版')+'</option>');
 if(!choices.length&&!scene?.routineKey){toast('先建立一份专项清单或保存一份训练方案。');return;}
 const heading=scene?esc(scene.name)+' · '+esc(places[scene.place])+' · '+scene.minutes+' 分钟':esc(places[getRequest().place])+' · '+getRequest().minutes+' 分钟';
 showModal(title,'<form class="review-sheet" id="routine-form">'+
  '<p class="review-context">'+heading+'</p>'+
  (choices.length?'<label>选择来源<select name="source">'+options.join('')+'</select></label>':'<p>原清单已移除，可解除关联。</p>')+
  (scene?'<div data-link-tools></div>':'')+
  '<div data-candidate-rows></div>'+
  '<p>'+(scene?'只改本次，常用版和今日清单不变。':'本次选择不会修改原版。')+'</p>'+
  '<button type="submit" class="primary full" disabled>核对本次内容</button></form>');
 const form=document.getElementById('routine-form'),choose=form.elements.namedItem('source'),submit=form.querySelector('[type=submit]');
 let preview;
 const picked=()=>Array.from(form.querySelectorAll('[name=include]:checked:not(:disabled)'),x=>Number(x.value));
 const count=()=>{
   const selected=picked(),min=selected.reduce((n,i)=>n+(preview.rows[i].minutes||0),0);
   const short=!!preview&&min>preview.request.minutes;
   submit.textContent=short?'超过时间 · 已选 '+min+' 分钟':selected.length?'载入本次 '+selected.length+' 项'+(min?' · '+min+' 分钟':''):'请勾选可用的项目';
   submit.disabled=short||!selected.length||!!initial.draft||!!preview?.lock;
 };
 const rowBox=form.querySelector('[data-candidate-rows]');
 function refresh(){
   if(scene){
    const same=scene.routineKey&&choose?.value===scene.routineKey;
    form.querySelector('[data-link-tools]').innerHTML='<div class="review-tools">'+
     (same?'<span class="review-context">已设为场景常用</span>':choose?'<button type="button" class="secondary" data-routine-bind>设为场景常用</button>':'')+
     (scene.routineKey?'<button type="button" class="secondary" data-routine-remove>解除关联</button>':'')+'</div>';
   }
   if(!choose)return;
   try{
    preview=routinePreview(initial,sceneId,choose.value,getRequest());
    const message=initial.draft?'已有训练草稿，请先处理。':preview.lock;
    const shortcuts=message?'':quickChoices(preview);
    rowBox.innerHTML=(message?'<p class="notice error">'+esc(message)+'</p>':shortcuts||
      '<p class="review-context">'+(preview.kind==='topic'?'按清单记完成，不预填组次。':'可在开练前核对和调整。')+'</p>')+
      preview.rows.map(row=>'<label class="review-check"><input type="checkbox" name="include" value="'+row.index+'" '+
        (row.reason||message?'disabled':row.caution?'':'checked')+'><span>'+esc(row.name)+'<small>'+
        esc(row.reason||[row.favorite?'已标常用':'',row.minutes?row.minutes+' 分钟':'',row.manual&&preview.kind!=='topic'?'仅手动记录':'',row.last?'上次 '+new Date(row.last).toLocaleDateString('zh-CN'):'',row.caution].filter(Boolean).join(' · '))+
        '</small></span></label>').join('');
    count();
   }catch(e){rowBox.textContent=e.message;preview=null;submit.disabled=true;}
 }
 form.onclick=e=>{
  const preset=e.target.closest('[data-routine-select]');
  if(preset){
   if(!preview||getState()!==initial){showFormError(form,'资料已变化，请重新打开。');return;}
   const mode=preset.dataset.routineSelect;
   for(const b of form.querySelectorAll('[data-routine-select]'))b.setAttribute('aria-pressed',String(b===preset));
   const indices=routineSelection(preview,mode);
   for(const input of form.querySelectorAll('[name=include]'))input.checked=!input.disabled&&indices.includes(Number(input.value));
   const hint=form.querySelector('[data-routine-hint]');
   hint.textContent=mode==='last'?new Date(preview.lastAt).toLocaleDateString('zh-CN')+' · 仅选上次实做且今天适用的项目':
     mode==='favorite'?'按你在练后标记的常用动作勾选。':'已恢复为本次可选项，需核对的仍未勾选。';
   count();return;
  }
  const btn=e.target.closest('[data-routine-bind],[data-routine-remove]');
  if(!btn)return;
  try{
   if(getState()!==initial)throw Error('资料已改变，请重新打开。');
   const key=btn.hasAttribute('data-routine-bind')?choose.value:'';
   if(commit(s=>setRoutineLink(s,sceneId,key))){render();form.closest('dialog').close();toast(key?'已关联，使用时会读取当时的常用版。':'关联已移除，清单仍保留。');}
  }catch(err){showFormError(form,err.message);}
 };
 form.onchange=e=>{
   if(e.target===choose)return refresh();
   for(const b of form.querySelectorAll('[data-routine-select]'))b.setAttribute('aria-pressed','false');
   const tip=form.querySelector('[data-routine-hint]');
   if(tip)tip.textContent='';
   count();
 };
 form.onsubmit=e=>{
   e.preventDefault();e.stopPropagation();
   if(!preview||!form.isConnected||submit.disabled)return;
   try{
    const pickedIds=picked(),context=getRequest();
    if(commit(s=>useRoutine(s,preview,pickedIds,context)))navigate('today');
   }catch(err){showFormError(form,err.message);}
 };
 refresh();
}
