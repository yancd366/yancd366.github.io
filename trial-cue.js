import {practiceSource} from './practice-source.js';
// Explicit personal intentions only. Re-evaluate against today's context
// immediately before staging an item. Viewing a reference never logs a set.
import {activityById,bodyRegions} from './catalog.js';
import {aiEligible,safeURL} from './domain.js';
import {safetyBlock,movementIntent,regionsInText} from './safety.js';
import {abilityBlock} from './abilities.js';
import {createStudio,pickStudioActivity} from './training-studio.js';
import {topicTerm} from './specialties.js';
import {trialMoves} from './trial-ideas.js';
import {esc,icon} from './ui.js';

function signal(s,r){
  const p=s.draft,search=p?.freeConfig?.search?.trim(),active=p?.items.find(i=>i.id===p.studioOpenId);
  const current=search?'':active?.activitySnapshot?.name||'';
  const terms=[search,current,r.userText,r.preferences,p?.sceneName].filter(Boolean);
  const words=topicTerm(terms.join(' '));
  const regions=new Set([...(r.targetRegions||[]),...(active&&!search?active.activitySnapshot?.primaryRegions||[]:[]),...regionsInText(words)]);
  return {words,regions,search:topicTerm(search)};
}
function match(trigger,cue){
  const words=topicTerm(trigger);
  if(!words||/不要|不再|不想|别提醒/.test(words))return null;
  const special=['攀岩','网球','拳击','跑步','游泳','睡前','晨起','办公'];
  const required=special.filter(k=>words.includes(k));
  if(required.length&&!required.some(k=>cue.words.includes(k)))return null;
  const common=required.find(k=>cue.words.includes(k));
  if(common)return {rank:4,why:'当前场景与「'+common+'」相关'};
  const shared=regionsInText(words).find(r=>cue.regions.has(r));
  if(shared)return {rank:3,why:'当前练到'+(bodyRegions[shared]?.label||'相关部位')};
  const key=words.replace(/下次|想试|回看|留着|训练时|的时候|练习时|时再看/g,'');
  if(key.length>=2&&cue.words.includes(key))return {rank:5,why:'与当前内容匹配'};
  if(cue.words.length>=2&&words.includes(cue.words))return {rank:2,why:'与搜索词匹配'};
  return null;
}
export function eligibleTrial(s,r,k,idea,now){
  if(!idea.activityId||s.draft&&s.draft.studioVersion!==1)return false;
  if(r.readiness&&r.readiness!=='normal'||abilityBlock(s.assessments,now)||safetyBlock(s.profile,r))return false;
  const a=activityById(idea.activityId);
  return Boolean(a&&!a.archived&&(!r.minutes||a.minutes<=r.minutes)&&trialMoves(s,k).some(x=>x.id===a.id)&&
    aiEligible(a,{...r,readiness:r.readiness||'normal'},s.profile));
}
export function chooseTrial(s,request,now=new Date()){
  const p=s.draft;
  if(p?.pausedForDiscomfort||p?.activeTimer||p?.items.some(i=>i.trialRef))return null;
  const r=p?.request||request;
  const full=[r.userText,r.bodyToday,r.preferences,p?.freeConfig?.search].filter(Boolean).join(' ');
  if(r.avoid?.length||/不要|不想|不练|别做|避免|不能练/.test(full)||movementIntent(full).hasPain||safetyBlock(s.profile,r))return null;
  const context=signal(s,r);
  if(!context.regions.size&&!context.words)return null;
  const completed=new Map(),source=practiceSource(s);
  for(const session of s.sessions)for(const i of session.items){
    const ref=source(session,i);if(!ref?.ideaId)continue;
    const key=ref.knowledgeId+':'+ref.ideaId;
    completed.set(key,Math.max(completed.get(key)||0,Date.parse(session.endedAt)));
  }
  let best=null;
  for(const k of s.knowledge)for(const idea of k.trialIdeas||[]){
    if(!['pending','later'].includes(idea.status)||idea.status==='later'&&!(Date.parse(idea.resumeAfter)<=+now))continue;
    const tried=completed.get(k.id+':'+idea.id);
    if(tried&&!(Date.parse(idea.updatedAt)>tried||idea.status==='later'&&Date.parse(idea.resumeAfter)>tried)||idea.activityId&&p?.items.some(i=>i.activityId===idea.activityId))continue;
    const movement=activityById(idea.activityId);
    const exact=movement&&context.search.length>=2&&[movement.name,...movement.aliases].some(name=>topicTerm(name).includes(context.search));
    const score=match(idea.trigger||idea.text,context)||(exact?{rank:4,why:'你正在找「'+movement.name+'」'}:null);
    if(!score)continue;
    const canTry=eligibleTrial(s,r,k,idea,now);
    const rank=score.rank+(canTry?1:0),date=Date.parse(idea.updatedAt||idea.createdAt);
    if(best&&(best.rank>rank||best.rank===rank&&best.date>=date))continue;
    best={ideaId:idea.id,knowledgeId:k.id,activityId:canTry?idea.activityId:null,planId:p?.id||null,rank,date,
      title:k.title,text:idea.text,why:score.why,url:safeURL(k.url||k.personalSourceUrl),place:r.place};
  }
  return best;
}

