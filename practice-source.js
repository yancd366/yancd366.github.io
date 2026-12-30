// Read from the current partition. A topic may contain several sources for one
// movement. A matching name, an unrelated slot, or ambiguous options never suffice.
import {recordedActivityId} from './training-identity.js';

export function practiceSource(s){
 const index=new Map(),cards=new Map((s.knowledge||[]).map(k=>[k.id,k]));
 for(const t of s.specialties||[]){
   const choices=new Map(),counts=new Map();
   for(const link of t.sources||[])for(const p of link.picks||[]){
     if(p.kind!=='activity'||!p.activityId||!p.id)continue;
     const {knowledgeId,addedAt}=link;
     counts.set(p.activityId,(counts.get(p.activityId)||0)+1);
     choices.set(p.id,choices.has(p.id)?null:{activityId:p.activityId,knowledgeId,addedAt});
   }
   if(choices.size)index.set(t.id,{choices,counts});
 }
 return (session,item)=>{
   if(item.status!=='completed')return null;
   if(item.trialRef?.knowledgeId)return item.trialRef;
   if(item.followRecord)return item.followRecord.knowledgeId?{knowledgeId:item.followRecord.knowledgeId}:null;
   if(!item.topicSlot)return null;
   const topic=index.get(session.planSnapshot?.topicSnapshot?.topicId);
   const match=topic?.choices.get(item.topicSlot);
   if(!match||match.activityId!==recordedActivityId(item)||topic.counts.get(match.activityId)!==1)return null;
   const card=cards.get(match.knowledgeId),at=Date.parse(session.endedAt);
   if(!card||!(Date.parse(match.addedAt)<=at))return null;
   const ideas=(card.trialIdeas||[]).filter(x=>x.activityId===match.activityId&&
     Date.parse(x.intendedAt||x.createdAt)<=at);
   return {knowledgeId:card.id,...(ideas.length===1?{ideaId:ideas[0].id}:{})};
 };
}
