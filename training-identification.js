// Direct and proxy routes use the same local visual contract. No filename, EXIF,
// account details, recorded sets or private activity list enters the request.
import {publicActivities,activities,activityById} from './catalog.js';
import {addTrainingItem,canAddTrainingItem} from './training-add.js';
import {pickStudioActivity,addStudioCustom} from './training-studio.js';
import {isFreeWorkout} from './free-training.js';
import {clipObservationMessages} from './clip-evidence.js';

const clean=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const banned=/https?:|[<>]|治疗|治愈|矫正|导致|引发|诊断|预防|保证|处方|消除疼痛|[0-9]+\s*(?:组|次|公斤|kg|秒)/i;
function phrase(t,limit){
 return typeof t==='string'&&t.length<=limit&&!banned.test(t)?t.trim():'';
}
export function identificationMessages(prompt,input){
 const photo=input?.kind==='photo';
 const frames=input?.frames;
 if(!['photo','video'].includes(input?.kind)||!Array.isArray(frames)||frames.length!==(photo?1:5)||photo&&frames[0]?.atMs!==0)throw Error('请重新选择照片或视频。');
 const messages=clipObservationMessages(prompt,{frames},photo);
 const catalog=publicActivities.map(a=>a.name).join('、');
 messages[1].content.unshift({type:'text',text:(photo?'单张照片，仅作姿势或器械辨认。':'视频等间隔取样，不能确认未展示的运动。')+'有匹配时使用动作库标准名称。公共名称列表：'+catalog});
 return messages;
}

export function matchRecognition(name){
 const query=clean(name);
 if(!query)return null;
 const usable=activities.filter(a=>!a.archived);
 const exact=usable.find(a=>clean(a.name)===query);
 if(exact)return exact;
 const byAlias=usable.filter(a=>a.aliases?.some(s=>clean(s)===query));
 return byAlias.length===1?byAlias[0]:null;
}
// All alternatives come from local names. They are explicitly labelled as
// manual choices, not evidence that the movement appeared in the shot.
export function similarActivities(candidates,query=''){
 const blocked=new Set(candidates.map(c=>c.activityId));
 const names=candidates.map(c=>clean(c.name)).filter(Boolean);
 const term=clean(query);
 const score=a=>Math.max(0,...[a.name,...(a.aliases||[])].map(value=>{
  const label=clean(value);
  if(term)return label===term?100:label.includes(term)?60:0;
  return Math.max(0,...names.map(name=>{
   if(name.length<2)return 0;
   const tail=name.slice(-2);
   let weight=label.endsWith(tail)?6:0;
   for(let n=0;n+1<name.length;n++)if(label.includes(name.slice(n,n+2)))weight++;
   return weight;
  }));
 }));
 return activities.filter(a=>!a.archived&&!blocked.has(a.id)).map(a=>({a,weight:score(a)}))
  .filter(row=>row.weight>0).sort((a,b)=>b.weight-a.weight).slice(0,6).map(row=>row.a);
}
export function validateIdentification(raw,input){
 const unclear={ok:true,status:'unclear',message:'没有看清足够的特征。可以换个角度，或拍一段包含完整动作的短片。'};
 if(raw?.status==='unclear')return unclear;
 if(raw?.status!=='ok'||!Array.isArray(raw.observations)||!Array.isArray(raw.candidates)||raw.candidates.length>3||raw.observations.length>5)
   return {ok:false,errors:['识别结果格式无效，请重新拍摄。']};
 const evidence=new Map();
 for(const o of raw.observations){
  const n=o?.frame,text=phrase(o?.text,180);
  if(!Number.isInteger(n)||n<1||n>input.frames.length||!text||evidence.has(n))continue;
  evidence.set(n,{frame:n,atMs:input.frames[n-1].atMs,text});
 }
 const equipment=phrase(raw.equipment,40);
 const seen=new Set(),candidates=[];
 for(const c of raw.candidates){
  const name=phrase(c?.name,40);
  const suggested=c?.kind==='equipment_option';
  if(!name||!clean(name)||!Array.isArray(c.frames)||!c.frames.length||c.frames.some(n=>!evidence.has(n))||
     !['movement','equipment_option'].includes(c.kind)||suggested&&!equipment)continue;
  const frames=[...new Set(c.frames)].sort((a,b)=>a-b);
  if(input.kind==='video'&&!suggested&&frames.length<2)continue;
  const match=matchRecognition(name);
  const key=clean(match?.name||name);
  if(seen.has(key))continue;
  seen.add(key);
  candidates.push({name,activityId:match?.id||null,option:suggested,evidence:frames.map(n=>evidence.get(n))});
 }
 if(!candidates.length&&(!equipment||!evidence.size))return unclear;
 return {ok:true,status:'ok',equipment,candidates,observations:[...evidence.values()]};
}
export function canIdentify(p){
 return Boolean(p&&!p.pausedForDiscomfort&&!p.sceneId&&((isFreeWorkout(p)&&p.studioVersion===1)||canAddTrainingItem(p)));
}
// Adding is an explicit action in a still-live session. No media or model response
// is written to the plan, and no claim of work completed is made.
export function addIdentified(state,planId,choice,position='end'){
 const p=state.draft;
 if(!canIdentify(p)||p.id!==planId)throw Error('本次训练已变化或暂停，请重新核对。');
 const id=choice?.activityId,name=phrase(choice?.name,40);
 const a=id?activityById(id):null;
 if(!name||id&&(!a||a.archived||matchRecognition(name)?.id!==id))throw Error('动作已变化，请重新选择。');
 if(!id&&matchRecognition(name))throw Error('动作库已有这个名称，请直接从库内选择。');
 if(!id&&p.items.some(i=>clean(i.customName)===clean(name)))throw Error('这个名称已经在清单中。');
 if(isFreeWorkout(p)){
  return id?pickStudioActivity(p,id,state.profile,state.assessments):addStudioCustom(p,name);
 }
 return addTrainingItem(state,{planId,activityId:id,name,position});
}
