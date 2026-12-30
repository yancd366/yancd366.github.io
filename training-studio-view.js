import {followCard,savedVideos} from './follow-record-view.js';
import {temporaryHistory} from './training-identity.js';
import {trialHTML} from './trial-cue.js';
import {activityById} from './catalog.js';
import {LOAD_BASES} from './training.js';
import{esc,icon}from'./ui.js';
import{freeCandidates}from'./free-training.js';
import{studioCaution,studioRecordBlock,studioGroupFor,studioGroupRounds,studioHasPendingInput}from'./training-studio.js';
import{FREE_SORTS}from'./activity-history.js';
import{exerciseLogForm,timedCard,recordedSetsHTML,activityName}from'./experience.js';
import{setsText,recordedSetGroups}from'./training.js';
export function studioCandidatesHTML(state){
  const plan=state.draft,rows=freeCandidates(state),selected=new Set(plan.studioSelected||[]);
  const name=String(plan.freeConfig.search||'').trim();
  const add=`<button type="button" class="${rows.length?'secondary':'primary full'}" data-action="studio-custom">${icon('plus')} ${name&&!rows.length?`新建「${esc(name)}」`:'新建动作'}</button>`;
  const matches=name?savedVideos(state).filter(r=>r.title.toLowerCase().includes(name.toLowerCase())).slice(0,4):[];
  const prior=name?temporaryHistory(state,name).slice(0,4):[];
  const reuse=prior.map(({key,item,date})=>{
    const last=item.actualSetDetails?.at(-1);
    const match=activityById(item.activityMatch?.activityId);
    const detail=[match&&!match.archived&&'已关联 '+match.name,new Date(date).toLocaleDateString('zh-CN'),last&&setsText([last]),last?.loadKg!=null&&LOAD_BASES[last.loadBasis||'unknown']].filter(Boolean);
    return `<button class="secondary full temporary-reuse" data-restore-temp="${esc(key)}">
      <span>沿用「${esc(item.customName)}」</span><small>${esc(detail.join(' · '))}</small></button>`;
  }).join('');
  const videoRows=trialHTML(state,plan.request)+reuse+matches.map(r=>`<button class="secondary full video-match" data-record-video="${esc(r.knowledgeId)}">跟练 · ${esc(r.title)}</button>`).join('');
  if(!rows.length)return `${videoRows}<div class="studio-empty">${add}</div>`;
  return `${videoRows}${selected.size?`<div class="studio-pickbar"><span>已选 ${selected.size} 项</span><button class="secondary" data-studio-add="queue">加入队列</button><button class="secondary" data-studio-add="group">组成超级组</button></div>`:''}
    <div class="studio-candidate-list">${rows.slice(0,16).map(({activity,history})=>`<article class="studio-candidate"><label><input type="checkbox" data-studio-pick="${esc(activity.id)}" ${selected.has(activity.id)?'checked':''} aria-label="多选${esc(activity.name)}"><span><strong>${esc(activity.name)}</strong><small>${esc(activity.body.join('、'))} · 近28天 ${history?.sessions28||0}次</small></span></label><button class="secondary" data-free-select="${esc(activity.id)}">${plan.items.some(item=>item.activityId===activity.id)?'打开':'记录'}</button></article>`).join('')}</div>
    <div class="studio-picker-foot">${rows.length>16?`<small class="muted">显示 16 / ${rows.length} 项</small>`:''}${add}</div>`;
}
export function studioSupersetForm(state,item){
 const rows=freeCandidates(state,{...state.draft.freeConfig,search:''}).filter(({activity})=>activity.id!==item.activityId);
 return `<form id="studio-superset-form" data-item="${esc(item.id)}">
  <p class="small muted">${esc(activityName(item))} · 选择搭配动作</p>
  <label>搜索动作<input type="search" id="studio-superset-search" placeholder="动作名或部位"></label>
  <div class="studio-superset-options">${rows.map(({activity})=>`<label class="checkbox-line" data-superset-option="${esc([activity.name,...activity.aliases,...activity.body].join(' ').toLowerCase())}"><input type="checkbox" name="paired" value="${esc(activity.id)}">${esc(activity.name)}</label>`).join('')}</div>
  <button class="primary full" type="submit">组成超级组</button>
 </form>`;
}
function studioGroupControls(plan,item){
 const group=studioGroupFor(plan,item),series=item.studioSeries;
 if(group){
  const {complete}=studioGroupRounds(plan,group);
  return `<div class="studio-group-inline"><span>超级组 · 已完成 ${complete} 轮</span><button type="button" class="secondary" data-studio-next="${esc(item.id)}">下一动作</button></div>`;
 }
 const pressed=kind=>!group&&(series?.kind||'')===kind;
 return `<fieldset class="studio-group-mode">
  <legend class="sr-only">组型</legend>
  <div class="studio-group-controls" role="group" aria-label="选择组型">
   <button type="button" class="secondary" data-studio-series="${esc(item.id)}" data-kind="" aria-pressed="${pressed('')}">普通组</button>
   <button type="button" class="secondary" data-studio-series="${esc(item.id)}" data-kind="ascending" aria-pressed="${pressed('ascending')}">递增组</button>
   <button type="button" class="secondary" data-studio-series="${esc(item.id)}" data-kind="descending" aria-pressed="${pressed('descending')}">递减组</button>
   <button type="button" class="secondary" data-studio-superset="${esc(item.id)}">超级组</button>
  </div>
 </fieldset>`;
}
function handGuide(item){
 return item.customName?'<p class="small muted">自建动作可在动作库中补充做法。</p>':'';
}
// Reserve space for the title, pager, add row and fixed controls.
// Recompute the page from the last item, not from a screen-dependent page index.
export function usableHeight(){
 if(!globalThis.document)return globalThis.innerHeight;
 const css=getComputedStyle(document.documentElement);
 const inset=name=>parseFloat(css.getPropertyValue(name))||0;
 return innerHeight-inset('--safe-top')-inset('--safe-bottom');
}
export function checklistRows(height=usableHeight(),width=globalThis.innerWidth){
 if(!Number.isFinite(height)||!Number.isFinite(width))return 5;
 const tablet=width>700,compact=!tablet&&height<790;
 const row=tablet?59:compact?45:54;
 const fixed=tablet?400:compact?352:410;
 return Math.max(5,Math.min(compact?7:12,Math.floor((height-fixed)/row)));
}
export function rememberSlot(plan,index){
 plan.topicCursor=index;
 // Older builds locate a five-item group using this field.
 plan.topicPage=Math.floor(index/5);
}
export function slotPage(p,count,step,open){
 const i=open>=0?open:p.topicCursor??p.topicPage*5;
 return Number.isInteger(i)&&i>=0&&i<count?Math.floor(i/step):0;
}
function slotPages(names,page){
 const button=(n,label,aria,off=false)=>'<button type="button" data-slot-page="'+n+'"'+(off?' disabled':'')+' aria-label="'+aria+'">'+label+'</button>';
 if(names.length<=3)return names.map(({name,complete},n)=>
   '<button type="button" data-slot-page="'+n+'" aria-pressed="'+(page===n)+'" aria-label="第 '+name+' 项'+(complete?'，已完成':'')+'">'+name+(complete?icon('check'):'')+'</button>').join('');
 const index=names.map(({name,complete},n)=>'<option value="'+n+'" '+(n===page?'selected':'')+'>'+name+(complete?' ✓':'')+'</option>').join('');
 return button(page-1,'上一页','上一页',!page)+
   '<select aria-label="跳转至清单位置" data-slot-jump>'+index+'</select>'+
   button(page+1,'下一页','下一页',page===names.length-1);
}
function checklist(state,slots,card){
 const p=state.draft,step=checklistRows(),open=slots.findIndex(i=>i.id===p.studioOpenId);
 const pages=Math.ceil(slots.length/step);
 const page=slotPage(p,slots.length,step,open);
 const total=slots.filter(i=>i.status==='completed').length;
 const section=slots.slice(page*step,(page+1)*step).map((i,n)=>{
   if(i.id===p.studioOpenId)return card(i);
   const done=i.status==='completed',name=activityName(i),id=esc(i.id),title=esc(name);
   const group=studioGroupFor(p,i),count=i.actualSetDetails?.length?recordedSetGroups(i.actualSetDetails).length:0;
   const blocked=studioRecordBlock(p,i,state.profile,state.assessments);
   const edit=count||group||i.studioSeries||studioHasPendingInput(i)||blocked||p.activeTimer||done&&!i.topicChecked;
   const hint=count?count+' 组':blocked?'需核对':group?'超级组':i.studioSeries?'整组':studioHasPendingInput(i)?'填写中':'';
   return `<div class="slot-row ${done?'is-done':''}">
     <button type="button" class="slot-touch" ${edit?'data-studio-open="'+id+'" aria-label="核对'+title+'"':
       'data-check-slot="'+id+'" role="checkbox" aria-checked="'+done+'" aria-label="'+title+'"'}>
       <span class="slot-no">${String(page*step+n+1).padStart(2,'0')}</span>
       <span class="slot-name" title="${title}">${title}</span>
       ${hint?'<small>'+hint+'</small>':''}
       <span aria-hidden="true" class="slot-state">${done?icon('check'):edit?icon('chevron'):''}</span>
     </button>
     ${edit?'':'<button type="button" data-studio-open="'+id+'" aria-label="填写'+title+'组次" class="slot-edit">'+icon('chevron')+'</button>'}
   </div>`;
 }).join('');
 const sections=slotPages(Array.from({length:pages},(_,n)=>{
   const slice=slots.slice(n*step,(n+1)*step),complete=slice.every(x=>x.status==='completed');
   const name=String(n*step+1)+(slice.length===1?'':'–'+(n*step+slice.length));
   return {name,complete};
 }),page);
 return `<section class="topic-run" data-step="${step}" data-active="${page}" ${usableHeight()<790?'data-compact':''} aria-label="本次专项清单">
   <header><div><small>本次清单 · 第 ${esc(p.topicSnapshot.number)} 版</small><strong>${esc(p.topicSnapshot.name)}</strong></div>
     <span class="slot-total" aria-live="polite">已做 ${total} / ${slots.length}</span></header>
   <progress aria-label="已完成环节" max="${Math.max(slots.length,1)}" value="${total}"></progress>
   <div class="slot-list">${section}</div>
   ${pages>1?'<div class="slot-pages" role="group" aria-label="切换清单位置">'+sections+'</div>':''}
   ${slots.length&&total===slots.length?'<small>清单已完成，结束并保存后计入训练。</small>':''}
 </section>`;
}
export function studioWorkoutHTML(state,links,historyHTML){
 const p=state.draft,c=p.freeConfig,open=p.studioOpenId,done=p.items.filter(i=>i.studioDoneAt),recorded=p.items.filter(i=>i.status==='completed');
 const card=i=>{if(i.followRecord)return followCard(i);const expanded=open===i.id,name=activityName(i),warn=studioCaution(p,i,state.profile,state.assessments),blocked=studioRecordBlock(p,i,state.profile,state.assessments),group=studioGroupFor(p,i),groupControls=studioGroupControls(p,i);
  return `<article class="studio-item ${i.studioDoneAt?'done':''} ${expanded?'expanded':''}"><button class="studio-item-head" data-studio-open="${esc(i.id)}" aria-expanded="${expanded}" aria-label="${expanded?'收起':'展开'}${esc(name)}"><span>${i.studioDoneAt?icon('check'):icon('strength')}</span><strong>${esc(name)}</strong><small>${i.studioDoneAt?'已练完':studioHasPendingInput(i)?'填写中':i.actualSetDetails?.length?`已记 ${recordedSetGroups(i.actualSetDetails).length} 组`:'待记录'}${group?' · 超级组':''}</small>${icon('chevron','studio-disclosure-icon')}</button>${expanded?`<div class="studio-item-body free-active">${warn?.safety&&!p.pausedForDiscomfort?`<p class="notice error">${esc(warn.text)}</p>`:''}${blocked&&!p.pausedForDiscomfort?`<button class="secondary full" data-studio-ack="${esc(i.id)}">我只补记已经完成的事实</button>`:''}${!blocked?`${!i.studioSeries&&!warn&&['mobility','recovery','cardio'].includes(i.activitySnapshot.category)?timedCard(i,state,{groupControls}):exerciseLogForm(i,state,{groupControls})}`:recordedSetsHTML(i,{editable:true})}<div class="studio-item-actions">
    ${i.topicSlot&&!i.actualSetDetails?.length&&!blocked?`<button class="secondary record-confirm-only" type="button" data-check-slot="${esc(i.id)}">${i.topicChecked?'撤销完成':'仅确认已做'}</button>`:''}${!p.pausedForDiscomfort&&(!i.topicSlot||i.actualSetDetails?.length)?`<button class="secondary" data-studio-done="${esc(i.id)}">练完这个动作 ${icon('check')}</button>`:''}${i.activityId?`<button class="secondary studio-guide" data-detail="${esc(i.activityId)}">查看做法 ${icon('chevron')}</button>`:''}</div>${!i.activityId?handGuide(i):''}${group?`<div class="studio-series-round"><button class="secondary" data-studio-finish-group="${esc(group.id)}">超级组练完了</button></div>`:''}<details class="studio-more"><summary>历史与管理</summary>${i.previousSetDetails?.length?`<p class="small muted">复练参考 · ${esc(setsText(i.previousSetDetails))}</p>`:''}${i.activityId?historyHTML(state,i.activityId):''}${i.activityId?`<button class="text-button" data-detail="${esc(i.activityId)}">查看做法与部位</button>${links(state,i.activityId)}`:''}<div class="free-set-delete">${!i.actualSetDetails?.length?`<button class="text-button" data-free-remove="${esc(i.id)}">移出未练动作</button>`:''}${group?`<button class="text-button" data-studio-ungroup="${esc(group.id)}">拆开组合（保留记录）</button>`:''}</div></details></div>`:''}</article>`;};
 const slots=p.topicSnapshot?p.items.filter(i=>i.topicSlot):[];
 const extras=slots.length?p.items.filter(i=>!i.topicSlot):p.items;
 const active=extras.filter(i=>!i.studioDoneAt||i.id===open),completed=extras.filter(i=>i.studioDoneAt&&i.id!==open);
 return `<section class="training-studio">
  ${p.pausedForDiscomfort?'<p class="notice error">本次已出现不舒服，请结束并保留已记录内容。</p>':''}
  ${slots.length?checklist(state,slots,card):''}
  <div class="studio-queue ${c.layout}">${(c.layout==='flat'?extras:active).map(card).join('')}</div>
  ${c.layout==='stack'&&completed.length?`<details class="studio-completed"><summary>${icon('check')} 已练完${completed.length}个 · ${esc(completed.slice(0,3).map(activityName).join('、'))}</summary>${completed.map(card).join('')}</details>`:''}
  ${slots.length?'<details class="topic-add" '+(c.search||p.studioSelected?.length?'open':'')+'><summary>'+icon('plus')+' 补记其他动作或跟练</summary>':''}
  <section class="studio-picker">
    <div class="studio-find"><label class="studio-search">${icon('search')}<input id="free-search" type="search" value="${esc(c.search||'')}" placeholder="找动作：名称或部位" aria-label="找动作"></label>
      ${p.pausedForDiscomfort?'':'<button type="button" class="secondary" data-action="recognize-training">拍照 / 视频</button>'}</div>
    <div class="studio-summary">
      ${p.pausedForDiscomfort?'':`<button class="secondary studio-video" data-action="video-log">${icon('plus')} 记跟练</button>`}${p.items.length?`<span>已选 ${p.items.length} · 已记 ${recorded.length} · 练完 ${done.length}</span>`:''}
      <details class="studio-preferences"><summary>训练选项</summary>
        <label>排序<select data-free-config="sort" aria-label="动作排序">${Object.entries(FREE_SORTS).map(([v,l])=>`<option value="${v}" ${(c.sort||'balanced')===v?'selected':''}>${l}</option>`).join('')}</select></label>
        <div class="studio-layout" role="group" aria-label="卡片显示方式"><button data-studio-layout="stack" aria-pressed="${c.layout==='stack'}">叠放</button><button data-studio-layout="flat" aria-pressed="${c.layout==='flat'}">平铺</button></div>
      </details>
    </div>
    <div id="studio-candidates">${studioCandidatesHTML(state)}</div>
  </section>
  ${slots.length?'</details>':''}
  <div class="studio-dock">
   <div class="studio-footer"><button class="primary" data-action="finish" ${recorded.length?'':'disabled'}>结束并保存${recorded.length?`<small>已记 ${recorded.length} 项 · 待入账</small>`:''}</button><button class="secondary" data-action="discard">退出训练</button></div>
  </div>
 </section>`;
}
