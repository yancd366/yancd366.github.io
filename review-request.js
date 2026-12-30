// Offline projection only. The request may leave this device after preview.
// Keep the receipt (source IDs and revision checks) in the originating scope.
import {publicActivities} from './catalog.js';
import {recordedActivityId} from './training-identity.js';
import {recordedSetGroups} from './training.js';
import {materialLabel,workKey} from './collection-search.js';
import {followURL} from './follow-record.js';
import {reviewTask} from './review-task.js';
import {currentList,topicOptions,topicActivityIds} from './specialties.js';
import {experienceDetail,experienceRows} from './experiences.js';

export const REQUEST_FORMAT='xundong-review-request-v1';
export const RECEIPT_FORMAT='xundong-review-receipt-v1';
export const reviewDefaults={training:true,knowledge:true,activities:true,templates:true,sets:false,
  text:false,personal:false,body:false,feedback:false,links:false,context:false,undated:false,decisions:false,specialties:false,experiences:false,segments:false,corrections:false};
const optionsOf=input=>Object.fromEntries(Object.entries(reviewDefaults).map(([key,d])=>[key,input[key]===undefined?d:input[key]===true]));
const isoDay=d=>d.toISOString().slice(0,10);
const dayOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&isoDay(new Date(s))===s;
const validID=s=>typeof s==='string'&&/^[-\w:.]{1,150}$/.test(s);
function formatter(zone){
  try{return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,day:'2-digit',month:'2-digit',year:'numeric'});}
  catch{throw Error('请选择有效的时区。');}
}
export function reviewPeriod(input){
  const timeZone=input.timeZone||new Intl.DateTimeFormat().resolvedOptions().timeZone;
  formatter(timeZone);
  let {start,end,month}=input;
  if(month){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||start||end)throw Error('请选择一个有效月份，或单独选择日期区间。');
    start=month+'-01';
    const last=new Date(start);last.setUTCMonth(last.getUTCMonth()+1,0);end=isoDay(last);
  }
  if(!dayOK(start)||!dayOK(end)||start>end)throw Error('请核对复盘日期范围。');
  return {start,end,timeZone};
}
const latest=(...values)=>values.filter(t=>Number.isFinite(Date.parse(t))).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
const personalCard=k=>k.sourceKind==='self'||k.personalSourceUrl||(!k.url&&!k.captureId&&!k.sourceTitle);

