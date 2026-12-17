// Build a comparison from independently confirmed material only. No copying
// of personal notes, draft claims, actual loads or permission switches.
import {publicActivities,places} from './catalog.js';
import {uid,safeURL} from './domain.js';
import {templateFromPlan,saveTemplate} from './saved-plans.js';
import {templateEntry} from './pack-extras.js';
import {articleEntry} from './content-pack.js';
import {esc} from './ui.js';
import {showFormError} from './form-layout.js';

const active=s=>new Map([...publicActivities,...s.personalActivities.filter(a=>a.status==='confirmed')].map(a=>[a.id,a]));
export function topicSources(s,selection){
 const library=active(s),names=new Map(),points=[],moves=new Map(),groups=[];
 const include=(id,source)=>{
  const a=library.get(id);
  if(!a)return;
  if(!moves.has(id))moves.set(id,{id,name:a.name,from:[],manual:a.planningUse==='manual_only'});
  const row=moves.get(id);
  if(source&&!row.from.includes(source))row.from.push(source);
 };
 for(const r of selection){
  if(r.kind==='activity'||r.kind==='public'){
   if(!library.has(r.id))throw Error('动作已变化，请重新选择。');
   include(r.id);
   continue;
  }
  const k=s.knowledge.find(x=>x.id===r.id&&x.status==='saved'&&!x.linkOnly);
  if(!k)throw Error('仅支持已确认的知识卡或动作，请重新选取。');
  const author=k.sourceTitle||'未注明作者',title=k.title;
  const group=names.get(author)||{author,cards:[]};
  if(!names.has(author)){names.set(author,group);groups.push(group);}
  const card={title,at:[]};group.cards.push(card);
  for(const source of [...(k.claims||[]),...(k.planPoints||[])]){
   if(!source.text?.trim()||!source.evidenceQuote?.trim())continue;
   const link=safeURL(k.url);
   const sources=link?[{title:title.slice(0,200),url:link}]:source.sources?.filter(z=>safeURL(z.url)).slice(0,10).map(z=>({title:String(z.title||title).slice(0,200),url:z.url}))||[];
   card.at.push(points.length);
   points.push({text:(author+' · '+source.text).slice(0,500),evidenceQuote:source.evidenceQuote,evidenceKind:source.evidenceKind||'user_text',evidenceSource:source.evidenceSource||'user',sources,
     ...Object.fromEntries(['startMs','endMs','imageIndex'].filter(key=>Number.isSafeInteger(source[key])).map(key=>[key,source[key]]))});
  }
  for(const id of k.activityIds||[])include(id,title);
 }
 if(!points.length&&!moves.size)throw Error('没有可逐条核对的带引文观点或动作。可先在原卡核对观点，或选择动作。');
 return {groups,points,moves:[...moves.values()]};
}

