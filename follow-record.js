// A session can contain both exercise sets and actual time spent following a video.
// Only a confirmed session total is used for weekly statistics.
export const FOLLOW_COMPLETION={partial:'部分跟练',full:'跟完了',unknown:'不确定'};
const validId=value=>typeof value==='string'&&/^[-_a-zA-Z0-9:.]{1,150}$/.test(value);
const minutesOK=n=>n===null||Number.isInteger(n)&&n>=1&&n<=1440;

export function followURL(value){
  if(!value)return '';
  let url;
  try{url=new URL(value);}catch{throw Error('请粘贴有效的视频链接，或将链接留空。');}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.href.length>2048||
     /[?&#](?:access[_-]?token|token|api[_-]?key|secret|password|access[_-]?code)=/i.test(url.href)){
    throw Error('请使用不含登录凭据的公开视频链接，或留空。');
  }
  return url.href;
}

export function validateFollowItem(item){
  const v=item.followRecord;
  if(v==null)return;
  if(v.version!==1||!validId(item.id)||item.activityId!==null||typeof item.customName!=='string'||!item.customName.trim()||
     item.customName.length>120||typeof item.feedback!=='string'||item.feedback.length>2000||
     typeof v.url!=='string'||followURL(v.url)!==v.url||!Object.hasOwn(FOLLOW_COMPLETION,v.completion)||
     (v.knowledgeId!==null&&(!validId(v.knowledgeId)||!v.url))||
     (v.videoDurationMs!==null&&(!v.url||!(Number.isFinite(v.videoDurationMs)&&v.videoDurationMs>0&&v.videoDurationMs<=86400000)))||
     !minutesOK(item.actualMinutes)||item.actualSetDetails?.length||item.actualSets||
     (item.status!=='completed'&&(item.actualMinutes!==null||v.completion!=='unknown'))){
    throw Error('视频跟练的名称、来源、完成情况或实际分钟无效。');
  }
}

// A source may be a saved resource, or a snapshot from an earlier session.
// Changing the URL must detach both the old resource ID and its runtime.
export function buildFollowItem({id,title,url='',minutes,completion,feedback='',source=null}){
  const name=title.trim()||'视频跟练',link=followURL(url),linked=link&&link===source?.url;
  const item={
    id,activityId:null,customName:name,activitySnapshot:{id,name,equipment:[],body:[],category:'unknown'},
    role:'main',manual:true,plannedMinutes:0,status:'completed',prescription:null,
    actualMinutes:minutes==null||minutes===''?null:Number(minutes),
    actualSetDetails:null,actualSets:null,actualReps:null,actualLoadKg:null,feedback:feedback.trim(),
    followRecord:{version:1,url:link,completion,knowledgeId:linked?source.knowledgeId??null:null,
      videoDurationMs:linked?source.videoDurationMs??null:null}
  };
  validateFollowItem(item);
  return item;
}

export function repeatFollowItem(previous,id){
  const item=buildFollowItem({id,title:previous.customName,url:previous.followRecord.url,
    source:previous.followRecord,completion:'unknown'});
  item.status='pending';
  return item;
}

export function followTotals(items,total=null){
  const completed=items.filter(i=>i.status==='completed');
  const videos=completed.filter(i=>i.followRecord);
  const minutes=videos.reduce((sum,i)=>sum+(i.actualMinutes??0),0);
  if(minutes>1440||total!=null&&minutes>total)throw Error('整场时长不能少于已填的跟练时间，请核对分钟数。');
  return {minutes,videos,only:videos.length>0&&completed.length===videos.length};
}

export function putFollowItem(plan,item,{edit=false,now=new Date()}={}){
  if(plan?.studioVersion!==1||plan.pausedForDiscomfort||plan.activeTimer)throw Error('请先处理计时或结束当前训练。');
  validateFollowItem(item);
  const n=plan.items.findIndex(i=>i.id===item.id);
  if(edit&& !plan.items[n]?.followRecord)throw Error('找不到待修改的跟练。');
  if(!edit&&n!==-1)throw Error('这一段已经保存。');
  const next=plan.items.slice();
  if(edit)next[n]=item;else next.push(item);
  followTotals(next);
  plan.items=next;
  plan.startedAt ||= now.toISOString();
}

export function removeFollowItem(plan,id){
  const n=plan?.items.findIndex(i=>i.id===id&&i.followRecord);
  if(plan?.studioVersion!==1||n<0||plan.activeTimer)throw Error('当前无法移除这段跟练。');
  const current=plan.items[plan.cursor];
  plan.items.splice(n,1);
  plan.cursor=Math.max(0,plan.items.indexOf(current));
}
