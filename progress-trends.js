// An observed change is a difference between two logged values, never a verdict.
import {activityById,equipmentLabels,phases} from './catalog.js';
import {recordedActivityId,temporaryKey} from './training-identity.js';
import {recordedSetGroups,LOAD_BASES,SET_GROUP_KINDS,FEELINGS} from './training.js';
import {historyPeriod} from './history-period.js';

export function trendQuestion(text){
  if(/https?:|计划|安排|怎么练|建议|补记|收藏|怎么做|如何|推荐|疼|痛|伤/.test(text))return false;
  return /训练趋势|训练变化|趋势|有进步|有退步|进步了|退步了|变强了|进步没|重量变化|重量变了|次数变化|次数变了|训练频率|练得怎么样|对比.*训练/.test(text);
}
const compact=x=>String(x||'').toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu,'');
export function trendMatches(report,search=''){
  const q=compact(search);
  return report.exercises.filter(e=>!q||e.names.some(n=>compact(n).includes(q)));
}
export function trendTerm(rest){
  return rest.replace(/我想知道|有没有进步|有没有退步|是否有进步|是否有退步|训练趋势|趋势|训练变化|次数变化|次数变了|重量变化|重量变了|有进步|有退步|进步了|退步了|变强了|进步没|训练频率|练得怎么样|对比|怎样|看看|帮我|这些|近期|最近|以前|训练|一下|过去|查|我的|的|我|了|没|吗|呢|练/g,'');
}
const sideLabels={unilateral:'单侧',bilateral:'双侧'};
const unitOf=x=>x.reps!=null?'次':'秒';
const equipmentOf=i=>Array.isArray(i.activitySnapshot?.equipment)?[...i.activitySnapshot.equipment].sort():null;
const checkSet=(set,equipment)=>{
  const reasons=[];
  if(!equipment)reasons.push('缺器械信息');
  if(!phases[set.phase])reasons.push('未记组次用途');
  if(set.studioGroupKind||set.studioGroupId)reasons.push((SET_GROUP_KINDS[set.studioGroupKind]||'组合组')+'单列');
  if(set.reps==null&&set.seconds==null)reasons.push('缺次数或时间');
  if(set.reps!=null&&set.seconds!=null)reasons.push('次数和时间混记');
  if(set.loadKg!=null&&(!set.loadBasis||set.loadBasis==='unknown'))reasons.push('重量口径未知');
  if(set.loadKg==null&&(equipment?.length||set.loadBasis&&set.loadBasis!=='unknown'))reasons.push('未记录重量');
  return reasons.join('、');
};
const rawSet=set=>[set.loadKg!=null?set.loadKg+' kg '+(LOAD_BASES[set.loadBasis]||''):'',set.reps!=null?set.reps+' 次':'',
  set.seconds!=null?set.seconds+' 秒':'',phases[set.phase],sideLabels[set.side],FEELINGS[set.feeling]].filter(Boolean).join(' · ')||'缺少数值';
