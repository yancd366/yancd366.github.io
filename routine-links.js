// A scene supplies today's conditions. A linked list supplies the candidate
// order. Neither the original source nor an existing daily agenda is rewritten.
import {activityById,places} from './catalog.js';
import {sceneById,sceneRequest} from './movement-scenes.js';
import {currentList,topicById} from './specialties.js';
import {startTopic} from './specialty-version.js';
import {loadTemplate} from './saved-plans.js';
import {activeRevision,revisionNumber} from './template-versions.js';
import {safetyBlock,safetyContext} from './safety.js';
import {abilityBlock} from './abilities.js';
import {aiEligible,manualEligible,checkPlanStart} from './domain.js';
import {recordedActivityId,temporaryKey} from './training-identity.js';

export function routineOptions(s){
 const topics=(s.specialties||[]).filter(x=>currentList(x).items.length)
   .map(t=>({key:'topic/'+t.id,title:t.name,count:currentList(t).items.length,kind:'专项',number:t.lists.findIndex(v=>v.id===t.currentId)+1}));
 const templates=(s.savedPlans||[]).filter(t=>t.items.length).map(t=>({key:'template/'+t.id,title:t.name,count:t.items.length,kind:'模板',number:revisionNumber(t)}));
 return [...topics,...templates];
}
export function preferencesFor(s,scene){
 return routineOptions(s).find(r=>r.key===scene?.routineKey)||null;
}
export function setRoutineLink(s,sceneId,key,now=new Date()){
 const scene=sceneById(s,sceneId);
 if(!scene)throw Error('场景已移除。');
 if(key&&!routineOptions(s).some(x=>x.key===key))throw Error('找不到这份清单，请重新选择。');
 if(key)scene.routineKey=key;else delete scene.routineKey;
 scene.updatedAt=now.toISOString();
}
// Choosing a preset selects eligible rows in this preview only. Never reuse
// a name, a skipped row, or the number of sets as a prescription.
function routineHistory(history,topic,id){
 return history.find(x=>{
   const p=x.planSnapshot;
   return (topic?p?.topicSnapshot?.topicId===id:p?.templateId===id)&&
     x.items.some(i=>i.status==='completed'&&!i.followRecord);
 });
}
function previouslyCompleted(previous,topic,i,source){
 if(!previous)return false;
 if(topic)return previous.items.some(m=>m.status==='completed'&&m.topicSlot===i.id&&
    (!i.activityId||recordedActivityId(m)===i.activityId)&&!m.followRecord);
 const matches=(m,sid)=>i.activityId?recordedActivityId(m)===i.activityId:
   !!i.temporaryActivityId&&temporaryKey(m,sid)===i.temporaryActivityId;
 // Repeated movements in a template cannot be assigned by position after editing.
 if(source.items.filter(x=>matches(x,source.id)).length!==1)return false;
 const rows=previous.items.filter(m=>!m.followRecord&&matches(m,previous.id));
 return rows.length===1&&rows[0].status==='completed';
}
function routineFavorites(s,now){
 const likes=new Map();
 for(const k of s.knowledge||[])for(const i of k.trialIdeas||[]){
   if(!i.activityId||!['favorite','muted','later','tried'].includes(i.status))continue;
   const at=Date.parse(i.updatedAt||i.createdAt);
   if(!Number.isFinite(at)||at>+now)continue;
   const old=likes.get(i.activityId);
   if(!old||at>old.at||at===old.at&&i.status!=='favorite')likes.set(i.activityId,{at,status:i.status});
 }
 return likes;
}
export function routineSelection(preview,mode='eligible'){
 if(!preview||preview.lock||!['eligible','last','favorite'].includes(mode))return [];
 return preview.rows.filter(row=>!row.reason&&!row.caution&&(mode==='eligible'||
    (mode==='last'?row.inLast:row.favorite))).map(x=>x.index);
}
export function routinePreview(s,sceneId,key,context={},now=new Date()){
 const scene=sceneId?sceneById(s,sceneId):null;
 if(sceneId&&!scene)throw Error('场景已移除。');
 if(scene&&!scene.enabled)throw Error('场景已暂停，请先开启。');
 const request=scene?sceneRequest(scene,context):{...context};
 if(!Object.hasOwn(places,request.place))throw Error('请先选择场地。');
 if(!(request.minutes>0))request.minutes=30;
 const lock=safetyBlock(s.profile,request)||abilityBlock(s.assessments,now)||
   (scene&&!scene.weekdays.includes(now.getDay())?'今天不是这个场景的执行日，先调整执行日或从普通安排中选择。':'');
 const choice=routineOptions(s).find(r=>r.key===key);
 if(!choice)throw Error('来源已变化，请重新选择清单。');
 const [kind,id]=key.split('/');
 const topic=kind==='topic'?topicById(s,id):null;
 const template=topic?null:s.savedPlans.find(t=>t.id===id);
 const source=topic?currentList(topic):template;
 const history=[...(s.sessions||[])].filter(x=>Date.parse(x.endedAt)<=+now).sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt));
 const previous=routineHistory(history,topic,id),preferences=routineFavorites(s,now);
 const rows=source.items.map((i,n)=>{
   const a=activityById(i.activityId);
   const label=topic?i.name:a?.name||i.customName||'归档动作';
   const block=lock||(!i.activityId?'':!a||a.archived?'已归档':
     (topic?manualEligible(a,request,s.profile):aiEligible(a,request,s.profile))?'':'场地、器械、身体状态或权限不符');
   const match=(x,m)=>m.status==='completed'&&(a?recordedActivityId(m)===a.id:topic?
     x.planSnapshot?.topicSnapshot?.topicId===topic.id&&m.topicSlot===i.id:
     i.temporaryActivityId&&temporaryKey(m,x.id)===i.temporaryActivityId);
   const old=history.find(x=>x.items.some(m=>match(x,m)));
   const feelings=old?.items.filter(m=>match(old,m)).flatMap(m=>(m.actualSetDetails||[]).map(set=>set.feeling))||[];
   const caution=feelings.includes('discomfort')?'上次记有不舒服，暂不勾选':feelings.includes('hard')?'上次吃力，暂不勾选':'';
   return {index:n,id:i.id||String(n),name:label,minutes:i.plannedMinutes||null,reason:block||'',manual:!a||a.selectable===false,
      inLast:previouslyCompleted(previous,topic,i,source),favorite:!!a&&preferences.get(a.id)?.status==='favorite',
      caution,last:old?.endedAt||null};
 });
 const version=topic?topic.currentId:activeRevision(template);
 return {sceneId,sceneName:scene?.name||'',key,kind,id,version,choice,rows,request,lastAt:previous?.endedAt||null,lock:lock||'',
   stamp:JSON.stringify([key,scene?.updatedAt,scene?.routineKey,choice,version,request,source.items,previous?.endedAt,rows,safetyContext(s.profile,request)])};
}
export function useRoutine(s,preview,indices,context,now=new Date()){
 if(s.draft)throw Error('已有训练，先保存或退出当前草稿。');
 const r=routinePreview(s,preview.sceneId,preview.key,context,now);
 if(preview.stamp!==r.stamp||r.lock)throw Error(r.lock||'清单版本、实练或当日条件已变化，请重新核对。');
 if(!Array.isArray(indices)||!indices.length||new Set(indices).size!==indices.length||
    indices.some(n=>!Number.isInteger(n)||!r.rows[n]||r.rows[n].reason))throw Error('请勾选可用的环节。');
 const selected=r.rows.filter(x=>indices.includes(x.index));
 const total=selected.reduce((sum,x)=>sum+(x.minutes||0),0);
 if(total>r.request.minutes)throw Error('所选项目超过本次时间，请减少项目或增加时间。');
 let plan;
 if(r.kind==='topic'){
   const draftScope={...s,draft:null};
   plan=startTopic(draftScope,r.id,{listId:r.version,selected:selected.map(x=>x.id)},r.request,now);
 }else{
   const t=s.savedPlans.find(v=>v.id===r.id);
   const tmp={...t,items:selected.map(row=>t.items[row.index]),request:{...t.request,place:r.request.place,minutes:r.request.minutes}};
   const result=loadTemplate({...s,savedPlans:[tmp]},r.id,r.request,now);
   if(result.blocked||result.skipped?.length)throw Error(result.reason||'当日条件不符，请重新选择。');
   plan=result.plan;
 }
 const actual={...plan.request,...r.request,focus:plan.request.focus||'balanced',targetRegions:plan.request.targetRegions||[]};
 plan.request=actual;plan.safetyContext=safetyContext(s.profile,actual);
 if(plan.studioVersion!==1){
   const block=checkPlanStart(plan,s.profile);if(block)throw Error(block);
 }
 plan.routineOrigin={kind:r.kind,id:r.id,version:r.version,label:r.choice.title,sceneId:r.sceneId||null,sceneName:r.sceneName};
 if(r.sceneName)plan.sceneName=r.sceneName;
 s.draft=plan;
 return plan;
}
export function routineStartReason(s,p){
 const origin=p?.routineOrigin;
 if(!origin?.sceneId)return '';
 const scene=sceneById(s,origin.sceneId);
 if(!scene?.enabled||scene.place!==p.request.place||scene.minutes!==p.request.minutes)return '场景已变，请重新核对。';
 return '';
}
