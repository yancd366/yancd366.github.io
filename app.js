import {sourceOutline,saveStructure,outlineHTML,outlineSegmentInput} from './source-outline.js';
import {openIdentification} from './identify-ui.js';
import {canIdentify} from './training-identification.js';
import {collectionIndex,searchCollection} from './collection-search.js';
import {rankedVideos,videoOptionsHTML} from './video-options.js';
import {repeatFollowItem} from './follow-record.js';
import {createPackUI} from './pack-ui.js';
import {layoutSheet,showFormError} from './form-layout.js';
import {libraryContentHTML} from './library-browser-view.js';
import {putFollowItem,removeFollowItem,followTotals} from './follow-record.js';
import {onceSource,savedVideos,videoDialogHTML,readFollowFields,followFinishHTML} from './follow-record-view.js';
import {batchPickerHTML,sourceReviewGroups,batchActivityInput,initialShareFeatures,readFeatures,shareMetadataHTML,featureFieldsHTML} from './share-review.js';
import {suggestTrainingFeatures} from './training-features.js';
import {SHARE_USES,isActionImage} from './knowledge-presentation.js';
import {loadAssistantPlan} from './assistant-plan.js';
import {listClips,readClip,writeClip,deleteClip,inspectClip,clipFrames} from './training-clips.js';
import {focusReview,rangeFields,rangeOf,bindBounds} from './clip-window-ui.js';
import {removeFocusSegment} from './clip-window.js';
import {validateClipObservation} from './clip-evidence.js';
import {canAddTrainingItem,liveTrainingBlock,addTrainingItem,trainingAddHTML,trainingAddResults} from './training-add.js';
import { activities, goals, places, equipmentLabels, sources, relations, bodyRegions, regionLabel, systems } from './catalog.js';
import { initialState, STORE_KEY, SCHEMA_VERSION, createPlan, replaceItem, finishSession, updateNote, checkPlanStart, safeURL, uid, availableEquipment } from './domain.js';
import { esc, icon, badge, dateText, elapsedText, choiceGroup } from './ui.js';
import { buildIntakeInput, validateIntake, buildPlanInput, validatePlan, buildLogInput, validateLog, logToRecords, setsText, parseSetsText, setSummary } from './ai.js';
import { normalizeStore,parseBackup,mergeBackup,sanitizeForExport,rawBackupText } from './storage.js';
import { directConfig, directConsentId, providerHost, directMessages, callDirect, allowedBase, AINetworkError, proxyPossible, organizeModel, ORGANIZE_MODELS } from './ai-direct.js';
import { validateSets, changeRecordedSet, seriesInputFromSets, replaceRecordedBatch, restDefault, isTimed, timeTarget } from './training.js';
import { safetyBlock, textMentionsLimits, preservePainContext } from './safety.js';
import { abilityEntry, abilityBlock, allowedUses, buildAbilityIntakeInput, validateAbilityIntake, abilityRecords, redFlagCheck } from './abilities.js';
import { captureEntry, captureHasEvidence, captureEvidence, splitSharedText, buildKnowledgeImportInput, validateKnowledgeImport, applyKnowledgeCard, saveManualVideoSummary, saveLinkBookmark, deleteKnowledge, capturePlatforms, CONTENT_TYPES, PLAN_POINT_KINDS } from './knowledge.js';
import { allowedIngestBase,ingestConfig,ingestConfigFor,ingestRoutes,anyIngestConfigured,nextIngestSettings,INGEST_ROUTES,supportedAutoCapture,preferVideoIngest,submitIngest,readIngestJob,applyIngestResult,readActionFrame,readImageEvidence } from './ingest.js';
import { saveImage,readImage,setMediaScope } from './media-store.js';
import { exerciseLogForm,sessionEditForm,editRecordedSetHTML,editRecordedBatchHTML,seriesFieldsHTML,assessmentForm,abilityIntakeForm,abilityConfirmForm,methodConfirmForm,digestConfirmForm,activityFields,activityIntakeForm,selfCheckTaskForm,selfCheckSummaryForm,activityName } from './experience.js';
import { SELF_CHECK_TASKS, selfCheckRecords } from './self-check.js';
import { syncPersonalActivities,createPersonalActivity,updatePersonalActivity,setActivityPlanning,archivePersonalActivity,deletePersonalActivity,addToDraft,buildActivityIntakeInput,validateActivityIntake,PLANNING_USES } from './personal-activities.js';
import { buildDigestInput,validateDigest,applyDigest,setTopicPlanning,deleteTopicCard } from './digest.js';
import { activeMethodPreference, METHOD_MODES } from './method-plan.js';
import { bookEntry,saveBookDirect,buildSearchInput,validateSearch,checkEditedPoints,saveSearchEntry } from './sources.js';
import { buildCreatorMethodInput,validateCreatorMethod,applyCreatorMethod,creatorCards,setMethodPlanning,deleteMethodCard } from './creators.js';
import { applyReplacement } from './domain.js';
import { normalizeTopics, corpusTopics, buildKnowledgeAskInput, validateKnowledgeAnswer } from './corpus.js';
import { USES, useLabel, usesFor, addManualUse, deleteUse } from './activity-uses.js';
import { templatePreview,defaultPlanName,templateFromPlan,templateFromSession,saveTemplate,renameTemplate,deleteTemplate,markTemplateUsed,loadTemplate } from './saved-plans.js';
import { pauseActiveTimer, resumeActiveTimer,updateViewDwell,viewDwellText } from './timing.js';
import { routes, shell, todayHTML, recordsHTML, sessionReviewHTML, libraryHTML, knowledgeHTML, knowledgeDetailHTML, bodyHTML } from './views.js';
import {createFreeWorkout,isFreeWorkout,selectFreeActivity,freeRecordingBlock,removeFreeSet,removeFreePending,freeRegionLabels} from './free-training.js';
import {freeStartForm,activityHistoryHTML} from './free-training-view.js';
import {FREE_SORTS} from './activity-history.js';
import {attachActivityMedia,activityMediaHTML} from './activity-media.js';
import {buildMediaBackup,parseMediaBackup,restoreMediaImages,MAX_MEDIA_BACKUP_BYTES} from './media-backup.js';
import {validateActivityReview} from './activity-review.js';
import {jobLookupExpired} from './media-policy.js';
import {durationLabel,saveFollowAlong,followAlongFormHTML,followAlongRecommendations,followAlongRecommendationsHTML} from './follow-along.js';
import {dailySettingsHTML,validateDaily,confirmDaily,dailyHTML} from './daily-practice.js';
import {needsVisualReview} from './source-quality.js';
import {plannerOrder,movePlannerSection} from './planner-layout.js';
import {suggestActivityRegions} from './activity-regions.js';
import {sourceExtractionSnapshot,recordSourceExtraction,sourceExtractionState} from './source-extractions.js';
import {saveSourceFeedback,sourceFeedbackHTML,feedbackFormHTML} from './source-feedback.js';
import {buildSourceBriefInput,buildSourceDetailInput,validateSourceBrief,reviewSourceBrief,evidenceSignature,sourceBriefHTML} from './source-brief.js';
import {sceneById,sceneDay,saveScene,removeScene,proposeSceneDay,confirmSceneDay,sceneDayPlan,confirmSceneItem,skipSceneItem,applySceneSession,scenePlanStartReason,addSceneActivities} from './movement-scenes.js';
import {scenesHTML,sceneEditorHTML,sceneSelectedHTML,readSceneForm,sceneProposalHTML,sceneDayHTML} from './scene-views.js';
import {buildSceneAIInput,validateSceneAI} from './scene-ai.js';
import {buildActionDiscoveryInput,webActionSource,webActionIntakeInput,saveWebActionSource} from './action-discovery.js';
import {actionSearchForm,actionDiscoveryHTML,actionSourceForm} from './action-discovery-view.js';
import {previousExercise} from './training-identity.js';
import {identityForm,identityOptionsHTML,reviewIdentity} from './activity-matching.js';
import {combinedDraft,applyCombined} from './combined-intake.js';
import {combinedForm,updateCombined} from './combined-intake-view.js';
import {openReviewExport} from './review-ui.js';
import {reminderState,changeReminder,reminderBanner} from './review-reminder.js';
import {createSpecialtyUI} from './specialty-ui.js';
import {createIssueUI} from './correction-view.js';
import {chooseRoutine} from './routine-ui.js';
import {routineStartReason} from './routine-links.js';
import {configurePicker,templatePicker,templateHistory} from './template-history.js';
import {confirmRevision} from './template-versions.js';
import {createTrialShelf} from './trial-list-view.js';
import {topicsPage,dataRoutes,materialTabs,resourceHead} from './collection-hub.js';
import {createExperienceUI} from './experience-ui.js';
import {createTrendUI} from './trend-ui.js';
import {showPlanChanges} from './plan-adjustment-ui.js';
import {trialHTML,applyTrial,trialFeedbackHTML,applyTrialFeedback} from './trial-cue.js';
import {checkSlot} from './specialty-version.js';
import {savePersonalText,saveTrialIdea,addCaptureReason,trialForm} from './trial-ideas.js';
import {createStudio,restoreTemporary,upgradeStudio,pickStudioActivity,toggleStudioItem,studioHasPendingInput,markStudioDone,studioSetMetadata,studioRecordBlock,acknowledgeStudioItem,toggleStudioSelection,addStudioSelection,nextStudioGroupItem,finishStudioGroup,ungroupStudio,repeatSession,addStudioCustom,studioDataForStorage,studioGroupFor,studioGroupRounds,setStudioSeries,recordStudioSeries,addStudioSuperset} from './training-studio.js';
import {studioCandidatesHTML,studioSupersetForm,checklistRows,rememberSlot} from './training-studio-view.js';
import {durationAt} from './training-duration.js';
import {logConfirmationHTML} from './training-log-view.js';
import {buildScenePoolInput,validateScenePool,mergePoolSuggestions,applyScenePoolSelection} from './scene-pool.js';
import {scenePoolInputHTML,scenePoolResultsHTML} from './scene-pool-view.js';
import {ACTIVE_ACCOUNT_KEY,readActiveAccount,scopeStoreKey,scopeMediaKey,sameAccount} from './account-scope.js';
import {accountEntryHTML} from './account-view.js';
import {hydrateSourceMediaRefs} from './source-media-cache.js';
import {createBrowserSync} from './sync-browser.js';
import {syncStatusText} from './sync-view.js';
import {LIBRARY_GROUPS,LIBRARY_PAGE_SIZE} from './library-browse.js';
import {createAssistantController} from './assistant-controller.js';
import {assistantStore} from './assistant-store.js';
import {assistantSceneTargetHTML} from './assistant-scene-view.js';
import {sceneDraftFromTask,sceneTarget,actionSelectionSignature,prepareAssistantScene,confirmAssistantScene} from './assistant-tasks.js';
import {assistantHTML,assistantHistoryHTML} from './assistant-view.js';
import {readAssistantTeaching} from './assistant-io.js';
import {canonicalCaptureURL} from './knowledge.js';
const $=s=>document.querySelector(s);
const activityById=id=>activities.find(a=>a.id===id);
let storageError=false,state,lastStored=null;let importDraft=null;
let accountScope=null,accountLocked=false,activeStoreKey=STORE_KEY;
let cloudSync=null,cloudSyncStatus=null,cloudSyncTimer=null,cloudSyncDebounce=null;
let pendingAssistantScene=null;
let assistant=null,assistantState={thread:null,busy:false},assistantReturn=null,assistantLoading=null,assistantOpening=false;
let aiProbePromise=Promise.resolve();
let offlineStatus=window.isSecureContext?'正在准备离线文件…':'当前 HTTP 地址不支持离线启动。';
function showOfflineStatus(message){offlineStatus=message;document.querySelectorAll('[data-offline-status]').forEach(el=>{el.textContent=message;});}
try {
  accountScope=readActiveAccount(localStorage);activeStoreKey=scopeStoreKey(accountScope);setMediaScope(scopeMediaKey(accountScope));
  const raw=localStorage.getItem(activeStoreKey);lastStored=raw;state=raw?normalizeStore(JSON.parse(raw)):initialState();
  if(state.schemaVersion!==SCHEMA_VERSION||!Array.isArray(state.sessions)||!state.profile||!Array.isArray(state.notes)||!Array.isArray(state.knowledge)||!Array.isArray(state.captures)||!Array.isArray(state.observations))throw new Error('记录格式不兼容');
}catch{state=initialState();storageError=true;}
syncPersonalActivities(state);
function locationRoute(){const [route,query='']=location.hash.slice(1).split('?');return {page:Object.hasOwn(routes,route)||dataRoutes.includes(route)||route==='assistant'?route:'today',knowledgeId:route==='knowledge'?new URLSearchParams(query).get('card'):null};}
let {page,knowledgeId:knowledgeDetailId}=locationRoute(),knowledgeListScroll=0,dwellClock=null;
let request=structuredClone(state.draft?.request||{minutes:30,place:'home',focus:state.profile.focus,readiness:'normal',targetRegions:[]});
let filters={search:'',category:'all',system:'all',place:'all',personal:'all'},knowledgeFilter='all',knowledgeTopic='',knowledgeKind='',knowledgeUse='',toastTimer;
const mediaUrls=new Map();
const mediaBlobs=new Map();
function rememberMediaBlob(key,blob){mediaBlobs.set(key,blob);if(mediaBlobs.size>48)mediaBlobs.delete(mediaBlobs.keys().next().value);}
const aiState={ready:false,busy:false,mode:null,text:'',model:null,provider:'',consentId:null,paired:false,pairingRequired:false,optionsOpen:false,adjustText:''};let pendingSelfCheck=null,pendingLog=null,pendingAbility=null,pendingKnowledge=null,pendingMethod=null,pendingDigest=null,pendingSearch=null,pendingActivities=null;
const ingestPolling=new Set(),ingestStarting=new Set();
let pendingSceneProposal=null,pendingActionDiscovery=null,pendingScenePool=null;
aiState.text=state.aiPending?.text||'';
aiState.plannerOpen=Boolean(aiState.text);
function toast(text){if(accountLocked)return;$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4500);}
function currentAccountMatches(){try{return sameAccount(readActiveAccount(localStorage),accountScope);}catch{return false;}}
function lockAccountPage(){
  assistant?.stop();assistant=null;assistantState={thread:null,busy:false};
  cloudSync?.stop();clearInterval(cloudSyncTimer);clearTimeout(cloudSyncDebounce);
  accountLocked=true;for(const d of document.querySelectorAll('dialog[open]'))d.close();
  for(const url of mediaUrls.values())URL.revokeObjectURL(url);mediaUrls.clear();mediaBlobs.clear();
  $('#app').textContent='账号已在其他页面改变，正在载入对应资料…';$('#toast').classList.remove('visible');
  for(const id of ['timer','rest']){const e=$('#'+id);if(e){e.hidden=true;e.textContent='';}}
  location.reload();
}
window.addEventListener('storage',event=>{if((event.key===ACTIVE_ACCOUNT_KEY||event.key===null)&&!currentAccountMatches())lockAccountPage();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
function commit(change){
  if(accountLocked||!currentAccountMatches()){if(!accountLocked)lockAccountPage();return false;}
  if(storageError){toast('本地数据暂时无法读取。已暂停保存，不覆盖原有记录。');return false;}
  const next=structuredClone(state);change(next);
  try{if(localStorage.getItem(activeStoreKey)!==lastStored){toast('另一页面更新了记录。未保存输入还在，请先复制后刷新，避免覆盖。');return false;}const serialized=JSON.stringify(studioDataForStorage(next));localStorage.setItem(activeStoreKey,serialized);lastStored=serialized;state=next;syncPersonalActivities(state);window.dispatchEvent(new Event('xundong:local-write'));return true;}
  catch{toast('保存失败：浏览器空间不足或存储不可用。请导出备份。');return false;}
}
const packs=createPackUI({getState:()=>state,getMediaScope:()=>scopeMediaKey(accountScope),showModal,commit,render,toast});
const topicsUI=createSpecialtyUI({getState:()=>state,commit,render,showModal,toast,navigate,getRequest:()=>currentFollowRequest()});
const memories=createExperienceUI({getState:()=>state,commit,showModal,render,toast});
const trends=createTrendUI({getState:()=>state,showModal,commit,render});
const corrections=createIssueUI({getState:()=>state,commit,showModal,render,toast});
const shelf=createTrialShelf({getState:()=>state,getRequest:currentFollowRequest,commit,showModal,render,toast,navigate,canLeaveAction,focusStudioCard});
function refreshReviewHint(){
  document.querySelector('.month-hint')?.remove();
  if(storageError||accountLocked||document.hidden||!currentAccountMatches()||!['today','records'].includes(page)||state.draft)return;
  const html=reminderBanner(reminderState(localStorage,activeStoreKey));
  if(html)document.querySelector('#app main>.content')?.insertAdjacentHTML('afterbegin',html);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReviewHint();});
function renderTrainingStep(){
  render();
  const target=$('.running')||$('.plan-preview');
  if(target)target.scrollIntoView({block:'start',behavior:'instant'});
}

function render(){
  if(accountLocked)return;
  const layoutOpen=$('.planner-layout-settings')?.open, studioOptionsOpen=$('.studio-preferences')?.open,addingToTopic=$('.topic-add')?.open;
  const oldChat=$('.assistant-messages'),chatScroll=oldChat?{id:oldChat.dataset.thread,top:oldChat.scrollTop,bottom:oldChat.scrollHeight-oldChat.scrollTop-oldChat.clientHeight<80}:null;
  if(!storageError&&!currentAccountMatches()){lockAccountPage();return;}
  if(!state.draft)request={...request,timeMode:'training',minutes:Math.max(10,Math.min(120,Number(request.minutes)||20))};
  const section={topics:()=>topicsPage(state),trials:()=>shelf.page(),assistant:()=>'',today:()=>todayHTML(state,request,aiState),records:()=>recordsHTML(state,aiState),library:()=>libraryHTML(state,filters),knowledge:()=>knowledgeDetailId?knowledgeDetailHTML(state,knowledgeDetailId):knowledgeHTML(state,knowledgeFilter,knowledgeTopic,knowledgeKind,knowledgeUse),body:()=>bodyHTML(state,accountEntryHTML(accountScope))}[page]();
  const collection=dataRoutes.includes(page);
  const content=collection&&!knowledgeDetailId?'<div class="collection-hub">'+resourceHead(page)+materialTabs(state,page)+section+'</div>':section;
  // Keep the same countdown nodes when the workout and its action bar are re-rendered.
  const clocks=[$('#rest'),$('#timer')];
  visibleIndex=[];
  $('#app').innerHTML=shell(page,state,page==='assistant'?assistantHTML(assistantState.thread,{...assistantState,captures:state.captures,knowledge:state.knowledge,sessions:state.sessions,observations:state.observations,experiences:state.experiences,specialties:state.specialties,activityExtractions:state.activityExtractions,sourceFeedback:state.sourceFeedback,videoPanel:assistantVideoPanel(),canCancel:assistantState.busy,busy:assistantState.busy||aiState.busy||!assistantState.thread}):content,storageError);
  if(layoutOpen&&$('.planner-layout-settings'))$('.planner-layout-settings').open=true;
  refreshReviewHint();
  if(studioOptionsOpen&&$('.studio-preferences'))$('.studio-preferences').open=true;
  if(addingToTopic&&$('.topic-add'))$('.topic-add').open=true;
  $('#app').classList.toggle('assistant-mode',page==='assistant');
  $('#app').classList.toggle('collection-page',collection);
  $('#app').classList.add('rock-training');
  $('#app').dataset.page=page;
  if(page==='assistant'){
    fitAssistantComposer();
    const chat=$('.assistant-messages');
    if(chat){
      chat.scrollTop=!chatScroll||chatScroll.id!==chat.dataset.thread||chatScroll.bottom?chat.scrollHeight:chatScroll.top;
      const remember=()=>chat.toggleAttribute('data-follow-latest',chat.scrollHeight-chat.scrollTop-chat.clientHeight<24);
      remember();chat.addEventListener('scroll',remember,{passive:true});
    }
  }
  if(accountScope&&$('.account-entry>div'))$('.account-entry>div').insertAdjacentHTML('beforeend',`<small class="account-sync-note" data-app-sync-status>${esc(syncStatusText(cloudSyncStatus))}</small>`);
  if(page==='knowledge'&&!knowledgeDetailId)enhanceKnowledgeFilters();
  if(page==='trials')shelf.bind();
  showOfflineStatus(offlineStatus);
  hydrateImages($('#app'));
  for(const form of document.querySelectorAll('#app form'))form.dataset.initial=JSON.stringify([...new FormData(form)]);
  for(const form of document.querySelectorAll('#app [data-set-form]')){
    const saved=state.draft?.items.find(item=>item.id===form.dataset.item)?.studioSetInput;
    if(!saved)continue;
    for(const [name,value] of Object.entries(saved)){const field=form.elements.namedItem(name);if(field)field.value=value;}
    syncSetMeasurement(form);
  }
  paintDwell();
  const dock=$('.studio-dock');
  if(dock)dock.prepend(...clocks);
  else if(clocks[0].parentNode!==document.body)document.body.append(...clocks);
  paintVideoHint();
  window.dispatchEvent(new Event('xundong:ui-ready'));
}
function focusStudioCard(){
  const card=$('.studio-item.expanded')||$('.free-active');
  card?.scrollIntoView({block:'start',behavior:'instant'});
}

function paintDwell(){
  const draft=state.draft,item=draft?.items?.[draft.cursor??0];
  const key=draft?.startedAt&&item?`${draft.id}:${item.id}`:null;
  dwellClock=updateViewDwell(dwellClock,key,page==='today'&&!document.hidden);
  if($('#action-dwell'))$('#action-dwell').textContent=viewDwellText(dwellClock);
}
// An insertion leaves the active item in place. Preserve draft entries when its form is redrawn.
function repaintTrainingAddition(){
  const form=$('#set-form');
  const fields=form?new FormData(form):null;
  const details=$('.run-all')?.open,scroll=window.scrollY;
  $('#sheet').close();
  render();
  const current=$('#set-form');
  if(fields&&current?.dataset.item===form.dataset.item){
    for(const [key,value] of fields){const field=current.elements.namedItem(key);if(field)field.value=value;}
  }
  if(current)syncSetMeasurement(current);
  if(details&&$('.run-all'))$('.run-all').open=true;
  window.scrollTo(0,scroll);
}
let clipPreviewURL;
const busyClips=new Set();

function clearClipPreview(){
  if(clipPreviewURL)URL.revokeObjectURL(clipPreviewURL);
  clipPreviewURL=null;
}
function clipCaptureDialog(position){
  showModal('留一段视频，练后识别',`<form id="training-clip-form" data-plan="${esc(state.draft.id)}">
    <input type="hidden" name="position" value="${esc(position)}">
    <label class="secondary clip-picker">拍短片<input type="file" name="camera" accept="video/*" capture="environment"></label>
    <label class="secondary clip-picker">从相册选择<input type="file" name="file" accept="video/*"></label>
    <p class="small muted" data-clip-file>选一段 1～20 秒、35 MB 以内的短片。</p>
    <label>备注或临时动作名（可选）<input name="name" maxlength="80"></label>
    <label class="checkbox-line"><input name="addItem" type="checkbox">加到本次清单，方便记录我自己练的组次</label>
    <p class="helper left">短片先存在当前设备，练完到「记录 → 训练短片」查看。</p>
    <p class="notice error" data-clip-error hidden></p>
    <button class="primary full" type="submit">留到练后处理</button>
  </form>`);
}
async function clipInbox(){
  const scope=scopeMediaKey(accountScope);
  showModal('训练短片','<p id="clip-loading">正在读取本机短片…</p>');
  const loading=$('#clip-loading'),rows=await listClips(scope);
  if(!$('#sheet').open||!loading?.isConnected||accountLocked||!currentAccountMatches())return;
  showModal('训练短片',rows.length?rows.sort((a,b)=>b.date.localeCompare(a.date)).map(row=>`<div class="run-add-row"><div><strong>${esc(row.name)}</strong><p class="small muted">${row.resolved?'已核对':row.intake?'待核对':'待识别'} · ${new Date(row.date).toLocaleDateString('zh-CN')}</p></div><button class="secondary" data-training-clip="${esc(row.id)}">查看</button></div>`).join(''):'<p class="muted">还没有训练短片。</p>');
}
function clipLinkTarget(s,row){
  const session=s.sessions.find(x=>x.id===row.planId);
  return session?.items.find(x=>x.trainingClipId===row.id&&x.status==='completed'&&x.activityId===null);
}
async function clipDetail(id){
  const scope=scopeMediaKey(accountScope);
  showModal('训练短片','<p id="clip-loading">正在读取短片…</p>');
  const loading=$('#clip-loading'),row=await readClip(scope,id);
  if(!$('#sheet').open||!loading?.isConnected||accountLocked||!currentAccountMatches())return;
  if(!row)throw Error('这段短片已删除。');
  const busy=busyClips.has(id);
  const observations=(row.observations||[]).map(x=>`<li>${(x.startMs/1000).toFixed(1)} 秒 · ${esc(x.text)}</li>`).join('');
  showModal(row.name,`<div id="clip-detail" data-id="${esc(id)}"><video id="clip-video" controls playsinline preload="metadata"></video>
   ${observations?`<details><summary>看取样画面观察</summary><ol>${observations}</ol></details>`:''}
   ${row.message?`<p class="notice">${esc(row.message)}</p>`:''}
   ${row.resolved?`<p>已核对 · ${esc(activityById(row.resolved)?.name||'已保存动作')}</p>`:busy?'<p role="status">正在提取画面并识别…</p>':row.intake?`<button class="primary full" data-clip-review="${esc(id)}">核对动作</button>`:`<details id="clip-subrange"><summary>快速动作 · 只看选定时段</summary>${rangeFields(0,Math.min(row.durationMs,20000))}</details><p class="helper left">展开选段后仅取这一段的 5 帧。收起则取全片 5 帧，点击识别才发送给 AI。</p><button class="primary full" data-clip-analyze="${esc(id)}">开始识别</button><button class="secondary full" data-clip-manual="${esc(id)}">自己填写动作</button>`}
   <div class="run-add-row"><button class="text-button" data-action="training-clips">返回短片列表</button><button class="text-button" data-clip-delete="${esc(id)}" ${busy?'disabled':''}>删除短片</button></div></div>`);
  clipPreviewURL=URL.createObjectURL(row.file);
  $('#clip-video').src=clipPreviewURL;
  if($('#clip-subrange'))bindBounds($('#clip-subrange'),$('#clip-video'));
}
async function analyzeTrainingClip(id){
  if(busyClips.has(id)||state.draft?.startedAt||!ensureAI()) {
    if(state.draft?.startedAt)toast('请在结束本次训练后识别。');
    return;
  }
  const scope=scopeMediaKey(accountScope);
  busyClips.add(id);
  try{
    const row=await readClip(scope,id);
    if(!row||row.resolved||row.intake)return;
    const picker=$('#clip-subrange');
    const selected=picker?.open?rangeOf(picker,row.durationMs):null;
    await clipDetail(id);
    const frames=await clipFrames(row.file,selected);
    const observation=await askAI('clip-observe',{frames},reply=>validateClipObservation(reply,frames),{repair:false});
    if(observation.status!=='ok')await writeClip({...row,message:observation.message});
    else{
      const capture={platform:'video',userNote:row.name,videoEvidence:observation.rows};
      const input=buildActivityIntakeInput(state,{capture});
      const intake=await askAI('activity-intake',input,reply=>validateActivityIntake(reply,input),{repair:false});
      await writeClip({...row,observations:observation.rows,intake:intake.status==='ok'?intake:null,message:intake.status==='ok'?'核对 AI 观察及候选，再决定是否保存。':'暂时没有可靠的动作候选，可以自己填写。'});
    }
  }catch(e){toast(e.message||'暂未识别，短片保留在本机。');}
  finally{busyClips.delete(id);if(!accountLocked&&$('#sheet').open&&$('#clip-detail')?.dataset.id===id)clipDetail(id).catch(e=>toast(e.message));}
}
async function reviewTrainingClip(id,manual=false){
  const row=await readClip(scopeMediaKey(accountScope),id);
  if(!row||!currentAccountMatches()||accountLocked||row.resolved||busyClips.has(id))return;
  const context={trainingClip:row};
  if(manual)openManualActivityReview(context,'请按你看见的动作做法填写。');
  else if(row.intake?.status==='ok')openActivityReview(row.intake,context);
  const form=$('#activity-intake-form');
  if(!manual&&form&&row.intake?.candidates?.length){
    const cards=row.intake.candidates.map(c=>{
      const known=c.type==='existing'?activityById(c.matchedActivityId):null;
      const info=known||c.draft;
      if(!info)return '';
      const regions=regionLabel(info.primaryRegions||[]);
      const category=goals[info.category];
      return `<li><strong>${esc(info.name||c.name)}</strong><p class="small muted">${esc([regions,category].filter(Boolean).join(' · '))}</p>${known?.description?`<p class="small">${esc(known.description)}</p>`:''}</li>`;
    }).join('');
    if(cards)form.insertAdjacentHTML('afterbegin',`<div class="notice clip-candidates"><strong>可能的动作和训练部位</strong><ul>${cards}</ul></div>`);
  }
  if(clipLinkTarget(state,row)&&form){
    form.querySelector('[type=submit]').insertAdjacentHTML('beforebegin',`<label class="checkbox-line"><input type="checkbox" name="linkTrainingClip"> 将选定动作关联到本次已记录的组次</label>`);
  }
}

$('#sheet').addEventListener('close',()=>{if(!$('#sheet').open)clearClipPreview();});
document.addEventListener('change',e=>{
  const f=e.target.form;
  if(f?.id!=='training-clip-form'||e.target.type!=='file'||!e.target.files.length)return;
  const other=f.elements.namedItem(e.target.name==='file'?'camera':'file');
  other.value='';
  f.querySelector('[data-clip-file]').textContent=`已选短片 · ${(e.target.files[0].size/1048576).toFixed(1)} MB`;
});
function syncSetMeasurement(form){
  const quantity=form.elements.namedItem('quantity');
  if(quantity)quantity.max=form.elements.namedItem('doseUnit').value==='seconds'?'7200':'1000';
}
document.addEventListener('change',event=>{
  const input=event.target,form=input.form;
  if(input.name!=='doseUnit'||!form||!form.matches('[data-set-form],#recorded-set-edit-form'))return;
  form.elements.namedItem('quantity').value='';
  syncSetMeasurement(form);
});
for(const type of ['input','change'])document.addEventListener(type,event=>{
  const form=event.target.form;
  if(form?.hasAttribute('data-set-form')&&form.closest('#app')&&state.draft?.studioVersion===1){
    const current=studioInputs().find(i=>i.itemId===form.dataset.item);
    if(current)commit(s=>keepStudioInputs(s.draft,[current]));
    return;
  }
  if(!form?.hasAttribute('data-series-form'))return;
  try{persistSeriesInput(form);}catch(error){toast(error.message);}
});
document.addEventListener('reset',event=>{
  const form=event.target;
  if(form.hasAttribute('data-series-form')){
    event.preventDefault();const input=readSeriesInput(form);
    input.rows=input.rows.map(row=>({...row,loadKg:'',quantity:''}));input.feeling='';
    if(commit(s=>s.draft.items.find(item=>item.id===form.dataset.item).studioSeriesInput=input))render();
    return;
  }
  if(event.target.hasAttribute('data-set-form')){
    if(state.draft?.studioVersion===1&&state.draft.items.some(item=>item.id===form.dataset.item&&item.studioSetInput))commit(s=>{
      const row=s.draft.items.find(item=>item.id===form.dataset.item);
      delete row.studioSetInput;delete row.studioDraftPhase;
    });
    queueMicrotask(()=>syncSetMeasurement(event.target));
  }
});
function canLeaveAction(){
  if(timer){toast('请先结束或取消当前计时。');return false;}
  const forms=[...document.querySelectorAll('#app [data-set-form],#app [data-series-form]')];
  const visible=new Set(forms.map(form=>form.dataset.item));
  if(state.draft?.studioVersion===1&&state.draft.items.some(item=>!visible.has(item.id)&&studioHasPendingInput(item))){toast('还有动作的本组输入未保存，请展开后保存或重置。');return false;}
  if(forms.some(form=>form.hasAttribute('data-series-form')&&seriesHasValues(readSeriesInput(form)))){toast('本组输入还没有保存。请保存或重置输入。');return false;}
  if(forms.some(form=>form.dataset.initial!==JSON.stringify([...new FormData(form)]))){toast('本组输入还没有保存。请保存或重置输入。');return false;}
  return true;
}
function canApplyCloud(){
  if(accountLocked||storageError||aiState.busy||assistantState.busy||state.draft?.startedAt||timer||document.querySelector('dialog[open]'))return false;
  return ![...document.querySelectorAll('#app form')].some(f=>f.dataset.initial!==JSON.stringify([...new FormData(f)]));
}
function selectLibraryGroup(group){
  if(!Object.hasOwn(LIBRARY_GROUPS,group))return;
  filters={...filters,group,phase:'all',region:'all',system:'all',category:'all',place:'all',visibleCount:LIBRARY_PAGE_SIZE,showList:true};
  render();window.scrollTo(0,0);
}
function receiveCloudState(){
  if(!canApplyCloud()||!currentAccountMatches())return;
  try{const raw=localStorage.getItem(activeStoreKey);if(raw===lastStored)return;const next=raw?normalizeStore(JSON.parse(raw)):initialState();state=next;lastStored=raw;syncPersonalActivities(state);render();}catch{toast('云端更新尚未应用，本机资料保留。');}
}
async function initAssistant(context={}){
 if(assistant)return assistantLoading;
 const scope=activeStoreKey;assistant=createAssistantController({scope,store:assistantStore,getState:()=>state,ask:askAI,
 videoDefaults:()=>request,canAsk:()=>Boolean(aiState.ready&&aiState.paired&&state.settings.aiConsent?.providerId===aiState.consentId),trainingPlan:prepareAssistantTrainingPlan,search:async question=>askAI('knowledge-search',buildActionDiscoveryInput(state,question),validateSearch,{repair:false}),readSource:readAssistantTeaching,check:()=>!accountLocked&&activeStoreKey===scope&&currentAccountMatches(),onUpdate:s=>{assistantState=s;if(page==='assistant')render();},knowledge:async question=>{const input=buildKnowledgeAskInput(state,question);
   if(!input.entries.length&&!input.summaries.length)return {text:'没有找到能够引用的已入库材料。',knowledgeAnswer:{status:'empty',reason:'没有匹配的已入库材料。'}};
   const r=await askAI('knowledge-ask',input,x=>validateKnowledgeAnswer(x,input,{quoteFallback:true}));return {text:r.status==='empty'?r.reason:r.answer.map(x=>x.text).join('\n\n'),knowledgeAnswer:r};}});
 const client=assistant;
 assistantLoading=client.load(context).catch(e=>{
   if(assistant!==client||accountLocked||scope!==activeStoreKey)return;
   client.stop();assistant=null;assistantLoading=null;
   assistantState={thread:null,busy:false,retryContext:context,error:e.message||'暂时无法读取对话。'};
   if(page==='assistant')render();
 });
 await assistantLoading;
}
async function openAssistant(context={}){
 if(!canLeaveAction())return;
 if([...document.querySelectorAll('#app form')].some(f=>f.dataset.initial!==JSON.stringify([...new FormData(f)]))&&page!=='assistant'){toast('当前输入还未保存，请先保存再打开助手。');return;}
 if(assistantOpening)return;
 const origin={page,knowledgeId:knowledgeDetailId,scroll:window.scrollY};
 assistantOpening=true;
 try{
  await initAssistant(context);
  await assistant?.openContext(context);
  if(accountLocked||page!==origin.page||knowledgeDetailId!==origin.knowledgeId)return;
  if(origin.page!=='assistant')assistantReturn=origin;
  navigate('assistant');
 }finally{assistantOpening=false;}
}
async function assistantCapture(messageId,url){
 try{if(!url)throw Error('找不到分享链接。');let capture=state.captures.find(c=>(c.canonicalUrl||canonicalCaptureURL(c.rawUrl))===canonicalCaptureURL(url));if(!capture){const r=captureEntry({shareText:url,userNote:'来自助手的动作研究。'},state);if(!commit(s=>{s.captures.push(r.capture);s.knowledge.push(r.knowledge);}))return;capture=r.capture;}await assistant?.bindCapture(messageId,capture.id);if(capture.ingestStatus!=='complete'&&capture.ingestStatus!=='queued')await startIngest(capture.id,capture.ingestStatus==='failed');}catch(e){toast(e.message);}
}
function assistantSceneBundle(message){
 if(message.sceneDraft){const source=assistantState.thread.messages.find(m=>m.id===message.sceneDraft.sourceMessageId);if(!source||source.supersededBy||message.sceneDraft.sourceSignature!==actionSelectionSignature(source))throw Error('候选或选择已变化，请从当前候选重新核对场景。');return message.sceneDraft;}
 const ids=message.selectedActivityIds||[];if(!ids.length)throw Error('先勾选愿意加入场景的动作。');return {sourceMessageId:message.id,sourceSignature:actionSelectionSignature(message),activityIds:ids,fixedIds:[],minutes:null,target:message.sceneHint||sceneTarget(state,'',assistantState.thread.context),evidence:message.actions?.map(a=>({activityId:a.activityId,quote:a.evidenceQuote}))||[],purpose:message.purposeText||message.query||'核对动作加入场景'};
}
function openAssistantScene(messageId,target=null){
 try{if(assistantState.busy||aiState.busy)throw Error('请等当前处理完成后再核对。');const m=assistantState.thread?.messages.find(m=>m.id===messageId);if(!m||m.supersededBy)throw Error('这组结果已变化，请使用当前候选。');const bundle=assistantSceneBundle(m),destination=target||bundle.target;
 if(!destination||destination.sceneId&&!sceneById(state,destination.sceneId)){showModal('选择目标场景',assistantSceneTargetHTML(state,messageId,bundle));return;}
 const key=JSON.stringify([bundle.sourceSignature,bundle.activityIds,bundle.fixedIds,bundle.minutes,destination]),cached=m.sceneReview?.key===key?m.sceneReview:null,review=cached?.review||prepareAssistantScene(state,bundle,destination),virtual={...review.input,id:review.targetId||'scene-assistant-preview',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},preview={...state,movementScenes:[...(state.movementScenes||[]).filter(s=>s.id!==virtual.id),virtual]};
 pendingAssistantScene={messageId,key,bundle,review,target:destination};showModal(review.targetId?'核对并更新场景':'核对并创建场景',sceneEditorHTML(preview,virtual.id));const form=$('#scene-form');form.dataset.id=review.targetId||'';form.dataset.assistantMessage=messageId;form.dataset.template=review.input.templateKey||'';
 for(const b of form.querySelectorAll('[data-scene-pool-start],[data-scene-search-start],[data-scene-delete]'))b.remove();form.querySelector('.scene-picker').open=false;form.querySelector('button[type=submit]').innerHTML=`${review.targetId?'确认更新场景':'确认创建场景'} ${icon('check')}`;form.querySelector('.sheet-fields').insertAdjacentHTML('afterbegin',`<p class="notice">准备新增 ${review.added.length} 个动作，另有 ${review.existing.length} 个已在池中。保存后，已有今日清单保持不变。</p>`);
 assistantSceneRefreshButton(form,review,messageId);
 if(cached?.values){for(const field of form.elements){if(!field.name)continue;const values=cached.values[field.name]||[];if(field.type==='checkbox')field.checked=values.includes(field.value);else field.value=values[0]??field.value;}refreshSceneSelected(form);}
 }catch(e){toast(e.message);}
}
function assistantSceneRefreshButton(form,review,messageId){if(review.targetId&&JSON.stringify(sceneById(state,review.targetId))!==review.expected&&!form.querySelector('[data-assistant-scene-refresh]'))form.querySelector('.sheet-fields').insertAdjacentHTML('beforeend',`<button type="button" class="secondary full" data-assistant-scene-refresh="${esc(messageId)}">重新载入当前场景（替换本次未保存修改）</button>`);}
function refreshSceneSelected(form){const input=readSceneForm(new FormData(form));$('#scene-selected').innerHTML=sceneSelectedHTML(input);$('#scene-selected-count').textContent=input.activityIds.length+' 项';}
function rememberAssistantScene(form){if(!pendingAssistantScene||!form.dataset.assistantMessage)return;const values={};for(const [k,v]of new FormData(form)){values[k]||=[];values[k].push(v);}assistant?.saveSceneReview(pendingAssistantScene.messageId,{key:pendingAssistantScene.key,review:pendingAssistantScene.review,target:pendingAssistantScene.target,values}).catch(e=>toast(e.message));}
function startAccountSync(){
  if(!accountScope||storageError)return;
  try{cloudSync=createBrowserSync({canApply:canApplyCloud,onApplied:receiveCloudState,onStatus:s=>{cloudSyncStatus=s;for(const node of document.querySelectorAll('[data-app-sync-status]'))node.textContent=syncStatusText(s);}});
    const wake=()=>{clearTimeout(cloudSyncDebounce);cloudSyncDebounce=setTimeout(()=>{if(!document.hidden)cloudSync?.tick();},1500);};
    window.addEventListener('xundong:local-write',wake);window.addEventListener('online',wake);document.addEventListener('visibilitychange',()=>{if(!document.hidden){receiveCloudState();wake();}});
    window.addEventListener('storage',e=>{if(e.key===activeStoreKey)receiveCloudState();});
    cloudSyncTimer=setInterval(()=>{if(!document.hidden)cloudSync?.tick();},15000);cloudSync.tick();
  }catch(e){cloudSyncStatus={mode:'error',error:e.message};}
}
let knowledgeQuery='';
let visibleIndex=[];
function filterKnowledgeCards(){
  const grid=$('.knowledge-grid:has(.knowledge-preview)');
  if(!grid)return;
  const cards=new Map([...grid.querySelectorAll('.knowledge-preview')].map(node=>[node.dataset.knowledgeId,node]));
  const hits=searchCollection(visibleIndex,knowledgeQuery);
  for(const node of cards.values()){
    node.hidden=true;
    node.querySelector('.recall-other')?.remove();
  }
  const fragment=document.createDocumentFragment();
  for(const hit of hits){
    const node=cards.get(hit.id);
    node.hidden=false;
    if(hit.ids.length>1){
      const group=document.createElement('details');group.className='recall-other';
      group.innerHTML='<summary>同一作品 · '+hit.ids.length+' 次收藏</summary>';
      for(const id of hit.ids.filter(id=>id!==hit.id)){
        const button=cards.get(id).querySelector('[data-open-knowledge]').cloneNode(true);
        button.className='text-button';group.appendChild(button);
      }
      node.appendChild(group);
    }
    fragment.appendChild(node);
  }
  grid.prepend(fragment);
  const empty=$('#knowledge-empty-search');
  if(empty)empty.hidden=hits.length>0;
}
document.addEventListener('input',event=>{
  if(event.target.id==='knowledge-search-local'){knowledgeQuery=event.target.value;filterKnowledgeCards();}
});
function enhanceKnowledgeFilters(){
  const status=$('#app [data-knowledge-filter="all"]')?.closest('.filter-pills');if(!status)return;
  const bar=document.createElement('div');bar.className='filter-pills share-use-filters';bar.setAttribute('role','group');bar.setAttribute('aria-label','按收藏用途筛选');
  bar.innerHTML=`${[['','全部用途'],...Object.entries(SHARE_USES)].map(([id,label])=>`<button class="pill ${knowledgeUse===id?'selected':''}" aria-pressed="${knowledgeUse===id}" data-knowledge-use="${id}">${label}</button>`).join('')}`;
  const search=document.createElement('div');
  search.className='knowledge-lookup';
  search.innerHTML=`<label class="search">${icon('search')}<input id="knowledge-search-local" type="search" aria-label="搜索收藏" value="${esc(knowledgeQuery)}" placeholder="搜索标题、作者、动作或主题"></label>`;
  status.before(search);
  search.after(bar);
  const empty=document.createElement('p');empty.className='small muted';empty.id='knowledge-empty-search';empty.textContent='当前筛选下没有匹配资料，试试其他词。';
  if($('.knowledge-preview'))$('.knowledge-grid')?.before(empty);
  const byId=new Map(state.knowledge.map(k=>[k.id,k]));
  visibleIndex=collectionIndex(state,[...document.querySelectorAll('.knowledge-preview')].map(node=>byId.get(node.dataset.knowledgeId)).filter(Boolean));
  filterKnowledgeCards();
  const source=$('#app .kind-pills'),topic=$('#app .topic-pills');
  if(source||topic){const more=document.createElement('details');more.className='knowledge-more-filters';const active=[knowledgeUse,knowledgeFilter==='saved'?'已入库':knowledgeFilter==='inbox'?'未入库':'',knowledgeKind,knowledgeTopic].filter(Boolean);
    more.innerHTML=`<summary>${active.length?'已筛选 · '+esc(active.join(' · ')):'状态、来源与主题'}</summary>`;more.append(status);if(source)more.append(source);if(topic)more.append(topic);bar.insertAdjacentElement('afterend',more);more.append(bar);}
}
function navigate(next){if(state.draft?.studioVersion===1&&!canLeaveAction())return;if($('#sheet').open)$('#sheet').close();page=next;knowledgeDetailId=null;location.hash=next;render();window.scrollTo({top:0});}
function openKnowledge(id){
  const from=['topics','trials'].includes(page)?page:'';
  if(!knowledgeDetailId)knowledgeListScroll=page==='knowledge'||from?window.scrollY:0;
  page='knowledge';knowledgeDetailId=id;
  location.hash='knowledge?card='+encodeURIComponent(id)+(from?'&from='+from:'');
  render();window.scrollTo({top:0});$('#knowledge-detail-title')?.focus({preventScroll:true});
}
function backToKnowledge(){
  const from=new URLSearchParams(location.hash.split('?')[1]).get('from');
  knowledgeDetailId=null;page=['topics','trials'].includes(from)?from:'knowledge';
  location.hash=page;render();window.scrollTo({top:knowledgeListScroll});
}
window.addEventListener('hashchange',()=>{
  const next=locationRoute();
  if(page===next.page&&knowledgeDetailId===next.knowledgeId)return;
  const returning=Boolean(knowledgeDetailId)&&next.page==='knowledge'&&!next.knowledgeId;
  if(next.page==='assistant')assistantReturn={page,knowledgeId:knowledgeDetailId,scroll:window.scrollY};
  if($('#sheet').open)$('#sheet').close();
  page=next.page;knowledgeDetailId=next.knowledgeId;
  render();
  if(page==='assistant'&&!accountLocked)initAssistant();
  window.scrollTo({top:returning?knowledgeListScroll:0});
});
function enableMediaZoom(root){for(const img of root.querySelectorAll('.source-tile img,.image-reference img,.batch-evidence img,.activity-review-intro img,.activity-media img')){if(img.closest('button'))continue;const button=document.createElement('button');button.type='button';button.className='media-zoom';button.dataset.mediaZoom='';button.setAttribute('aria-label','放大查看配图');img.replaceWith(button);button.append(img);button.insertAdjacentHTML('beforeend','<span class="zoom-hint">点图放大</span>');}}
function hydrateImages(root=document){enableMediaZoom(root);for(const image of root.querySelectorAll('img[data-local-image]')){const key=image.dataset.localImage;if(mediaUrls.has(`local:${key}`)){image.src=mediaUrls.get(`local:${key}`);continue;}readImage(key).then(blob=>{if(!image.isConnected)return;if(!blob){image.alt='配图尚未下载，请在账号页恢复配图';return;}const url=URL.createObjectURL(blob);mediaUrls.set(`local:${key}`,url);image.src=url;}).catch(()=>{});}for(const image of root.querySelectorAll('img[data-frame-capture]')){if(image.dataset.localImage||image.dataset.loading==='true'||image.hasAttribute('src'))continue;const capture=state.captures.find(x=>x.id===image.dataset.frameCapture),segment=capture?.actionSegments?.find(x=>x.id===image.dataset.frameSegment)||capture?.videoEvidence?.find(x=>x.id===image.dataset.frameSegment);if(!capture||!segment?.thumbnail)continue;const key=`frame:${segment.thumbnail.jobId}:${segment.thumbnail.index}`;if(mediaUrls.has(key)){image.src=mediaUrls.get(key);continue;}image.dataset.loading='true';readActionFrame(capture,segment,state).then(blob=>{rememberMediaBlob(key,blob);if(!image.isConnected)return;const url=URL.createObjectURL(blob);mediaUrls.set(key,url);image.src=url;}).catch(()=>{image.alt='动作截图暂不可用，请重新解析视频';}).finally(()=>{image.dataset.loading='false';});}for(const image of root.querySelectorAll('img[data-capture-image]')){if(image.dataset.localImage||image.dataset.loading==='true'||image.hasAttribute('src'))continue;if(image.closest('details:not([open])'))continue;const capture=state.captures.find(x=>x.id===image.dataset.captureImage),index=Number(image.dataset.imageIndex),item=capture?.imageEvidence?.find(x=>x.imageIndex===index),live=capture?.liveVideoEvidence?.find(x=>x.imageIndex===index),thumbnail=item?.thumbnail||live?.coverThumbnail;if(!capture||!thumbnail)continue;const mediaItem={thumbnail,imageIndex:index};const key=`postimage:${thumbnail.jobId}:${thumbnail.index}`;if(mediaUrls.has(key)){image.src=mediaUrls.get(key);continue;}image.dataset.loading='true';readImageEvidence(capture,mediaItem,state).then(blob=>{rememberMediaBlob(key,blob);if(!image.isConnected)return;const url=URL.createObjectURL(blob);mediaUrls.set(key,url);image.src=url;}).catch(()=>{image.alt='图文预览已过期，请打开原图文核对';}).finally(()=>{image.dataset.loading='false';});}}
function showModal(title,html){
  if(accountLocked)return;
  clearClipPreview();
  const d=$('#sheet');
  d.innerHTML=`<div class="dialog-header"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-button" data-action="close" aria-label="关闭">${icon('close')}</button></div><div class="dialog-body">${html}</div>`;
  layoutSheet(d);
  if(!d.open)d.showModal();
  else d.querySelector('[data-action="close"]').focus({preventScroll:true});
  d.scrollTop=0;
  fitSheet();
  hydrateImages(d);
}
function fitSheet(){
  const viewport=window.visualViewport,d=$('#sheet');
  if(!d.open)return;
  if(!viewport||!d.classList.contains('form-sheet')){
    d.style.removeProperty('--sheet-height');
    d.style.removeProperty('--sheet-offset');
    return;
  }
  d.style.setProperty('--sheet-height',Math.floor(viewport.height)+'px');
  d.style.setProperty('--sheet-offset',Math.max(0,innerHeight-viewport.offsetTop-viewport.height)+'px');
}
window.visualViewport?.addEventListener('resize',fitSheet);
window.visualViewport?.addEventListener('scroll',fitSheet);

// ---------- 我的动作 ----------
// 个人动作的详情区：来源、是否允许自动安排、编辑 / 归档 / 删除。任何动作都可以手动加进还没开始的安排。
function personalSectionHTML(a){
  if(!a.personal)return '';
  let src=a.source?`${a.source.userCorrection?`<p class="small">你的修改：${esc(a.source.userCorrection)}</p>`:''}<p class="small muted">来源${a.source.lowTrust?'（AI 画面描述，待核对）':''}：「${esc(a.source.quote)}」${a.source.knowledgeId&&state.knowledge.some(k=>k.id===a.source.knowledgeId)?` · 知识卡「${esc(state.knowledge.find(k=>k.id===a.source.knowledgeId).title)}」`:''}${a.source.startMs!=null?` · 视频 ${Math.floor(a.source.startMs/60000)}:${String(Math.floor(a.source.startMs/1000)%60).padStart(2,'0')}–${Math.floor((a.source.endMs||a.source.startMs)/60000)}:${String(Math.floor((a.source.endMs||a.source.startMs)/1000)%60).padStart(2,'0')}`:''}${safeURL(a.source.sourceUrl)?` · <a href="${esc(safeURL(a.source.sourceUrl))}" target="_blank" rel="noopener noreferrer">打开原${a.source.kind==='image_post'?'图文':'视频'} ${icon('arrow')}</a>`:''}</p>`:'<p class="small muted">你自己添加的动作。</p>';
  if(a.source?.webSearch){const web=a.source.webSearch;src=`<p class="small muted">${web.retrievedByServer?'网页教学来源':'网页搜索来源（待核对）'}：${esc(web.title)}。${web.retrievedByServer?'做法依据服务器读取的教学段落，保存前由你核对；读取不代表已验证训练效果。':`做法依据${web.mode==='my_description'?'你的描述':'你粘贴的教学段落'}，程序未自动核验网页全文。`}</p><p class="small">${web.retrievedByServer?'教学原文':'你提供的文字'}：「${esc(a.source.quote)}」</p><a class="text-button" href="${esc(safeURL(web.url))}" target="_blank" rel="noopener noreferrer">打开网页来源 ${icon('arrow')}</a>`;}
  return `<section class="personal-activity"><div class="section-heading"><h3>我的动作</h3><span class="badge ${a.archived?'':'warm'}">${a.archived?'已归档':a.selectable?'可自动安排':'仅手动使用'}</span></div>${src}${a.parentActivityId?`<p class="small">是「<button class="text-button orange" data-detail="${esc(a.parentActivityId)}">${esc(activityById(a.parentActivityId)?.name||'')}</button>」的变式</p>`:''}${a.archived?'':`<label>安排方式<select data-activity-planning="${esc(a.id)}">${Object.entries(PLANNING_USES).map(([v,l])=>`<option value="${v}" ${a.planningUse===v?'selected':''} ${a.customRegions?.length&&v==='allowed'?'disabled':''}>${l}</option>`).join('')}</select></label><p class="helper left">${a.customRegions?.length?'自定义部位尚无自动安全规则，暂仅手动使用。':'允许自动安排后才进入候选；安全限制照常检查。'}</p>`}<div class="dialog-actions"><button class="secondary" data-edit-activity="${esc(a.id)}">${icon('edit')} 编辑</button><button class="text-button" data-archive-activity="${esc(a.id)}">${a.archived?'恢复':'归档'}</button><button class="text-button" data-delete-activity="${esc(a.id)}">删除</button></div></section>`;
}
function addActivityDialog(text=''){
  showModal('添加我的动作',`<form id="activity-describe-form"><label>用自己的话描述这个动作<textarea name="text" required maxlength="4000" rows="6" placeholder="例如：跪姿，一只手放在脑后，手肘向上打开胸口再合回来，每边 8 次，用来热胸椎。">${esc(text)}</textarea></label><p class="helper left">AI 会先对照动作库：已有的不会重复新建；没有的整理成动作草稿，你核对后才保存，默认仅手动使用。</p><button class="primary full" type="submit">让 AI 整理 ${icon('arrow')}</button></form><button class="secondary full" data-action="activity-manual">不用 AI，直接填写</button>`);
}
function activityFormDialog(id=''){
  const p=id?(state.personalActivities||[]).find(x=>x.id===id):null;
  showModal(p?'编辑我的动作':'添加我的动作',`<form id="activity-form" data-id="${esc(id)}">${activityFields('a_',p||{name:page==='library'?filters.search.trim().slice(0,40):''})}${p?'':'<label class="checkbox-line"><input type="checkbox" name="allow">允许以后自动安排（不勾就只能手动加入）</label>'}<p class="helper left">只写你确定的内容；具体重量、组数不必填。保存后出现在动作库「我的动作」里。</p><button class="primary full" type="submit">保存 ${icon('check')}</button></form>`);
}
const readActivityFields=(f,p)=>({name:f.get(p+'name'),aliases:f.get(p+'aliases'),description:f.get(p+'description'),category:f.get(p+'category'),phase:f.get(p+'phase'),primaryRegions:f.getAll(p+'primaryRegions'),extraRegions:f.getAll(p+'extraRegions'),customRegions:f.get(p+'customRegions'),places:f.getAll(p+'places'),equipment:f.getAll(p+'equipment'),tier:f.get(p+'tier'),impact:f.get(p+'impact'),minutes:f.get(p+'minutes'),system:f.get(p+'system'),setup:f.get(p+'setup'),steps:f.get(p+'steps'),cues:f.get(p+'cues'),mistakes:f.get(p+'mistakes'),dose:f.get(p+'dose')});
// 从收藏的视频 / 文字，或用户的描述里提取动作。
function activityReviewPreview({actionSegment,captureId}={}){
  const capture=state.captures.find(c=>c.id===captureId);
  return actionSegment?{captureId,segmentId:actionSegment.id,thumbnail:actionSegment.thumbnail,startMs:actionSegment.startMs,endMs:actionSegment.endMs,description:actionSegment.description,omni:Boolean(actionSegment.omni),kind:actionSegment.kind||'video_frame',imageIndex:actionSegment.imageIndex,sourceUrl:safeURL(capture?.rawUrl)}:null;
}
function openActivityReview(result,context={}){
  const c=state.captures.find(c=>c.id===context.captureId);
  pendingActivities={...result,...context,sourceSnapshot:Object.hasOwn(context,'sourceSnapshot')?context.sourceSnapshot:sourceExtractionSnapshot(c,context.actionSegment)};
  showModal(result.batch?'核对收藏整理':result.manual?'自己填写动作':'核对并保存动作',activityIntakeForm({...result,web:Boolean(context.webSource),webInfo:context.webSource||null},id=>activityById(id)?.name||id,activityReviewPreview(context)));
}
const organizeAfterIngest=new Set();

function openShareFeatures(id){
  const k=state.knowledge.find(x=>x.id===id),capture=state.captures.find(x=>x.knowledgeId===id);
  if(!k)return;
  const brief=capture?.cardDraft?.sourceBrief||capture?.sourceBrief||k.sourceBrief;
  const features=initialShareFeatures(k,capture,brief);
  showModal('编辑收藏分类',`<form id="share-features-form" data-knowledge="${esc(id)}">${shareMetadataHTML(k,capture,features)}<button type="submit" class="primary full">保存分类与标签</button></form>`);
}

function saveShareMetadata(k,form,original,capture){
  const use=form.get('primaryShareUse');
  if(!Object.hasOwn(SHARE_USES,use))throw Error('请选择一个主分类。');
  if(use!=='bookmark'&&k.linkOnly&&!k.followAlong){delete k.linkOnly;k.status='inbox';}
  if(use==='bookmark'&&k.status==='inbox')Object.assign(k,{status:'saved',linkOnly:true,text:capture?.userNote||''});
  k.primaryShareUse=use;
  k.trainingFeatures=readFeatures(form,original);
  k.useInPlanning=use!=='bookmark'&&Boolean(form.get('sharePlanning'));
  k.updatedAt=new Date().toISOString();
}

async function prepareShareBatch(captureId,chosen=null){
  await aiProbePromise;
  if(aiState.busy||!ensureAI())return;
  const capture=state.captures.find(x=>x.id===captureId),k=capture&&state.knowledge.find(x=>x.id===capture.knowledgeId);
  if(!k||capture.ingestStatus==='queued')return toast('等待来源读取完成后再整理。');
  const groups=sourceReviewGroups(state,capture).filter(g=>!chosen||chosen.includes(g.key));
  if(chosen&&!groups.length)return toast('请至少选择一项待提取的内容。');
  const evidence=captureEvidence(capture),signature=evidenceSignature(evidence);
  if(!evidence.length&&!groups.length)return toast('先补充正文或画面，再用 AI 整理。');
  withBusy(async()=>{
    let brief=capture.cardDraft?.sourceBrief||capture.sourceBrief||k.sourceBrief;
    const warnings=[],candidates=[],contexts=[];
    if(!chosen&&evidence.length&&(!brief?.trainingFeatures||brief.evidenceSignature!==signature)){
      try{
        const input=buildKnowledgeImportInput(state,capture);
        const overview=await askAI('source-brief',buildSourceBriefInput(input),r=>reviewSourceBrief(r,input.evidence),{repair:false});
        if(overview.status==='ok')brief=overview.brief;
        else warnings.push(overview.question);
      }catch(error){warnings.push('简介和标签暂未生成，可手动确认当前资料。');}
    }
    const add=(candidate,group,material)=>{
      const fallback=suggestTrainingFeatures(material);
      candidates.push({...candidate,trainingFeatures:{...fallback,...candidate.trainingFeatures}});
      contexts.push(group||null);
    };
    if(groups.length){
      for(let i=0;i<groups.length;i+=4){
        const chunk=groups.slice(i,i+4),base=buildActivityIntakeInput(state,{text:'核对所选来源组'}),input=batchActivityInput(base,chunk);
        toast(`正在整理第 ${i+1}–${i+chunk.length} 项，共 ${groups.length} 项`);
        try{
          const result=await askAI('activity-intake',input,r=>validateActivityIntake(r,input),{repair:false});
          for(const [index,group] of chunk.entries()){
            const allowed=input.sourceGroups[index].evidenceIds;
            const candidate=result.candidates?.find(x=>allowed.includes(x.evidenceId));
            if(candidate)add(candidate,group,input.evidence.filter(x=>x.id===candidate.evidenceId));
            else warnings.push(`${group.title}暂未提取出可核对的动作。`);
          }
        }catch(error){for(const group of chunk)warnings.push(`${group.title}暂未整理成功，可稍后重试。`);}
      }
    }else if(!chosen&&!capture.actionSegments?.length&&!capture.videoEvidence?.some(x=>x.kind==='omni_audio_video_summary')&&!capture.imageEvidence?.some(isActionImage)&&!capture.liveVideoEvidence?.some(x=>x.status==='analyzed')){
      try{
        const input=buildActivityIntakeInput(state,{capture});
        const result=await askAI('activity-intake',input,r=>validateActivityIntake(r,input),{repair:false});
        for(const candidate of result.candidates||[])add(candidate,null,input.evidence.filter(x=>x.id===candidate.evidenceId));
        if(result.status!=='ok')warnings.push(result.reason||result.question);
      }catch(error){warnings.push('现有材料未生成可核对的动作。');}
    }
    if(accountLocked||!currentAccountMatches())return;
    if(!candidates.length&&chosen){showModal('这批暂未提取出动作',warnings.map(w=>`<p>${esc(w)}</p>`).join(''));return;}
    const current=state.captures.find(x=>x.id===captureId);
    if(!current||current.ingestStatus==='queued'||evidenceSignature(captureEvidence(current))!==signature){toast('来源已更新，请从原卡重新整理。');return;}
    const features=initialShareFeatures(k,capture,brief),type=brief?.primaryType;
    const choice=k.primaryShareUse||(type==='follow_along'?'follow':type==='movement_demo'?'actions':['training_plan','training_idea','mixed'].includes(type)?'summary':undefined);
    const batch={contexts,signature,brief,features,metadata:!chosen,previews:contexts.map(g=>g?{...activityReviewPreview({captureId,actionSegment:g.segment}),title:g.title}:null)};
    if(batch.metadata)batch.metadataHTML=shareMetadataHTML(k,capture,features,choice,true);
    openActivityReview({status:'ok',candidates,warnings,batch},{captureId,knowledgeId:k.id});
  });
}

function assertBatchSource(s,pending,items){
  const capture=s.captures.find(c=>c.id===pending.captureId);
  if(!capture||capture.ingestStatus==='queued'||evidenceSignature(captureEvidence(capture))!==pending.batch.signature)throw Error('来源已更新，请回原卡重新整理。');
  for(const item of items){
    const group=pending.batch.contexts[item.index];
    if(group&&(sourceExtractionSnapshot(capture,group.segment)!==group.snapshot||sourceExtractionState(s,capture,group.segment).complete))throw Error(`${group.title}已更新或保存，请重新选择待核对项。`);
  }
  return capture;
}

async function saveShareBatch(form,data,pending){
  if(form.dataset.saving)return;
  const checked=validateActivityReview(pending.candidates,data,state);
  const nothingSelected=!pending.candidates.some((_,n)=>data.get(`keep_${n}`));
  if(!checked.ok&&!(nothingSelected&&pending.batch.metadata)){
    form.querySelector(`[data-review-candidate="${checked.errors[0].index}"] .batch-action-fields`)?.setAttribute('open','');
    activityReviewFeedback(form,checked.errors[0].message,checked.errors[0].field);return;
  }
  const button=form.querySelector('[type=submit]');
  form.dataset.saving='true';button.disabled=true;
  try{
    const capture=assertBatchSource(state,pending,checked.items),thumbs=new Map(),failed=[];
    for(const item of checked.items){
      const segment=pending.batch.contexts[item.index]?.segment;
      if(!segment?.thumbnail||!data.get(`batchImage_${item.index}`))continue;
      try{
        const image=segment.kind==='image_post',key=`${image?'postimage':'frame'}:${segment.thumbnail.jobId}:${segment.thumbnail.index}`;
        const blob=mediaBlobs.get(key)||await(image?readImageEvidence(capture,segment,state):readActionFrame(capture,segment,state));
        const id=`${image?'post':'video'}-${segment.thumbnail.jobId}-${segment.thumbnail.index}`;
        thumbs.set(item.index,await saveImage(id,blob));
      }catch(error){failed.push(item.name||'动作');}
    }
    if(!form.isConnected||!$('#sheet').open||pendingActivities!==pending)return;
    const saved=[];
    const ok=commit(s=>{
      const c=assertBatchSource(s,pending,checked.items),k=s.knowledge.find(k=>k.id===pending.knowledgeId);
      if(!k)throw Error('找不到原收藏。');
      if(pending.batch.metadata){
        saveShareMetadata(k,data,pending.batch.features,c);
        if(pending.batch.brief?.evidenceSignature===pending.batch.signature)c.sourceBrief=pending.batch.brief;
      }
      for(const item of checked.items){
        const group=pending.batch.contexts[item.index],segment=group?.segment,thumbnailId=thumbs.get(item.index)||null;
        const source={kind:segment?.kind||'video_frame',sourceUrl:safeURL(c.rawUrl)||null,startMs:segment?.startMs??null,endMs:segment?.endMs??null};
        const id=persistReviewedAction(s,item,{knowledgeId:k.id,captureId:c.id,actionSegment:segment,source,thumbnailId,original:pending.candidates[item.index]});
        const features=readFeatures(data,pending.candidates[item.index].trainingFeatures,`batch${item.index}_`,true);
        k.activityTrainingFeatures||={};
        k.activityTrainingFeatures[id]=features;
        if(group)recordSourceExtraction(s,c,segment,[id],thumbnailId);
        saved.push(id);
      }
    });
    if(!ok)return activityReviewFeedback(form,$('#toast').textContent||'暂未保存，请重试。');
    pendingActivities=null;render();
    showModal(saved.length?'已保存到动作库':'已保存收藏信息',`<p>${saved.length?`已保存 ${saved.length} 项动作。`:'分类与训练标签已保存。'}</p>${failed.length?`<p class="notice">以下配图未能保存，动作已保存为文字。${esc(failed.join('、'))}</p>`:''}<button class="secondary full" data-action="close">完成</button>`);
  }catch(error){activityReviewFeedback(form,error.message);}
  finally{delete form.dataset.saving;button.disabled=false;}
}

function persistReviewedAction(s,c,{knowledgeId,captureId,actionSegment,source,thumbnailId,original}){
  const corrected=c.userEdited?(c.draft?`${c.draft.name}：${c.draft.description||c.draft.steps.join('；')}`:`你确认的动作：${activityById(c.matchedActivityId)?.name||''}`):'';
  let id=c.matchedActivityId;
  if(c.type==='existing'){
    if(c.use)try{addManualUse(s,id,{use:c.use,region:c.region,note:c.note},new Date(),knowledgeId?{knowledgeId,quote:c.evidenceQuote}:null);}catch(error){if(!String(error.message).includes('已经'))throw error;}
  }else{
    const created=createPersonalActivity(s,c.draft,{source:{...source,knowledgeId,quote:c.evidenceQuote,lowTrust:c.lowTrust,thumbnailId,userCorrection:corrected,suggestedActivityId:original?.matchedActivityId||null},parentActivityId:c.type==='variant'?c.matchedActivityId:null,planningUse:c.allowPlanning?'allowed':'manual_only'});
    id=created.id;
  }
  linkToKnowledge(s,knowledgeId,id,c.evidenceQuote,source);
  if(thumbnailId)attachActivityMedia(s,id,{thumbnailId,kind:source.kind,sourceUrl:source.sourceUrl,captureId,knowledgeId,lowTrust:c.lowTrust,userEdited:c.userEdited,evidenceQuote:c.evidenceQuote,caption:corrected||actionSegment?.description||c.evidenceQuote,imageIndex:actionSegment?.imageIndex,startMs:source.startMs,endMs:source.endMs});
  return id;
}
function actionSearchDialog(sceneId='',question=''){if(!ensureAI())return;showModal('AI 搜索动作',actionSearchForm(sceneId,question));}
function restoreAssistantReview(message){const form=$('#activity-intake-form');if(!form||!message.reviewValues)return;const previous=structuredClone(message.reviewValues);for(const field of form.elements){if(!field.name||field.type==='file')continue;const values=previous[field.name]||[];if(['checkbox','radio'].includes(field.type))field.checked=values.includes(field.value);else field.value=values[0]??field.value;field.dispatchEvent(new Event('change',{bubbles:true}));}}
function rememberAssistantReview(form){if(!pendingActivities?.assistantMessageId||!assistant)return;const values={};for(const [key,value]of new FormData(form))if(typeof value==='string'){values[key]||=[];values[key].push(value);}assistant.saveReview(pendingActivities.assistantMessageId,values).catch(e=>toast(e.message));}
document.addEventListener('input',e=>{const f=e.target.closest('#activity-intake-form');if(f)rememberAssistantReview(f);});
document.addEventListener('change',e=>{const f=e.target.closest('#activity-intake-form');if(f)rememberAssistantReview(f);});
function scenePoolDialog(sceneId,text=''){if(!ensureAI())return;const scene=sceneById(state,sceneId);if(!scene)return toast('请先保存这个场景。');pendingScenePool=null;showModal('AI 帮我建立动作池',scenePoolInputHTML(sceneId,text||scene.poolPurpose||''));}
function requestScenePool(sceneId,question,previous=[]){
 let built;try{built=buildScenePoolInput(state,sceneId,question,{previous});}catch(error){showModal('调整场景需求',scenePoolInputHTML(sceneId,question,error.message));return;}
 if(!ensureAI())return;$('#sheet').close();withBusy(async()=>{try{const result=await askAI('scene-pool',built.input,x=>validateScenePool(x,built));if(result.status!=='ok'){showModal('补充一下需求',scenePoolInputHTML(sceneId,question,result.reason));return;}const old=previous.length?pendingScenePool:null;pendingScenePool={sceneId,question,intent:result.intent,suggestions:mergePoolSuggestions(previous,result.suggestions,built),checkedIds:old?.checkedIds||[]};const scene=sceneById(state,sceneId);if(!scene)throw Error('场景已移除，建议没有保存。');showModal('核对场景动作建议',scenePoolResultsHTML(pendingScenePool,scene));}catch(error){showModal('AI未完成，需求已保留',scenePoolInputHTML(sceneId,question,error.message));}});
}
function manualWebReview(web,context,name='',warning=''){openActivityReview({status:'ok',manual:true,warnings:warning?[warning]:[],candidates:[{type:'new',manual:true,name,evidenceQuote:web.userText.slice(0,300),lowTrust:true,draft:{name,description:web.userText.slice(0,200),category:'mobility',phase:'warmup',places:[sceneById(state,context.sceneId)?.place||'home']}}]},context);}
function openManualActivityReview(context={},notice=''){
  const description=String(context.actionSegment?.description||'').slice(0,300);
  openActivityReview({status:'ok',manual:true,warnings:notice?[notice]:[],candidates:[{type:'new',manual:true,name:'',evidenceQuote:description,lowTrust:Boolean(description)}]},context);
}
function activityReviewFeedback(form,message,field=''){
  const box=form.querySelector('[data-review-status]');if(!box)return;
  box.hidden=false;box.textContent=message;box.scrollIntoView({block:'nearest'});
  form.querySelectorAll('[aria-invalid="true"]').forEach(x=>x.removeAttribute('aria-invalid'));
  if(field)form.querySelector(`[name="${field}"]`)?.setAttribute('aria-invalid','true');
}
document.addEventListener('change',e=>{if(e.target.dataset.assistantSelect){const id=e.target.dataset.assistantSelect,activityId=e.target.dataset.activity;assistant?.selectAction(id,activityId,e.target.checked).then(()=>{render();document.querySelector(`[data-assistant-select="${id}"][data-activity="${activityId}"]`)?.focus({preventScroll:true});}).catch(error=>toast(error.message));}const form=e.target.closest('#scene-form');if(form)rememberAssistantScene(form);});
document.addEventListener('input',e=>{const form=e.target.closest('#scene-form');if(form)rememberAssistantScene(form);});
function fitAssistantComposer(){
  if(page!=='assistant')return;
  const viewport=window.visualViewport,root=$('#app');
  // The keyboard and width can change before WebKit reports its new visual
  // viewport. Keep the last known reader position across those two layouts.
  const chat=root.querySelector('.assistant-messages[data-follow-latest]');
  root.style.setProperty('--assistant-height',(viewport?.height||innerHeight)+'px');
  root.toggleAttribute('data-compact-chat',(viewport?.height||innerHeight)<530);
  root.style.setProperty('--assistant-top',Math.max(0,viewport?.offsetTop||0)+'px');
  const input=$('#assistant-input');
  if(input){input.style.height='26px';input.style.height=Math.min(130,input.scrollHeight)+'px';}
  if(chat)chat.scrollTop=chat.scrollHeight;
}
window.visualViewport?.addEventListener('resize',fitAssistantComposer);
window.visualViewport?.addEventListener('scroll',fitAssistantComposer);
window.addEventListener('resize',fitAssistantComposer);
document.addEventListener('input',event=>{const form=event.target.closest('#assistant-form');if(form){fitAssistantComposer();assistant?.draft(form.elements.text.value,Boolean(form.elements.web?.checked)).catch(e=>toast(e.message));}});
document.addEventListener('change',event=>{const form=event.target.closest('#assistant-form');if(form)assistant?.draft(form.elements.text.value,Boolean(form.elements.web?.checked)).catch(e=>toast(e.message));});
async function extractActivities({capture=null,text='',knowledgeId=null,actionSegment=null,captureId=null,assistantMessageId=null}={}){
  await aiProbePromise;
  if(!ensureAI())return;
  let input;try{input=buildActivityIntakeInput(state,{capture,text});}catch(e){toast(e.message);return;}
  toast('AI 正在对照动作库整理…');
  withBusy(async()=>{
    const context={knowledgeId,actionSegment,captureId,sourceSnapshot:sourceExtractionSnapshot(state.captures.find(c=>c.id===captureId),actionSegment)};let r;
    try{r=await askAI('activity-intake',input,x=>validateActivityIntake(x,input));}
    catch(error){openManualActivityReview(context,`AI 这次没能整理成功：${error.message||'暂时无法连接'}。你仍可以手动填写。`);return;}
    if(r.status!=='ok'){if(assistantMessageId){await assistant?.note(r.reason||r.question||'材料中没有明确的动作做法，可在来源知识卡继续整理。',{knowledgeId});return;}openManualActivityReview(context,r.reason||r.question||'AI 没有确认出动作，你可以按自己的理解填写。');return;}
    if(assistantMessageId){await assistant?.offerDraft(r,{...context,query:capture?.userNote||text});return;}openActivityReview(r,context);
  });
}
// 把动作挂到来源知识卡上（与 AI 整理知识卡时的关联动作同一格式）。
function linkToKnowledge(s,knowledgeId,activityId,quote,source={}){
  const k=knowledgeId&&s.knowledge.find(x=>x.id===knowledgeId);if(!k)return;
  if(!k.activityIds.includes(activityId))k.activityIds.push(activityId);
  k.activityLinks=[...(k.activityLinks||[]).filter(l=>l.activityId!==activityId),{activityId,evidenceQuote:quote,evidenceId:source.webSearch?.evidenceId||'user-text',...(source.webSearch?.retrievedByServer?{evidenceKind:'web_text',evidenceSource:'parser'}:{}),...(source.sourceUrl?{sourceUrl:source.sourceUrl}:{}),...(source.startMs!=null?{startMs:source.startMs,endMs:source.endMs}:{})}];
}
// 动作详情里的「我的用途备注」：来自知识卡的带原文出处；也可以自己加。
function usesSectionHTML(id){
  const rows=usesFor(state,id),title=kid=>state.knowledge.find(k=>k.id===kid)?.title;
  const opt=(dict,empty)=>`<option value="">${empty}</option>${Object.entries(dict).map(([v,x])=>`<option value="${v}">${esc(typeof x==='string'?x:x.label)}</option>`).join('')}`;
  return `<section class="uses-editor"><div class="section-heading"><h3>${icon('bookmark')} 我的用途备注</h3><span class="small muted">安排训练时会参考</span></div>${rows.map(u=>`<div class="use-row"><div><strong>${esc(useLabel(u))}</strong>${u.note?`<span> · ${esc(u.note)}</span>`:''}<p class="small muted">${u.source?`来自知识卡「${esc(title(u.source.knowledgeId)||'已删除')}」：「${esc(u.source.quote)}」`:'你自己加的'}</p></div><button class="text-button" data-delete-use="${esc(u.id)}" data-activity="${esc(id)}">删除</button></div>`).join('')||'<p class="small muted">还没有。整理知识卡时，如果原文说了这个动作的用途，会出现在这里。</p>'}<form id="use-form" data-activity="${esc(id)}" class="field-row use-form"><label>用途<select name="use" required>${opt(USES,'选择用途')}</select></label><label>针对部位<select name="region">${opt(bodyRegions,'不指定')}</select></label><label class="use-note">一句说明（可选）<input name="note" maxlength="60" placeholder="例如：练腿前热一下髋"></label><button class="secondary" type="submit">加上</button></form></section>`;
}
function detailAction(a){
  if(a.archived)return '';
  const draft=state.draft;
  if(draft?.pausedForDiscomfort||draft?.sceneId)return '';
  const present=draft?.items.some(item=>item.activityId===a.id);
  if(!draft||draft.studioVersion===1){
    if(page!=='library')return '';
    const label=present?'回到该动作':a.selectable===false?'只记录已做组次':!draft?'用这个动作开始记录':'加入本次训练';
    return `<button class="primary" data-studio-detail="${esc(a.id)}">${label}</button>`;
  }
  if(present||draft.source==='free')return '';
  if(!draft.startedAt)return `<button class="secondary" data-add-to-draft="${esc(a.id)}">加入今天的安排</button>`;
  if(page==='library'&&canAddTrainingItem(draft))return `<button class="secondary" data-add-live="${esc(a.id)}">加到训练清单末尾</button>`;
  return '';
}
function detail(id){
  const a=activityById(id);if(!a)return;
  const note=state.notes.find(n=>n.activityId===id);
  const linked=(type,side)=>relations.filter(r=>r.type===type&&(side?r[side]===id:r.from===id||r.to===id)).map(r=>({r,other:activityById(r.from===id?r.to:r.from)}));
  const relationGroup=(title,rows)=>rows.length?`<h3>${title}</h3>${rows.map(({r,other})=>`<div class="alternative"><button class="text-button orange" data-detail="${other.id}">${other.name} ${icon('arrow')}</button><p>保留：${esc(r.preserves)}</p><p class="small muted">差异：${esc(r.differs)}</p></div>`).join('')}`:'';
  const list=(title,items,tag='ul')=>items?.length?`<h3>${title}</h3><${tag} class="cues">${items.map(c=>`<li>${esc(c)}</li>`).join('')}</${tag}>`:'';
  const sourceIds=[a.sourceId,...(a.refs||[])].filter((s,i,all)=>sources[s]&&all.indexOf(s)===i);
  showModal(a.name,`<div class="detail-toolbar">
    ${detailAction(a)}
    <nav aria-label="动作详情">
      <button class="text-button" data-jump="how">做法</button>
      <button class="text-button" data-jump="history">上次记录</button>
      <button class="text-button" data-jump="notes">心得</button>
    </nav>
  </div>
  <div id="how" class="detail-how">
    ${list('起始姿势',a.setup)}${list(a.kind==='routine'?'套路组成':'动作步骤',a.steps,'ol')}
  </div>
  <div class="detail-intro"><span class="activity-icon ${a.category}">${icon(a.category)}</span><div><div class="tags">${badge(systems[a.system])}${badge(goals[a.category])}${a.level&&!a.difficulty.includes('第')?badge(`第 ${a.level} 式`):''}${badge(a.difficulty)}</div><p>${esc(a.description)}</p>${a.aliases.length?`<p class="small muted">也叫：${esc(a.aliases.join(' / '))}</p>`:''}</div></div><div class="detail-facts"><div><span>可以在哪里练</span><strong>${a.places.map(p=>places[p]).join('、')}</strong></div><div><span>所需器械</span><strong>${a.equipment.length?a.equipment.map(e=>equipmentLabels[e]).join('、'):'无需器械'}</strong></div><div><span>关注部位</span><strong>${a.body.join('、')}</strong></div></div>${a.category==='strength'?`<div class="target-facts"><p><strong>主要训练：</strong>${regionLabel(a.primaryRegions||[])||'尚未标注'}</p>${a.secondaryRegions?.length?`<p class="muted small">辅助参与：${regionLabel(a.secondaryRegions)}（不等同于独立训练）</p>`:''}</div>`:''}
  ${activityMediaHTML(state,id,a)}${list(a.steps?.length?'关键要点':'练习提示',a.cues)}${list('常见错误',a.mistakes)}${a.dose?`<h3>参考练习量</h3><p class="guidance-text">${esc(a.dose)}</p>`:''}${a.breathing?`<h3>呼吸</h3><p class="guidance-text">${esc(a.breathing)}</p>`:''}${a.standards?.length?`<h3>进阶标准</h3><div class="detail-facts standards">${a.standards.map(x=>`<div><span>${esc(x.label)}</span><strong>${esc(x.value)}</strong></div>`).join('')}</div>`:''}
  <p class="small muted">产品候选，尚未专业审核。${a.selectable===false?'暂不参与自动安排，建议在有指导或足够基础时尝试。':a.tier===3?'高级动作，只为有规律训练经历的用户安排。':'参考练习量为一般范围，建议时长是原型时间分配，都不是个人运动处方。'}</p>
  <div id="history">${activityHistoryHTML(state,id)}</div>${personalSectionHTML(a)}<div id="notes">${usesSectionHTML(id)}</div><form id="note-form" data-activity="${id}" class="note-editor"><div class="section-heading"><h3>${icon('bookmark')} 我的心得</h3><span class="small muted">下次练习时会显示</span></div><textarea name="text" aria-label="我的动作心得" maxlength="4000" placeholder="用自己的话，记下有帮助的提示……">${esc(note?.text||'')}</textarea>${note?.origin==='workbook'?'<p class="small muted">来自原表格的个人经验，不作为通用动作标准。</p>':''}<button class="secondary" type="submit">保存心得</button>${note?.history.length?`<details><summary>查看 ${note.history.length} 次历史版本</summary>${[...note.history].reverse().map(h=>`<p>${esc(h.text||'（空白）')}</p>`).join('')}</details>`:''}</form>
  ${relationGroup('退阶选择',linked('progression','to'))}${relationGroup('下一步进阶',linked('progression','from'))}${relationGroup('可以怎么替换',linked('alternative'))}${relationGroup('相关动作',linked('component'))}<div class="source-note"><span>内容来源</span>${sourceIds.map((sid,i)=>{const source=sources[sid];return `<strong>${esc(source.title)}</strong>${i===0&&a.sourceLocator?`<span>${esc(a.sourceLocator)}</span>`:''}${source.url?`<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">查看参考资料 ${icon('arrow')}</a>`:''}`;}).join('')}<small>来源链接用于追溯；不代表该来源逐条审核了本候选。</small></div>`);
}
// ---------- AI ----------
// The server only adds the prompt and key; context and validation stay here, next to the local data.
async function askAI(skill,input,validate,{repair=true}={}){
  await aiProbePromise;
  if(accountLocked||!currentAccountMatches())throw Error('账号已改变，请重新载入后操作。');
  if(!ensureAI())throw new Error('请先启用 AI 并确认数据发送范围。');
  if(navigator.onLine===false)throw new AINetworkError('当前没有网络。');
  const cfg=directConfig(state),model=organizeModel(state,skill);
  // 本机存了 key 就浏览器直连模型（出门也能用），否则走 Mac 代理。整理类任务可换用设置里选的模型（较慢，放宽超时）。
  const call=cfg
    ?async repair=>(await callDirect(skill,directMessages(skill,input,repair),model?{...cfg,model}:cfg,{timeoutMs:model?180000:90000})).reply
    :async repair=>{let res;try{res=await fetch(`/api/ai/${skill}`,{method:'POST',headers:{'Content-Type':'application/json','X-Xundong-Consent':aiState.consentId},body:JSON.stringify({input,repair,model})});}catch{throw new AINetworkError();}const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||`AI 服务出错（${res.status}）`);return data.reply;};
  let reply=await call();if(accountLocked||!currentAccountMatches())throw Error('账号已改变，旧结果没有保存。');let result=validate(reply);
  if(!result.ok&&repair){reply=await call({reply,errors:result.errors});if(accountLocked||!currentAccountMatches())throw Error('账号已改变，旧结果没有保存。');result=validate(reply);}
  if(!result.ok)throw new Error(`AI 的结果没有通过校验：${result.errors.slice(0,2).join('；')}。可以换个说法重试，或用规则安排。`);
  return result;
}
async function withBusy(task,kind){if(aiState.busy)return;aiState.busy=true;render();try{await task();}catch(e){if(e instanceof AINetworkError&&kind)aiOfflineDialog(kind);else toast(e instanceof AINetworkError?'现在连不上 AI，原文还在，联网后再试。':e.message||'AI 暂时不可用，可以先用规则安排。');}finally{aiState.busy=false;if(kind==='plan'&&state.draft)renderTrainingStep();else render();}}
// 断网时：保留用户的文字要求；只有文字里没有不适/避开项时，才提供本地规则顶替。
function aiOfflineDialog(kind){
  const text=(kind==='adjust'?aiState.adjustText:aiState.text).trim();
  if(kind==='plan'&&text)commit(s=>s.aiPending={text,savedAt:new Date().toISOString()});
  const local=kind!=='plan'?'':textMentionsLimits(text)
    ?'<div class="notice error"><p>你的要求里提到了不适或要避开的动作。本地规则读不懂文字，没法替你避开，所以这次不用本地规则顶替。可以联网后再让 AI 安排，或在「当前状态」里选「身体有不舒服」。</p></div>'
    :`<p class="helper left">本地规则只按你选的时间、地点和重点安排${text?'，不会读取上面这段文字':''}。</p><button class="primary full" data-action="generate-offline">用本地规则安排</button>`;
  showModal('现在连不上 AI',`<p>${text?`你的要求已保留：「${esc(text)}」。联网后${kind==='adjust'?'再点「调整」':'点「给我安排」'}即可继续。`:'联网后可以再试一次 AI。'}</p>${local}<button class="secondary full" data-action="close">保留要求，联网后再试</button>`);
}
function clarifyDialog(question,next){showModal('再确认一下',`<p>${esc(question)}</p><form id="ai-clarify-form" data-next="${next}"><label>你的回答<textarea name="answer" required maxlength="500"></textarea></label><button class="primary full" type="submit">继续 ${icon('arrow')}</button></form>`);}
function referDialog(reason){showModal('先照顾好身体',`<p>${esc(reason)}</p><p class="helper left">这次不自动安排训练。可以先记下现在的状态。</p><button class="primary" data-action="observation">记录当前状态</button>`);}
// 「参考我的知识库」：关掉时知识条目、总结卡、用途备注都不参与（本地规则与 AI 一致）。
const referenceMode=()=>state.settings?.planningReferences?.mode||(state.settings?.useCorpus===false?'none':'auto');
const corpusOn=()=>referenceMode()!=='none';
const planUses=()=>referenceMode()==='auto'?(state.activityUses||[]):[];
async function planWithAI(req,extra={}){
  const input=buildPlanInput(state,req,{...extra,useCorpus:corpusOn()});
  const refs=[...input.personalKnowledge,...input.knowledgeSummaries].map(ref=>{const k=state.knowledge.find(x=>x.id===ref.id);return {...ref,sourceUrl:k?.url||k?.sourceUrl||''};});
  const r=await askAI('plan',input,x=>validatePlan(x,{request:req,profile:state.profile,uses:planUses(),refs,method:input.methodPreference,videoCandidates:input.videoCandidates}));
  if(r.plan)r.plan.usedCorpus=corpusOn();
  return r;
}
async function prepareAssistantTrainingPlan(text, previous, pendingText, isCurrent) {
  const prior = previous?.request;
  const desired = [pendingText,text].filter(Boolean).join('\n').slice(0,8000);
  const defaults = {...(prior||request),timeMode:'training',minutes:Math.max(10,Math.min(120,Number((prior||request).minutes)||20)),userText:desired};
  const blocked = safetyBlock(state.profile,defaults) || abilityBlock(state.assessments);
  if(blocked)return {status:'refer',reason:blocked};
  const interpreted=await askAI('intake',buildIntakeInput(state,desired,defaults),x=>validateIntake(x,defaults));
  if(!isCurrent()||interpreted.status!=='ok')return interpreted;
  let next=interpreted.request;
  if(prior){
    next=preservePainContext(prior,{
      ...prior,...next,avoid:[...new Set([...(prior.avoid||[]),...(next.avoid||[])])],
      equipment:next.equipment??prior.equipment,
      preferredSystems:next.preferredSystems.length?next.preferredSystems:prior.preferredSystems,
      preferences:next.preferences||prior.preferences,
      bodyToday:next.bodyToday||prior.bodyToday
    });
  }
  const unsafe=safetyBlock(state.profile,next)||abilityBlock(state.assessments);
  if(unsafe)return {status:'refer',reason:unsafe};
  return planWithAI(next,previous?{previousPlan:previous,instruction:desired}:{});
}
async function aiPlan(){
  const text=aiState.text.trim(),defaults={...request,targetRegions:request.targetRegions||[],userText:text,bodyToday:'',painContextText:''};
  const blocked=safetyBlock(state.profile,defaults)||abilityBlock(state.assessments);if(blocked)return referDialog(blocked);
  let req={...defaults,equipment:defaults.equipment??null,preferredSystems:[],avoid:[],bodyToday:'',preferences:''};
  if(text){const r=await askAI('intake',buildIntakeInput(state,text,defaults),x=>validateIntake(x,defaults));if(r.status==='clarify')return clarifyDialog(r.question,'plan');if(r.status==='refer')return referDialog(r.reason);req=r.request;}
  if(Array.isArray(defaults.equipment)){
    req.equipment=defaults.equipment.filter(id=>!req.equipment||req.equipment.includes(id));
  }
  const r=await planWithAI(req);
  if(r.status==='clarify')return clarifyDialog(r.question,'plan');if(r.status==='refer')return referDialog(r.reason);
  if(commit(s=>{s.draft=r.plan;s.aiPending=null;})){request=structuredClone(r.plan.request);aiState.text='';toast(r.warnings[0]||'已生成今天的安排，可以调整或直接开始。');}
}
async function aiAdjust(instruction){
  const p=state.draft;
  const intake=await askAI('intake',buildIntakeInput(state,instruction,p.request),x=>validateIntake(x,{...p.request,userText:instruction}));
  if(intake.status==='clarify')return clarifyDialog(intake.question,'adjust');if(intake.status==='refer')return referDialog(intake.reason);
  const req=preservePainContext(p.request,{...p.request,...intake.request,equipment:intake.request.equipment??p.request.equipment}),blocked=safetyBlock(state.profile,req)||abilityBlock(state.assessments);if(blocked)return referDialog(blocked);
  if(Array.isArray(p.request.equipment)){
    req.equipment=p.request.equipment.filter(id=>!req.equipment||req.equipment.includes(id));
  }
  const r=await planWithAI(req,{previousPlan:p,instruction});
  if(r.status==='clarify')return clarifyDialog(r.question,'adjust');if(r.status==='refer')return referDialog(r.reason);
  if(commit(s=>s.draft=r.plan)){request=structuredClone(r.plan.request);aiState.adjustText='';toast(r.warnings[0]||'已调整，重量请按新动作重新选择。');}
}
// 能力整理：AI 只出草稿；用户逐条确认后才写入 abilityEvidence / assessments。
function abilityIntake(meta){
  // 先在本机检查红旗：明确的直接转介（不发给 AI）；只出现在否定 / 已缓解语境里的，先请用户确认。
  const flags=redFlagCheck(meta.rawText,meta.flagsCleared||[]);
  if(flags.status==='refer'){pendingAbility={...meta};return referDialog('你提到的情况（'+flags.flags.join('、')+'）可能需要及时处理，不适合由 App 自行判断。请先咨询医生或康复专业人员；这段内容不会写进能力档案。');}
  if(flags.status==='confirm'){pendingAbility={...meta,pendingFlags:flags.flags};return showModal('先确认一下',`<p>你的描述里提到了「${flags.flags.map(esc).join('」「')}」，看起来是说现在没有这种情况。</p><p class="helper left">为了安全，请确认：<strong>现在没有</strong>这些情况。如果其实还有，或者拿不准，请先咨询医生或康复专业人员。</p><button class="primary full" data-action="ability-flags-absent">确认现在没有，继续整理</button><button class="secondary full" data-action="ability-flags-present">其实还有 / 拿不准</button>`);}
  pendingAbility={...meta};toast('AI 正在整理，请稍等…');
  withBusy(async()=>{
    const r=await askAI('ability-intake',buildAbilityIntakeInput(state,meta),x=>validateAbilityIntake(x,meta));
    if(r.status==='clarify')return clarifyDialog(r.question,'ability');
    if(r.status==='refer')return referDialog(r.reason);
    pendingAbility={...meta,...r};showModal('核对整理结果',abilityConfirmForm(pendingAbility));
  });
}
function readAbilityConfirm(f){
  return pendingAbility.drafts.flatMap((d,n)=>{if(!f.get(`keep_${n}`))return [];
    const use=f.get(`use_${n}`);
    return [{dimension:f.get(`dimension_${n}`),signal:f.get(`signal_${n}`),bodyAreas:f.getAll(`area_${n}`),side:f.get(`side_${n}`),context:f.get(`context_${n}`)||'',note:f.get(`note_${n}`)||'',observedAt:f.get(`observedAt_${n}`),evidenceQuote:d.evidenceQuote,recommendationUse:allowedUses(d).includes(use)?use:'off'}];});
}
function logInputDialog(text=''){showModal('粘贴训练记录',`<form id="ai-log-form"><label>备忘录、聊天记录或一段话<textarea name="text" required maxlength="20000" rows="9" placeholder="例如：\n9.23 练胸\n卧推 60kg 3×8，最后一组只做了 6 个\n肩有点酸\n昨天跑步 5 公里 32 分钟">${esc(text)}</textarea></label><p class="helper left">AI 会整理成训练记录草稿，逐条核对后才会保存。原文没写的重量、次数会留空。</p><button class="primary full" type="submit">开始整理 ${icon('arrow')}</button></form>`);}
const actOptions=selected=>`<option value="">不关联动作库（自定义动作）</option>${Object.entries(systems).map(([sys,label])=>`<optgroup label="${label}">${activities.filter(a=>a.system===sys).map(a=>`<option value="${a.id}" ${a.id===selected?'selected':''}>${esc(a.name)}</option>`).join('')}</optgroup>`).join('')}`;
function logConfirmDialog(){
  const {text,drafts,unparsed,warnings=[]}=pendingLog,dup=state.sessions.some(x=>x.rawText===text);
  showModal('核对整理结果',logConfirmationHTML(pendingLog,{duplicate:dup,actOptions}));
}
function readLogConfirm(f){
  const num=v=>v===''||v==null?null:Number(v);
  return pendingLog.drafts.map((d,n)=>({date:f.get(`date_${n}`)||null,durationMinutes:num(f.get(`min_${n}`)),effort:num(f.get(`effort_${n}`)),feedback:f.get(`fb_${n}`).trim(),bodyNotes:f.get(`body_${n}`).trim(),
    items:d.items.flatMap((i,k)=>f.get(`use_${n}_${k}`)?[{activityId:f.get(`act_${n}_${k}`)||null,name:f.get(`name_${n}_${k}`).trim()||i.name,sets:parseSetsText(f.get(`sets_${n}_${k}`)),durationMinutes:num(f.get(`imin_${n}_${k}`)),distanceKm:num(f.get(`km_${n}_${k}`)),note:f.get(`note_${n}_${k}`),sourceText:i.sourceText,warnings:i.warnings||[],confirmed:Boolean(f.get(`confirm_${n}_${k}`))}]:[])})).filter(d=>d.items.length);
}
function finishDialog(){
  if(!canLeaveAction())return;
  const p=state.draft;if(!p)return;const completed=p.items.filter(i=>i.status==='completed');
  if(!completed.length){toast('先确认至少一个实际完成的动作。');return;}
  const pending=p.items.filter(i=>i.status==='pending').length;
  const {only,videos,minutes}=followTotals(completed);
  const suggested=only&&videos.every(i=>i.actualMinutes!=null)?minutes:'';
  showModal('保存训练',`${followFinishHTML(completed)}${pending?`<p class="small muted">${pending} 个未记录动作将记为跳过。</p>`:''}<form id="finish-form">${p.source==='free'?choiceGroup('actualPlace','实际场地（可选）',{'':'不填',...places},p.actualPlace||''): ''}<div class="field-row"><label>${videos.length?"整场分钟（含跟练）":"实际时长（分钟）"}<input name="actualMinutes" type="number" min="1" max="1440" step="1" value="${suggested}" placeholder="可选"></label><label>费力程度（1～10）<input name="effort" type="number" min="1" max="10" step="1" placeholder="可选"></label></div><label>整体感受（可选）<textarea name="feedback" rows="2" maxlength="4000"></textarea></label>${trialFeedbackHTML(completed)}<details class="feedback-details" ${only?"hidden":""}><summary>组次与心得</summary>${completed.filter(i=>!i.followRecord).map(i=>`<div class="item-feedback"><label>${esc(activityName(i))} · 实际组次<input name="sets_${i.id}" value="${esc(setsText(i.actualSetDetails||[]))}" placeholder="${esc(i.prescription?.sets?`计划 ${i.prescription.sets} 组 × ${i.prescription.reps?`${i.prescription.reps} 次`:`${i.prescription.seconds||'?'} 秒`}，填实际完成，如 60kg×8、60kg×8`:'如 60kg×8、60kg×8 或 60秒')}"></label><label>心得<textarea name="item_${i.id}" maxlength="2000" placeholder="可选：这条会保存到本次记录"></textarea></label>${i.activityId?`<label class="checkbox-line"><input type="checkbox" name="pin_${i.id}"> 同时保存为这个动作的长期心得</label>`:''}</div>`).join('')}</details><button class="primary full" type="submit">保存这次训练 ${icon('check')}</button></form>`);
}
function knowledgeDialog(id){
  const k=state.knowledge.find(k=>k.id===id);
  showModal(k?'编辑收藏':'收藏一个好想法',`<form id="knowledge-form" data-id="${esc(id||'')}"><label>标题<input name="title" required maxlength="120" value="${esc(k?.title||'')}" placeholder="它在讲什么？"></label><label>来源链接<input name="url" type="url" value="${esc(k?.url||'')}" placeholder="https://…（可选）" ${k?.linkOnly?'readonly':''}></label><label>作者或来源<input name="sourceTitle" maxlength="180" value="${esc(k?.sourceTitle||'')}" placeholder="创作者名称、书籍或自己的思考"></label><label>摘录 / 我的想法<textarea name="text" maxlength="8000" placeholder="把值得保留的内容贴在这里，也可以写下自己的问题。">${esc(k?.text||'')}</textarea></label><label>主题（可选，用顿号或逗号分隔）<input name="topics" maxlength="80" value="${esc(normalizeTopics(k?.topics).join('、'))}" placeholder="例如：髋关节热身"></label>${k?.linkOnly?'':`<label class="checkbox-line"><input type="checkbox" name="useInPlanning" ${k?.useInPlanning?'checked':''}>允许推荐时参考这条个人收藏（整理入库后生效）</label><label>关联动作（可选）<select name="activityId"><option value="">暂不关联</option>${activities.map(a=>`<option value="${a.id}" ${k?.activityIds?.[0]===a.id?'selected':''}>${a.name}</option>`).join('')}</select></label>`}${k?.linkOnly?'':`<p class="helper left">保存到私人收件箱。链接不会自动抓取；你可以先保留自己的摘录。</p>`}<button type="submit" class="primary full">保存收藏 ${icon('bookmark')}</button></form>`);
  if(!k?.linkOnly)$('#knowledge-form [name=topics]')?.closest('label')?.insertAdjacentHTML('afterend',knowledgeTypeReviewHTML(k||{}));
}
async function analyzeOutlinePart(button){
  const box=button.closest('[data-outline]'),out=button.nextElementSibling;
  const capture=state.captures.find(c=>c.id===box.dataset.outline);
  const knowledge=state.knowledge.find(k=>k.id===capture?.knowledgeId);
  const outline=sourceOutline(capture,knowledge),row=outline?.rows[Number(button.dataset.outlineAsk)];
  if(!row||outline.signature!==box.dataset.signature)return toast('来源已改变，请重新打开目录。');
  await aiProbePromise;
  if(!button.isConnected||!$('#sheet').open||!ensureAI())return;
  button.disabled=true;out.textContent='正在分析所选材料…';
  try{
    const res=await askAI('source-brief',outlineSegmentInput(capture,row),x=>reviewSourceBrief(x,row.items),{repair:false});
    if(!button.isConnected||!$('#sheet').open||!currentAccountMatches())return;
    if(sourceOutline(state.captures.find(c=>c.id===capture.id),knowledge)?.signature!==outline.signature)throw Error('来源已更新，请重新打开目录。');
    if(res.status==='ok')out.innerHTML=sourceBriefHTML(res.brief);
    else out.textContent=res.question;
  }catch(err){out.textContent=err.message||'分析未完成，请稍后再试。';}
  finally{button.disabled=false;}
}
function captureDialog(id){
  const capture=id?(state.captures||[]).find(c=>c.id===id):null;
  if(capture){
    showModal('补充分享内容',`<form id="capture-form" data-id="${esc(capture.id)}"><label>分享链接<input name="rawUrl" type="url" value="${esc(capture.rawUrl||'')}" readonly></label><label>作者或来源（可选）<input name="sourceTitle" maxlength="180" value="${esc(capture.sourceTitle||'')}"></label><label>分享文字 / 文案 / 字幕（可选）<textarea name="shareText" maxlength="8000" rows="5">${esc(capture.shareText||'')}</textarea></label><label>我为什么想收藏（可选）<textarea name="userNote" maxlength="1000">${esc(capture.userNote||'')}</textarea></label><button type="submit" class="primary full">保存补充内容 ${icon('bookmark')}</button></form>`);
    return;
  }
  // 新收藏：抖音 / 小红书 / B 站「复制链接」得到的整段文字直接粘进来，链接、平台和作者自动识别。
  showModal('收藏一条分享',`<button class="primary full" type="button" data-action="paste-capture">${icon('link')} 一键粘贴刚复制的分享</button><form id="capture-form" class="review-sheet"><label>分享内容<textarea name="shareText" maxlength="8000" rows="3" placeholder="把抖音、小红书、B 站「复制链接」得到的整段文字粘贴在这里，不用自己挑出链接。也可以只写一段文字。"></textarea></label><p class="small muted" id="capture-detect">粘贴后这里会显示识别到的链接。</p><label>下次什么时候想起它？（选填）<input type="text" name="trialWhen" maxlength="80" placeholder="例如，练背时回看划船第二段"></label><details><summary>我想怎么用 · 可跳过</summary><div class="intent-choices">${['学动作','以后跟练','记住观点','参考方案'].map(v=>`<label><input type="checkbox" name="savedFor" value="${v}">${v}</label>`).join('')}</div><label>作者或来源<input name="sourceTitle" maxlength="180" placeholder="不填会尽量从分享文字里认出来"></label><label>我为什么想收藏<textarea name="userNote" maxlength="1000" rows="2" placeholder="例如：想试试他的髋部训练思路。"></textarea></label></details><p class="helper left">只收藏或只存原文不会请求 AI。整理前会先保存原件。</p><div class="capture-submit-actions"><button type="submit" class="primary">收藏并整理</button><button type="submit" class="secondary" value="personal" id="capture-personal" hidden>只存原文</button><button type="submit" class="secondary" value="follow" id="capture-follow" hidden>存为跟练</button><button type="submit" class="secondary" value="bookmark" id="capture-bookmark" hidden>只收藏</button></div></form>`);
}
function manualVideoSummaryDialog(captureId){
  const capture=state.captures.find(c=>c.id===captureId),knowledge=capture&&state.knowledge.find(k=>k.id===capture.knowledgeId);
  if(!capture||!knowledge)return toast('找不到这条视频，请刷新后重试。');
  const url=safeURL(capture.rawUrl);
  showModal('自己整理这条视频',`<p class="helper left">这条视频超过 30 分钟，自动视频理解已停止，不会调用模型分析视频。你可以只记下它是什么、想练什么；保存后会保留原视频链接，相关训练安排可提示你打开原视频。内容来自你的描述，不代表 AI 已核实视频。</p><p class="source-link-row">${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开原视频 ${icon('arrow')}</a>`:''}<button class="text-button" type="button" data-copy-video-url="${esc(capture.id)}">复制视频链接</button></p><form id="manual-video-summary-form" data-capture-id="${esc(capture.id)}"><label>卡片标题<input name="title" maxlength="120" value="${esc(knowledge.title||capture.sourceTitle||'')}" placeholder="例如：背部跟练视频"></label><label>内容类型<select name="contentType">${Object.entries(CONTENT_TYPES).map(([id,label])=>`<option value="${id}" ${(knowledge.contentType||capture.manualContentType||'follow_along')===id?'selected':''}>${label}</option>`).join('')}</select></label><label>我的总结<textarea name="summary" required minlength="8" maxlength="2000" rows="7" placeholder="例如：这是一个约 30 分钟的背部跟练视频，主要跟练划船和下拉动作。我打算练背时打开原视频跟练。">${esc(capture.manualSummary||'')}</textarea></label><label>主题关键词（可选）<input name="topics" maxlength="80" value="${esc((knowledge.topics||[]).join('、'))}" placeholder="例如：背部、跟练、划船"></label><label class="checkbox-line"><input type="checkbox" name="useInPlanning" ${!knowledge.manualSummary||knowledge.useInPlanning?'checked':''}>允许相关训练安排参考，并显示原视频入口</label><p class="small muted">视频文件不会保存到循动。勾选后这张个人总结会作为训练参考；动作选择仍按动作库、时间和当天状态生成。</p><button class="primary full" type="submit">保存我的总结 ${icon('check')}</button></form>`);
}
function updateCombinedShortcut(form,text){
  let button=form.querySelector('[data-combined-input]');
  if(!button){
    button=document.createElement('button');
    button.type='button';button.className='secondary full';
    button.textContent='分开保存跟练、反馈或想学的内容';
    button.dataset.combinedInput=form.id==='video-log'?'share':'shareText';
    const field=form.elements.namedItem(button.dataset.combinedInput);
    field.closest('label').after(button);
  }
  button.hidden=!combinedDraft(state,text);
}
function openCombined(text,id){
  const d=combinedDraft(state,text,new Date(),id);
  if(!d)return toast('请在同一条消息里提供一个视频链接和你的记录。');
  const sheet=$('#sheet'),previous=sheet.open?[...sheet.childNodes]:[],oldClass=sheet.className;
  showModal('分项核对',combinedForm(d,text));
  const form=$('#combined-form');
  if(previous.length){
    const back=document.createElement('button');
    back.type='button';back.className='text-button';back.textContent='返回原表单';
    back.onclick=()=>{sheet.replaceChildren(...previous);sheet.className=oldClass;fitSheet();};
    form.querySelector('details').after(back);
  }
  updateCombined(form,d);
  form.addEventListener('change',()=>{updateCombined(form,d);fitSheet();});
  form.addEventListener('submit',event=>{
    event.preventDefault();event.stopPropagation();
    if(!form.isConnected)return;
    const data=new FormData(form),pick=Object.fromEntries(data);
    for(const key of ['bookmark','practice','feedback','learn','repeat'])pick[key]=data.has(key);
    try{
      if(pick.practice&&pick.destination==='join'&&timer)throw Error('请先处理正在进行的计时。');
      const result=applyCombined(state,d,pick);
      if(!commit(s=>Object.assign(s,result.state)))return showFormError(form,$('#toast').textContent);
      videoEditor=null;render();
      const labels={bookmark:'收藏链接',practice:result.joined?'跟练已加入草稿，结束本场后计入':'已单独记录本次跟练',feedback:'我的反馈',learn:'我想学的'};
      showModal('已保存选中内容',`<p>${result.choices.map(k=>labels[k]).join(' · ')}</p>
        ${result.knowledgeId?`<button class="secondary full" data-open-knowledge="${esc(result.knowledgeId)}">查看资料与反馈</button>`:''}
        <button class="primary full" data-action="close">完成</button>`);
    }catch(e){
      if(/再记一次/.test(e.message))form.querySelector('[data-repeat-video]').hidden=false;
      showFormError(form,e.message);
    }
  });
}
// 粘贴框实时显示识别结果。
function showCaptureDetection(){
  const form=$('#capture-form'),out=$('#capture-detect');if(!form||form.dataset.id||!out)return;
  form.querySelector('[value=append]')?.remove();
  updateCombinedShortcut(form,form.shareText.value);
  const r=splitSharedText(form.shareText.value);
  $('#capture-bookmark').hidden=!r.rawUrl;
  $('#capture-personal').hidden=!!r.rawUrl||!form.shareText.value.trim();
  $('#capture-follow').hidden=!r.rawUrl;
  out.textContent=!form.shareText.value.trim()?'粘贴后这里会显示识别到的链接。':r.rawUrl?`✓ 识别到${capturePlatforms[r.platform]||''}链接：${r.rawUrl.replace(/^https?:\/\//,'').slice(0,48)}${r.creatorHint?` · 作者：${r.creatorHint}`:''}`:'没有识别到链接，会作为一段文字保存。';
}
function ingestSettingsDialog(){
  // 两条线路都可以配置，选一条作为当前使用；进行中的任务仍在提交它的线路上查询。
  const r=ingestRoutes(state);
  const route=id=>{const x=INGEST_ROUTES[id],cfg=r[id];return `<fieldset class="ingest-route ${r.active===id?'active':''}"><legend><label class="checkbox-line"><input type="radio" name="active" value="${id}" ${r.active===id||(!r.active&&id==='aliyun')?'checked':''}> <strong>${x.label}</strong> <span class="small muted">· ${x.hint}</span>${r.active===id?' <span class="badge">当前使用</span>':''}</label></legend><label>服务地址<input name="${id}_base" type="url" inputmode="url" value="${esc(cfg?.base||x.defaultBase)}" placeholder="https://…${x.suffix}"></label><label>个人访问码<input name="${id}_token" type="password" autocomplete="off" placeholder="${cfg?'已保存；留空表示不修改':'留空 = 沿用另一条线路的访问码'}"></label><button class="text-button" type="button" data-ingest-test="${id}">测试连接</button><span class="small muted" data-ingest-result="${id}">${cfg?'已配置':'尚未配置'}</span></fieldset>`;};
  showModal('自动视频整理',`<p>配置后，收藏公开的抖音、小红书或 B 站视频时可自动生成待确认知识卡。链接会发送到你自己的云端服务；服务用 TikHub 取得播放信息，再交百炼读取口播、画面与字幕。原视频不作为个人收藏长期存储；解析期间的短期中转或百炼临时文件，不会随预览延长到七天。为显示动作片段截图，关键帧缩略图会在你配置的云服务中临时保存：新版任务最多七天，旧任务仍按原有效期。确认保存为动作配图后，压缩图另存在本机，不随云端预览到期删除。</p><form id="ingest-settings-form" novalidate>${route('aliyun')}${route('cloudflare')}<p class="helper left">两条线路可以都配置好，用上面的单选按钮选当前使用哪一条；切换后新收藏走新线路，已经在处理的视频仍在原线路上完成。15～30 分钟 Omni 音画理解请选阿里云 FC；Cloudflare 目前不接收超过 15 分钟的视频，以免百炼下载媒体超时。只想用一条线路时，把另一条的地址清空即可。</p><label class="checkbox-line"><input name="consent" type="checkbox">我同意主动收藏或重试时，向所选服务发送分享链接，并用百炼处理公开媒体内容</label><p class="notice error" data-ingest-settings-error role="alert" aria-live="polite" hidden></p><button class="primary full" type="submit">保存自动整理设置</button></form>${r.active?'<button class="secondary full" data-action="clear-ingest">清除本机自动整理设置</button>':''}<p class="helper left">访问码只保存在这台设备，导出备份会移除。</p>`);
}
async function startIngest(captureId,force=false,briefOnly=false){
  const capture=state.captures.find(c=>c.id===captureId),cfg=ingestConfig(state);
  if(!capture)return;
  if(!cfg){ingestSettingsDialog();return;}
  if(!supportedAutoCapture(capture)){toast('自动整理目前支持公开的抖音、小红书和 B 站视频。');return;}
  if(ingestStarting.has(captureId)||capture.ingestStatus==='queued')return;
  ingestStarting.add(captureId);
  try{
    const jobId=await submitIngest(capture,cfg,{force,briefOnly});
    if(commit(s=>{const c=s.captures.find(c=>c.id===captureId);c.ingestJobId=jobId;c.ingestRoute=cfg.id;c.ingestStatus='queued';c.ingestError='';c.ingestWarning='';c.updatedAt=new Date().toISOString();const k=s.knowledge.find(k=>k.id===c.knowledgeId);if(k&&k.status==='inbox')k.text='正在读取来源正文、图片或视频内容。';})){
      render();toast('已保存链接，正在后台读取来源内容。');
    }
  }catch(e){
    if(e.code==='too_long'&&commit(s=>{const c=s.captures.find(x=>x.id===captureId);c.ingestStatus='failed';c.ingestErrorCode='too_long';c.ingestError=e.message||'目前只自动整理 30 分钟以内的视频。';c.updatedAt=new Date().toISOString();})){render();}
    toast(e.message||'自动整理暂时不可用，链接已保存在收件箱。');
  }
  finally{ingestStarting.delete(captureId);if(state.captures.find(c=>c.id===captureId)?.ingestStatus!=='queued')organizeAfterIngest.delete(captureId);}
}
async function pollIngest(captureId){
  // 用提交这个任务的那条线路查询；旧任务没有记录线路时用当前线路。
  const c=state.captures.find(x=>x.id===captureId),cfg=(c?.ingestRoute&&ingestConfigFor(state,c.ingestRoute))||ingestConfig(state);
  if(!c||!cfg||!c.ingestJobId||c.ingestStatus!=='queued'||ingestPolling.has(captureId)||navigator.onLine===false)return;
  ingestPolling.add(captureId);
  let terminal=false;
  try{
    const result=await readIngestJob(c.ingestJobId,cfg);
    if(result.status==='queued'){
      if(result.sourceBrief&&JSON.stringify(c.sourceBrief)!==JSON.stringify(result.sourceBrief)&&commit(s=>applyIngestResult(s,captureId,result)))render();
      return;
    }
    terminal=true;
    if(commit(s=>applyIngestResult(s,captureId,result))){
      render();
      if(result.status==='complete'){
        const saved=state.captures.find(c=>c.id===captureId);
        toast(saved?.cardDraft?'知识卡草稿已准备好，请核对。':saved?.sourceBrief?'简介和检索词已就绪，随时可以查找。':needsVisualReview(saved)?'画面解析未完成，现有字幕疑似歌词，请重新读取画面。':saved?.transcript?.model==='platform-subtitle'?'仅取得平台字幕，尚未完成画面理解。':'来源材料已保存，可稍后核对整理。');
        if(organizeAfterIngest.delete(captureId)){
          if(page==='knowledge'&&!$('#sheet').open)prepareShareBatch(captureId);
        }else if(saved?.cardDraft&&page==='knowledge'&&knowledgeDetailId===saved.knowledgeId&&!$('#sheet').open)reviewIngestDraft(captureId);
      }else{organizeAfterIngest.delete(captureId);toast(result.message||'暂时无法自动整理，链接仍在收件箱。');}
    }
  }catch(e){if((terminal||jobLookupExpired(c,e))&&commit(s=>{const item=s.captures.find(x=>x.id===captureId);item.ingestStatus='failed';item.ingestError=terminal?'云端结果无法核对，请重试。':'任务已过期，请重试。';}))render();}
  finally{ingestPolling.delete(captureId);}
}
function knowledgeTypeReviewHTML(card){
  const types=`<label>内容类型<select name="contentType"><option value="">未分类</option>${Object.entries(CONTENT_TYPES).map(([id,label])=>`<option value="${id}" ${card.contentType===id?'selected':''}>${label}</option>`).join('')}</select></label>`;
  const points=(card.planPoints||[]).length?`<fieldset class="plan-point-review"><legend>视频明确说过的方案安排</legend><p class="small muted">这些是来源里的说法，不会直接当成你的个人训练计划。每条都可以取消或修改。</p>${card.planPoints.map((p,n)=>`<div class="log-item"><label class="checkbox-line"><input type="checkbox" name="planKeep_${n}" checked> 保留第 ${n+1} 条方案内容</label><label>属于哪部分<select name="planKind_${n}">${Object.entries(PLAN_POINT_KINDS).map(([id,label])=>`<option value="${id}" ${p.kind===id?'selected':''}>${label}</option>`).join('')}</select></label><label>整理后的说法<textarea name="planText_${n}" maxlength="300">${esc(p.text)}</textarea></label><p class="small muted">来源${p.startMs!=null?` · ${Math.floor(p.startMs/60000)}:${String(Math.floor(p.startMs/1000)%60).padStart(2,'0')}`:''}：「${esc(p.evidenceQuote)}」</p></div>`).join('')}</fieldset>`:'';
  return types+points;
}
function knowledgeConfirmDialog(){
  const {captureId,card,warnings=[]}=pendingKnowledge;
  const capture=(state.captures||[]).find(c=>c.id===captureId);
  if(!capture)return toast('找不到这条分享，请刷新后重试。');
  const hasModelEvidence=card.claims.some(c=>['workflow_model','ocr_model'].includes(c.evidenceSource));
  const evidenceLabel=claim=>claim.evidenceSource==='ocr_model'&&claim.imageIndex!=null?`第 ${claim.imageIndex+1} 张图片文字（AI识别 · 待核对）`:claim.evidenceSource==='workflow_model'&&claim.imageIndex!=null?`第 ${claim.imageIndex+1} 张图片观察（AI描述 · 待核对）`:claim.evidenceSource==='workflow_model'?'AI 画面描述（待核对）':claim.evidenceKind==='user_text'&&claim.evidenceSource==='parser'?'小红书笔记正文':claim.evidenceKind==='user_summary'?'你自己写的视频总结':claim.evidenceKind==='asr_transcript'?'视频语音':claim.evidenceKind==='frame_ocr'?'画面字幕':claim.evidenceKind==='keyframe_description'?'画面解析':'你提供的文字';
  const evidenceHelp=capture.imageEvidence?.length?'每条观点都附有原文或对应图片依据。AI 图像描述和文字识别可能有误，请打开原图文核对后保存。':'每条观点都附有视频语音、画面或字幕依据。AI 识别可能有误，请打开原视频核对后保存。';
  showModal('核对知识卡',`${warnings.length?`<div class="notice">${warnings.map(w=>`<p class="small">${esc(w)}</p>`).join('')}</div>`:''}<p class="muted">${evidenceHelp}</p><form id="knowledge-confirm-form"><label>标题<input name="title" required maxlength="120" value="${esc(card.title)}"></label><label>摘要（可选）<textarea name="summary" maxlength="700">${esc(card.summary||'')}</textarea></label>${card.claims.map((claim,n)=>`<fieldset class="log-item"><label class="checkbox-line"><input type="checkbox" name="keep_${n}" checked> 保留第 ${n+1} 条</label><label>整理后的观点<textarea name="claim_${n}" required maxlength="500">${esc(claim.text)}</textarea></label><p class="small muted">${evidenceLabel(claim)}${claim.startMs!=null?` · ${Math.floor(claim.startMs/60000)}:${String(Math.floor(claim.startMs/1000)%60).padStart(2,'0')}`:''}：「${esc(claim.evidenceQuote)}」</p></fieldset>`).join('')}<fieldset><legend>关联现有动作（可选）</legend>${card.activityLinks.map((link,n)=>`<div class="link-row"><label class="checkbox-line"><input type="checkbox" name="linkKeep_${n}" checked> <select name="link_${n}">${activities.map(a=>`<option value="${a.id}" ${a.id===link.activityId?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label><span class="small muted">原文：「${esc(link.evidenceQuote)}」</span><div class="field-row"><label>用途${link.use?'<span class="small muted">（AI 按原文建议）</span>':''}<select name="linkUse_${n}"><option value="">不记用途</option>${Object.entries(USES).map(([v,l])=>`<option value="${v}" ${link.use===v?'selected':''}>${l}</option>`).join('')}</select></label><label>部位<select name="linkRegion_${n}"><option value="">不指定</option>${Object.entries(bodyRegions).map(([v,r])=>`<option value="${v}" ${link.region===v?'selected':''}>${esc(r.label)}</option>`).join('')}</select></label></div><input type="hidden" name="linkNote_${n}" value="${esc(link.note||'')}"></div>`).join('')||'<p class="small muted">AI 没有找到可由原文核对的现有动作。</p>'}</fieldset><label>主题（可选，用顿号或逗号分隔）<input name="topics" maxlength="80" value="${esc((card.topics||[]).join('、'))}" placeholder="例如：髋关节热身、核心训练" list="topic-options"></label><datalist id="topic-options">${corpusTopics(state).map(t=>`<option value="${esc(t.topic)}">`).join('')}</datalist><label class="checkbox-line"><input type="checkbox" name="useInPlanning" ${hasModelEvidence?'':'checked'}>作为长期知识，安排训练时可以参考${hasModelEvidence?'（含 AI 图像观察或文字识别，建议核对后再打开）':''}</label><p class="helper left">这张卡来自你收藏的内容，观点未经专业审核。即使允许参考，也不能绕过当天的安全、器械和时间限制。</p><button class="primary full" type="submit">保存到个人知识库 ${icon('check')}</button></form>`);
  $('#knowledge-confirm-form .log-item')?.insertAdjacentHTML('beforebegin',knowledgeTypeReviewHTML(card));
  const brief=card.sourceBrief;
  if(brief)$('#knowledge-confirm-form').insertAdjacentHTML('afterbegin',`<fieldset class="brief-review"><legend>先看内容简介</legend>${sourceBriefHTML(brief)}<label>修改简介<textarea name="briefSummary" maxlength="300">${esc(brief.summary)}</textarea></label></fieldset>`);
  const author=card.authorStatements||[];
  if(author.length)$('#knowledge-confirm-form button[type=submit]').insertAdjacentHTML('beforebegin',`<fieldset class="author-review"><legend>作者说法 · 逐条确认</legend><p class="helper left">记录来源主张，不是效果验证，也不自动送入训练安排。</p>${author.map((a,n)=>`<div class="log-item"><label class="checkbox-line"><input name="authorKeep_${n}" type="checkbox" checked>保留：${esc(a.subject||a.kind)}</label><label>整理后的作者说法<textarea name="authorText_${n}" maxlength="300">${esc(a.statement)}</textarea></label><label>原文明确的条件（可选）<textarea name="authorCondition_${n}" maxlength="200">${esc(a.conditions)}</textarea></label><details><summary>原文依据</summary><blockquote>${esc(a.evidenceQuote)}</blockquote></details></div>`).join('')}</fieldset>`);
}
function reviewIngestDraft(captureId){
  const capture=state.captures.find(c=>c.id===captureId);
  if(!capture?.cardDraft)return preferVideoIngest(capture)?startIngest(captureId,true):analyzeCapture(captureId);
  const checked=validateKnowledgeImport({status:'ok',card:capture.cardDraft},capture);
  if(!checked.ok){toast('知识卡草稿的来源依据已失效，请重新整理。');return;}
  pendingKnowledge={captureId,card:checked.card,warnings:checked.warnings};knowledgeConfirmDialog();
}
function analyzeCapture(captureId,{existingOnly=false,briefOnly=false}={}){
  const capture=(state.captures||[]).find(c=>c.id===captureId);
  if(!capture)return toast('找不到这条分享，请刷新后重试。');
  if(!existingOnly&&preferVideoIngest(capture))return startIngest(captureId,true);
  if(needsVisualReview(capture)&&!buildKnowledgeImportInput(state,capture).evidence.length){toast('现有文字疑似歌词，不能据此整理动作。请重新解析画面或补充来源正文。');return;}
  if(!captureHasEvidence(capture)){captureDialog(captureId);toast('先补充文案、字幕或截图中的文字，才能整理。');return;}
  if(!ensureAI())return;
  withBusy(async()=>{
    const input=buildKnowledgeImportInput(state,capture);
    if(!capture.book){input.catalog=[];input.limits.maxActivityLinks=0;}
    let brief=capture.sourceBrief;
    if(!brief||brief.evidenceSignature!==evidenceSignature(input.evidence)||!validateSourceBrief({status:'ok',brief},input.evidence).ok){
      toast('第一步：生成简介与分类…');
      const overview=await askAI('source-brief',buildSourceBriefInput(input),x=>reviewSourceBrief(x,input.evidence),{repair:false});
      if(overview.status==='clarify'){toast(overview.question);return;}
      brief=overview.brief;
      if(accountLocked||!currentAccountMatches())return;
      const current=state.captures.find(x=>x.id===captureId);
      if(!current||current.ingestStatus==='queued'||current.rawUrl!==capture.rawUrl||evidenceSignature(captureEvidence(current))!==evidenceSignature(input.evidence))return toast('来源已变化，未覆盖原内容。');
      if(!commit(s=>{s.captures.find(c=>c.id===captureId).sourceBrief=brief;}))return;
      render();
    }
    if(briefOnly){toast('简介和检索词已就绪，随时可以查找。');return;}
    toast('简介已生成，第二步：按内容类型整理观点和作者说法…');
    const r=await askAI('knowledge-import',buildSourceDetailInput(input,brief),x=>validateKnowledgeImport(x,capture),{repair:false});
    if(r.status==='clarify'){pendingKnowledge={captureId,card:null};showModal('还差一点内容',`<p>${esc(r.question)}</p><button class="primary full" data-edit-capture="${esc(captureId)}">补充来源文字</button>`);return;}
    const card={...r.card,sourceBrief:brief};
    if(!commit(s=>{s.captures.find(c=>c.id===captureId).cardDraft=card;}))return;
    pendingKnowledge={captureId,card,warnings:r.warnings};knowledgeConfirmDialog();
  });
}
// 创作者方法卡：AI 只把这位创作者已确认卡片里的观点归纳成草稿；用户逐条确认后才写入 creatorProfiles。
function synthesizeMethod(creatorKey){
  if(!ensureAI())return;
  let input;
  try{creatorCards(state,creatorKey);input=buildCreatorMethodInput(state,creatorKey);}catch(e){toast(e.message);return;}
  toast('AI 正在归纳这位创作者的方法卡…');
  withBusy(async()=>{
    const r=await askAI('creator-method',input,x=>validateCreatorMethod(x,{cards:input.cards}));
    if(r.status==='clarify'){showModal('再确认一下',`<p>${esc(r.question)}</p><p class="helper left">可以先补充或修改这位创作者的知识卡，再重新整理。</p><button class="secondary full" data-action="close">知道了</button>`);return;}
    pendingMethod={creatorKey,creatorName:input.creator,card:r.card,cards:input.cards,warnings:r.warnings};
    showModal('核对方法卡',methodConfirmForm(pendingMethod));
  });
}
// 问我的知识库：只根据你确认过的知识回答，每条都附出处。没找到相关条目就不调用 AI。
function askDialog(question=''){openAssistant({label:'查自己的知识库',kind:'knowledge'}).then(()=>assistant?.draft(question,false)).then(()=>render()).catch(e=>toast(e.message));}
function answerDialog(question,r){
  const src=s=>`<p class="small muted">${esc(s.kind||'')} · ${esc(s.title||'')}${s.trust?` · <span class="badge warm">${esc(s.trust)}</span>`:''}：「${esc(s.quote)}」</p>`;
  showModal('知识库里是这么说的',`<p class="muted">问：${esc(question)}</p>${r.status==='empty'?`<p>${esc(r.reason)}</p>`:`<ol class="method-principles">${r.answer.map(p=>`<li>${esc(p.text)}${p.sources.map(src).join('')}</li>`).join('')}</ol>${r.gaps?`<p class="small muted">还缺：${esc(r.gaps)}</p>`:''}`}<button class="secondary full" data-action="knowledge-ask" data-question="${esc(question)}">换个问法再问</button>`);
}
function askKnowledge(question){
  const input=buildKnowledgeAskInput(state,question);
  if(!input.entries.length&&!input.summaries.length){answerDialog(question,{status:'empty',reason:input.totalEntries?'你的知识库里没有和这个问题相关的条目。可以换个说法，或者先收藏相关内容。':'知识库还是空的，先收藏一些内容吧。'});return;}
  if(!ensureAI())return;
  withBusy(async()=>{const r=await askAI('knowledge-ask',input,x=>validateKnowledgeAnswer(x,input,{quoteFallback:true}));answerDialog(question,r);});
}
// 整理知识库：AI 按主题归纳成草稿，逐个主题确认后保存。
function digestCorpus(){
  if(!ensureAI())return;
  const input=buildDigestInput(state);
  if(input.entries.length<3){toast('至少需要 3 条已确认的知识才能整理。');return;}
  toast('AI 正在整理你的知识库…');
  withBusy(async()=>{
    const r=await askAI('corpus-digest',input,x=>validateDigest(x,input));
    if(r.status==='empty'){showModal('暂时归纳不出主题',`<p>${esc(r.reason)}</p><button class="secondary full" data-action="close">知道了</button>`);return;}
    pendingDigest={topics:r.topics,input,existing:(state.topicCards||[]).map(t=>t.topic)};
    showModal('核对主题总结',digestConfirmForm(pendingDigest,id=>state.knowledge.find(k=>k.id===id)?.title));
  });
}
// 书摘 / 读书笔记：只存摘录和笔记，不存全文。可以直接入库，也可以交给 AI 整理成要点。
function bookDialog(){
  const ai=aiState.ready&&state.settings?.aiConsent;
  showModal('书摘 / 读书笔记',`<form id="book-form"><label>书名<input name="title" required maxlength="120" placeholder="例如：囚徒健身"></label><div class="field-row"><label>作者（可选）<input name="author" maxlength="80"></label><label>章节 / 页码（可选）<input name="chapter" maxlength="80" placeholder="例如：第 3 章 · 深蹲"></label></div><label>摘录或读书笔记<textarea name="excerpt" required maxlength="8000" rows="7" placeholder="把书里值得记住的段落抄下来，或者写下这一章的要点。"></textarea></label><label>我的理解（可选）<textarea name="note" maxlength="1000" rows="2"></textarea></label><label>主题（可选，用顿号或逗号分隔）<input name="topics" maxlength="80" list="topic-options"></label><datalist id="topic-options">${corpusTopics(state).map(t=>`<option value="${esc(t.topic)}">`).join('')}</datalist><label class="checkbox-line"><input type="checkbox" name="useAI" ${ai?'checked':''}>保存后让 AI 整理成要点（每条附原文，逐条核对后入库）</label><label class="checkbox-line"><input type="checkbox" name="useInPlanning" checked>作为长期知识，安排训练时可以参考</label><p class="helper left">只保存你摘录和写下的文字，不保存整本书。不勾选 AI 整理时，摘录会原样作为一条知识入库。</p><button class="primary full" type="submit">保存 ${icon('bookmark')}</button></form>`);
}
// AI 联网搜索：来源由程序从搜索接口取回；逐条确认后入库，标「待核对」，默认不参与安排。
function searchDialog(question=''){
  showModal('AI 联网搜索',`<form id="search-form"><label>想了解什么<textarea name="question" required maxlength="300" rows="3" placeholder="例如：力量训练前的动态热身应该怎么做？">${esc(question)}</textarea></label><p class="helper left">问题会发给阿里云百炼联网搜索（只发这个问题，不发你的身体档案和记录）。搜到的多为网页文章，来源质量参差不齐：每条要点都附真实来源链接，逐条确认后才入库，并标为「待核对」。</p><button class="primary full" type="submit">搜索 ${icon('search')}</button></form>`);
}
function searchConfirmDialog(){
  const p=pendingSearch;
  showModal('核对搜索结果',`${p.warnings?.length?`<div class="notice">${p.warnings.map(w=>`<p class="small">${esc(w)}</p>`).join('')}</div>`:''}<p class="muted">问：${esc(p.question)}</p><p class="helper left">这些要点是 AI 根据搜索结果整理的，不能逐字核对原文。请点开来源看一看，只保留你认可的。</p><form id="search-confirm-form"><label>标题<input name="title" required maxlength="120" value="${esc(p.title)}"></label><label>主题（可选）<input name="topics" maxlength="80" value="${esc((p.topics||[]).join('、'))}"></label>${p.points.map((pt,n)=>`<fieldset class="log-item"><label class="checkbox-line"><input type="checkbox" name="keep_${n}" checked> 保留第 ${n+1} 条</label><textarea name="text_${n}" required maxlength="400">${esc(pt.text)}</textarea><p class="small muted">来源：${pt.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}${s.site?` · ${esc(s.site)}`:''}</a>`).join('；')}</p></fieldset>`).join('')}<label class="checkbox-line"><input type="checkbox" name="useInPlanning">安排训练时也参考（默认关闭：搜索内容可信度较低）</label><button class="primary full" type="submit">保存到知识库 ${icon('check')}</button><button class="secondary full" type="button" data-action="knowledge-search" data-question="${esc(p.question)}">换个问法重新搜索</button></form>`);
}
// 简短自评：一项一屏，最后汇总确认再保存。
function selfCheckStep(i){
  pendingSelfCheck.index=i;
  if(i>=SELF_CHECK_TASKS.length){showModal('自评结果',selfCheckSummaryForm(pendingSelfCheck.answers));return;}
  const t=SELF_CHECK_TASKS[i];showModal(t.title,selfCheckTaskForm(t,pendingSelfCheck.answers[t.id],i,SELF_CHECK_TASKS.length));
}
function observationDialog(){showModal('记一下身体状态',`<form id="observation-form"><label>现在的感受<textarea name="text" required maxlength="4000" placeholder="例如：昨天久坐比较多，今天颈部有些僵。写下时间、部位和哪些情况会加重。"></textarea></label><p class="helper left">保留你的原话，作为之后讨论的依据。持续或加重的不适需要专业评估。</p><button class="primary full" type="submit">保存随记 ${icon('check')}</button></form>`);}
function sessionDialog(id){const s=state.sessions.find(x=>x.id===id);if(s)showModal(dateText(s.endedAt)+'的训练',`${sessionReviewHTML(s)}<div class="review-actions">${s.planSnapshot?.topicSnapshot&&s.items.some(i=>i.status==='completed'&&!i.followRecord)?`<button class="primary full" data-topic-performed="${esc(s.id)}">以后也这样排</button>`:''}${s.items.some(i=>i.status==='completed')?`<button class="primary full" data-repeat-session="${esc(s.id)}">${icon('play')} 再练一次（可增减动作）</button>`:''}${s.planSnapshot&&s.items.some(i=>i.status==='completed'&&!i.followRecord)?`<button class="secondary full" data-save-session-template="${esc(s.id)}">${icon('bookmark')} ${s.items.some(i=>i.followRecord)?"收藏动作（不含跟练）":"收藏这次训练，以后直接拿出来练"}</button>`:''}</div>`);}
// 收藏训练：可以从还没开始的安排收藏，也可以从练完的记录收藏；名字可改。
function openIdentityReview(sessionId,itemId){
  const item=state.sessions.find(s=>s.id===sessionId)?.items.find(i=>i.id===itemId);
  if(!item)return toast('记录已变化，请重新打开。');
  const review={sessionId,itemId,name:item.customName,previous:item.activityMatch};
  showModal('核对动作',identityForm(state,review));
  const form=$('#identity-form'),field=name=>form.elements.namedItem(name);
  field('search').addEventListener('input',()=>{
    field('activityId').innerHTML=identityOptionsHTML(state,field('search').value);
  });
  field('kind').addEventListener('change',()=>{
    const kind=field('kind').value;
    form.querySelector('[data-match-search]').hidden=kind==='independent';
    form.querySelector('[data-match-variant]').hidden=kind!=='variant';
    form.querySelector('[data-confirm-match]').textContent=kind==='variant'?'另存变式并关联这条':'确认这条记录';
    fitSheet();
  });
  const submit=decision=>{
    try{
      if(!commit(s=>reviewIdentity(s,review,decision)))return showFormError(form,$('#toast').textContent);
      render();sessionDialog(sessionId);
      toast(decision.kind==='undo'?'已撤销，保留原始记录。':'已核对，只更新这条记录的关联。');
    }catch(error){showFormError(form,error.message);}
  };
  form.querySelector('[data-undo-match]')?.addEventListener('click',()=>submit({kind:'undo'}));
  form.addEventListener('submit',event=>{
    event.preventDefault();event.stopPropagation();
    submit(Object.fromEntries(new FormData(form)));
  });
}
let previewedTemplate=null;
function templateDialog(from,id=''){
  const src=from==='session'?state.sessions.find(x=>x.id===id):state.draft;if(!src)return;
  const preview=templatePreview(src,from),{entries,excluded,request}=preview;
  const manual=entries.filter(e=>!e.item.activityId).length;
  const summary=manual?'含 '+manual+' 个临时动作，载入时以自由训练清单打开。临时动作只记名称。':'载入时会重新检查当天的状态和器械。';
  const missing=excluded.length?'<p class="notice">本次不收录 '+excluded.length+' 项</p><ul>'+excluded.map(x=>'<li>'+esc(x.name)+' · '+esc(x.reason)+'</li>').join('')+'</ul>':'';
  previewedTemplate=JSON.stringify(preview);
  const title=manual?'自由训练 · '+entries.length+' 项':defaultPlanName(request);
  showModal('收藏这套训练',`<form id="template-form" data-from="${from}" data-id="${esc(id)}">
    ${templatePicker(state)}
    <label>名字<input name="name" required maxlength="60" value="${esc(title)}"></label>
    <details><summary>将保存 ${entries.length} 项 · 查看顺序</summary>
      <ol>${entries.map(e=>'<li>'+esc(e.name)+(e.item.activityId?'':' · 仅记名')+'</li>').join('')}</ol>
    </details>
    ${missing}<p class="helper left">${summary} 不带入实际重量和完成记录。</p>
    <button class="primary full" type="submit" ${entries.length?'':'disabled'}>收藏 ${entries.length} 项 ${icon('bookmark')}</button>
    ${from==='session'&&excluded.length?'<button class="secondary full" type="button" data-repeat-session="'+esc(id)+'">改为再练一次，保留全部完成项</button>':''}
  </form>`);
  if(entries.length)configurePicker($('#template-form'),state,from==='session'?templateFromSession(src,title):templateFromPlan(src,title));
}
function loadSavedPlan(id){
  if(state.draft){toast('请先完成或撤下当前安排，再载入收藏的训练。');return;}
  const block=abilityBlock(state.assessments);if(block){showModal('暂时无法安排',`<p>${esc(block)}</p><button class="secondary" data-nav="body">去看这条记录</button>`);return;}
let r;try{r=loadTemplate(state,id,{readiness:request.readiness,userText:aiState.text.trim(),bodyToday:''});}catch(e){toast(e.message);return;}
  if(r.blocked){showModal('今天暂时不能用这套训练',`<p>${esc(r.reason)}</p><button class="secondary" data-action="close">知道了</button>`);return;}
  if(commit(s=>s.draft=r.plan)){
    const recording=isFreeWorkout(r.plan);
    if(!recording)request=structuredClone(r.plan.request);
    render();window.scrollTo({top:0,behavior:'smooth'});
    if(r.skipped.length)showModal('已载入 '+r.plan.items.length+' 项，略去 '+r.skipped.length+' 项','<ul>'+r.skipped.map(x=>'<li>'+esc(x.name)+' · '+esc(x.reason)+'</li>').join('')+'</ul><button class="primary full" data-action="close">查看已载入项目</button>');
    else toast(recording?'已载入自由训练清单，按实际完成记录。':'已载入，可以调整或直接开始。');
  }
}
function setDialog(id){const i=state.draft?.items.find(x=>x.id===id);if(i)showModal(activityName(i)+' · 本次记录',exerciseLogForm(i,state,{formId:'sheet-set-form'}));}
// The active item advances to the next one that hasn't been recorded or skipped; past the end shows the wrap-up card.
function nextCursor(draft,from){for(let k=from+1;k<draft.items.length;k++)if(draft.items[k].status!=='skipped'&&draft.items[k].status!=='completed')return k;return draft.items.length;}
// Rest countdown lives outside #app so it survives full re-renders; it only ever suggests, never blocks.
let rest=null;
const fmtSec=sec=>`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
const restRemain=()=>Math.max(0,Math.ceil((rest.endsAt-Date.now())/1000));
function paintRest(){const box=$('#rest');if(!box)return;if(!rest){box.hidden=true;box.innerHTML='';return;}box.hidden=false;box.innerHTML=`<div class="rest-inner"><div class="rest-copy"><span class="rest-label">休息</span><strong class="rest-time">${fmtSec(restRemain())}</strong>${rest.nextName?`<span class="rest-next">继续：${esc(rest.nextName)}</span>`:''}</div><div class="rest-actions"><button class="secondary" data-rest="add">+30 秒</button><button class="secondary" data-rest="skip">跳过休息</button></div></div>`;}
function startRest(item){if(!item)return;const a=activityById(item.activityId),seconds=item.prescription?.restSeconds??(a?.category==='strength'?restDefault(a):0);rest=seconds>0?{endsAt:Date.now()+seconds*1000,nextName:a?.name}:null;paintRest();}
// 计时/保持型动作:准备倒数 → 计时 → 到点提示。和休息层同样活在 #app 外,存活于整屏重绘。
let timer=state.draft?.activeTimer?{...state.draft.activeTimer,phase:'paused',elapsedSec:state.draft.activeTimer.elapsedSec||0}:null;
const TIMER_READY=3;
function persistTimer(){return commit(s=>{if(s.draft)s.draft.activeTimer=timer?structuredClone(timer):null;});}
function pauseTimer(){
  if(accountLocked)return;
  if(!timer||timer.phase==='paused')return;
  timer=pauseActiveTimer(timer);persistTimer();paintTimer();
}
function buzz(pattern,muted=timer?.muted){if(muted)return;try{navigator.vibrate?.(pattern);}catch{}}
function paintTimer(){
  if(accountLocked)return;
  const box=$('#timer');if(!box)return;
  if(!timer){box.hidden=true;box.innerHTML='';return;}
  box.hidden=false;
  const mute=`<button class="icon-button timer-mute" data-timer-ctrl="mute" aria-label="${timer.muted?'取消静音':'静音到点提示'}">${icon(timer.muted?'bellOff':'bell')}</button>`;
  const cancel=`<button class="secondary" data-timer-ctrl="cancel">取消</button>`;
  if(timer.phase==='paused'){
    box.innerHTML=`<div class="timer-inner"><span class="timer-label">计时已暂停</span><strong class="timer-big work">${fmtSec(timer.elapsedSec||0)}</strong><span class="timer-next">${esc(timer.name)} · 离开页面的时间没有计入</span><div class="timer-actions">${mute}<button class="primary" data-timer-ctrl="resume">继续计时</button>${timer.elapsedSec>0?'<button class="secondary" data-timer-ctrl="stop">按当前时长记录</button>':''}${cancel}</div></div>`;
  }else if(timer.phase==='ready'){
    const n=Math.max(0,Math.ceil((timer.readyEndsAt-Date.now())/1000));
    box.innerHTML=`<div class="timer-inner"><span class="timer-label">准备</span><strong class="timer-big ready">${n||'开始'}</strong><span class="timer-next">${esc(timer.name)}</span><div class="timer-actions">${mute}${cancel}</div></div>`;
  }else{
    const shown=timer.workEndsAt&&timer.target?.countdown?Math.max(0,Math.ceil((timer.workEndsAt-Date.now())/1000)):Math.floor((Date.now()-timer.workStart)/1000);
    const goal=timer.target?(timer.target.countdown?`目标 ${timer.target.min} 秒`:`达标 ${timer.target.min} 秒 · 目标 ${timer.target.max} 秒`):'停止时记录用时';
    box.innerHTML=`<div class="timer-inner"><span class="timer-label">${esc(timer.name)}</span><strong class="timer-big work">${fmtSec(shown)}</strong><span class="timer-next">${esc(goal)}</span><div class="timer-actions">${mute}<button class="primary" data-timer-ctrl="stop">停止并记录</button>${cancel}</div></div>`;
  }
}
function startTimer(item){
  if(!item||state.draft?.pausedForDiscomfort)return;
  if(isFreeWorkout(state.draft)){const block=freeRecordingBlock(state.draft,state.profile,state.assessments);if(block)return toast(block);}
  if(timer){toast('请先处理当前的计时，再切换动作。');return;}
  const a=activityById(item.activityId);
  rest=null;paintRest(); // 起计时前清掉休息倒计时,避免两个计时叠加
  timer={itemId:item.id,name:a?.name||'',phase:'ready',target:timeTarget(item),readyEndsAt:Date.now()+TIMER_READY*1000,muted:false,elapsedSec:0};
  if(!persistTimer()){timer=null;return;}
  paintTimer();
}
function timerToWork(){
  timer.phase='work';timer.workStart=Date.now();
  if(timer.target)timer.workEndsAt=timer.workStart+(timer.target.countdown?timer.target.min:timer.target.max)*1000;
  persistTimer();
  buzz(60);paintTimer();
}
function resumeTimer(){
  if(!timer||timer.phase!=='paused')return;
  timer=resumeActiveTimer(timer,Date.now(),TIMER_READY);
  persistTimer();paintTimer();
}
function stopTimer(record){
  const id=timer.itemId,phase=timer.phase,target=timer.target,workStart=timer.workStart,muted=timer.muted,elapsed=timer.elapsedSec||0;
  timer=null;persistTimer();paintTimer();
  if(!record||!['work','paused'].includes(phase)||phase==='paused'&&!elapsed)return;
  buzz([180,80,180],muted);
  const activeSec=phase==='paused'?elapsed:Math.ceil((Date.now()-workStart)/1000);
  const seconds=target?.countdown?Math.max(1,Math.min(target.min,activeSec)):Math.max(1,activeSec);
  recordSet(id,{reps:null,seconds:Math.round(seconds),loadKg:null,feeling:''});
}
function readRecordedSet(form){
  const number=name=>{const value=form.get(name);return value==null||value===''?null:Number(value);};
  const unit=form.get('doseUnit'),value=number('quantity');
  return {reps:form.has('legacyReps')?number('legacyReps'):unit==='reps'?value:null,
    seconds:form.has('legacySeconds')?number('legacySeconds'):unit==='seconds'?value:null,
    phase:form.get('phase')||undefined,loadKg:number('loadKg'),loadBasis:form.get('loadBasis')||undefined,side:form.get('side')||undefined,feeling:form.get('feeling')};
}
function readSeriesInput(form){
  return {rows:[...form.querySelectorAll('[data-series-row]')].map(row=>{
    const fields=row.querySelectorAll('input,select');
    return {loadKg:fields[0].value,quantity:fields[1].value,unit:fields[2].value};
  }),phase:form.elements.namedItem('phase')?.value||'',
    needsBasis:!form.elements.namedItem('loadBasis').value,loadBasis:form.elements.namedItem('loadBasis').value||'unknown',side:form.elements.namedItem('side').value,feeling:form.elements.namedItem('feeling')?.value||''};
}
function seriesHasValues(input){return input.rows.some(row=>row.loadKg!==''||row.quantity!=='')||Boolean(input.feeling);}
function persistSeriesInput(form){
  const input=readSeriesInput(form);
  return commit(s=>{
    const item=s.draft?.items.find(item=>item.id===form.dataset.item);
    if(!item?.studioSeries)throw Error('当前动作组型已变化，请刷新核对。');
    item.studioSeriesInput=input;
  });
}
function changeSeriesRows(form,removeIndex=null){
  const input=readSeriesInput(form);
  if(removeIndex==null){
    if(input.rows.length>=30)throw Error('每组最多记录 30 段。');
    input.rows.push({loadKg:'',quantity:'',unit:input.rows.at(-1).unit});
  }else{
    if(input.rows.length<=2)return;
    if(!Number.isInteger(removeIndex)||!input.rows[removeIndex])throw Error('找不到这一段。');
    input.rows.splice(removeIndex,1);
  }
  if(form.hasAttribute('data-series-edit')){
    form.querySelector('.series-fields').innerHTML=seriesFieldsHTML(input);
  }else if(commit(s=>s.draft.items.find(item=>item.id===form.dataset.item).studioSeriesInput=input)){
    const scroll=window.scrollY;render();window.scrollTo(0,scroll);
  }
}
function saveSeries(form){
  const item=state.draft?.items.find(item=>item.id===form.dataset.item);
  if(!item)return;
  const block=studioRecordBlock(state.draft,item,state.profile,state.assessments);
  if(block)throw Error(block);
  const input=readSeriesInput(form);
  if(commit(s=>{
    recordStudioSeries(s.draft,item.id,input);
    if(input.feeling==='discomfort')noteDiscomfort(s,s.draft.items.find(row=>row.id===item.id));
  })){
    if(input.feeling==='discomfort'){rest=null;paintRest();}else startRest(item);
    if($('#sheet').open)$('#sheet').close();render();announceSetChange('整组已保存');
  }
}
let pendingRecordedBatch=null;
function updateRecordedBatch(input){
  const target=pendingRecordedBatch;
  if(!target)throw Error('请重新打开这一组。');
  if(commit(s=>{
    const item=s.draft?.items.find(item=>item.id===target.itemId);
    const previous=item?.actualSetDetails?.filter(set=>set.studioBatchId===target.batchId);
    if(s.draft?.id!==target.planId||JSON.stringify(previous)!==target.original)throw Error('这组已变化，请重新打开核对。');
    replaceRecordedBatch(item,target.batchId,input);
    if(input?.feeling==='discomfort'&&previous[0].feeling!=='discomfort')noteDiscomfort(s,item);
  })){
    pendingRecordedBatch=null;rest=null;paintRest();$('#sheet').close();render();announceSetChange(input?'整组已更新':'整组已删除');
  }
}
function noteDiscomfort(state,item){
  state.draft.pausedForDiscomfort=true;
  state.observations.push({id:uid(),text:activityName(item)+'：本组出现不舒服',source:'self_report',createdAt:new Date().toISOString()});
}
function announceSetChange(message){
  const status=$('#set-update');
  status.textContent='';
  requestAnimationFrame(()=>{status.textContent=message;});
}
function recordSet(id,set,{inSheet=false}={}){
  const plan=state.draft,item=plan?.items.find(item=>item.id===id);
  if(!item)return false;
  if(plan.pausedForDiscomfort){toast('本次训练已暂停，请先保存记录。');return false;}
  if(isFreeWorkout(plan)){
    const block=plan.studioVersion===1?studioRecordBlock(plan,item,state.profile,state.assessments):freeRecordingBlock(plan,state.profile,state.assessments);
    if(block){toast(block);return false;}
  }
  validateSets([set]);
  const group=plan.studioVersion===1?studioGroupFor(plan,item):null;
  const before=group?studioGroupRounds(plan,group).complete:0;
  const ok=commit(s=>{
    const draft=s.draft,current=draft.items.find(item=>item.id===id);
    const metadata=draft.studioVersion===1?studioSetMetadata(draft,current):isFreeWorkout(draft)?{phase:current.role}:{};
    Object.assign(current,setSummary([...(current.actualSetDetails||[]),{...set,...metadata}]));
    current.status='completed';
    delete current.studioDoneAt;
    delete current.studioSetInput;delete current.studioDraftPhase;
    if(set.feeling==='discomfort')noteDiscomfort(s,current);
  });
  if(!ok)return false;
  const completedRound=!group||studioGroupRounds(state.draft,group).complete>before;
  if(set.feeling==='discomfort'||item.studioSeries||!completedRound){rest=null;paintRest();}
  else startRest(item);
  if(inSheet)setDialog(id);
  render();
  announceSetChange('本组已保存');
  return true;
}
let pendingRecordedSet=null;
function openRecordedSet(itemId,index){
  if(!canLeaveAction())return;
  const plan=state.draft,item=plan?.items.find(item=>item.id===itemId),set=item?.actualSetDetails?.[index];
  if(!set){toast('找不到这一组。');return;}
  if(set.studioBatchId&&item.actualSetDetails.filter(row=>row.studioBatchId===set.studioBatchId).length>1){
    const group=item.actualSetDetails.filter(row=>row.studioBatchId===set.studioBatchId);
    pendingRecordedBatch={planId:plan.id,itemId,batchId:set.studioBatchId,original:JSON.stringify(group)};
    showModal('编辑整组',editRecordedBatchHTML(item,index));return;
  }
  pendingRecordedSet={planId:plan.id,itemId,index,original:JSON.stringify(set)};
  showModal('编辑组次',editRecordedSetHTML(item,index));
}
function updateRecordedSet(updates){
  const target=pendingRecordedSet;
  if(!target)throw Error('请重新选择组次。');
  if(commit(s=>{
    const item=s.draft?.items.find(item=>item.id===target.itemId);
    const previous=item?.actualSetDetails?.[target.index];
    if(s.draft?.id!==target.planId||!previous||JSON.stringify(previous)!==target.original)throw Error('这组已变化，请重新打开核对。');
    changeRecordedSet(item,target.index,updates);
    if(updates?.feeling==='discomfort'&&previous.feeling!=='discomfort')noteDiscomfort(s,item);
  })){
    pendingRecordedSet=null;
    rest=null;paintRest();
    $('#sheet').close();render();
    announceSetChange(updates?'组次已更新':'组次已删除');
  }
}
function ensureAI(){if(!aiState.ready||!aiState.paired||state.settings?.aiConsent?.providerId!==aiState.consentId){aiSettings();return false;}return true;}
function directSection(){
  const cfg=directConfig(state);
  return `<details class="ai-direct"${cfg?'':' open'}><summary>本机直连（出门也能用，key 存在这台设备）</summary>`
    +`<p class="small muted">把接口地址、API key、模型名存在<strong>本机浏览器</strong>，主动使用 AI 时由本机直接连服务方、不经过 Mac。部署到 HTTPS 后可随时随地使用。</p>`
    +`<p class="small muted">⚠️ key 明文存在本设备：请只在自己的私人设备上开启；能打开这台设备的人就能拿到它。导出的备份不会包含 key。</p>`
    +`<form id="ai-direct-form">`
    +`<label>接口地址（目前只支持阿里云百炼）<input name="base" type="url" inputmode="url" value="${esc(cfg?.base||'https://dashscope.aliyuncs.com/compatible-mode/v1')}" required></label>`
    +`<label>API key<input name="key" type="password" autocomplete="off" placeholder="${cfg?'已保存，留空表示不修改':'sk-...'}"${cfg?'':' required'}></label>`
    +`<label>模型名<input name="model" placeholder="qwen3.8-flash" value="${esc(cfg?.model||'')}" required></label>`
    +`<label class="checkbox-line"><input name="consent" type="checkbox" required>我明白 key 会存在本设备，并同意使用 AI 时向该服务发送数据</label>`
    +`<button type="submit" class="primary">${cfg?'更新本机直连':'启用本机直连'}</button>`
    +`${cfg?'<button type="button" class="secondary" data-action="clear-ai-direct">清除本机 key</button>':''}</form></details>`;
}
// 整理类任务（知识卡、方法卡、能力整理、训练记录）可换用更强的模型；「给我安排」不受影响。
function organizeModelSection(){
  const m=state.settings?.aiOrganizeModel||'';
  const label={'qwen3.8-flash':'快速','qwen3.8-max':'深度 · 更细致，较慢、费用更高'};
  return `<label>整理用模型<select data-ai-organize-model><option value="" ${m?'':'selected'}>和安排用同一个${aiState.model?`（${esc(aiState.model)}）`:''}</option>${ORGANIZE_MODELS.map(x=>`<option value="${x}" ${m===x?'selected':''}>${x} · ${label[x]}</option>`).join('')}</select></label><p class="small muted">用于知识卡、创作者方法卡、整理知识库、问我的知识库、能力整理和粘贴训练记录；「给我安排」始终用上面的模型。同为阿里云百炼，切换不需要重新授权。</p>`;
}
function aiSettings(){
  const sent='主动请求时才发送本次原话、必要的身体档案、近28天训练、能力观察、动作心得及允许参考的知识收藏；照片没有接入，也不会发送。';
  if(aiState.mode==='direct'){showModal('AI 数据发送设置',`<p>正在用<strong>本机直连</strong>：${esc(aiState.provider)} · ${esc(aiState.model)}</p><p>${sent}</p>${organizeModelSection()}${directSection()}`);return;}
  const proxy=aiState.ready?`<p>服务：<strong>${esc(aiState.provider)}</strong> · ${esc(aiState.model)}（经 Mac 代理）</p><p>${sent}</p>${/dashscope/.test(aiState.provider)?organizeModelSection():''}<p class="small muted">授权只对应当前服务。关闭后继续使用本地安排；服务方的数据处理方式以其政策为准。</p><form id="ai-consent-form">${aiState.pairingRequired&&!aiState.paired?'<label>Mac 启动终端显示的配对码<input name="code" inputmode="numeric" pattern="[0-9]{6}" required autocomplete="off"></label>':''}<label class="checkbox-line"><input name="consent" type="checkbox" required>我同意主动使用 AI 时发送上述信息</label><button type="submit" class="primary">启用此服务</button><button type="button" class="secondary" data-action="disable-ai">关闭 AI 数据发送</button></form>`:'<p>当前没有可连接的 Mac 代理。可用下面的「本机直连」把 key 存在本设备随时随地用；也可以继续用本地安排、记录和备份。</p>';
  showModal('AI 数据发送设置',proxy+directSection());
}
// 本机存了 key 就优先直连（出门也能用）；否则探测 Mac 代理。
function applyDirect(){const cfg=directConfig(state);if(!cfg)return false;Object.assign(aiState,{ready:true,mode:'direct',model:cfg.model,provider:providerHost(cfg.base),consentId:cfg.consentId,paired:true,pairingRequired:false});return true;}
function probeAI(){
  if(applyDirect()){render();return;}
  if(!proxyPossible(location.hostname))return;
  return fetch('/api/ai/status').then(r=>r.ok?r.json():null).then(x=>{if(x?.configured){Object.assign(aiState,{ready:true,mode:'proxy',model:x.model,provider:x.provider,consentId:x.consentId,paired:x.paired,pairingRequired:x.pairingRequired});if(state.settings.aiConsent?.providerId!==x.consentId)state.settings.aiConsent=null;render();}}).catch(()=>{});
}
function returnToPlanner(){
  $('#sheet').close();render();
  const button=$('[data-action=today-equipment]');
  button?.focus({preventScroll:true});
  button?.scrollIntoView({block:'center'});
}
function generateLocal(){
  const block=abilityBlock(state.assessments);if(block){showModal('暂时无法安排',`<p>${esc(block)}</p><button class="secondary" data-nav="body">去看这条记录</button>`);return;}
try{const p=createPlan({...request,userText:aiState.text.trim()||request.userText||''},state.profile,state.sessions,new Date(),state.assessments,{activityUses:planUses()});if(!p.blocked){p.usedCorpus=corpusOn();const m=activeMethodPreference(state);if(m)p.methodHint={title:m.card.title,modeLabel:METHOD_MODES[m.mode].label};}if(p.blocked){showModal('暂时无法安排',`<p>${esc(p.reason)}</p><button class="secondary" data-action="close">调整选择</button>`);return;}if(commit(s=>s.draft=p))renderTrainingStep();}catch(e){toast(e.message);}
}
function importDialog(){
  importDraft=null;
  showModal('恢复 JSON 备份','<p>合并训练、心得、收藏和能力观察；已有同 ID 记录保留本机版本。不会恢复 AI 授权或覆盖当前训练草稿。</p><input id="backup-file" type="file" accept=".json,application/json" aria-label="选择备份文件"><div id="import-preview"></div>');
}
// A return hint is local to this account and device. It never becomes a session on its own.
const videoHintKey=activeStoreKey+'.video-return';
function videoHint(){
  try{
    const hint=JSON.parse(localStorage.getItem(videoHintKey));
    if(!hint||Date.now()-hint.opened>86400000)return null;
    const source=savedVideos(state).find(r=>r.knowledgeId===hint.id&&r.url===hint.url);
    return source?{...source,opened:hint.opened}:null;
  }catch{return null;}
}
function clearVideoHint(){
  try{localStorage.removeItem(videoHintKey);}catch{}
  $('#video-return')?.remove();
}
function paintVideoHint(){
  $('#video-return')?.remove();
  if(accountLocked||!['today','knowledge','records'].includes(page)||state.draft?.pausedForDiscomfort)return;
  // Never push the live exercise down with an unrelated reminder.
  if(page==='today'&&state.draft?.startedAt&&state.draft.source!=='free')return;
  const v=videoHint();
  if(!v)return;
  $('.content')?.insertAdjacentHTML('afterbegin',`<section class="video-log-card" id="video-return">
    <strong>刚才的「${esc(v.title)}」练了吗？</strong>
    <div class="video-log-actions"><button class="secondary" data-record-video="${esc(v.knowledgeId)}">记实际跟练</button><button class="text-button" data-action="video-dismiss">只看了，不记录</button></div></section>`);
}
function rememberVideo(id,href){
  const v=savedVideos(state).find(r=>r.knowledgeId===id);
  if(!v||new URL(v.url).href!==href)return;
  try{
    localStorage.setItem(videoHintKey,JSON.stringify({id,url:v.url,opened:Date.now()}));
    paintVideoHint();
    const reminder=$('#video-return');
    if(reminder)reminder.scrollIntoView({block:'nearest',behavior:'instant'});
  }catch{toast('无法保留返回提示，练完可从记录页补记。');}
}
function turnSlotPage(n,fromSelect=false){
  const view=$('.topic-run'),p=state.draft,step=Number(view?.dataset.step);
  if(!view||!p?.topicSnapshot||!Number.isInteger(n)||n<0||n*step>=p.items.filter(x=>x.topicSlot).length||!canLeaveAction()){
    if(fromSelect&&view)view.querySelector('[data-slot-jump]').value=view.dataset.active;
    return;
  }
  if(commit(s=>{s.draft.studioOpenId=null;rememberSlot(s.draft,n*step);})){
    render();$('.topic-run')?.scrollIntoView({block:'nearest',behavior:'instant'});
    ($('[data-slot-jump]')||$('[data-slot-page="'+n+'"]'))?.focus({preventScroll:true});
  }
}
document.addEventListener('change',e=>{
  if(e.target.matches('[data-slot-jump]'))turnSlotPage(Number(e.target.value),true);
});
window.addEventListener('resize',()=>{
  const list=$('.topic-run');
  if(!list||Number(list.dataset.step)===checklistRows()||state.draft?.studioOpenId||$('#sheet').open||
     $('.topic-add[open]')||$('#app [data-set-form]')||document.activeElement?.matches('input,textarea,select'))return;
  const here=document.activeElement?.dataset.checkSlot;
  render();
  if(here)for(const b of document.querySelectorAll('[data-check-slot]'))if(b.dataset.checkSlot===here)b.focus({preventScroll:true});
});
function studioInputs(){
  return [...document.querySelectorAll('#app [data-set-form]')].map(form=>{
    const fields=[...new FormData(form)];
    return {itemId:form.dataset.item,fields:Object.fromEntries(fields),dirty:form.dataset.initial!==JSON.stringify(fields)};
  });
}
function keepStudioInputs(plan,inputs){
  for(const input of inputs){
    const item=plan.items.find(i=>i.id===input.itemId);
    if(!item)continue;
    if(input.dirty){
      const {phase,...fields}=input.fields;
      item.studioSetInput=fields;item.studioDraftPhase=phase||'';
    }
    else {delete item.studioSetInput;delete item.studioDraftPhase;}
  }
}
let videoEditor=null;
function openVideoLog({sourceId='',editId='',fromStudio=false,once=false}={}){
  const item=editId&&state.draft?.items.find(i=>i.id===editId&&i.followRecord);
  const source=sourceId?(once?onceSource(state,sourceId):savedVideos(state).find(v=>v.knowledgeId===sourceId)):item?.followRecord;
  if((sourceId&&!source)||(editId&&!item))return toast('跟练资料已变化，请重新选择。');
  if(timer)return toast('请先结束或取消当前计时。');
  const canJoin=state.draft?.studioVersion===1&&!state.draft.pausedForDiscomfort;
  if((editId||fromStudio)&&!canJoin)return toast('本次训练已暂停，请先结束并保留记录。');
  const day=new Date().toLocaleDateString('en-CA');
  videoEditor={id:editId||uid(),edit:Boolean(editId),canJoin,source,planId:state.draft?.id};
  showModal(item?.status==='completed'?'修改跟练':'记录视频跟练',videoDialogHTML({state,item,source,canJoin,day,fromStudio}));
  syncVideoForm();
}
function syncVideoForm(){
  const form=$('#video-log');
  if(!form||!videoEditor)return;
  const join=videoEditor.canJoin&&form.elements.destination?.value!=='separate';
  if($('#video-day'))$('#video-day').hidden=join;
  $('#video-help').textContent=join?'加入当前草稿，结束时与其他项目一起保存。':'将单独保存为一次训练。没有链接也能记。';
  form.querySelector('[type=submit]').textContent=videoEditor.edit?'确认这段跟练':join?'加入本次训练':'确认已练，保存一次';
}
document.addEventListener('change',event=>{
  if(event.target.matches('#follow-along-form [name=pace]')){
    const r=event.target.form.elements.recommend;
    if(event.target.value!=='continuous')r.checked=false;
    r.disabled=event.target.value!=='continuous';
  }
  if(!event.target.closest('#video-log'))return;
  if(event.target.id==='video-source'){
    const source=savedVideos(state).find(v=>v.knowledgeId===event.target.value);
    videoEditor.source=source;
    const form=event.target.form;
    form.elements.title.value=source?.title||'';
    form.elements.share.value=source?.url||'';
    form.querySelector('[data-video-runtime]').textContent=source?.videoDurationMs?
      '原片约 '+Math.ceil(source.videoDurationMs/60000)+' 分钟，请按实际练习时间填写。':'';
  }
  syncVideoForm();
});
function saveVideoLog(form,f){
  const editor=videoEditor;
  if(!editor||form!==$('#video-log'))return;
  try{
    const item=readFollowFields(f,editor.id,editor.source);
    const join=editor.canJoin&&f.get('destination')!=='separate';
    const inputs=studioInputs();
    const ok=commit(s=>{
      if(join){
        if(!s.draft||s.draft.id!==editor.planId)throw Error('训练草稿已变化，请重新选择。');
        keepStudioInputs(s.draft,inputs);
        putFollowItem(s.draft,item,{edit:editor.edit});
      }else{
        if(s.sessions.some(t=>t.id===editor.id))throw Error('这条记录已保存。');
        const {sessions:[record]}=logToRecords([{date:f.get('day'),durationMinutes:item.actualMinutes,
          items:[{name:item.customName,sets:[],note:item.feedback,confirmed:true}]}],'');
        record.id=editor.id;
        record.items=[item];
        s.sessions.push(record);
        s.sessions.sort((a,b)=>new Date(a.endedAt)-new Date(b.endedAt));
      }
    });
    if(!ok)throw Error($('#toast').textContent);
    videoEditor=null;
    if(editor.source?.knowledgeId&&editor.source.knowledgeId===videoHint()?.knowledgeId)clearVideoHint();
    $('#sheet').close();
    if(join){
      if(page!=='today')navigate('today');else render();
      const card=[...document.querySelectorAll('[data-edit-video]')].find(b=>b.dataset.editVideo===item.id);
      card?.closest('.video-log-card')?.scrollIntoView({block:'center'});
      toast('跟练已加入草稿，结束后一起入账。');
    }else{navigate('records');toast('已保存一次视频跟练。');}
  }catch(error){
    const message=form.querySelector('[role=alert]');
    message.hidden=false;message.textContent=error.message;message.scrollIntoView({block:'nearest'});
  }
}
function manualLogDialog(){showModal('补记一次训练',`<button class="secondary full video-shortcut" data-action="video-log">${icon("play")} 视频跟练</button><form id="manual-log-form"><div class="field-row manual-meta"><label>日期<input name="date" type="date" required value="${new Date().toLocaleDateString('en-CA')}"></label><label>实际分钟<input name="minutes" type="number" min="1" max="1440" placeholder="选填" inputmode="numeric"></label></div><label>活动名称<input name="name" required maxlength="80" placeholder="例如，羽毛球"></label><label>感受（选填）<textarea name="note" rows="2" maxlength="2000"></textarea></label><button class="primary" type="submit">保存记录</button></form>`);}
// Resolve from current local resources, even when the conversation was persisted.
function assistantVideos(){
  const message=assistantState.thread?.messages.at(-1);
  if(!message?.videoRequest||message.planUsed||message.planReplacedBy||message.role!=='assistant')return null;
  const req={...message.videoRequest};
  if(request.readiness!=='normal')req.readiness=request.readiness;
  if(request.place===req.place&&Array.isArray(request.equipment)){
    req.equipment=request.equipment.filter(x=>!req.equipment||req.equipment.includes(x));
  }
  req.painContextText=[req.painContextText,request.userText,request.bodyToday].filter(Boolean).join(' ');
  const rows=rankedVideos(state,req,message.planPreview?.videoPicks||message.videoPicks)
    .filter(r=>message.videoIds.includes(r.id));
  return {message,req,rows};
}
function assistantVideoPanel(){
  const result=assistantVideos();
  if(!result)return '';
  if(!result.rows.length)return '';
  const scope=[places[result.req.place],result.req.minutes+' 分钟内'].join(' · ');
  return `<section class="assistant-video-options"><p>整套跟练 · ${esc(scope)}</p>${videoOptionsHTML(result.rows,{messageId:result.message.id,busy:assistantState.busy})}</section>`;
}

let videoChoice=null;
function resolveVideo(id,messageId){
  const chat=messageId?assistantVideos():null;
  if(messageId&&(!chat||chat.message.id!==messageId))return null;
  const req=chat?.req||currentFollowRequest();
  const rows=chat?.rows||rankedVideos(state,req,state.draft?.videoPicks);
  const video=rows.find(row=>row.id===id);
  return video?{req,video}:null;
}
function previewVideo(id,messageId){
  if(!canLeaveAction())return;
  const p=state.draft;
  if(p&&(p.startedAt||p.sceneId||p.source==='free'))return toast('已有训练草稿，请先结束或撤下后再选跟练。');
  const match=resolveVideo(id,messageId);
  if(!match)return toast('条件已变化，请重新选择跟练。');
  const {video,req}=match;
  videoChoice={id,messageId,url:video.url,confirmedAt:video.confirmedAt,ms:video.duration.ms,planId:p?.id};
  showModal('选择整套跟练',`<div class="pack-menu">
    <h3>${esc(video.title)}</h3><p>原片 ${durationLabel(video.duration.ms)}${video.practiceMinutes?' · 预计实练 '+video.practiceMinutes+' 分钟':''} · ${places[req.place]} · ${esc(video.equipment.map(x=>equipmentLabels[x]).join('、')||'无需器械')}</p>
    ${video.how?`<p>${esc(video.how)}</p>`:''}
    <p>${p?'会替换尚未开始的安排，不会叠加。':''}打开原片后，按实际练习情况确认，未练不计入记录。</p>
    <button class="primary full" data-confirm-video>${p?'替换原安排，用这套跟练':'用这套跟练'}</button>
    <button class="secondary full" data-action="close">返回</button></div>`);
}
function chooseVideo(){
  const choice=videoChoice;
  if(!choice||!canLeaveAction())return;
  const match=resolveVideo(choice.id,choice.messageId),v=match?.video;
  if(!v||state.draft?.id!==choice.planId||state.draft?.startedAt||v.url!==choice.url||
     v.confirmedAt!==choice.confirmedAt||v.duration.ms!==choice.ms){
    $('#sheet').close();toast('视频或当天条件已变化，请重新核对。');return;
  }
  try{
    const item=repeatFollowItem({customName:v.title.slice(0,120),followRecord:{
      url:v.url,knowledgeId:v.id,videoDurationMs:v.duration.ms}},uid());
    const plan=createStudio(match.req,state.profile,state.assessments);
    plan.request={...plan.request,minutes:match.req.minutes||30,equipment:match.req.equipment};
    plan.actualPlace=match.req.place;
    plan.items=[item];plan.plannedMinutes=Math.ceil(v.budgetMs/60000);
    if(commit(s=>{s.draft=plan;})){
      videoChoice=null;request=structuredClone(match.req);
      navigate('today');
    }
  }catch(error){showFormError($('#sheet .pack-menu'),error.message);}
}
function currentFollowRequest(){
  const p=state.draft;
  if(p?.source==='free')return {...p.request,minutes:null,targetRegions:p.freeConfig.region==='all'?[]:[p.freeConfig.region]};
  return p?.request||{...request,userText:aiState.text||request.userText||''};
}
function refreshFollowAlong(){
  const trial=$('#trial-slot');if(trial)trial.innerHTML=trialHTML(state,currentFollowRequest());
  const daily=$('#daily-slot');if(daily)daily.innerHTML=dailyHTML(state,currentFollowRequest());
  const slot=$('#follow-along-slot');
  if(slot)slot.innerHTML=state.draft?.startedAt?'':followAlongRecommendationsHTML(state,currentFollowRequest());
  const jump=$('[data-action=video-options]');
  if(jump)jump.hidden=!slot?.querySelector('[data-choose-video]');
}
document.addEventListener('input',event=>{
 if(event.target.id==='scene-activity-search'){const q=event.target.value.trim().toLowerCase();for(const row of document.querySelectorAll('[data-scene-search]'))row.hidden=!row.dataset.sceneSearch.includes(q);}
});
document.addEventListener('change',event=>{
 if(event.target.name==='activityIds'&&event.target.closest('#scene-form')){const form=event.target.form,value=readSceneForm(new FormData(form));$('#scene-selected').innerHTML=sceneSelectedHTML(value);$('#scene-selected-count').textContent=`${value.activityIds.length} 项`;}
});
document.addEventListener('click',event=>{
  const origin=event.target.closest('a[data-video-origin]');
  if(origin&&!accountLocked)rememberVideo(origin.dataset.videoOrigin,origin.href);
  const link=event.target.closest('a[data-follow-open]');if(!link)return;
  const resource=followAlongRecommendations(state,currentFollowRequest()).rows.find(r=>r.id===link.dataset.followOpen);
  if(!resource||new URL(link.href).href!==new URL(resource.url).href){event.preventDefault();refreshFollowAlong();toast('当前状态或训练条件已变化，暂不打开这条跟练推荐；可在知识库查看原收藏。');return;}
  if(!accountLocked)rememberVideo(resource.id,link.href);
},true);
document.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el||accountLocked)return;
  if(el.dataset.focusVideo){
    focusReview(el.dataset.focusVideo,{getState:()=>state,showModal,commit,render,toast,ensureAI,askAI,
      active:()=>!accountLocked&&currentAccountMatches(),
      previewURL:blob=>{clearClipPreview();clipPreviewURL=URL.createObjectURL(blob);return clipPreviewURL;}});
    return;
  }
  if(el.dataset.focusRemove){
    showModal('移除选段？','<p>只移除本次保存的画面观察。原链接和其他片段保留。</p><button class="primary" data-focus-confirm="'+esc(el.dataset.focusRemove)+'" data-parent="'+esc(el.dataset.parent)+'">确认移除这段</button>');
    return;
  }
  if(el.dataset.focusConfirm){
    try{if(commit(s=>removeFocusSegment(s,el.dataset.parent,el.dataset.focusConfirm))){$('#sheet').close();render();toast('已移除选段。');}}
    catch(e){toast(e.message);}
    return;
  }
  if(el.dataset.sourceOutline){
    const capture=state.captures.find(c=>c.id===el.dataset.sourceOutline);
    const k=state.knowledge.find(k=>k.id===capture?.knowledgeId);
    if(k)showModal('回看目录',outlineHTML(capture,k));
    return;
  }
  if(el.hasAttribute('data-outline-ask')){analyzeOutlinePart(el).catch(e=>toast(e.message));return;}
  if(el.hasAttribute('data-media-zoom')){const image=el.querySelector('img');if(!image?.src?.startsWith('blob:')||!image.naturalWidth){toast('图片尚未加载或已过期，请打开来源核对。');return;}let viewer=$('#image-viewer');if(!viewer){viewer=document.createElement('dialog');viewer.id='image-viewer';viewer.className='image-viewer';viewer.innerHTML='<button type="button" class="secondary" data-close-image-viewer>关闭大图</button><img alt="来源配图放大查看">';document.body.append(viewer);}viewer.querySelector('img').src=image.src;viewer.querySelector('img').alt=image.alt;viewer.showModal();return;}
  if(el.hasAttribute('data-close-image-viewer')){$('#image-viewer')?.close();return;}
  if(el.dataset.editActionGoals){
    const k=state.knowledge.find(k=>k.id===el.dataset.knowledge),id=el.dataset.editActionGoals,a=activityById(id);
    if(!k?.activityIds?.includes(id)||!a)return;
    showModal('编辑动作训练标签',`<form id="action-goals-form" data-knowledge="${esc(k.id)}" data-activity="${esc(id)}"><p>${esc(a.name)}</p>${featureFieldsHTML(k.activityTrainingFeatures?.[id]||{},'',true)}<button type="submit" class="primary full">保存标签</button></form>`);
    return;
  }
  if(el.dataset.sourceEdit){const c=state.captures.find(x=>x.id===el.dataset.sourceEdit),type=el.dataset.sourceType,d=type==='image'?{kind:'image_post',imageIndex:Number(el.dataset.imageIndex)}:{id:el.dataset.sourceId,omni:type==='omni'},saved=sourceExtractionState(state,c,d);if(!saved.complete){toast('来源已变化，请重新核对。');return;}showModal('已保存的动作',`<p class="helper left">个人动作可以编辑；公共动作只修改你的个人心得、用途和配图，不改公共动作库。</p>${saved.activities.map(a=>`<div class="saved-source-action"><strong>${esc(a.name)}</strong><button class="secondary" data-detail="${esc(a.id)}">查看动作</button><button class="secondary" data-edit-action-goals="${esc(a.id)}" data-knowledge="${esc(c.knowledgeId)}">编辑训练标签</button>${a.id.startsWith('my-')?`<button class="secondary" data-edit-activity="${esc(a.id)}">编辑我的动作</button>`:''}</div>`).join('')}`);return;}
  if(el.dataset.suggestRegions){const form=el.closest('form'),p=el.dataset.suggestRegions,text=[form.elements.namedItem(p+'name')?.value,form.elements.namedItem(p+'description')?.value].filter(Boolean).join(' '),suggestion=suggestActivityRegions(text);for(const key of ['primaryRegions','extraRegions'])for(const input of form.querySelectorAll(`input[name="${p+key}"]`))if(suggestion[key].includes(input.value))input.checked=true;toast(suggestion.primaryRegions.length||suggestion.extraRegions.length?'已勾选建议部位，请核对；不会自动保存。':'未找到明确部位，请自己选择或填写自定义标记。');return;}
  if(el.dataset.plannerMove){if(commit(s=>s.settings.plannerSectionOrder=movePlannerSection(s.settings.plannerSectionOrder,el.dataset.plannerMove,Number(el.dataset.direction)))){render();$(`[data-planner-drag="${el.dataset.plannerMove}"]`)?.focus();}return;}
  if(el.dataset.openPacks){packs.open(el.dataset.openPacks);return;}
  if(el.dataset.action==='video-options'){
    $('#follow-along-slot')?.scrollIntoView({block:'start'});return;
  }
  if(el.dataset.chooseVideo){previewVideo(el.dataset.chooseVideo,el.dataset.messageId);return;}
  if(el.hasAttribute('data-confirm-video')){chooseVideo();return;}
  if(el.dataset.action==='video-dismiss'){clearVideoHint();return;}
  if(el.dataset.recordOnce){
    try{openVideoLog({sourceId:el.dataset.recordOnce,once:true});}catch(err){toast(err.message);}
    return;
  }
  if(el.dataset.action==='video-log'||el.dataset.recordVideo||el.dataset.editVideo){
    openVideoLog({sourceId:el.dataset.recordVideo,editId:el.dataset.editVideo,fromStudio:Boolean(el.closest('.training-studio'))});return;
  }
  if(el.dataset.removeVideo){
    showModal('移除这段跟练？',`<p>只移除本次草稿中的这段记录，保留原收藏。</p>
      <button class="secondary full danger" data-remove-video-confirm="${esc(el.dataset.removeVideo)}">确认移除</button>`);return;
  }
  if(el.dataset.removeVideoConfirm){
    try{
      const inputs=studioInputs();
      if(commit(s=>{keepStudioInputs(s.draft,inputs);removeFollowItem(s.draft,el.dataset.removeVideoConfirm);})){
        $('#sheet').close();render();
      }
    }catch(error){toast(error.message);}
    return;
  }
  if(el.dataset.openKnowledge){if(el.closest('#sheet'))$('#sheet').close();openKnowledge(el.dataset.openKnowledge);return;}
  if(el.dataset.action==='knowledge-back'){backToKnowledge();return;}
  if(el.dataset.trialDo){
    const box=el.closest('.trial-cue').dataset,action=el.dataset.trialDo;
    if(action==='detail'){
      if(canLeaveAction()&&state.knowledge.some(k=>k.id===box.cueKnowledge))openKnowledge(box.cueKnowledge);
      return;
    }
    if(action==='try'&&!canLeaveAction())return;
    const prior={knowledgeId:box.cueKnowledge,ideaId:box.cueIdea,planId:box.cuePlan||null,activityId:box.cueAction||null,date:Number(box.cueDate),place:box.cuePlace};
    const req=currentFollowRequest();
    try{
      if(!commit(s=>applyTrial(s,prior,req,action)))return;
      if(action==='try'){render();focusStudioCard();toast('已放到自由训练，记下实际完成的组次后才算练过。');}
      else{
        el.closest('.trial-cue').remove();
        toast(action==='later'?'7 天后再提示。':'已停止本项提示，资料仍可回看。');
      }
    }catch(e){toast(e.message);}
    return;
  }
  if(el.dataset.topicPerformed){topicsUI.performed(el.dataset.topicPerformed);return;}
  if(el.dataset.quickTopic){topicsUI.detail(el.dataset.quickTopic);return;}
  if(el.hasAttribute('data-use-routine')){
    chooseRoutine(el.dataset.useRoutine||null,{getState:()=>state,getRequest:currentFollowRequest,showModal,commit,render,navigate,toast});
    return;
  }
  if(el.dataset.startList){topicsUI.quickStart(el.dataset.startList);return;}
  if(el.hasAttribute('data-slot-page')){turnSlotPage(Number(el.dataset.slotPage));return;}
  if(el.dataset.checkSlot){
    if(!canLeaveAction())return;
    try{if(commit(s=>{
      checkSlot(s.draft,el.dataset.checkSlot,s.profile,s.assessments);
      rememberSlot(s.draft,s.draft.items.filter(i=>i.topicSlot).findIndex(i=>i.id===el.dataset.checkSlot));
    })){
      const id=el.dataset.checkSlot;render();
      for(const b of document.querySelectorAll('.topic-run [data-check-slot]'))if(b.dataset.checkSlot===id)b.focus({preventScroll:true});
    }}
    catch(e){toast(e.message);}
    return;
  }
  if(el.hasAttribute('data-all-specialties')){topicsUI.index();return;}
  if(el.hasAttribute('data-new-topic')){topicsUI.create();return;}
  if(el.dataset.memory){memories.detail(el.dataset.memory);return;}
  if(el.dataset.action==='appearance'){
    showModal('外观配色','<form id="appearance-form"><xd-theme-picker></xd-theme-picker>'+
      '<div class="capture-submit-actions"><button type="button" class="primary full" data-action="close">完成</button></div></form>');
    return;
  }
  if(el.hasAttribute('data-issues')){corrections.history();return;}
  if(el.dataset.issueAt){corrections.edit({location:el.dataset.issueAt,knowledgeId:el.dataset.issueSource||null});return;}
  if(el.dataset.reviewDismiss){
    if(!currentAccountMatches()||accountLocked||storageError)return;
    try{changeReminder(localStorage,activeStoreKey,'done',el.dataset.reviewDismiss);refreshReviewHint();}
    catch{toast('本机未能记住这次选择。');}
    return;
  }
  if(el.dataset.trendKey){trends.detail(el.dataset.trendKey,el.dataset.trendQuery,new Date(el.dataset.trendAt));return;}
  if(el.dataset.topicOffer){topicsUI.offer(el.dataset.topicOffer);return;}
  if(el.dataset.trialCard){
    try{showModal('留到下次',trialForm(state,el.dataset.trialCard,el.dataset.idea));}
    catch(error){toast(error.message);}
    return;
  }
  if(el.dataset.feedbackOpen){showModal('我的实践与反馈',sourceFeedbackHTML(state,el.dataset.feedbackOpen));return;}
  if(el.dataset.feedbackNew){showModal('写一次实践反馈',feedbackFormHTML(el.dataset.feedbackNew));return;}
  if(el.dataset.feedbackEdit){const x=state.sourceFeedback?.find(x=>x.id===el.dataset.feedbackEdit);if(x)showModal('编辑实践反馈',feedbackFormHTML(x.knowledgeId,x));return;}
  if(el.dataset.feedbackDelete){const x=state.sourceFeedback?.find(x=>x.id===el.dataset.feedbackDelete);if(x)showModal('删除这条反馈？',`<p>只删除这次个人反馈，不删除收藏和训练记录。</p><button class="primary full" data-feedback-confirm-delete="${esc(x.id)}">确认删除反馈</button>`);return;}
  if(el.dataset.feedbackConfirmDelete){const x=state.sourceFeedback?.find(x=>x.id===el.dataset.feedbackConfirmDelete);if(x&&commit(s=>{s.sourceFeedback=s.sourceFeedback.filter(v=>v.id!==x.id);})){render();showModal('我的实践与反馈',sourceFeedbackHTML(state,x.knowledgeId));toast('已删除这条反馈。');}return;}
  if(el.dataset.followEdit){
    const k=state.knowledge.find(k=>k.id===el.dataset.followEdit),c=state.captures.find(c=>c.knowledgeId===el.dataset.followEdit);
    if(!k||!safeURL(c?.rawUrl||k.url))return toast('请先核对视频链接。');
    showModal('确认跟练资料',followAlongFormHTML(k,c));return;
  }
  if(el.dataset.action==='daily-settings'){showModal('日常活动偏好',dailySettingsHTML(state));return;}
  if(el.dataset.action==='scene-create'||el.dataset.sceneTemplate||el.dataset.sceneEdit){showModal(el.dataset.sceneEdit?'调整场景':'创建场景',sceneEditorHTML(state,el.dataset.sceneEdit||null,el.dataset.sceneTemplate||null));return;}
  if(el.dataset.scenePool){scenePoolDialog(el.dataset.scenePool);return;}
  if(el.hasAttribute('data-action-search')){if(page==='library'){openAssistant({label:'找动作与教学',kind:'research_action'}).then(()=>assistant?.draft('',true)).then(()=>render()).catch(e=>toast(e.message));}else actionSearchDialog(el.dataset.actionSearch||'');return;}
  if(el.hasAttribute('data-action-source')){const index=Number(el.dataset.actionSource);if(pendingActionDiscovery?.points[index])showModal('提供动作来源',actionSourceForm(pendingActionDiscovery,index));return;}
  if(el.hasAttribute('data-action-search-again')){actionSearchDialog(pendingActionDiscovery?.sceneId||'',pendingActionDiscovery?.question||'');return;}
  if(el.dataset.sceneAi){if(sceneDay(state,el.dataset.sceneAi))return toast('今天已有确认清单，不会自动重排。');if(!ensureAI())return;showModal('告诉AI怎么安排',`<form id="scene-ai-form" data-scene="${esc(el.dataset.sceneAi)}"><label>这次有什么需求？<textarea name="text" required maxlength="500" placeholder="例如：今天只有五分钟，重点肩背，不方便坐地上"></textarea></label><p class="helper left">只从当前场景可用候选中挑选（最多发送60个），参考你允许使用的相关知识和必要档案，不联网找新动作；固定项与每项分钟仍按你的设置。生成后你确认，才存为今日清单。</p><button class="primary full" type="submit">AI 帮我挑选</button></form>`);return;}
  if(el.dataset.scenePreview){try{const existing=sceneDay(state,el.dataset.scenePreview);if(existing){showModal('今日场景清单',sceneDayHTML(state,el.dataset.scenePreview));return;}pendingSceneProposal=proposeSceneDay(state,el.dataset.scenePreview,currentFollowRequest());showModal('核对今日安排',sceneProposalHTML(pendingSceneProposal));}catch(error){toast(error.message);}return;}
  if(el.dataset.sceneOpen){showModal('今日场景清单',sceneDayHTML(state,el.dataset.sceneOpen));return;}
  if(el.dataset.sceneDelete){if(state.draft?.sceneId===el.dataset.sceneDelete)return toast('请先保存或退出这个场景的训练，再删除场景。');showModal('删除这个场景？',`<p>只删除场景及动作池设置，动作库、过去的清单与训练记录都保留。</p><button class="primary full" data-scene-confirm-delete="${esc(el.dataset.sceneDelete)}">删除场景</button>`);return;}
  if(el.dataset.sceneConfirmDelete){try{if(commit(s=>removeScene(s,el.dataset.sceneConfirmDelete))){$('#sheet').close();render();}}catch(error){toast(error.message);}return;}
  if(el.dataset.sceneStart){try{const plan=sceneDayPlan(state,el.dataset.sceneStart,currentFollowRequest());if(commit(s=>s.draft=plan)){$('#sheet').close();navigate('today');}}catch(error){toast(error.message);}return;}
  if(el.dataset.sceneSkip){try{if(commit(s=>skipSceneItem(s,el.dataset.sceneSkip,el.dataset.item))){const day=state.sceneDays.find(d=>d.id===el.dataset.sceneSkip);render();showModal('今日场景清单',sceneDayHTML(state,day.sceneId));}}catch(error){toast(error.message);}return;}
  if(el.dataset.sceneDone){const day=state.sceneDays?.find(d=>d.id===el.dataset.sceneDone),item=day?.items.find(i=>i.id===el.dataset.item);if(!item)return;showModal('确认实际完成',`<form id="scene-done-form" data-day="${esc(day.id)}" data-item="${esc(item.id)}"><h3>${esc(item.name)}</h3><label>实际分钟（不知道可留空）<input name="minutes" type="number" min="0.01" max="1440" step="0.01"></label><label>感受（可选）<textarea name="note" maxlength="1000"></textarea></label><label class="checkbox-line"><input name="confirmed" type="checkbox" required>这次确实做过，不是只看过介绍</label><button class="primary full" type="submit">保存完成记录</button></form>`);return;}
  if(el.dataset.dailyDone){const a=activityById(el.dataset.dailyDone);showModal('确认日常活动',`<form id="daily-done-form" data-id="${esc(a.id)}"><h3>${esc(a.name)}</h3><label>实际时长（分钟，可留空）<input name="minutes" type="number" min="0.01" max="1440" step="0.01" placeholder="按实际填写，不按推荐时长自动记"></label><label>感受（可选）<textarea name="note" maxlength="1000"></textarea></label><label class="checkbox-line"><input name="confirmed" type="checkbox" required>我确认实际完成了这个项目</label><button class="primary full" type="submit">保存完成记录</button></form>`);return;}
  if(el.dataset.manualActivity){
    const capture=state.captures.find(c=>c.id===el.dataset.manualActivity);if(!capture)return toast('找不到这条来源。');
    const type=el.dataset.sourceType;let segment;
    if(type==='image'){
      const index=Number(el.dataset.imageIndex),image=capture.imageEvidence?.find(x=>x.imageIndex===index),live=capture.liveVideoEvidence?.find(x=>x.imageIndex===index);
      if(!image&&!live)return toast('找不到这张来源图。');
      segment={id:`image:${index}`,kind:'image_post',imageIndex:index,thumbnail:image?.thumbnail||live?.coverThumbnail||null,description:[image?.observation||image?.text,live?.text].filter(Boolean).join('\n'),startMs:null,endMs:null};
    }else if(type==='omni'){
      const item=capture.videoEvidence?.find(x=>x.id===el.dataset.sourceId);if(!item)return toast('找不到这个片段。');
      segment={id:item.id,kind:'video_frame',omni:true,startMs:item.startMs,endMs:item.endMs,thumbnail:item.thumbnail||null,description:item.text};
    }else segment=capture.actionSegments?.find(x=>x.id===el.dataset.sourceId)||capture.focusSegments?.find(x=>x.id===el.dataset.sourceId);
    if(!segment)return toast('找不到这个来源片段。');
    openManualActivityReview({knowledgeId:capture.knowledgeId,captureId:capture.id,actionSegment:segment});return;
  }
  if(el.dataset.removeActivityMedia){if(commit(s=>{const m=(s.activityMedia||[]).find(m=>m.id===el.dataset.removeActivityMedia);const p=s.personalActivities?.find(p=>p.id===m?.activityId);if(p?.source?.thumbnailId===m?.thumbnailId&&p?.source)p.source.thumbnailId=null;s.activityMedia=(s.activityMedia||[]).filter(m=>m.id!==el.dataset.removeActivityMedia);})){render();detail(el.dataset.activity);toast('已移除这张配图的关联；原知识卡和训练记录没有删除。');}return;}
  if(el.dataset.extractImage){const knowledgeId=el.dataset.extractImage,capture=state.captures.find(c=>c.knowledgeId===knowledgeId),image=capture?.imageEvidence?.find(x=>x.imageIndex===Number(el.dataset.imageIndex)),live=capture?.liveVideoEvidence?.find(x=>x.imageIndex===Number(el.dataset.imageIndex)&&x.status==='analyzed');if(!image&&!live)return toast('找不到可核对的图文或动态片段。');const evidence=image?[image]:[],segment={id:`image:${Number(el.dataset.imageIndex)}`,kind:'image_post',imageIndex:Number(el.dataset.imageIndex),thumbnail:image?.thumbnail||live?.coverThumbnail||null,description:[image?.observation||image?.text,live?.text?`动态小视频观察（AI）：${live.text}`:''].filter(Boolean).join('\\n'),startMs:null,endMs:null};extractActivities({capture:{...capture,shareText:'',transcript:null,videoEvidence:[],imageEvidence:evidence,liveVideoEvidence:live?[live]:[]},knowledgeId,actionSegment:segment,captureId:capture.id});return;}
  if(el.dataset.freeSelect||el.dataset.freeDeleteSet||el.dataset.freeRemove){
    if(!canLeaveAction())return;
    try{const ok=commit(s=>{if(el.dataset.freeSelect)(s.draft.studioVersion===1?pickStudioActivity:selectFreeActivity)(s.draft,el.dataset.freeSelect,s.profile,s.assessments);else if(el.dataset.freeDeleteSet){removeFreeSet(s.draft,el.dataset.freeDeleteSet,Number(el.dataset.index));delete s.draft.items.find(i=>i.id===el.dataset.freeDeleteSet)?.studioDoneAt;}else{const id=el.dataset.freeRemove;removeFreePending(s.draft,id);if(s.draft.studioVersion===1){s.draft.studioGroups=s.draft.studioGroups.map(g=>({...g,itemIds:g.itemIds.filter(x=>x!==id)})).filter(g=>g.itemIds.length>1);s.draft.studioOpenId=null;}}});if(ok){rest=null;paintRest();render();if(el.dataset.freeSelect)focusStudioCard();if(el.dataset.freeDeleteSet)toast('已删除这一组；可以重新填写。');}}catch(error){toast(error.message);}return;
  }
  if(el.dataset.studioOpen){
    try{
      const inputs=studioInputs();
      if(commit(s=>{
        const plan=s.draft;if(plan?.studioVersion!==1)throw Error('请先进入新版记录台。');
        keepStudioInputs(plan,inputs);
        const slot=plan.items.filter(i=>i.topicSlot).findIndex(i=>i.id===el.dataset.studioOpen);
        if(plan.topicSnapshot&&slot>=0)rememberSlot(plan,slot);
        toggleStudioItem(plan,el.dataset.studioOpen);
      })){render();if(state.draft.studioOpenId)focusStudioCard();}
    }catch(error){toast(error.message);}
    return;
  }
  if(el.dataset.studioDone||el.dataset.studioAdd||el.dataset.studioNext||el.dataset.studioFinishGroup||el.dataset.studioUngroup||el.dataset.studioLayout){
    if(!canLeaveAction())return;try{if(commit(s=>{const p=s.draft;if(p?.studioVersion!==1)throw Error('请先进入新版记录台。');if(el.dataset.studioDone)markStudioDone(p,el.dataset.studioDone);if(el.dataset.studioAdd)addStudioSelection(p,s.profile,s.assessments,el.dataset.studioAdd==='group');if(el.dataset.studioNext)nextStudioGroupItem(p,el.dataset.studioNext);if(el.dataset.studioFinishGroup)finishStudioGroup(p,el.dataset.studioFinishGroup);if(el.dataset.studioUngroup)ungroupStudio(p,el.dataset.studioUngroup);if(el.dataset.studioLayout)p.freeConfig.layout=el.dataset.studioLayout==='flat'?'flat':'stack';})){
      rest=null;paintRest();render();
      if(el.dataset.studioAdd||el.dataset.studioNext)focusStudioCard();
      if(el.dataset.studioDone||el.dataset.studioFinishGroup)$('.studio-search')?.scrollIntoView({block:'nearest'});
    }}catch(error){toast(error.message);}return;
  }
  if(el.dataset.studioAck){showModal('只补记已完成的事实',`<form id="studio-ack-form" data-item="${esc(el.dataset.studioAck)}"><p>当前存在身体限制，本入口不提供继续开练的指导。仅用于如实补记已经做过的内容。</p><label class="checkbox-line"><input type="checkbox" name="confirmed" required>我确认只补记实际已完成内容</label><button class="primary full" type="submit">确认并返回记录</button></form>`);return;}
  if(el.dataset.repeatSession){if(!canLeaveAction())return;try{if(commit(s=>s.draft=repeatSession(s,el.dataset.repeatSession))){$('#sheet').close();navigate('today');}}catch(error){toast(error.message);}return;}
  if(el.dataset.manualVideoSummary){manualVideoSummaryDialog(el.dataset.manualVideoSummary);return;}
  if(el.dataset.copyVideoUrl){const capture=state.captures.find(c=>c.id===el.dataset.copyVideoUrl);if(!capture?.rawUrl)return toast('找不到原视频链接。');if(!navigator.clipboard?.writeText)return toast('当前浏览器不允许读取剪贴板，请从知识卡点“打开原视频”。');navigator.clipboard.writeText(capture.rawUrl).then(()=>toast('已复制原视频链接。')).catch(()=>toast('当前浏览器不允许读取剪贴板，请从知识卡点“打开原视频”。'));return;}
  if(el.hasAttribute('data-series-add')||el.hasAttribute('data-series-remove')){
    try{changeSeriesRows(el.closest('form'),el.hasAttribute('data-series-remove')?Number(el.dataset.seriesRemove):null);}catch(error){toast(error.message);}return;
  }
  if(el.dataset.restoreTemp){
    if(state.draft?.studioVersion!==1||!canLeaveAction())return;
    try{if(commit(s=>restoreTemporary(s.draft,s,el.dataset.restoreTemp))){render();focusStudioCard();}}catch(error){toast(error.message);}
    return;
  }
  if(el.dataset.reuseSet||el.dataset.reusePrevious){
    const itemId=el.dataset.reuseSet||el.dataset.reusePrevious;
    const item=state.draft?.items.find(row=>row.id===itemId);
    const form=document.querySelector(`[data-item="${CSS.escape(itemId)}"][data-set-form],[data-item="${CSS.escape(itemId)}"][data-series-form]`);
    if(!item||!form){toast('请先打开这个动作的记录表单。');return;}
    const latest=el.dataset.reusePrevious?previousExercise(state,item):item;
    const set=latest?.actualSetDetails?.[Number(el.dataset.index)];
    if(!set)return;
    if(set.studioBatchId||item.studioSeries){
      const sets=set.studioBatchId?latest.actualSetDetails.filter(row=>row.studioBatchId===set.studioBatchId):[set];
      if(studioGroupFor(state.draft,item)){toast('请先拆开当前超级组，再复用递增或递减组。');return;}
      if(sets.some(row=>row.reps!=null&&row.seconds!=null)){toast('这条旧记录同时包含次数和秒数，请先核对。');return;}
      if(commit(s=>{
        const current=s.draft.items.find(row=>row.id===itemId);
        if(set.studioBatchId)setStudioSeries(s.draft,itemId,set.studioGroupKind);
        current.studioSeriesInput=seriesInputFromSets(sets);
      }))render();
      return;
    }
    const weight=form.elements.namedItem('loadKg'),basis=form.elements.namedItem('loadBasis'),side=form.elements.namedItem('side');
    if(weight)weight.value=set.loadKg??'';
    if(basis)basis.value=set.loadBasis||'';
    const phase=form.elements.namedItem('phase');if(phase)phase.value=set.phase||'';
    if(side)side.value=set.side||'';
    const unit=set.seconds!=null&&set.reps==null?'seconds':'reps';
    const radio=form.querySelector(`[name="doseUnit"][value="${unit}"]`);
    if(radio)radio.checked=true;
    form.elements.namedItem('quantity').value=unit==='seconds'?set.seconds??'':set.reps??'';
    const feeling=form.elements.namedItem('feeling');if(feeling)feeling.value='';
    syncSetMeasurement(form);
    if(set.seconds!=null&&set.reps!=null)toast('该记录同时有次数和秒数，请核对本次数量。');
    return;
  }
  if(el.dataset.editRecordedSet){openRecordedSet(el.dataset.editRecordedSet,Number(el.dataset.index));return;}
  if(el.dataset.studioSeries||el.dataset.studioSuperset){
    if(state.draft?.studioVersion!==1||state.draft.pausedForDiscomfort)return;
    if(timer&&!canLeaveAction())return;
    const itemId=el.dataset.studioSeries||el.dataset.studioSuperset;
    const item=state.draft.items.find(item=>item.id===itemId);
    if(!item)return;
    try{
      const form=document.querySelector(`[data-series-form][data-item="${CSS.escape(itemId)}"]`);
      const input=form?readSeriesInput(form):item.studioSeriesInput||seriesInputFromSets();
      if((el.dataset.studioSuperset||!el.dataset.kind)&&form&&seriesHasValues(input)){toast('请先保存整组或重置输入。');return;}
      if(el.dataset.studioSuperset){showModal('组成超级组',studioSupersetForm(state,item));return;}
      const ordinary=document.querySelector(`[data-set-form][data-item="${CSS.escape(itemId)}"]`);
      if(!form&&ordinary&&el.dataset.kind){
        const fields=new FormData(ordinary),set=readRecordedSet(fields);
        input.rows[0]={loadKg:fields.get('loadKg')||'',quantity:fields.get('quantity')||'',unit:fields.get('doseUnit')||'reps'};
        input.phase=set.phase||'';input.needsBasis=!set.loadBasis;
        input.loadBasis=set.loadBasis||'unknown';input.side=set.side||'';input.feeling=set.feeling||'';
      }
      if(commit(s=>{
        setStudioSeries(s.draft,itemId,el.dataset.kind);
        if(el.dataset.kind){const current=s.draft.items.find(item=>item.id===itemId);current.studioSeriesInput=input;delete current.studioSetInput;delete current.studioDraftPhase;}
      })){if(el.dataset.kind||form)render();else repaintTrainingAddition();}
    }catch(error){toast(error.message);}
    return;
  }
  if(el.dataset.logSet){setDialog(el.dataset.logSet);return;}
  if(el.dataset.rest){if(el.dataset.rest==='add'&&rest)rest.endsAt+=30000;else rest=null;paintRest();return;}
  if(el.dataset.timer){const item=state.draft?.items.find(i=>i.id===el.dataset.timer);if(item)startTimer(item);return;}
  if(el.dataset.timerCtrl){if(!timer)return;const c=el.dataset.timerCtrl;if(c==='mute'){timer.muted=!timer.muted;persistTimer();paintTimer();}else if(c==='cancel')stopTimer(false);else if(c==='stop')stopTimer(true);else if(c==='resume')resumeTimer();return;}
  if(el.hasAttribute('data-goto')||el.hasAttribute('data-next')||el.hasAttribute('data-prev')){if(!canLeaveAction())return;const p=state.draft;if(!p?.startedAt)return;const idx=el.hasAttribute('data-goto')?Number(el.dataset.goto):el.hasAttribute('data-prev')?Math.max(0,(p.cursor??0)-1):nextCursor(p,p.cursor??0);if(!Number.isInteger(idx)||idx<0||idx>p.items.length)return;if(commit(s=>s.draft.cursor=idx)){if($('#sheet').open)$('#sheet').close();rest=null;paintRest();renderTrainingStep();}return;}
  if(el.dataset.abilityArchive){const id=el.dataset.abilityArchive;if(commit(s=>{const a=s.assessments.find(a=>a.id===id);a.status=a.status==='archived'?'active':'archived';}))render();return;}
  if(el.dataset.abilityDelete){showModal('删除这条观察？','<p>观察和只属于它的原话都会删除，不影响训练记录。</p><button class="primary" data-action="confirm-ability-delete" data-id="'+esc(el.dataset.abilityDelete)+'">删除</button>');return;}
  if(el.dataset.makeBrief){analyzeCapture(el.dataset.makeBrief,{existingOnly:true,briefOnly:true});return;}
  if(el.dataset.analyzeCapture){analyzeCapture(el.dataset.analyzeCapture,{existingOnly:true});return;}
  if(el.dataset.shareFeatures){openShareFeatures(el.dataset.shareFeatures);return;}
  if(el.dataset.shareBatch){
    const capture=state.captures.find(c=>c.id===el.dataset.shareBatch),groups=sourceReviewGroups(state,capture);
    if(groups.length)showModal('选择要提取的动作',batchPickerHTML(capture.id,groups));
    return;
  }
  if(el.dataset.organizeShare){
    const id=el.dataset.organizeShare,capture=state.captures.find(c=>c.id===id);
    if(!capture)return;
    if(preferVideoIngest(capture)||needsVisualReview(capture)){if(ingestConfig(state))organizeAfterIngest.add(id);startIngest(id,true);}
    else prepareShareBatch(id);
    return;
  }
  if(el.dataset.reviewIngest){reviewIngestDraft(el.dataset.reviewIngest);return;}
  if(el.dataset.editCapture){captureDialog(el.dataset.editCapture);return;}
  if(el.dataset.linkBookmark){
    try{if(commit(s=>saveLinkBookmark(s,el.dataset.linkBookmark))){render();toast('已保存原链接。');}}
    catch(e){toast(e.message);}
    return;
  }
  if(el.dataset.autoIngest){startIngest(el.dataset.autoIngest,el.dataset.forceIngest==='true');return;}
  if(el.dataset.libraryGroup){selectLibraryGroup(el.dataset.libraryGroup);return;}
  if(el.dataset.knowledgeAsk){
    if(state.knowledge.some(k=>k.id===el.dataset.knowledgeAsk))openAssistant({kind:'knowledge_card',knowledgeId:el.dataset.knowledgeAsk}).catch(e=>toast(e.message));
    return;
  }
  if(el.dataset.action==='assistant-open'){openAssistant().catch(e=>toast(e.message));return;}
  if(el.dataset.assistantSceneRefresh){const id=el.dataset.assistantSceneRefresh,target=pendingAssistantScene?.target;assistant?.saveSceneReview(id,null).then(()=>openAssistantScene(id,target)).catch(e=>toast(e.message));return;}
  if(el.dataset.assistantScene){openAssistantScene(el.dataset.assistantScene);return;}
  if(el.dataset.assistantAdjust){assistant?.focusActions(el.dataset.assistantAdjust).then(()=>{const input=$('#assistant-input');input.placeholder='例如：第二个换成站着做的，其余保留';input.focus();}).catch(e=>toast(e.message));return;}
  if(el.hasAttribute('data-assistant-retry')){
    if(accountLocked||page!=='assistant'||assistant||!assistantState.error)return;
    const context=assistantState.retryContext||{};
    assistantState={thread:null,busy:false};render();
    initAssistant(context).then(()=>{
      if(page==='assistant'&&context.kind&&!accountLocked)return assistant?.openContext(context);
    }).catch(e=>toast(e.message));
    return;
  }
  if(el.hasAttribute('data-assistant-back')){
    const context=assistantState.thread?.context;
    const from=assistantReturn||(context?.kind==='knowledge_card'?{page:'knowledge',knowledgeId:context.knowledgeId}:{page:'library'});
    if(from.knowledgeId&&state.knowledge.some(k=>k.id===from.knowledgeId))openKnowledge(from.knowledgeId);
    else navigate(from.page);
    window.scrollTo(0,from.scroll||0);
    return;
  }
  if(el.hasAttribute('data-assistant-new')){
    const context=assistantState.thread?.context;
    const keepCard=context?.kind==='knowledge_card'&&state.knowledge.some(k=>k.id===context.knowledgeId);
    assistant?.start(keepCard?context:{}).catch(e=>toast(e.message));return;
  }
  if(el.dataset.cardQuestion){
    const input=$('#assistant-input');
    if(input&&!input.disabled){input.value=el.dataset.cardQuestion;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}
    return;
  }
  if(el.hasAttribute('data-assistant-context-clear')){assistant?.clearContext().then(()=>$('#sheet').close()).catch(e=>toast(e.message));return;}
  if(el.hasAttribute('data-assistant-history')){assistant?.history().then(rows=>showModal('历史对话',assistantHistoryHTML(rows,assistantState.thread,state.knowledge))).catch(e=>toast(e.message));return;}
  if(el.dataset.assistantThread){assistant?.select(el.dataset.assistantThread).then(()=>$('#sheet').close()).catch(e=>toast(e.message));return;}
  if(el.hasAttribute('data-assistant-cancel')){assistant?.cancel();return;}
  if(el.dataset.assistantExample){assistant?.draft(el.dataset.assistantExample,Boolean(assistantState.thread?.allowWeb)).then(()=>render());return;}
  if(el.hasAttribute('data-assistant-research')){const message=assistantState.thread?.messages[Number(el.dataset.assistantResearch)];assistant?.research(message?.query||'').catch(e=>toast(e.message));return;}
  if(el.dataset.assistantRead){assistant?.read(el.dataset.assistantRead,Number(el.dataset.point),Number(el.dataset.source)).catch(e=>toast(e.message));return;}
  if(el.dataset.assistantReview){const m=assistantState.thread?.messages.find(m=>m.id===el.dataset.assistantReview);if(!m?.intake)return;openActivityReview(m.intake,{webSource:m.webSource,assistantMessageId:m.id,captureId:m.captureId,knowledgeId:m.knowledgeId,actionSegment:m.actionSegment,...(m.sourceSnapshot?{sourceSnapshot:m.sourceSnapshot}:{}),sceneId:null});restoreAssistantReview(m);return;}
  if(el.dataset.assistantCapture||el.dataset.assistantCaptureSource){const id=el.dataset.assistantCapture||el.dataset.assistantCaptureSource,m=assistantState.thread?.messages.find(m=>m.id===id),url=el.dataset.assistantCaptureSource?m?.searchPoints?.[Number(el.dataset.point)]?.sources?.[Number(el.dataset.source)]?.url:m?.sourceUrl;assistantCapture(id,url||state.captures.find(c=>c.id===m?.captureId)?.rawUrl);return;}
  if(el.dataset.assistantExtract){const m=assistantState.thread?.messages.find(m=>m.id===el.dataset.assistantExtract),capture=state.captures.find(c=>c.id===m?.captureId);if(!capture)return toast('来源已移除，请重新收藏。');const segment=capture.actionSegments?.length===1?capture.actionSegments[0]:null;extractActivities({capture,captureId:capture.id,knowledgeId:capture.knowledgeId,actionSegment:segment,assistantMessageId:m.id});return;}
  if(el.dataset.assistantSourceManual){const m=assistantState.thread?.messages.find(m=>m.id===el.dataset.assistantSourceManual);if(!m?.searchPoints)return;pendingActionDiscovery={question:m.query,points:m.searchPoints,sceneId:assistantState.thread.context?.sceneId||'',assistantMessageId:m.id};showModal('提供教学原文',actionSourceForm(pendingActionDiscovery,Number(el.dataset.point)));return;}
  if(el.dataset.assistantKeep){const m=assistantState.thread?.messages.find(m=>m.id===el.dataset.assistantKeep);if(!m||m.savedNoteId)return;try{const url=m.searchPoints?.[0]?.sources?.[0]?.url||'',existing=state.captures.find(c=>url?canonicalCaptureURL(c.rawUrl)===canonicalCaptureURL(url):c.shareText===(m.query||m.text));let id=existing?.knowledgeId;if(!existing){const r=captureEntry({rawUrl:url,shareText:m.query||m.text,sourceTitle:'待辨认动作',userNote:'动作线索，尚未确认做法。'},state);if(!commit(s=>{s.captures.push(r.capture);s.knowledge.push(r.knowledge);}))return;id=r.knowledge.id;}assistant?.markNote(m.id,id).catch(e=>toast(e.message));}catch(e){toast(e.message);}return;}
  if(el.dataset.trainingClip){clipDetail(el.dataset.trainingClip).catch(e=>toast(e.message));return;}
  if(el.dataset.clipAnalyze){analyzeTrainingClip(el.dataset.clipAnalyze).catch(e=>toast(e.message));return;}
  if(el.dataset.clipReview||el.dataset.clipManual){reviewTrainingClip(el.dataset.clipReview||el.dataset.clipManual,Boolean(el.dataset.clipManual)).catch(e=>toast(e.message));return;}
  if(el.dataset.clipDelete){
    const id=el.dataset.clipDelete;
    if(!busyClips.has(id))showModal('删除本机短片？',`<p>删除这段视频与识别草稿。已保存的训练组次和动作继续保留。</p><button class="primary full" data-confirm-clip-delete="${esc(id)}">确认删除</button><button class="secondary full" data-training-clip="${esc(id)}">取消</button>`);
    return;
  }
  if(el.dataset.confirmClipDelete){
    if(!busyClips.has(el.dataset.confirmClipDelete))deleteClip(scopeMediaKey(accountScope),el.dataset.confirmClipDelete).then(clipInbox).catch(e=>toast(e.message));
    return;
  }
  if(el.dataset.assistantUsePlan){
    if(assistantState.busy||aiState.busy)return;
    const id=el.dataset.assistantUsePlan,message=assistantState.thread?.messages.find(m=>m.id===id);
    try{
      if(commit(s=>loadAssistantPlan(s,message))){
        request=structuredClone(state.draft.request);
        navigate('today');
        assistant?.markPlanUsed(id).catch(e=>toast(e.message));
      }
    }catch(e){toast(e.message);}
    return;
  }
  if(el.dataset.assistantHandoff){const handoff=el.dataset.assistantHandoff,m=assistantState.thread?.messages.find(m=>m.id===el.dataset.message),index=assistantState.thread?.messages.indexOf(m),original=assistantState.thread?.messages.slice(0,index).filter(m=>m.role==='user').at(-1)?.text||m?.query||'';if(handoff==='plan'){aiState.text=m?.query||original;aiState.plannerOpen=true;}navigate(handoff==='log'?'records':handoff==='body'?'body':'today');if(handoff==='log')logInputDialog(original);if(handoff==='body'&&ensureAI())showModal('整理身体与能力情况',abilityIntakeForm({rawText:original}));return;}
  if(['clear-library','library-categories'].includes(el.dataset.action)){filters={search:'',category:'all',system:'all',place:'all',personal:'all',group:'all',phase:'all',region:'all',visibleCount:LIBRARY_PAGE_SIZE,showList:false};render();window.scrollTo(0,0);return;}
  if(el.dataset.action==='library-more'){const previous=filters.visibleCount||LIBRARY_PAGE_SIZE;filters.visibleCount=previous+LIBRARY_PAGE_SIZE;render();document.querySelectorAll('.library-name-row')[previous]?.focus();return;}
  if(el.dataset.libraryPhase){filters.phase=el.dataset.libraryPhase;filters.visibleCount=LIBRARY_PAGE_SIZE;render();return;}
  if(el.dataset.libraryRegion){filters.region=el.dataset.libraryRegion;filters.visibleCount=LIBRARY_PAGE_SIZE;render();return;}
  if(el.dataset.personal){filters={search:'',category:'all',system:'all',place:'all',group:'all',phase:'all',region:'all',personal:el.dataset.personal,visibleCount:LIBRARY_PAGE_SIZE,showList:false};render();return;}
  if(el.dataset.nav){navigate(el.dataset.nav);return;}
  if(el.dataset.detail){detail(el.dataset.detail);return;}
  if(el.dataset.matchSession){openIdentityReview(el.dataset.matchSession,el.dataset.matchItem);return;}
  if(el.dataset.combinedMessage){
    const messages=assistantState.thread?.messages||[],n=messages.findIndex(m=>m.id===el.dataset.combinedMessage);
    if(n>0&&messages[n].intent==='combined'&&messages[n-1].role==='user')openCombined(messages[n-1].text,messages[n].id);
    return;
  }
  if(el.dataset.combinedInput){openCombined(el.form.elements.namedItem(el.dataset.combinedInput).value);return;}
  if(el.dataset.session){
    if(!state.sessions.some(x=>x.id===el.dataset.session)){toast('原训练已移除。');return;}
    sessionDialog(el.dataset.session);return;
  }
  if(el.dataset.editSession){
    const session=state.sessions.find(s=>s.id===el.dataset.editSession);
    if(session){showModal('修改训练记录',sessionEditForm(session));$('#sheet').scrollTop=0;}
    return;
  }
  if(el.dataset.minutes){request.minutes=Number(el.dataset.minutes);render();return;}
  if(el.dataset.place){
    if(request.place!==el.dataset.place)delete request.equipment;
    request.place=el.dataset.place;render();return;
  }
  if(el.dataset.action==='today-equipment'){
    const used=availableEquipment(state.profile,request);
    showModal('本次可用器械',`<form id="today-equipment-form">
      <p class="small muted">${places[request.place]} · 只勾选这次能用的器械。不选表示无器械。</p>
      <div class="equipment-checks">${Object.entries(equipmentLabels).map(([id,label])=>`<label class="check-pill"><input type="checkbox" name="equipment" value="${id}" ${used.includes(id)?'checked':''}><span>${label}</span></label>`).join('')}</div>
      <label class="checkbox-line"><input type="checkbox" name="remember">同时替换身体档案中的常用器械</label>
      <button class="primary full" type="submit">应用到本次安排</button>
      <button class="secondary full" type="button" data-action="default-equipment">恢复场地默认器械</button>
    </form>`);return;
  }
  if(el.dataset.action==='default-equipment'){
    delete request.equipment;returnToPlanner();return;
  }
  if(el.hasAttribute('data-region')){const expanded=$('#region-more')?.open;const id=el.dataset.region;const selected=new Set(request.targetRegions||[]);if(id==='all')selected.clear();else if(selected.has(id))selected.delete(id);else selected.add(id);request.targetRegions=[...selected];render();if(expanded&&$('#region-more'))$('#region-more').open=true;$('#trial-slot .trial-cue')?.scrollIntoView({block:'nearest'});return;}
  if(el.dataset.category){filters.category=el.dataset.category;filters.visibleCount=LIBRARY_PAGE_SIZE;render();return;}
  if(el.dataset.system){filters.system=el.dataset.system;filters.visibleCount=LIBRARY_PAGE_SIZE;render();return;}
  if(el.dataset.knowledgeFilter){knowledgeFilter=el.dataset.knowledgeFilter;render();return;}
  if(el.hasAttribute('data-knowledge-use')){knowledgeUse=el.dataset.knowledgeUse;render();return;}
  if(el.hasAttribute('data-knowledge-kind')){knowledgeKind=el.dataset.knowledgeKind;render();return;}
  if(el.hasAttribute('data-knowledge-topic')){knowledgeTopic=el.dataset.knowledgeTopic;if(knowledgeDetailId)backToKnowledge();else render();return;}
  if(el.dataset.saveSessionTemplate){templateDialog('session',el.dataset.saveSessionTemplate);return;}
  if(el.dataset.loadTemplate){loadSavedPlan(el.dataset.loadTemplate);return;}
  if(el.dataset.templateVersions){templateHistory(el.dataset.templateVersions,{getState:()=>state,commit,render,showModal,toast});return;}
  if(el.dataset.renameTemplate){const t=(state.savedPlans||[]).find(x=>x.id===el.dataset.renameTemplate);if(t)showModal('重命名',`<form id="template-rename-form" data-id="${esc(t.id)}"><label>名字<input name="name" required maxlength="60" value="${esc(t.name)}"></label><button class="primary full" type="submit">保存</button></form>`);return;}
  if(el.dataset.deleteTemplate){showModal('删除这套收藏？','<p>这套方案的所有版本都会删除，原训练记录保留。</p><button class="primary" data-action="confirm-template-delete" data-id="'+esc(el.dataset.deleteTemplate)+'">删除</button>');return;}
  if(el.dataset.deleteUse){const id=el.dataset.deleteUse,act=el.dataset.activity;if(commit(s=>deleteUse(s,id))){detail(act);toast('已删除这条用途备注。');}return;}
  if(el.dataset.deleteTopic){showModal('删除这张主题总结？','<p>只删除总结，原始知识条目不受影响；下次整理时可能重新生成。</p><button class="primary" data-action="confirm-topic-delete" data-id="'+esc(el.dataset.deleteTopic)+'">删除</button>');return;}
  if(el.matches('[data-scene-pool-start],[data-scene-search-start]')){
    const form=el.form;
    form.dataset.after=el.hasAttribute('data-scene-pool-start')?'pool':'search';
    try{form.requestSubmit();}finally{delete form.dataset.after;}
    return;
  }
  if(el.dataset.jump){
    const target=document.getElementById(el.dataset.jump);
    if(target?.closest('.personal-group'))target.closest('.personal-group').open=true;
    if(target?.closest('.follow-supporting'))target.closest('.follow-supporting').open=true;
    if(target?.id==='knowledge-practice')for(const group of target.querySelectorAll('.video-action-segments'))group.open=true;
    target?.scrollIntoView({block:'start'});return;
  }
  if(el.dataset.studioDetail||el.dataset.addLive||el.dataset.addToDraft){
    if(!canLeaveAction())return;
    try{
      const ok=commit(s=>{
        if(el.dataset.studioDetail){
          s.draft ||= createStudio({...request,place:request.place||'home'},s.profile,s.assessments);
          if(s.draft.studioVersion!==1)throw Error('请先处理当前安排。');
          pickStudioActivity(s.draft,el.dataset.studioDetail,s.profile,s.assessments);
        }else if(el.dataset.addLive){
          addTrainingItem(s,{planId:s.draft.id,activityId:el.dataset.addLive,position:'end'});
        }else addToDraft(s.draft,el.dataset.addToDraft,s.profile);
      });
      if(!ok)return;
      $('#sheet').close();
      if(el.dataset.studioDetail){navigate('today');focusStudioCard();}
      else{render();toast(el.dataset.addLive?'已加入训练清单末尾。':'已加入今天的安排。');}
    }catch(error){
      const bar=$('.detail-toolbar');if(!bar)return toast(error.message);
      bar.querySelector('[role=alert]')?.remove();
      bar.insertAdjacentHTML('beforeend',`<p class="notice error" role="alert">${esc(error.message)}</p>`);
    }
    return;
  }
  if(el.dataset.editActivity){activityFormDialog(el.dataset.editActivity);return;}
  if(el.dataset.archiveActivity){const id=el.dataset.archiveActivity,p=(state.personalActivities||[]).find(x=>x.id===id);if(p&&commit(s=>archivePersonalActivity(s,id,p.status!=='archived'))){render();detail(id);toast(p.status==='archived'?'已恢复。':'已归档，不再出现在动作库和安排里。');}return;}
  if(el.dataset.deleteActivity){showModal('删除这个动作？','<p>只能删除还没有被训练记录、心得、收藏或用途备注用过的动作；用过的请改为归档。</p><button class="primary" data-action="confirm-activity-delete" data-id="'+esc(el.dataset.deleteActivity)+'">删除</button>');return;}
  if(el.dataset.extractActivities){const id=el.dataset.extractActivities,capture=(state.captures||[]).find(c=>c.knowledgeId===id);if(capture)extractActivities({capture,knowledgeId:id});else toast('这条知识没有原始内容可以提取。');return;}
  if(el.dataset.extractActionSegment){const knowledgeId=el.dataset.extractActionSegment,capture=(state.captures||[]).find(c=>c.knowledgeId===knowledgeId),segment=capture?.actionSegments?.find(x=>x.id===el.dataset.segmentId)||capture?.focusSegments?.find(x=>x.id===el.dataset.segmentId);if(!capture||!segment)return toast('找不到这个视频动作片段。');const scoped={platform:capture.platform,shareText:'',transcript:null,videoEvidence:segment.evidence.map(e=>({kind:e.kind,text:e.quote,startMs:e.startMs,endMs:e.endMs,evidenceSource:e.evidenceSource||'parser'}))};extractActivities({capture:scoped,knowledgeId,actionSegment:segment,captureId:capture.id});return;}
  if(el.dataset.extractOmniSegment){const knowledgeId=el.dataset.extractOmniSegment,capture=(state.captures||[]).find(c=>c.knowledgeId===knowledgeId),item=capture?.videoEvidence?.find(x=>x.id===el.dataset.evidenceId);if(!capture||!item)return toast('找不到这个 Omni 视频片段。');const evidence={kind:item.kind,text:item.text,startMs:item.startMs,endMs:item.endMs,evidenceSource:item.evidenceSource||'workflow_model'},segment={id:item.id,startMs:item.startMs,endMs:item.endMs,description:item.text,omni:true,thumbnail:item.thumbnail||null,frameAtMs:item.frameAtMs??null,frameStatus:item.frameStatus||null,evidence:[{kind:evidence.kind,quote:evidence.text,startMs:evidence.startMs,endMs:evidence.endMs,evidenceSource:evidence.evidenceSource}]};const scoped={...capture,shareText:'',transcript:null,videoEvidence:[evidence],imageEvidence:[]};extractActivities({capture:scoped,knowledgeId,actionSegment:segment,captureId:capture.id});return;}
  if(el.dataset.ingestTest){const id=el.dataset.ingestTest,form=$('#ingest-settings-form'),out=document.querySelector(`[data-ingest-result="${id}"]`),base=allowedIngestBase(form?.[`${id}_base`]?.value);
    if(!base){out.textContent='地址格式不对';return;}out.textContent='正在测试…';
    fetch(base+'/health',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(x=>{out.textContent=x?.configured?'✓ 可以连接':x?.error==='origin_not_allowed'?'能连上，但服务只接受正式网址（yancd366.github.io）的请求':'能连上，但服务未配置完整';}).catch(()=>{out.textContent=id==='cloudflare'?'✗ 连不上（国内通常需要开 VPN）':'✗ 连不上，请检查网络或地址';});return;}
  if(el.dataset.synthesizeMethod){synthesizeMethod(el.dataset.synthesizeMethod);return;}
  if(el.dataset.deleteMethod){showModal('删除这张方法卡？','<p>只删除归纳出的方法卡，原始知识卡不受影响。</p><button class="primary" data-action="confirm-method-delete" data-id="'+esc(el.dataset.deleteMethod)+'">删除</button>');return;}
  if(el.dataset.deleteKnowledge){showModal('删除这条知识？','<p>收藏、原文和整理结果都会从这台设备移除，不能撤销。</p><button class="primary" data-action="confirm-knowledge-delete" data-id="'+esc(el.dataset.deleteKnowledge)+'">删除</button>');return;}
  if(el.dataset.editKnowledge){knowledgeDialog(el.dataset.editKnowledge);return;}
  if(el.dataset.saveKnowledge){if(commit(s=>s.knowledge.find(k=>k.id===el.dataset.saveKnowledge).status='saved')){render();toast('已收进个人库；原始来源已保留。');}return;}
  if(el.dataset.preset){if(state.draft){toast('请先完成或撤下当前安排，再开始新的活动。');return;}request={minutes:el.dataset.preset==='mobility'?10:5,place:el.dataset.preset==='office'?'office':'home',focus:el.dataset.preset==='office'?'balanced':el.dataset.preset,readiness:request.readiness||'normal',userText:aiState.text||request.userText||''};generateLocal();window.scrollTo({top:0,behavior:'smooth'});return;}
  if(el.dataset.complete||el.dataset.skip){if(state.draft?.pausedForDiscomfort){toast('已出现不舒服，请先结束并保存本次记录。');return;}if(!canLeaveAction())return;const id=el.dataset.complete||el.dataset.skip,item=state.draft?.items.find(i=>i.id===id);if(!item)return;if(el.dataset.skip&&item.actualSetDetails?.length){toast('这个动作已记录实际组次，请用“下一个”继续，不会把已记录的组次改成跳过。');return;}if(commit(s=>{const idx=s.draft.items.findIndex(i=>i.id===id);const i=s.draft.items[idx];const nowSkipping=el.dataset.skip&&i.status!=='skipped';i.status=el.dataset.complete?(i.status==='completed'?'pending':'completed'):(i.status==='skipped'?'pending':'skipped');if(nowSkipping&&idx===(s.draft.cursor??0))s.draft.cursor=nextCursor(s.draft,idx);}))renderTrainingStep();return;}
  if(el.dataset.replace){const a=replaceItem(state.draft,el.dataset.replace,state.profile);if(!a){toast('没有满足同一目标和器械条件的替代。');return;}if(commit(s=>applyReplacement(s.draft,el.dataset.replace,a))){render();toast('已替换；旧重量、组次和理由已清除。');}return;}
  switch(el.dataset.action){
    case 'account':{
      if(!canLeaveAction())break;
      if(aiState.busy||ingestStarting.size){toast('请先等当前整理或提交结束，再管理账号。');break;}
      if([...document.querySelectorAll('#app form')].some(f=>f.dataset.initial!==JSON.stringify([...new FormData(f)]))){toast('页面输入还未保存，请先保存或刷新确认后再管理账号。');break;}
      location.href='/account.html';break;
    }
    case 'export-media':{if(storageError){toast('当前记录读取异常，请先使用纯文字救援备份。');break;}el.disabled=true;buildMediaBackup(state).then(({text,imageCount,missing})=>{const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`循动含图备份-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast(`已导出 ${imageCount} 张本机图片${missing.length?`；另有 ${missing.length} 张本机已缺失，无法补入`:''}。`);}).catch(e=>toast(e.message)).finally(()=>el.disabled=false);break;}
    case 'free-start':if(state.draft){toast('请先保存或撤下当前训练。');break;}if(commit(s=>s.draft=createStudio({...request,place:request.place||'home'},s.profile,s.assessments)))render();break;
    case 'recognize-training':{
      if(!canIdentify(state.draft))return toast('当前训练不能继续添加动作。');
      const studio=state.draft.studioVersion===1;
      if(studio&&!canLeaveAction())return;
      const position=$('#run-add-form')?.elements.position?.value||'end';
      const planId=state.draft.id;
      openIdentification({position,planId,getState:()=>state,current:()=>!accountLocked&&currentAccountMatches(),
        showModal,ask:askAI,ensureAI,commit,done:()=>{
          if(studio){render();focusStudioCard();}else repaintTrainingAddition();
          toast('已在本次清单中，练完再记实际组次。');
        }});
      break;
    }
    case 'run-add':
      if(!canAddTrainingItem(state.draft))break;
      {const block=liveTrainingBlock(state.draft,state.profile,state.assessments);if(block)toast(block);else showModal('添加动作',trainingAddHTML(state));}
      break;
    case 'training-clips':clipInbox().catch(e=>toast(e.message));break;
    case 'run-add-clip':
      if(canAddTrainingItem(state.draft))clipCaptureDialog(new FormData($('#run-add-form')).get('position'));
      break;
    case 'run-add-custom':{
      const parent=$('#run-add-form'),position=new FormData(parent).get('position');
      showModal('先记个名字',`<form id="run-custom-form" data-plan="${esc(parent.dataset.plan)}"><label>动作名称<input name="name" required maxlength="80"></label><input type="hidden" name="position" value="${esc(position)}"><p class="helper left">按实际练习记录组次。</p><p class="notice error" data-run-add-error hidden></p><button class="primary full" type="submit">添加到本次</button></form>`);
      break;
    }
    case 'studio-custom':if(!canLeaveAction())break;showModal('新建动作',`<form id="studio-custom-form"><label>动作名称<input name="name" required maxlength="80" value="${esc((state.draft?.freeConfig?.search||'').trim().slice(0,80))}" autofocus></label><button class="primary full" type="submit">添加到本次</button></form>`);break;
    case 'studio-upgrade':if(canLeaveAction()&&commit(s=>upgradeStudio(s.draft)))render();break;
    case 'studio-restore':if(state.draft){toast('先处理当前训练，不会覆盖。');break;}if(commit(s=>{s.draft=s.parkedStudioDraft;delete s.parkedStudioDraft;}))render();break;
    case 'close':$('#sheet').close();break;
    case 'generate':generateLocal();break;
    case 'show-planner':
      aiState.plannerOpen=true;render();
      $('#today-settings')?.scrollIntoView({block:'start'});
      break;
    case 'hide-planner':
      aiState.plannerOpen=false;render();window.scrollTo(0,0);
      $('[data-action=show-planner]')?.focus({preventScroll:true});
      break;
    case 'generate-smart':aiState.text=$('#ai-text')?.value||'';if(!aiState.text.trim()&&state.aiPending)commit(s=>s.aiPending=null);if(aiState.ready&&aiState.text.trim()&&(!state.settings?.aiConsent||!aiState.paired)){aiSettings();break;}if(aiState.ready&&state.settings?.aiConsent){if(ensureAI())withBusy(aiPlan,'plan');}else generateLocal();break;
    case 'ai-settings':aiSettings();break;
    case 'ingest-settings':ingestSettingsDialog();break;
    case 'clear-ingest':if(commit(s=>s.settings.ingest=null)){$('#sheet').close();render();toast('已清除这台设备的自动整理访问码。');}break;
    case 'disable-ai':if(commit(s=>s.settings.aiConsent=null)){$('#sheet').close();render();toast('已关闭 AI 数据发送。');}break;
    case 'clear-ai-direct':if(commit(s=>{s.settings.aiDirect=null;if(s.settings.aiConsent?.providerId===aiState.consentId)s.settings.aiConsent=null;})){Object.assign(aiState,{ready:false,mode:null,model:null,provider:'',consentId:null,paired:false,pairingRequired:false});$('#sheet').close();probeAI();render();toast('已清除本设备上的 key。');}break;
    case 'assessment':showModal('新增能力观察',assessmentForm());break;
    case 'ability-intake':if(ensureAI())showModal('整理身体与能力情况',abilityIntakeForm(pendingAbility||{}));break;
    case 'ability-flags-absent':{const m=pendingAbility;if(!m?.pendingFlags)break;$('#sheet').close();abilityIntake({rawText:m.rawText,source:m.source,observedOn:m.observedOn,flagsCleared:[...new Set([...(m.flagsCleared||[]),...m.pendingFlags])]});break;}
    case 'ability-flags-present':referDialog('谢谢你如实说明。这种情况不适合由 App 自行判断，请先咨询医生或康复专业人员；这段内容不会写进能力档案。');break;
    case 'self-check':pendingSelfCheck={index:0,answers:{}};selfCheckStep(0);break;
    case 'self-check-prev':if(pendingSelfCheck)selfCheckStep(Math.max(0,pendingSelfCheck.index-1));break;
    case 'ability-retry':showModal('整理身体与能力情况',abilityIntakeForm(pendingAbility||{}));break;
    case 'confirm-ability-delete':{const id=el.dataset.id;if(commit(s=>{s.assessments=s.assessments.filter(a=>a.id!==id);const used=new Set(s.assessments.flatMap(a=>a.evidenceIds||[]));s.abilityEvidence=(s.abilityEvidence||[]).filter(e=>used.has(e.id));})){$('#sheet').close();render();toast('已删除这条观察。');}break;}
    case 'confirm-knowledge-delete':{const id=el.dataset.id;const topic=state.specialties.find(t=>t.sources.some(x=>x.knowledgeId===id));if(topic){topicsUI.detail(topic.id);toast("这条资料仍在专项中，请先移除关联。");break;}if(commit(s=>deleteKnowledge(s,id))){$('#sheet').close();if(knowledgeDetailId===id)backToKnowledge();else render();toast('已删除这条知识。');}break;}
    case 'save-template':if(state.draft)templateDialog('draft');break;
    case 'confirm-template-delete':{const id=el.dataset.id;if(commit(s=>deleteTemplate(s,id))){$('#sheet').close();render();toast('已删除这套收藏。');}break;}
    case 'confirm-method-delete':{const id=el.dataset.id;if(commit(s=>deleteMethodCard(s,id))){$('#sheet').close();render();toast('已删除这张方法卡。');}break;}
    case 'memories':memories.index();break;
    case 'trends':trends.index();break;
    case 'plan-changes':if(!aiState.busy)showPlanChanges({getState:()=>state,showModal,commit,toast,render});break;
    case 'month-review':{
      if(storageError||!currentAccountMatches()){toast('请先核对当前资料分区。');break;}
      openReviewExport({getState:()=>state,commit,showModal,render,toast,getContext:()=>({
        key:activeStoreKey,guest:!accountScope,name:accountScope?.displayName,sync:cloudSyncStatus,
        available:!accountLocked&&!storageError&&currentAccountMatches()
      })});break;
    }
    case 'import':importDialog();break;
    case 'manual-log':manualLogDialog();break;
    case 'start':{const reason=routineStartReason(state,state.draft)||scenePlanStartReason(state,state.draft)||checkPlanStart(state.draft,state.profile)||abilityBlock(state.assessments);if(reason){toast(reason);break;}if(commit(s=>{s.draft.startedAt=new Date().toISOString();s.draft.cursor=0;}))renderTrainingStep();break;}
    case 'discard':{
      const active=Boolean(state.draft?.startedAt);
      const hasRecords=active&&state.draft.items.some(item=>item.status==='completed');
      const message=hasRecords?'本次组次还没有计入训练记录。放弃退出会删除这些组次。'
        :active?'退出将放弃这次训练草稿。':'取消后会移除这次安排。';
      showModal(active?'退出这次训练？':'取消这次安排？',`
        <p>${message}</p>
        <div class="exit-options">
          <button type="button" class="secondary full exit-continue" data-action="close" autofocus>${active?'返回继续训练':'保留安排'}</button>
          ${hasRecords?'<button type="button" class="primary full" data-action="finish">结束并保存已有记录</button>':''}
          <button type="button" class="secondary full exit-discard" data-action="confirm-discard">${active?'放弃本次记录并退出':'取消安排'}</button>
        </div>`);
      break;
    }
    case 'confirm-discard':if(commit(s=>s.draft=null)){timer=null;paintTimer();rest=null;paintRest();$('#sheet').close();render();window.scrollTo(0,0);}break;
    case 'finish':finishDialog();break;
    case 'delete-recorded-batch':try{updateRecordedBatch(null);}catch(error){toast(error.message);}break;
    case 'delete-recorded-set':try{updateRecordedSet(null);}catch(error){toast(error.message);}break;
    case 'ai-plan':aiState.text=$('#ai-text')?.value||'';if(ensureAI())withBusy(aiPlan,'plan');break;
    case 'generate-offline':$('#sheet').close();generateLocal();break;
    case 'ai-adjust':{const text=$('#ai-adjust-text')?.value.trim();if(!text){toast('先写下想怎么调整。');break;}aiState.adjustText=text;if(ensureAI())withBusy(()=>aiAdjust(text),'adjust');break;}
    case 'ai-log':if(ensureAI())logInputDialog();break;
    case 'ai-log-retry':logInputDialog(pendingLog?.text);break;
    case 'add-knowledge':knowledgeDialog();break;
    case 'capture':captureDialog();break;
    case 'digest':digestCorpus();break;
    case 'add-activity':addActivityDialog(el.dataset.text||'');break;
    case 'activity-manual':activityFormDialog();break;
    case 'confirm-activity-delete':{const id=el.dataset.id;if(commit(s=>deletePersonalActivity(s,id))){$('#sheet').close();render();toast('已删除这个动作。');}break;}
    case 'confirm-topic-delete':{const id=el.dataset.id;if(commit(s=>deleteTopicCard(s,id))){$('#sheet').close();render();toast('已删除这张主题总结。');}break;}
    case 'book':bookDialog();break;
    case 'knowledge-search':if(ensureAI())searchDialog(el.dataset.question||'');break;
    case 'knowledge-ask':askDialog(el.dataset.question||'');break;
    case 'paste-capture':{
      navigator.clipboard?.readText?.().then(text=>{
        const value=String(text||'').trim(),{rawUrl,shareText}=splitSharedText(value);
        const dialog=$('#sheet'),form=dialog.querySelector('#capture-form');if(!form)return;
        form.shareText.value=value;showCaptureDetection();
        toast(rawUrl?'已粘贴，识别到分享链接。':shareText?'已粘贴文字（没有识别到链接）。':'剪贴板是空的。');
      }).catch(()=>toast('无法读取剪贴板，请手动粘贴。'));
      break;
    }
    case 'observation':observationDialog();break;
    case 'export':{let data;try{data=storageError?rawBackupText(localStorage.getItem(activeStoreKey)):JSON.stringify(sanitizeForExport(state),null,2);}catch{toast('本地数据无法解析，不能生成安全的备份。请保留此页面，先不要清除浏览器数据。');break;}try{const url=URL.createObjectURL(new Blob([data||''],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`循动备份-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('已导出当前浏览器的记录。');}catch{toast('当前浏览器无法读取存储，请保留此页面。');}break;}
  }
});
document.addEventListener('change',event=>{
  const input=event.target,form=input.form;
  if(input.type!=='checkbox'||!form)return;
  const selector=form.id==='ai-log-confirm'?'[name^="use_"]:checked':form.id==='activity-intake-form'?'[name^="keep_"]:checked':'';
  if(selector)form.querySelector('[data-review-count]').textContent=`已选 ${form.querySelectorAll(selector).length} 项`;
});
document.addEventListener('change',e=>{if(e.target.matches('[data-reference-mode]')){const mode=['auto','selected','none'].includes(e.target.value)?e.target.value:'auto';if(commit(s=>{s.settings.planningReferences={mode,selectedIds:s.settings.planningReferences?.selectedIds||[]};s.settings.useCorpus=mode!=='none';})){render();toast(mode==='auto'?'会按今天情况自动挑选资料。':mode==='selected'?'本次只参考你勾选的资料。':'这次安排不参考知识库。');}return;}if(e.target.matches('[data-reference-id]')){const id=e.target.dataset.referenceId,on=e.target.checked;if(commit(s=>{const p=s.settings.planningReferences||{mode:'auto',selectedIds:[]},ids=new Set(p.selectedIds||[]);on?ids.add(id):ids.delete(id);s.settings.planningReferences={...p,mode:'selected',selectedIds:[...ids]};s.settings.useCorpus=true;})){render();}else render();return;}if(e.target.id==='method-card'||e.target.id==='method-mode'){const id=$('#method-card')?.value||null,mode=$('#method-mode')?.value||'inspiration';if(commit(s=>s.settings.methodPreference=id?{creatorProfileId:id,mode}:null)){render();toast(id?`下次 AI 安排会按「${state.creatorProfiles.find(p=>p.id===id)?.title}」· ${METHOD_MODES[mode].label}。`:'不按创作者方法安排。');}return;}if(e.target.dataset.activityPlanning){const id=e.target.dataset.activityPlanning,use=e.target.value;try{if(commit(s=>setActivityPlanning(s,id,use))){render();detail(id);toast(use==='allowed'?'之后的安排可以自动选到它了。':'改为仅手动使用。');}}catch(error){e.target.value=state.personalActivities.find(p=>p.id===id)?.planningUse||'manual_only';toast(error.message);}return;}if(e.target.dataset.topicPlanning){const id=e.target.dataset.topicPlanning,on=e.target.checked;if(commit(s=>setTopicPlanning(s,id,on))){render();toast(on?'这张主题总结会参与安排。':'这张主题总结不再参与安排。');}else render();return;}if(e.target.id==='use-corpus'){const on=e.target.checked;if(commit(s=>{s.settings.useCorpus=on;s.settings.planningReferences={mode:on?'auto':'none',selectedIds:s.settings.planningReferences?.selectedIds||[]};}))toast(on?'安排时会参考你的知识库。':'这之后的安排不参考知识库。');return;}if(e.target.matches('[data-ai-organize-model]')){const m=ORGANIZE_MODELS.includes(e.target.value)?e.target.value:null;if(commit(s=>s.settings.aiOrganizeModel=m))toast(m?`整理类任务将使用 ${m}。`:'整理类任务改回和安排用同一个模型。');return;}if(e.target.dataset.methodPlanning){const id=e.target.dataset.methodPlanning,allowed=e.target.checked;if(commit(s=>setMethodPlanning(s,id,allowed))){render();toast(allowed?'已允许这张方法卡参与安排。':'已取消用于安排。');}else render();return;}if(e.target.dataset.abilityUse){const id=e.target.dataset.abilityUse,use=e.target.value,a=state.assessments.find(a=>a.id===id);if(a&&allowedUses(a).includes(use)&&commit(s=>s.assessments.find(a=>a.id===id).recommendationUse=use)){render();toast(use==='gentle_preference'?'已设为温和参考，会参与之后的安排。':'已更新用途。');}else render();return;}if(e.target.id==='focus'){
  request.focus=e.target.value;
  if(request.focus!=='strength')request.targetRegions=[];
  render();
  $('#focus')?.focus({preventScroll:true});
  if(request.focus==='strength')$('#planning-options')?.scrollIntoView({block:'start'});
}
if(e.target.hasAttribute('data-readiness')){
  request.readiness=e.target.value;
  const note=$('.planner .ai-box');
  if(note){
    note.hidden=!aiState.ready&&request.readiness!=='discomfort'&&!aiState.text&&!state.knowledge.some(k=>k.followAlong?.recommend);
    if(request.readiness==='discomfort'){
      $('#ai-text').placeholder='例如，左手腕疼';
      note.scrollIntoView({block:'center'});
    }
  }
  refreshFollowAlong();
}
if(e.target.id==='library-group-switch'){selectLibraryGroup(e.target.value);return;}if(e.target.id==='library-place'){filters.place=e.target.value;filters.visibleCount=LIBRARY_PAGE_SIZE;render();}});
document.addEventListener('input',event=>{
  if(event.target.id!=='studio-superset-search')return;
  const text=event.target.value.trim().toLowerCase();
  for(const row of event.target.form.querySelectorAll('[data-superset-option]'))row.hidden=!row.dataset.supersetOption.includes(text);
});
document.addEventListener('input',e=>{if(e.target.matches?.('#capture-form [name=shareText]'))showCaptureDetection();if(e.target.id==='ai-text'){aiState.text=e.target.value;request.userText=aiState.text;refreshFollowAlong();}if(e.target.id==='activity-search'){
  // Leave the search input in place for IME composition, selection and the soft keyboard.
  filters.search=e.target.value;filters.visibleCount=LIBRARY_PAGE_SIZE;
  $('#library-content').innerHTML=libraryContentHTML(state,filters);
}});
document.addEventListener('change',e=>{if(['training-minutes','training-range'].includes(e.target.id)){const minutes=e.target.id==='training-range'?durationAt(Number(e.target.value),JSON.parse(e.target.dataset.minuteChoices||'[]')):Number(e.target.value);if(!Number.isInteger(minutes)||minutes<10||minutes>120){if(e.target.id==='training-minutes')e.target.value=request.minutes;toast('正式训练请输入 10～120 的整数分钟。');return;}request={...request,minutes,timeMode:'training'};render();}});
document.addEventListener('input',e=>{if(e.target.id==='training-range'){const minutes=durationAt(Number(e.target.value),JSON.parse(e.target.dataset.minuteChoices||'[]'));if(minutes==null)return;request={...request,minutes,timeMode:'training'};$('#training-minutes').value=request.minutes;e.target.setAttribute('aria-valuetext',`${minutes}分钟`);refreshFollowAlong();}});
let plannerDrag=null;
document.addEventListener('pointerdown',e=>{const handle=e.target.closest('[data-planner-drag]');if(!handle||e.button!==0)return;e.preventDefault();plannerDrag={handle,pointerId:e.pointerId};handle.setPointerCapture(e.pointerId);handle.closest('[data-planner-section]').classList.add('is-dragging');});
document.addEventListener('pointermove',e=>{if(!plannerDrag||e.pointerId!==plannerDrag.pointerId)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-planner-section]'),item=plannerDrag.handle.closest('[data-planner-section]');if(!target||target===item||target.parentNode!==item.parentNode)return;const box=target.getBoundingClientRect();target.parentNode.insertBefore(item,e.clientY<box.top+box.height/2?target:target.nextSibling);});
function finishPlannerDrag(e){if(!plannerDrag||e.pointerId!==plannerDrag.pointerId)return;const order=[...document.querySelectorAll('[data-planner-section]')].map(x=>x.dataset.plannerSection);plannerDrag=null;if(e.type!=='pointercancel'&&order.length===2)commit(s=>s.settings.plannerSectionOrder=plannerOrder(order));render();}
document.addEventListener('pointerup',finishPlannerDrag);document.addEventListener('pointercancel',finishPlannerDrag);
document.addEventListener('change',e=>{
  const key=e.target.dataset.freeConfig,roleId=e.target.dataset.freeRole;
  if(!isFreeWorkout(state.draft)||!key&&!roleId)return;
  if(state.draft.studioVersion===1&&key==='sort'){const value=e.target.value;if(!Object.hasOwn(FREE_SORTS,value))return;if(commit(s=>s.draft.freeConfig.sort=value))$('#studio-candidates').innerHTML=studioCandidatesHTML(state);return;}
  try{const value=e.target.value;if(key&&!(key==='region'&&freeRegionLabels[value]||key==='phase'&&['all','warmup','main','cooldown'].includes(value)||key==='sort'&&FREE_SORTS[value]))return;
    if(roleId&&!['warmup','main','cooldown'].includes(value))return;
    if(commit(s=>{if(roleId)s.draft.items.find(i=>i.id===roleId).role=value;else s.draft.freeConfig[key]=value;}))render();
  }catch(error){toast(error.message);}
});
document.addEventListener('change',e=>{if(!e.target.dataset.studioPick)return;try{if(commit(s=>toggleStudioSelection(s.draft,e.target.dataset.studioPick,e.target.checked)))$('#studio-candidates').innerHTML=studioCandidatesHTML(state);else e.target.checked=!e.target.checked;}catch(error){e.target.checked=!e.target.checked;toast(error.message);}});
document.addEventListener('input',e=>{
  if(e.target.id!=='free-search'||!isFreeWorkout(state.draft))return;
  const pos=e.target.selectionStart,value=e.target.value.slice(0,100);
  if(commit(s=>s.draft.freeConfig.search=value)){if(state.draft.studioVersion===1){$('#studio-candidates').innerHTML=studioCandidatesHTML(state);return;}render();const input=$('#free-search');input.focus();input.setSelectionRange(pos,pos);}
});
document.addEventListener('input',e=>{
  if(e.target.id==='run-add-search'&&canAddTrainingItem(state.draft))$('#run-add-results').innerHTML=trainingAddResults(state,e.target.value);
});
document.addEventListener('input',e=>{if(!e.target.closest?.('#ingest-settings-form'))return;const notice=$('#ingest-settings-form [data-ingest-settings-error]');if(notice){notice.hidden=true;notice.textContent='';}});
document.addEventListener('input',event=>{
  if(event.target.matches('#video-log [name="share"]')&&!videoEditor?.edit)updateCombinedShortcut(event.target.form,event.target.value);
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,f=new FormData(form);
  if(form.id==='assistant-scene-target-form'){const value=String(f.get('target')||''),target=value.startsWith('scene:')?{sceneId:value.slice(6)}:value.startsWith('template:')?{templateKey:value.slice(9)}:value==='custom'?{name:String(f.get('newName')||'').trim(),place:String(f.get('newPlace')||'home')}:null;if(!target||target.name===''){toast('请选择场景或填写自定义名称。');return;}openAssistantScene(form.dataset.message,target);return;}
  if(form.id==='assistant-form'){try{await assistant?.draft(String(f.get('text')||''),Boolean(f.get('web')));await assistant?.send(String(f.get('text')||''));}catch(error){toast(error.message);}return;}
  try{
    let ok=false;
    if(form.classList.contains('outline-form')){
      const {outline,signature}=form.closest('[data-outline]').dataset;
      if(commit(s=>saveStructure(s,outline,signature,f.get('form')))){
        $('#sheet').close();render();toast('形式已确认，未改变推荐权限。');
      }
      return;
    }
    if(form.id==='source-feedback-form'){
      const id=form.dataset.knowledge;
      if(commit(s=>saveSourceFeedback(s,id,{...Object.fromEntries(f),id:form.dataset.id||null}))){render();showModal('我的实践与反馈',sourceFeedbackHTML(state,id));toast('反馈已保存，没有增加训练次数。');}return;
    }
    if(form.id==='free-start-form'){
      if(state.draft)throw new Error('已有进行中的训练，请先保存或退出。');
      const plan=createFreeWorkout(Object.fromEntries(f),state.profile,state.assessments);
      if(commit(s=>s.draft=plan)){$('#sheet').close();render();}return;
    }
    if(form.dataset.assistantEditPlan){await assistant?.send(f.get('edit'),{planMessageId:form.dataset.assistantEditPlan});return;}
    if(form.id==='training-clip-form'){
      if(form.dataset.saving)return;
      const button=form.querySelector('[type=submit]'),error=form.querySelector('[data-clip-error]');
      form.dataset.saving='true';button.disabled=true;error.hidden=true;
      const scope=scopeMediaKey(accountScope),file=[f.get('file'),f.get('camera')].find(v=>v?.size);
      try{
        const durationMs=await inspectClip(file);
        if(accountLocked||!currentAccountMatches()||!form.isConnected)return;
        const rows=await listClips(scope);
        if(rows.length>=12||rows.reduce((sum,x)=>sum+x.file.size,0)+file.size>120*1024*1024)throw Error('本机短片空间已满，请在「记录 → 训练短片」删除不需要的视频。');
        const row={scope,id:uid(),date:new Date().toISOString(),planId:form.dataset.plan,name:String(f.get('name')||'').trim().slice(0,80)||'待辨认动作',durationMs,file};
        await writeClip(row);
        if(accountLocked||!currentAccountMatches()||!form.isConnected)return;
        if(f.get('addItem')){
          try{
            if(!commit(s=>{const item=addTrainingItem(s,{planId:row.planId,name:row.name,position:f.get('position')});item.trainingClipId=row.id;}))throw Error('清单没有保存。');
          }catch(e){$('#sheet').close();toast('短片已保存至记录。'+e.message);return;}
          repaintTrainingAddition();
        }else $('#sheet').close();
        toast('短片已留在本机，练后在「训练短片」识别。');
      }catch(e){error.hidden=false;error.textContent=e.message;}
      finally{delete form.dataset.saving;button.disabled=false;}
      return;
    }
    if(form.id==='run-add-form'||form.id==='run-custom-form'){
      const activityId=e.submitter?.value;
      if(form.id==='run-add-form'&&!activityId)return;
      const error=form.querySelector('[data-run-add-error]');
      try{
        if(!commit(s=>addTrainingItem(s,{planId:form.dataset.plan,activityId,name:f.get('name'),position:f.get('position')})))throw Error('本次添加未保存，请检查本机存储后重试。');
        repaintTrainingAddition();
        toast(f.get('position')==='end'?'已加到清单末尾。':'已排到下一项。');
      }catch(e){error.hidden=false;error.textContent=e.message;}
      return;
    }
    if(form.id==='studio-custom-form'){ok=commit(s=>addStudioCustom(s.draft,f.get('name')));if(ok){$('#sheet').close();render();focusStudioCard();}return;}
    if(form.id==='studio-ack-form'){if(!f.get('confirmed'))throw Error('请先确认。');ok=commit(s=>acknowledgeStudioItem(s.draft,form.dataset.item,s.profile,s.assessments));if(ok){$('#sheet').close();render();}return;}
    if(form.id==='ai-consent-form'){
      if(!f.get('consent'))throw new Error('需要你确认发送范围。');
      const res=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:f.get('code')||''})});const data=await res.json();if(!res.ok)throw new Error(data.error||'配对失败');
      aiState.paired=true;ok=commit(s=>s.settings.aiConsent={providerId:aiState.consentId,provider:aiState.provider,model:aiState.model,confirmedAt:new Date().toISOString()});
    }
    if(form.id==='ai-direct-form'){
      if(!f.get('consent'))throw new Error('需要你确认 key 存本设备并同意发送。');
      const base=String(f.get('base')||'').trim().replace(/\/$/,''),model=String(f.get('model')||'').trim(),keyInput=String(f.get('key')||'').trim();
      if(!allowedBase(base))throw new Error('本机直连目前只支持阿里云百炼：https://dashscope.aliyuncs.com/compatible-mode/v1');
      if(!model)throw new Error('请填写模型名。');
      const key=keyInput||directConfig(state)?.key;
      if(!key)throw new Error('请填写 API key。');
      const consentId=directConsentId(base,model);
      ok=commit(s=>{s.settings.aiDirect={base,key,model,consentId};s.settings.aiConsent={providerId:consentId,provider:providerHost(base),model,confirmedAt:new Date().toISOString()};});
      if(ok){applyDirect();$('#sheet').close();render();toast('本机直连已启用，出门也能用 AI。');return;}
    }
    if(form.id==='ingest-settings-form'){
      const notice=form.querySelector('[data-ingest-settings-error]');
      notice.hidden=true;notice.textContent='';
      try{
        if(!f.get('consent'))throw new Error('请先勾选同意项，确认允许向所选云端服务发送分享链接。');
        const next=nextIngestSettings(state,{aliyun:{base:f.get('aliyun_base'),token:f.get('aliyun_token')},cloudflare:{base:f.get('cloudflare_base'),token:f.get('cloudflare_token')},active:f.get('active')});
        ok=commit(s=>s.settings.ingest=next);
        if(!ok)throw new Error('本机没有保存成功，设置未更改。请确认没有其他循动页面同时修改资料后重试。');
        $('#sheet').close();render();toast(`已保存。当前使用：${INGEST_ROUTES[next.active].label}${Object.keys(next.routes).length>1?'（另一条线路也已配置，可随时切换）':''}。`);
      }catch(error){notice.textContent=error.message||'保存失败，请检查地址和访问码。';notice.hidden=false;notice.scrollIntoView({block:'nearest',behavior:'smooth'});}
      return;
    }
    if(form.id==='assessment-form')ok=commit(s=>s.assessments.push(abilityEntry(Object.fromEntries(f))));
    if(form.id==='ability-intake-form'){const rawText=String(f.get('rawText')||'').trim();if(!rawText)throw new Error('先写一点最近的情况。');$('#sheet').close();abilityIntake({rawText,source:f.get('source'),observedOn:f.get('observedOn')});return;}
    if(form.id==='ability-confirm-form'){const drafts=readAbilityConfirm(f);if(!drafts.length){pendingAbility=null;$('#sheet').close();toast('没有勾选任何条目，什么也没保存。');return;}
      const {evidence,assessments}=abilityRecords(drafts,pendingAbility);ok=commit(s=>{s.abilityEvidence=[...(s.abilityEvidence||[]),evidence];s.assessments.push(...assessments);});
      if(ok){pendingAbility=null;$('#sheet').close();render();toast(`已保存 ${assessments.length} 条观察。`);}return;}
    if(form.id==='trial-form'){
      const input={...Object.fromEntries(f),id:form.dataset.idea};
      if(commit(s=>saveTrialIdea(s,form.dataset.knowledge,input))){
        $('#sheet').close();render();toast('已保存用途，未改动训练。');
      }
      return;
    }
    if(form.id==='capture-form'){
      const input={rawUrl:f.get('rawUrl'),sourceTitle:f.get('sourceTitle'),shareText:f.get('shareText'),userNote:f.get('userNote')};
      const oldId=form.dataset.id;
      if(oldId){
        const old=(state.captures||[]).find(c=>c.id===oldId);if(!old)throw new Error('找不到这条分享，请刷新后重试。');
        if(String(input.rawUrl||'').trim()!==old.rawUrl)throw new Error('原始分享链接会保留用于追溯；如需另一条链接，请新建收藏。');
        const draft=captureEntry(input,{...state,captures:state.captures.filter(c=>c.id!==oldId)}).capture;
        ok=commit(s=>{const c=s.captures.find(c=>c.id===oldId);if(c.shareText!==draft.shareText){c.shareTextHistory=[...(c.shareTextHistory||[]),{text:c.shareText,changedAt:new Date().toISOString()}];c.sourceBrief=null;c.cardDraft=null;}Object.assign(c,{shareText:draft.shareText,userNote:draft.userNote,sourceTitle:draft.sourceTitle,updatedAt:new Date().toISOString()});const k=s.knowledge.find(k=>k.id===c.knowledgeId);if(k?.linkOnly&&c.userNote!==old.userNote)Object.assign(k,{text:c.userNote,updatedAt:c.updatedAt});if(k&&k.status==='inbox')Object.assign(k,{title:c.resolvedSource?.title||c.sourceTitle||capturePlatforms[c.platform]+' 分享',sourceTitle:c.resolvedSource?.creatorName||c.sourceTitle||capturePlatforms[c.platform],text:c.transcript?.text?'视频已转成文字，等待 AI 整理成知识卡。':c.shareText?'等待 AI 根据你提供的文字整理。':'已保存链接，待补充文案、字幕或截图中的文字。',updatedAt:new Date().toISOString()});});
      }else{
        const trigger=String(f.get('trialWhen')||'').trim(),note=String(input.userNote||'').trim();
        if(e.submitter?.value==='personal'){
          let id;
          if(commit(s=>{id=savePersonalText(s,{raw:input.shareText,trigger,note,title:input.sourceTitle}).id;})){
            $('#sheet').close();openKnowledge(id);toast('已保留原文，未调用 AI。');
          }
          return;
        }
        const parsed=splitSharedText(input.shareText),url=canonicalCaptureURL(parsed.rawUrl);
        const duplicate=url&&state.captures.find(c=>(c.canonicalUrl||canonicalCaptureURL(c.rawUrl))===url);
        if(duplicate){
          if(trigger||note||f.getAll('savedFor').length){
            if(e.submitter?.value!=='append'){
              const hint=$('#capture-detect');
              hint.textContent='这是已有的收藏。保留原件和旧备注，只补充本次用途。';
              if(!form.querySelector('[value=append]'))hint.insertAdjacentHTML('afterend','<button type="submit" class="secondary" value="append">确认补充到原收藏</button>');
              hint.scrollIntoView({block:'nearest'});return;
            }
            if(commit(s=>addCaptureReason(s,duplicate.id,{trigger,note,uses:f.getAll('savedFor')}))){
              $('#sheet').close();openKnowledge(duplicate.knowledgeId);toast('已补充用途。');
            }
            return;
          }
          $('#sheet').close();openKnowledge(duplicate.knowledgeId);toast('这条链接已经收藏过，已打开原记录。');return;
        }
        if(e.submitter?.value==='append')throw Error('来源有变化，请重新确认。');
        const created=captureEntry(input,state),asVideo=e.submitter?.value==='follow',bookmark=asVideo||e.submitter?.value==='bookmark';
        ok=commit(s=>{
          const aims=f.getAll('savedFor');
          if(aims.length)created.capture.savedFor=aims;
          s.captures.push(created.capture);s.knowledge.push(created.knowledge);
          if(bookmark)saveLinkBookmark(s,created.capture.id);
          if(trigger)saveTrialIdea(s,created.knowledge.id,{trigger,text:note.length<=500?note:trigger});
        });
        if(bookmark&&ok){
          $('#sheet').close();
          if(asVideo){
            openKnowledge(created.knowledge.id);
            showModal('确认跟练资料',followAlongFormHTML(created.knowledge,created.capture));
          }else{render();toast('已保存原链接。');}
          return;
        }
        if(ok)form.dataset.createdCapture=created.capture.id;
      }
      if(ok){const captureId=oldId||form.dataset.createdCapture;$('#sheet').close();render();const capture=state.captures.find(c=>c.id===captureId);if(state.knowledge.some(k=>k.id===capture.knowledgeId&&k.linkOnly)){toast('已保存补充内容。');return;}if(!oldId&&preferVideoIngest(capture)){
          if(ingestConfig(state))startIngest(captureId,false,true);
          else toast('原链接已保存，能在本机搜索。配置自动整理后可读取原片。');
        }else if(captureHasEvidence(capture)&&aiState.ready&&state.settings?.aiConsent)analyzeCapture(captureId,{briefOnly:!oldId&&!capture.book});else toast(captureHasEvidence(capture)?'已保存到收件箱。启用 AI 后可整理成知识卡。':'已保存链接。配置自动视频整理后可一键转写。');}return;
    }
    if(form.id==='scene-form'){
      if(form.dataset.assistantMessage){try{const pending=pendingAssistantScene,m=assistantState.thread?.messages.find(m=>m.id===form.dataset.assistantMessage);if(!pending||pending.messageId!==m?.id)throw Error('对话已变化，请重新核对。');assistantSceneBundle(m);let saved;ok=commit(s=>{saved=confirmAssistantScene(s,pending.review,readSceneForm(f));});if(ok){pendingAssistantScene=null;$('#sheet').close();assistant?.markSceneSaved(m.id,saved).catch(e=>toast('场景已保存；对话标记未能保存：'+e.message));render();}}catch(error){const notice=form.querySelector('.scene-form-error');notice.hidden=false;notice.textContent=error.message;notice.scrollIntoView({block:'nearest'});if(pendingAssistantScene)assistantSceneRefreshButton(form,pendingAssistantScene.review,pendingAssistantScene.messageId);}return;}
      try{const input={...readSceneForm(f),templateKey:form.dataset.template||null};let savedId;ok=commit(s=>{savedId=saveScene(s,input,form.dataset.id||null).id;});if(ok){$('#sheet').close();render();toast('场景已保存；已有今日清单不重排。');if((e.submitter?.dataset.after||form.dataset.after)==='search')actionSearchDialog(savedId);if((e.submitter?.dataset.after||form.dataset.after)==='pool')scenePoolDialog(savedId);}}catch(error){const notice=form.querySelector('.scene-form-error');notice.hidden=false;notice.textContent=error.message;notice.scrollIntoView({block:'nearest'});}return;
    }
    if(form.id==='scene-pool-input'){requestScenePool(form.dataset.scene,String(f.get('question')||'').trim());return;}
    if(form.id==='scene-pool-more'){
      if(!pendingScenePool)throw Error('建议已失效，请重新输入需求。');pendingScenePool.checkedIds=new FormData($('#scene-pool-add')).getAll('keep');const text=String(f.get('question')||'').trim();if(!text)throw Error('请写下补充要求。');requestScenePool(pendingScenePool.sceneId,pendingScenePool.question+'\n补充：'+text,pendingScenePool.suggestions);return;
    }
    if(form.id==='scene-pool-add'){
      if(!pendingScenePool)throw Error('建议已失效，请重新分析。');const scene=sceneById(state,pendingScenePool.sceneId);if(!scene)throw Error('场景已移除。');const ids=e.submitter?.dataset.choice==='preferred'?pendingScenePool.suggestions.filter(x=>x.priority==='preferred'&&!scene.activityIds.includes(x.activityId)).map(x=>x.activityId):f.getAll('keep');
      let added;ok=commit(s=>{added=applyScenePoolSelection(s,pendingScenePool,ids);});if(ok){pendingScenePool.checkedIds=[];render();showModal('动作池已补充',`<p class="notice">已添加${added.length}个动作，固定项和今日清单没有更改。</p>${scenePoolResultsHTML(pendingScenePool,sceneById(state,pendingScenePool.sceneId))}`);}return;
    }
    if(form.id==='scene-ai-form'){
      if(!ensureAI())return;const sceneId=form.dataset.scene,built=buildSceneAIInput(state,sceneId,f.get('text'),currentFollowRequest());$('#sheet').close();
      withBusy(async()=>{const result=await askAI('plan',built.input,x=>validateSceneAI(x,built,state,currentFollowRequest()));if(result.status!=='ok'){showModal('这次需要调整',`<p>${esc(result.reason||result.question)}</p>`);return;}pendingSceneProposal=result.proposal;showModal('核对AI场景安排',sceneProposalHTML(pendingSceneProposal));});return;
    }
    if(form.id==='action-search-form'){
      if(!ensureAI())return;const question=String(f.get('question')||'').trim(),sceneId=form.dataset.scene||'',input=buildActionDiscoveryInput(state,question);if(sceneId&&!sceneById(state,sceneId))throw Error('场景已移除，请重新选择。');
      $('#sheet').close();withBusy(async()=>{try{const r=await askAI('knowledge-search',input,validateSearch,{repair:false});if(r.status==='empty'){showModal('这次没有找到合适来源',`<p>${esc(r.reason)}</p>${actionSearchForm(sceneId,question)}`);return;}pendingActionDiscovery={question,sceneId,points:r.points};showModal('发现的动作来源',actionDiscoveryHTML(pendingActionDiscovery));}catch(error){showModal('搜索未完成，需求已保留',`<p class="notice error">${esc(error.message)}</p>${actionSearchForm(sceneId,question)}`);}});return;
    }
    if(form.id==='action-source-form'){
      const found=pendingActionDiscovery,point=found?.points[Number(form.dataset.point)];if(!point)throw Error('搜索结果已失效，请重新搜索。');
      const web=webActionSource(point,Number(f.get('sourceIndex')),{text:f.get('text'),mode:f.get('mode'),question:found.question}),context={sceneId:found.sceneId||null,webSource:web};
      if(e.submitter?.dataset.method==='manual'){manualWebReview(web,context,String(f.get('name')||''));return;}
      if(!ensureAI())return;const input=webActionIntakeInput(state,web),name=String(f.get('name')||'');$('#sheet').close();withBusy(async()=>{try{const r=await askAI('activity-intake',input,x=>validateActivityIntake(x,input));if(r.status!=='ok'){manualWebReview(web,context,name,r.reason||r.question);return;}openActivityReview({...r,candidates:r.candidates.map(c=>({...c,lowTrust:true}))},context);}catch(error){manualWebReview(web,context,name,`AI未完成：${error.message}。你提供的文字保留，可手动核对。`);}});return;
    }
    if(form.id==='scene-confirm-form'){if(!pendingSceneProposal)throw Error('草案已失效，请重新生成。');const proposal=pendingSceneProposal;ok=commit(s=>confirmSceneDay(s,proposal,f.getAll('keep'),currentFollowRequest()));if(ok){pendingSceneProposal=null;render();showModal('今日场景清单',sceneDayHTML(state,proposal.sceneId));}return;}
    if(form.id==='scene-done-form'){const day=state.sceneDays?.find(d=>d.id===form.dataset.day);ok=commit(s=>confirmSceneItem(s,form.dataset.day,form.dataset.item,{minutes:f.get('minutes'),note:f.get('note'),confirmed:Boolean(f.get('confirmed'))},currentFollowRequest()));if(ok){render();showModal('今日场景清单',sceneDayHTML(state,day.sceneId));toast('已记录真实完成；其他场景不会自动勾选。');}return;}
    if(form.id==='daily-settings-form'){
      const activityIds=f.getAll('activityIds'),targets={};for(const id of activityIds){const value=String(f.get(`target_${id}`)||'').trim();if(value)targets[id]=Number(value);}
      const cfg=validateDaily({version:1,mode:f.get('mode'),place:f.get('place'),activityIds,focusId:activityIds.includes(f.get('focusId'))?f.get('focusId'):null,targets,routineAck:Boolean(f.get('routineAck'))});
      ok=commit(s=>s.dailyPractice=cfg);if(ok){$('#sheet').close();render();toast('日常偏好已保存；没有自动生成完成记录。');}return;
    }
    if(form.id==='daily-done-form'){ok=commit(s=>confirmDaily(s,form.dataset.id,{minutes:f.get('minutes'),note:f.get('note'),confirmed:Boolean(f.get('confirmed'))},new Date(),currentFollowRequest()));if(ok){$('#sheet').close();render();toast('已记录这次实际完成的日常活动。');}return;}
    if(form.id==='follow-along-form'){
      try{
        const input={pace:f.get('pace'),space:f.get('space'),impact:f.get('impact'),practiceMinutes:f.get('practiceMinutes'),how:f.get('how'),allowAssistant:f.has('allowAssistant'),independent:true,trainingGoals:f.getAll('trainingGoals'),contexts:f.getAll('contexts'),
          description:f.get('description'),isFollowAlong:Boolean(f.get('isFollowAlong')),primaryRegions:f.getAll('primaryRegions'),secondaryRegions:f.getAll('secondaryRegions'),places:f.getAll('places'),equipment:f.getAll('equipment'),equipmentKnown:Boolean(f.get('equipmentKnown')),level:f.get('level'),minutes:f.get('minutes'),recommend:Boolean(f.get('recommend'))};
        saveFollowAlong(structuredClone(state),form.dataset.id,input);
        ok=commit(s=>saveFollowAlong(s,form.dataset.id,input));
        if(ok){$('#sheet').close();render();toast('已保存跟练资料；打开原视频不会自动记作完成。');}
        else{const notice=form.querySelector('.follow-form-error');notice.hidden=false;notice.textContent='本机未能保存，输入已保留。请查看提示后重试。';}
      }catch(error){const notice=form.querySelector('.follow-form-error');notice.hidden=false;notice.textContent=error.message;notice.scrollIntoView({block:'nearest'});}
      return;
    }
    if(form.id==='manual-video-summary-form'){
      const captureId=form.dataset.captureId,summary=String(f.get('summary')||'').trim();
      ok=commit(s=>saveManualVideoSummary(s,captureId,{title:f.get('title'),summary,contentType:f.get('contentType'),topics:normalizeTopics(f.get('topics')),useInPlanning:Boolean(f.get('useInPlanning'))}));
      if(ok){$('#sheet').close();render();toast('已保存你的总结，原视频链接仍在知识卡里。');}return;
    }
    if(form.id==='share-batch-picker'){
      const chosen=f.getAll('source');
      if(!chosen.length)throw Error('请至少勾选一项。');
      if(!ensureAI())return;
      $('#sheet').close();await prepareShareBatch(form.dataset.capture,chosen);return;
    }
    if(form.id==='action-goals-form'){
      const {knowledge,activity}=form.dataset;
      if(commit(s=>{
        const k=s.knowledge.find(k=>k.id===knowledge);
        if(!k?.activityIds?.includes(activity))throw Error('动作已解除关联。');
        k.activityTrainingFeatures||={};
        k.activityTrainingFeatures[activity]=readFeatures(f,k.activityTrainingFeatures[activity],'',true);
        k.updatedAt=new Date().toISOString();
      })){$('#sheet').close();render();toast('动作标签已保存。');}
      return;
    }
    if(form.id==='share-features-form'){
      const id=form.dataset.knowledge,k=state.knowledge.find(x=>x.id===id),capture=state.captures.find(x=>x.knowledgeId===id);
      if(!k)throw Error('找不到这条收藏。');
      const features=initialShareFeatures(k,capture,capture?.cardDraft?.sourceBrief||capture?.sourceBrief||k.sourceBrief);
      if(commit(s=>saveShareMetadata(s.knowledge.find(k=>k.id===id),f,features,capture))){$('#sheet').close();render();toast('分类与训练标签已保存。');}
      return;
    }
    if(form.id==='knowledge-confirm-form'){
      if(!pendingKnowledge?.card)throw new Error('整理草稿已失效，请重新整理。');
      const capture=(state.captures||[]).find(c=>c.id===pendingKnowledge.captureId);if(!capture)throw new Error('找不到这条来源，请刷新后重试。');
      const claims=pendingKnowledge.card.claims.flatMap((claim,n)=>f.get(`keep_${n}`)?[{text:String(f.get(`claim_${n}`)||'').trim(),evidenceId:claim.evidenceId,evidenceQuote:claim.evidenceQuote}]:[]);
      if(!claims.length)throw new Error('至少保留一条有来源依据的观点。');
      const activityLinks=pendingKnowledge.card.activityLinks.flatMap((link,n)=>f.get(`linkKeep_${n}`)?[{activityId:String(f.get(`link_${n}`)||''),use:f.get(`linkUse_${n}`)||null,region:f.get(`linkRegion_${n}`)||'',note:f.get(`linkNote_${n}`)||'',evidenceId:link.evidenceId,evidenceQuote:link.evidenceQuote}]:[]);
      const planPoints=(pendingKnowledge.card.planPoints||[]).flatMap((point,n)=>f.get(`planKeep_${n}`)?[{kind:f.get(`planKind_${n}`),text:String(f.get(`planText_${n}`)||'').trim(),evidenceId:point.evidenceId,evidenceQuote:point.evidenceQuote}]:[]);
      const sourceBrief=pendingKnowledge.card.sourceBrief?{...pendingKnowledge.card.sourceBrief,summary:String(f.get('briefSummary')||'').trim()}:null;
      const authorStatements=(pendingKnowledge.card.authorStatements||[]).flatMap((a,n)=>f.get(`authorKeep_${n}`)?[{...a,statement:String(f.get(`authorText_${n}`)||'').trim(),conditions:String(f.get(`authorCondition_${n}`)||'').trim()}]:[]);
      const checked=validateKnowledgeImport({status:'ok',card:{title:f.get('title'),summary:f.get('summary'),topics:normalizeTopics(f.get('topics')),contentType:f.get('contentType'),claims,activityLinks,planPoints,...(sourceBrief?{sourceBrief}:{}),authorStatements}},capture);
      if(!checked.ok)throw new Error(checked.errors.slice(0,2).join('；'));
      if(checked.warnings.length)throw new Error(`${checked.warnings[0]}可以换一个动作，或取消勾选它再保存。`);
      ok=commit(s=>{const k=applyKnowledgeCard(s,pendingKnowledge.captureId,checked.card);k.useInPlanning=Boolean(f.get('useInPlanning'));});
      if(ok){pendingKnowledge=null;$('#sheet').close();render();toast('已保存知识卡；来源文字和依据都保留在本机。');}return;
    }
    if(form.id==='digest-confirm-form'){
      if(!pendingDigest)throw new Error('整理草稿已失效，请重新整理。');
      const topics=pendingDigest.topics.flatMap((t,n)=>f.get(`topic_${n}`)?[{...t,title:String(f.get(`title_${n}`)||'').trim()||t.topic,principles:t.principles.flatMap((p,k)=>f.get(`keep_${n}_${k}`)?[{...p,text:String(f.get(`text_${n}_${k}`)||'').trim()}]:[]).filter(p=>p.text)}]:[]).filter(t=>t.principles.length);
      if(!topics.length){pendingDigest=null;$('#sheet').close();toast('没有勾选任何主题，什么也没保存。');return;}
      // 用户改过文字，按原输入重新校验一遍（来源仍须逐字、不得写医学因果）。
      const checked=validateDigest({status:'ok',topics:topics.map(t=>({...t,principles:t.principles.map(p=>({text:p.text,sources:p.sources.map(x=>({id:x.knowledgeId,quote:x.quote}))}))}))},pendingDigest.input);
      if(!checked.ok)throw new Error(checked.errors.slice(0,2).join('；'));
      ok=commit(s=>applyDigest(s,checked.topics));
      if(ok){pendingDigest=null;$('#sheet').close();render();toast(`已保存 ${topics.length} 张主题总结。`);}return;
    }
    if(form.id==='activity-describe-form'){const text=String(f.get('text')||'').trim();if(!text)throw new Error('先描述一下这个动作。');$('#sheet').close();await openAssistant({label:'添加动作',kind:'add_action'});await assistant?.send(text);return;}
    if(form.id==='activity-form'){
      const id=form.dataset.id,fields=readActivityFields(f,'a_');let saved;
      ok=commit(s=>{saved=id?updatePersonalActivity(s,id,fields):createPersonalActivity(s,fields,{planningUse:f.get('allow')?'allowed':'manual_only'});});
      if(ok){render();detail(saved.id);toast(id?'已保存修改。':`已加入「我的动作」${saved.planningUse==='allowed'?'，之后可以被自动安排':'，默认仅手动使用'}。`);}return;
    }
    if(form.id==='activity-intake-form'){
      if(!pendingActivities)throw new Error('整理结果已失效，请重新提取。');
      if(pendingActivities.batch){await saveShareBatch(form,f,pendingActivities);return;}
      const currentCapture=state.captures.find(c=>c.id===pendingActivities.captureId);
      if(pendingActivities.actionSegment&&(currentCapture?.ingestStatus==='queued'||sourceExtractionSnapshot(currentCapture,pendingActivities.actionSegment)!==pendingActivities.sourceSnapshot)){activityReviewFeedback(form,'来源在核对期间已更新。你的填写仍保留，请回到新来源重新核对，不会混用旧图片。');return;}
      if(form.dataset.saving==='true')return;
      const checked=validateActivityReview(pendingActivities.candidates,f,state);
      if(!checked.ok){activityReviewFeedback(form,checked.errors[0].message,checked.errors[0].field);return;}
      const button=form.querySelector('[type="submit"]');form.dataset.saving='true';button.disabled=true;button.textContent='正在保存…';
      try{
        const {actionSegment,captureId,sceneId,webSource,assistantMessageId,trainingClip}=pendingActivities,saved=[];let thumbnailId=null,knowledgeId=pendingActivities.knowledgeId;
        const sourceCapture=captureId?state.captures.find(x=>x.id===captureId):null,source={kind:actionSegment?.kind||'video_frame',sourceUrl:safeURL(webSource?.url)||safeURL(sourceCapture?.rawUrl)||null,...(webSource?{webSearch:webSource}:{}),startMs:actionSegment?.startMs??null,endMs:actionSegment?.endMs??null};
        if(f.get('keepImage')){
          try{
            const replacement=f.get('replacementImage'),file=replacement instanceof File&&replacement.size?replacement:null;let blob=file,key='';
            if(!blob){
              if(!sourceCapture||!actionSegment?.thumbnail)throw new Error('还没有可保存的图片，可选择本机图片。');
              const imagePost=actionSegment.kind==='image_post';key=`${imagePost?'postimage':'frame'}:${actionSegment.thumbnail.jobId}:${actionSegment.thumbnail.index}`;
              blob=mediaBlobs.get(key)||await(imagePost?readImageEvidence(sourceCapture,actionSegment,state):readActionFrame(sourceCapture,actionSegment,state));rememberMediaBlob(key,blob);
            }
            const id=file?`upload-${uid()}`:`${source.kind==='image_post'?'post':'video'}-${actionSegment.thumbnail.jobId}-${actionSegment.thumbnail.index}`;
            thumbnailId=await saveImage(id,blob);
          }catch(error){throw new Error(`图片未能保存：${error.message}。你的填写仍保留着；可重试、换图，或取消保存配图。`);}
        }
        ok=commit(s=>{if(sceneId&&!sceneById(s,sceneId))throw Error('目标场景已移除；你的填写仍保留，请重新选择场景。');if(webSource)knowledgeId=saveWebActionSource(s,webSource,checked.items).id;for(const c of checked.items){
          saved.push(persistReviewedAction(s,c,{knowledgeId,captureId,actionSegment,source,thumbnailId,original:pendingActivities.candidates[c.index]}));
        }
        if(trainingClip&&f.get('linkTrainingClip')){
          const target=clipLinkTarget(s,trainingClip),activity=saved.length===1&&(activityById(saved[0])||s.personalActivities.find(a=>a.id===saved[0]));
          if(!target||!activity)throw Error('请选择一个动作，且训练记录仍需等待关联。');
          if(target.temporaryActivityId){
            target.originalTemporaryId=target.temporaryActivityId;
            delete target.temporaryActivityId;
          }
          target.activityId=activity.id;
          target.activitySnapshot=structuredClone(activity);
        }
        if(sceneId)addSceneActivities(s,sceneId,saved);if(sourceCapture&&actionSegment){if(sourceExtractionSnapshot(s.captures.find(c=>c.id===captureId),actionSegment)!==pendingActivities.sourceSnapshot)throw Error('来源已变化，请重新核对。');recordSourceExtraction(s,s.captures.find(c=>c.id===captureId),actionSegment,saved,thumbnailId);}});
        if(!ok){activityReviewFeedback(form,$('#toast').textContent||'保存失败，请重试。');return;}
        if(trainingClip)await writeClip({...trainingClip,resolved:saved[0]}).catch(()=>toast('动作已保存，本机短片状态更新失败。'));
        if(trainingClip&&(!form.isConnected||!$('#sheet').open))return;
        pendingActivities=null;if(assistantMessageId)assistant?.markSaved(assistantMessageId,saved).catch(e=>toast(e.message));render();showModal('已保存到动作库',`<div class="activity-review-saved">${icon('check')}<p>已保存 ${saved.length} 个动作${thumbnailId?'及配图':''}${sceneId?'，并加入场景候选池；不会改写今日清单':''}。</p>${saved.map(id=>`<button class="secondary full" data-detail="${esc(id)}">查看「${esc(activityById(id)?.name||'动作')}」 ${icon('arrow')}</button>`).join('')}${sceneId?`<button class="secondary full" data-scene-edit="${esc(sceneId)}">回场景设置固定项与轮换</button>`:''}<button class="text-button" data-issue-at="identify">记录识别问题</button><button class="text-button" data-action="close">完成</button></div>`);
      }catch(error){activityReviewFeedback(form,error.message||'暂时无法保存，请检查填写内容。');}
      finally{if(form.isConnected){form.dataset.saving='false';button.disabled=false;button.innerHTML=`保存勾选的动作 ${icon('check')}`;}}
      return;
    }
    if(form.id==='self-check-form'){if(!pendingSelfCheck)throw new Error('自评已失效，请重新开始。');const t=SELF_CHECK_TASKS.find(x=>x.id===form.dataset.task);pendingSelfCheck.answers[t.id]=t.sided?{left:f.get('left'),right:f.get('right'),discomfort:Boolean(f.get('discomfort')),note:f.get('note')}:{both:f.get('both'),discomfort:Boolean(f.get('discomfort')),note:f.get('note')};selfCheckStep(pendingSelfCheck.index+1);return;}
    if(form.id==='self-check-save'){if(!pendingSelfCheck)throw new Error('自评已失效，请重新开始。');const records=selfCheckRecords(pendingSelfCheck.answers,{observedAt:new Date().toLocaleDateString('en-CA'),gentle:Boolean(f.get('gentle'))});if(!records.length){pendingSelfCheck=null;$('#sheet').close();toast('每一项都跳过了，什么也没保存。');return;}ok=commit(s=>s.assessments.push(...records));if(ok){pendingSelfCheck=null;$('#sheet').close();render();const results=$('#capacity .self-check'),group=results?.closest('.personal-group');if(group){group.open=true;results.scrollIntoView({block:'start'});}toast(`已保存 ${records.length} 项自评。`);}return;}
    if(form.id==='book-form'){
      const created=bookEntry({title:f.get('title'),author:f.get('author'),chapter:f.get('chapter'),excerpt:f.get('excerpt'),note:f.get('note'),topics:f.get('topics')},state);
      const useAI=Boolean(f.get('useAI'))&&aiState.ready&&state.settings?.aiConsent,allow=Boolean(f.get('useInPlanning'));
      ok=commit(s=>{s.captures.push(created.capture);s.knowledge.push(created.knowledge);if(!useAI)saveBookDirect(s,created.capture.id,{topics:created.knowledge.topics,useInPlanning:allow});});
      if(ok){$('#sheet').close();render();if(useAI)analyzeCapture(created.capture.id);else toast('书摘已存入知识库。');}return;
    }
    if(form.id==='search-form'){
      const question=String(f.get('question')||'').trim(),input=buildSearchInput(state,question);$('#sheet').close();toast('正在联网搜索，可能需要十几秒…');
      withBusy(async()=>{const r=await askAI('knowledge-search',input,validateSearch);if(r.status==='empty'){showModal('没有搜到',`<p>${esc(r.reason)}</p><button class="secondary full" data-action="knowledge-search" data-question="${esc(question)}">换个问法</button>`);return;}pendingSearch={question,...r};searchConfirmDialog();});return;
    }
    if(form.id==='search-confirm-form'){
      if(!pendingSearch)throw new Error('搜索结果已失效，请重新搜索。');
      const points=checkEditedPoints(pendingSearch.points.flatMap((p,n)=>f.get(`keep_${n}`)?[{...p,text:String(f.get(`text_${n}`)||'').trim()}]:[]).filter(p=>p.text));
      if(!points.length)throw new Error('至少保留一条要点。');
      const allow=Boolean(f.get('useInPlanning'));
      ok=commit(s=>{const k=saveSearchEntry(s,{question:pendingSearch.question,title:f.get('title'),topics:normalizeTopics(f.get('topics')),points});k.useInPlanning=allow;});
      if(ok){pendingSearch=null;$('#sheet').close();render();toast('已存入知识库，标为「AI 搜索摘要（待核对）」。');}return;
    }
    if(form.id==='knowledge-ask-form'){const q=String(f.get('question')||'').trim();if(!q)throw new Error('先写下你想问的问题。');$('#sheet').close();askKnowledge(q);return;}
    if(form.id==='template-form'){
      const from=form.dataset.from,name=f.get('name');
      const src=from==='session'?state.sessions.find(x=>x.id===form.dataset.id):state.draft;
      if(JSON.stringify(templatePreview(src,from))!==previewedTemplate)throw Error('训练内容已变化，请重新打开核对。');
      if(f.get('target')){
        const preview=form.reviewedVersion;
        if(!preview||preview.templateId!==f.get('target'))throw Error('请重新核对方案。');
        if(commit(s=>confirmRevision(s,preview))){$('#sheet').close();render();toast('新版本已保存，旧版仍可恢复。');}
        return;
      }
      const t=from==='session'?templateFromSession(src,name):templateFromPlan(src,name);
      ok=commit(s=>saveTemplate(s,t));if(ok){$('#sheet').close();render();toast(`已收藏「${t.name}」，以后在今天页一键载入。`);}return;
    }
    if(form.id==='template-rename-form'){const id=form.dataset.id,name=f.get('name');ok=commit(s=>renameTemplate(s,id,name));if(ok){$('#sheet').close();render();toast('已重命名。');}return;}
    if(form.id==='method-confirm-form'){
      if(!pendingMethod?.card)throw new Error('归纳草稿已失效，请重新整理。');
      const principles=pendingMethod.card.principles.flatMap((pr,n)=>f.get(`keep_${n}`)?[{text:String(f.get(`text_${n}`)||'').trim(),sources:pr.sources.map(s=>({cardId:s.knowledgeId,quote:s.quote}))}]:[]);
      if(!principles.length)throw new Error('至少保留一条方法。');
      const activityLinks=pendingMethod.card.activityIds.map((id,n)=>f.get(`link_${n}`)?{activityId:id}:null).filter(Boolean);
      const checked=validateCreatorMethod({status:'ok',card:{title:f.get('title'),summary:f.get('summary'),principles,activityLinks,unknowns:String(f.get('unknowns')||'').split(/\n+/)}},{cards:pendingMethod.cards});
      if(!checked.ok)throw new Error(checked.errors.slice(0,2).join('；'));
      if(checked.warnings.length)throw new Error(checked.warnings[0]);
      ok=commit(s=>applyCreatorMethod(s,pendingMethod.creatorKey,pendingMethod.creatorName,checked.card));
      if(ok){pendingMethod=null;$('#sheet').close();render();toast('已保存创作者方法卡。');}return;
    }
    if(form.id==='import-confirm-form'){if(!importDraft)throw new Error('请重新选择备份。');const result=mergeBackup(state,importDraft.state,Boolean(f.get('profile')));await restoreMediaImages(importDraft.images);ok=commit(s=>Object.assign(s,result.state));if(ok){importDraft=null;toast('已合并 '+result.added+' 条记录及备份中的本机图片。');}}
    if(form.id==='video-log'){saveVideoLog(form,f);return;}
    if(form.id==='manual-log-form'){const {sessions}=logToRecords([{date:f.get('date'),durationMinutes:f.get('minutes')===''?null:Number(f.get('minutes')),effort:null,feedback:f.get('note'),items:[{name:f.get('name').trim(),activityId:null,sets:[],note:f.get('note'),durationMinutes:null,distanceKm:null,confirmed:true}]}],'');ok=commit(s=>{s.sessions.push(...sessions);s.sessions.sort((a,b)=>new Date(a.endedAt)-new Date(b.endedAt));});}
    if(form.id==='series-edit-form'){updateRecordedBatch(readSeriesInput(form));return;}
    if(form.hasAttribute('data-series-form')){saveSeries(form);return;}
    if(form.id==='recorded-set-edit-form'){updateRecordedSet(readRecordedSet(f));return;}
    if(form.id==='studio-superset-form'){
      if(state.draft?.studioVersion!==1||state.draft.pausedForDiscomfort)throw Error('本次训练无法新增组合。');
      if(commit(s=>addStudioSuperset(s.draft,form.dataset.item,f.getAll('paired'),s.profile,s.assessments))){repaintTrainingAddition();focusStudioCard();}
      return;
    }
    if(form.hasAttribute('data-set-form')){
      if(f.get('loadKg')&&!f.get('loadBasis')){
        const field=form.elements.namedItem('loadBasis');field.focus();
        throw Error('首次记重量，请选择口径。也可以选“不清楚”。');
      }
      recordSet(form.dataset.item,readRecordedSet(f),{inSheet:$('#sheet').open});
      return;
    }
    if(form.id==='ai-clarify-form'){const answer=f.get('answer').trim();if(!answer)throw new Error('写一点回答再继续。');$('#sheet').close();
      if(form.dataset.next==='ability'){abilityIntake({...pendingAbility,rawText:`${pendingAbility.rawText}\n补充：${answer}`});}
      else if(form.dataset.next==='adjust'){const text=aiState.adjustText||'';withBusy(()=>aiAdjust(`${text}\n补充：${answer}`),'adjust');}
      else{aiState.text=[aiState.text.trim(),answer].filter(Boolean).join('\n补充：');withBusy(aiPlan,'plan');}return;}
    if(form.id==='ai-log-form'){const text=f.get('text').trim();if(!text)throw new Error('先粘贴要整理的记录。');const button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='AI 正在整理…';
      withBusy(async()=>{try{const r=await askAI('log',buildLogInput(state,text),x=>validateLog(x,text));if(r.status==='clarify'){showModal('再确认一下',`<p>${esc(r.question)}</p><button class="secondary" data-action="ai-log-retry">回到原文修改</button>`);pendingLog={text,drafts:[],unparsed:[]};return;}pendingLog={text,...r};logConfirmDialog();}finally{button.disabled=false;button.textContent='开始整理';}});return;}
    if(form.id==='ai-log-confirm'){if(state.sessions.some(s=>pendingLog?.text&&s.rawText===pendingLog.text))throw new Error('这段原文已经导入过，请到训练记录中修改，避免重复入账。');const drafts=readLogConfirm(f);if(!drafts.length)throw new Error('至少保留一个动作。');const {sessions,observations}=logToRecords(drafts,pendingLog.text);
      ok=commit(s=>{s.sessions.push(...sessions);s.sessions.sort((a,b)=>new Date(a.endedAt)-new Date(b.endedAt));s.observations.push(...observations);s.observations.sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));});
      if(ok){pendingLog=null;$('#sheet').close();navigate('records');toast(`已保存 ${sessions.length} 次训练${observations.length?`和 ${observations.length} 条身体随记`:''}。`);}return;}
    if(form.id==='today-equipment-form'){
      const equipment=f.getAll('equipment');
      if(equipment.some(id=>!Object.hasOwn(equipmentLabels,id)))throw Error('请选择有效的器械。');
      if(f.has('remember')&&!commit(s=>{s.profile.equipment=equipment;s.profile.updatedAt=new Date().toISOString();}))return;
      request.equipment=equipment;returnToPlanner();return;
    }
    if(form.id==='profile-form'){ok=commit(s=>Object.assign(s.profile,{name:f.get('name').trim(),focus:f.get('focus'),experience:f.get('experience'),ageRange:f.get('ageRange'),preferredSports:f.get('preferredSports').trim(),sleepHours:f.get('sleepHours')===''?null:Number(f.get('sleepHours')),sittingHours:f.get('sittingHours')===''?null:Number(f.get('sittingHours')),goalText:f.get('goalText').trim(),bodyNotes:f.get('bodyNotes').trim(),equipment:f.getAll('equipment'),skipWarmup:Boolean(f.get('skipWarmup')),updatedAt:new Date().toISOString()}));if(ok){request.focus=state.profile.focus;render();toast('身体档案与器械设置已保存。');}return;}
    if(form.id==='use-form'){const act=form.dataset.activity;ok=commit(s=>addManualUse(s,act,{use:f.get('use'),region:f.get('region'),note:f.get('note')}));if(ok){detail(act);toast('已记下这个用途，安排训练时会参考。');}return;}
    if(form.id==='note-form'){ok=commit(s=>updateNote(s,form.dataset.activity,f.get('text').trim()));if(ok){detail(form.dataset.activity);render();toast('心得已保存，下次练习时会显示。');}return;}
    if(form.id==='finish-form'){
      const p=state.draft;if(!p)throw new Error('这次训练已经保存。');const itemFeedback=Object.fromEntries(p.items.map(i=>[i.id,f.get(`item_${i.id}`)||'']));const session=finishSession(p,{actualMinutes:f.get('actualMinutes'),...(f.has('actualPlace')?{actualPlace:f.get('actualPlace')}:{}),effort:f.get('effort'),feedback:f.get('feedback'),itemFeedback});
      for(const i of session.items){const text=f.get(`sets_${i.id}`);if(i.status==='completed'&&text?.trim()&&text!==setsText(i.actualSetDetails||[])){const parsed=parseSetsText(text);const old=i.actualSetDetails||[];Object.assign(i,setSummary(parsed.map((x,n)=>({...((parsed.length===i.actualSetDetails?.length)?i.actualSetDetails[n]:{}),...x,loadBasis:old[n]?.loadBasis||'unknown',feeling:old[n]?.feeling||'',...(old[n]?.phase?{phase:old[n].phase}:{})}))));}}
      ok=commit(s=>{if(s.sessions.some(x=>x.id===session.id))throw new Error('这次训练已经保存。');applySceneSession(s,session);applyTrialFeedback(s,session,Object.fromEntries(session.items.map(i=>[i.id,f.get('trial_'+i.id)])));s.sessions.push(session);if(p.templateId)markTemplateUsed(s,p.templateId);s.draft=null;for(const i of p.items){if(i.activityId&&f.get(`pin_${i.id}`)&&itemFeedback[i.id].trim()){const old=s.notes.find(n=>n.activityId===i.activityId)?.text;updateNote(s,i.activityId,[old,itemFeedback[i.id].trim()].filter(Boolean).join('\n'));}}});if(ok){delete request.equipment;aiState.plannerOpen=false;timer=null;paintTimer();rest=null;paintRest();$('#sheet').close();navigate('records');toast('本次训练已记录。');}return;
    }
    if(form.id==='knowledge-form'){
      const url=f.get('url').trim();if(url&&!safeURL(url))throw new Error('请填写 http 或 https 链接。');if(!f.get('title').trim())throw new Error('请填写收藏标题。');
      ok=commit(s=>{const existing=s.knowledge.find(k=>k.id===form.dataset.id);const planPoints=(existing?.planPoints||[]).flatMap((p,n)=>f.get(`planKeep_${n}`)?[{...p,kind:f.get(`planKind_${n}`),text:String(f.get(`planText_${n}`)||'').trim()}]:[]).filter(p=>p.text);if(existing?.linkOnly){Object.assign(existing,{title:f.get('title').trim(),url,text:f.get('text').trim(),sourceTitle:f.get('sourceTitle').trim(),topics:normalizeTopics(f.get('topics')),updatedAt:new Date().toISOString()});return;}const k={useInPlanning:Boolean(f.get('useInPlanning')),title:f.get('title').trim(),url,text:f.get('text').trim(),sourceTitle:f.get('sourceTitle').trim(),activityIds:f.get('activityId')?[f.get('activityId')]:[],topics:normalizeTopics(f.get('topics')),contentType:CONTENT_TYPES[f.get('contentType')]?f.get('contentType'):null,planPoints,updatedAt:new Date().toISOString()};if(existing)Object.assign(existing,k);else s.knowledge.push({...k,id:uid(),status:'inbox',sourceKind:'self',createdAt:new Date().toISOString()});});
    }
    if(form.id==='observation-form'){if(!f.get('text').trim())throw new Error('写一点当前感受再保存。');ok=commit(s=>s.observations.push({id:uid(),text:f.get('text').trim(),source:'self_report',createdAt:new Date().toISOString()}));}
    if(form.id==='session-form'){
      const existing=state.sessions.find(s=>s.id===form.dataset.id);
      const edits=existing.items.map(i=>{
        if(i.followRecord){
          if(i.status!=='completed')return {id:i.id};
          return readFollowFields(f,i.id,i.followRecord,'video_'+i.id+'_',existing.items.length===1?f.get("actualMinutes"):undefined);
        }
        const text=f.get('sets_'+i.id),feedback=String(f.get('note_'+i.id)||'').trim();if(text===setsText(i.actualSetDetails||[]))return {id:i.id,feedback};const parsed=parseSetsText(text);return {id:i.id,feedback,...setSummary(parsed.map((x,n)=>({...((parsed.length===i.actualSetDetails?.length)?i.actualSetDetails[n]:{}),...x,loadBasis:i.actualSetDetails?.[n]?.loadBasis||'unknown',feeling:i.actualSetDetails?.[n]?.feeling||'',...(i.actualSetDetails?.[n]?.phase?{phase:i.actualSetDetails[n].phase}:{})})))};});
      const items=existing.items.map((item,n)=>({...item,...edits[n]}));
      const validated=finishSession({...existing.planSnapshot,items},{
        actualMinutes:f.get('actualMinutes'),actualPlace:f.get('actualPlace'),effort:f.get('effort'),feedback:f.get('feedback')
      });
      ok=commit(s=>{
        const x=s.sessions.find(s=>s.id===form.dataset.id);
        x.editHistory=[...(x.editHistory||[]),{editedAt:new Date().toISOString(),actualMinutes:x.actualMinutes,
          effort:x.effort,feedback:x.feedback,items:x.items}];
        Object.assign(x,{items,actualMinutes:validated.actualMinutes,actualPlace:validated.actualPlace,
          effort:validated.effort,feedback:validated.feedback,updatedAt:new Date().toISOString()});
      });
    }
    if(ok){$('#sheet').close();render();toast('已保存。');}
  }catch(error){
    if(form.closest('.form-sheet')){
      showFormError(form,error.message||'请核对填写的内容。');return;
    }
    toast(error.message||'暂时无法保存，请检查填写内容。');
  }
});
setInterval(()=>{if(accountLocked)return;if($('#elapsed')&&state.draft?.startedAt)$('#elapsed').textContent=elapsedText(state.draft.startedAt).replace(' 已经过','');paintDwell();if(rest){if(Date.now()>=rest.endsAt){rest=null;paintRest();}else{const t=$('#rest .rest-time');if(t)t.textContent=fmtSec(restRemain());}}
  if(timer){if(document.hidden){pauseTimer();return;}if(timer.phase==='ready'){if(Date.now()>=timer.readyEndsAt)timerToWork();else paintTimer();}else if(timer.phase==='paused')paintTimer();else if(timer.workEndsAt&&Date.now()>=timer.workEndsAt)stopTimer(true);else paintTimer();}},1000);
setInterval(()=>{if(!accountLocked&&anyIngestConfigured(state))for(const c of state.captures||[])if(c.ingestStatus==='queued')pollIngest(c.id);},5000);
render();
paintTimer();
if(page==='assistant')initAssistant();
document.addEventListener('visibilitychange',()=>{paintDwell();if(document.hidden)pauseTimer();});
window.addEventListener('pagehide',()=>{assistant?.stop();cloudSync?.stop();clearInterval(cloudSyncTimer);clearTimeout(cloudSyncDebounce);dwellClock=updateViewDwell(dwellClock,dwellClock?.key,false);pauseTimer();});
aiProbePromise=probeAI();
startAccountSync();
if('serviceWorker' in navigator && window.isSecureContext && location.protocol.startsWith('http')){
  navigator.serviceWorker.register('/sw.js').then(()=>Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(()=>resolve(null),12000))])).then(reg=>new Promise(resolve=>{
    const channel=new MessageChannel(),timeout=setTimeout(()=>resolve(false),5000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(Boolean(e.data?.ready));};
    if(reg.active)reg.active.postMessage({type:'OFFLINE_STATUS'},[channel.port2]);else{clearTimeout(timeout);resolve(false);}
  })).then(ready=>showOfflineStatus(ready?'离线文件已准备好：本地安排与记录可离线使用，AI 需要联网。':'离线文件尚未准备完整。请联网重新打开页面后再试。'))
    .catch(()=>showOfflineStatus('离线缓存未启用，请保持联网。'));
}
document.addEventListener('toggle',e=>{if(e.target.isConnected&&e.target.matches?.('.library-advanced'))filters.expanded=e.target.open;if(e.target.isConnected&&e.target.id==='planning-options')aiState.optionsOpen=e.target.open;if(e.target.matches?.('.douyin-image-evidence[open],.live-photo-videos[open],.image-reference[open],.follow-supporting[open]'))hydrateImages(e.target);},true);
document.addEventListener('change',event=>{
  const el=event.target,form=el.closest('#activity-intake-form');if(!form)return;
  if(el.hasAttribute('data-review-mode')){
    const index=el.dataset.reviewMode,mode=el.value;
    form.querySelector(`[data-review-match="${index}"]`).hidden=mode==='new';
    form.querySelector(`[data-review-existing="${index}"]`).hidden=mode!=='existing';
    form.querySelector(`[data-review-draft="${index}"]`).hidden=mode==='existing';
    form.querySelector('[data-review-status]').hidden=true;
  }
  if(el.name==='replacementImage'&&el.files?.length){const keep=form.querySelector('[name="keepImage"]');if(keep)keep.checked=true;}
});
document.addEventListener('input',event=>{
  const el=event.target;if(!el.hasAttribute('data-review-search'))return;
  const select=el.closest('form')?.querySelector(`[name="match_${el.dataset.reviewSearch}"]`);if(!select)return;
  const query=el.value.trim().toLowerCase();for(const option of select.options)option.hidden=Boolean(query&&option.value&&!option.selected&&!option.dataset.search?.includes(query));
});
document.addEventListener('change',async e=>{if(e.target.id!=='backup-file')return;importDraft=null;const preview=$('#import-preview');if(preview)preview.textContent='';try{const file=e.target.files[0];if(!file)return;if(file.size>MAX_MEDIA_BACKUP_BYTES)throw new Error('请使用 75 MB 以内的含图备份；纯文字仍限 5 MB。');const parsed=parseMediaBackup(await file.text());importDraft=parsed;preview.innerHTML=`<p>备份含 ${parsed.state.sessions.length} 次训练、${parsed.state.notes.length} 条心得、${parsed.state.assessments.length} 条能力观察、${parsed.images.length} 张图片文件。</p><p class="small muted">纯文字 JSON 不含图片；图片文件会在你确认后写入本机，不覆盖同 ID 的已有图片。</p><form id="import-confirm-form"><label class="checkbox-line"><input type="checkbox" name="profile">同时更新个人档案与日常偏好（整套功法需重新确认）</label><button class="primary" type="submit">确认合并</button></form>`;}catch(err){toast(err.message);}});

document.addEventListener('change',event=>{const el=event.target;if(el.matches('[data-batch-all]'))for(const box of el.form.querySelectorAll('[name=source]'))box.checked=el.checked;else if(el.matches('#share-batch-picker [name=source]')){const all=el.form.querySelector('[data-batch-all]'),boxes=[...el.form.querySelectorAll('[name=source]')];all.checked=boxes.every(b=>b.checked);all.indeterminate=!all.checked&&boxes.some(b=>b.checked);}});
