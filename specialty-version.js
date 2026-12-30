import {uid} from './domain.js';
import {activityById} from './catalog.js';
import {createStudio,studioRecordBlock,studioHasPendingInput,studioGroupFor} from './training-studio.js';
import {safetyBlock} from './safety.js';
import {abilityBlock} from './abilities.js';
import {currentList,topicById,topicOptions} from './specialties.js';
import {recordedActivityId,temporaryKey} from './training-identity.js';

function topicFor(s,topicId){
  const t=topicById(s,topicId);
  if(!t)throw Error('找不到这个专项。');
  return t;
}
export function versionChoices(t){
  const list=currentList(t);
  const choices=list.items.map(i=>({...i,current:true}));
  for(const option of topicOptions(t)){
    if(option.kind!=='activity'||choices.some(x=>x.id===option.id||x.activityId===option.activityId))continue;
    choices.push({id:option.id,name:option.name,activityId:option.activityId,current:false});
  }
  return choices;
}
function validateRows(rows){
  if(!rows.length||rows.length>100)throw Error('请保留 1 到 100 项。');
  if(rows.some(x=>!x.name.trim()||x.name.length>500))throw Error('每项请写 1 到 500 字。');
  if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('不能重复选择同一个项目。');
  return rows;
}
function selection(t,{listId,selected,extra=[]}){
  if(listId!==t.currentId)throw Error('专项版本已变化，请重新核对。');
  const choices=versionChoices(t);
  const rows=selected.map(id=>{
    const found=choices.find(x=>x.id===id);
    if(!found)throw Error('备选已变化，请重新核对。');
    const {current,...item}=found;
    return item;
  });
  for(const line of extra)rows.push({id:uid(),name:line.trim()});
  return validateRows(rows);
}
function publishList(t,items,now){
  if(t.lists.length>=500)throw Error('专项已保存 500 版，请另建一份。');
  const v={id:uid(),createdAt:now.toISOString(),items:validateRows(items)};
  t.lists.push(v);
  t.currentId=v.id;t.updatedAt=v.createdAt;
  return v;
}
export function reviseList(s,id,input,now=new Date()){
  const t=topicFor(s,id);
  return publishList(t,selection(t,input),now);
}
export function selectList(s,id,listId,now=new Date()){
  const t=topicFor(s,id);
  if(!t.lists.some(v=>v.id===listId))throw Error('没有这个清单版本。');
  t.currentId=listId;t.updatedAt=now.toISOString();
}

// Record manually, never change the planning permissions of the chosen moves.
export function startTopic(s,id,input,request={},now=new Date()){
  if(s.draft)throw Error('已有训练草稿，先结束或退出本次训练。');
  const t=topicFor(s,id),items=selection(t,input);
  const block=safetyBlock(s.profile,request)||abilityBlock(s.assessments,now);
  if(block)throw Error(block);
  const p=createStudio({...request,place:request.place||'home'},s.profile,s.assessments,now);
  p.topicSnapshot={topicId:id,listId:t.currentId,name:t.name,number:t.lists.findIndex(x=>x.id===t.currentId)+1};
  p.items=items.map(x=>{
    const itemId=uid(),a=activityById(x.activityId);
    if(x.activityId&&(!a||a.archived))throw Error('动作已归档，请先取消勾选它。');
    return {id:itemId,activityId:a?.id||null,topicSlot:x.id,
      ...(!a?{customName:x.name,temporaryActivityId:x.temporaryActivityId||'slot-'+x.id}:{}),
      activitySnapshot:a?structuredClone(a):{id:itemId,name:x.name,equipment:[],body:[],category:'unknown'},
      status:'pending',role:a?.phase||'main',plannedMinutes:0,manual:true,prescription:null,
      actualMinutes:null,actualSetDetails:null,actualSets:null,actualReps:null,actualLoadKg:null,feedback:''};
  });
  s.draft=p;
  return p;
}
export function checkSlot(plan,itemId,profile,assessments,now=new Date()){
  const item=plan?.items.find(i=>i.id===itemId);
  if(!plan?.topicSnapshot||!item?.topicSlot||plan.studioVersion!==1||item.followRecord||item.actualSetDetails?.length||
    plan.activeTimer||studioHasPendingInput(item)||studioGroupFor(plan,item)||item.studioSeries)throw Error('请先核对已填的组次或计时。');
  if(item.topicChecked){
    delete item.topicChecked;delete item.studioDoneAt;item.status='pending';
    return;
  }
  const reason=studioRecordBlock(plan,item,profile,assessments);
  if(reason)throw Error(reason);
  item.topicChecked=true;item.studioDoneAt=now.toISOString();item.status='completed';
  plan.startedAt||=now.toISOString();plan.studioOpenId=null;
}
export function savePerformedVersion(s,session,now=new Date()){
  const snap=session.planSnapshot?.topicSnapshot;
  if(!snap||!s.sessions.some(x=>x===session))throw Error('请先保存专项的实际记录。');
  const t=topicFor(s,snap.topicId);
  if(t.currentId!==snap.listId)throw Error('常用版本已变化，请重新核对。');
  const items=session.items.filter(i=>i.status==='completed'&&!i.followRecord).map(i=>{
    const activityId=recordedActivityId(i);
    return {id:i.topicSlot||uid(),name:i.activitySnapshot?.name||i.customName||activityById(activityId)?.name,
      ...(activityId?{activityId}:{temporaryActivityId:temporaryKey(i,session.id)})};
  });
  return publishList(t,items,now);
}
