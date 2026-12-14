import {places,equipmentLabels} from './catalog.js';

export const TRAINING_GOALS={
  coordination:'全身协调', agility:'敏捷性', change_direction:'变向', footwork:'脚步协调', acceleration:'启动速度', braking:'制动',
  strength:'力量', endurance:'耐力', mobility:'活动度', balance:'平衡', power:'爆发力', stability:'稳定性'
};
const patterns={
  coordination:/全身协调|协调性|身体协调|动作协调|动物爬行|动物移动/,agility:/敏捷|灵活变向|agility/i,change_direction:/变向|改向|change of direction/i,footwork:/步法|脚步(?:协调|练习|训练|敏捷)|侧向快步|快速跨步|侧滑步|交叉步|步频|敏捷梯|footwork/i,
  acceleration:/启动速度|快速启动|加速训练|acceleration/i,braking:/制动|急停|减速控制|deceleration/i,
  strength:/力量|增肌|strength/i,endurance:/耐力|心肺|endurance/i,mobility:/活动度|灵活性|mobility/i,
  balance:/平衡|balance/i,power:/爆发力|爆发训练|explosive/i,stability:/稳定性|稳定训练|核心稳定|核心抗稳|躯干稳定|stability/i
};
const agilityFamily=['agility','change_direction','footwork','acceleration','braking'];
export const goalsInText=text=>Object.keys(patterns).filter(key=>{
  const input=String(text||''),p=patterns[key];
  return [...input.matchAll(new RegExp(p.source,p.flags+'g'))].some(m=>!/(?:不练|不做|不要|避免|不想练|先不练|不安排|不用练)\s*$/.test(input.slice(0,m.index)));
});
export function goalMatch(wanted,actual){
  return wanted.reduce((sum,g)=>sum+(actual.includes(g)?4:g==='agility'&&actual.some(x=>agilityFamily.includes(x))?2:0),0);
}
export const goalIds=features=>(features?.goals||[]).map(x=>x.value);
export const trainingFeatureVocabulary={goals:TRAINING_GOALS,places,equipment:{none:'无需器械',...equipmentLabels}};
const fields=Object.keys(trainingFeatureVocabulary);
const validSeconds=n=>Number.isInteger(n)&&n>0&&n<=86400;
function quotedDuration(quote,value){
  const units=[...quote.matchAll(/(\d+(?:\.\d+)?)\s*(小时|分钟|分|秒|hours?|minutes?|seconds?)/gi)];
  const seconds=units.map(([,n,unit])=>Number(n)*(/小时|hour/i.test(unit)?3600:/分|min/i.test(unit)?60:1));
  if(seconds.length)return seconds.includes(value)||seconds.reduce((a,b)=>a+b,0)===value;
  return /[一二两三四五六七八九十百半]+\s*(?:小时|分钟|秒)/.test(quote);
}
export function validateTrainingFeatures(raw,evidence=[]){
  const result={};
  for(const key of [...fields,'duration']){
    const items=key==='duration'?(raw?.duration?[raw.duration]:[]):Array.isArray(raw?.[key])?raw[key]:[];
    const seen=new Set(),rows=[];
    for(const item of items){
      const value=item?.value,quote=typeof item?.evidenceQuote==='string'?item.evidenceQuote.trim().slice(0,350):'';
      if(key==='duration'?!validSeconds(value):!Object.hasOwn(trainingFeatureVocabulary[key],value))continue;
      const piece=evidence.find(e=>e.id===item.evidenceId&&quote&&e.text.includes(quote));
      if(!piece||seen.has(value)||(key==='goals'&&!goalMatch([value],goalsInText(quote)))||(key==='duration'&&!quotedDuration(quote,value)))continue;
      seen.add(value);
      rows.push({value,evidenceId:piece.id,evidenceQuote:quote,evidenceKind:piece.kind,evidenceSource:piece.evidenceSource,...(piece.imageIndex!=null?{imageIndex:piece.imageIndex}:{}),...(piece.startMs!=null?{startMs:piece.startMs,endMs:piece.endMs}:{})});
      if(rows.length>=6)break;
    }
    if(rows.length)result[key]=key==='duration'?rows[0]:rows;
  }
  return result;
}
// Older briefs can suggest labels from their existing quoted evidence. A user confirms them before use.
export function suggestTrainingFeatures(evidence){
  const goals=[];
  for(const piece of evidence){
    if(piece.id==='user-text'&&piece.evidenceSource!=='parser')continue;
    const quote=piece.text.slice(0,350);
    for(const value of goalsInText(quote))if(!goals.some(g=>g.value===value))goals.push({value,evidenceId:piece.id,evidenceQuote:quote});
  }
  return validateTrainingFeatures({goals},evidence);
}
export function validateStoredTrainingFeatures(features){
  if(features==null)return;
  if(typeof features!=='object'||Array.isArray(features))throw Error('训练标签格式无效。');
  const validBasis=row=>row&&(['user','video_metadata'].includes(row.source)||typeof row.evidenceId==='string'&&typeof row.evidenceQuote==='string'&&row.evidenceQuote.length>0&&row.evidenceQuote.length<=350);
  for(const key of fields){
    if(features[key]==null)continue;
    if(!Array.isArray(features[key])||features[key].length>Object.keys(trainingFeatureVocabulary[key]).length||features[key].some(row=>!validBasis(row)||!Object.hasOwn(trainingFeatureVocabulary[key],row.value)))throw Error('训练标签或来源格式无效。');
  }
  if(features.duration!=null&&(!validBasis(features.duration)||!validSeconds(features.duration.value)))throw Error('训练时长格式无效。');
}
export function savedGoalIds(knowledge){
  return knowledge?.primaryShareUse==='bookmark'||knowledge?.linkOnly?[]:goalIds(knowledge?.trainingFeatures);
}
export function relatedActionGoals(state,request,mode,selected=[]){
  const wanted=goalsInText([request.userText,request.preferences].join(' ')),out={};
  if(!wanted.length||mode==='none')return out;
  for(const k of state.knowledge||[]){
    if(k.primaryShareUse==='bookmark'||k.linkOnly||(mode==='selected'?!selected.includes(k.id):!k.useInPlanning))continue;
    for(const [id,features] of Object.entries(k.activityTrainingFeatures||{})){
      const hits=goalIds(features);
      if(goalMatch(wanted,hits))out[id]=[...new Set([...(out[id]||[]),...hits])];
    }
  }
  return out;
}