function includePoint(map,{key,conditions,fixed,unit,measure,id,at,value,op,place}){
  if(!map.has(key))map.set(key,{conditions,fixed,unit,measure,op,points:[]});
  const series=map.get(key);
  let point=series.points.at(-1);
  if(!point||point.id!==id){
    point={id,at,best:value,count:0,place};
    series.points.push(point);
  }
  point.count++;
  point.best=op==='min'?Math.min(value,point.best):Math.max(value,point.best);
}
function summarize(map){
  return [...map.values()].map(line=>({...line,delta:line.points.length>1?
    Math.round((line.points.at(-1).best-line.points[0].best)*1000)/1000:null})).sort((a,b)=>
      Number(b.delta!=null)-Number(a.delta!=null)||Date.parse(b.points.at(-1).at)-Date.parse(a.points.at(-1).at)||b.points.length-a.points.length);
}
export function trendReport(s,phrase='最近90天',now=new Date()){
  const {start,end,label,rest}=historyPeriod(phrase,now),exercises=new Map(),periods=new Map();
  const result={sessions:0,minutes:0,unreported:0,days:0,groups:0,exercises:[],periods:[],label,rest};
  const days=new Set();
  const sorted=(s.sessions||[]).filter(x=>Date.parse(x.endedAt)>=start&&Date.parse(x.endedAt)<end)
    .sort((a,b)=>Date.parse(a.endedAt)-Date.parse(b.endedAt));
  for(const session of sorted){
    const done=session.items.filter(i=>i.status==='completed');
    if(!done.length)continue;
    const at=session.endedAt,id=session.id,d=new Date(at),ym=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    days.add(ym+'-'+d.getDate());
    if(!periods.has(ym))periods.set(ym,{month:ym,sessions:0,minutes:0,unreported:0});
    for(const period of [result,periods.get(ym)]){
      period.sessions++;
      if(session.actualMinutes==null)period.unreported++;else period.minutes+=session.actualMinutes;
    }
    for(const item of done){
      if(item.followRecord)continue;
      const activity=recordedActivityId(item),temp=temporaryKey(item,id);
      if(!activity&&!temp)continue;
      const key=activity?'a:'+activity:'t:'+temp,entry=activityById(activity);
      const original=item.activitySnapshot?.name||item.customName||entry?.name||'未命名';
      if(!exercises.has(key))exercises.set(key,{key,name:entry?.name||original,activityId:activity,names:new Set(entry?.aliases||[]),
        ids:new Set(),groups:0,series:new Map(),loads:new Map(),gaps:[],details:[]});
      const e=exercises.get(key);
      e.names.add(original);e.names.add(e.name);e.ids.add(id);e.latest=at;
      const gear=equipmentOf(item);
      const groups=recordedSetGroups(item.actualSetDetails||[]);
      if(!groups.length){
        const text=[item.actualSets!=null?item.actualSets+' 组':'',item.actualReps!=null?item.actualReps+' 次':'',
          item.actualLoadKg!=null?item.actualLoadKg+' kg':'',item.actualMinutes!=null?item.actualMinutes+' 分钟':''].filter(Boolean).join(' · ');
        e.gaps.push({id,at,reason:'没有逐组明细',text:text||'仅记完成'});continue;
      }
      for(const group of groups){
        e.groups++;result.groups++;
        const set=group.sets[0];
        const equipment=set.recordedEquipment?set.recordedEquipment==='none'?[]:[set.recordedEquipment]:gear;
        const reason=checkSet(set,equipment);
        if(!set.studioBatchId&&!set.studioGroupId)e.details.push({id,at,name:original,itemId:item.id,index:group.index,
          number:groups.indexOf(group)+1,text:rawSet(set),equipment:gear?gear.map(k=>equipmentLabels[k]||k).join(' + ')||'无指定器械':'未记',
          current:equipment?equipment.map(k=>equipmentLabels[k]||k).join(' + ')||'无指定器械':'未记'});
        if(reason){
          e.gaps.push({id,at,text:group.sets.map(rawSet).join(' / '),reason});continue;
        }
        const basis=set.loadKg==null?'no_load':set.loadBasis,unit=unitOf(set),qty=set.reps??set.seconds;
        const source=[equipment,basis,set.phase,set.side||null,unit];
        const conditions=[equipment.map(x=>equipmentLabels[x]||x).join(' + ')||'无指定器械',
          phases[set.phase],sideLabels[set.side]||'侧别未记',LOAD_BASES[basis]||'未填重量'].join(' · ');
        const shared={at,id,conditions,place:session.actualPlace||null};
        includePoint(e.series,{...shared,key:JSON.stringify([...source,set.loadKg??null]),fixed:set.loadKg??null,unit,value:qty,measure:'quantity',op:'max'});
        if(set.loadKg!=null)includePoint(e.loads,{...shared,key:JSON.stringify([...source,qty]),fixed:qty,unit,value:set.loadKg,measure:'weight',op:basis==='assistance'?'min':'max'});
      }
    }
  }
  result.exercises=[...exercises.values()].map(({ids,...x})=>({...x,series:summarize(x.series),loads:summarize(x.loads),
    sessions:ids.size,names:[...x.names],gaps:x.gaps.reverse()})).sort((a,b)=>Number(comparable(b))-Number(comparable(a))||
      Date.parse(b.latest)-Date.parse(a.latest)||b.sessions-a.sessions);
  result.days=days.size;result.periods=[...periods.values()].reverse();
  return result;
}
export const comparable=e=>e.series[0]?.delta!=null||e.loads[0]?.delta!=null;

// Only labels change here. Keep the original session, raw numbers and plan snapshot intact.
export function setConditions(s,{id,itemId,index,before,phase,side,basis,equipment},now=new Date()){
  const session=s.sessions.find(x=>x.id===id),item=session?.items.find(x=>x.id===itemId);
  const set=item?.actualSetDetails?.[index];
  if(!item||item.status!=='completed'||!Number.isInteger(index)||!set||set.studioGroupId||set.studioBatchId||
    JSON.stringify(set)!==before)throw Error('本组记录已变化，请重新打开。');
  if(!['','warmup','cooldown','main'].includes(phase)||!['','bilateral','unilateral'].includes(side)||
    (set.loadKg!=null&&!Object.hasOwn(LOAD_BASES,basis))||
    equipment!==''&&equipment!=='none'&&!Object.hasOwn(equipmentLabels,equipment))throw Error('请核对本组条件。');
  if(phase)set.phase=phase;else delete set.phase;
  if(side)set.side=side;else delete set.side;
  if(set.loadKg!=null)set.loadBasis=basis;
  if(equipment)set.recordedEquipment=equipment;else delete set.recordedEquipment;
  session.updatedAt=now.toISOString();
}
