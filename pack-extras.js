// Template and video metadata are content. No session IDs, usage counters, actual
// weights, generated explanations, job credentials or recommendation permissions.
import {bodyRegions,goals,places} from './catalog.js';
import {followRequirements,validateFollowAlong,followAlongResource,VIDEO_CONTEXTS} from './follow-along.js';
import {TRAINING_GOALS,goalIds} from './training-features.js';
import {packAssert,packId,packText,packArray,packLink} from './content-pack.js';

const number=(v,max)=>{packAssert(Number.isInteger(v)&&v>=1&&v<=max,'训练量或时长无效。');return v;};
function prescription(v){
  if(!v)return null;
  const reps=v.reps==null?null:packText(String(v.reps),40);
  return {sets:v.sets==null?null:number(v.sets,100),reps,seconds:v.seconds==null?null:number(v.seconds,7200),
    restSeconds:v.restSeconds==null?null:v.restSeconds===0?0:number(v.restSeconds,3600),perSide:v.perSide===true};
}
function keys(v,table){
  const ids=[...new Set(packArray(v,30))];
  packAssert(ids.every(x=>typeof x==='string'&&Object.hasOwn(table,x)),'资料标签不兼容。');
  return ids;
}
export function templateEntry(t){
  const r=t.request;
  packAssert(r&&Object.hasOwn(goals,r.focus)&&Object.hasOwn(places,r.place),'模板场地或重点有误。');
  const items=packArray(t.items,100).map(i=>({activityId:packId(i.activityId),plannedMinutes:number(i.plannedMinutes,180),prescription:prescription(i.prescription)}));
  packAssert(items.length,'训练模板没有可用动作。');
  return {kind:'template',id:packId(t.id),name:packText(t.name,60,true),
    request:{minutes:number(r.minutes,180),place:r.place,focus:r.focus,targetRegions:keys(r.targetRegions,bodyRegions)},items};
}
export function videoEntry(v,url){
  if(!v)return null;
  const result={version:1,...followRequirements(v),how:packText(v.how,400),contexts:keys(v.contexts,VIDEO_CONTEXTS),
    ...(v.trainingGoals?{trainingGoals:keys(v.trainingGoals,TRAINING_GOALS)}:{}),sourceUrl:packLink(v.sourceUrl),description:packText(v.description,200),
    primaryRegions:keys(v.primaryRegions,bodyRegions),secondaryRegions:keys(v.secondaryRegions,bodyRegions),
    places:keys(v.places,places),equipment:packArray(v.equipment,30),equipmentKnown:v.equipmentKnown===true,
    level:v.level||'unknown',userDurationMs:v.userDurationMs??null,recommend:false,confirmedAt:'2000-01-01T00:00:00.000Z'};
  packAssert(url===result.sourceUrl,'跟练链接发生变化，请重新确认。');
  validateFollowAlong(result);
  delete result.confirmedAt;
  return result;
}
export function shareVideo(state,k){
  const resource=followAlongResource(k,state.captures?.find(c=>c.knowledgeId===k.id));
  if(!resource)return null;
  return {...resource,userDurationMs:resource.duration.ms};
}
export const packGoals=k=>keys(k.trainingGoals||goalIds(k.trainingFeatures),TRAINING_GOALS);
export function hydrateVideo(row,date){
  const {trainingGoals,followAlong}=row;
  return {
    ...(trainingGoals?.length?{trainingFeatures:{goals:trainingGoals.map(value=>({value,source:'user'}))}}:{}),
    ...(followAlong?{followAlong:{...followAlong,recommend:false,confirmedAt:date}}:{})
  };
}
