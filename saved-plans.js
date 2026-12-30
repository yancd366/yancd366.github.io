// 收藏的训练：只存动作、顺序、组次安排和理由，不存实际重量（下次按最近记录参考）。
// 载入时用当前的档案、器械和今天的状态重新过安全 / 场地 / 器械检查，不合适的动作略去并说明。纯函数。
import { activityById, goals, places, regionLabel } from './catalog.js';
import { uid, aiEligible } from './domain.js';
import { safetyBlock, safetyContext, painConstraintMessage } from './safety.js';
import { createStudio } from './training-studio.js';
import { temporaryKey } from './training-identity.js';
import {activeRevision,revisionNumber} from './template-versions.js';

const byId = { get: activityById, has: id => Boolean(activityById(id)) };
const clip = (value, max) => String(value || '').trim().slice(0, max);
const date = now => now.toISOString();
const PRESCRIPTION_KEYS = ['sets', 'reps', 'seconds', 'perSide', 'restSeconds'];
const cleanPrescription = x => x ? Object.fromEntries(PRESCRIPTION_KEYS.map(k => [k, x[k] ?? (k === 'perSide' ? false : null)])) : null;
const cleanRequest = r => ({ minutes: r.minutes, place: r.place, focus: r.focus, targetRegions: [...(r.targetRegions || [])] });

export function defaultPlanName(request, minutes = request.minutes) {
  const focus = request.focus === 'strength' && request.targetRegions?.length ? `力量 · ${regionLabel(request.targetRegions)}` : goals[request.focus] || '训练';
  return clip(`${focus} · ${minutes} 分钟 · ${places[request.place] || ''}`, 60);
}

// The preview is also the projection used on save. A name alone is a recording
// slot, never a library entry, automatic prescription or inferred activity ID.
export function templatePreview(source, from='draft') {
  const session=from==='session', plan=session?source?.planSnapshot:source;
  if(!plan?.request)throw Error(session?'补记的训练没有原始安排，暂不能收藏。':'这套安排已变化，请重新打开。');
  const entries=[],excluded=[];
  for(const i of source.items){
    if(session&&i.status!=='completed')continue;
    const a=byId.get(i.activityId);
    const name=a?.name||String(i.customName||i.activitySnapshot?.name||'').trim();
    if(i.followRecord||!name||(!a&&name.length>120)){
      excluded.push({name:name||'未命名项目',reason:i.followRecord?'跟练仅随原记录保留':!name?'缺少动作名称':'名称超过 120 字'});
      continue;
    }
    const item=a
      ? {activityId:a.id,plannedMinutes:i.plannedMinutes,prescription:cleanPrescription(i.prescription),reason:clip(i.reason,200)}
      : {activityId:null,customName:name,temporaryActivityId:temporaryKey(i,source.id),plannedMinutes:0,role:i.role||'main'};
    if(a&&i.planDecision)item.planDecision=structuredClone(i.planDecision);
    entries.push({name,item});
  }
  return {request:cleanRequest(plan.request),entries,excluded};
}
export const recordingTemplate=t=>t.items.some(i=>!i.activityId&&i.customName);
function template(name, source, from, now) {
  const {request,entries}=templatePreview(source,from);
  if (!entries.length) throw new Error('这次没有可以收藏的动作。');
  const session=from==='session';
  const title = clip(name, 60);
  if (!title) throw new Error('给这套训练起个名字吧。');
  return { id: uid(), name: title, request, explanation: clip((session?source.planSnapshot:source).explanation,400), fromSessionId: session?source.id:null,
    items: entries.map(e=>e.item),
    createdAt: date(now), updatedAt: date(now), useCount: 0, lastUsedAt: null };
}
// 从还没开始的安排收藏。
export const templateFromPlan = (plan, name, now = new Date()) => template(name,plan,'draft',now);
// 从练完的记录收藏：只收实际完成的动作，组次用计划值，不用当次实际重量。
export function templateFromSession(session, name, now = new Date()) {
  return template(name,session,'session',now);
}

export function saveTemplate(state, t) { state.savedPlans ||= []; state.savedPlans.push(t); return t; }
const find = (state, id) => { const t = (state.savedPlans || []).find(x => x.id === id); if (!t) throw new Error('找不到这套收藏的训练。'); return t; };
export function renameTemplate(state, id, name, now = new Date()) { const t = find(state, id), title = clip(name, 60); if (!title) throw new Error('名字不能为空。'); t.name = title; t.updatedAt = date(now); return t; }
export function deleteTemplate(state, id) { find(state, id); state.savedPlans = state.savedPlans.filter(x => x.id !== id); return true; }
export function markTemplateUsed(state, id, now = new Date()) { const t = (state.savedPlans || []).find(x => x.id === id); if (t) { t.useCount = (t.useCount || 0) + 1; t.lastUsedAt = date(now); } return t || null; }