// Candidate labels and keys are local UI, never serialized as part of a request.
export function reviewInventory(state,options){
  const flags=optionsOf(options),{start,end,timeZone}=reviewPeriod(options),f=formatter(timeZone);
  if(flags.experiences&&(!flags.body||!flags.personal))throw Error('个人经历包含私人原话，请同时勾选我的笔记和身体随记，并逐项核对范围。');
  if(flags.segments&&(!flags.knowledge||!flags.text))throw Error('视频选段需要同时勾选收藏与知识、正文。');
  const day=value=>dayOK(value)?value:Number.isFinite(Date.parse(value))?f.format(new Date(value)):null;
  const within=x=>x&&x>=start&&x<=end;
  const all=[],linked=new Set();
  const add=(kind,row,label,when,changed,extra={})=>{
    const at=day(when),modified=day(changed);
    const role=within(at)?'period':!at?'undated':at<start&&within(modified)?'revision':at<start?'context':'later';
    if(role==='later'||(role==='undated'&&!flags.undated))return;
    const record={kind,key:kind+':'+row.id,id:row.id,day:at,modified,role,label,row,...extra};
    all.push(record);
    if(role==='context')return;
    if(kind==='session')for(const item of row.items){
      if(item.followRecord?.knowledgeId)linked.add('knowledge:'+item.followRecord.knowledgeId);
      if(flags.personal&&item.trialRef?.knowledgeId)linked.add('knowledge:'+item.trialRef.knowledgeId);
      if(recordedActivityId(item))linked.add('activity:'+recordedActivityId(item));
    }
    if(kind==='feedback')linked.add('knowledge:'+row.knowledgeId);
    if(kind==='experience')for(const r of extra.targets)linked.add(r.key);
    if(kind==='knowledge')for(const id of row.activityIds||[])linked.add('activity:'+id);
    if(kind==='template')for(const item of row.items)if(item.activityId)linked.add('activity:'+item.activityId);
    if(kind==='specialty'){
      for(const x of row.sources)linked.add('knowledge:'+x.knowledgeId);
      for(const id of topicActivityIds(row))linked.add('activity:'+id);
    }
  };
  if(flags.training)for(const s of state.sessions||[])add('session',s,'训练 · '+s.items.filter(i=>i.status==='completed').length+' 项',
    s.endedAt,latest(s.updatedAt,s.recordedAt));
  const captures=new Map((state.captures||[]).map(c=>[c.knowledgeId,c]));
  if(flags.knowledge)for(const k of state.knowledge||[]){
    const c=captures.get(k.id);
    if(!flags.personal&&(personalCard(k)||(!k.url&&!c?.rawUrl&&c?.platform==='other')))continue;
    add('knowledge',k,k.title,k.createdAt||c?.capturedAt,latest(k.updatedAt,c?.updatedAt),{capture:c});
  }
  if(flags.activities)for(const a of state.personalActivities||[])if(a.status==='confirmed')add('activity',a,a.name,a.createdAt,a.updatedAt);
  if(flags.templates)for(const t of state.savedPlans||[])add('template',t,t.name,t.createdAt,t.updatedAt);
  if(flags.specialties)for(const t of state.specialties||[])add('specialty',t,t.name,t.createdAt,t.updatedAt);
  if(flags.feedback)for(const r of state.sourceFeedback||[])add('feedback',r,'练后反馈',r.date,latest(r.createdAt,r.updatedAt));
  if(flags.personal)for(const n of state.notes||[])add('note',n,'动作心得',n.createdAt||n.updatedAt,n.updatedAt);
  if(flags.body)for(const o of state.observations||[])add('observation',o,'身体随记',o.createdAt,o.updatedAt);
  if(flags.experiences){
    const kinds={sessions:'session',observations:'observation',knowledge:'knowledge',sourceFeedback:'feedback'};
    const rows=experienceRows(state);
    const byId=new Map(state.sessions.map(s=>[s.id,s]));
    for(const e of state.experiences||[]){
      const targets=experienceDetail(state,e,rows).linked.map(r=>({key:kinds[r.kind]+':'+r.id,
        ...(r.kind==='sessions'?{exerciseIndex:byId.get(r.id).items.findIndex(i=>i.id===r.itemId)}:{})}));
      add('experience',e,e.title,e.end,e.updatedAt,{targets});
    }
  }
  if(flags.corrections)for(const x of state.corrections||[])add('correction',x,'日常纠错 · '+x.actual.slice(0,40),x.createdAt,x.updatedAt);
  if(flags.body)for(const a of state.assessments||[])add('assessment',a,'身体观察',a.observedAt||a.createdAt,a.updatedAt);
  return all.filter(x=>x.role!=='context'||flags.context&&linked.has(x.key))
    .sort((a,b)=>String(b.day||'').localeCompare(a.day||'')||a.key.localeCompare(b.key));
}

