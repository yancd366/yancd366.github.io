import {planChanges,applyPlanChanges,planChangeLabel} from './plan-adjustments.js';
import {esc,icon} from './ui.js';
import {showFormError} from './form-layout.js';
const date=x=>new Date(x).toLocaleDateString('zh-CN',{year:'numeric',month:'numeric',day:'numeric'});
function diff(d){
  const unit=d.rule==='shorter'?' 分钟':' 组';
  return (d.before==null?'未定组数':d.before+unit)+' → '+d.after+unit;
}
const sources=d=>d.sources.map(x=>'<button type="button" class="text-button" data-session="'+esc(x.id)+'">'+
  esc(date(x.at)+' · '+x.count+' 个正式组')+icon('arrow')+'</button>').join('');
export function decisionHTML(item){
  const d=item.planDecision;
  if(!d)return '';
  return '<details class="plan-decision"><summary>已确认调整 · '+esc(diff(d))+'</summary><p>'+esc(date(d.at)+' · '+planChangeLabel[d.rule])+'</p>'+
    sources(d)+'</details>';
}
function formHTML(r){
  const choices=r.choices.map(d=>'<section class="plan-change"><label class="review-check">'+
    '<input type="checkbox" name="choice" value="'+esc(d.itemId)+'"><span>'+esc(d.name)+'<strong>'+esc(diff(d))+'</strong></span></label>'+
    '<p>'+esc(planChangeLabel[d.rule])+'</p><details><summary>核对依据 · '+d.sources.length+' 场</summary>'+sources(d)+'</details></section>');
  return '<form id="plan-change-form" class="review-sheet"><p class="review-context">近 90 天 · '+choices.length+' 项可选调整</p>'+
    (choices.join('')||'<strong>暂时没有可直接对照的调整。</strong>')+
    (r.gaps.length?'<details '+(!choices.length?'open':'')+'><summary>保留原安排 · '+r.gaps.length+' 项</summary>'+
      r.gaps.map(d=>'<p>'+esc(d.name)+' · '+esc(d.gap)+'</p>').join('')+'</details>':'')+
    (choices.length?'<p>历史表现不能确定今天的负荷。仅改勾选的目标，实际完成量另记。另存模板不会替换本次安排，也不带入重量。</p>'+
      '<label>如何使用<select name="mode"><option value="once">仅这次</option><option value="copy">另存为新模板</option></select></label>'+
      '<label hidden data-plan-name>新模板名称<input name="copyName" maxlength="60" placeholder="给新安排起个名字"></label>':'')+
    '<div class="capture-submit-actions"><button type="button" class="secondary" data-keep-plan>保持不变</button>'+
    (choices.length?'<button type="submit" class="primary" disabled>仅这次使用</button>':'')+'</div></form>';
}
export function showPlanChanges({getState,showModal,toast,commit,render}){
  const initial=getState(),preview=planChanges(initial);
  if(preview.block){toast(preview.block);return;}
  showModal('根据实练调整',formHTML(preview));
  const form=document.querySelector('#plan-change-form'),dialog=form.closest('dialog');
  form.querySelector('[data-keep-plan]').onclick=()=>dialog.close();
  function update(){
    const copy=form.elements.mode.value==='copy',submit=form.querySelector('[type=submit]');
    form.querySelector('[data-plan-name]').hidden=!copy;
    form.elements.copyName.required=copy;
    submit.textContent=copy?'另存新模板':'仅这次使用';
    submit.disabled=!form.querySelector('[name=choice]:checked');
  }
  if(preview.choices.length){form.onchange=update;update();}
  form.onsubmit=event=>{
    event.preventDefault();event.stopPropagation();
    if(!form.isConnected)return;
    const f=new FormData(form),ids=f.getAll('choice'),mode=f.get('mode');
    try{
      if(getState()!==initial)throw Error('原记录有更新，请重新打开确认。');
      if(commit(s=>applyPlanChanges(s,preview,ids,{mode,name:f.get('copyName')}))){
        dialog.close();render();toast(mode==='once'?'仅本次调整了 '+ids.length+' 项。':'已另存新模板，本次安排不变。');
      }
    }catch(e){showFormError(form,e.message);}
  };
}
