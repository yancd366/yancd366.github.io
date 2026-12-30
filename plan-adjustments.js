// Local proposals only. The caller supplies selected IDs, never prescription values.
import {activityById} from './catalog.js';
import {checkPlanStart,aiEligible} from './domain.js';
import {abilityBlock} from './abilities.js';
import {recordedActivityId} from './training-identity.js';
import {saveTemplate,templateFromPlan,templatePreview} from './saved-plans.js';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const equipment=a=>a?.equipment?.slice().sort();
export const planChangeLabel={
  fewer:'上次正式组标记了「吃力」，可少排一组，保留原来的时间。',
  shorter:'上次正式组标记了「吃力」，可少排一分钟，留作空余时间。',
  repeat:'最近两次的正式组数一致，都标记了轻松或合适，可把相同组数作为本次参考。'
};
function guard(s,p,now){
  if(!p||p.startedAt||p.source==='free'||p.sceneId||!p.items?.length||p.items.some(i=>i.status!=='pending'||i.manual||!i.activityId)||
    s.sessions.some(x=>x.id===p.id))return '仅在未开始的普通训练安排中调整。';
  const block=checkPlanStart(p,s.profile)||abilityBlock(s.assessments,now);
  if(block)return block;
  for(const item of p.items){
    const a=activityById(item.activityId);
    if(!a||a.archived||!aiEligible(a,p.request,s.profile)||
      (a.personal&&!s.personalActivities?.some(x=>x.id===a.id&&x.status==='confirmed'&&x.planningUse==='allowed')))
      return '动作权限、场地或器械有更新，请重新安排。';
  }
  return '';
}
function evidence(rows,item){
  const matches=[];
  for(const session of rows){
    const xs=session.items.filter(x=>x.status==='completed'&&!x.followRecord&&recordedActivityId(x)===item.activityId);
    if(!xs.length)continue;
    const prior=xs[0],all=prior.actualSetDetails||[],main=all.filter(x=>x.phase==='main');
    const expected=equipment(item.activitySnapshot||activityById(item.activityId));
    if(xs.length!==1||!expected||!same(expected,equipment(prior.activitySnapshot))||all.some(x=>x.feeling==='discomfort')||
      !main.length||main.some(x=>x.studioGroupId||x.studioBatchId||x.recordedEquipment&&!same(expected,x.recordedEquipment==='none'?[]:[x.recordedEquipment])))
      return {gap:'上次记录有缺口、条件不同、组合组或不舒服反馈，先核对原记录。'};
    const side=main[0].side||'',basis=main[0].loadKg!=null?main[0].loadBasis:'unloaded';
    const repeatable=all.every(x=>x.phase)&&main.every(x=>['right','easy'].includes(x.feeling)&&
      (x.reps!=null||x.seconds!=null)&&(x.side||'')===side&&
      (x.loadKg!=null?x.loadBasis:'unloaded')===basis&&basis&&basis!=='unknown');
    matches.push({id:session.id,at:session.endedAt,count:main.length,side,basis,repeatable,hard:main.some(x=>x.feeling==='hard')});
    if(matches[0].hard||matches.length===2)break;
  }
  return {matches};
}
function proposal(item,rows){
  const a=activityById(item.activityId),x=item.prescription,base={itemId:item.id,activityId:a.id,name:a.name};
  if((item.role||a.phase)!=='main')return null;
  if(item.planDecision)return {...base,gap:'已确认过调整，可查看当时的决定。'};
  const {gap,matches}=evidence(rows,item);
  if(gap)return {...base,gap};
  if(!matches.length)return {...base,gap:'近 90 天没有这个动作的实练记录。'};
  const [last,prior]=matches;
  const offer=(rule,before,after)=>({...base,rule,before,after,sources:matches.map(({id,at,count})=>({id,at,count}))});
  if(last.hard){
    if(x?.sets>1&&x.sets<=100&&Number.isInteger(x.sets))return offer('fewer',x.sets,x.sets-1);
    if(!x&&item.plannedMinutes>1&&Number.isInteger(item.plannedMinutes))return offer('shorter',item.plannedMinutes,item.plannedMinutes-1);
    return {...base,gap:'最近一次有吃力反馈，现有目标没有可直接减少的组次。'};
  }
  if(!x&&prior&&last.repeatable&&prior.repeatable&&last.count===prior.count&&
    prior.side===last.side&&prior.basis===last.basis&&last.count<=Math.min(item.plannedMinutes,5)){
    return offer('repeat',null,last.count);
  }
  return {...base,gap:'暂无可复用的连续两次正式组和感受，或本次已指定组次。'};
}
export function planChanges(s,now=new Date()){
  const p=s.draft,block=guard(s,p,now);
  if(block)return {block,choices:[],gaps:[]};
  const start=new Date(now);start.setDate(start.getDate()-89);start.setHours(0,0,0,0);
  const rows=s.sessions.filter(x=>Date.parse(x.endedAt)>=+start&&Date.parse(x.endedAt)<=+now)
    .sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt));
  const all=p.items.map(i=>proposal(i,rows)).filter(Boolean);
  return {block:'',planId:p.id,choices:all.filter(x=>x.rule),gaps:all.filter(x=>x.gap),
    version:JSON.stringify([p,s.profile,s.assessments])};
}
export function applyPlanChanges(s,preview,ids,{mode='once',name=''}={},now=new Date()){
  if(mode==='keep')return null;
  if(!['once','copy'].includes(mode)||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('请逐项勾选想采纳的调整。');
  const current=planChanges(s,now);
  if(current.block)throw Error(current.block);
  if(!same(preview,current))throw Error('安排或这次参考的记录已变化，请重新核对。');
  const p=structuredClone(s.draft);
  for(const id of ids){
    const change=current.choices.find(x=>x.itemId===id);
    if(!change)throw Error('这条建议已失效。');
    const item=p.items.find(x=>x.id===id);
    const {rule,before,after,sources}=change;
    item.planDecision={rule,before,after,sources,at:now.toISOString(),mode};
    validatePlanDecision(item);
    if(rule==='shorter'){
      item.plannedMinutes=after;p.plannedMinutes-=before-after;p.unallocatedMinutes=(p.unallocatedMinutes||0)+before-after;
    }else item.prescription={...item.prescription,sets:after};
  }
  const reason=guard(s,p,now);
  if(reason)throw Error(reason);
  if(mode==='copy'){
    if(templatePreview(p).excluded.length)throw Error('安排中有暂不能写入模板的内容。');
    return saveTemplate(s,templateFromPlan(p,name,now));
  }
  s.draft=p;
  return p;
}
export function validatePlanDecision(item){
  const d=item?.planDecision;
  if(d==null)return;
  const positive=n=>Number.isSafeInteger(n)&&n>0&&n<=120;
  if(!Object.hasOwn(planChangeLabel,d.rule)||!['once','copy'].includes(d.mode)||!Number.isFinite(Date.parse(d.at))||
    !positive(d.after)||(d.rule==='repeat'?d.before!==null:!positive(d.before)||d.after!==d.before-1)||
    !Array.isArray(d.sources)||d.sources.length!==(d.rule==='repeat'?2:1)||
    d.sources.some(x=>typeof x?.id!=='string'||!/^[-_a-zA-Z0-9:.]{1,150}$/.test(x.id)||!Number.isFinite(Date.parse(x.at))||!positive(x.count)))
      throw Error('训练调整记录格式无效。');
}
