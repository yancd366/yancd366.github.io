import {repeatFollowItem} from './follow-record.js';
import {temporaryHistory,temporaryKey} from './training-identity.js';
// Manual recording workflow is separate from AI recommendation eligibility. No network.
import {activityById} from './catalog.js';
import {uid,manualEligible} from './domain.js';
import {safetyBlock,safetyContext,activityAllowedByPain} from './safety.js';
import {abilityBlock} from './abilities.js';
import {createFreeWorkout,selectFreeActivity} from './free-training.js';
import {SET_GROUP_KINDS,buildSeriesSets,setSummary,validateSeriesInput} from './training.js';

const singleSeriesKinds=['ascending','descending'];
export function createStudio(config,profile,assessments=[],now=new Date()){
 const p=createFreeWorkout({...config,studio:true},profile,assessments,now);return upgradeStudio(p);
}
export function upgradeStudio(p){p.studioVersion=1;p.freeConfig={...p.freeConfig,region:'all',phase:'all',layout:p.freeConfig.layout||'stack'};p.studioGroups||=[];p.studioSelected||=[];return p;}
export function studioCaution(plan,item,profile,assessments=[]){
 const a=activityById(item.activityId)||item.activitySnapshot,global=safetyBlock(profile,plan.request)||abilityBlock(assessments),pain=a&&!activityAllowedByPain(a,profile,plan.request);
 if(global||pain)return {safety:true,text:global||'这个动作涉及你已说明的疼痛部位；不提供开练指导，仅可补记已经做过的事实。',key:safetyContext(profile,plan.request)};
 if(!a||!item.activityId)return {safety:false,text:'未关联动作库，仅记录你的动作名称与实际组次，不提供动作教学。'};
 if(!manualEligible(a,plan.request,profile)||a.selectable===false)return {safety:false,text:'该动作未通过自动安排条件；你仍可自行记录，不代表App推荐或确认适合你。'};
 return null;
}
export function studioRecordBlock(plan,item,profile,assessments=[]){
 if(plan.pausedForDiscomfort)return '本次已记录不舒服，请结束并保留记录，不继续练习。';
 const c=studioCaution(plan,item,profile,assessments);return c?.safety&&item.studioSafetyAck!==c.key?'请先确认：这里只补记已经完成的事实，不是继续开练。':null;
}
export function acknowledgeStudioItem(plan,itemId,profile,assessments=[]){const i=plan.items.find(i=>i.id===itemId);if(!i)throw Error('找不到动作。');const c=studioCaution(plan,i,profile,assessments);if(c?.safety)i.studioSafetyAck=c.key;}
export function openStudioItem(plan,itemId){const i=plan.items.find(i=>i.id===itemId);if(!i)throw Error('找不到动作。');plan.cursor=plan.items.indexOf(i);plan.studioOpenId=i.id;plan.freeConfig.search='';return i;}
export function toggleStudioItem(plan,itemId){
 if(plan.studioOpenId===itemId){plan.studioOpenId=null;return;}
 return openStudioItem(plan,itemId);
}
export function studioHasPendingInput(item){
 const input=item.studioSeriesInput;
 return Boolean(item.studioSetInput||item.studioSeries&&(input?.feeling||input?.rows.some(row=>row.loadKg!==''||row.quantity!=='')));
}
export function pickStudioActivity(plan,id,profile,assessments=[],now=new Date()){
 const i=selectFreeActivity(plan,id,profile,assessments,now);plan.studioOpenId=i.id;return i;
}
export function addStudioCustom(plan,name,now=new Date()){
 name=String(name||'').trim();if(!name||name.length>80)throw Error('请填写80字以内的动作名称。');
 const id=uid(),item={id,activityId:null,temporaryActivityId:'temp-'+id,customName:name,activitySnapshot:{id,name,equipment:[],body:[],category:'unknown'},role:'main',manual:true,plannedMinutes:0,status:'pending',actualSetDetails:null,actualSets:null,actualReps:null,actualLoadKg:null,actualMinutes:null,feedback:''};plan.items.push(item);plan.startedAt||=now.toISOString();return openStudioItem(plan,id);
}
export function restoreTemporary(plan,state,key,now=new Date()){
 if(plan.studioVersion!==1||plan.pausedForDiscomfort)throw Error('当前不能添加动作。');
 const prior=temporaryHistory(state,'',now).find(x=>x.key===key);
 if(!prior)throw Error('原记录已变化，请重新查找。');
 const existing=plan.items.find(i=>i.temporaryActivityId===key);
 if(existing)return openStudioItem(plan,existing.id);
 const linked=activityById(prior.item.activityMatch?.activityId);
 if(linked&&!linked.archived)return pickStudioActivity(plan,linked.id,state.profile,state.assessments,now);
 const item=addStudioCustom(plan,prior.item.customName,now);
 item.temporaryActivityId=key;
 return item;
}
export function markStudioDone(plan,itemId,now=new Date()){
 const i=plan.items.find(i=>i.id===itemId);if(!i?.actualSetDetails?.length)throw Error('先保存实际组次或感受，再确认这个动作练完。');i.studioDoneAt=now.toISOString();plan.freeConfig.search='';if(plan.studioOpenId===i.id)plan.studioOpenId=null;
}
export function studioGroupFor(plan,item){
 return plan.studioGroups?.find(group=>group.itemIds.includes(item.id));
}
export function studioGroupRounds(plan,group){
 const perItem=group.itemIds.map(id=>new Set((plan.items.find(item=>item.id===id)?.actualSetDetails||[])
  .filter(set=>set.studioGroupId===group.id).map(set=>set.studioRound)));
 const opened=[...new Set(perItem.flatMap(rounds=>[...rounds]))];
 return {complete:opened.filter(round=>perItem.every(rounds=>rounds.has(round))).length,opened:opened.length};
}
export function setStudioSeries(plan,itemId,kind){
 const item=plan.items.find(candidate=>candidate.id===itemId);
 if(!item||plan.studioVersion!==1)throw Error('找不到当前动作。');
 if(!kind){delete item.studioSeries;return;}
 if(!singleSeriesKinds.includes(kind)||studioGroupFor(plan,item))throw Error('请先拆开已有超级组。');
 if(item.studioSeries?.kind!==kind)item.studioSeries={id:uid(),kind,round:1};
}
export function studioSeriesSteps(item){
 const series=item.studioSeries;
 return series?(item.actualSetDetails||[]).filter(set=>set.studioGroupId===series.id&&set.studioRound===series.round):[];
}
export function finishStudioSeriesRound(plan,itemId){
 const item=plan.items.find(candidate=>candidate.id===itemId);
 if(!item?.studioSeries||studioSeriesSteps(item).length<2)throw Error('保存至少两段后再完成本轮。');
 item.studioSeries.round+=1;
}
export function recordStudioSeries(plan,itemId,input){
 const item=plan.items.find(candidate=>candidate.id===itemId);
 if(!item?.studioSeries||plan.studioVersion!==1||studioGroupFor(plan,item))throw Error('请先选择递增组或递减组。');
 if(plan.pausedForDiscomfort)throw Error('本次训练已暂停，请先保存记录。');
 const series=item.studioSeries;
 const previous=item.actualSetDetails||[];
 const round=Math.max(series.round,...previous.filter(set=>set.studioGroupId===series.id).map(set=>set.studioRound+1));
 const metadata={...studioSetMetadata(plan,item),studioRound:round,studioBatchId:uid()};
 const sets=buildSeriesSets(input).map(set=>({...set,...metadata}));
 const summary=setSummary([...previous,...sets]);
 Object.assign(item,summary,{status:'completed'});
 delete item.studioDoneAt;
 delete item.studioSetInput;
 series.round=Math.min(30,round+1);
 item.studioSeriesInput={...input,feeling:'',rows:input.rows.map(row=>({...row,loadKg:'',quantity:''}))};
 return sets;
}
export function studioSetMetadata(plan,item){
 const phase=item.studioPhaseConfirmed?{phase:item.role}:{};
 const group=studioGroupFor(plan,item);
 if(group){
  const used=new Set((item.actualSetDetails||[]).filter(set=>set.studioGroupId===group.id).map(set=>set.studioRound));
  let round=1;
  while(used.has(round))round++;
  return {...phase,studioGroupId:group.id,studioRound:round,studioGroupKind:'superset'};
 }
 const series=item.studioSeries;
 return series?{...phase,studioGroupId:series.id,studioRound:series.round,studioGroupKind:series.kind}:phase;
}
export function toggleStudioSelection(plan,id,on){if(!activityById(id))throw Error('找不到动作。');const ids=new Set(plan.studioSelected||[]);on?ids.add(id):ids.delete(id);if(ids.size>10)throw Error('一次最多多选10个动作。');plan.studioSelected=[...ids];}
function createSuperset(plan,items){
 if(items.some(item=>studioGroupFor(plan,item)||item.studioSeries))throw Error('参加组合的动作已有组型，请先取消该组型。');
 if(plan.studioGroups.length>=100)throw Error('本次训练最多添加100个组合。');
 plan.studioGroups.push({id:uid(),name:SET_GROUP_KINDS.superset,itemIds:items.map(item=>item.id)});
}
export function addStudioSuperset(plan,itemId,activityIds,profile,assessments=[]){
 const current=plan.items.find(item=>item.id===itemId);
 if(!current||plan.studioVersion!==1)throw Error('找不到当前动作。');
 const ids=[...new Set(activityIds)].filter(id=>id!==current.activityId);
 if(!ids.length||ids.length>9)throw Error('请选择 1～9 个搭配动作。');
 const items=ids.map(id=>pickStudioActivity(plan,id,profile,assessments));
 createSuperset(plan,[current,...items]);
 openStudioItem(plan,current.id);
}
export function addStudioSelection(plan,profile,assessments=[],grouped=false,now=new Date()){
 const ids=plan.studioSelected||[];if(!ids.length||grouped&&ids.length<2)throw Error(grouped?'至少选择两个动作组成一组。':'请先选择动作。');
 const items=ids.map(id=>pickStudioActivity(plan,id,profile,assessments,now));
 if(grouped)createSuperset(plan,items);
 plan.studioSelected=[];openStudioItem(plan,items[0].id);return items;
}
export function nextStudioGroupItem(plan,itemId){const g=plan.studioGroups?.find(g=>g.itemIds.includes(itemId));if(!g)return;openStudioItem(plan,g.itemIds[(g.itemIds.indexOf(itemId)+1)%g.itemIds.length]);}
export function finishStudioGroup(plan,id,now=new Date()){
 const group=plan.studioGroups?.find(group=>group.id===id);
 if(!group)throw Error('找不到组合。');
 const {complete,opened}=studioGroupRounds(plan,group);
 if(!complete||complete!==opened)throw Error('请先记录本轮的每个动作。');
 for(const itemId of group.itemIds)markStudioDone(plan,itemId,now);
}
export function ungroupStudio(plan,id){plan.studioGroups=(plan.studioGroups||[]).filter(g=>g.id!==id);}
export function repeatSession(state,id,now=new Date()){
 if(state.draft)throw Error('已有训练草稿，请先保存或退出，不会覆盖。');const s=state.sessions.find(s=>s.id===id);if(!s)throw Error('找不到这次记录。');
 const old=s.items.filter(i=>i.status==='completed');if(!old.length)throw Error('这次没有可复用的动作。');
 const place=s.actualPlace||s.planSnapshot?.request?.place||'home',p=createStudio({place,readiness:'normal',userText:''},state.profile,state.assessments,now),map=new Map();
 p.repeatedFromSessionId=id;p.repeatedFromDate=s.endedAt;
 p.items=old.map(i=>{const a=activityById(i.activityId),nextId=uid();map.set(i.id,nextId);if(i.followRecord)return repeatFollowItem(i,nextId);return {id:nextId,activityId:a?.id||null,...(!a?{temporaryActivityId:temporaryKey(i,s.id)||'temp-'+nextId}:{}),customName:!a?(i.activitySnapshot?.name||i.customName||'未命名动作'):null,activitySnapshot:a?structuredClone(a):{id:nextId,name:i.activitySnapshot?.name||i.customName||'未命名动作',equipment:[],category:'unknown',body:[]},role:i.role||'main',manual:true,plannedMinutes:a?.minutes||i.plannedMinutes||3,status:'pending',actualMinutes:null,actualSets:null,actualReps:null,actualLoadKg:null,actualSetDetails:null,prescription:null,feedback:'',previousSetDetails:structuredClone(i.actualSetDetails||[])};});
 p.studioGroups=(s.planSnapshot?.studioGroups||[]).flatMap(g=>{const itemIds=g.itemIds.map(id=>map.get(id)).filter(Boolean);return itemIds.length>1?[{id:uid(),name:g.name,itemIds}]:[];});
 p.plannedMinutes=p.items.reduce((n,i)=>n+i.plannedMinutes,0);p.cursor=0;p.studioOpenId=null;return p;
}
export function validateStudioShape(plan){
 if(plan?.studioVersion==null)return;if(plan.studioVersion!==1||plan.source!=='free'||!['stack','flat'].includes(plan.freeConfig?.layout))throw Error('训练卡片设置格式无效。');
 const ids=new Set(plan.items.map(i=>i.id)),members=new Set(),groups=new Set();
 if(!Array.isArray(plan.studioGroups)||plan.studioGroups.length>100||!Array.isArray(plan.studioSelected)||plan.studioSelected.length>10||plan.studioSelected.some(id=>typeof id!=='string')||new Set(plan.studioSelected).size!==plan.studioSelected.length)throw Error('训练多选或组合格式无效。');
 for(const g of plan.studioGroups){if(typeof g.id!=='string'||groups.has(g.id)||typeof g.name!=='string'||g.name.length>80||!Array.isArray(g.itemIds)||g.itemIds.length<2||g.itemIds.length>10||new Set(g.itemIds).size!==g.itemIds.length||g.itemIds.some(id=>!ids.has(id)||members.has(id)))throw Error('训练组合引用无效。');groups.add(g.id);g.itemIds.forEach(id=>members.add(id));}
 for(const i of plan.items){
  if(i.studioDraftPhase!=null&&!['','warmup','main','cooldown'].includes(i.studioDraftPhase))throw Error('单组用途无效。');
  if(i.studioDoneAt!=null&&!Number.isFinite(Date.parse(i.studioDoneAt)))throw Error('动作完成日期无效。');
  const series=i.studioSeries;
  if(series!=null&&(!/^[-_a-zA-Z0-9:.]{1,150}$/.test(series.id||'')||!singleSeriesKinds.includes(series.kind)||!Number.isInteger(series.round)||series.round<1||series.round>30||members.has(i.id)))throw Error('组型状态无效。');
  if(i.studioSeriesInput!=null)validateSeriesInput(i.studioSeriesInput);
  if(i.studioSetInput!=null&&(typeof i.studioSetInput!=='object'||Array.isArray(i.studioSetInput)||Object.entries(i.studioSetInput).some(([key,value])=>!['loadKg','loadBasis','quantity','doseUnit','side','feeling'].includes(key)||typeof value!=='string'||value.length>50)))throw Error('单组输入草稿格式无效。');
 }
}
// Keep new recorder drafts out of the legacy draft slot: old versions assume every free item has a catalogue ID.
export function studioDataForStorage(state){
 if(state.draft?.studioVersion===1)return {...state,studioDraft:state.draft,draft:null};
 if(state.draft?.items.some(i=>i.addedDuringTraining&&!i.activityId)&&!state.plannedRunDraft)return {...state,plannedRunDraft:state.draft,draft:null};
 return state;
}
