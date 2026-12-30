import {uid} from './domain.js';
import {goals,places,activityById} from './catalog.js';
import {checkTemporaryKey} from './training-identity.js';
const copy=x=>structuredClone(x);
const fields=t=>copy({request:t.request,items:t.items,explanation:t.explanation||'',fromSessionId:t.fromSessionId||null});
export function templateRevisions(t){
 if(t.versions)return t.versions;
 return [{id:'initial',createdAt:t.createdAt||t.updatedAt||null,...fields(t)}];
}
export function activeRevision(t){return t.currentVersionId||'initial';}
export function revisionNumber(t){return templateRevisions(t).findIndex(v=>v.id===activeRevision(t))+1;}
const signature=t=>JSON.stringify([t.id,t.name,t.updatedAt,activeRevision(t),fields(t)]);
const key=i=>i.activityId||i.temporaryActivityId||'unlinked:'+i.customName;
const identity=i=>activityById(i.activityId)?.name||i.customName||i.activityId;
const amount=i=>{
 const x=i.prescription;
 return [i.plannedMinutes?i.plannedMinutes+' 分钟':'',x?.sets&&x.sets+' 组',x?.reps&&x.reps+' 次',x?.seconds&&x.seconds+' 秒',x?.perSide?'每侧':'',x?.restSeconds!=null?'休息 '+x.restSeconds+' 秒':''].filter(Boolean).join(' · ');
};
export function templateRows(t){
 return t.items.map(i=>({name:identity(i),quantity:amount(i)}));
}
export function compareVersions(a,b){
 const list=[],keys=a.items.map(key),used=new Set();
 if(a.request.minutes!==b.request.minutes)list.push('时间 · '+a.request.minutes+' → '+b.request.minutes+' 分钟');
 if(a.request.place!==b.request.place)list.push('场地 · '+places[a.request.place]+' → '+places[b.request.place]);
 if(a.request.focus!==b.request.focus)list.push('重点 · '+goals[a.request.focus]+' → '+goals[b.request.focus]);
 if(JSON.stringify(a.request.targetRegions||[])!==JSON.stringify(b.request.targetRegions||[]))list.push('训练部位有变化');
 for(const [j,i] of b.items.entries()){
   const n=keys.findIndex((k,index)=>k===key(i)&&!used.has(index)),name=identity(i);
   if(n<0){list.push('新增 · '+name+'（第 '+(j+1)+' 项）');continue;}
   used.add(n);
   if(n!==j)list.push('顺序 · '+name+' 第 '+(n+1)+' → '+(j+1)+' 项');
   const old=a.items[n];
   if(amount(old)!==amount(i))list.push('安排 · '+name+' '+(amount(old)||'未指定')+' → '+(amount(i)||'未指定'));
   if(!i.activityId&&identity(old)!==name)list.push('名称 · '+identity(old)+' → '+name);
 }
 a.items.forEach((i,n)=>{if(!used.has(n))list.push('移除 · '+identity(i));});
 return list;
}
export function previewRevision(t,source){
 const candidate=typeof source==='string'?templateRevisions(t).find(x=>x.id===source):source;
 if(!candidate?.items?.length)throw Error('版本已变化或没有可用项目。');
 const diff=compareVersions(t,candidate);
 return {templateId:t.id,signature:signature(t),target:typeof source==='string'?source:null,content:fields(candidate),diff};
}
export function confirmRevision(s,proposal,now=new Date()){
 const t=s.savedPlans.find(x=>x.id===proposal.templateId);
 if(!t||signature(t)!==proposal.signature)throw Error('方案已变化，请重新核对。');
 const verified=previewRevision(t,proposal.target||proposal.content);
 if(JSON.stringify(verified)!==JSON.stringify(proposal)||!verified.diff.length)throw Error('方案内容相同或已改变，无需更新。');
 const versions=copy(templateRevisions(t)),stamp=now.toISOString();
 const id=proposal.target||uid();
 if(!proposal.target)versions.push({id,createdAt:stamp,...verified.content});
 const updated={...t,...copy(verified.content),versions,currentVersionId:id,updatedAt:stamp};
 validateRevisions(updated);
 Object.assign(t,updated);
 return t;
}
export function validateRevisions(t,known){
 if(t.versions==null&&t.currentVersionId==null)return;
 const list=t.versions,fail=()=>{throw Error('常用方案版本或动作引用无效。');};
 if(!Array.isArray(list)||list.length<1||list.length>300)fail();
 const ids=new Set();
 for(const v of list){
   if(typeof v?.id!=='string'||!/^[-\w:.]{1,150}$/.test(v.id)||ids.has(v.id)||v.createdAt!==null&&(typeof v.createdAt!=='string'||!Number.isFinite(Date.parse(v.createdAt)))||
     !Array.isArray(v.items)||!v.items.length||v.items.length>200||!Object.hasOwn(goals,v.request?.focus)||!Object.hasOwn(places,v.request?.place)||
     v.request.targetRegions!=null&&(!Array.isArray(v.request.targetRegions)||v.request.targetRegions.some(k=>typeof k!=='string'))||
     !Number.isFinite(v.request.minutes)||v.request.minutes<1||v.request.minutes>1440||typeof v.explanation!=='string')fail();
   ids.add(v.id);
   for(const i of v.items){
     if(!i||i.activityId!=null&&(typeof i.activityId!=='string'||known&&!known.has(i.activityId))||
       !i.activityId&&(typeof i.customName!=='string'||!i.customName.trim()||i.customName.length>120)||
       !Number.isFinite(i.plannedMinutes)||i.plannedMinutes<0||i.plannedMinutes>1440)fail();
     checkTemporaryKey(i);
   }
 }
 const selected=list.find(v=>v.id===t.currentVersionId);
 if(!selected||JSON.stringify(fields(selected))!==JSON.stringify(fields(t)))fail();
}
