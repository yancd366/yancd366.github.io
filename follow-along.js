import {TRAINING_GOALS,savedGoalIds,goalsInText,goalMatch} from './training-features.js';
// Whole-video resources, separate from exercise extraction and workout records.
// All matching and validation is local. Nothing here fetches media or calls AI.
import {bodyRegions,places,equipmentLabels,activityById} from './catalog.js';
import {safeURL,availableEquipment} from './domain.js';
import {safetyBlock,excludedPainRegions,regionsInText,movementIntent} from './safety.js';
import {abilityBlock} from './abilities.js';
import {esc,icon} from './ui.js';
import {cleanKnowledgeTitle} from './knowledge-presentation.js';

export const VIDEO_CONTEXTS={morning:'晨起',office:'办公间隙',bedtime:'睡前',warmup:'热身',main:'正式训练',cooldown:'放松收尾',travel:'出差旅行'};
const paceLabels={continuous:'可同步跟练',pause:'需要暂停练习',segment:'只跟其中一段'};
const floorLabels={unknown:'未核对',standing:'原地站立',mat:'需铺垫或躺卧',moving:'需要移动空间'};
const impactLabels={unknown:'未核对',low:'无跳跃、低冲击',jump:'包含跳跃或落地'};
const conditions={pace:paceLabels,space:floorLabels,impact:impactLabels};
export function followRequirements(v){
  const extras={};
  for(const [key,allowed] of Object.entries(conditions)){
    if(v[key]==null)continue;
    if(typeof v[key]!=='string'||!Object.hasOwn(allowed,v[key]))throw Error('跟练方式、空间或冲击条件无效。');
    extras[key]=v[key];
  }
  if(v.practiceMinutes!=null){
    if(!Number.isInteger(v.practiceMinutes)||v.practiceMinutes<1||v.practiceMinutes>1440)throw Error('预计实练时长应为 1～1440 整分钟。');
    extras.practiceMinutes=v.practiceMinutes;
  }
  return extras;
}
function matchesConditions(r,text){
  if(r.pace&&r.pace!=='continuous')return false;
  if(/无跳跃|低冲击|静音|楼下|不跳/.test(text)&&r.impact!=='low')return false;
  if(/只能站|原地站|狭小|小空间|没法躺|站着练/.test(text)&&r.space!=='standing')return false;
  return true;
}
function recentPreference(feedback){
  const latest=new Map();
  for(const entry of feedback||[]){
    const old=latest.get(entry.knowledgeId);
    if(!old||(entry.date+entry.updatedAt)>=(old.date+old.updatedAt))latest.set(entry.knowledgeId,entry);
  }
  return id=>latest.get(id)?.nextUse;
}
const levels={unknown:'还不确定',beginner:'入门也可跟练',regular:'需要规律训练基础'};
const unique=xs=>[...new Set(xs)];
const validDuration=ms=>typeof ms==='number'&&Number.isFinite(ms)&&ms>0&&ms<=86400000;
const sourceFor=(knowledge,capture)=>{
  const original=safeURL(capture?.rawUrl),edited=safeURL(knowledge.url);
  // An edited card URL must not borrow the old capture's duration or body tags.
  if(original&&edited&&original.split('#')[0]!==edited.split('#')[0])return null;
  return original||edited;
};
export function followAlongDuration(knowledge,capture){
  if(knowledge.followAlong&&sourceFor(knowledge,capture)!==knowledge.followAlong.sourceUrl)return {ms:null,source:null,label:'来源变化，时长需重新确认'};
  const actual=capture?.resolvedSource?.durationMs;
  if(validDuration(actual))return {ms:actual,source:'provider',label:'视频文件时长'};
  const user=knowledge.followAlong?.userDurationMs;
  return validDuration(user)?{ms:user,source:'user',label:'你填写的时长'}:{ms:null,source:null,label:'视频时长待补充'};
}
export function durationLabel(ms){
  if(!validDuration(ms))return '时长待补充';
  const seconds=Math.ceil(ms/1000),m=Math.floor(seconds/60),s=seconds%60;
  return `${m?`${m} 分钟`:''}${s?`${m?' ':''}${s} 秒`:''}`;
}
// Used by backup validation too: unknown fields never silently mean "no equipment".
export function validateFollowAlong(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1)throw new Error('跟练资源格式无效。');
  const list=(key,vocabulary)=>{
    if(!Array.isArray(value[key])||value[key].length>Object.keys(vocabulary).length||value[key].some(x=>!Object.hasOwn(vocabulary,x))||unique(value[key]).length!==value[key].length)throw new Error('跟练资源的部位、器械或场地无效。');
  };
  if(value.trainingGoals!=null)list('trainingGoals',TRAINING_GOALS);
  if(value.contexts!=null)list('contexts',VIDEO_CONTEXTS);
  if(value.how!=null&&(typeof value.how!=='string'||value.how.length>400))throw Error('跟练方法格式无效。');
  if(value.allowAssistant!=null&&typeof value.allowAssistant!=='boolean')throw Error('跟练引用设置无效。');
  if(value.independent!=null&&typeof value.independent!=='boolean')throw Error('跟练确认状态无效。');
  list('primaryRegions',bodyRegions);list('secondaryRegions',bodyRegions);list('places',places);list('equipment',equipmentLabels);
  if(value.primaryRegions.some(x=>value.secondaryRegions.includes(x)))throw new Error('主要与辅助部位不能重复。');
  if(!['unknown','beginner','regular'].includes(value.level)||typeof value.equipmentKnown!=='boolean'||typeof value.recommend!=='boolean'||typeof value.description!=='string'||value.description.length>200||!safeURL(value.sourceUrl)||typeof value.confirmedAt!=='string'||!Number.isFinite(Date.parse(value.confirmedAt))||value.userDurationMs!==null&&!validDuration(value.userDurationMs))throw new Error('跟练资源的时长或确认信息无效。');
  followRequirements(value);
  if(value.recommend&&value.pace&&value.pace!=='continuous')throw Error('需要暂停或只练片段时，请关闭整套推荐。');
  return value;
}
export function followAlongResource(knowledge,capture){
  if(!knowledge.followAlong||knowledge.status!=='saved'&&!knowledge.followAlong.independent)return null;
  try{validateFollowAlong(knowledge.followAlong);}catch{return null;}
  const resource=knowledge.followAlong,url=sourceFor(knowledge,capture);
  if(!url||url!==resource.sourceUrl)return null;
  const duration=followAlongDuration(knowledge,capture);
  const missing=[!resource.primaryRegions.length&&'主要部位',!duration.ms&&'实际时长',!resource.places.length&&'场地',!resource.equipmentKnown&&'器械要求',resource.level==='unknown'&&'训练基础要求'].filter(Boolean);
  const budgetMs=Math.max(duration.ms||0,(resource.practiceMinutes||0)*60000);
  return {...resource,budgetMs,trainingGoals:resource.trainingGoals??savedGoalIds(knowledge),id:knowledge.id,title:cleanKnowledgeTitle(knowledge.title),creator:knowledge.sourceTitle||capture?.sourceTitle||'我的收藏',url,duration,missing};
}
export function saveFollowAlong(state,id,input,now=new Date()){
  const knowledge=state.knowledge.find(k=>k.id===id),capture=state.captures?.find(c=>c.knowledgeId===id);
  if(!knowledge||knowledge.status!=='saved'&&!(knowledge.status==='inbox'&&input.independent&&input.isFollowAlong))throw new Error('请先将有原链接的内容确认入库。');
  if(!sourceFor(knowledge,capture))throw new Error('卡片链接与原始来源不一致。请在“编辑内容”中恢复原链接，或将新链接另行收藏，不能沿用旧视频的资料。');
  if(capture&&knowledge.followAlong&&knowledge.followAlong.sourceUrl!==sourceFor(knowledge,capture))throw new Error('原始来源已经变化，请将新链接另行收藏后确认跟练，避免沿用旧视频资料。');
  if(!input.isFollowAlong)throw new Error('请先确认这是一套可直接打开跟练的视频。');
  const raw=String(input.minutes??'').trim(),minutes=raw===''?null:Number(raw);
  if(minutes!==null&&(!Number.isFinite(minutes)||minutes<=0||minutes>1440))throw new Error('请填写实际视频时长，范围为 0～1440 分钟，不知道就留空。');
  const estimated=String(input.practiceMinutes??'').trim();
  const extra=followRequirements({...input,practiceMinutes:estimated?Number(estimated):null});
  const value={version:1,...extra,how:String(input.how||'').trim().slice(0,400),
    trainingGoals:unique(input.trainingGoals??savedGoalIds(knowledge)),contexts:unique(input.contexts||[]),
    independent:knowledge.status==='inbox',...(input.allowAssistant==null?{}:{allowAssistant:input.allowAssistant===true}),sourceUrl:sourceFor(knowledge,capture),description:String(input.description||'').trim().slice(0,200),primaryRegions:unique(input.primaryRegions||[]),secondaryRegions:unique(input.secondaryRegions||[]),places:unique(input.places||[]),equipment:unique(input.equipment||[]),equipmentKnown:Boolean(input.equipmentKnown),level:input.level||'unknown',recommend:Boolean(input.recommend),userDurationMs:validDuration(capture?.resolvedSource?.durationMs)||minutes===null?null:Math.round(minutes*60000),confirmedAt:now.toISOString()};
  validateFollowAlong(value);
  const resource=followAlongResource({...knowledge,followAlong:value},capture);
  if(resource.recommend&&resource.missing.length)throw new Error(`推荐前还需确认：${resource.missing.join('、')}。也可关闭“用于跟练推荐”，先保存。`);
  if(knowledge.primaryShareUse==='bookmark')knowledge.primaryShareUse='follow';
  knowledge.followAlong=value;knowledge.updatedAt=now.toISOString();return value;
}
export function followAlongRecommendations(state,request={}){
  const selected=state.settings?.planningReferences,mode=selected?.mode||(state.settings?.useCorpus===false?'none':'auto');
  if(mode==='none'||state.settings?.useCorpus===false||state.draft?.startedAt)return {rows:[],reason:''};
  const all=(state.knowledge||[]).filter(k=>k.primaryShareUse!=='bookmark').map(k=>followAlongResource(k,state.captures?.find(c=>c.knowledgeId===k.id))).filter(r=>r?.recommend);
  if(!all.length)return {rows:[],reason:''};
  const blocked=safetyBlock(state.profile,request)||abilityBlock(state.assessments||[]);
  if(blocked||state.draft?.pausedForDiscomfort)return {rows:[],reason:'当前有待明确的身体限制，暂不推荐整套跟练；收藏仍可在知识库查看。'};
  if(excludedPainRegions(state.profile,request).length||request.readiness&&request.readiness!=='normal')return {rows:[],reason:'整套视频的支撑和负荷无法逐项核实；疼痛或状态不佳时暂不自动推荐跟练。'};
  if(request.avoid?.length||/避开|避免|不要|别做|不想|不能|不做|少练/.test([request.userText,request.bodyToday,request.preferences].filter(Boolean).join(' ')))return {rows:[],reason:'本次有需避开的动作或部位，暂不自动推荐无法逐项核对的整套视频。'};
  const text=[request.userText,request.preferences].filter(Boolean).join(' ');
  if(/疲惫|状态不好|不舒服|不适|不练|不推荐|不要|不能|不想/.test(text))return {rows:[],reason:'今天有额外限制，请先从单个动作核对。'};
  const wanted=unique((request.targetRegions?.length?request.targetRegions:regionsInText(text)).filter(x=>Object.hasOwn(bodyRegions,x)));
  const contexts=Object.keys(VIDEO_CONTEXTS).filter(k=>({
    morning:/晨起|早上|起床/,office:/办公间隙|工间|工位/,bedtime:/睡前|入睡前/,
    warmup:/热身/,main:/正式训练/,cooldown:/收尾|练后放松/,travel:/出差|旅行/
  })[k].test(text));
  const trainingGoals=goalsInText(text);
  if(!trainingGoals.length&&!wanted.length&&['strength','mobility','coordination','cardio'].includes(request.focus)){
    trainingGoals.push(request.focus==='cardio'?'endurance':request.focus);
  }
  const lookup=text.replace(/跟练|视频|训练|动作|推荐|我的|想要|可以|帮我/g,'');
  const related=new Set();
  for(const k of state.knowledge.filter(k=>k.followAlong?.recommend)){
    const names=(k.activityIds||[]).map(id=>activityById(id)?.name).filter(Boolean);
    if(names.some(n=>n.length>=2&&lookup.includes(n))||[k.title,k.followAlong?.description,...(k.topics||[])].filter(Boolean).some(v=>{
      const parts=String(v).match(/[\u4e00-\u9fa5]{2,}/g)||[];
      return parts.some(part=>Array.from(part).some((_,i)=>i+3<=part.length&&lookup.includes(part.slice(i,i+3))));
    }))related.add(k.id);
  }
  const specific=lookup.replace(/(?:想练|想试试|有什么|有没有|找一套|有哪些|给我|适合|可以|这次|一套|一个|在家|家里|居家|办公[室]?|健身房|需要|只有|分钟|无器械|徒手|现在|今天|推荐|[一二两三四五六七八九十]+)/g,'').replace(/[^\u4e00-\u9fa5a-z]/gi,'');
  const generic=/跟练/.test(text)&&!wanted.length&&!trainingGoals.length&&!contexts.length&&specific.length<2;
  if(!wanted.length&&!trainingGoals.length&&!contexts.length&&!related.size&&!generic)return {rows:[],reason:'选择部位、目标或场景后查看可用跟练。'};
  if(!places[request.place])return {rows:[],reason:''};
  const equipment=/无器械|徒手|不用器械/.test(text)?[]:availableEquipment(state.profile,request);
  const preference=recentPreference(state.sourceFeedback);
  const rows=all.filter(r=>!['pause','review'].includes(preference(r.id))&&matchesConditions(r,text)&&!r.missing.length&&r.places.includes(request.place)&&r.equipment.every(x=>equipment.includes(x))&&
    (r.level!=='regular'||state.profile.experience==='regular')&&(mode!=='selected'||selected.selectedIds?.includes(r.id))&&
    (!Number.isFinite(request.minutes)||r.budgetMs<=request.minutes*60000))
    .map(r=>({...r,topic:related.has(r.id),scene:contexts.find(id=>r.contexts?.includes(id)),
      goalScore:goalMatch(trainingGoals,r.trainingGoals),primaryHits:wanted.filter(x=>r.primaryRegions.includes(x)),secondaryHits:wanted.filter(x=>r.secondaryRegions.includes(x))}))
    .filter(r=>(!contexts.length||r.scene)&&(!wanted.length||r.primaryHits.length||r.secondaryHits.length||(!request.targetRegions?.length&&r.topic))&&
      (!trainingGoals.length||r.goalScore>0)&&((wanted.length||trainingGoals.length||contexts.length)||r.topic||generic&&!related.size))
    .sort((a,b)=>Number(b.topic)-Number(a.topic)||b.goalScore-a.goalScore||b.primaryHits.length-a.primaryHits.length||b.secondaryHits.length-a.secondaryHits.length||Number(preference(b.id)==='again')-Number(preference(a.id)==='again')||b.confirmedAt.localeCompare(a.confirmedAt))
    .slice(0,3).map(r=>{
      const hits=r.primaryHits.length?r.primaryHits:r.secondaryHits;
      const reasons=[
        preference(r.id)==='again'&&'你标过下次还想用',
        r.practiceMinutes&&('预计实练 '+r.practiceMinutes+' 分钟'),
        r.topic&&'关联的动作或主题',
        r.scene&&VIDEO_CONTEXTS[r.scene],
        r.goalScore>0&&`匹配训练目标 · ${trainingGoals.filter(id=>goalMatch([id],r.trainingGoals)).map(id=>TRAINING_GOALS[id]).join('、')}`,
        hits.length>0&&`${r.primaryHits.length?'主要匹配':'辅助涉及'}：${hits.map(x=>bodyRegions[x].label).join('、')} · 覆盖本次 ${r.primaryHits.length+r.secondaryHits.length}/${wanted.length} 个目标部位`
      ];
      return {...r,reason:reasons.filter(Boolean).join(' · ')||'符合本次时间、场地与器械条件'};
    });
  return {rows,reason:rows.length?'':'没有符合本次部位、时长、场地和器械条件的已确认跟练视频。'};
}
export function followAlongRecommendationsHTML(state,request,ranked=null){
  const result=followAlongRecommendations(state,request);
  if(ranked)result.rows=ranked;
  if(!result.rows.length&&!result.reason)return '';
  return `<section class="follow-along-recommendations" aria-labelledby="follow-along-title"><div class="follow-along-heading"><span>${icon('play')}</span><div><small>另一种练法</small><h2 id="follow-along-title">也可以选择跟练视频</h2></div></div><p class="small muted">作为当前安排的替代选择，不会额外叠加训练；打开视频不算练完。</p>${result.rows.map(r=>`<article class="follow-along-option"><div class="follow-along-duration">${icon('play')} ${durationLabel(r.duration.ms)}<small>${esc(r.duration.label)}</small></div><div class="follow-along-option-copy"><h3>${esc(r.title)}</h3>${r.description?`<p>${esc(r.description)}</p>`:''}${r.how?`<p>${esc(r.how)}</p>`:''}<span class="small muted">${esc(r.reason)}</span>${r.quote?`<details><summary>AI 推荐依据</summary><blockquote>${esc(r.quote)}</blockquote></details>`:''}<span class="small muted">${esc(r.creator)} · ${r.equipment.map(x=>equipmentLabels[x]).join('、')||'无需器械'}</span></div><div class="follow-along-option-actions">${!state.draft?.sceneId?`<button class="secondary" data-choose-video="${esc(r.id)}">选这套跟练</button>`:''}<a class="secondary" data-follow-open="${esc(r.id)}" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">打开原视频 ${icon('arrow')}</a><button class="secondary" data-record-video="${esc(r.id)}">记跟练</button><button class="text-button" data-open-knowledge="${esc(r.id)}">查看笔记</button></div></article>`).join('')||`<p class="follow-along-empty">${esc(result.reason)}</p>`}</section>`;
}
export function followAlongDetailHTML(knowledge,capture){
  const r=followAlongResource(knowledge,capture);
  if(!r&&!knowledge.followAlong&&knowledge.contentType!=='follow_along'&&knowledge.primaryShareUse!=='follow')return '';
  const duration=r?.duration||followAlongDuration(knowledge,capture);
  const tags=[...(r?.primaryRegions||[]).map(id=>bodyRegions[id].label),...(r?.trainingGoals||[]).map(id=>TRAINING_GOALS[id])];
  const scope=[...(r?.places||[]).map(id=>places[id]),...(r?.contexts||[]).map(id=>VIDEO_CONTEXTS[id])];
  const status=r?(r.missing.length?'待补充 · '+r.missing.join('、'):r.recommend?'已允许相关训练推荐':'仅收藏，暂不用于跟练推荐'):
    knowledge.followAlong?'来源或资料已变化，请重新确认。':'先核对原片能否同步跟练。';
  return `<section class="follow-along-resource">
    <div class="resource-heading"><h2>${r?.pace&&r.pace!=='continuous'?'分段练习':'整套跟练'}</h2><strong>${durationLabel(duration.ms)}</strong></div>
    ${r?.description?`<p>${esc(r.description)}</p>`:!r?'<p>原链接已保留，可单独提取动作。</p>':''}
    ${r?`<div class="video-facts">
       ${tags.length?`<span>练什么</span><b>${esc(tags.join(' · '))}</b>`:''}
       ${r.how?`<span>怎么练</span><b>${esc(r.how)}</b>`:''}
       ${scope.length?`<span>适合场景</span><b>${esc(scope.join(' · '))}</b>`:''}
       <span>器械条件</span><b>${esc(r.equipment.map(id=>equipmentLabels[id]).join('、')||(r.equipmentKnown?'无需器械':'未确认'))}</b>
       <span>训练基础</span><b>${levels[r.level]}</b>
       ${r.practiceMinutes?`<span>预计实练</span><b>${r.practiceMinutes} 分钟</b>`:''}
       <span>方式与条件</span><b>${[paceLabels[r.pace||'continuous'],r.space&&r.space!=='unknown'&&floorLabels[r.space],r.impact&&r.impact!=='unknown'&&impactLabels[r.impact]].filter(Boolean).join(' · ')}</b>
    </div>`:''}
    <p class="small muted">${esc(status)} · ${esc(duration.label)}</p>
    <div class="video-buttons">
    ${r?`<button class="primary" data-record-video="${esc(r.id)}">记录本次跟练</button>`:''}
    <button class="secondary" data-follow-edit="${esc(knowledge.id)}">${r?'修改跟练资料':'确认跟练资料'}</button></div></section>`;
}

