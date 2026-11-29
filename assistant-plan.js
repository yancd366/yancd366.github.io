import {activityById, phases, places} from './catalog.js';
import {checkPlanStart} from './domain.js';
import {abilityBlock} from './abilities.js';
import {esc, icon} from './ui.js';

export function planForAssistantFollowup(thread, text) {
  if (/https?:\/\/|(?:加入|保存到)(?:我的)?(?:场景|动作库|知识库)/.test(text)) return null;
  const last = thread.messages.filter(m => m.role === 'assistant').at(-1);
  if (!last || last.planReplacedBy || last.planUsed) return null;
  if (last.planPendingText && !/^(?:帮我)?(?:找|搜索|解释|看看|记录|查询)/.test(text)) return last;
  return last.planPreview && /^(?:想|请|帮我|可以)*(?:把|换|减|加(?!班)|多练|少练|调整|改|缩短|延长|去掉|不要|再短|再长|时间)/.test(text) ? last : null;
}

export function loadAssistantPlan(state, message) {
  if (state.draft) throw Error('已有训练安排。请先保存或退出那一次训练。');
  const plan = message?.planPreview;
  if (!plan || message.planReplacedBy || message.planUsed || plan.source!=='ai' || plan.startedAt || !plan.request || !Array.isArray(plan.items) || !plan.items.length ||
      plan.items.some(item=>item.status!=='pending'||!activityById(item.activityId)||activityById(item.activityId).archived))
    throw Error('这套预览已失效，请使用当前版本或重新安排。');
  if(state.sessions.some(session=>session.id===plan.id))throw Error('这套预览已经练过。');
  const block = checkPlanStart(plan,state.profile) || abilityBlock(state.assessments);
  if (block) throw Error(block);
  state.draft = structuredClone(plan);
  return state.draft;
}

export function assistantPlanHTML(message,busy) {
  const plan = message.planPreview;
  if (!plan) return '';
  const rows = plan.items.map(item => {
    const activity=item.activitySnapshot||activityById(item.activityId);
    const phase=phases[item.role||activity?.phase];
    const {sets,reps,seconds,perSide,restSeconds}=item.prescription||{};
    const quantity=reps?`${reps} 次`:seconds?`${seconds} 秒`:'';
    const dose=[sets?`${sets} 组${quantity?` × ${quantity}`:''}`:quantity,perSide?'每侧':'',restSeconds?`休息 ${restSeconds} 秒`:''].filter(Boolean).join(' · ');
    return `<li><strong>${esc(activity?.name||'动作')}</strong><small>${esc([phase,`${item.plannedMinutes} 分钟`,dose].filter(Boolean).join(' · '))}</small></li>`;
  }).join('');
  return `<details class="assistant-plan-preview" ${message.planReplacedBy||message.planUsed?'':'open'}>
    <summary>${message.planUsed?'已载入':message.planReplacedBy?'旧方案':'训练方案'} · ${esc(places[plan.request.place]||'')} · 已安排 ${plan.plannedMinutes+plan.transitionMinutes} / ${plan.request.minutes} 分钟</summary>
    <ol>${rows}</ol>
    ${plan.cautions?.length?`<p class="small muted">${esc(plan.cautions.join('。'))}</p>`:''}
    ${message.planReplacedBy||message.planUsed?'':`<button class="primary full" data-assistant-use-plan="${esc(message.id)}" ${busy?'disabled':''}>用这套方案 ${icon('arrow')}</button>
    <details class="assistant-plan-edit"><summary>调整方案</summary><form data-assistant-edit-plan="${esc(message.id)}"><label>想调整哪里？<input name="edit" required maxlength="500" placeholder="例如：换成 20 分钟的版本"></label><button class="secondary" type="submit" ${busy?'disabled':''}>提交调整</button></form></details>`}
  </details>`;
}
