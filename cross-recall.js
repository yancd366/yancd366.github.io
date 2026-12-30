import {practiceSource} from './practice-source.js';
import {topicTerm} from './specialties.js';
import {historyPeriod} from './history-period.js';
import {collectionIndex,searchCollection} from './collection-search.js';
import {recordedActivityId} from './training-identity.js';
import {activityById} from './catalog.js';

const validQuestion=q=>!/https?:|帮我安排|制定|想练|教我|怎么练|怎么做|适合我|要不要|应不应该|能不能练|应该怎么|写下|补记|给我推荐|加入|刚刚做完/.test(q);
const sources=/收藏|知识库|待试|待尝试|专项|保存的|存过/;
const pendingOnly=/(?:尚|还|从来|一直)?(?:没(?:有)?|未)(?:试|练|做|用|跟)(?:过|用|上|到)?/;
const asksUntried=q=>pendingOnly.test(q.replace(/有没有/g,''));
const attemptWords=/试过|练过|做过|做了|练了|用过|跟过|用上/;
const use=/对照|对比|关联|实际|用过|试过|试了|练了|做了|做过|练过|跟过|反馈|感受|后来|用上|实践/;
const clean=q=>topicTerm(q).replace(/有没有/g,'').replace(pendingOnly,'').replace(/是不是|已经|多少|其中|还剩|当中|里面|哪些是|过的|过哪些|剩下|过了|哪一项|哪项|没用上|几回|感觉|过什么|什么样|之后|几种|跟了|一下|实际用到|真正用到|还没有试过|从来没试过|确实|这些|真正|经常|哪一类|哪些|我的|反馈如何|还没用过|没有试过|没试过|情况如何|保存后|清单|有没有|那几个|那些|这个|哪几个|几次|几组|几场|上次|之前|最近|现在|以前|当时|过去|刚才|帮我|回查|回顾|给我|帮忙|找一下|记得|查查|看看|对照|对比|比较|关联|相关|视频|亲自|实践|你说|跟着|课程|用到|哪一条|哪个|效果|那条|哪条|资料|收藏|知识库|专项|待尝试|待试|存过|保存|例子|最近一次|真实|实练|实际|练过|做过|试过|练了|做了|试了|用上|用过|跟过|后来|练习|感受|反馈|用法|情况|怎么样|怎么|哪些|哪个|什么|那次|怎样|还有|我的|动作|还没|没有|反馈如何|后来呢|还有谁|当时做的|练习中|查|我|和|是|里|想|再|也|的|都|吗|有|过|了|次|呢/g,'');
export function crossIntent(text,history=[],now=new Date(),topics=[]){
 const q=topicTerm(text);
 if(!validQuestion(text))return null;
 const prior=history.at(-1),lastUser=history.at(-2);
 const range=historyPeriod(text,now),scoped=range.rest;
 const knownTopic=topics.some(t=>[t.name,...(t.aliases||[])].some(x=>{const n=topicTerm(x);return n.length>=3&&q.includes(n);}));
 const explicit=(sources.test(q)||knownTopic)&&(use.test(q)||asksUntried(q))&&!/^(我)?(最近|之前|上次)?收藏(过|了)?(哪些|什么|了什么)(视频|资料|链接)?$/.test(q);
 const follow=scoped.length<32&&(asksUntried(scoped)||/还没|没用|没有练|没有试|之后怎么样|实际做|后来|感受|感觉|反馈|试过|练过|练了|记录|实练|来源|原片|收藏|几组|几次|几场|什么时候|用过|随记|没试|做了|情况/.test(scoped))&&
   !scoped.replace(pendingOnly,'').replace(/那些|哪些是|其中|实际|还剩|剩下|还有|用上|然后|当时|这些|这条|这个|几个|那次|对应|这次|它们|其中|什么|之后|哪些|怎么样|怎么|如何|怎样|次日|第二天|后来|感受|感觉|反馈|试过|练过|练了|记录|实练|来源|原片|收藏|几组|几次|几场|什么时候|用过|随记|没试|做了|情况|再|那|也|的|呢|我|有|没|吗|更|好|了|试|过/g,'');
 const inherited=follow&&!explicit&&prior?.role==='assistant'&&lastUser?.role==='user'&&
   ['local_cross','local_topic','local_history','local_experience','local_collection'].includes(prior.intent);
 if(!explicit&&!inherited||/话题|写入|加入|帮我记|生成|做个|计划怎么|想要/.test(text))return null;
 const base=inherited?(prior.cross?.base||prior.scopeQuery||lastUser.text):text;
 if(inherited&&!sources.test(text)){
   const query=range.start?text.replace(range.rest,'')+historyPeriod(base,now).rest:base;
   if(prior.intent==='local_history')return {intent:'local_history',scopeQuery:query+(/次日|第二天/.test(text)?'次日随记':''),practice:{at:now.toISOString()},text:'继续看相关实练。'};
   if(prior.intent==='local_experience')return {intent:'local_experience',scopeQuery:query,memoryAt:now.toISOString(),text:'继续看这段经历。'};
 }
 const phrase=inherited&&range.start===0?(prior.cross?.phrase||base):text;
 const only=inherited?(prior.cross?.only||prior.local?.flatMap(x=>[x.id,...(x.others||[])]))?.filter(Boolean):null;
 const untried=asksUntried(text)||Boolean(inherited&&prior.cross?.untried&&!attemptWords.test(text));
 return {intent:'local_cross',text:'',cross:{base,phrase,untried,question:text,at:now.toISOString(),...(only?{only}: {})}};
}
const point=t=>Date.parse(t)||0;
const reverse=(a,b)=>point(b.date)-point(a.date);
const match=(a,b)=>a.length>1&&b.length>1&&(a.includes(b)||b.includes(a));
export function crossLookup(s,query){
 const now=new Date(query.at),period=historyPeriod(query.phrase,now);
 const keyword=clean(historyPeriod(query.base,now).rest);
 const savedPeriod=period.start>0&&/(?:个?月|年|周|天|日|号)(?:我|里|内|刚|新|刚刚|曾经|之前|存的)*收藏/.test(query.phrase);
 const inPeriod=at=>point(at)>=period.start&&point(at)<period.end;
 const inTime=at=>savedPeriod?point(at)>0&&point(at)<=+now:inPeriod(at);
 const topics=(s.specialties||[]).filter(t=>keyword?[t.name,...t.aliases].some(x=>match(topicTerm(x),keyword)):/专项/.test(query.base));
 const topicIds=new Set(topics.map(t=>t.id));
 const cards=new Set(topics.flatMap(t=>t.sources.map(x=>x.knowledgeId)));
 if(keyword){
   for(const k of s.knowledge||[])if([k.title,...(k.topics||[]),...((k.trialIdeas||[]).map(i=>i.text))].some(x=>match(topicTerm(x),keyword)))cards.add(k.id);
   const hits=searchCollection(collectionIndex(s),keyword);
   for(const row of hits)for(const id of row.ids)cards.add(id);
 }else if(!topics.length)for(const k of s.knowledge||[])cards.add(k.id);
 if(query.only){
   cards.clear();
   for(const id of query.only)if(s.knowledge.some(k=>k.id===id))cards.add(id);
   topicIds.clear();
 }
 if(savedPeriod){
   for(const id of cards)if(!s.knowledge.some(k=>k.id===id&&inPeriod(k.createdAt)))cards.delete(id);
   topicIds.clear();
 }
 const source=practiceSource(s),records=new Map();
 const related=new Set(),attempts=new Map(),done=[],other=[],notes=[];
 for(const k of s.knowledge||[])if(cards.has(k.id)){
   for(const id of k.activityIds||[])related.add(id);
   for(const x of k.trialIdeas||[])if(x.activityId)related.add(x.activityId);
 }
 for(const x of s.activityExtractions||[])if(cards.has(x.knowledgeId))for(const id of x.activityIds)related.add(id);
 const linked=new Set(),associated=new Set();
 for(const session of s.sessions||[]){
   if(!inTime(session.endedAt))continue;
   const topic=topicIds.has(session.planSnapshot?.topicSnapshot?.topicId);
   for(const i of session.items){
     if(i.status!=='completed')continue;
     const id=recordedActivityId(i),name=i.activitySnapshot?.name||i.customName||activityById(id)?.name||'未命名动作';
     const origin=source(session,i),ref=origin?.knowledgeId;
     const row={sessionId:session.id,itemId:i.id,date:session.endedAt,name};
     if(ref&&cards.has(ref)||topic&&i.topicSlot){
        done.push(row);linked.add(session.id);associated.add('sessions/'+session.id+'/'+i.id);
        if(ref&&cards.has(ref)){
          attempts.set(ref,(attempts.get(ref)||0)+1);
          if(!records.has(ref))records.set(ref,{ideas:new Set(),actions:new Set()});
          if(origin.ideaId)records.get(ref).ideas.add(origin.ideaId);
          if(id&&!i.followRecord)records.get(ref).actions.add(id);
        }
     }else if(keyword&&(related.has(id)||match(topicTerm(name),keyword)))other.push(row);
   }
 }
 for(const f of s.sourceFeedback||[])if(cards.has(f.knowledgeId)&&inTime(f.date+'T00:00:00'))notes.push({id:f.id,date:f.date,sourceId:f.knowledgeId});
 const selected=(s.knowledge||[]).filter(k=>cards.has(k.id)&&(query.only||keyword||period.start===0||inTime(k.createdAt)||attempts.has(k.id)||notes.some(f=>f.sourceId===k.id)));
 const episodes=(s.experiences||[]).filter(e=>{
   if(!savedPeriod&&point(e.end+'T23:59:59')<period.start||point(e.start+'T00:00:00')>(savedPeriod?+now:period.end-1))return false;
   return e.refs.some(ref=>{
     const [kind,id]=ref.split('/');
     return kind==='knowledge'&&cards.has(id)||associated.has(ref);
   })||!savedPeriod&&!query.only&&keyword&&match(topicTerm(e.title),keyword);
 });
 const label=savedPeriod?'收藏于 '+period.label+' · 实练查到今天':period.label;
 // A source can contribute more than one move. A single trial cannot clear
 // every other item from that source. Feedback on the entire card is kept
 // separate from movement-level evidence.
 const untried=query.untried??asksUntried(query.question||'');
 if(untried){
   const moves=/动作|待试|尝试|练习/.test(query.base+query.question);
   const remaining=[];
   for(const k of selected){
     const linked=attempts.has(k.id);
     if(linked&&!moves)continue;
     const evidence=records.get(k.id);
     const ids=new Set(k.status==='saved'&&!k.linkOnly?k.activityIds:[]);
     for(const extraction of s.activityExtractions||[])if(extraction.knowledgeId===k.id)for(const id of extraction.activityIds)ids.add(id);
     const targets=(k.trialIdeas||[]).filter(x=>x.activityId&&!['reference','muted'].includes(x.status));
     for(const x of targets)ids.add(x.activityId);
     const names=[],candidates=[...ids].map(activityById).filter(a=>a&&!a.archived);
     const matches=candidates.filter(a=>keyword&&[a.name,...(a.aliases||[])].some(n=>match(topicTerm(n),keyword)));
     for(const a of matches.length?matches:candidates){
       const id=a.id;
       // An existing intention has a narrower scope than an entire video.
       const intentions=targets.filter(x=>x.activityId===id);
       const used=intentions.length?intentions.every(x=>evidence?.ideas.has(x.id)):evidence?.actions.has(id);
       if(!used)names.push(a.name);
     }
     if(!linked||names.length)remaining.push({id:k.id,linked,...(moves&&names.length?{remaining:names}:{})});
   }
   const unanswered=new Set(remaining.filter(x=>!x.linked).map(x=>x.id));
   return {period:label,keyword,untried,topics:[],sources:remaining,sessions:0,done:[],other:[],
     notes:notes.filter(x=>unanswered.has(x.sourceId)).sort(reverse),
     episodes:episodes.filter(e=>e.refs.some(ref=>ref.startsWith('knowledge/')&&unanswered.has(ref.slice(10)))).map(x=>x.id)};
 }
 const ordered=selected.sort((a,b)=>(Number(!attempts.has(a.id))-Number(!attempts.has(b.id)))||point(b.createdAt)-point(a.createdAt));
 return {period:label,keyword,untried,topics:[...topicIds],sources:ordered.map(x=>({id:x.id,linked:attempts.has(x.id)})),
   sessions:linked.size,done:done.sort(reverse),other:other.sort(reverse),notes:notes.sort(reverse),episodes:episodes.map(x=>x.id)};
}