export function followAlongFormHTML(knowledge,capture){
  const aligned=!knowledge.followAlong||knowledge.followAlong.sourceUrl===sourceFor(knowledge,capture);
  const r=aligned?knowledge.followAlong||{}:{},duration=followAlongDuration(knowledge,capture);
  const brief=aligned?(capture?.sourceBrief||knowledge.sourceBrief):null;
  const features=aligned?knowledge.trainingFeatures:null;
  const suggest=brief?.trainingFeatures;
  const options=(key,values)=>Object.entries(values).map(([id,name])=>`<option value="${id}" ${id===r[key]?'selected':''}>${name}</option>`).join('');
  const suggestedConditions=[...(suggest?.equipment||[]).map(x=>x.value==='none'?'可能无需器械':equipmentLabels[x.value]),...(suggest?.places||[]).map(x=>places[x.value]),...(brief?.bodyRegions||[])].filter(Boolean);

  const field=(key,dict,selected=[])=>`<div class="equipment-checks">${Object.entries(dict).map(([id,label])=>`<label class="check-pill">
    <input type="checkbox" name="${key}" value="${esc(id)}" ${selected.includes(id)?'checked':''}><span>${esc(label)}</span></label>`).join('')}</div>`;
  const labels=Object.fromEntries(Object.entries(bodyRegions).map(([id,x])=>[id,x.label]));
  const suggested=goalsInText([knowledge.title,knowledge.text,capture?.cardDraft?.summary,brief?.summary,...(brief?.tags||[])].filter(Boolean).join(' '));
  const mentioned=regionsInText([knowledge.title,...(knowledge.claims||[]).map(c=>c.evidenceQuote||c.text)].join(' ')).filter(x=>labels[x]);
  const hint=unique([...suggestedConditions,...suggested.map(id=>TRAINING_GOALS[id]),...mentioned.map(id=>labels[id])]).join('、');
  const separate=knowledge.status!=='saved';
  return `<form id="follow-along-form" data-id="${esc(knowledge.id)}">
    <div class="follow-form-error notice error" role="alert" hidden></div>
    <p class="small muted">${esc(cleanKnowledgeTitle(knowledge.title))}${separate?' · 这次只保存跟练资料，知识草稿仍待核对。':''}</p>
    ${!aligned?'<p class="notice">来源已变化，旧的部位、条件和时长已清空，请重新核对。</p>':''}
    <label class="checkbox-line"><input type="checkbox" name="isFollowAlong" required ${aligned&&knowledge.followAlong?'checked':''}>我已核对这条视频的练习方式和节奏</label>
    <label>练习方式<select name="pace">${options('pace',paceLabels)}</select></label>
    <label>原片时长（分钟）<input type="number" name="minutes" min="0.01" max="1440" step="0.01" inputmode="decimal"
      ${duration.source==='provider'?'readonly':''} value="${duration.ms?Math.round(duration.ms/60000*100)/100:''}" placeholder="未知留空，不用建议训练量代替"></label>
    <label>预计实练分钟（可选）<input type="number" name="practiceMinutes" min="1" max="1440" step="1" value="${r.practiceMinutes||''}" placeholder="例如含暂停共 15 分钟"></label>
    <details class="compact-options"><summary>空间与冲击（选填）</summary>
      <label>空间<select name="space">${options('space',floorLabels)}</select></label>
      <label>冲击<select name="impact">${options('impact',impactLabels)}</select></label>
    </details>
    <label>一句话介绍<input maxlength="200" name="description" value="${esc(r.description)}" placeholder="练习内容或系列名称"></label>
    <label>怎么练（可选）<textarea rows="2" maxlength="400" name="how" placeholder="动作顺序、节奏、分段和休息等，以原片为准">${esc(r.how)}</textarea></label>
    ${hint&&!r.version?`<p class="small muted">可核对的线索有 ${esc(hint)}。请按实际内容选择。</p>`:''}
    <fieldset><legend>主要部位</legend>${field('primaryRegions',labels,r.primaryRegions)}</fieldset>
    <fieldset><legend>训练目标（可多选）</legend>${field('trainingGoals',TRAINING_GOALS,r.trainingGoals||savedGoalIds(knowledge))}</fieldset>
    <fieldset><legend>适用场地</legend>${field('places',places,r.places||features?.places?.map(x=>x.value))}</fieldset>
    <fieldset><legend>使用场景（可多选）</legend>${field('contexts',VIDEO_CONTEXTS,r.contexts)}</fieldset>
    <label>适用训练基础<select name="level">${Object.entries(levels).map(([id,label])=>`<option value="${id}" ${r.level===id?'selected':''}>${label}</option>`).join('')}</select></label>
    <details class="compact-options" ${r.equipment?.length||features?.equipment?.some(x=>x.value!=='none')?'open':''}><summary>所需器械（确认后留空才视为无器械）</summary>
      ${field('equipment',equipmentLabels,r.equipment||features?.equipment?.map(x=>x.value))}</details>
    <label class="checkbox-line"><input name="equipmentKnown" type="checkbox" ${r.equipmentKnown?'checked':''}>我已核对器械要求</label>
    <details class="compact-options"><summary>辅助部位（可选）</summary>${field('secondaryRegions',labels,r.secondaryRegions)}</details>
    <label class="checkbox-line"><input name="recommend" type="checkbox" ${r.pace&&r.pace!=='continuous'?'disabled':''} ${!knowledge.followAlong||r.recommend?'checked':''}>用于匹配的跟练推荐</label>
    <p class="small muted">整套推荐只用于能同步跟练的视频，需要核对部位、时长、场地、器械和基础。条件不全时可关闭推荐，先保存资料。</p>
    <label class="checkbox-line"><input name="allowAssistant" type="checkbox" ${r.allowAssistant?'checked':''}>允许 AI 在匹配时参考跟练标题、标签和方法，不发送视频</label>
    <button type="submit" class="primary full">保存跟练资料 ${icon('check')}</button>
  </form>`;
}
