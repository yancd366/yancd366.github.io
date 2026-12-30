import {RESULT_FORMAT,reviewTask} from './review-task.js';
import {REQUEST_FORMAT,reviewStats} from './review-request.js';
import {packAssert,packArray,packId,packText} from './content-pack.js';
import {exactPassage,supportsFact,supportsMovements} from './fact-support.js';
import {places,goals} from './catalog.js';
export {RESULT_FORMAT,reviewTask};
export const MAX_RESULT_BYTES=2_000_000;

export function reviewScaffold(request,runId=crypto.randomUUID()){
  packAssert(request?.format===REQUEST_FORMAT,'需要月度分析文件。');
  return {format:RESULT_FORMAT,batchId:packId(request.batchId),runId:packId(runId),reviewed:[],report:[],proposals:[],questions:[],improvements:[]};
}
function keys(x,allowed){
  packAssert(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>allowed.includes(k)),'复盘含有未知字段，请按规范重新生成。');
}
function list(values,limit){
  packAssert(Array.isArray(values),'复盘结果缺少清单。');
  return packArray(values,limit);
}
function statement(value,max=200){
  const text=packText(value,max,true).trim();
  packAssert(!/https?:|[<>]|诊断|治疗|治愈|根治|矫正|康复处方|导致|必然|保证|引发|防止受伤|肯定有效/.test(text),'建议含外部链接、标记、医学承诺或因果推断。请改成有依据的事实或待核对问题。');
  return text;
}
function citation(x){
  keys(x,['ref','revision','path','quote']);
  packAssert(typeof x.revision==='string'&&/^[a-f0-9]{64}$/.test(x.revision),'缺少有效的来源修订号。');
  packAssert(typeof x.path==='string'&&/^[a-zA-Z][a-zA-Z0-9]*(?:\.(?:[a-zA-Z][a-zA-Z0-9]*|\d{1,5})){0,4}$/.test(x.path)
    &&!x.path.split('.').some(k=>Object.hasOwn(Object.prototype,k)||['url','activityRef','sourceRef','work'].includes(k)),'原文位置无效。');
  return {ref:packId(x.ref),revision:x.revision,path:x.path,quote:packText(x.quote,500,true)};
}
const fields={knowledge:[],activity:['category'],template:['place','items'],trial:['target'],link:['target','activityRef']};
function parseProposal(x){
  packAssert(typeof x?.kind==='string'&&Object.hasOwn(fields,x.kind),'不支持这类复盘操作。');
  keys(x,['id','kind','title','text','sources',...fields[x.kind]]);
  const p={id:packId(x.id),kind:x.kind,title:statement(x.title,40),text:statement(x.text),sources:list(x.sources,4).map(citation)};
  if(x.kind==='activity'){
    packAssert(typeof x.category==='string'&&x.category!=='balanced'&&Object.hasOwn(goals,x.category),'动作类别无效。');
    p.category=x.category;
  }
  if(x.kind==='template'){
    packAssert(typeof x.place==='string'&&Object.hasOwn(places,x.place),'训练场地无效。');
    p.place=x.place;
    p.items=list(x.items,100).map(i=>{
      keys(i,['ref','minutes']);
      packAssert(Number.isInteger(i.minutes)&&i.minutes>=1&&i.minutes<=180,'模板预计分钟无效。');
      return {ref:packId(i.ref),minutes:i.minutes};
    });
    packAssert(p.items.length&&p.items.reduce((n,i)=>n+i.minutes,0)<=180,'模板应有动作，总预计时长上限为 180 分钟。');
  }
  if(['trial','link'].includes(x.kind))p.target=packId(x.target);
  if(x.kind==='link')p.activityRef=packId(x.activityRef);
  return p;
}
function parse(raw){
  packAssert(raw?.format===RESULT_FORMAT,'请使用月度复盘结果文件，不能上传原始备份或分析材料。');
  keys(raw,['format','batchId','runId','reviewed','report','proposals','questions','improvements']);
  const proposals=list(raw.proposals,60).map(parseProposal),reviewed=list(raw.reviewed,10000).map(packId);
  packAssert(new Set(proposals.map(x=>x.id)).size===proposals.length&&new Set(reviewed).size===reviewed.length,'建议或来源编号重复。');
  const report=list(raw.report,30).map(x=>{
    keys(x,['text','sources']);
    return {text:statement(x.text),sources:list(x.sources,4).map(citation)};
  });
  return {format:RESULT_FORMAT,batchId:packId(raw.batchId),runId:packId(raw.runId),reviewed,report,proposals,
    questions:list(raw.questions,30).map(x=>statement(x)),improvements:list(raw.improvements,30).map(x=>statement(x))};
}
export function readReviewResult(text){
  packAssert(typeof text==='string'&&new TextEncoder().encode(text).length<=MAX_RESULT_BYTES,'结果文件需小于 2 MB。');
  let raw;
  try{raw=JSON.parse(text);}catch{throw Error('无法读取复盘结果 JSON。');}
  return parse(raw);
}

