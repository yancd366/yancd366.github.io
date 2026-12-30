import {sourceOutline} from './source-outline.js';
import {routineOptions} from './routine-links.js';
import {versionInfo} from './template-history.js';
import {decisionHTML} from './plan-adjustment-ui.js';
import {matchLabel} from './activity-matching.js';
import {personalIdeasHTML} from './combined-intake-view.js';
import {topicInvitation} from './specialty-ui.js';
import {trialHTML} from './trial-cue.js';
import {materialLabel} from './collection-search.js';
import {rankedVideos} from './video-options.js';
import {packButton} from './pack-ui.js';

import {followSummary} from './follow-record-view.js';
import {sourceReviewGroups,shareFeatureDisplay} from './share-review.js';
import {knowledgeImageSections} from './knowledge-image-view.js';
import { activities, goals, places, equipmentLabels, bodyRegions, regionLabel, systems, tiers, phases } from './catalog.js';
export {libraryHTML} from './library-browser-view.js';
import { canAddTrainingItem } from './training-add.js';
import { activityName,capacityHTML,privacyHTML,recordedSetsHTML,exerciseLogForm,timedCard } from './experience.js';
import { weightReference,isTimed,setsText,recordedSetGroups } from './training.js';
import {agendaTitle,agendaStart,agendaLinks} from './agenda.js';
import { safeURL } from './domain.js';
import { creatorGroups } from './creators.js';
import { pendingDigest } from './digest.js';
import { METHOD_MODES, plannableMethodCards } from './method-plan.js';
import { entryKind, entryTrust, lowTrust, SOURCE_KINDS, TRUST_LEVELS, normalizeTopics, corpusTopics, storageUsage, corpusEntries } from './corpus.js';
import { PLAN_POINT_KINDS } from './knowledge.js';
import { esc, icon, badge, dateText, empty, elapsedText, choiceGroup } from './ui.js';
import {freeWorkoutHTML} from './free-training-view.js';
import {activityMediaHTML} from './activity-media.js';
import {knowledgePresentation,cleanKnowledgeTitle,knowledgeExcerpt,knowledgeAddedDate,newestKnowledgeFirst,SHARE_USES,shareUses,primaryShareUse} from './knowledge-presentation.js';
import {previewDaysFor} from './media-policy.js';
import {notebookReadModel,notebookPointsHTML,notebookSummaryHTML,sourceQuoteHTML} from './knowledge-notebook.js';
import {sourceBriefHTML,authorStatementsHTML} from './source-brief.js';
import {followAlongRecommendationsHTML,followAlongDetailHTML,followAlongDuration,durationLabel} from './follow-along.js';
import {plannerPanelsHTML} from './planner-layout.js';
import {dailyHTML} from './daily-practice.js';
import {needsVisualReview} from './source-quality.js';
import {sourceTileHTML,sourcePointsHTML,sourceExtractionState} from './source-extractions.js';
import {scenesHTML} from './scene-views.js';
import {durationChoices} from './training-duration.js';
export const routes = { today:'今天', records:'训练记录', library:'动作库', knowledge:'知识库', body:'我的' };
const getActivity = id => activities.find(a => a.id === id);
const getNote = (s,id) => s.notes.find(n => n.activityId === id)?.text;
export function activityVideoLinksHTML(s,activityId,activity=getActivity(activityId)){
  const media=activityMediaHTML(s,activityId,activity);
  const rows=[];
  const add=(url,title,startMs=null,endMs=null,web=false)=>{const safe=safeURL(url);if(!safe)return;const key=`${safe}|${startMs??''}|${endMs??''}`;if(!rows.some(x=>x.key===key))rows.push({key,url:safe,title,startMs,endMs,web});};
  if(activity?.source?.sourceUrl)add(activity.source.sourceUrl,'学习来源',activity.source.startMs,activity.source.endMs,Boolean(activity.source.webSearch));
  for(const k of s.knowledge||[]){const link=(k.activityLinks||[]).find(x=>x.activityId===activityId);if(!(k.activityIds||[]).includes(activityId)&&!link)continue;const capture=(s.captures||[]).find(c=>c.knowledgeId===k.id);add(capture?.rawUrl||k.url,k.title,link?.startMs,link?.endMs,k.sourceKind==='web_search');}
  if(!rows.length)return media;
  const time=ms=>ms==null?'':`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  return media+`<div class="activity-video-links"><span class="small muted">练习参考（来源需自行核对）</span>${rows.map(x=>`<a class="text-button" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">打开${esc(x.web?'网页来源':x.title==='学习来源'?'学习来源视频':'来源视频')}${x.startMs!=null?` · ${time(x.startMs)}${x.endMs!=null?`–${time(x.endMs)}`:''}`:''} ${icon('arrow')}</a>`).join('')}</div>`;
}
const heading = (eyebrow,title,sub,aside='') => `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}<span class="orange">。</span></h1><p>${sub}</p></div>${aside}</div>`;
export function shell(page,state,content,error=false) {
  const nav=(mobile=false)=>Object.entries(mobile?{today:'今天',knowledge:'资料库',records:'记录',body:'我的'}:{today:'今天',knowledge:'资料库',library:'动作库',records:'训练记录',body:'我的'}).map(([id,label])=>{
    const on=page===id||id==='knowledge'&&(['trials','topics'].includes(page)||mobile&&page==='library');
    return '<button class="nav-item '+(on?'active':'')+'" data-nav="'+id+'" '+(on?'aria-current="page"':'')+'>'+icon(id)+'<span>'+label+'</span></button>';
  }).join('');
  return `<aside class="sidebar"><a class="brand" href="#today"><img src="/icon.svg" alt=""/><span>循动<small>MOVE WITH YOUR LIFE</small></span></a><div class="nav-caption">我的运动空间</div><nav aria-label="主要导航">${nav()}</nav><div class="sidebar-bottom"><div class="local-indicator">${icon('bookmark')}<div>你的私人练习簿<small>优先存到本机</small></div></div><button class="text-button" data-action="export">${icon('download')} 导出我的记录</button><div class="version">账号管理在「我的」</div></div></aside>
  <main><header class="topbar">${page==='today'&&!state.draft?agendaTitle():`<span class="breadcrumb">${page==='today'&&state.draft?(state.draft.topicSnapshot?'专项训练':state.draft.source==='free'?'自由训练':state.draft.startedAt?'训练中':'本次安排'):(page==='trials'?'待试清单':routes[page])||'循动助手'}</span><span class="topdate">${new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})}</span>`}<button class="assistant-launch" data-action="assistant-open">${icon('spark')} 问循动</button>${page==='today'&&!state.draft?'':`<button class="avatar" data-nav="body" aria-label="打开我的身体档案">${esc(state.profile.name.slice(0,1)||'我')}</button>`}</header><div class="content">${error?'<div class="notice error">本地记录读取异常。已暂停保存，原始数据未被覆盖。</div>':''}${content}</div></main><nav class="bottom-nav" aria-label="手机导航">${nav(true)}</nav>`;
}
export function todayHTML(s,r,ai={}) {
  if(s.draft?.source==='free')return `${s.draft.studioVersion===1?'':heading('CHOOSE · TRAIN · RECORD','自由训练','不必先排计划，自己挑动作、逐组记录。')+'<button class="secondary full" data-action="studio-upgrade">切换紧凑记录台（保留已记组次）</button>'}${freeWorkoutHTML(s,activityVideoLinksHTML)}<div id="follow-along-slot" class="follow-along-slot">${!s.draft.startedAt&&s.draft.studioVersion!==1?followAlongRecommendationsHTML(s,{...s.draft.request,minutes:null,targetRegions:s.draft.freeConfig.region==='all'?[]:[s.draft.freeConfig.region]}):''}</div>`;
  if(s.draft?.startedAt)return runningHTML(s);
  const videoRequest=s.draft?.request||{...r,userText:ai.text||r.userText||''};
  const matches=rankedVideos(s,videoRequest,s.draft?.videoPicks);
  const trial=trialHTML(s,videoRequest);
  const slot='<div id="trial-slot">'+trial+'</div>';
  const videos='<div id="follow-along-slot" class="follow-along-slot">'+followAlongRecommendationsHTML(s,videoRequest,matches)+'</div>';
  if(s.draft)return `<div class="today-grid">
    <div class="primary-column">${planHTML(s,ai)}${slot}${videos}</div>
    <aside class="right-column">
      <div id="daily-slot">${dailyHTML(s,videoRequest)}</div>
      <div id="scenes-slot">${scenesHTML(s)}</div>
    </aside>
  </div>`;
  const note=s.notes.at(-1);
  return `<div class="today-grid agenda-home">
    <div class="primary-column">
      ${s.parkedStudioDraft?'<button class="secondary full" data-action="studio-restore">继续未完成的自由训练</button>':''}
      ${agendaStart(s)}
      ${slot}
      ${plannerHTML(s,r,ai)}
      ${agendaLinks(s,{trial:Boolean(trial)})}
      ${videos}
    </div>
    <aside class="right-column">
      <div id="scenes-slot">${scenesHTML(s)}</div>
      ${savedPlansHTML(s)}
      <details class="scene-legacy"><summary>其他短练与日常关注</summary>
        <div class="scene-legacy-shortcuts"><button class="secondary" data-preset="mobility">舒展身体 · 10 分钟</button><button class="secondary" data-preset="recovery">慢下来 · 5 分钟</button></div>
        <div id="daily-slot">${dailyHTML(s,videoRequest)}</div>
      </details>
      <div class="agenda-more">
        <button class="text-button" data-action="observation">${icon('plus')} 记身体感受</button>
        ${note?`<button class="text-button" data-detail="${esc(note.activityId)}">上次心得 ${icon('arrow')}</button>`:`<button class="text-button" data-nav="library">打开动作库 ${icon('arrow')}</button>`}
      </div>
    </aside>
  </div>`;
}
// 我收藏的训练：点「载入」会用今天的状态重新检查，再生成一份可调整的安排。
function templateDuration(t){
  return t.items.some(i=>!i.activityId&&i.customName)?'自由记录':t.request.minutes+' 分钟';
}
function savedPlansHTML(s) {
  const rows=s.savedPlans||[];if(!rows.length)return '';
  return `<section class="section saved-plans"><div class="section-heading"><h2>我收藏的训练</h2><span>载入时按今天的状态重新检查</span></div>${[...rows].reverse().map(t=>`<div class="saved-plan card"><div class="saved-plan-main"><strong>${esc(t.name)}</strong><span class="small muted">${t.items.length} 个动作 · ${templateDuration(t)} · ${places[t.request.place]||''}${t.useCount?` · 练过 ${t.useCount} 次，上次 ${dateText(t.lastUsedAt)}`:''}</span></div><div class="saved-plan-actions"><button class="primary" data-load-template="${esc(t.id)}">载入 ${icon('arrow')}</button>${versionInfo(t)}<button class="text-button" data-rename-template="${esc(t.id)}">重命名</button><button class="text-button" data-delete-template="${esc(t.id)}">删除</button></div></div>`).join('')}</section>`;
}
function planFocus(request) {
  return request.focus==='strength' && request.targetRegions?.length ? `力量 · ${regionLabel(request.targetRegions)}` : goals[request.focus];
}
function strengthSelector(r) {
  const selected=r.targetRegions||[];
  const choice=([id,region])=>`<button type="button" class="region-choice ${selected.includes(id)?'selected':''}" data-region="${id}" aria-pressed="${selected.includes(id)}"><span>${region.label}</span>${selected.includes(id)?icon('check'):''}</button>`;
  return `<fieldset class="strength-selector"><legend>今天想练哪些部位？<span>可多选</span></legend><button type="button" class="region-all ${selected.length?'':'selected'}" data-region="all" aria-pressed="${!selected.length}">${icon('today')} 全身均衡，帮我安排${!selected.length?icon('check'):''}</button><div class="region-grid" role="group" aria-label="常用训练部位">${Object.entries(bodyRegions).filter(([,v])=>v.common).map(choice).join('')}</div><details id="region-more" ${selected.some(id=>!bodyRegions[id]?.common)?'open':''}><summary>更多部位<span>前臂、足踝、颈部</span></summary><div class="region-extra" role="group" aria-label="更多训练部位">${Object.entries(bodyRegions).filter(([,v])=>!v.common).map(choice).join('')}</div></details><p class="region-hint">${selected.length?selected.map(id=>`${bodyRegions[id].label}：${bodyRegions[id].detail}`).join('；'):'不确定就保留全身均衡；有重点时，先选 1～2 项即可。'}</p>${selected.includes('neck')?'<p class="region-caution">颈部目前没有可自动推荐的力量动作，系统会保留这一内容缺口。</p>':''}</fieldset>`;
}
function methodReportHTML(p) {
  if(p.methodHint)return `<div class="method-report muted">已选「${esc(p.methodHint.title)}」· ${esc(p.methodHint.modeLabel)}，但这次是本地规则安排，没有按方法编排。想按方法安排，请用「给我安排」并启用 AI。</div>`;
  if(!p.methodReport)return '';
  const r=p.methodReport,m=p.methodPreference;
  return `<div class="method-report"><strong>按「${esc(m.title)}」· ${esc(m.modeLabel)}</strong>${r.adopted.length?`<p><span>采用了</span>${r.adopted.map(esc).join('；')}</p>`:''}${r.skipped.length?`<p><span>没采用</span>${r.skipped.map(x=>`${esc(x.text)}（${esc(x.reason)}）`).join('；')}</p>`:''}${r.filledByDefault?`<p><span>常规补齐</span>${esc(r.filledByDefault)}</p>`:''}</div>`;
}
function regionCoverageHTML(plan) {
  if(!plan.regionCoverage?.length)return '';
  const included=plan.regionCoverage.filter(x=>x.status==='included').map(x=>x.id);
  const missing=plan.regionCoverage.filter(x=>x.status==='unavailable').map(x=>x.id);
  const limited=plan.regionCoverage.filter(x=>x.status==='time_limited').map(x=>x.id);
  return `<div class="region-coverage"><p>本次主要训练：${regionLabel(included)||'暂无'}</p>${missing.length?`<p class="muted">尚未匹配：${regionLabel(missing)}（场地、器械或动作库限制）</p>`:''}${limited.length?`<p class="muted">本次时间内未安排：${regionLabel(limited)}</p>`:''}<span>这是计划覆盖，不代表已经完成训练。</span></div>`;
}

// 按创作者方法安排：只列出用户已允许参与安排的方法卡；「参考我的知识库」关掉时不生效。
function methodPickerHTML(s,ai={}) {
  const cards=plannableMethodCards(s),pref=s.settings?.methodPreference||{};
  if(!cards.length)return (s.creatorProfiles||[]).length?'<p class="helper left">想按某位创作者的方法安排，先在知识库里给方法卡打开「用于安排参考」。</p>':'';
  const selected=cards.some(c=>c.id===pref.creatorProfileId)?pref.creatorProfileId:'';
  return `<div class="method-picker"><div class="field-row"><label>按创作者方法安排<select id="method-card"><option value="">不使用（只浏览）</option>${cards.map(c=>`<option value="${esc(c.id)}" ${selected===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></label><label>采用程度<select id="method-mode" ${selected?'':'disabled'}>${Object.entries(METHOD_MODES).map(([v,m])=>`<option value="${v}" ${(pref.mode||'inspiration')===v?'selected':''}>${m.label}</option>`).join('')}</select></label></div>${selected?`<p class="helper left">${esc(METHOD_MODES[pref.mode||'inspiration'].rule)}${s.settings?.useCorpus===false?' 现在「参考我的知识库」关着，这次不会生效。':''}${ai.ready?'':' 按方法编排需要 AI；本地规则只会提示，不按方法编排。'}</p>`:''}</div>`;
}
function planningReferencesHTML(s) {
  const saved=corpusEntries(s),summaries=[...(s.creatorProfiles||[]).filter(p=>p.status==='saved').map(p=>({id:p.id,title:p.title,type:'创作者方法'})),...(s.topicCards||[]).filter(p=>p.status==='saved').map(p=>({id:p.id,title:p.title,type:'主题总结'}))];
  const refs=[...saved.map(k=>({id:k.id,title:k.title,type:k.contentType==='training_plan'?'训练方案':k.contentType==='follow_along'?'跟练视频':'知识卡',source:k.source.name,trust:lowTrust(k.trust)})),...summaries];
  if(!refs.length)return '';
  const prefs=s.settings?.planningReferences||{},mode=prefs.mode||(s.settings?.useCorpus===false?'none':'auto'),selected=new Set(prefs.selectedIds||[]);
  const choices=[['auto','自动挑选','按今天目标，从已允许参考的资料里挑相关内容'],['selected','我选资料','只发送下面勾选的资料；勾选即本次确认使用'],['none','不参考','只根据今天的状态和动作库安排']];
  return `<fieldset class="planning-references"><legend>本次参考资料</legend><div class="reference-modes" role="radiogroup" aria-label="本次参考资料方式">${choices.map(([v,label,hint])=>`<label class="reference-mode"><input type="radio" name="reference-mode" value="${v}" data-reference-mode ${mode===v?'checked':''}><span><strong>${label}</strong><small>${hint}</small></span></label>`).join('')}</div><details class="reference-list" ${mode==='selected'?'open':''}><summary>选择具体资料 <span>${selected.size?`已选 ${selected.size} 条`:'可选'}</span></summary>${refs.length?`<div class="reference-options">${refs.map(x=>`<label class="reference-option"><input type="checkbox" data-reference-id="${esc(x.id)}" ${selected.has(x.id)?'checked':''}><span><strong>${esc(x.title)}</strong><small>${esc(x.type)}${x.source?` · ${esc(x.source)}`:''}${x.trust?' · AI 画面整理，待核对':''}</small></span></label>`).join('')}</div><p class="small muted">只会把已确认的知识卡 / 总结卡发送给 AI。待整理草稿不会进入训练建议。</p>`:''}</details></fieldset>`;
}
function plannerHTML(s,r,ai={}) {
  const timeChoices=durationChoices(r.minutes);
  const canFindVideo=s.knowledge.some(k=>k.followAlong?.recommend);
  const hasVideo=canFindVideo&&rankedVideos(s,{...r,userText:ai.text||r.userText||''}).length>0;
  const focus=`<div id="planning-options" class="advanced-options"><label>今天想侧重<select id="focus">${Object.entries(goals).map(([id,l])=>`<option value="${id}" ${r.focus===id?'selected':''}>${l}</option>`).join('')}</select></label><div id="readiness">${choiceGroup('readiness','当前状态',{normal:'状态不错',tired:'有点疲惫',discomfort:'不舒服'},r.readiness,{inputAttributes:'data-readiness'})}</div>${r.focus==='strength'?strengthSelector(r):''}<div class="equipment-line">${icon('gym')}<span>${Array.isArray(r.equipment)?'本次 · '+(esc(r.equipment.map(e=>equipmentLabels[e]).join('、'))||'无器械'):r.place==='gym'?'常见健身房设备与已登记器械':s.profile.equipment.length?esc(s.profile.equipment.map(e=>equipmentLabels[e]).join('、')):'默认无器械'}</span><button class="secondary" data-action="today-equipment">改器械</button></div></div>`;
  const show=Boolean(ai.plannerOpen);
  return `<div class="agenda-planning" ${show?'hidden':''}>
    <button class="open-planner" data-action="show-planner" aria-controls="today-settings">${icon('today')} 帮我安排</button>
    <button data-preset="office">${icon('office')} 办公 5 分钟</button>
  </div>
  <section class="card planner planner-compact" id="today-settings" ${show?'':'hidden'}>
    <div class="planner-submit">
      <button class="text-button" data-action="hide-planner">收起设置</button>
      <button class="primary" data-action="generate-smart" ${ai.busy?'disabled':''}>${ai.busy?'正在安排…':`给我安排 ${icon('arrow')}`}</button>
    </div>
    <div class="planner-time"><label for="training-minutes">预计运动时间</label><div><input id="training-minutes" type="number" min="10" max="120" step="1" value="${r.minutes}" inputmode="numeric" aria-label="预计运动时间（分钟）"><span>分钟</span></div><input id="training-range" type="range" min="0" max="${timeChoices.length-1}" step="1" value="${timeChoices.indexOf(r.minutes)}" data-minute-choices="${esc(JSON.stringify(timeChoices))}" aria-label="拖动调整运动时间" aria-valuetext="${r.minutes}分钟"><span class="range-limits">10 分钟短练 <span>15分钟档 · 可手输自定义</span><span>120 分钟</span></span></div>
  <div class="planner-fields"><div class="place-options" role="group" aria-label="训练地点">${Object.entries(places).map(([id,label])=>`<button data-place="${id}" class="${r.place===id?'selected':''}" aria-pressed="${r.place===id}">${icon(id)}${label}</button>`).join('')}</div>
  ${plannerPanelsHTML(s,focus,planningReferencesHTML(s))}
  ${routineOptions(s).length?'<button type="button" class="secondary full routine-plan" data-use-routine="">按我的专项或方案安排 '+icon('chevron')+'</button>':''}
  ${(s.creatorProfiles||[]).some(p=>p.allowedInPlanning)?`<details class="advanced-method"><summary>高级：按某位创作者的方法安排</summary>${methodPickerHTML(s,ai)}</details>`:''}
  <label class="ai-box" ${ai.ready||canFindVideo||r.readiness==='discomfort'||ai.text?'':'hidden'}>
    ${ai.ready?'说说今天想怎么练（可选）':r.readiness==='discomfort'?'今天想怎么练 · 请说明不适部位（仅本机）':'想练什么？匹配收藏中的跟练（仅本机）'}
    <textarea id="ai-text" maxlength="1000" rows="2" placeholder="${r.readiness==='discomfort'?'例如，左手腕疼':'例如，想练上肢，今天只有哑铃'}">${esc(ai.text||'')}</textarea>
  </label>
  <button class="secondary video-jump" data-action="video-options" ${hasVideo?'':'hidden'}>查看匹配的跟练 ${icon('arrow')}</button>
  <p class="helper">${ai.ready&&s.settings?.aiConsent?'使用 AI 辅助，可在设置里切换本地规则。':'本地规则安排，不发送身体记录。'}</p>
  <details class="planner-settings"><summary>AI 与安排设置</summary><button class="text-button" data-action="ai-settings">AI 数据发送设置</button>${ai.ready?`<button class="secondary full" data-action="generate" ${ai.busy?'disabled':''}>只用本地规则安排</button>`:''}</details></div></section>`;
}
// AI plans carry a prescription and a reason per item; rule-based plans do not.
function prescriptionHTML(i,s) {
  const a=i.activitySnapshot||getActivity(i.activityId);
  if(a.category==='strength')return `<p class="weight-reference">${esc(weightReference(a,s).text)}</p>${i.reason?`<details><summary>为什么推荐</summary><p class="small muted">${esc(i.reason)}</p></details>`:''}`;
  const x=i.prescription;if(!x&&!i.reason)return '';
  const dose=x?[x.sets&&(x.reps||x.seconds)?`${x.sets} 组 × ${x.reps?`${x.reps} 次`:`${x.seconds} 秒`}`:x.sets?`${x.sets} 组`:x.reps?`${x.reps} 次`:x.seconds?`${x.seconds} 秒`:'',x.perSide?'每侧':'',x.restSeconds?`休息 ${x.restSeconds} 秒`:'',x.load||''].filter(Boolean).join(' · '):'';
  return `${dose?`<p class="prescription">${esc(dose)}</p>`:''}${i.reason?`<p class="small muted">${esc(i.reason)}</p>`:''}`;
}
function planHTML(s,ai={}) {
  return s.draft.startedAt?runningHTML(s):preStartPlanHTML(s,ai);
}
// Before starting: the full list you can review, replace and adjust.
function preStartPlanHTML(s,ai={}) {
  const p=s.draft;
  return `<section class="card plan plan-preview"><div class="plan-header"><div><span class="overline">为今天留的一点时间</span><h2>${planFocus(p.request)} · ${p.plannedMinutes+p.transitionMinutes} 分钟</h2><p>${places[p.request.place]} · ${p.items.length} 个活动 · ${p.transitionMinutes} 分钟转换与休息</p></div><button class="secondary plan-cancel" data-action="discard">取消安排</button></div><div class="plan-launch"><button class="primary full" data-action="start" ${ai.busy?'disabled':''}>${icon('play')} 开始这次活动</button></div>${!p.sceneId&&s.sessions.length&&p.source!=='free'?'<button class="text-button plan-history" data-action="plan-changes">根据实练调整</button>':''}${!p.sceneId&&rankedVideos(s,p.request,p.videoPicks).length?`<button class="secondary video-jump" data-action="video-options">也可以改用跟练 ${icon('arrow')}</button>`:''}<div class="plan-reason">${icon('info')}<span>${esc(p.explanation)}${p.unallocatedMinutes>0?` 还有 ${p.unallocatedMinutes} 分钟留白，不为填满时间增加动作。`:''}${p.cautions?.length?p.cautions.map(c=>`<br>${esc(c)}`).join(''):''}</span></div>${p.knowledgeUsed?.length?`<div class="plan-knowledge">${icon('bookmark')}<span>参考了你的知识库：${p.knowledgeUsed.map(k=>`「${esc(k.title)}」${safeURL(k.url)?` <a class="text-button" href="${esc(safeURL(k.url))}" target="_blank" rel="noopener noreferrer">打开来源视频 ${icon('arrow')}</a>`:''}`).join('')}</span></div>`:p.usedCorpus===false?'<div class="plan-knowledge muted">这次没有参考你的知识库。</div>':''}${methodReportHTML(p)}${regionCoverageHTML(p)}<div class="plan-items">${p.items.map((i,index)=>{const a=getActivity(i.activityId);return `<div class="plan-item ${i.status}"><span class="order">${String(index+1).padStart(2,'0')}</span><div class="plan-item-main"><button class="item-title" data-detail="${a.id}">${a.name}</button><p>${goals[a.category]} · ${i.plannedMinutes} 分钟</p>${prescriptionHTML(i,s)}${decisionHTML(i)}${activityVideoLinksHTML(s,a.id,a)}${getNote(s,a.id)?`<div class="mini-note">${icon('bookmark')}${esc(getNote(s,a.id))}</div>`:''}</div><div class="item-actions"><button class="icon-button" data-replace="${i.id}" ${p.sceneId?'disabled title="场景清单已确认，不在此替换"':''} aria-label="替换${a.name}">${icon('swap')}</button></div></div>`;}).join('')}</div><div class="plan-footer">${ai.ready&&!p.sceneId&&(p.source==='ai'||p.source==='saved')?`<div class="ai-adjust"><input id="ai-adjust-text" maxlength="300" value="${esc(ai.adjustText||'')}" placeholder="想怎么调整？例如：换掉引体、再短一点、多练核心" aria-label="调整要求"><button class="secondary" data-action="ai-adjust" ${ai.busy?'disabled':''}>${ai.busy?'调整中…':'调整'}</button></div>`:''}<button class="secondary full save-template" data-action="save-template">${icon('bookmark')} ${p.templateId?'另存为新的收藏':'收藏这套训练'}</button><button type="button" class="text-button" data-issue-at="plan">记录安排问题</button></div></section>`;
}
// In progress: one focused card at a time; the rest folds into 「看全部」. Rest countdown lives in #rest (app.js).
function runningHTML(s) {
  const p=s.draft,total=p.items.length,done=p.items.filter(i=>i.status==='completed').length;
  const cursor=Math.max(0,Math.min(p.cursor??0,total)),cur=p.items[cursor];
  const no=n=>String(n+1).padStart(2,'0');
  const dots=p.items.map((i,idx)=>`<button class="run-dot ${i.status} ${idx===cursor?'current':''}" data-goto="${idx}" aria-label="第 ${idx+1} 项：${esc(activityName(i))}"></button>`).join('');
  const top=`<div class="run-top"><div class="run-top-head"><button class="run-exit" data-action="discard">退出训练</button></div><div class="run-clocks"><div><span>本次经过</span><strong id="elapsed">${elapsedText(p.startedAt).replace(' 已经过','')}</strong></div><div><span>本动作停留</span><strong id="action-dwell">${cur?'00:00':'—'}</strong></div></div><div class="run-progress"><div class="run-dots">${dots}</div><span class="run-count">${done} / ${total} 已记录</span></div></div>`;
  let card;
  if(cur){
    const a=getActivity(cur.activityId)||cur.activitySnapshot,x=cur.prescription;
    const target=x?[x.sets&&(x.reps||x.seconds)?`${x.sets} 组 × ${x.reps?`${x.reps} 次`:`${x.seconds} 秒`}`:x.sets?`${x.sets} 组`:x.reps?`${x.reps} 次`:x.seconds?`${x.seconds} 秒`:'',x.perSide?'每侧':'',x.load||''].filter(Boolean).join(' · '):'';
    card=`<div class="run-card"><div class="run-heading"><span class="run-order">${no(cursor)} / ${String(total).padStart(2,'0')}</span>${cur.activityId&&getActivity(cur.activityId)?`<button class="item-title run-title" data-detail="${esc(a.id)}">${esc(a.name)}</button>`:`<h2 class="run-title">${esc(activityName(cur))}</h2>`}</div><p class="run-cat">${cur.addedDuringTraining?'临时加入':goals[a?.category]||'动作'}${cur.plannedMinutes?` · 计划 ${cur.plannedMinutes} 分钟`:''}${target?` · 目标 ${esc(target)}`:''}</p>${p.pausedForDiscomfort?recordedSetsHTML(cur,{editable:true}):isTimed(cur,a)?timedCard(cur,s):exerciseLogForm(cur,s,{planned:true})}${cur.reason?`<details class="run-why"><summary>为什么推荐</summary><p class="small muted">${esc(cur.reason)}</p></details>`:''}</div>`;
  } else {
    const skipped=p.items.filter(i=>i.status==='skipped').length;
    card=`<div class="run-card run-done"><span class="activity-icon strength">${icon('check')}</span><h2>训练清单已走完</h2><p class="muted">${done} 项已记录${skipped?` · ${skipped} 项跳过`:''}</p></div>`;
  }
  const nav=`<div class="run-actions"><button class="secondary" type="button" data-prev ${cursor===0?'disabled':''}>上一个动作</button><button class="secondary" type="button" ${cur?`data-skip="${cur.id}"`:''} ${!cur||cur.actualSetDetails?.length||p.pausedForDiscomfort?'disabled':''}>${cur?.actualSetDetails?.length?'已记录':'跳过'}</button><button class="secondary" type="button" data-next ${!cur||p.pausedForDiscomfort?'disabled':''}>下一个 ${icon('arrow')}</button></div>`;
  const allList=`<details class="run-all"><summary>训练清单 ${total} 项 · ${done} 项已记录${p.items.some(i=>i.addedDuringTraining)?` · 待练约 ${p.items.filter(i=>i.status==='pending').reduce((n,i)=>n+i.plannedMinutes,0)} 分钟`: ''}</summary><div class="run-all-list">${p.items.map((i,idx)=>{const a=getActivity(i.activityId),sets=recordedSetsHTML(i,{editable:true});return `<div class="run-all-row ${i.status} ${idx===cursor?'current':''}"><button class="run-goto" data-goto="${idx}"><span class="order">${i.status==='completed'?icon('check'):no(idx)}</span><span class="run-goto-name">${esc(activityName(i))}<small>${i.status==='skipped'?'已跳过':idx===cursor?'当前':goals[a?.category]||'待记录'}${i.addedDuringTraining?' · 临时加入':''}</small></span></button><button class="text-button" data-skip="${i.id}" ${i.actualSetDetails?.length?'disabled':''}>${i.actualSetDetails?.length?'已记录':i.status==='skipped'?'恢复':'跳过'}</button>${sets?`<div class="run-all-sets">${sets}</div>`:''}</div>`;}).join('')}</div></details>`;
  return `<section class="card plan running">${top}${p.pausedForDiscomfort?'<div class="notice error">已记录本次不舒服。请先结束这次活动，不继续增加负荷。</div>':''}${card}${nav}
    <div class="run-tools">
      ${canAddTrainingItem(p)?`<button class="secondary" data-action="run-add">${icon('plus')} 添加动作</button>`:''}
      <button class="secondary" data-action="finish">结束并保存 ${icon('arrow')}</button>
    </div>${allList}</section>`;
}
function sessionTitle(session){
  const plan=session.planSnapshot;
  const done=session.items.filter(i=>i.status==='completed');
  const title=plan?.templateRevision?esc(plan.templateRevision.name)+' · 第 '+esc(plan.templateRevision.number)+' 版':plan?.topicSnapshot?esc(plan.topicSnapshot.name)+' · 第 '+plan.topicSnapshot.number+' 版':plan?.sceneName?esc(plan.sceneName):done.length&&done.every(i=>i.followRecord)?'视频跟练':plan?.source==='free'?'自由训练':plan?planFocus(plan.request):session.source==='daily_confirmed'?'日常活动':'补记的训练';
  const place=Object.hasOwn(session,'actualPlace')?session.actualPlace:plan?.source==='free'?null:plan?.request.place;
  return [plan?.routineOrigin?.sceneName?esc(plan.routineOrigin.sceneName):'',title,places[place]].filter(Boolean).join(' · ');
}
function sessionHighlights(s){
  const done=s.items.filter(i=>i.status==='completed');
  const examples=done.slice(0,3).map(i=>{
    if(i.followRecord)return esc(i.customName+' · '+followSummary(i,done.length>1));
    const groups=recordedSetGroups(i.actualSetDetails||[]);
    const last=groups.at(-1)?.sets||[];
    const dose=setsText(last.slice(0,3))+(last.length>3?'…':'');
    return esc([activityName(i),groups.length>1?groups.length+' 组':'',dose?(groups.length>1?'末组 ':'')+dose:''].filter(Boolean).join(' · '));
  });
  return examples.join('<br>')+(done.length>3?`<br>另有 ${done.length-3} 项`:'');
}

export function sessionReviewHTML(s){
  const done=s.items.filter(i=>i.status==='completed'),skipped=s.items.length-done.length;
  const stats=[s.actualMinutes==null?'实际时长未填':s.actualMinutes+' 分钟',s.effort?`费力 ${s.effort}/10`:'',skipped?`跳过 ${skipped} 项`:''].filter(Boolean);
  return `<div class="session-review">
    <div class="section-heading"><h3>${sessionTitle(s)}</h3><button class="secondary" data-edit-session="${esc(s.id)}">修改记录</button></div>
    <p class="small muted">${esc(stats.join(' · '))}</p>
    ${s.feedback?`<p class="session-quote">${esc(s.feedback)}</p>`:''}
    ${done.map(i=>`<article><strong>${esc(activityName(i))}</strong>
      ${decisionHTML(i)}${i.followRecord?`<p class="small">${followSummary(i)}</p>${safeURL(i.followRecord.url)?`<a class="text-button" href="${esc(safeURL(i.followRecord.url))}" target="_blank" rel="noopener noreferrer">打开原视频 ${icon('arrow')}</a>`:''}`:recordedSetsHTML(i)}
      ${!i.followRecord&&i.actualMinutes?`<p>${esc(i.actualMinutes)} 分钟</p>`:''}
      ${i.actualDistanceKm?`<p>${esc(i.actualDistanceKm)} 公里</p>`:''}
      ${i.feedback?`<p class="small">${esc(i.feedback)}</p>`:''}
      ${i.customName&&!i.activityId&&!i.followRecord?`<button class="text-button identity-open" type="button" data-match-session="${esc(s.id)}" data-match-item="${esc(i.id)}">${esc(matchLabel(i))} ${icon('arrow')}</button>`:''}
      </article>`).join('')}
    ${skipped?`<details><summary>未完成的项目</summary>${esc(s.items.filter(i=>i.status!=='completed').map(activityName).join('、'))}</details>`:''}
  </div>`;
}

export function recordsHTML(s,ai={}) {
  return `<section class="journal-page">
    <header class="records-actions">
      <div class="journal-head"><h1>记录</h1><button class="text-button" data-action="ai-log">粘贴记录</button><button class="primary" data-action="manual-log">${icon('plus')} 记一笔</button></div>
      <nav class="journal-nav" aria-label="记录视图">
        <button data-nav="records" aria-current="page">实练</button>
        <button data-action="trends">训练趋势</button>
        <button data-action="memories">个人经历</button>
      </nav>
      <div class="journal-tools"><h2>训练记录</h2><button class="text-button" data-action="month-review">月度复盘 ${icon('arrow')}</button></div>
    </header>
    ${s.sessions.length?`<div class="timeline">${[...s.sessions].sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt)).map(s=>`<button class="session-card card" data-session="${s.id}"><div class="session-date"><strong>${dateText(s.endedAt,{day:'numeric'})}</strong><span>${dateText(s.endedAt,{month:'long'})}</span></div><div class="session-info"><h3>${sessionTitle(s)}</h3><p>${sessionHighlights(s)}</p><span>${s.actualMinutes==null?'未填写实际时长':`${s.actualMinutes} 分钟`}${s.effort?` · 费力程度 ${s.effort}/10`:''}</span>${s.feedback?`<div class="session-quote">“${esc(s.feedback)}”</div>`:''}</div>${icon('chevron')}</button>`).join('')}</div>`:`<section class="card">${empty('第一条记录，等你开始','完成一次训练后，确认的动作和感受会自动出现在这里。',`<button class="primary" data-nav="today">安排今天的活动 ${icon('arrow')}</button>`)}</section>`}
    <div class="journal-secondary">
      <button class="text-button" data-action="training-clips">${icon('play')} 训练短片</button>
      <details class="records-backups"><summary>备份</summary><div><button class="secondary" data-action="import">恢复备份</button><button class="secondary" data-action="export">${icon('download')} 导出记录</button></div></details>
    </div>
    <section class="section"><div class="section-heading"><h2>身体随记</h2><button class="text-button" data-action="observation">${icon('plus')} 记身体状态</button></div>${s.observations.length?`<div class="observation-list">${[...s.observations].reverse().map(o=>`<article class="card observation"><span class="overline">${dateText(o.createdAt)}</span><p>${esc(o.text)}</p><span class="small muted">个人感受 · 尚未进行专业评估</span></article>`).join('')}</div>`:'<p class="muted">暂时没有身体随记。睡眠、疲劳或不适，都可以记录在这里。</p>'}</section>
  </section>`;
}
// 主题总结：AI 按主题归纳整个知识库；新内容攒够了在这里提示整理。
function topicSectionHTML(s) {
  const d=pendingDigest(s),cards=s.topicCards||[];
  if(!d.canDigest&&!cards.length)return '';
  const titleOf=id=>s.knowledge.find(k=>k.id===id)?.title;
  const card=t=>`<article class="card method-card"><div class="section-heading">${badge('主题总结')}<span class="small muted">#${esc(t.topic)} · ${dateText(t.updatedAt||t.createdAt)} · ${t.sourceKnowledgeIds.length} 条来源</span></div><h3>${esc(t.title)}</h3>${t.summary?`<p>${esc(t.summary)}</p>`:''}<ol class="method-principles">${t.principles.map(p=>`<li>${esc(p.text)}<details><summary>${p.sources.length} 条来源依据</summary>${p.sources.map(x=>`<p class="small muted">${esc(titleOf(x.knowledgeId)||'来源已删除')}：「${esc(x.quote)}」</p>`).join('')}</details></li>`).join('')}</ol><footer><label class="checkbox-line"><input type="checkbox" data-topic-planning="${esc(t.id)}" ${t.allowedInPlanning!==false?'checked':''}>用于安排参考</label><button class="text-button" data-delete-topic="${esc(t.id)}">删除</button></footer></article>`;
  return `<section class="section method-section"><div class="section-heading"><h2>主题总结</h2><span>AI 按主题归纳你的整个知识库，每条都附出处</span></div>${d.shouldPrompt?`<div class="notice">有 ${d.fresh} 条知识${s.digestedAt?'在上次整理后新加入，':''}还没有归纳。<button class="text-button orange" data-action="digest">现在整理 ${icon('arrow')}</button></div>`:''}${d.canDigest?`<button class="secondary" data-action="digest">${cards.length?'重新整理知识库':'整理知识库'}${s.digestedAt?`<span class="small muted">（上次 ${dateText(s.digestedAt)}）</span>`:''}</button>`:`<p class="muted">再收 ${3-d.total} 条知识就可以整理。</p>`}${cards.length?`<div class="knowledge-grid">${[...cards].reverse().map(card).join('')}</div>`:''}</section>`;
}
// 创作者方法卡：把同一位创作者的多张已确认知识卡，归纳成一张可回顾的方法卡。
// 仅在已有可归组的创作者或已保存方法卡时显示，避免空占版面。
function methodSectionHTML(s) {
  const groups=creatorGroups(s),profiles=s.creatorProfiles||[];
  if(!groups.length&&!profiles.length)return '';
  const groupRow=g=>`<div class="method-creator"><div><strong>${esc(g.creatorName)}</strong><span class="small muted">${g.cardCount} 张已确认知识卡${g.methodCardId?' · 已有方法卡':''}</span></div>${g.canSynthesize?`<button class="text-button orange" data-synthesize-method="${esc(g.creatorKey)}">${g.methodCardId?'重新整理':'整理方法卡'} ${icon('arrow')}</button>`:`<span class="small muted">再收 1 张同一创作者的卡即可整理</span>`}</div>`;
  const titleOf=id=>s.knowledge.find(k=>k.id===id)?.title;
  const cardRow=p=>`<article class="card method-card"><div class="section-heading">${badge('方法卡')}<span class="small muted">${esc(p.creatorName)} · ${dateText(p.updatedAt||p.createdAt)}</span></div><h3>${esc(p.title)}</h3>${p.summary?`<p>${esc(p.summary)}</p>`:''}<ol class="method-principles">${(p.principles||[]).map(pr=>`<li>${esc(pr.text)}${pr.sources?.length?`<details><summary>${pr.sources.length} 条来源依据</summary>${pr.sources.map(src=>`<p class="small muted">${esc(titleOf(src.knowledgeId)||'来源知识卡')}：「${esc(src.quote)}」</p>`).join('')}</details>`:''}</li>`).join('')}</ol>${p.activityIds?.length?`<div class="tags">${p.activityIds.map(id=>`<button class="badge" data-detail="${esc(id)}">${esc(getActivity(id)?.name||id)}</button>`).join('')}</div>`:''}${p.unknowns?.length?`<p class="small muted">还缺：${p.unknowns.map(esc).join('；')}</p>`:''}<footer><label class="checkbox-line"><input type="checkbox" data-method-planning="${esc(p.id)}" ${p.allowedInPlanning?'checked':''}>用于安排参考（开启「参考我的知识库」时）</label><button class="text-button" data-delete-method="${esc(p.id)}">删除</button></footer></article>`;
  return `<section class="section method-section"><div class="section-heading"><h2>创作者方法卡</h2><span>把同一位创作者的多张知识卡，归纳成一张方法卡</span></div>${groups.map(groupRow).join('')||'<p class="muted">还没有能识别创作者的已确认知识卡。</p>'}${profiles.length?`<div class="knowledge-grid">${profiles.map(cardRow).join('')}</div>`:''}<p class="prototype-note">方法卡只复述你已确认知识卡里的观点，逐条附来源；观点未经专业审核，即使允许参考也不会绕过当天的安全、器械和时间限制。</p></section>`;
}
function knowledgeStateHTML(p){return `<span class="knowledge-state state-${p.id}"><span aria-hidden="true" class="state-dot"></span>${p.label}</span>`;}
function knowledgeFlowHTML(p){
  return p.flow?`<ol class="knowledge-flow" aria-label="收藏整理进度">${p.steps.map((step,n)=>`<li class="flow-${step.state}" ${step.state==='current'||step.state==='failed'?'aria-current="step"':''}><span class="flow-node" aria-hidden="true">${step.state==='done'?icon('check'):step.state==='failed'?'!':n+1}</span><span>${step.label}</span></li>`).join('')}</ol>`:'';
}
function primaryShareUseHTML(k,c,editable=false){
  if(!c?.rawUrl&&!k.url)return '';
  const use=primaryShareUse(k,c);
  const name=use==='follow'&&!k.followAlong?(k.primaryShareUse?'想跟练':'待核跟练'):
    use==='bookmark'&&!k.primaryShareUse&&!k.linkOnly?'用途待定':SHARE_USES[use];
  return editable?`<button class="share-use-tag primary-share-use" data-share-features="${esc(k.id)}" aria-label="修改收藏分类">${esc(name)} ${icon('edit')}</button>`:`<span class="share-use-tag primary-share-use">${esc(name)}</span>`;
}
function knowledgeAskButton(id){
  return `<button class="knowledge-ask-button" data-knowledge-ask="${esc(id)}">问 AI</button>`;
}
function knowledgePreviewHTML(s,k){
  const c=(s.captures||[]).find(c=>c.knowledgeId===k.id),p=knowledgePresentation(k,c),kind=entryKind(k,c);
  return `<article class="card knowledge-card knowledge-preview state-${p.id}" data-knowledge-id="${esc(k.id)}"><div class="knowledge-preview-top">${primaryShareUseHTML(k,c)}${k.followAlong&&primaryShareUse(k,c)!=="follow"?'<span class="share-use-tag">跟练</span>':""}${knowledgeStateHTML(p)}<span class="knowledge-preview-kind">${esc(materialLabel(c)||SOURCE_KINDS[kind]||'收藏')}</span></div><h3><button class="knowledge-title-button" data-open-knowledge="${esc(k.id)}">${esc(cleanKnowledgeTitle(k.status==='inbox'&&c?.sourceBrief?.title||k.title))}</button></h3><p class="knowledge-excerpt">${esc(knowledgeExcerpt(k,c))}</p><div class="knowledge-preview-bottom"><span class="knowledge-author"><span class="knowledge-author-name">${esc(k.sourceTitle||c?.sourceTitle||'我的收藏')}</span>${p.notice?`<small>${esc(p.notice)}</small>`:''}</span><div class="knowledge-preview-actions">${knowledgeAskButton(k.id)}<button class="knowledge-next" data-open-knowledge="${esc(k.id)}">${p.action}${icon('arrow')}</button></div></div></article>`;
}
export function knowledgeDetailHTML(s,id){return knowledgeHTML(s,'all','','','',id);}
export function knowledgeHTML(s,filter,topic='',kind='',use='',detailId=null) {
  const kindOf=k=>entryKind(k,(s.captures||[]).find(c=>c.knowledgeId===k.id));
  const captureFor=k=>(s.captures||[]).find(c=>c.knowledgeId===k.id);
  const typeOf=k=>k.contentType||captureFor(k)?.cardDraft?.contentType||captureFor(k)?.sourceBrief?.primaryType||'';
  const rows=detailId?s.knowledge.filter(k=>k.id===detailId):newestKnowledgeFirst(s.knowledge.filter(k=>(filter==='all'||k.status===filter)&&(!topic||normalizeTopics(k.topics).includes(topic))&&(!kind||kindOf(k)===kind)&&(!use||shareUses(k,captureFor(k)).includes(use))),s.captures||[]);
  const time=ms=>ms==null?'':`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  const cards=rows.map(k=>{
    if(!detailId)return knowledgePreviewHTML(s,k);
    const c=captureFor(k),shown=k.status==='inbox'&&c?.cardDraft?c.cardDraft:k,claims=Array.isArray(shown.claims)?shown.claims:[];
    const hasText=Boolean(c?.noteBody||c?.shareText||c?.manualSummary||c?.transcript?.text||(Array.isArray(c?.videoEvidence)&&c.videoEvidence.length)||(Array.isArray(c?.imageEvidence)&&c.imageEvidence.length)||(Array.isArray(c?.liveVideoEvidence)&&c.liveVideoEvidence.some(v=>v.status==='analyzed'&&v.text)));
    const autoPossible=['douyin','xiaohongshu','bilibili'].includes(c?.platform)&&Boolean(c?.rawUrl);
    const xhsNeedsRead=c?.platform==='xiaohongshu'&&c?.ingestStatus==='transcribed'&&!c?.cardDraft&&!c?.noteBody&&!c?.transcript?.text&&!c?.imageEvidence?.length&&!c?.videoEvidence?.length;
    const status=c?.manualSummary?'你的手动总结 · 原视频已保留':c?.videoAnalysis?.provider==='bailian_omni_video_url'?`长视频 Omni 音画摘要 · ${c?.videoAnalysis?.frameCapture?.cached?`已取 ${c.videoAnalysis.frameCapture.cached} 帧`:'未取到帧'}，待核对`:c?.videoAnalysis?.provider==='bailian_video_url'?'长视频 AI 画面摘要 · 无截图，待核对':c?.ingestStatus==='queued'?'云端正在读取来源内容':c?.cardDraft?'知识卡草稿待核对':c?.ingestStatus==='transcribed'&&c?.transcript?.model==='platform-subtitle'&&!c?.videoEvidence?.length?'仅取得平台字幕，未完成画面理解':c?.ingestStatus==='transcribed'?(c?.imageAnalysis?'图文图片已分析 · 待核对':c?.videoAnalysis?'视频已解析':c?.noteBody?'小红书笔记正文已读取':c?.platform==='xiaohongshu'?'仅保存分享文案，笔记正文未读取':'视频已转成文字'):c?.ingestStatus==='failed'?'自动整理未完成':hasText?'有来源文字':'待补充内容';
    const notebook=notebookReadModel(shown,c||{});
    const actionSegments=[...(c?.focusSegments||[]),...(Array.isArray(c?.actionSegments)?c.actionSegments:[])];
    const segmentTitle=typeOf(k)==='follow_along'?'跟练流程':'视频动作片段';
    const segmentsHTML=actionSegments.length?`<details class="video-action-segments" ${typeOf(k)!=='follow_along'?'open':''}><summary>${segmentTitle}（${actionSegments.length}）</summary><p class="small muted">本人选段保留核对过的文字。云端预览保留 ${previewDaysFor(c)} 天。</p>${actionSegments.map(seg=>sourceTileHTML(s,c,seg,`<div class="video-action-time">${seg.local?'本人选段 '+seg.startMs/1000+'–'+seg.endMs/1000+' 秒':time(seg.startMs)+'–'+time(seg.endMs)} · ${esc(seg.name||'待确认动作')}</div>${sourcePointsHTML(notebook.actionPoints.get(seg.id)||[])}${seg.evidence.some(e=>e.evidenceSource==='workflow_model')?'<span class="badge warm">AI 画面描述 · 待核对</span>':''}${seg.thumbnail?`<img class="video-action-image" data-frame-capture="${esc(c.id)}" data-frame-segment="${esc(seg.id)}" alt="${esc(seg.name||'动作')}代表画面" loading="lazy">`:seg.local?'':'<p class="small muted">这段暂时没有可用截图。</p>'}<details class="notebook-observation"><summary>查看画面记录</summary><p>${esc(seg.description||'')}</p></details>${seg.instruction?`<p class="small">口播 / 字幕：${esc(seg.instruction)}</p>`:''}${seg.uncertainty?`<p class="small muted">待确认：${esc(seg.uncertainty)}</p>`:''}<details class="notebook-source"><summary>查看片段依据</summary><blockquote>${seg.evidence.map(e=>`「${esc(e.quote)}」`).join('；')}</blockquote></details><div class="source-tile-actions"><button class="secondary" data-extract-action-segment="${esc(k.id)}" data-segment-id="${esc(seg.id)}">提取动作</button><button class="secondary" data-manual-activity="${esc(c.id)}" data-source-type="action" data-source-id="${esc(seg.id)}">手动添加</button></div>${seg.local?`<button class="text-button" data-focus-remove="${esc(seg.id)}" data-parent="${esc(c.id)}">移除选段</button>`:''}`)).join('')}</details>`:'';
    const omniEvidence=Array.isArray(c?.videoEvidence)&&c.videoAnalysis?.provider==='bailian_omni_video_url'?c.videoEvidence.filter(x=>x.kind==='omni_audio_video_summary'):[];
    const omniSegmentsHTML=omniEvidence.length?`<details class="video-action-segments omni-action-segments" ${typeOf(k)!=='follow_along'?'open':''}><summary>Omni 时间分段与动作提取（${omniEvidence.length} 段）</summary><p class="small muted">这些时间段是 AI 对整段声画的摘要，不是逐字稿。可用时会显示从原视频解码保存的代表帧；云端预览按本任务保留 ${previewDaysFor(c)} 天；保存动作前仍请打开原视频核对，动作默认仅手动使用。</p>${omniEvidence.map(item=>sourceTileHTML(s,c,{...item,omni:true},`<div class="video-action-time">${time(item.startMs)}–${time(item.endMs)}</div>${sourcePointsHTML(notebook.omniPoints.get(`vision:${c.videoEvidence.indexOf(item)}`)||[])}<span class="badge warm">Omni 音画摘要 · 待核对</span>${item.thumbnail?`<img class="video-action-image" data-frame-capture="${esc(c.id)}" data-frame-segment="${esc(item.id)}" alt="${time(item.frameAtMs)} 视频帧" loading="lazy">`: `<p class="small muted">${item.frameStatus==='extractor_unavailable'?'暂未取得截图；分段摘要仍可查看。':item.frameStatus==='timeout'?'该段取帧超时；可打开原视频核对。':'这段暂时没有可用的代表帧。'}</p>`}<details class="notebook-observation"><summary>查看音画记录</summary><p>${esc(item.text)}</p></details><div class="source-tile-actions"><button class="secondary" data-extract-omni-segment="${esc(k.id)}" data-evidence-id="${esc(item.id)}">提取动作</button><button class="secondary" data-manual-activity="${esc(c.id)}" data-source-type="omni" data-source-id="${esc(item.id)}">手动添加</button></div>`)).join('')}</details>`:'';
    const images=knowledgeImageSections(s,k,c,notebook.imagePoints);
    const liveVideoEvidence=Array.isArray(c?.liveVideoEvidence)?c.liveVideoEvidence:[];
    const liveVideoEvidenceHTML=liveVideoEvidence.length?`<details class="video-action-segments live-photo-videos"><summary>图文动态小视频（${liveVideoEvidence.length} 项）</summary><p class="small muted">每段视频由 AI 单独观察；对应原图用于帮助辨认，不是视频抽帧。动态观察待你核对，不是作者原话。模型调用 ${liveVideoEvidence.filter(x=>x.modelInvoked).length} 次。</p>${liveVideoEvidence.map(item=>{const cover=item.coverThumbnail||c?.imageEvidence?.find(x=>x.imageIndex===item.imageIndex)?.thumbnail,status=item.status==='analyzed'?`动态观察：${item.text}`:({skipped:item.reason==='duration_unsupported'?'该段没有受支持的时长；未送入模型。':item.reason==='no_video_address'?'没有可读取的小视频地址。':item.reason==='live_video_too_large'?'小视频文件超过处理限制。':'暂未成功分析；静态图和原始链接仍保留。',failed:item.reason==='media_unavailable'?'无法读取这段小视频；静态图仍可查看。':'该段小视频分析失败；静态图仍可查看。'}[item.status]||'这项动态内容暂不可用。');return sourceTileHTML(s,c,{kind:'image_post',imageIndex:item.imageIndex},`<div class="video-action-time">图文第 ${item.imageIndex+1} 项${item.durationMs!=null?` · ${(item.durationMs/1000).toFixed(1)} 秒`:''}</div>${sourcePointsHTML(notebook.imagePoints.get(`live-video:${item.imageIndex}`)||[])}${cover?`<img class="video-action-image" data-capture-image="${esc(c.id)}" data-image-index="${item.imageIndex}" alt="第 ${item.imageIndex+1} 项对应的原图" loading="lazy">`:'<p class="small muted">没有可用的对应原图。</p>'}${item.status==='analyzed'?'<span class="badge warm">AI 动态画面观察 · 待核对</span>':''}<p>${esc(status)}</p><div class="source-tile-actions">${item.status==='analyzed'?`<button class="secondary" data-extract-image="${esc(k.id)}" data-image-index="${item.imageIndex}" data-live-video="true">提取动作</button>`:''}<button class="secondary" data-manual-activity="${esc(c.id)}" data-source-type="image" data-image-index="${item.imageIndex}">手动添加</button></div>`);}).join('')}</details>`:'';
    const queued=c?.ingestStatus==='queued',tooLong=c?.ingestErrorCode==='too_long',badTranscript=needsVisualReview(c);
    const reviewButton=c?.cardDraft?`<button class="primary" data-review-ingest="${esc(c.id)}">${k.status==='saved'?'核对更新':'核对知识卡'} ${icon('arrow')}</button>`:'';
    const hasOverview=c?.sourceBrief&&!c.cardDraft&&k.status==='inbox';
    const actions=queued?'<span class="small muted" role="status">后台处理中；离开页面后可回来查看</span>'
      :hasOverview?`<button class="primary" data-analyze-capture="${esc(c.id)}">深入整理 ${icon('arrow')}</button>`
      :xhsNeedsRead?`<button class="primary" data-auto-ingest="${esc(c.id)}" data-force-ingest="true">重新读取小红书笔记 ${icon('arrow')}</button>`
      :reviewButton|| (badTranscript&&autoPossible?`<button class="primary" data-auto-ingest="${esc(c.id)}" data-force-ingest="true">重新解析画面 ${icon('arrow')}</button>`:tooLong?`<button class="primary" data-manual-video-summary="${esc(c.id)}">${c.manualSummary?'编辑我的总结':'自己整理这条视频'} ${icon('edit')}</button>`
      :k.status==='saved'?''
      :autoPossible&&c.ingestStatus!=='transcribed'?`<button class="primary" data-auto-ingest="${esc(c.id)}" ${c.ingestStatus==='failed'?'data-force-ingest="true"':''}>${c.ingestStatus==='failed'?'重试自动整理':'开始整理'} ${icon('arrow')}</button>`
      :hasText?`<button class="primary" data-analyze-capture="${esc(c.id)}">整理草稿</button>`
      :c?`<button class="primary" data-edit-capture="${esc(c.id)}">补充内容 ${icon('edit')}</button>`
      :k.status==='inbox'?`<button class="primary" data-save-knowledge="${esc(k.id)}">收进个人库 ${icon('check')}</button>`:'');
    const reparseLabel=c?.platform==='xiaohongshu'?'重新读取小红书笔记':c?.imageAnalysis?'重新分析图文':'重新解析视频';
    const makeBrief=!queued&&hasText&&!k.linkOnly&&!c?.book&&!tooLong?`<button class="text-button" data-make-brief="${esc(c.id)}">用已有材料${c.sourceBrief?'更新':'生成'}简介</button>`:'';
    const moreActions=queued?'':tooLong?`<button class="text-button" data-copy-video-url="${esc(c.id)}">复制视频链接</button>`:
      `${autoPossible&&(k.status==='saved'||c.ingestStatus==='transcribed'||c.cardDraft)?`<button class="text-button" data-auto-ingest="${esc(c.id)}" data-force-ingest="true">${reparseLabel}</button>`:''}${hasText?`<button class="text-button" data-analyze-capture="${esc(c.id)}">${c?.imageAnalysis?'用已有图像观察整理':'只用现有文字整理'}</button>`:''}${c?`<button class="text-button" data-edit-capture="${esc(c.id)}">补充来源内容</button>`:''}`;
    const planDetail=shown.planPoints?.length?`<section class="notebook-plan"><div class="notebook-section-heading"><span>方案大纲</span><h3>来源里的训练安排（${shown.planPoints.length}）</h3></div><p class="small muted">这是来源方案，不是你的个人训练计划；安排训练时仍需按当天条件调整。</p>${shown.planPoints.map(p=>`<div class="plan-outline-row"><strong>${esc(PLAN_POINT_KINDS[p.kind]||'方案内容')}</strong><span>${esc(p.text)}</span>${sourceQuoteHTML(p)}</div>`).join('')}</section>`:'';
    const batchCount=sourceReviewGroups(s,c).length;
    const media=(batchCount?`<div class="share-batch-bar"><button class="secondary" data-share-batch="${esc(c.id)}">批量提取</button><span class="small muted">${batchCount} 项待核对</span></div>`:'')+images.actions+liveVideoEvidenceHTML+segmentsHTML+omniSegmentsHTML;
    const sourceUrl=c?.rawUrl||k.url;
    const p=knowledgePresentation(k,c),added=knowledgeAddedDate(k,c);
    const limitNote=tooLong?'<p class="knowledge-update-note">视频超过 30 分钟，不会自动读取或上传；可以自己写总结，原视频链接始终保留。</p>':'';
    const video=Boolean(safeURL(sourceUrl)&&!c?.imageAnalysis&&(actionSegments.length||omniEvidence.length||kindOf(k)==='video'||typeOf(k)==='follow_along'||k.followAlong));
    const duration=followAlongDuration(k,c).ms;
    const parts=[...actionSegments,...omniEvidence.map(x=>({...x,omni:true}))];
    const finished=parts.filter(d=>sourceExtractionState(s,c,d).complete).length;
    const progress=parts.length?`<div class="resource-summary">
      <button data-jump="knowledge-practice">${icon('strength')} <span>动作片段</span><b>已存 ${finished}/${parts.length}</b></button>
      ${video?`<button ${k.followAlong?'data-jump="knowledge-video"':`data-follow-edit="${esc(k.id)}"`}>${icon('play')} <span>整套视频</span><b>${k.followAlong?'查看资料':'设为跟练'}</b></button>`:''}
    </div>`:'';
    const dates=`<dl class="knowledge-dates"><div><dt>添加日期</dt><dd>${added.iso?`<time datetime="${esc(added.iso)}">${esc(added.text)}</time>`:added.text}</dd></div>${k.updatedAt&&k.updatedAt!==k.createdAt&&Number.isFinite(new Date(k.updatedAt).getTime())?`<div><dt>最近修改</dt><dd>${esc(new Date(k.updatedAt).toLocaleString("zh-CN",{year:"numeric",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}))}</dd></div>`:""}</dl>`;
    const sourceLink=safeURL(sourceUrl)?`<a class="secondary" ${k.followAlong?`data-video-origin="${esc(k.id)}"`:''} href="${esc(safeURL(sourceUrl))}" target="_blank" rel="noopener noreferrer">${kindOf(k)==="video"?"打开原视频":kindOf(k)==="image_post"?"打开原图文":"打开来源"}</a>`:"";
    const claimsHTML=notebookPointsHTML([...notebook.unattached,...images.reading].sort((a,b)=>a.number-b.number));
    const transcript=c?.transcript?.text?`<details><summary>${c.transcript.model==="platform-subtitle"?"查看平台字幕":c.ingestStatus==="failed"?"查看上次视频逐字稿":"查看视频逐字稿"}</summary><p class="small muted">${c.transcript.model==='platform-subtitle'?'平台字幕也可能包含背景音乐歌词，不能代表视频画面已解析。':'自动语音识别可能有误，请结合原视频核对。'}</p><p>${esc(c.transcript.text)}</p></details>${badTranscript?'<p class="knowledge-update-note">这些文字疑似歌词或重复噪声，未用作动作或训练知识依据；请重新读取画面。</p>':''}`:"";
    const evidenceKind=entryKind(k,c),trust=entryTrust(k,evidenceKind);
    const type=typeOf(k),hasPractice=Boolean(media||k.activityIds?.length);
    const useNote=type==='training_plan'?'保留来源方案，再按你的条件生成安排。':type==='follow_along'?(k.followAlong?'可直接打开原片跟练。':'先核实是否能连续跟做，再确认跟练。'):hasPractice?'动作提取与知识核对分别保存。':'仅阅读也能收藏。';
    const moreVideo=`${c?.rawUrl&&!c.imageAnalysis&&!queued?`<button type="button" class="text-button" data-focus-video="${esc(c.id)}">本机原片选段</button>`:''}
    ${!k.followAlong&&safeURL(sourceUrl)&&!c?.imageAnalysis?`<button type="button" class="text-button once-link" data-record-once="${esc(k.id)}">跟着练过？记这一次</button>`:''}`;
    return `<article class="card knowledge-card knowledge-detail state-${p.id}" data-knowledge-id="${esc(k.id)}"><header class="knowledge-detail-heading"><div class="knowledge-preview-top">${primaryShareUseHTML(k,c,true)}${knowledgeStateHTML(parts.length?{...p,label:"知识"+p.label}:p)}<span class="knowledge-preview-kind">${esc(SOURCE_KINDS[evidenceKind])}</span></div><h1 id="knowledge-detail-title" tabindex="-1">${esc(cleanKnowledgeTitle(k.status==='inbox'&&c?.sourceBrief?.title||k.title))}</h1><p class="knowledge-author">${esc(k.sourceTitle||c?.sourceTitle||"我的收藏")}${video?' · '+(duration?durationLabel(duration):'片长待确认'):''}</p>${p.notice?`<p class="knowledge-update-note">${esc(p.notice)}</p>`:""}${limitNote}<div class="knowledge-detail-actions">${actions}${sourceLink}${knowledgeAskButton(k.id)}</div>${progress}
    ${!parts.length?dates:''}</header>
    <div class="resource-actions">
    <button type="button" class="text-button trial-quick" data-trial-card="${esc(k.id)}">${icon('bookmark')} 留到下次${k.trialIdeas?.length?' · '+k.trialIdeas.length+' 条':''}</button>
    ${topicInvitation(s,k)}
    ${!parts.length?moreVideo:''}
    ${c?.savedFor?.length?`<p class="small muted">我的用途 · ${esc(c.savedFor.join('、'))}</p>`:''}
    </div>
    ${hasOverview?sourceBriefHTML(c.sourceBrief,{draft:true,durationMs:c.resolvedSource?.durationMs}):''}
    <div id="knowledge-video">${shareFeatureDisplay(k)}${followAlongDetailHTML(k,c)}${!parts.length&&video&&!k.followAlong&&type!=='follow_along'&&k.primaryShareUse!=='follow'?`<div class="video-next"><span>可同步跟着原片练习？</span><button class="secondary" data-follow-edit="${esc(k.id)}">设为跟练</button></div>`:''}</div>
    ${parts.length?`<section class="knowledge-detail-section media-first" id="knowledge-practice">${media}</section>`:''}
    ${parts.length&&moreVideo.trim()?'<div class="resource-actions">'+moreVideo+'</div>':''}
    ${hasOverview?'':sourceBriefHTML(shown.sourceBrief||c?.sourceBrief,{draft:k.status!=='saved'||!shown.sourceBrief,durationMs:c?.resolvedSource?.durationMs})}${authorStatementsHTML(shown.authorStatements)}${type==='follow_along'?'<details class="follow-supporting"><summary>查看来源笔记与可选动作</summary>':''}
    <section id="knowledge-reading" class="knowledge-detail-section notebook-content"><div class="notebook-section-heading"><span>阅读笔记</span><h2>内容与观点</h2></div>${k.linkOnly?'':`<p class="notebook-use-note">${useNote}</p>`}${shown.sourceBrief||c?.sourceBrief?'<details><summary>补充摘要</summary>':''}${notebookSummaryHTML(shown,badTranscript&&k.status!=='saved'?'未取得可用画面；现有字幕疑似歌词，不能据此提取动作。':k.linkOnly?k.text||'原链接已保存。':k.text)}${shown.sourceBrief||c?.sourceBrief?'</details>':''}${lowTrust(trust)?`<p class="knowledge-trust-note">${icon("info")}${esc(TRUST_LEVELS[trust])}；入库不代表已经专业验证。</p>`:""}${notebook.count?`<p class="notebook-count">共 ${notebook.count} 条观点 · 每条可展开查看来源依据</p>`:""}<div class="knowledge-claims">${claimsHTML}</div>${k.packImageIds?.length?`<div class="pack-images">${k.packImageIds.map(id=>`<img data-local-image="${esc(id)}" alt="资料包配图">`).join('')}</div>`:''}${parts.length?'':media}${planDetail}${images.references}${k.activityIds?.length&&(!parts.length||finished!==parts.length)?`<div class="notebook-linked"><span class="small muted">已关联的动作</span><div class="tags">${k.activityIds.map(id=>`<button class="badge" data-detail="${esc(id)}">${esc(getActivity(id)?.name||id)}</button>`).join("")}</div></div>`:""}${normalizeTopics(k.topics).length?`<div class="tags">${normalizeTopics(k.topics).map(t=>`<button class="badge topic" data-knowledge-topic="${esc(t)}"># ${esc(t)}</button>`).join("")}</div>`:""}</section>${type==='follow_along'?'</details>':''}
    <section class="knowledge-detail-section notebook-record"><details class="knowledge-source-record"><summary>来源记录</summary>${parts.length?dates:''}${knowledgeFlowHTML(p)}<p class="small muted">${status}</p>${transcript}${c?.ingestWarning?`<p class="knowledge-update-note">${esc(c.ingestWarning)}</p>`:""}${c?.ingestStatus==="failed"?`<details class="knowledge-error"><summary>查看本次未完成的原因</summary><p>${esc(c.ingestError||"链接已保留，可稍后重试。")}</p>${c.lastIngestAttempt?.id?`<p class="small muted">任务 ${esc(c.lastIngestAttempt.id.slice(0,8))} · ${esc(c.lastIngestAttempt.pipelineVersion||"")}</p>`:""}</details>`:""}${k.title!==cleanKnowledgeTitle(k.title)?`<details><summary>原始标题</summary><p>${esc(k.title)}</p></details>`:""}</details></section>
    <section class="knowledge-detail-section notebook-feedback"><h2>我的实践</h2>${personalIdeasHTML(k)}<p class="small muted">记录你怎么用这条收藏、实际感受和下次的打算。</p><button class="secondary" data-feedback-open="${esc(k.id)}">我的实践与反馈${(s.sourceFeedback||[]).filter(x=>x.knowledgeId===k.id).length?` · ${(s.sourceFeedback||[]).filter(x=>x.knowledgeId===k.id).length} 条`:''}</button></section>
    <section class="knowledge-detail-section knowledge-more"><h2>更多操作</h2>${k.useInPlanning?'<p class="small muted">已允许作为训练安排参考，仍受当天安全与器械条件限制。</p>':""}<div class="knowledge-management"><button type="button" class="secondary" data-issue-at="knowledge" data-issue-source="${esc(k.id)}">记一条整理问题</button>${c?.rawUrl&&!queued?`<button class="secondary" data-organize-share="${esc(c.id)}">AI 整理</button>`:''}${c?.rawUrl&&k.status==='inbox'&&!queued&&!c.cardDraft?`<button class="secondary" data-link-bookmark="${esc(c.id)}">只收藏</button>`:''}${k.status==='saved'&&safeURL(sourceUrl)&&!video&&!k.followAlong&&type!=='follow_along'?`<button class="secondary" data-follow-edit="${esc(k.id)}">设为跟练资源</button>`:''}${k.status==="saved"&&!k.linkOnly&&hasText&&(hasPractice||['movement_demo','mixed'].includes(type)||!type)?`<button class="secondary" data-extract-activities="${esc(k.id)}">${icon("plus")} 提取动作</button>`:""}<button class="secondary" data-edit-knowledge="${esc(k.id)}">${icon("edit")} 编辑内容</button></div>${moreActions?`<details class="knowledge-reprocess"><summary>重新整理与其他操作</summary><div class="knowledge-management">${makeBrief}${moreActions}</div></details>`:""}<div class="knowledge-management"><button class="secondary knowledge-delete" data-delete-knowledge="${esc(k.id)}">删除这条知识</button></div></section></article>`;
  }).join('');
  if(detailId){
    const c=rows[0]&&captureFor(rows[0]);
    const hasOutline=c&&sourceOutline(c,rows[0]);
    return `<div class="knowledge-detail-page"><div class="source-detail-nav"><button class="text-button knowledge-back" data-action="knowledge-back">← 返回资料库</button>
      ${hasOutline?`<button class="text-button" data-source-outline="${esc(c.id)}">回看目录</button>`:''}
      ${cards?'<button class="text-button reading-jump" data-jump="knowledge-reading">查看笔记 ↓</button>':''}</div>${cards||empty('这条内容已不存在','可以返回知识库查看其他收藏。')}</div>`;
  }
  return `<section class="collection-actions"><details class="shelf-tools"><summary>更多工具 ${icon('chevron')}</summary><div class="shelf-tools-line"><button class="text-button" data-all-specialties>管理专项</button>${packButton("knowledge")}</div><div class="knowledge-secondary-actions"><button class="secondary" data-action="book" aria-label="书摘" title="书摘与读书笔记">${icon('bookmark')}<span>书摘</span></button><button class="secondary" data-action="knowledge-search" aria-label="AI 搜索" title="AI 联网搜索">${icon('search')}<span>AI 搜索</span></button><button class="secondary" data-action="add-knowledge" aria-label="写想法" title="写下自己的想法">${icon('edit')}<span>写想法</span></button></div></details></section><div class="filter-pills">${[['all','全部内容'],['inbox','未入库'],['saved','已入库']].map(([v,l])=>`<button class="pill ${v===filter?'selected':''}" data-knowledge-filter="${v}">${l}</button>`).join('')}</div><div class="filter-pills kind-pills" role="group" aria-label="按来源筛选">${[['','全部来源'],...Object.entries(SOURCE_KINDS)].map(([v,l])=>`<button class="pill ${v===kind?'selected':''}" data-knowledge-kind="${v}">${l}</button>`).join('')}</div>${(()=>{const topics=corpusTopics(s);return topics.length?`<div class="filter-pills topic-pills" role="group" aria-label="按主题筛选">${topic?`<button class="pill selected" data-knowledge-topic="">#${esc(topic)} ✕</button>`:''}${topics.filter(t=>t.topic!==topic).slice(0,20).map(t=>`<button class="pill" data-knowledge-topic="${esc(t.topic)}">#${esc(t.topic)} <small>${t.count}</small></button>`).join('')}</div>`:'';})()}${(()=>{const u=storageUsage(s);return u.level==='ok'?'':`<div class="notice ${u.level==='full'?'error':''}">本机存储已用 ${u.text}。${u.level==='full'?'快满了，请先导出备份；之后会迁到容量更大的存储。':'书只存摘录和笔记，不存全文。'}</div>`;})()}<div class="knowledge-grid">${cards||empty('这里还没有内容','收藏一条分享，或换一个分类。')}</div>${topicSectionHTML(s)}${methodSectionHTML(s)}<details class="collection-about"><summary>本机存储已用 ${storageUsage(s).text} · 查看解析范围</summary><p class="prototype-note">视频接入上限 30 分钟；15 分钟内支持解析器证据和关键帧，15～30 分钟通过阿里云 FC 生成 Omni 音画摘要和分段截图（口播非逐字稿，保存前请核对）；Cloudflare 对超过 15 分钟的视频会提示切换线路。小红书图文只整理正文。需要在「我的 → 数据、备份与 AI → 自动视频整理」配置你自己的云端服务；失败也会保留原始链接。</p></details>`;
}
export function bodyHTML(s,accountEntry='') {
  const p=s.profile;
const latest=[...s.observations].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))[0];
  return `<div class="personal-page">
   <header class="journal-head"><h1>我的</h1><button class="text-button appearance-open" data-action="appearance">${icon('sun')} 外观</button><button class="primary" data-action="observation">${icon('plus')} 记身体状态</button></header>
   ${accountEntry}
   <section class="mood-line">
    <div><span>${latest?'最近随记 · '+dateText(latest.createdAt):'身体状态'}</span>
      <p>${latest?esc(latest.text):'还没有身体随记'}</p></div>
    <button class="text-button" data-action="memories">个人经历 ${icon('chevron')}</button>
   </section>
   <nav class="personal-quick" aria-label="常用入口">
     <button class="secondary" data-jump="equipment">${icon('strength')} 常用器械</button>
     <button class="secondary" data-action="self-check">${icon('today')} 能力自评</button>
   </nav>
   <div class="personal-settings">
      <details class="personal-group"><summary><span>${icon('body')}身体档案与训练偏好</span><small>${esc(goals[p.focus]||'')}</small></summary><form id="profile-form" class="card profile-form"><label>怎么称呼你<input name="name" value="${esc(p.name)}" maxlength="30" placeholder="你的称呼（可选）"></label><div class="field-row profile-setup-row">${choiceGroup('experience','训练经历',{beginner:'刚开始',regular:'有规律训练'},p.experience)}<label>默认训练重点<select name="focus">${Object.entries(goals).map(([v,l])=>`<option value="${v}" ${p.focus===v?'selected':''}>${l}</option>`).join('')}</select></label></div><label class="check-pill wide"><input type="checkbox" name="skipWarmup" ${p.skipWarmup?'checked':''}><span>不习惯热身，直接开练（自动安排时跳过热身与放松）</span></label><div class="field-row"><label>年龄段（可选）<select name="ageRange">${[['','暂不填写'],['under18','未满18岁'],['18-39','18–39岁'],['40-64','40–64岁'],['65+','65岁及以上']].map(([v,l])=>`<option value="${v}" ${p.ageRange===v?'selected':''}>${l}</option>`).join('')}</select></label><label>常参与的运动<input name="preferredSports" maxlength="200" value="${esc(p.preferredSports||'')}" placeholder="例如：羽毛球、跑步"></label></div><div class="field-row"><label>平均睡眠（小时，可选）<input name="sleepHours" type="number" min="0" max="24" step="0.5" value="${p.sleepHours??''}"></label><label>日均久坐（小时，可选）<input name="sittingHours" type="number" min="0" max="24" step="0.5" value="${p.sittingHours??''}"></label></div><label>最近想改善什么<textarea name="goalText" placeholder="例如：工作间隙多活动；提高羽毛球步伐协调性" maxlength="2000">${esc(p.goalText)}</textarea></label><fieldset id="equipment"><legend>我可以使用的器械</legend><div class="equipment-checks">${Object.entries(equipmentLabels).map(([v,l])=>`<label class="check-pill"><input type="checkbox" name="equipment" value="${v}" ${p.equipment.includes(v)?'checked':''}><span>${l}</span></label>`).join('')}</div></fieldset><label>需要留意的身体情况<textarea name="bodyNotes" placeholder="可选：既往受伤、近期不适、专业人员给出的限制……" maxlength="4000">${esc(p.bodyNotes)}</textarea></label><p class="helper left">写明疼痛部位时，安排会排除相关拉伸、负重和支撑动作；想强化某部位是训练目标。诊断、医嘱和说不清的限制仍需先确认，程序不会推断病因。</p><div class="profile-save"><button class="primary" type="submit">保存我的设置 ${icon('check')}</button></div></form></details>
      <details class="personal-group"><summary><span>${icon('today')}个人能力记录</span><small>${s.assessments?.length||0} 条</small></summary>${capacityHTML(s)}</details>
      <details class="personal-group"><summary><span>${icon('library')}数据、备份与 AI</span></summary>${privacyHTML(s)}</details>
   </div>
   <div class="personal-links">
     <button data-issues>纠错与改进 ${icon('chevron')}</button>
     <button data-nav="topics">我的专项 ${icon('chevron')}</button>
     <button data-action="month-review">月度复盘 ${icon('chevron')}</button>
   </div></div>`;
}
