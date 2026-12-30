import {practiceSource} from './practice-source.js';
import {activityById} from './catalog.js';
import {eligibleTrial} from './trial-cue.js';
import {createStudio,pickStudioActivity} from './training-studio.js';
import {movementIntent} from './safety.js';
import {topicTerm} from './specialties.js';

const keyOf=(k,i)=>k+'|'+i;
export const trialStates={pending:'待试',tried:'试过',favorite:'常用',parked:'已收起'};
export function trialList(s,now=new Date()){
 const source=practiceSource(s),done=new Map(),topics=new Map(),items=[];
 for(const x of s.sessions||[]){
  if(!(Date.parse(x.endedAt)<=+now))continue;
  for(const i of x.items){
    const ref=source(x,i);if(!ref?.ideaId)continue;
    const key=keyOf(ref.knowledgeId,ref.ideaId);
    if(!done.has(key))done.set(key,[]);
    if(!done.get(key).some(y=>y.id===x.id))done.get(key).push({id:x.id,at:x.endedAt,name:i.activitySnapshot?.name||i.customName||activityById(i.activityId)?.name,feedback:i.feedback});
  }
 }
 for(const t of s.specialties||[])for(const r of t.sources){
   if(!topics.has(r.knowledgeId))topics.set(r.knowledgeId,[]);
   topics.get(r.knowledgeId).push({name:t.name,id:t.id});
 }
 for(const k of s.knowledge||[])for(const i of k.trialIdeas||[]){
   const key=keyOf(k.id,i.id),history=(done.get(key)||[]).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
   const latest=Date.parse(history[0]?.at),move=activityById(i.activityId);
   const again=i.status==='later'||i.status==='pending'&&Date.parse(i.updatedAt)>latest;
   const status=['reference','muted'].includes(i.status)?'parked':i.status==='favorite'?'favorite':history.length&&!again?'tried':'pending';
   const due=i.status==='later'&&Date.parse(i.resumeAfter)>+now?i.resumeAfter:null;
   const related=topics.get(k.id)||[];
   const search=topicTerm([i.text,i.trigger,k.title,...(k.topics||[]),...related.map(x=>x.name),move?.name,...(move?.aliases||[])].join(' '));
   const at=i.updatedAt||i.createdAt;
   items.push({key,knowledgeId:k.id,ideaId:i.id,source:k.title,name:move?.name||i.text,text:i.text,trigger:i.trigger||'',activityId:i.activityId||null,
     status,due,history,related,search,at,signature:JSON.stringify([key,i,k.updatedAt,k.title,status,history])});
 }
 return items.sort((a,b)=>Number(!!a.due)-Number(!!b.due)||Date.parse(b.at)-Date.parse(a.at));
}
export function filteredTrials(rows,{tab='pending',query='',sort='newest',topic=''}={}){
 const word=topicTerm(query);
 const out=rows.filter(r=>r.status===tab&&(!topic||r.related.some(t=>t.id===topic))&&(!word||r.search.includes(word)));
 if(sort==='oldest')out.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 if(sort==='movement')out.sort((a,b)=>Number(!a.activityId)-Number(!b.activityId));
 if(sort==='name')out.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
 return out;
}
function verify(s,selected,now){
 if(!Array.isArray(selected)||!selected.length||new Set(selected.map(x=>x.key)).size!==selected.length)throw Error('请重新勾选清单。');
 const items=new Map(trialList(s,now).map(x=>[x.key,x]));
 return selected.map(x=>{
   const r=items.get(x.key);
   if(!r||r.signature!==x.signature)throw Error('资料或试用情况已变化，请重新打开清单核对。');
   const k=s.knowledge.find(v=>v.id===r.knowledgeId);
   return {r,k,i:k.trialIdeas.find(i=>i.id===r.ideaId)};
 });
}
export const trialActions={later:'7 天后再试',muted:'收起提醒',pending:'重新待试'};
export function batchTrials(s,selected,action,now=new Date()){
 if(!Object.hasOwn(trialActions,action))throw Error('请选择清单操作。');
 const records=verify(s,selected,now);
 const next=new Date(now);next.setDate(next.getDate()+7);
 for(const {k,i} of records){
   i.status=action;
   if(action==='later')i.resumeAfter=next.toISOString();else delete i.resumeAfter;
   k.updatedAt=i.updatedAt=now.toISOString();
 }
}
export function offerTrial(s,r,request,now=new Date()){
 const p=s.draft,a=p?.request||request;
 if(!r.activityId||!s.knowledge.some(x=>x.id===r.knowledgeId))return '还没有核对具体动作，可以先回看原资料。';
 if(p&&(p.studioVersion!==1||p.activeTimer||p.pausedForDiscomfort))return '请先结束当前计时或训练。';
 if(p?.items.some(x=>x.activityId===r.activityId))return '本次清单已有这个动作。';
 const full=[a.userText,a.bodyToday,a.preferences].filter(Boolean).join(' ');
 if(a.avoid?.length||movementIntent(full).hasPain||/不要|不想|不练|避免|别做/.test(full)||
    !eligibleTrial(s,a,s.knowledge.find(x=>x.id===r.knowledgeId),r,now))return '当前场地、器械或身体条件不匹配，可先看资料。';
 return '';
}
export function tryFromList(s,row,request,now=new Date()){
 const [{r,k,i}]=verify(s,[row],now);
 const blocked=offerTrial(s,r,request,now);
 if(blocked)throw Error(blocked);
 const draft=s.draft||createStudio(request,s.profile,s.assessments,now);
 const item=pickStudioActivity(draft,r.activityId,s.profile,s.assessments,now);
 item.trialRef={knowledgeId:k.id,ideaId:i.id,selectedAt:now.toISOString()};
 i.pickedAt||=now.toISOString();
 s.draft=draft;return item;
}
