import {esc,icon} from './ui.js';
import {places} from './catalog.js';
import {trialStates,trialActions,trialList,filteredTrials,batchTrials,offerTrial,tryFromList} from './trial-list.js';
import {showFormError} from './form-layout.js';
const date=x=>new Date(x).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
const option=(k,v,selected)=>'<option value="'+esc(k)+'" '+(selected===k?'selected':'')+'>'+esc(v)+'</option>';
const button=(action,label)=>'<button type="button" class="text-button" '+action+'>'+esc(label)+'</button>';
const choices=(dict,selected)=>Object.entries(dict).map(([k,v])=>option(k,v,selected)).join('');
export function createTrialShelf({getState,getRequest,commit,showModal,render,toast,navigate,canLeaveAction,focusStudioCard}){
 const f={tab:'pending',sort:'newest',query:'',topic:''};
 let rows=[],shown=[],selecting=false;
 function reset(){selecting=false;f.query='';f.topic='';f.tab='pending';}
 function page(){
   rows=trialList(getState());
   if(f.topic&&!getState().specialties.some(t=>t.id===f.topic))f.topic='';
   const tabs=Object.entries(trialStates).map(([k,name])=>'<button type="button" data-trial-tab="'+k+'" aria-pressed="'+(f.tab===k)+'">'+name+' <small>'+rows.filter(x=>x.status===k).length+'</small></button>').join('');
   return '<section class="trial-ledger"><div class="trial-heading"><h1>待试清单</h1>'+
     button('data-manage-trials',selecting?'取消':'多选')+'</div>'+
     '<div class="trial-filters" role="group" aria-label="按尝试状态筛选">'+tabs+'</div>'+
     '<div class="trial-query"><label class="shelf-search">'+icon('search')+
     '<input type="search" placeholder="找动作、时机或来源" aria-label="搜索待试" value="'+esc(f.query)+'" data-trial-query></label>'+
     '<details><summary>筛选'+(f.topic||f.sort!=='newest'?' · 已用':'')+'</summary><div class="shelf-options">'+
     '<label>专项<select data-trial-topic><option value="">所有专项</option>'+getState().specialties.map(t=>option(t.id,t.name,f.topic)).join('')+'</select></label>'+
     '<label>排序<select data-trial-sort>'+choices({newest:'最近更改',oldest:'最早更改',movement:'已选动作优先',name:'名称'},f.sort)+'</select></label></div></details></div>'+
     '<div data-trial-results></div><div class="trial-bar" hidden><span aria-live="polite" data-selected-count></span><button type="button" class="primary" data-batch-review>核对选择</button></div></section>';
 }
 function row(x,n){
   const title='<span class="shelf-label"><strong>'+esc(x.name)+'</strong><small>'+esc([x.due?date(x.due)+' 后再看':'',x.trigger,x.related[0]?.name,x.history.length?'已试 '+x.history.length+' 场':'',!x.activityId?'回看资料':''].filter(Boolean).join(' · ')||x.source)+'</small></span>';
   if(selecting)return '<label class="shelf-tick"><input type="checkbox" data-trial-choice="'+n+'">'+title+'</label>';
   return '<article class="shelf-entry"><button type="button" class="shelf-open" data-trial-info="'+n+'">'+
     '<span class="shelf-icon">'+icon(x.activityId?'strength':'bookmark')+'</span>'+title+icon('chevron')+'</button></article>';
 }
 function bind(){
   const area=document.querySelector('.trial-ledger');if(!area)return;
   const selected=()=>Array.from(area.querySelectorAll('[data-trial-choice]:checked'),el=>shown[Number(el.dataset.trialChoice)]);
   const count=()=>{
     const n=selected().length;
     area.querySelector('[data-selected-count]').textContent='已选 '+n+' 项';
     area.querySelector('[data-batch-review]').disabled=!n;
     area.querySelector('.trial-bar').hidden=!selecting||!shown.length;
   };
   const list=()=>{
     shown=filteredTrials(rows,f);
     area.querySelector('[data-trial-results]').innerHTML=shown.map(row).join('')||
       '<div class="shelf-empty"><h2>'+(f.topic||f.query?'没有匹配的内容':'这里还没有条目')+'</h2><p>在收藏里点「留到下次」，选择想试的动作或回看时机。</p>'+button('data-nav="knowledge"','查看收藏')+'</div>';
     count();
   };
   area.querySelector('[data-trial-query]').oninput=e=>{f.query=e.target.value;list();};
   area.querySelector('[data-trial-topic]').onchange=e=>{f.topic=e.target.value;list();};
   area.querySelector('[data-trial-sort]').onchange=e=>{f.sort=e.target.value;list();};
   area.onchange=count;
   area.onclick=e=>{
     const b=e.target.closest('button');if(!b)return;
     if(b.dataset.trialTab){f.tab=b.dataset.trialTab;render();}
     if(b.hasAttribute('data-manage-trials')){selecting=!selecting;render();}
     if(b.hasAttribute('data-trial-info'))detail(shown[Number(b.dataset.trialInfo)]);
     if(b.hasAttribute('data-batch-review'))batch(selected());
   };
   list();
 }
 function batch(picked){
   if(!picked.length)return;
   const actions=f.tab==='parked'?{pending:trialActions.pending}:f.tab==='pending'?{later:trialActions.later,muted:trialActions.muted}:trialActions;
   showModal('核对 '+picked.length+' 项','<form class="review-sheet" id="trial-batch">'+
    '<label>处理方式<select name="mode">'+choices(actions,'')+'</select></label>'+
    '<p>只改这几项的提醒状态。收藏、训练事实和安排权限保持不变。</p>'+
    '<ol class="topic-order">'+picked.map(x=>'<li>'+esc(x.name)+subSource(x)+'</li>').join('')+'</ol>'+
    '<button type="submit" class="primary full">确认处理 '+picked.length+' 项</button></form>');
   const form=document.getElementById('trial-batch');
   form.onsubmit=e=>{
     e.preventDefault();e.stopPropagation();
     try{
       const mode=form.elements.mode.value;
       if(!form.isConnected||!Object.hasOwn(actions,mode))return;
       if(commit(s=>batchTrials(s,picked,mode))){
         form.closest('dialog').close();selecting=false;render();toast('已更新 '+picked.length+' 项。');
       }
     }catch(err){showFormError(form,err.message);}
   };
 }
 function subSource(x){return '<p>'+esc(x.source)+'</p>';}
 function detail(x){
   const s=getState(),request=getRequest();
   const links=x.related.map(t=>button('data-quick-topic="'+esc(t.id)+'"',t.name)).join(' ');
   const records=x.history.map(h=>button('data-session="'+esc(h.id)+'"',date(h.at)+' · '+(h.name||'实练'))).join('');
   showModal('待试详情','<form id="trial-detail" class="review-sheet"><div class="review-hero"><small>'+esc(x.trigger||trialStates[x.status])+'</small><h3>'+esc(x.name)+'</h3>'+
     (x.name!==x.text?subSource({source:x.text}):'')+'</div>'+
     button('data-open-knowledge="'+esc(x.knowledgeId)+'"','原收藏 · '+x.source)+
     (links?'<div class="review-tools">'+links+'</div>':'')+
     (records?'<details><summary>实际试过 · '+x.history.length+' 场</summary>'+records+'</details>':'')+
     button('data-trial-card="'+esc(x.knowledgeId)+'" data-idea="'+esc(x.ideaId)+'"','调整用途和提醒')+
     (x.activityId&&!s.draft?'<label>这次在哪里练<select name="place">'+choices(places,request.place)+'</select></label>':'')+
     '<p data-trial-limit></p><button type="submit" class="primary full">本次试用</button></form>');
   const form=document.getElementById('trial-detail'),place=form.elements.place,submit=form.querySelector('[type=submit]');
   function requested(){
     const r=getRequest();
     if(!place)return r;
     return {...r,place:place.value};
   }
   function update(){
     const gap=offerTrial(getState(),x,requested());
     form.querySelector('[data-trial-limit]').textContent=gap||'只加入训练清单，实际做完再记。';
     submit.disabled=!!gap;
   }
   if(place)place.onchange=update;
   update();
   form.onsubmit=e=>{
     e.preventDefault();e.stopPropagation();
     if(submit.disabled||!form.isConnected||!canLeaveAction())return;
     try{
       const r=requested();
       if(commit(next=>tryFromList(next,x,r))){navigate('today');focusStudioCard();toast('已加入本次清单，尚未记为完成。');}
     }catch(err){showFormError(form,err.message);}
   };
 }
 return {page,bind,reset};
}
