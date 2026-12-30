// Local calendar reminder only. It never schedules a paid request, reads a
// private export directory, or writes decisions on the user's behalf.
import {reviewPeriod,reviewDigest} from './review-request.js';
import {calendarDay} from './experiences.js';
const validMonth=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const key=scope=>'xundong.review-reminder.v1.'+scope;
export function lastMonth(now=new Date()){
  return calendarDay(new Date(now.getFullYear(),now.getMonth(),0)).slice(0,7);
}
export function reminderState(store,scope){
  const fallback={enabled:false,done:[],prepared:[]};
  try{
    const x=JSON.parse(store.getItem(key(scope)));
    if(!scope||x?.version!==1||typeof x.enabled!=='boolean'||![x.done,x.prepared].every(a=>Array.isArray(a)&&a.length<=60&&a.every(validMonth)))return fallback;
    return {enabled:x.enabled,done:x.done,prepared:x.prepared};
  }catch{return fallback;}
}
export function changeReminder(store,scope,action,month){
  if(!scope)throw Error('请先核对当前分区。');
  const pref=reminderState(store,scope);
  if(action==='enable'||action==='disable')pref.enabled=action==='enable';
  else if(!pref.enabled)return pref;
  else{
    if(!validMonth(month)||!['done','prepared','reset'].includes(action))throw Error('复盘月份或操作无效。');
    for(const k of ['done','prepared']){
      const keep=pref[k].filter(m=>m!==month);
      if(action===k)keep.push(month);
      pref[k]=keep.slice(-60);
    }
  }
  store.setItem(key(scope),JSON.stringify({version:1,...pref}));
  return pref;
}
export function reviewHint(pref,now=new Date()){
  const month=lastMonth(now);
  if(!pref.enabled||pref.done.includes(month))return null;
  return {month,prepared:pref.prepared.includes(month)};
}
export function reminderBanner(pref,now=new Date()){
  const hint=reviewHint(pref,now);
  if(!hint)return '';
  const {month,prepared}=hint;
  return '<aside class="month-hint"><button type="button" data-action="month-review">'+
    '<strong>'+month+' · '+(prepared?'复盘文件已准备':'月度复盘')+'</strong><small>'+
    (prepared?'核对下载或接收结果，避免重复提交':'先选范围，在本机核对')+'</small></button>'+
    '<button type="button" data-review-dismiss="'+month+'">'+(prepared?'已处理':'跳过这期')+'</button></aside>';
}
export function reminderOptions(pref,now=new Date()){
  const month=lastMonth(now);
  return '<details class="review-reminder"><summary>月初提醒 · 本机'+(pref.enabled?'已开启':'未开启')+'</summary>'+
    '<p>每月打开今天或记录时，提示整理上月资料。只在本设备当前分区生效。可换月份补做，关闭后仍能手动导出。不会自动发包或调用模型。</p>'+
    '<button type="button" class="secondary" data-review-switch="'+(pref.enabled?'disable':'enable')+'">'+
    (pref.enabled?'关闭月初提醒':'开启月初提醒')+'</button>'+
    (pref.enabled&&pref.done.includes(month)?'<button type="button" class="secondary" data-review-switch="reset">恢复上期提醒</button>':'')+'</details>';
}
export function wholeMonth(period){
  const month=period?.start?.slice(0,7);
  if(!validMonth(month))return '';
  const dates=reviewPeriod({month});
  return dates.start===period.start&&dates.end===period.end?month:'';
}
// Same content, including media and questions, AND identical local references
// are required. A same-named replacement with a new ID must get a different receipt.
export async function resumeExport(s,bundle,owner){
  if(!owner)throw Error('请先核对资料分区。');
  const {request,receipt}=bundle;
  const prior=(s.reviewBatches||[]).filter(x=>x.owner===owner&&x.timeZone===receipt.timeZone&&
    x.period.start===receipt.period.start&&x.period.end===receipt.period.end);
  if(!prior.length)return bundle;
  const recordKeys=items=>items.map(r=>[r.ref,r.id,r.kind,r.role,r.revision,r.work,r.sourceCheck]);
  const basis=await reviewDigest(recordKeys(receipt.records));
  for(const x of prior.reverse()){
    if(await reviewDigest(recordKeys(x.records))!==basis)continue;
    const same={...request,batchId:x.id,createdAt:x.createdAt};
    if(await reviewDigest(same)===x.digest){
      const {owner:scope,...original}=x;
      return {request:same,receipt:original,resumed:true};
    }
  }
  return {...bundle,otherVersion:true};
}