export function applyTrial(s,prior,request,action,now=new Date()){
  const cue=chooseTrial(s,request,now);
  if(!cue||!prior||['knowledgeId','ideaId','planId','activityId','date','place'].some(k=>cue[k]!==prior[k]))throw Error('收藏或训练条件已变化，请重新查看。');
  const k=s.knowledge.find(x=>x.id===cue.knowledgeId),idea=k.trialIdeas.find(i=>i.id===cue.ideaId);
  if(action==='try'){
    if(!cue.activityId)throw Error('当前仅可回看原资料。');
    const p=s.draft||createStudio(request,s.profile,s.assessments,now);
    const item=pickStudioActivity(p,cue.activityId,s.profile,s.assessments,now);
    item.trialRef={knowledgeId:k.id,ideaId:idea.id,selectedAt:now.toISOString()};
    idea.pickedAt||=now.toISOString();
    s.draft=p;
    return item;
  }
  if(!['later','mute','reference','unrelated'].includes(action))throw Error('请选择处理方式。');
  if(action==='unrelated')idea.unrelatedAt=now.toISOString();
  idea.status=['mute','unrelated'].includes(action)?'muted':action;
  if(action==='later'){
    const until=new Date(now);until.setDate(until.getDate()+7);idea.resumeAfter=until.toISOString();
  }else delete idea.resumeAfter;
  k.updatedAt=idea.updatedAt=now.toISOString();
}

export function trialHTML(s,r,now=new Date()){
  const cue=chooseTrial(s,r,now);
  if(!cue)return '';
  const attr=`data-cue-knowledge="${esc(cue.knowledgeId)}" data-cue-idea="${esc(cue.ideaId)}" data-cue-plan="${esc(cue.planId||'')}" data-cue-action="${esc(cue.activityId||'')}" data-cue-place="${esc(cue.place||'')}" data-cue-date="${cue.date}"`;
  return `<aside class="trial-cue" ${attr}>
    <small>${icon('bookmark')} 你留到下次的收藏 · ${esc(cue.why)}</small>
    <strong>${esc(cue.text)}</strong>
    <div class="trial-actions">
      ${cue.activityId?`<button type="button" class="primary" data-trial-do="try">本次试用 · ${esc(activityById(cue.activityId).name)}</button>`:''}
      ${cue.url?`<a class="secondary" href="${esc(cue.url)}" target="_blank" rel="noopener noreferrer">回看原片</a>`:''}
      <button type="button" data-trial-do="detail">看资料</button>
    </div>
    <div class="trial-quiet"><button type="button" data-trial-do="later">7 天后再看</button><button type="button" data-trial-do="reference">只作参考</button><button type="button" data-trial-do="unrelated">不相关</button><button type="button" data-trial-do="mute">不再提示</button></div>
  </aside>`;
}

export const feedbackOptions={tried:'只记这次，留作备选',favorite:'喜欢，标为常用',later:'7 天后再试',muted:'暂不使用，不再提示'};
export function applyTrialFeedback(state,session,choices,now=new Date()){
  for(const i of session.items){
    if(!i.trialRef||i.status!=='completed')continue;
    const choice=choices[i.id];
    if(!choice)continue;
    if(!Object.hasOwn(feedbackOptions,choice))throw Error('请重新选择这次的感受。');
    const k=state.knowledge.find(x=>x.id===i.trialRef.knowledgeId);
    const idea=k?.trialIdeas?.find(x=>x.id===i.trialRef.ideaId);
    i.trialFeedback=choice;
    if(!idea||idea.activityId!==i.activityId||Date.parse(idea.updatedAt)>Date.parse(i.trialRef.selectedAt))continue;
    idea.status=choice;
    if(choice==='later'){
      const until=new Date(now);until.setDate(until.getDate()+7);idea.resumeAfter=until.toISOString();
    }else delete idea.resumeAfter;
    idea.updatedAt=k.updatedAt=now.toISOString();
  }
}
export function trialFeedbackHTML(items){
  return items.filter(i=>i.trialRef&&i.status==='completed').map(i=>
    `<label>试用反馈 · ${esc(i.activitySnapshot?.name)}<select name="trial_${esc(i.id)}">
      <option value="">只保存实练记录</option>
      ${Object.entries(feedbackOptions).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')}
    </select></label>`).join('');
}
