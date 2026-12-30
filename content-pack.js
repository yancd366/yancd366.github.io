import {templateEntry,videoEntry,shareVideo,packGoals,hydrateVideo} from './pack-extras.js';
import {cleanPackImages} from './pack-images.js';
// A portable selection, never a dump of the account. Both exporters and receivers
// reconstruct the payload from these fields. Imported permissions are always local.
import {publicActivities} from './catalog.js';
import {normalizeActivityDraft} from './personal-activities.js';
import {canonicalCaptureURL,CONTENT_TYPES,PLAN_POINT_KINDS} from './knowledge.js';
import {followURL} from './follow-record.js';
import {normalizeStore} from './storage.js';
import {uid} from './domain.js';

export const PACK_FORMAT='xundong-pack-v1';
export const PACK_LIMIT=5_000_000;
export const publicIds=new Set(publicActivities.map(a=>a.id));
export function packAssert(condition,message='资料包格式不正确。'){
  if(!condition)throw Error(message);
}
export function packText(value,max=120,required=false){
  const v=value??'';
  packAssert(typeof v==='string'&&v.length<=max&&(!required||v.trim()),'资料包的文字为空或过长。');
  packAssert(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]|sk-[\w-]{20,}|LTAI\w{12,}|xd1\.u-|xd-drop-v1\.|xd-session-v1\.|Bearer\s+\S+|(?:api[-_]?key|访问码|登录码|password|token)\s*[:=：]\s*\S+/i.test(v),'内容疑似含有凭据或控制字符，不能传递。');
  return v;
}
export function packId(id){
  packAssert(typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,149}$/.test(id)&&!Object.hasOwn(Object.prototype,id),'资料编号无效。');
  return id;
}
export function packArray(value,max=300){
  const rows=value??[];
  packAssert(Array.isArray(rows)&&rows.length<=max,'资料包中条目过多或格式无效。');
  return rows;
}
export function packLink(value){
  const raw=packText(value,2048);
  if(!raw)return '';
  const u=new URL(followURL(raw));
  for(const key of u.searchParams.keys())packAssert(!/token|secret|signature|credential|auth|password|api.?key|login.?code/i.test(key),'链接包含凭据，请改用公开链接。');
  return u.href;
}
function point(p,plan){
  const out={text:packText(p.text,500,true),evidenceQuote:packText(p.evidenceQuote,500,true),
    evidenceKind:packText(p.evidenceKind,64),evidenceSource:packText(p.evidenceSource,64)};
  if(plan){
    packAssert(Object.hasOwn(PLAN_POINT_KINDS,p.kind),'未知的方案类型。');
    out.kind=p.kind;
  }
  for(const key of ['imageIndex','startMs','endMs'])if(p[key]!=null){
    packAssert(Number.isSafeInteger(p[key])&&p[key]>=0);out[key]=p[key];
  }
  if(p.sources)out.sources=packArray(p.sources,10).map(x=>({title:packText(x.title,200),url:packLink(x.url)}));
  return out;
}

