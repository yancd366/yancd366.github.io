import {activities, activityById} from './catalog.js';
import {uid, checkPlanStart, manualEligible} from './domain.js';
import {abilityBlock} from './abilities.js';
import {esc, icon} from './ui.js';

export function canAddTrainingItem(plan) {
  return Boolean(plan?.startedAt && plan.source !== 'free' && !plan.sceneId && !plan.pausedForDiscomfort);
}

export function liveTrainingBlock(plan, profile, assessments) {
  return checkPlanStart(plan, profile) || abilityBlock(assessments);
}

export function addTrainingItem(state, {planId, activityId, name, position}) {
  const plan = state.draft;
  if (!canAddTrainingItem(plan) || plan.id !== planId) throw Error('当前训练已变化，不能添加动作。');
  const blocked = liveTrainingBlock(plan, state.profile, state.assessments);
  if (blocked) throw Error(blocked);
  if (!['next', 'end'].includes(position)) throw Error('请选择添加位置。');
  const activity = activityId ? activityById(activityId) : null;
  const customName = String(name || '').trim();
  if (activityId) {
    if (!activity || activity.archived || !manualEligible(activity, plan.request, state.profile)) throw Error('本次场地、器械或身体条件不适合添加这个动作。');
    if (plan.items.some(item => item.activityId === activityId)) throw Error('这个动作已经在清单中，可以回到该项继续记录。');
  } else if (!customName || customName.length > 80) throw Error('请填写 80 字以内的动作名称。');

  const id = uid();
  const item = {
    id, activityId: activity?.id || null, manual: true, addedDuringTraining: true,
    ...(activity ? {} : {customName,temporaryActivityId:'temp-'+id}),
    activitySnapshot: activity ? structuredClone(activity) : {id, name: customName, equipment: [], body: [], category: 'unknown'},
    plannedMinutes: activity?.minutes || 0, prescription: null, status: 'pending',
    actualMinutes: null, actualSets: null, actualReps: null, actualLoadKg: null, actualSetDetails: null, feedback: ''
  };
  const cursor = plan.cursor ?? 0;
  const index = position === 'end' ? plan.items.length : Math.min(cursor + 1, plan.items.length);
  plan.items.splice(index, 0, item);
  plan.plannedMinutes += item.plannedMinutes;
  plan.unallocatedMinutes = Math.max(0, (plan.unallocatedMinutes || 0) - item.plannedMinutes);
  return item;
}

export function trainingAddResults(state, query = '') {
  const plan = state.draft;
  const key = query.trim().toLowerCase();
  const recent = new Map();
  for(const session of state.sessions){
    for(const item of session.items){
      if(item.activityId&&item.status==='completed'&&session.endedAt>(recent.get(item.activityId)||''))recent.set(item.activityId,session.endedAt);
    }
  }
  const rows = activities.filter(a => !a.archived && (!key || [a.name, ...(a.aliases || []), ...(a.body || [])].join(' ').toLowerCase().includes(key)))
    .flatMap(activity => {
      const index = plan.items.findIndex(i => i.activityId === activity.id);
      return index >= 0 || manualEligible(activity, plan.request, state.profile) ? [{activity, index}] : [];
    })
    .sort((a,b) => Number(b.activity.name.toLowerCase() === key) - Number(a.activity.name.toLowerCase() === key)
      || Number(Boolean(b.activity.personal)) - Number(Boolean(a.activity.personal))
      || (recent.get(b.activity.id) || '').localeCompare(recent.get(a.activity.id) || ''));
  return rows.slice(0, 16).map(({activity, index}) => `<div class="run-add-row"><strong>${esc(activity.name)}</strong>
    ${index >= 0 ? `<button type="button" class="secondary" data-goto="${index}">回到该项</button>` : `<button type="submit" class="secondary" name="activityId" value="${esc(activity.id)}">添加</button>`}</div>`).join('')
    || '<p class="muted">没有找到符合本次条件的动作。可以试试别名，或先记个名字。</p>';
}

export function trainingAddHTML(state) {
  return `<form id="run-add-form" data-plan="${esc(state.draft.id)}">
    <button type="button" class="secondary full" data-action="recognize-training">拍照或视频识别</button>
    <label>找动作<input id="run-add-search" type="search" placeholder="名称、别名或部位"></label>
    <label>添加到<select name="position"><option value="next">下一项</option><option value="end">清单末尾</option></select></label>
    <p class="notice error" data-run-add-error hidden></p>
    <div class="run-add-results" id="run-add-results">${trainingAddResults(state)}</div>
    <button type="button" class="text-button" data-action="run-add-custom">${icon('plus')} 先记个名字</button>
    <button type="button" class="text-button" data-action="run-add-clip">拍视频，练后识别</button>
  </form>`;
}