// 载入成今天的安排。readiness 用今天的选择；返回 {blocked, reason} 或 {plan, skipped}。
export function loadTemplate(state, id, { readiness = 'normal',userText='',bodyToday='' } = {}, now = new Date()) {
  const t = find(state, id), profile = state.profile;
  const templateRevision={id:activeRevision(t),number:revisionNumber(t),name:t.name};
  const request = { ...cleanRequest(t.request), readiness,userText,bodyToday };
  const block = safetyBlock(profile, request);
  if (block) return { blocked: true, reason: block };
  const skipped = [], kept = [];
  const recording=recordingTemplate(t);
  for (const i of t.items) {
    const a = byId.get(i.activityId);
    if (!i.activityId&&i.customName) kept.push({i,a:null});
    else if (!a) skipped.push({ name: i.activityId, reason: '动作库里已经没有这个动作' });
    else if (!aiEligible(a, request, profile)) skipped.push({ name: a.name, reason: '今天的场地、器械、状态或训练经历不适合' });
    else kept.push({ i, a });
  }
  if (!kept.length) return { blocked: true, reason: `「${t.name}」里的动作今天都不适合：${skipped.map(x => `${x.name}（${x.reason}）`).join('；')}。` };
  if(recording){
    const plan=createStudio(request,profile,state.assessments,now);
    plan.templateId=t.id;
    plan.templateRevision=templateRevision;
    plan.request.bodyToday=bodyToday;
    plan.safetyContext=safetyContext(profile,plan.request);
    plan.items=kept.map(({i,a})=>{
      const id=uid();
      return {id,activityId:a?.id||null,customName:a?null:i.customName,
        ...(!a?{temporaryActivityId:temporaryKey(i,t.id)||'temp-'+id}:{}),
        activitySnapshot:a?structuredClone(a):{id,name:i.customName,equipment:[],body:[],category:'unknown'},
        role:i.role||a?.phase||'main',manual:true,plannedMinutes:i.plannedMinutes||0,status:'pending',
        prescription:a&&i.prescription?{...i.prescription,load:null}:null,
        actualSets:null,actualReps:null,actualLoadKg:null,actualSetDetails:null,actualMinutes:null,feedback:''};
    });
    plan.plannedMinutes=plan.items.reduce((n,i)=>n+i.plannedMinutes,0);
    return {plan,skipped};
  }
  if(request.focus==='strength'&&request.targetRegions.length&&!kept.some(({a})=>a.category==='strength'&&a.primaryRegions.some(id=>request.targetRegions.includes(id))))return {blocked:true,reason:'排除今天不适合的动作后，收藏中没有符合所选部位的力量动作；请换训练重点，不会用热身代替。'};
  const planned = kept.reduce((n, x) => n + x.i.plannedMinutes, 0), minutes = Math.max(t.request.minutes, planned);
  const transition = Math.min(minutes - planned, Math.max(0, kept.length - 1));
  return { skipped, plan: {
    id: uid(), createdAt: date(now), startedAt: null, source: 'saved', templateId: t.id, templateRevision, safetyContext: safetyContext(profile, request), request: { ...request, minutes },
    items: kept.map(({ i, a }) => ({ id: uid(), activityId: a.id, activitySnapshot: structuredClone(a), plannedMinutes: i.plannedMinutes, prescription: i.prescription ? { ...i.prescription, load: null } : null,
      ...(i.planDecision?{planDecision:structuredClone(i.planDecision)}:{}),reason: i.reason, status: 'pending', actualMinutes: null, feedback: '', actualSets: null, actualReps: null, actualLoadKg: null, actualSetDetails: null })),
    plannedMinutes: planned, transitionMinutes: transition, unallocatedMinutes: minutes - planned - transition,
    explanation: `来自你收藏的「${t.name}」。${skipped.length ? `今天略去了 ${skipped.map(x => x.name).join('、')}（${skipped[0].reason}）。` : ''}重量请按最近的记录重新选择。`,
    cautions: painConstraintMessage(profile,request)?[painConstraintMessage(profile,request)]:[], regionCoverage: [] } };
}