export function articleEntry(k){
  const contentType=k.contentType||null;
  packAssert(!contentType||Object.hasOwn(CONTENT_TYPES,contentType),'未知的资料类型。');
  return {kind:'knowledge',id:packId(k.id),title:packText(k.title,500,true),text:packText(k.text,8000),
    url:packLink(k.url),sourceTitle:packText(k.sourceTitle,200),contentType,
    trainingGoals:packGoals(k),followAlong:videoEntry(k.followAlong,packLink(k.url)),
    topics:packArray(k.topics,30).map(v=>packText(v,80,true)),
    claims:packArray(k.claims,30).map(p=>point(p,false)),planPoints:packArray(k.planPoints,40).map(p=>point(p,true)),
    activityIds:[...new Set(packArray(k.activityIds).map(packId))]};
}
export function activityEntry(a){
  const {ok,draft,errors}=normalizeActivityDraft(a);
  packAssert(ok,errors.join('、'));
  const out={kind:'activity',id:packId(a.id),...draft,parentActivityId:a.parentActivityId?packId(a.parentActivityId):null};
  if(a.source?.quote){
    out.source={quote:packText(a.source.quote,500),knowledgeId:a.source.knowledgeId?packId(a.source.knowledgeId):null,
      url:packLink(a.source.url||a.source.webSearch?.url),lowTrust:true};
  }
  packText(JSON.stringify(out),50000);
  return out;
}
export function packEntry(row){
  if(row?.kind==='activity')return activityEntry(row);
  if(row?.kind==='template')return templateEntry(row);
  if(row?.kind==='knowledge')return articleEntry(row);
  throw Error('不支持的资料类型。');
}
export const rowKey=row=>row.kind+':'+row.id;
export function validatePack(pack){
  packAssert(pack?.format===PACK_FORMAT,'请使用循动资料包，完整备份请从记录页恢复。');
  const entries=packArray(pack.entries).map(packEntry);
  packAssert(entries.length,'请至少选择一项资料。');
  const keys=new Set(entries.map(rowKey));
  packAssert(keys.size===entries.length,'包内有重复编号。');
  for(const row of entries){
    if(row.kind==='activity')packAssert(!publicIds.has(row.id),'导入的动作不能占用公共动作编号。');
    for(const id of row.activityIds||row.items?.map(i=>i.activityId)||[])packAssert(publicIds.has(id)||keys.has('activity:'+id),'缺少关联动作。');
    if(row.parentActivityId)packAssert(row.id!==row.parentActivityId&&(publicIds.has(row.parentActivityId)||keys.has('activity:'+row.parentActivityId)),'缺少母动作。');
    if(row.source?.knowledgeId)packAssert(keys.has('knowledge:'+row.source.knowledgeId),'缺少来源知识。');
  }
  const parents=new Map(entries.filter(x=>x.parentActivityId).map(x=>[x.id,x.parentActivityId]));
  for(const id of parents.keys()){
    const chain=new Set();
    for(let cursor=id;parents.has(cursor);cursor=parents.get(cursor)){
      packAssert(!chain.has(cursor),'动作变式不能循环引用。');chain.add(cursor);
    }
  }
  const result={format:PACK_FORMAT,name:packText(pack.name,80,true).trim(),entries,images:cleanPackImages(pack.images??[],entries)};
  packAssert(new TextEncoder().encode(JSON.stringify(result)).length<=PACK_LIMIT,'文字资料包不能超过 5 MB。');
  return result;
}

export function parsePack(text){
  packAssert(typeof text==='string'&&new TextEncoder().encode(text).length<=PACK_LIMIT,'文件过大。');
  let data;
  try{data=JSON.parse(text);}catch{throw Error('无法读取资料包 JSON。');}
  return validatePack(data);
}

// Only explicitly chosen personal records cross the boundary. Built-ins are references.
export function exportPack(state,{name,knowledge=[],activities=[],templates=[],videos=true}){
  const cards=state.knowledge.filter(k=>knowledge.includes(k.id)&&k.status==='saved');
  const moves=state.personalActivities.filter(a=>activities.includes(a.id)&&a.status==='confirmed');
  packAssert(cards.length===knowledge.length&&moves.length===activities.length,'资料已变化，只能分享已入库知识与未归档动作。');
  const kept=id=>publicIds.has(id)||activities.includes(id);
  const entries=cards.map(k=>{
    const capture=state.captures?.find(c=>c.knowledgeId===k.id);
    const text=k.linkOnly&&k.text===capture?.userNote?'':k.text;
    return articleEntry({...k,text,followAlong:videos?shareVideo(state,k):null,activityIds:k.activityIds.filter(kept)});
  });
  for(const a of moves){
    const row=activityEntry(a);
    if(!kept(row.parentActivityId))row.parentActivityId=null;
    if(row.source&&!knowledge.includes(row.source.knowledgeId))row.source.knowledgeId=null;
    entries.push(row);
  }
  for(const id of templates){
    const plan=state.savedPlans.find(t=>t.id===id);
    packAssert(plan,'模板已改变，请重新选择。');
    packAssert(!plan.items.some(i=>!i.activityId&&i.customName),'模板中有临时动作，暂不能分享。请先关联动作库或取消选择这份模板。');
    packAssert(plan.items.every(i=>kept(i.activityId)),'请同时勾选模板中的个人动作。');
    entries.push(templateEntry(plan));
  }
  return validatePack({format:PACK_FORMAT,name,entries});
}