function field(data,path){
  let value=data;
  for(const key of path.split('.')){
    if(!value||typeof value!=='object'||!Object.hasOwn(value,key))return null;
    value=value[key];
  }
  return typeof value==='string'||typeof value==='number'?String(value):null;
}
function issue(p,index,reviewed){
  const accessible=(ref,kind)=>{
    const row=index.get(ref);
    return row?.data&&reviewed.has(ref)&&(!kind||row.kind===kind);
  };
  if(!p.sources.length)return '没有逐字依据';
  for(const s of p.sources){
    if(!accessible(s.ref))return '来源未核对、已变化或被移除';
    const row=index.get(s.ref);
    if(row.revision!==s.revision)return '来源修订号不一致';
    if(!exactPassage(field(row.data,s.path),s.quote))return '原话与所标位置不符';
  }
  const quotes=p.sources.map(s=>s.quote);
  if(![p.text,p.title].filter(Boolean).every(t=>supportsFact(t,quotes)&&supportsMovements(t,quotes)))return '具体说法、动作、数量或时间无法核实';
  if(['knowledge','activity'].includes(p.kind)&&!p.sources.some(s=>/^(excerpts\.\d+|quotes\.\d+\.quote|description|steps\.\d+|myNote|text|note|feedback|exercises\.\d+\.feedback)$/.test(s.path)))return '没有可核对的原始文字或动作做法';
  if(p.target&&(!accessible(p.target,'knowledge')||!p.sources.some(s=>s.ref===p.target)))return '需要引用本次核对的目标资料';
  if(p.activityRef&&!accessible(p.activityRef,'activity'))return '待关联动作不在本次已核对范围';
  if(p.items?.some(i=>!accessible(i.ref,'activity')))return '模板引用了未核对或缺失的个人动作';
  return '';
}

// No state mutation: structural faults reject the file; a factual mismatch
// blocks just that suggestion. Numbers come only from local, matching rows.
export function checkReviewResult(raw,request){
  const result=parse(raw);
  packAssert(request?.format===REQUEST_FORMAT&&result.batchId===request.batchId,'结果与本次复盘不匹配。');
  const all=[...request.items,...request.context],index=new Map(all.map(x=>[x.ref,x]));
  const reviewed=new Set(result.reviewed);
  packAssert(result.reviewed.every(ref=>index.has(ref)),'结果提到了本次范围以外的资料。');
  const check=p=>{
    const reason=issue(p,index,reviewed);
    return {...p,eligible:!reason,reason};
  };
  return {...result,report:result.report.map(check),proposals:result.proposals.map(check),
    remaining:all.filter(x=>!reviewed.has(x.ref)||!x.data).map(x=>x.ref),
    stats:reviewStats(request.items.filter(x=>x.data))};
}
