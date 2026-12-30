import {esc} from './ui.js';
import {showFormError} from './form-layout.js';
import {issues} from './review-metrics.js';
import {saveCorrection,locations,outcomes,issueHistory} from './corrections.js';
const options=(dict,current)=>Object.entries(dict).map(([k,v])=>'<option value="'+k+'" '+(k===current?'selected':'')+'>'+esc(v)+'</option>').join('');
export function createIssueUI({getState,showModal,commit,render,toast}){
 let filter='open',month='';
 function sheet(title,key,body,cta,submit){
  showModal(title,'<form id="'+key+'" class="review-sheet issues-sheet">'+body+'<button class="primary full" type="submit">'+cta+'</button></form>');
  const form=document.getElementById(key);
  form.onsubmit=e=>{
    e.preventDefault();e.stopPropagation();
    if(!form.isConnected)return;
    try{submit(Object.fromEntries(new FormData(form)));}catch(err){showFormError(form,err.message);}
  };
  return form;
 }
 function history(){
  const form=sheet('纠错与改进','issue-history',
   '<div class="issue-tools"><label>状态<select name="state">'+options({open:'待核对',checked:'已处理',fixed:'复查通过','':'全部状态'},filter)+'</select></label>'+
   '<label>添加月份<input type="month" name="period" value="'+esc(month)+'"></label></div>'+
   '<div data-issue-list></div>','记一条问题',()=>edit());
  function draw(){
    filter=form.elements.state.value;month=form.elements.period.value;
    const rows=issueHistory(getState(),filter,month);
    form.querySelector('[data-issue-list]').innerHTML=rows.map(x=>'<button type="button" class="issue-line" data-issue-id="'+esc(x.id)+'">'+
      '<small>'+esc(locations[x.location]+' · '+issues[x.kind]+' · '+outcomes[x.status])+'</small><strong>'+esc(x.actual)+'</strong></button>').join('')||
      '<p>当前范围没有问题记录。</p>';
  }
  form.onchange=draw;form.onclick=e=>{
    const b=e.target.closest('[data-issue-id]');
    if(b){const row=getState().corrections.find(x=>x.id===b.dataset.issueId);if(row)edit(row);}
  };draw();
 }
 function edit(x={}){
  const s=getState(),k=s.knowledge.find(k=>k.id===x.knowledgeId);
  const form=sheet(x.id?'核对问题':'记下问题','issue-form',
    (k?'<p class="review-context">来源 · '+esc(k.title)+'</p>':'')+
    '<div class="issue-tools"><label>发生在哪<select name="location" '+(x.id?'disabled':'')+'>'+options(locations,x.location||'general')+'</select></label>'+
    '<label>问题类型<select name="kind">'+options(issues,x.kind||'model')+'</select></label></div>'+
    '<label>实际发生了什么<textarea name="actual" maxlength="500" rows="2" required placeholder="例如，把每只 8 kg 记成了总重量">'+esc(x.actual)+'</textarea></label>'+
    '<label>希望怎样处理（可选）<textarea name="expected" maxlength="500" rows="2">'+esc(x.expected)+'</textarea></label>'+
    (x.id?'<label>进度<select name="status">'+options(outcomes,x.status)+'</select></label><label>复查说明<textarea name="verification" maxlength="500" rows="2">'+esc(x.verification)+'</textarea></label>'+
    (k?'<button type="button" class="text-button" data-open-knowledge="'+esc(k.id)+'">查看原收藏</button>':'')+
    '<button type="button" class="text-button" data-drop-issue>删除这条问题</button>':'')+
    '<p>只记你的说明和来源。原资料保持不变。</p>',
    x.id?'保存复查':'保存问题',data=>{
      if(commit(next=>saveCorrection(next,{...data,id:x.id,updatedAt:x.updatedAt,knowledgeId:x.knowledgeId}))){
        filter=data.status||'open';month='';render();history();toast('已保存纠错记录。');
      }
    });
  const drop=form.querySelector('[data-drop-issue]');
  if(drop)drop.onclick=()=>sheet('确认删除？','issue-drop','<p>原收藏和实练记录保留。</p>','删除这条问题',()=>{
    if(commit(next=>{
      const row=next.corrections.find(r=>r.id===x.id);if(row?.updatedAt!==x.updatedAt)throw Error('原记录有更新，请重新打开。');
      next.corrections=next.corrections.filter(r=>r.id!==x.id);
    })){render();history();}
  });
 }
 return {history,edit};
}
