// This index belongs to one read only. In particular, never reuse aliases across accounts.
import {activities} from './catalog.js';
import {checkFocusSegments} from './clip-window.js';
import {sourceExtractionSnapshot} from './source-extractions.js';
const key=name=>String(name||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
export function topicIdentities(s){
 const personal=new Set((s.personalActivities||[]).filter(a=>a.status==='confirmed').map(a=>a.id));
 const byId=new Map(),byName=new Map();
 function bind(label,id){
   const name=key(label);
   if(name.length<2)return;
   // Ambiguous names are not unique identities, even when the latest occurrence is clear.
   if(!byName.has(name))byName.set(name,id);
   else if(byName.get(name)!==id)byName.set(name,null);
 }
 for(const a of activities){
   if(a.archived||a.personal&&!personal.has(a.id))continue;
   byId.set(a.id,a);
   for(const label of [a.name,...(a.aliases||[])])bind(label,a.id);
 }
 for(const session of s.sessions||[])for(const i of session.items||[]){
   if(i.status!=='completed'||!i.customName||!i.activityMatch)continue;
   const m=i.activityMatch;
   if(m.kind==='independent')bind(i.customName,null);
   else if(['alias','variant'].includes(m.kind)&&byId.has(m.activityId))bind(i.customName,m.activityId);
 }
 return row=>byId.get(row.activityId||byName.get(key(row.name)));
}
export function compareIdentities(item,existing,resolve){
 const move=resolve(item);
 if(!move)return null;
 let variant;
 for(const match of existing){
   const prior=resolve(match);
   if(!prior)continue;
   if(prior.id===move.id)return {relation:item.activityId&&match.activityId?'same':'alias',match};
   if(!variant&&(prior.familyId&&prior.familyId===move.familyId||prior.canonicalId&&prior.canonicalId===move.canonicalId))
     variant={relation:'variant',match};
 }
 return variant||null;
}

// A checked frame is a local observation. Only a separately confirmed extraction
// of that exact revision can associate the observation with a named action.
export function checkedClips(s,k,c){
 if(!c?.focusSegments?.length||c.knowledgeId!==k.id||k.captureId&&k.captureId!==c.id||
   !c.rawUrl||k.url&&k.url!==c.rawUrl||c.ingestStatus==='queued')return [];
 try{checkFocusSegments(c);}catch{return [];}
 return c.focusSegments.map(segment=>{
   const snapshot=sourceExtractionSnapshot(c,segment);
   const rows=(s.activityExtractions||[]).filter(x=>x.captureId===c.id&&x.knowledgeId===k.id&&x.sourceSnapshot===snapshot);
   const ids=[...new Set(rows.flatMap(x=>x.activityIds))];
   return {id:segment.id,captureId:c.id,name:segment.name,startMs:segment.startMs,endMs:segment.endMs,
     observations:segment.evidence.map(e=>({quote:e.quote,atMs:e.startMs})),ids,snapshot};
 });
}

const quantity=/[一二两三四五六七八九十百零点\d]+(?:\.\d+)?(?:分钟|公斤|kg|秒|组|次|轮|下|遍|小时|米)/gi;
function qualifiers(x){
 const raw=x.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/公斤/g,'kg');
 const units=(raw.match(quantity)||[]).join('/');
 const negative=/避免|不要|不宜|不做|不建议|不推荐|不能|不该|禁止|别做|无需/.test(raw);
 return {units,negative};
}
export function differs(x,y){
 const a=qualifiers(x),b=qualifiers(y);
 return a.negative!==b.negative||!!(a.units&&b.units&&a.units!==b.units);
}
