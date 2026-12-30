// A topic links independent sources and records the user's selection.
// Reading or comparing a source never changes a list, plan, or training log.
import {uid} from './domain.js';
import {activityById} from './catalog.js';
import {trialMoves} from './trial-ideas.js';
import {supportsFact,supportsMovements} from './fact-support.js';
import {checkedClips,compareIdentities,topicIdentities,differs} from './topic-evidence.js';

const plain=x=>String(x||'').trim();
export const topicTerm=x=>plain(x).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'')
  .replace(/(?:攀岩|上墙|爬墙|抱石)(?:前|准备|热身)/g,'攀岩热身').replace(/抱石|爬墙|上墙/g,'攀岩')
  .replace(/暖身|热体/g,'热身').replace(/拉背|练背|背部训练/g,'背部')
  .replace(/髋关节|胯部/g,'髋部').replace(/手指头/g,'手指').replace(/敏捷梯|软梯/g,'绳梯').replace(/步伐|步法/g,'脚步');
const id=x=>typeof x==='string'&&/^[-_a-zA-Z0-9:.]{1,150}$/.test(x);
const req=(ok,message='专项资料格式无效。')=>{if(!ok)throw Error(message);};
const text=(s,len)=>typeof s==='string'&&s.trim()&&s.length<=len;
const unique=(rows,limit,key)=>Array.isArray(rows)&&rows.length<=limit&&new Set(rows.map(x=>x?.[key])).size===rows.length;
export const topicById=(state,id)=>state.specialties?.find(t=>t.id===id);
export const currentList=topic=>topic.lists.find(x=>x.id===topic.currentId);
export const sourceById=(state,id)=>state.knowledge.find(k=>k.id===id);
const sameIdea=x=>plain(x).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export const optionKey=x=>x.activityId?'move:'+x.activityId:'idea:'+sameIdea(x.name);
export function topicOptions(topic){
  const result=new Map();
  for(const s of topic.sources)for(const row of s.picks){
    const key=optionKey(row);
    if(!result.has(key))result.set(key,{...row,sources:[]});
    result.get(key).sources.push({knowledgeId:s.knowledgeId,quote:row.quote,position:row.position});
  }
  return [...result.values()];
}
export function sourceLines(k){
  if(!k||k.linkOnly||k.status!=='saved'||k.sourceKind!=='self')return [];
  // A previously imported personal outline can hold one source quote per row.
  if(k.importedFromPack&&k.claims?.length&&k.claims.every(c=>c.evidenceSource==='user_provided'&&c.evidenceKind==='user_text'))
    return k.claims.map(c=>c.evidenceQuote);
  return plain(k.text).split(/\r?\n/).map(plain).filter(Boolean);
}
export function createTopic(s,{name,sourceId,lines,aliases=[]},now=new Date()){
  name=plain(name);
  req(text(name,60)&&topicTerm(name),'给专项起一个 60 字内的名称。');
  req(!s.specialties.some(t=>topicTerm(t.name)===topicTerm(name)),'已有同名专项，直接打开或换一个名字。');
  const k=sourceId&&sourceById(s,sourceId);
  req(!sourceId||k,'来源已经移除。');
  const entries=lines??sourceLines(k);
  req(Array.isArray(entries)&&entries.length<=100&&entries.every(x=>text(x,500)),'每行保留一个环节，最多 100 行，每行 500 字。');
  const time=now.toISOString(),list={id:uid(),createdAt:time,items:entries.map(name=>({id:uid(),name:plain(name)}))};
  const names=[...new Set(aliases.map(plain).filter(Boolean))];
  req(names.length<=10&&names.every(x=>text(x,40)),'最多 10 个别名，每个 40 字内。');
  const t={id:uid(),version:1,name,aliases:names,createdAt:time,updatedAt:time,
    lists:[list],currentId:list.id,sources:k?[{knowledgeId:k.id,addedAt:time,picks:[]}]:[]};
  s.specialties.push(t);
  return t;
}
const generic=new Set(['训练','练习','热身','方法','视频','资料','动作','计划','放松','分享','合集','个人']);
function overlap(a,b){
  if(!a||!b)return [];
  const hits=new Set();
  for(let i=1;i<a.length;i++){
    const token=a.slice(i-1,i+1);
    if(!generic.has(token)&&b.includes(token)&&!/^\d+$/.test(token))hits.add(token);
  }
  return [...hits];
}
function sourceMoves(s,k,clips){
  const extractions=(s.activityExtractions||[]).filter(x=>{
    if(x.knowledgeId!==k.id)return false;
    if(!x.sourceSnapshot)return true;
    let prior;
    try{prior=JSON.parse(x.sourceSnapshot);}catch{return false;}
    if(prior?.type!=='action'||!String(prior.id).startsWith('focus-'))return true;
    return clips.some(c=>c.id===prior.id&&c.captureId===x.captureId&&c.snapshot===x.sourceSnapshot);
  });
  return trialMoves({activityExtractions:extractions},k);
}
export function suggestTopics(s,knowledgeId,resolve=topicIdentities(s)){
  const k=sourceById(s,knowledgeId);
  if(!k)return [];
  const c=s.captures.find(x=>x.knowledgeId===k.id);
  const brief=c?.sourceBrief||k.sourceBrief,clips=checkedClips(s,k,c);
  const terms=[k.title,...(k.topics||[]),c?.shareText,c?.userNote,brief?.title,brief?.summary,...(brief?.tags||[]),
    ...clips.flatMap(x=>[x.name,...x.observations.map(o=>o.quote)]),
    ...(k.trialIdeas||[]).flatMap(x=>[x.text,x.trigger]),k.status==='saved'&&!k.linkOnly?k.text:''].filter(Boolean).map(topicTerm);
  const moves=sourceMoves(s,k,clips);
  const results=[];
  for(const t of s.specialties||[]){
    if(k.independentTopics?.includes(t.id)||t.sources.some(x=>x.knowledgeId===k.id))continue;
    const names=[t.name,...t.aliases].map(topicTerm);
    const existing=[...currentList(t).items,...topicOptions(t)];
    const exact=names.find(n=>n.length>=2&&!generic.has(n)&&terms.some(w=>w.includes(n)));
    const common=moves.find(a=>existing.some(i=>i.activityId===a.id));
    const slot=currentList(t).items.find(i=>{
      const term=topicTerm(i.name);
      return term.length>=3&&term.length<=40&&!/^(日常|全身|基础|局部|简单)?(准备|拉伸|热身|放松|活动|训练|运动|练习)(环节|动作|活动)?\d*$/.test(term)&&
        terms.some(x=>x.includes(term));
    });
    const identity=common||exact||slot?null:moves.map(a=>compareIdentities({activityId:a.id},existing,resolve))
      .filter(Boolean).sort((a,b)=>Number(a.relation==='variant')-Number(b.relation==='variant'))[0];
    const words=new Set(names.flatMap(n=>terms.flatMap(w=>overlap(n,w))));
    const points=Number(!!exact)*12+(common?8:slot?7:identity?.relation==='alias'?6:identity?3:0)+Math.min(4,words.size);
    if(!points)continue;
    const reason=exact?'匹配「'+exact+'」':common?'都有「'+common.name+'」':slot?'清单中有「'+slot.name+'」':
      identity?'可能是「'+identity.match.name+'」的'+(identity.relation==='alias'?'另一种叫法':'变式'):'相关词 · '+[...words].slice(0,3).join('、');
    results.push({id:t.id,name:t.name,reason,points});
  }
  return results.sort((a,b)=>b.points-a.points);
}