const forbidden=/(?:登录码|邀请码|访问码|投递码|口令|密码|密钥|api[_ -]?key|authorization|bearer|(?:access|refresh)[_-]?token)\s*[:：= ]|(?:sk-|LTAI)[\w-]{10,}|xd(?:-session-v1|-drop-v1|1)\./i;
const sensitive=/疼|痛|不适|不舒服|就医|医院|受伤|诊断|治疗|病史|患者|麻木|头晕|处方/;
const urls=/(?:https?:\/\/|www\.)[^\s，；。]+/gi;
function cleanText(value,scope,max=500){
  const s=typeof value==='string'?value.replace(urls,'[链接另选]').trim():'';
  if(forbidden.test(s.normalize('NFKC')))throw Error('所选文字中疑似含凭据或登录码，请取消该项或先移除敏感内容。');
  if(!scope.body&&sensitive.test(s))return '[身体相关文字未选]';
  return s.slice(0,max);
}
function safeLink(value){
  if(!value)return undefined;
  const u=new URL(followURL(value));u.hash='';
  for(const k of [...u.searchParams.keys()]){
    if(/token|auth|secret|password|cookie|signature|session|ticket|passcode|access.?key|api.?key|^code$/i.test(k))throw Error('链接可能含凭据，请移除链接后重试。');
    if(/^utm_|^share_|^spm$|^sharefrom$|^from$/i.test(k))u.searchParams.delete(k);
  }
  if(forbidden.test(u.href))throw Error('链接疑似含登录凭据。');
  return u.href;
}
const numeric=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const libraryFor=s=>new Map([...publicActivities,...(s.personalActivities||[])].map(a=>[a.id,a]));
function exerciseData(i,scope,refs,library){
  const id=recordedActivityId(i),a=library.get(id),video=i.followRecord;
  const data={name:cleanText(i.customName||i.activitySnapshot?.name||a?.name,scope,120),status:i.status==='completed'?'completed':'skipped'};
  if(id)data.activityRef=refs.get('activity:'+id);
  if(scope.personal&&i.trialRef)data.trialSourceRef=refs.get('knowledge:'+i.trialRef.knowledgeId);
  if(i.activityMatch?.activityId&&a)data.confirmedName=cleanText(a.name,scope,120);
  if(video){
    data.sourceRef=refs.get('knowledge:'+video.knowledgeId);
    data.videoMinutes=video.videoDurationMs?video.videoDurationMs/60000:null;
    if(scope.links)data.url=safeLink(video.url);
  }
  if(data.status!=='completed')return data;
  data.actualMinutes=numeric(i.actualMinutes);
  if(video)data.completion=video.completion;
  const sets=i.actualSetDetails||[];
  data.setCount=sets.length?recordedSetGroups(sets).length:numeric(i.actualSets);
  if(scope.sets){
    if(Array.isArray(i.activitySnapshot?.equipment))data.equipment=i.activitySnapshot.equipment.map(x=>cleanText(x,scope,40));
    data.sets=sets.map(x=>({reps:numeric(x.reps),seconds:numeric(x.seconds),loadKg:numeric(x.loadKg),
      ...(x.recordedEquipment?{equipment:cleanText(x.recordedEquipment,scope,40)}:{}),
      ...(x.studioGroupKind?{group:cleanText(x.studioGroupKind,scope,25)}:{}),
      basis:cleanText(x.loadBasis,scope,20)||'unknown',phase:cleanText(x.phase,scope,20)||'unknown',side:cleanText(x.side,scope,20)||'unknown',
      ...(scope.feedback&&x.feeling?{feeling:cleanText(x.feeling,scope,30)}:{})}));
    if(!sets.length&&(i.actualReps!=null||i.actualLoadKg!=null))data.legacy={reps:numeric(i.actualReps),loadKg:numeric(i.actualLoadKg),basis:'unknown'};
  }
  if(scope.feedback&&i.feedback)data.feedback=cleanText(i.feedback,scope);
  return data;
}

