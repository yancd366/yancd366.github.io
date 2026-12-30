// A temporary label is private. Two items named alike may use different
// equipment. Only an explicit repeat, template or pick carries this key across.
export function temporaryKey(item,sessionId){
  if(item.activityId||item.followRecord||!item.customName)return null;
  if(item.temporaryActivityId)return item.temporaryActivityId;
  if(!item.id||!sessionId)return null;
  return 'prior:'+sessionId.length+':'+sessionId+':'+item.id;
}
export function checkTemporaryKey(item){
  const id=item?.temporaryActivityId;
  if(id!=null&&(typeof id!=='string'||!/^[-a-zA-Z0-9_:.]{1,350}$/.test(id)||item.activityId||item.followRecord||
    typeof item.customName!=='string'||!item.customName.trim()))throw Error('临时动作编号或名称无效。');
}

// Report a confirmed association when aggregating. Never replace the original
// name, activity snapshot, training ID or the data in the plan that was run.
export const recordedActivityId=item=>item.activityId||item.activityMatch?.activityId||null;
export function checkActivityMatch(item,known){
  const m=item.activityMatch;
  if(m==null)return;
  if(item.activityId||!item.customName||item.followRecord||item.status!=='completed'||m.version!==1||
    !['alias','variant','independent'].includes(m.kind)||!Number.isFinite(Date.parse(m.decidedAt))||
    (m.kind==='independent'?m.activityId!==null:!known.has(m.activityId)))throw Error('训练动作关联无效。');
}
function newest(state,now){
  return (state.sessions||[]).filter(s=>Date.parse(s.endedAt)<=Number(now)).reverse()
    .sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt));
}
const term=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export function temporaryHistory(state,query='',now=new Date()){
  const found=new Map(),needle=term(query);
  for(const s of newest(state,now))for(const item of s.items){
    if(item.status!=='completed'||!term(item.customName).includes(needle))continue;
    const key=temporaryKey(item,s.id);
    if(!key||found.has(key))continue;
    found.set(key,{key,item,date:s.endedAt});
  }
  return [...found.values()];
}
export function previousExercise(state,item,now=new Date()){
  if(!item.activityId&&!item.temporaryActivityId)return null;
  for(const s of newest(state,now)){
    const match=s.items.find(i=>i.status==='completed'&&i.actualSetDetails?.length&&
      (item.activityId?item.activityId===recordedActivityId(i):temporaryKey(i,s.id)===item.temporaryActivityId));
    if(match)return match;
  }
  return null;
}
export function recordingDefaults(state,item,previous=previousExercise(state,item)){
  const latestWeight=sets=>sets?.findLast(s=>s.loadKg!=null);
  const current=latestWeight(item.actualSetDetails);
  const prev=latestWeight(previous?.actualSetDetails);
  const priorBasis=prev?.loadBasis==='unknown'?'':prev?.loadBasis;
  return {basis:current?current.loadBasis||'':priorBasis||'',phase:item.actualSetDetails?.at(-1)?.phase||''};
}