export function saveTopic(s,selection,initial,options,now=new Date()){
 const current=topicSources(s,selection);
 if(JSON.stringify(current)!==JSON.stringify(initial))throw Error('来源已变化，请重新对照。');
 const name=String(options.title||'').trim();
 if(!name||name.length>60)throw Error('给整理结果起个名字，最多 60 字。');
 const ids=options.points;
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(n=>!Number.isInteger(n)||!current.points[n])||ids.length>30)throw Error('请核对观点，每张专题最多保留 30 条。');
 const minutes=x=>Number.isInteger(x)&&x>=1&&x<=180;
 const chosen=options.moves;
 if(!Array.isArray(chosen)||new Set(chosen.map(x=>x.id)).size!==chosen.length||chosen.some(x=>!current.moves.some(m=>m.id===x.id)||!minutes(x.minutes)))throw Error('请核对动作，逐项填写 1～180 分钟的预计时间。');
 if(!ids.length&&!chosen.length)throw Error('请勾选准备保留的观点或动作。');
 if(s.knowledge.some(k=>k.title===name)||s.savedPlans.some(t=>t.name===name))throw Error('同名专题或方案已存在，请更换名称。');
 const claims=ids.map(n=>current.points[n]);
 const knowledgeId=uid(),date=now.toISOString();
 const note=claims.length?articleEntry({id:knowledgeId,title:name,contentType:'mixed',sourceTitle:'我的专题',text:'对照整理的 '+claims.length+' 条观点，展开可查看逐条依据。',topics:[name],claims,activityIds:chosen.map(x=>x.id)}):null;
 let template=null;
 if(chosen.length){
  const total=chosen.reduce((sum,x)=>sum+x.minutes,0);
  if(total>180||!Object.hasOwn(places,options.place))throw Error('请确认场地，方案预计总时长最多为 180 分钟。');
  const items=chosen.map(x=>({activityId:x.id,plannedMinutes:x.minutes,prescription:x.prescription||null,reason:'按本人核对的顺序编排'}));
  template=templateFromPlan({items,request:{place:options.place,minutes:total,focus:'balanced',targetRegions:[]}},name,now);
  if(template.items.length!==chosen.length)throw Error('部分动作已无法使用，请重新选择。');
  templateEntry(template);
 }
 if(note){
  const {kind,followAlong,trainingGoals,...fields}=note;
  s.knowledge.push({...fields,createdAt:date,updatedAt:date,status:'saved',sourceKind:'self',useInPlanning:false});
 }
 if(template)saveTemplate(s,template);
 return {knowledge:note?[knowledgeId]:[],templates:template?[template.id]:[],activities:chosen.map(x=>x.id).filter(id=>s.personalActivities.some(a=>a.id===id))};
}
export function composeTopic({selection,title,getState,showModal,commit,render,share,back}){
 const initial=topicSources(getState(),selection);
 const {groups,points,moves}=initial;
 const groupHTML=groups.map(g=>`<section class="topic-compare"><h3>${esc(g.author)}</h3>${g.cards.map(c=>`<p class="small muted">${esc(c.title)}</p>`+c.at.map(n=>`<label class="pack-check"><input type="checkbox" name="point" value="${n}"><span>${esc(points[n].text)}<small>来源摘录 · ${esc(points[n].evidenceQuote)}</small></span></label>`).join('')).join('')}</section>`).join('');
 const moveHTML=moves.map((a,i)=>`<div class="topic-move" data-index="${i}"><label class="pack-check"><input type="checkbox" name="move" value="${i}"><span>${esc(a.name)}<small>${esc(a.from.join('、'))}${a.manual?' · 仅手动使用':''}</small></span></label>
   <div class="topic-dose" hidden><label>预计分钟<input type="number" name="minutes" min="1" max="180" placeholder="必填" inputmode="numeric"></label>
   <button type="button" class="secondary" data-up>上移</button><button type="button" class="secondary" data-down>下移</button>
   <details><summary>组次和休息（可选）</summary><div class="field-row"><label>组<input type="number" name="sets" min="1" max="100"></label><label>次<input type="number" name="reps" min="1" max="1000"></label><label>休息秒<input type="number" name="rest" min="0" max="7200"></label></div></details></div></div>`).join('');
 showModal('对照观点，编排动作',`<form id="compose-topic"><label>专题或方案名称<input required maxlength="60" name="title" value="${esc(title)}"></label><p class="small muted">观点按作者分组。只保存选中项，不改变原资料或训练授权。</p>
  ${groupHTML}
  ${moves.length?`<h3>编排动作</h3><p class="small muted">预计分钟由你填写。实际使用时仍会核对场地和训练条件，仅手动使用的动作不会自动加入计划。</p><label>使用场地<select name="place">${Object.entries(places).map(([id,v])=>`<option value="${id}">${esc(v)}</option>`).join('')}</select></label><div id="topic-order">${moveHTML}</div>`:''}
  <button type="button" class="text-button" data-reselect>返回选择资料</button><p class="notice error" role="alert" hidden></p>
  <button type="submit" class="primary full">确认保存所选内容</button></form>`);
 const form=document.getElementById('compose-topic');
 form.querySelector('[data-reselect]').onclick=back;
 form.onchange=e=>{
  if(e.target.name!=='move')return;
  const row=e.target.closest('.topic-move'),on=e.target.checked;
  row.querySelector('.topic-dose').hidden=!on;
  for(const field of row.querySelectorAll('input[type=number]'))field.disabled=!on;
  row.querySelector('[name=minutes]').required=on;
 };
 form.onclick=e=>{
  const b=e.target.closest('[data-up],[data-down]');if(!b)return;
  const row=b.closest('.topic-move'),up=b.hasAttribute('data-up');
  let next=up?row.previousElementSibling:row.nextElementSibling;
  while(next&&!next.querySelector('[name=move]').checked)next=up?next.previousElementSibling:next.nextElementSibling;
  if(next){if(up)next.before(row);else next.after(row);b.focus();}
 };
 form.onsubmit=e=>{
  e.preventDefault();e.stopPropagation();
  const input=new FormData(form),name=input.get('title');
  const items=[...form.querySelectorAll('.topic-move')].filter(r=>r.querySelector('[name=move]').checked).map(r=>{
   const val=key=>r.querySelector('[name='+key+']').value;
   const sets=val('sets'),reps=val('reps'),rest=val('rest');
   return {id:moves[Number(r.dataset.index)].id,minutes:Number(val('minutes')),prescription:sets||reps||rest?{sets:sets?Number(sets):null,reps:reps||null,restSeconds:rest?Number(rest):null}:null};
  });
  try{
   let kept;
   if(!commit(s=>{kept=saveTopic(s,selection,initial,{title:name,points:input.getAll('point').map(Number),moves:items,place:input.get('place')});}))throw Error('未保存，请确认存储状态。');
   render();showModal('专题已保存',`<div class="pack-menu"><h3>${esc(name)}</h3><p>${kept.knowledge.length?'可在知识库查看逐条引文。':''}${kept.templates.length?'可在今天的收藏训练中载入方案。':''}</p><button class="primary full" data-topic-share>核对分享内容</button><button class="secondary full" data-action="close">完成</button></div>`);
   document.querySelector('[data-topic-share]').onclick=()=>share(kept,name);
  }catch(err){showFormError(form,err.message);}
 };
}