function project(item,scope,refs,workIds,library){
  const {row:x,kind,capture:c,day,modified}=item;
  const str=v=>cleanText(v,scope);
  const data={day,modified};
  if(kind==='session'){
    data.actualMinutes=numeric(x.actualMinutes);
    data.exercises=x.items.map(i=>exerciseData(i,scope,refs,library));
    if(scope.feedback){data.feedback=str(x.feedback);data.effort=numeric(x.effort);}
  }else if(kind==='knowledge'){
    data.title=str(x.title);
    data.stage=x.linkOnly?'link':x.status==='saved'?'saved':'inbox';
    data.material=!c&&x.linkOnly?'仅链接':materialLabel(scope.segments?c:c?{...c,focusSegments:[]}:c);
    data.tags=(x.topics||[]).map(str);
    if(scope.segments&&c?.focusSegments?.length)data.segments=c.focusSegments.map(v=>({
      title:str(v.name),startMs:v.startMs,endMs:v.endMs,
      observations:v.evidence.map(e=>({kind:'checked_frame_observation',atMs:e.startMs,quote:str(e.quote)}))
    }));
    if(x.url||c?.rawUrl){
      const key=workKey(x,c);
      if(!workIds.has(key))workIds.set(key,'work-'+(workIds.size+1));
      data.work=workIds.get(key);
    }
    if(scope.links)data.url=safeLink(x.url||c?.rawUrl||x.personalSourceUrl);
    if(scope.text){
      data.excerpts=[c?.shareText,c?.noteBody,c?.transcript?.text].filter(Boolean).map(t=>cleanText(t,scope,4000));
      data.quotes=[...(x.claims||[]),...(x.planPoints||[])].filter(v=>v.evidenceQuote).map(v=>({
        quote:str(v.evidenceQuote),kind:str(v.evidenceKind),startMs:numeric(v.startMs),endMs:numeric(v.endMs),image:numeric(v.imageIndex)}));
      if(!x.linkOnly&&x.status==='saved')data.priorSummary=str(x.text);
    }
    if(scope.personal){
      if(c?.userNote)data.myNote=str(c.userNote);
      if(x.trialIdeas?.length)data.ideas=x.trialIdeas.map(v=>({text:str(v.text),when:str(v.trigger),status:str(v.status||'unconfirmed')}));
    }
    data.activityRefs=(x.activityIds||[]).map(id=>refs.get('activity:'+id)).filter(Boolean);
  }else if(kind==='activity'){
    data.name=str(x.name);data.category=str(x.category);
    if(scope.text){data.description=str(x.description);data.steps=(x.steps||[]).map(str);}
    if(scope.personal&&x.personalNote)data.myNote=str(x.personalNote);
  }else if(kind==='template'){
    data.name=str(x.name);data.plannedMinutes=numeric(x.request?.minutes);
    data.items=x.items.map(i=>({name:str(i.customName||library.get(i.activityId)?.name),activityRef:refs.get('activity:'+i.activityId),plannedMinutes:numeric(i.plannedMinutes)}));
  }else if(kind==='specialty'){
    data.name=str(x.name);
    data.current=currentList(x).items.map(i=>str(i.name));
    data.options=topicOptions(x).map(i=>({kind:i.kind,name:str(i.name),activityRef:refs.get('activity:'+i.activityId)}));
    data.sources=x.sources.map(v=>refs.get('knowledge:'+v.knowledgeId)).filter(Boolean);
  }else if(kind==='feedback'){
    data.sourceRef=refs.get('knowledge:'+x.knowledgeId);
    data.note=str(x.note);data.practiced=str(x.practiced);data.practice=str(x.practice);data.nextUse=str(x.nextUse);
  }else if(kind==='correction'){
    data.kind=x.kind;data.location=x.location;data.actual=str(x.actual);data.expected=str(x.expected);
    data.stage=x.status;data.verification=str(x.verification);
    if(x.knowledgeId)data.sourceRef=refs.get('knowledge:'+x.knowledgeId);
  }else if(kind==='experience'){
    data.title=str(x.title);data.start=x.start;data.end=x.end;
    data.recollection=cleanText(x.story,scope,3000);
    data.reportedAdvice=cleanText(x.advice,scope,3000);
    if(scope.feedback)data.laterFeeling=cleanText(x.later,scope,3000);
    data.sources=item.targets.filter(r=>refs.has(r.key)).map(({key,...rest})=>({ref:refs.get(key),...rest}));
  }else if(kind==='observation'||kind==='note'){
    data.text=str(x.text);
    if(kind==='note')data.activity=str(library.get(x.activityId)?.name);
  }else if(kind==='assessment'){
    data.note=str(x.note);data.signal=str(x.signal);data.areas=(x.bodyAreas||[]).map(str);
  }
  return JSON.parse(JSON.stringify(data));
}
export function reviewStats(items){
  const sessions=items.filter(x=>x.kind==='session'&&x.role==='period'&&x.data.exercises.some(i=>i.status==='completed'));
  const videos=sessions.flatMap(s=>s.data.exercises.filter(i=>i.completion&&i.status==='completed'));
  const known=sessions.filter(x=>x.data.actualMinutes!=null);
  return {sessions:sessions.length,minutes:known.length?known.reduce((n,x)=>n+x.data.actualMinutes,0):null,
    unreported:sessions.length-known.length,followCount:videos.length,followMinutes:videos.some(i=>i.actualMinutes!=null)?videos.reduce((n,i)=>n+(i.actualMinutes||0),0):null,
    followUnreported:videos.filter(x=>x.actualMinutes==null).length};
}
export async function reviewDigest(value){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
  return [...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
export async function buildReviewRequest(state,options,{now=new Date(),batchId=crypto.randomUUID(),owner=null}={}){
  if(!validID(batchId))throw Error('复盘编号无效。');
  if(options.selected!=null&&(!Array.isArray(options.selected)||!options.selected.every(x=>typeof x==='string')))throw Error('所选范围无效。');
  if(options.questions!=null&&(!Array.isArray(options.questions)||options.questions.length>10||options.questions.some(x=>typeof x!=='string'||x.length>300)))throw Error('最多列 10 个问题，每题不超过 300 字。');
  for(const k of Object.keys(reviewDefaults))if(options[k]!==undefined&&typeof options[k]!=='boolean')throw Error('复盘授权选项无效。');
  const {start,end,timeZone}=reviewPeriod(options),scope=optionsOf(options);
  const inventory=reviewInventory(state,options);
  const wanted=options.selected==null?null:new Set(options.selected);
  const chosen=inventory.filter(v=>!wanted||wanted.has(v.key));
  if(wanted&&(wanted.size!==chosen.length||wanted.size!==options.selected.length))throw Error('所选资料或范围已变化，请重新选择。');
  const refs=new Map(chosen.map((v,i)=>[v.key,'r'+(i+1)])),workIds=new Map();
  const records=[],items=[],context=[],gaps=[],library=libraryFor(state);
  for(const v of chosen){
    const ref=refs.get(v.key),data=project(v,scope,refs,workIds,library);
    const revision=await reviewDigest(data);
    const entry={ref,kind:v.kind,role:v.role,revision,data};
    (v.role==='context'?context:items).push(entry);
    records.push({ref,kind:v.kind,id:v.id,role:v.role,revision,...(data.work?{work:data.work,
      sourceCheck:await reviewDigest(workKey(v.row,v.capture))}:{})});
  }
  const stats=reviewStats(items);
  if(!items.length)gaps.push('所选时间范围内没有已选条目。');
  if(!scope.training||chosen.length<inventory.length)gaps.push('仅含所选资料，不代表全部历史。');
  if(stats.unreported)gaps.push('部分训练没有记录整场时长。');
  if(!scope.text)gaps.push('未选择原文，标题仅供定位。');
  if(!scope.undated)gaps.push('未纳入无法确认日期的条目。');
  if(inventory.some(x=>x.role==='revision'))gaps.push('历史修订按原日期归属，不计入本期训练。');
  if(!scope.body)gaps.push('身体相关原话默认不提供，请勿据此推断当前身体状态。');
  if(scope.experiences)gaps.push('经历按结束日归属，来源仅含所选资料。exerciseIndex 从零起算，自述与他人建议不作为实练或效果证明。');
  if(scope.corrections)gaps.push('纠错记录为本人描述。请根据实际与预期的差异提出可复查的步骤，不能将其视为已经验证的训练事实。');
  if(scope.segments)gaps.push('选段仅含本人核对过的 AI 画面观察，无法代表完整动作、口播或未取样部分。');
  const questions=(options.questions||[]).map(x=>cleanText(x,scope,300)).filter(Boolean).slice(0,10);
  if(scope.decisions&&!owner)throw Error('仅可在当前资料分区选择上次处理决定。');
  const priorDecisions=scope.decisions?(state.reviewDecisions||[]).filter(x=>x.owner===owner&&
    Date.parse(x.updatedAt||x.at)<=+now&&formatter(timeZone).format(new Date(x.updatedAt||x.at))<=end)
    .sort((a,b)=>Date.parse(b.updatedAt||b.at)-Date.parse(a.updatedAt||a.at)).slice(0,50)
    .map(x=>({kind:x.kind,title:cleanText(x.title,scope,60),outcome:x.status,...(x.issue?{issue:x.issue}:{}),reason:cleanText(x.reason,scope,300),correction:cleanText(x.editText,scope,500)})):[];
  const request={format:REQUEST_FORMAT,batchId,createdAt:now.toISOString(),period:{start,end},timeZone,task:reviewTask(),
    scope:{...scope,partial:!scope.training||!scope.knowledge||chosen.length!==inventory.length},questions,items,context,stats,priorDecisions,gaps};
  const json=JSON.stringify(request);
  if(forbidden.test(json)||new TextEncoder().encode(json).length>5000000)throw Error('存在疑似凭据或文件过大，请缩小复盘范围。');
  const receipt={format:RECEIPT_FORMAT,id:batchId,createdAt:request.createdAt,period:request.period,timeZone,scope,records,digest:await reviewDigest(request)};
  return {request,receipt};
}
export async function verifyReviewSources(state,receipt){
  if(receipt?.format!==RECEIPT_FORMAT||!Array.isArray(receipt.records))throw Error('找不到可核对的本机复盘凭据。');
  const opts={...receipt.scope,...receipt.period,timeZone:receipt.timeZone};
  const current=new Map(reviewInventory(state,opts).map(r=>[r.key,r]));
  const refs=new Map(receipt.records.map(r=>[r.kind+':'+r.id,r.ref])),workIds=new Map();
  const result=[],library=libraryFor(state);
  for(const r of receipt.records){
    const v=current.get(r.kind+':'+r.id);
    if(!v){result.push({ref:r.ref,status:'missing'});continue;}
    if(r.work){
      const key=workKey(v.row,v.capture);
      if(r.sourceCheck!==await reviewDigest(key)){result.push({ref:r.ref,status:'changed'});continue;}
      workIds.set(key,r.work);
    }
    const data=project(v,opts,refs,workIds,library);
    const same=v.role===r.role&&await reviewDigest(data)===r.revision;
    result.push({ref:r.ref,status:same?'same':'changed',...(same?{data}:{})});
  }
  return result;
}
