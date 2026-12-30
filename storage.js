import {checkTemporaryKey,checkActivityMatch} from './training-identity.js';
import {SOURCE_FORMS} from './source-outline.js';
import {validateTopics} from './specialties.js';
import {validateExperiences} from './experiences.js';
import {validateCorrection} from './corrections.js';
import {validateRevisions} from './template-versions.js';
import {checkFocusSegments} from './clip-window.js';
import {validatePlanDecision} from './plan-adjustments.js';
import {validateReceipt,validateDecision} from './review-receipt.js';
import {validateFollowItem,followTotals,followURL} from './follow-record.js';
import { initialState,safeURL } from './domain.js';
import { publicActivities,goals,places,equipmentLabels } from './catalog.js';
import { validateSets } from './training.js';
import { normalizeAssessment } from './abilities.js';
import {mediaIdOK} from './activity-media.js';
import {validateFollowAlong} from './follow-along.js';
import {validateDaily} from './daily-practice.js';
import {validateFeedback} from './source-feedback.js';
import {validateSourceExtrasShape} from './source-brief.js';
import {plannerOrder} from './planner-layout.js';
import {regionExtras} from './activity-regions.js';
import {validateSourceExtractions} from './source-extractions.js';
import {validateScenesStore,reconcileSceneDays} from './movement-scenes.js';
import {validateStoredTrainingFeatures} from './training-features.js';
import {validateStudioShape,studioDataForStorage} from './training-studio.js';
const publicIds=publicActivities.map(a=>a.id);
const id=x=>typeof x==='string'&&/^[-_a-zA-Z0-9:.]{1,150}$/.test(x);
const array=(x,name)=>{if(!Array.isArray(x)||x.length>10000)throw new Error(`${name} 格式无效`);return x;};
export function normalizeStore(data){
  if(!data||data.schemaVersion!==1||typeof data.profile!=='object')throw new Error('备份版本或档案格式无效。');
  const base=initialState(),s=structuredClone(data);
  if(s.reviewDecisions!=null){
    const decisions=array(s.reviewDecisions,'复盘回执');
    for(const row of decisions)validateDecision(row);
    if(new Set(decisions.map(x=>x.id)).size!==decisions.length)throw Error('复盘处理回执重复。');
  }
  if(s.reviewBatches!=null){
    const rows=array(s.reviewBatches,'复盘索引');
    for(const row of rows)validateReceipt(row);
    if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('复盘编号重复。');
  }
  if(s.studioDraft!=null){validateStudioShape(s.studioDraft);if(!s.draft)s.draft=s.studioDraft;else s.parkedStudioDraft=s.studioDraft;delete s.studioDraft;}
  if(s.plannedRunDraft&&!s.draft){s.draft=s.plannedRunDraft;delete s.plannedRunDraft;}
  validateStudioShape(s.parkedStudioDraft);
  for(const i of s.parkedStudioDraft?.items||[])validateFollowItem(i);
  if(s.dailyPractice!=null)validateDaily(s.dailyPractice);
  validateScenesStore(s);
  validateStudioShape(s.draft);for(const session of s.sessions||[])validateStudioShape(session.planSnapshot);
  if(s.settings?.plannerSectionOrder!=null)s.settings.plannerSectionOrder=plannerOrder(s.settings.plannerSectionOrder);
  for(const p of s.personalActivities||[]){if(p.extraRegions!=null&&!Array.isArray(p.extraRegions)||p.customRegions!=null&&!Array.isArray(p.customRegions))throw Error('个人动作补充部位格式无效。');if((p.extraRegions||[]).some(x=>typeof x!=='string')||(p.customRegions||[]).some(x=>typeof x!=='string'))throw Error('部位标签必须是文字。');const x=regionExtras(p);Object.assign(p,x);if(x.customRegions.length&&p.planningUse==='allowed')throw Error('带自定义部位的动作暂不支持自动安排。');}
  for(const p of s.personalActivities||[]){const w=p.source?.webSearch;if(w!=null&&(!safeURL(w.url)||typeof w.title!=='string'||typeof w.userText!=='string'||w.userText.length>4000||!['source_quote','my_description'].includes(w.mode)||w.verified!==false))throw Error('网页动作来源格式无效。');}
  for(const k of s.knowledge||[]){const w=k.webActionSource;if(w!=null&&(!safeURL(w.url)||typeof w.title!=='string'||typeof w.userText!=='string'||w.userText.length>4000||!['source_quote','my_description'].includes(w.mode)||w.verified!==false))throw Error('网页动作来源知识格式无效。');}
  if(s.sourceFeedback!=null){array(s.sourceFeedback,'实践反馈');const seen=new Set();for(const x of s.sourceFeedback){validateFeedback(x);if(seen.has(x.id)||!s.knowledge?.some(k=>k.id===x.knowledgeId))throw new Error('实践反馈重复或原收藏不存在。');seen.add(x.id);}}
  for(const item of [...(s.knowledge||[]),...(s.captures||[])]){validateSourceExtrasShape(item);if(item.cardDraft)validateSourceExtrasShape(item.cardDraft);}
  // 备份里的个人动作 ID 也算已知动作（训练记录、心得、收藏可能引用它们）。
  const known=new Set([...publicIds,...(Array.isArray(s.personalActivities)?s.personalActivities.map(p=>p?.id).filter(Boolean):[])]);
  for(const p of [s.draft,s.parkedStudioDraft])if(p?.studioVersion===1)for(const i of p.items)if(i.activityId&&!known.has(i.activityId)){i.studioFormerActivityId=i.activityId;i.activityId=null;i.customName=i.activitySnapshot?.name||i.customName||'旧动作（未关联）';}
  validateSourceExtractions(s,known);
  for(const k of ['sessions','notes','knowledge','observations'])array(s[k],k);
  s.specialties??=[];
  s.experiences??=[];
  validateExperiences(s.experiences);
  s.corrections??=[];
  array(s.corrections,'纠错记录').forEach(validateCorrection);
  if(new Set(s.corrections.map(x=>x.id)).size!==s.corrections.length)throw Error('纠错记录编号重复。');
  validateTopics(s,known);
  if(s.captures!=null)array(s.captures,'captures');
  if(s.creatorProfiles!=null)array(s.creatorProfiles,'creatorProfiles');
  if(s.savedPlans!=null)array(s.savedPlans,'savedPlans');
  for(const t of s.savedPlans||[])if(t){
    validateRevisions(t,known);
    for(const v of t.versions||[])for(const row of v.items)validatePlanDecision(row);
  }
  for(const t of s.savedPlans||[])if(Array.isArray(t?.items))for(const row of t.items){
    validatePlanDecision(row);
    checkTemporaryKey(row);
    if(row?.customName!=null&&(row.activityId!=null||typeof row.customName!=='string'||!row.customName.trim()||row.customName.length>120))throw Error('模板临时动作名称无效。');
  }
  if(s.activityUses!=null)array(s.activityUses,'activityUses');
  if(s.topicCards!=null)array(s.topicCards,'topicCards');
  if(s.personalActivities!=null)array(s.personalActivities,'personalActivities');
  if(s.activityMedia!=null){array(s.activityMedia,'activityMedia');const seen=new Set();for(const m of s.activityMedia){if(!id(m.id)||seen.has(m.id)||!known.has(m.activityId)||!mediaIdOK(m.thumbnailId)||!['image_post','video_frame'].includes(m.kind)||typeof m.caption!=='string')throw new Error('动作配图格式无效。');seen.add(m.id);}}
  for(const k of ['name','goalText','bodyNotes'])if(typeof s.profile[k]!=='string')throw new Error('档案文字格式无效。');
  if(!goals[s.profile.focus]||!['beginner','regular'].includes(s.profile.experience)||!Array.isArray(s.profile.equipment)||s.profile.equipment.some(e=>!equipmentLabels[e]))throw new Error('档案选项无效。');
  for(const group of [s.notes,s.knowledge,s.observations,s.sessions,s.captures||[]]){
    const seen=new Set();for(const x of group){if(!id(x.id)||seen.has(x.id))throw new Error('记录 ID 无效或重复。');seen.add(x.id);}
  }
  const checkItem=i=>{validatePlanDecision(i);checkTemporaryKey(i);validateFollowItem(i);if(!id(i.id)||!['pending','completed','skipped'].includes(i.status))throw new Error('训练项目格式无效。');if(i.activityId&&!known.has(i.activityId))throw new Error('备份引用了当前动作库没有的动作。');if(i.actualSetDetails)validateSets(i.actualSetDetails);};
  if(s.draft?.source==='free'){
    const c=s.draft.freeConfig;
    if(!c||!['all','warmup','main','cooldown'].includes(c.phase)||!['all','chest','back','shoulders','arms','core','hips_legs','forearms_wrists','calves_ankles','neck'].includes(c.region)||typeof c.search!=='string'||!['home','office','gym'].includes(s.draft.request?.place))throw new Error('自由训练草稿格式无效。');
    array(s.draft.items,'自由训练项目').forEach(checkItem);
  }
  for(const session of s.sessions){
    if(!Number.isFinite(Date.parse(session.endedAt)))throw new Error('训练日期无效。');
    if(session.actualMinutes!=null&&(!Number.isFinite(session.actualMinutes)||session.actualMinutes<=0||session.actualMinutes>1440))throw new Error('训练时长无效。');
    if(session.actualPlace!=null&&!Object.hasOwn(places,session.actualPlace))throw new Error('训练场地无效。');
    array(session.items,'训练项目').forEach(checkItem);
    for(const item of session.items){checkActivityMatch(item,known);checkTrialOrigin(item);}
    followTotals(session.items,session.actualMinutes);
    for(const i of session.planSnapshot?.items||[])validateFollowItem(i);
  }
  for(const n of s.notes){if(!known.has(n.activityId)||typeof n.text!=='string')throw new Error('心得格式无效。');n.history=n.history||[];array(n.history,'心得历史');}
  for(const k of s.knowledge){if(typeof k.title!=='string'||typeof k.text!=='string'||!Array.isArray(k.activityIds)||k.activityIds.some(x=>!known.has(x)))throw new Error('知识条目格式无效。');if(k.contentType!=null&&typeof k.contentType!=='string')throw new Error('知识内容分类无效。');if(k.planPoints!=null){array(k.planPoints,'训练方案要点');for(const p of k.planPoints)if(typeof p?.kind!=='string'||typeof p?.text!=='string'||typeof p?.evidenceQuote!=='string')throw new Error('训练方案要点格式无效。');}k.contentType ||= null;k.planPoints ||= [];}
  for(const k of s.knowledge)if(k.followAlong!=null)validateFollowAlong(k.followAlong);
  for(const k of s.knowledge){
    if(k.personalSourceUrl!=null&&(!k.personalSourceUrl||followURL(k.personalSourceUrl)!==k.personalSourceUrl))throw Error('个人来源链接无效。');
    if(k.trialIdeas!=null){
      const used=new Set();
      for(const entry of array(k.trialIdeas,'待学内容')){
        for(const field of ['unrelatedAt','pickedAt','intendedAt'])if(entry?.[field]!=null&&(typeof entry[field]!=='string'||!Number.isFinite(Date.parse(entry[field]))))throw Error('收藏用途的日期无效。');
        if(entry?.status!=null&&!['pending','reference','later','muted','tried','favorite'].includes(entry.status)||
          entry?.trigger!=null&&(typeof entry.trigger!=='string'||entry.trigger.length>80)||
          entry?.activityId!=null&&!known.has(entry.activityId)||
          entry?.status==='later'&&!Number.isFinite(Date.parse(entry.resumeAfter))||
          entry?.updatedAt!=null&&!Number.isFinite(Date.parse(entry.updatedAt)))throw Error('待学用途或关联动作无效。');
        if(!id(entry?.id)||used.has(entry.id)||typeof entry.text!=='string'||!entry.text.trim()||entry.text.length>500||!Number.isFinite(Date.parse(entry.createdAt)))throw Error('待学内容无效或重复。');
        used.add(entry.id);
      }
    }
    if(k.primaryShareUse!=null&&!['follow','actions','summary','bookmark'].includes(k.primaryShareUse))throw Error('收藏主分类无效。');
    if(k.packImageIds!=null&&(!Array.isArray(k.packImageIds)||k.packImageIds.length>200||k.packImageIds.some(id=>!/^pack-[a-f0-9]{64}$/.test(id))))throw Error('资料包图片引用无效。');
    validateStoredTrainingFeatures(k.trainingFeatures);
    if(k.activityTrainingFeatures!=null){
      if(typeof k.activityTrainingFeatures!=='object'||Array.isArray(k.activityTrainingFeatures))throw Error('动作标签格式无效。');
      for(const [activityId,features] of Object.entries(k.activityTrainingFeatures)){
        if(!id(activityId))throw Error('动作标签引用无效。');
        validateStoredTrainingFeatures(features);
      }
    }
  }
  for(const c of s.captures||[]){
    if(c.structure!=null&&(!Object.hasOwn(SOURCE_FORMS,c.structure.form)||typeof c.structure.form!=='string'||typeof c.structure.signature!=='string'||c.structure.signature.length>100))throw Error('作品形式无效。');
    if(c.savedFor!=null&&(!Array.isArray(c.savedFor)||c.savedFor.length>4||c.savedFor.some(x=>!['学动作','以后跟练','记住观点','参考方案'].includes(x))))throw Error('收藏用途格式无效。');
    if(c.sourceMedia!=null){
      if(!Array.isArray(c.sourceMedia)||c.sourceMedia.length>36)throw Error('来源配图缓存格式无效。');const seen=new Set();
      for(const m of c.sourceMedia){const key=m.kind==='image_post'?`image:${m.imageIndex}`:`frame:${m.segmentId}`;if(!['image_post','video_frame'].includes(m.kind)||!/^source-[a-f0-9]{64}$/.test(m.thumbnailId)||!/^[a-f0-9-]{36}$/i.test(m.sourceJobId)||!Number.isInteger(m.sourceIndex)||m.sourceIndex<0||m.sourceIndex>11||m.kind==='image_post'&&(!Number.isInteger(m.imageIndex)||m.imageIndex<0||m.imageIndex>11)||m.kind==='video_frame'&&(!id(m.segmentId))||seen.has(key))throw Error('来源配图缓存引用无效。');seen.add(key);}
    }
    if(typeof c.knowledgeId!=='string'||typeof c.shareText!=='string'||typeof c.rawUrl!=='string'||typeof c.status!=='string')throw new Error('分享收件箱格式无效。');
    if(c.noteBody!=null&&(typeof c.noteBody!=='string'||c.noteBody.length>4000))throw new Error('平台笔记正文格式无效。');
    checkFocusSegments(c);
    if(c.manualSummary!=null&&(typeof c.manualSummary!=='string'||c.manualSummary.length>2000))throw new Error('个人视频总结格式无效。');
    if(c.manualContentType!=null&&typeof c.manualContentType!=='string')throw new Error('个人视频总结分类无效。');
    if(c.videoAnalysis?.frameCapture!=null){const f=c.videoAnalysis.frameCapture;if(!['requested','cached','failed'].every(k=>Number.isInteger(f[k])&&f[k]>=0&&f[k]<=12)||f.cached+f.failed>f.requested)throw new Error('Omni 取帧统计无效。');}
    for(const item of c.videoEvidence||[]){if(item.thumbnail&&(!/^[a-f0-9-]{36}$/i.test(item.thumbnail.jobId||'')||!Number.isInteger(item.thumbnail.index)||item.thumbnail.index<0||item.thumbnail.index>11))throw new Error('视频帧引用无效。');if(item.frameAtMs!=null&&(!Number.isFinite(item.frameAtMs)||item.frameAtMs<0||item.frameAtMs>30*60*1000))throw new Error('视频帧时间无效。');if(item.frameStatus!=null&&!['ready','extractor_unavailable','timeout','invalid_time','frame_unavailable'].includes(item.frameStatus))throw new Error('视频帧状态无效。');}
    c.imageEvidence ||= [];
    if(!Array.isArray(c.imageEvidence)||c.imageEvidence.length>12)throw new Error('图文识别记录格式无效。');
    const imageIndexes=new Set();
    for(const image of c.imageEvidence){
      if(!Number.isInteger(image?.imageIndex)||image.imageIndex<0||image.imageIndex>=12||imageIndexes.has(image.imageIndex)||typeof image.text!=='string'||image.text.length>1200)throw new Error('图文识别记录格式无效。');
      imageIndexes.add(image.imageIndex);
      if(image.thumbnail&&(!/^[a-f0-9-]{36}$/i.test(image.thumbnail.jobId||'')||image.thumbnail.index!==image.imageIndex))throw new Error('图文预览引用无效。');
    }
    c.liveVideoEvidence||=[];
    if(!Array.isArray(c.liveVideoEvidence)||c.liveVideoEvidence.length>12)throw new Error('动态小视频识别记录格式无效。');
    const liveIndexes=new Set();
    for(const item of c.liveVideoEvidence){
      if(!Number.isInteger(item?.imageIndex)||item.imageIndex<0||item.imageIndex>=12||liveIndexes.has(item.imageIndex)||!['analyzed','failed','skipped'].includes(item.status)||typeof item.text!=='string'||item.text.length>1000||item.status==='analyzed'&&!item.text)throw new Error('动态小视频识别记录格式无效。');
      liveIndexes.add(item.imageIndex);
      if(item.reason!=null&&!['duration_unsupported','no_video_address','media_invalid','live_video_too_large','media_unavailable','analysis_failed'].includes(item.reason))throw new Error('动态小视频失败原因无效。');if(item.coverThumbnail&&(!/^[a-f0-9-]{36}$/i.test(item.coverThumbnail.jobId||'')||item.coverThumbnail.index!==item.imageIndex))throw new Error('动态小视频原图引用无效。');
    }
  }
  {const seen=new Set();for(const p of s.creatorProfiles||[]){if(!id(p?.id)||seen.has(p.id))throw new Error('方法卡 ID 无效或重复。');seen.add(p.id);if(typeof p.creatorKey!=='string'||typeof p.title!=='string'||!Array.isArray(p.principles)||(p.activityIds||[]).some(x=>!known.has(x)))throw new Error('方法卡格式无效。');}}
  {const seen=new Set();for(const t of s.savedPlans||[]){if(!id(t?.id)||seen.has(t.id))throw new Error('收藏训练 ID 无效或重复。');seen.add(t.id);if(typeof t.name!=='string'||!Array.isArray(t.items)||!t.request||!goals[t.request.focus])throw new Error('收藏训练格式无效。');}}
  {const seen=new Set();for(const u of s.activityUses||[]){if(!id(u?.id)||seen.has(u.id))throw new Error('用途备注 ID 无效或重复。');seen.add(u.id);if(typeof u.activityId!=='string'||typeof u.use!=='string')throw new Error('用途备注格式无效。');}}
  {const seen=new Set();for(const t of s.topicCards||[]){if(!id(t?.id)||seen.has(t.id))throw new Error('主题总结 ID 无效或重复。');seen.add(t.id);if(typeof t.topic!=='string'||typeof t.title!=='string'||!Array.isArray(t.principles))throw new Error('主题总结格式无效。');}}
  {const seen=new Set(publicIds);for(const p of s.personalActivities||[]){if(!id(p?.id)||!p.id.startsWith('my-')||seen.has(p.id))throw new Error('个人动作 ID 无效或重复。');seen.add(p.id);if(typeof p.name!=='string'||!p.name.trim()||!goals[p.category]||!['confirmed','archived'].includes(p.status)||!['manual_only','allowed'].includes(p.planningUse)||!Array.isArray(p.places)||!Array.isArray(p.equipment)||!Number.isInteger(p.minutes))throw new Error('个人动作格式无效。');}}
  if(s.digestedAt!=null&&!Number.isFinite(Date.parse(s.digestedAt)))throw new Error('整理时间无效。');
  for(const o of s.observations)if(typeof o.text!=='string')throw new Error('身体随记格式无效。');
  for(const k of ['assessments','abilityEvidence'])if(s[k]!=null){array(s[k],k);const seen=new Set();for(const x of s[k]){if(!id(x?.id)||seen.has(x.id))throw new Error('能力记录 ID 无效或重复。');seen.add(x.id);}}
  for(const e of s.abilityEvidence||[])if(typeof e.rawText!=='string')throw new Error('能力原话格式无效。');
  if(s.draft){if(!id(s.draft.id)||!s.draft.request||!goals[s.draft.request.focus])throw new Error('训练草稿无效。');array(s.draft.items,'草稿项目').forEach(checkItem);}
  function checkTrialOrigin(i){
    if(i.trialFeedback!=null&&(!i.trialRef||!['tried','favorite','later','muted'].includes(i.trialFeedback)))throw Error('试用决定无效。');
    if(i.trialRef!=null&&(!id(i.trialRef.knowledgeId)||!id(i.trialRef.ideaId)||!i.activityId||
      !Number.isFinite(Date.parse(i.trialRef.selectedAt))))throw Error('训练引用的待试来源无效。');
  }
  for(const p of [s.draft,s.parkedStudioDraft,...s.sessions.map(x=>x.planSnapshot)]){
    const origin=p?.routineOrigin;
    if(origin!=null&&(!['topic','template'].includes(origin.kind)||!id(origin.id)||!id(origin.version)||
      typeof origin.label!=='string'||origin.label.length>120||origin.sceneId!=null&&!id(origin.sceneId)||
      typeof origin.sceneName!=='string'||origin.sceneName.length>40))throw Error('本次清单的原方案信息无效。');
    const t=p?.topicSnapshot;
    if(!t)continue;
    if(!id(t.topicId)||!id(t.listId)||typeof t.name!=='string'||t.name.length>60||
       !Number.isInteger(t.number)||t.number<1||p.items.some(i=>i.topicSlot!=null&&!id(i.topicSlot)))throw Error('专项训练快照无效。');
  }
  for(const p of [s.draft,s.parkedStudioDraft])for(const i of p?.items||[])checkTrialOrigin(i);
  const refs=s.settings?.planningReferences;
  const planningReferences={mode:['auto','selected','none'].includes(refs?.mode)?refs.mode:(s.settings?.useCorpus===false?'none':'auto'),selectedIds:Array.isArray(refs?.selectedIds)?[...new Set(refs.selectedIds.filter(id).slice(0,500))]:[]};
  return {...base,...s,profile:{...base.profile,...s.profile},captures:s.captures||[],creatorProfiles:s.creatorProfiles||[],savedPlans:s.savedPlans||[],activityUses:s.activityUses||[],topicCards:s.topicCards||[],personalActivities:s.personalActivities||[],digestedAt:s.digestedAt||null,assessments:(s.assessments||[]).map(normalizeAssessment),abilityEvidence:s.abilityEvidence||[],settings:{...base.settings,...s.settings,planningReferences}};
}
// Never let an API key or AI authorisation ride into the app on export or import.
export const sanitizeForExport=state=>({...studioDataForStorage(state),settings:{...state.settings,aiConsent:null,aiDirect:null,ingest:null},captures:(state.captures||[]).map(c=>c.ingestStatus==='queued'?{...c,ingestStatus:'failed',ingestJobId:null,ingestError:'后台任务不会随备份迁移；可在这台设备重新尝试。'}:c)});
// 本地数据读不进来时的救援导出：同样脱敏；连 JSON 都解析不了就抛错，不输出可能带 key 的原文。
export function rawBackupText(raw){const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('本地数据无法解析。');return JSON.stringify(sanitizeForExport(data),null,2);}
export function parseBackup(text){if(text.length>5_000_000)throw new Error('备份过大，请使用 5 MB 以内的 JSON 文件。');const s=normalizeStore(JSON.parse(text));s.settings={...s.settings,aiConsent:null,aiDirect:null,ingest:null};s.captures=s.captures.map(c=>c.ingestStatus==='queued'?{...c,ingestStatus:'failed',ingestJobId:null,ingestError:'后台任务不会随备份迁移；可在这台设备重新尝试。'}:c);return s;}
export function mergeBackup(current,incoming,restoreProfile=false){
  const next=structuredClone(current);let added=0;
  for(const key of ['sessions','experiences','corrections','specialties','reviewBatches','reviewDecisions','notes','knowledge','captures','creatorProfiles','savedPlans','activityUses','topicCards','personalActivities','activityMedia','observations','assessments','abilityEvidence','sourceFeedback','activityExtractions','movementScenes','sceneDays']){
    next[key] ||= [];const ids=new Set(next[key].map(x=>x.id));
    for(const x of incoming[key]||[])if(!ids.has(x.id)&&!(key==='sceneDays'&&next.sceneDays.some(d=>d.sceneId===x.sceneId&&d.date===x.date))){next[key].push(structuredClone(x));ids.add(x.id);added++;}
  }
  if(restoreProfile){next.profile=structuredClone(incoming.profile);if(incoming.settings?.plannerSectionOrder)next.settings.plannerSectionOrder=plannerOrder(incoming.settings.plannerSectionOrder);if(incoming.dailyPractice)next.dailyPractice={...structuredClone(incoming.dailyPractice),routineAck:false};}
  // Do not restore running workouts or permissions from an imported file.
  next.sessions.sort((a,b)=>new Date(a.endedAt)-new Date(b.endedAt));
  reconcileSceneDays(next);return {state:normalizeStore(next),added};
}