const normalized=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const titleOf=row=>row.kind==='knowledge'?row.title:row.name;
function sameContent(a,b){
  const core=({id,parentActivityId,activityIds,source,...data})=>JSON.stringify([data,source?.quote,source?.url]);
  return core(a)===core(b);
}
function activityNames(a){
  return [a.name,...(a.aliases||[])].map(normalized).filter(Boolean);
}
function matches(row,candidate){
  if(row.kind==='template')return normalized(row.name)===normalized(candidate.name);
  if(row.kind==='activity'){
    const names=activityNames(candidate);
    return activityNames(row).some(name=>names.includes(name));
  }
  return Boolean(row.url&&canonicalCaptureURL(row.url)===canonicalCaptureURL(candidate.url))||
    Boolean(normalized(row.title)&&normalized(row.title)===normalized(candidate.title));
}

// Foreign personal IDs have no meaning in this account, even when their
// strings happen to match. Resolve by content before comparing ordered rows.
function resolvePersonalIds(pack,library){
  const moves=new Map(pack.entries.filter(e=>e.kind==='activity').map(a=>[a.id,a]));
  const resolved=new Map();
  function localId(id){
    if(publicIds.has(id))return id;
    if(resolved.has(id))return resolved.get(id);
    // validatePack already rejects cycles and missing references.
    const incoming=moves.get(id);
    const parent=incoming.parentActivityId?localId(incoming.parentActivityId):null;
    if(incoming.parentActivityId&&!parent){resolved.set(id,null);return null;}
    const matchesLocal=library.filter(a=>{
      if(publicIds.has(a.id)||(a.parentActivityId||null)!==parent||!matches(incoming,a))return false;
      try{return sameContent(incoming,activityEntry(a));}catch{return false;}
    });
    const result=matchesLocal.length===1?matchesLocal[0].id:null;
    resolved.set(id,result);
    return result;
  }
  return localId;
}

export function previewPack(state,input){
  const pack=validatePack(input);
  const library=[...publicActivities,...state.personalActivities.filter(a=>a.status==='confirmed')];
  const localId=resolvePersonalIds(pack,library);
  const seen=[];
  return pack.entries.map(row=>{
    const isMove=row.kind==='activity',key=rowKey(row);
    const template=row.kind==='template';
    const aligned=template?{...row,items:row.items.map(i=>({...i,activityId:localId(i.activityId)}))}:null;
    const candidates=(template?state.savedPlans:isMove?library:state.knowledge).filter(c=>matches(row,c)).map(c=>{
      let exact=false;
      try{
        if(template)exact=aligned.items.every(i=>i.activityId)&&sameContent(aligned,templateEntry(c));
        else if(isMove)exact=localId(row.id)===c.id;
        else exact=c.status==='saved'&&sameContent(row,articleEntry({...c,followAlong:shareVideo(state,c)}));
      }catch{/* malformed legacy items may only be matched by hand */}
      return {id:c.id,label:template||isMove?c.name:c.title,detail:template?c.items.length+' 个动作':isMove?c.description:c.text,exact,public:isMove&&publicIds.has(c.id)};
    });
    const earlier=seen.find(c=>row.kind===c.kind&&matches(row,c));
    seen.push(row);
    const same=candidates.find(c=>c.exact);
    const status=same?'same':candidates.length||earlier?'conflict':'new';
    return {key,row,label:titleOf(row),status,candidates,existing:same?.id,relatedKey:earlier&&rowKey(earlier)};
  });
}