export const relationLabel={same:'已有内容',alias:'可能是同一动作的别名',similar:'名称相近，需核对',variant:'可能是变式',supplement:'可补充环节',new:'新内容',conflict:'说法可能有分歧'};
function relation(entry,existing,resolve){
  const a=activityById(entry.activityId),name=topicTerm(entry.name);
  const same=existing.find(x=>a?x.activityId===a.id:x.kind!=='activity'&&sameIdea(x.name)===sameIdea(entry.name));
  if(same)return {relation:'same',match:same};
  const identity=compareIdentities(entry,existing,resolve);
  if(identity)return identity;
  const similar=a&&existing.find(x=>[entry.name,...(a?.aliases||[])].some(t=>{
    const n=topicTerm(t);
    return n.length>=2&&topicTerm(x.name).includes(n);
  }));
  if(similar)return {relation:'similar',match:similar};
  const nearest=existing.map(x=>({x,score:overlap(name,topicTerm(x.name)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score)[0]?.x;
  if(nearest)return {relation:differs(nearest.name,entry.name)?'conflict':'supplement',match:nearest};
  return {relation:'new'};
}
function fromSource(s,k,clips){
  const moves=sourceMoves(s,k,clips).map(a=>{
    const clip=clips.find(x=>x.ids.includes(a.id));
    if(clip){
      const e=clip.observations[0];
      return {kind:'activity',activityId:a.id,key:'move:'+a.id,name:a.name,quote:e.quote,position:'已核对画面 · '+e.atMs/1000+' 秒'};
    }
    const source=k.activityLinks?.find(x=>x.activityId===a.id);
    const quote=plain(source?.evidenceQuote||(a.source?.knowledgeId===k.id?a.source.quote:''));
    const position=source?.startMs!=null?Math.floor(source.startMs/1000)+' 秒':'本人已核对的关联';
    return {kind:'activity',activityId:a.id,key:'move:'+a.id,name:a.name,...(quote?{quote,position}:{})};
  });
  if(k.linkOnly||k.status!=='saved')return moves;
  const points=[...(k.claims||[]),...(k.planPoints||[])];
  const ideas=points.flatMap((p,n)=>{
    const quote=plain(p.evidenceQuote);
    if(!quote)return [];
    const position=p.startMs!=null?Math.floor(p.startMs/1000)+' 秒':p.imageIndex!=null?'第 '+(p.imageIndex+1)+' 张':'第 '+(n+1)+' 条';
    const name=supportsFact(p.text,[quote])&&supportsMovements(p.text,[quote])?plain(p.text):quote;
    return [{key:'idea:'+n,kind:'idea',name,quote,position}];
  });
  if(!points.length&&k.sourceKind==='self'){
    sourceLines(k).forEach((quote,n)=>ideas.push({key:'idea:'+n,kind:'idea',name:quote,quote,position:'原文第 '+(n+1)+' 行'}));
  }
  return [...moves,...ideas].filter(x=>text(x.name,500)&&(!x.quote||text(x.quote,500)));
}
export function compareSource(s,topicId,knowledgeId){
  const t=topicById(s,topicId),k=sourceById(s,knowledgeId);
  req(t&&k,'专项或原资料已移除。');
  const list=currentList(t),existing=[...list.items,...topicOptions(t)];
  const saved=t.sources.find(x=>x.knowledgeId===knowledgeId);
  const clips=checkedClips(s,k,s.captures?.find(c=>c.knowledgeId===k.id)),resolve=topicIdentities(s);
  const entries=fromSource(s,k,clips).map(e=>{
    const {match,relation:reason}=relation(e,existing,resolve);
    return {...e,relation:reason,match:match?.name||'',slotId:list.items.find(x=>x.id===match?.id)?.id||null,
      selected:Boolean(saved?.picks.some(i=>optionKey(i)===optionKey(e)))};
  });
  return {topicId,knowledgeId,topic:t.name,title:k.title,linked:!!saved,entries,clips,
    stamp:JSON.stringify([k.updatedAt,k.url,k.title,k.status,k.linkOnly,t.updatedAt,t.currentId,entries,clips])};
}
export function acceptSource(s,prior,{mode,keys=[],slots={}},now=new Date()){
  const {topicId,knowledgeId}=prior;
  const current=compareSource(s,topicId,knowledgeId);
  req(prior.stamp===current.stamp,'专项或来源有变化，请重新对照。');
  const k=sourceById(s,knowledgeId),t=topicById(s,topicId),at=now.toISOString();
  if(mode==='independent'){
    req(!current.linked,'已经关联，请先在专项中移除这一来源。');
    k.independentTopics=[...new Set([...(k.independentTopics||[]),topicId])];k.updatedAt=at;
    return;
  }
  req(['source','pick'].includes(mode),'请选择资料处理方式。');
  req(Array.isArray(keys)&&(mode==='pick'?keys.length>0:!keys.length)&&new Set(keys).size===keys.length,'请逐项勾选要加入的内容。');
  const picks=keys.map(key=>{
    const e=current.entries.find(x=>x.key===key);
    req(e&&!e.selected,'所选项目已变化或重复。');
    const slot=Object.hasOwn(slots,key)?slots[key]:e.slotId;
    req(!slot||currentList(t).items.some(i=>i.id===slot),'所选环节已变化。');
    const {kind,name,activityId,quote,position}=e;
    return {id:uid(),kind,name,slotId:slot||null,...(activityId?{activityId}:{}),...(quote?{quote,position}:{})};
  });
  req(new Set(picks.map(optionKey)).size===picks.length,'请勿重复选择同一内容。');
  const old=t.sources.find(x=>x.knowledgeId===knowledgeId);
  if(old)old.picks.push(...picks);
  else t.sources.push({knowledgeId,addedAt:at,picks});
  if(k.independentTopics?.includes(t.id))k.independentTopics=k.independentTopics.filter(x=>x!==t.id);
  t.updatedAt=at;
}
export function detachSource(s,topicId,knowledgeId,now=new Date()){
  const t=topicById(s,topicId);
  req(t?.sources.some(x=>x.knowledgeId===knowledgeId),'专项来源已移除。');
  t.sources=t.sources.filter(x=>x.knowledgeId!==knowledgeId);
  t.updatedAt=now.toISOString();
}
export function topicActivityIds(t){
  return [...new Set([...t.lists.flatMap(v=>v.items),...t.sources.flatMap(x=>x.picks)].map(x=>x.activityId).filter(Boolean))];
}
export function validateTopics(s,known){
  const sources=new Set(s.knowledge.map(k=>k.id));
  req(unique(s.specialties,500,'id'));
  for(const t of s.specialties){
    req(t.version===1&&id(t.id)&&text(t.name,60)&&Array.isArray(t.aliases)&&t.aliases.length<=10&&t.aliases.every(n=>text(n,40)));
    req(unique(t.lists,500,'id')&&currentList(t)&&unique(t.sources,1000,'knowledgeId'));
    for(const v of t.lists){
      req(id(v.id)&&unique(v.items,100,'id')&&v.items.every(i=>id(i.id)&&text(i.name,500)));
    }
    for(const x of t.sources){
      req(sources.has(x.knowledgeId)&&unique(x.picks,500,'id'),'专项引用的来源不存在或重复。');
      for(const p of x.picks)req(id(p.id)&&text(p.name,500)&&(p.kind==='activity'&&id(p.activityId)||p.kind==='idea'&&text(p.quote,500))&&
        (!p.slotId||t.lists.some(v=>v.items.some(i=>i.id===p.slotId))));
    }
    req(topicActivityIds(t).every(k=>known.has(k)),'专项引用的动作不存在。');
  }
  for(const k of s.knowledge)if(k.independentTopics!=null)req(Array.isArray(k.independentTopics)&&k.independentTopics.every(id),'独立保存标记无效。');
}