function decisions(state,pack,selected){
  const choices=packArray(selected).map(x=>typeof x==='string'?{key:x}:x);
  const byKey=new Map(choices.map(c=>[c.key,c]));
  const picked=previewPack(state,pack).filter(p=>byKey.has(p.key));
  packAssert(picked.length&&picked.length===choices.length,'请选择并核对要导入的条目。');
  const result=[],mapped=new Map();
  const existingNames=new Set([...publicActivities,...state.personalActivities].flatMap(activityNames));
  for(const p of picked){
    const {key,row,status,candidates,existing}=p,chosen=byKey.get(key);
    let choice=chosen.choice||(status==='same'?'reuse':status==='new'?'new':'');
    const target=choice==='reuse'?existing:chosen.targetId;
    const isMove=row.kind==='activity';
    if(choice==='link'||choice==='reuse'||choice==='variant'){
      packAssert(target&&candidates.some(c=>c.id===target),'关联目标已变化，请重新核对。');
      if(choice!=='variant'){
        mapped.set(key,target);result.push({...p,choice,target});continue;
      }
      packAssert(isMove,'只能为动作创建变式。');
    }else packAssert(choice==='copy'||choice==='new'&&status==='new','同名或同来源内容需要先选择处理方式。');
    const name=choice==='new'?p.label:packText(chosen.name,isMove?40:row.kind==='template'?60:120,true).trim();
    if(choice!=='new')packAssert(normalized(name)!==normalized(p.label),'请为副本或变式填写不同的名称。');
    if(isMove){
      packAssert(!existingNames.has(normalized(name)),'动作名称已存在，请改名或关联已有动作。');
      existingNames.add(normalized(name));
    }else if(row.kind==='template'){
      packAssert(!state.savedPlans.some(t=>normalized(t.name)===normalized(name)),'模板名称已存在。');
    }else packAssert(!state.knowledge.some(k=>normalized(k.title)===normalized(name))&&!result.some(r=>!r.target&&normalized(r.name)===normalized(name)),'知识标题重复，请改名或保留已有卡片。');
    const id=isMove?'my-'+uid():uid();
    mapped.set(key,id);result.push({...p,choice,target,name});
  }
  for(const d of result){
    if(d.row.kind==='activity'&&d.row.parentActivityId&&!publicIds.has(d.row.parentActivityId)&&!d.target){
      packAssert(mapped.has('activity:'+d.row.parentActivityId),'请同时选择变式的母动作，或跳过此变式。');
    }
  }
  return {rows:result,mapped};
}

export function applyPack(state,input,selected,now=new Date()){
  const pack=validatePack(input),next=structuredClone(state),date=now.toISOString();
  const {rows,mapped}=decisions(state,pack,selected);
  const moveId=id=>publicIds.has(id)?id:mapped.get('activity:'+id);
  let added=0,linked=0;
  for(const {row,key,choice,target,name} of rows){
    const {kind,id,...fields}=row;
    const meta={id:mapped.get(key),createdAt:date,updatedAt:date};
    const activityIds=[...new Set((row.activityIds||[]).map(moveId).filter(Boolean))];
    if(choice==='reuse'||choice==='link'){
      // Reuse alone never changes a local record. Linking is an explicit additional consent.
      if(choice==='link'&&kind==='knowledge'){
        const card=next.knowledge.find(k=>k.id===target);
        const merged=[...new Set([...card.activityIds,...activityIds])];
        if(merged.length!==card.activityIds.length){card.activityIds=merged;card.updatedAt=date;linked++;}
      }
      continue;
    }
    if(kind==='template'){
      const items=row.items.map(i=>{
        const activityId=moveId(i.activityId);
        packAssert(activityId,'请同时核对模板的个人动作。');
        return {...i,activityId,reason:''};
      });
      next.savedPlans.push({...meta,name,items,request:row.request,explanation:'',fromSessionId:null,useCount:0,lastUsedAt:null});
    }else if(kind==='activity'){
      const source=fields.source?{...fields.source,knowledgeId:mapped.get('knowledge:'+fields.source.knowledgeId)||null}:null;
      const parentActivityId=choice==='variant'?target:moveId(fields.parentActivityId)||null;
      next.personalActivities.push({...fields,...meta,name,parentActivityId,source,personalNote:'',
        planningUse:'manual_only',status:'confirmed',archivedAt:null});
    }else{
      const {trainingGoals,followAlong,...article}=fields;
      next.knowledge.push({...article,...hydrateVideo(row,date),...meta,title:name,activityIds,sourceKind:fields.url?'web':'self',
        status:'saved',useInPlanning:false,importedFromPack:true});
    }
    added++;
  }
  return {state:normalizeStore(next),added,linked,mapped};
}

export const importPack=(...args)=>applyPack(...args).state;
