import {collectionIndex,searchCollection,lookupIntent} from './collection-search.js';
import {localRecall} from './history-query.js';
import {crossIntent} from './cross-recall.js';
import {combinedDraft} from './combined-intake.js';
import {assistantVideoRequest} from './video-options.js';
import {followAlongRecommendations} from './follow-along.js';
import {planForAssistantFollowup} from './assistant-plan.js';
import {newAssistantThread,assistantText,buildAssistantInput,validateAssistantTurn} from './assistant-core.js';
import {buildTeachingSelection,validateTeachingSelection,teachingIntake,assistantOnlinePermission,validateResearchIntake,assistantProvidedLink} from './assistant-research.js';
import {buildActivityIntakeInput,validateActivityIntake} from './personal-activities.js';
import {decorateActionResult,sceneDraftFromTask,actionMaterial} from './assistant-tasks.js';
import {activityById} from './catalog.js';
export function createAssistantController({scope,store,getState,ask,knowledge,search,readSource,trainingPlan,videoDefaults=()=>({}),canAsk=()=>true,onUpdate=()=>{},check=()=>true}){
 let thread=null,busy=false,progress='',error='',generation=0,stopped=false,saves=Promise.resolve(),abort=null;
 const valid=()=>!stopped&&check();
 const paint=()=>{if(valid())onUpdate({thread,busy,progress,error});};
 async function persist(){const operation=saves.catch(()=>{}).then(async()=>{if(!valid())throw Error('账号已切换。');const copy=structuredClone(thread),saved=await store.save(scope,copy);if(!valid())throw Error('账号已切换。');if(thread.id===copy.id)thread.revision=saved.revision;});saves=operation;return operation;}
 const live=ticket=>ticket===generation&&valid();
 async function searchFor(query,ticket){if(!search)throw Error('联网查找暂未接入。');progress='正在查找教学来源…';paint();const r=await search(query);if(!live(ticket))return null;return r.status==='empty'?{text:r.reason,query,intent:'research_action'}:{text:'找到以下教学线索。请选择最像的版本或来源，读取正文后再核对做法。',query,intent:'research_action',searchPoints:r.points.slice(0,3)};}
 async function work(task){if(busy||!thread||!valid())return;const ticket=++generation;busy=true;error='';abort=new AbortController();paint();try{const result=await task(ticket,abort.signal);if(!live(ticket)||!result)return;thread.messages.push({id:crypto.randomUUID(),role:'assistant',...result});thread.updatedAt=new Date().toISOString();await persist();}catch(e){if(live(ticket)){error=e.message||'这次未完成，来源仍保留。';}}finally{if(live(ticket)){busy=false;progress='';abort=null;paint();}}}
 async function makeTrainingPreview(text, prior, ticket){
  if(!trainingPlan)return null;
  progress='正在准备训练方案…';paint();
  const priorMessage=prior?.planPreview?prior:thread.messages.find(m=>m.id===prior?.planPreviousId&&!m.planReplacedBy&&!m.planUsed);
  const previous=priorMessage?.planPreview,previousId=priorMessage?.id||null;
  const result=await trainingPlan(text,previous,prior?.planPendingText,()=>live(ticket));
  if(!live(ticket))return null;
  if(result.status==='ok'&&result.plan)return {intent:'training_preview',text:result.warnings?.[0]||'',planPreview:result.plan,planPreviousId:previousId};
  return {intent:'clarify',text:result.reason||result.question||'请补充这次的训练要求。',...(result.status==='clarify'?{planPendingText:[prior?.planPendingText,text].filter(Boolean).join('\n').slice(0,8000),planPreviousId:previousId}:{})};
 }
 const api={
  snapshot:()=>({thread,busy,progress,error}),
  async load(context={}){const loaded=await store.load(scope);if(loaded&&(!Array.isArray(loaded.messages)||typeof loaded.id!=='string'||typeof loaded.draftText!=='string'))throw Error('本机对话格式异常，请保留当前数据后再试。');thread=loaded||newAssistantThread(context);if(!valid())return;if(context.label&&!thread.messages.length)thread.context=context;paint();},
  async draft(text,allowWeb){if(!thread||busy||!valid())return;thread.draftText=String(text||'').slice(0,8000);thread.allowWeb=Boolean(allowWeb);try{await persist();}catch(e){error=e.message;}},
  async start(context={}){if(busy)return;await saves.catch(()=>{});thread=newAssistantThread(context);error='';await persist();paint();},
  async openContext(context={}){
   if(!valid()||!thread)throw Error('暂时无法打开对话，请刷新后重试。');
   const current=thread.context,card=context.kind==='knowledge_card',currentCard=current?.kind==='knowledge_card';
   if(card&&currentCard&&current.knowledgeId===context.knowledgeId)return;
   if(!card&&!currentCard&&!context.label)return;
   if(busy)throw Error('请等待当前对话结束，或先停止生成。');
   if(!card&&!currentCard){
    if(context.label&&(thread.messages.length||current?.kind!==context.kind))await api.start(context);
    return;
   }
   await saves.catch(()=>{});
   const prior=(await api.history()).find(row=>card?row.context?.kind==='knowledge_card'&&row.context.knowledgeId===context.knowledgeId:!context.label&&row.context?.kind!=='knowledge_card');
   if(!valid()||busy)return;
   if(prior){thread=structuredClone(prior);error='';await persist();paint();}
   else await api.start(context);
  },
  async clearContext(){if(!busy){thread.context={};await persist();paint();}},
  async history(){return store.history?store.history(scope):[thread];},
  async select(id){if(busy)return;await saves.catch(()=>{});const rows=await api.history(),selected=rows.find(x=>x.id===id);if(!selected)return;thread=structuredClone(selected);error='';await persist();paint();},
  async selectAction(messageId,id,checked){const m=thread?.messages.find(m=>m.id===messageId);if(!m?.actions?.some(a=>a.activityId===id)||m.supersededBy||busy)return;const ids=new Set(m.selectedActivityIds||[]);if(checked)ids.add(id);else ids.delete(id);m.selectedActivityIds=[...ids];thread.activeActionMessageId=m.id;await persist();},
  async focusActions(messageId){const m=thread?.messages.find(m=>m.id===messageId);if(!m?.actions?.length||m.supersededBy||busy)return;thread.activeActionMessageId=m.id;await persist();},
  async markPlanUsed(id){const m=thread?.messages.find(x=>x.id===id);if(!m?.planPreview)return;m.planUsed=true;await persist();paint();},
  async markSceneSaved(messageId,scene){const m=thread?.messages.find(m=>m.id===messageId);if(!m)return;m.savedScene=scene;const source=m.sceneDraft?.sourceMessageId&&thread.messages.find(x=>x.id===m.sceneDraft.sourceMessageId);if(source){source.savedScene=scene;source.sceneHandledBy=m.id;}await persist();paint();},
  async saveSceneReview(id,review){const m=thread?.messages.find(m=>m.id===id);if(!m||busy)return;m.sceneReview=review;await persist();},
  async saveReview(id,values){const m=thread?.messages.find(m=>m.id===id);if(!m||busy)return;m.reviewValues=values;await persist();},
  async markSaved(id,ids){const m=thread?.messages.find(m=>m.id===id);if(!m)return;m.savedActivityIds=ids;m.actions=ids.map(id=>{const a=activityById(id);return {activityId:id,name:a.name,why:a.description,evidenceQuote:actionMaterial(a).slice(0,240),needsGuidance:a.selectable===false}});m.selectedActivityIds=[...ids];thread.activeActionMessageId=m.id;await persist();paint();},
  async markNote(id,knowledgeId){const m=thread?.messages.find(m=>m.id===id);if(!m)return;m.savedNoteId=knowledgeId;await persist();paint();},
  async bindCapture(id,captureId){const m=thread?.messages.find(m=>m.id===id);if(!m)return;m.captureId=captureId;await persist();paint();},
  async offerDraft(intake,context={}){if(!thread||!valid())return;const message={id:crypto.randomUUID(),role:'assistant',intent:'draft',text:'动作草稿已准备好，请核对后保存。',intake,...context};thread.messages.push(message);await persist();paint();return message.id;},
  async note(text,context={}){if(!thread||!valid())return;thread.messages.push({id:crypto.randomUUID(),role:'assistant',intent:'clarify',text,...context});await persist();paint();},
  cancel(){generation++;abort?.abort();busy=false;progress='';error='已取消，原文和已有结果仍保留。';paint();},
  async research(query){if(!thread||busy||!valid())return;thread.allowWeb=true;await persist();return work(ticket=>searchFor(query,ticket));},
  async read(messageId,pointIndex,sourceIndex){return work(async(ticket,signal)=>{const m=thread.messages.find(m=>m.id===messageId),source=m?.searchPoints?.[pointIndex]?.sources?.[sourceIndex];if(!source||!readSource)throw Error('来源已失效，请重新查找。');progress='正在读取真实教学正文…';paint();const reading=await readSource(source.url,{signal});if(!live(ticket))return null;
   progress='正在选择相关的原文教学段落…';paint();const input=buildTeachingSelection(reading,m.query),selected=await ask('assistant-teaching',input,x=>validateTeachingSelection(x,input));if(!live(ticket))return null;if(selected.status==='empty')return {intent:'research_action',query:m.query,text:selected.reason,readSource:{url:reading.url,title:reading.title}};
   const prepared=teachingIntake(getState(),reading,selected,m.query);progress='正在对照动作库整理草稿…';paint();const intake=await ask('activity-intake',prepared.input,x=>validateResearchIntake(x,prepared.input));if(!live(ticket))return null;
   return intake.status==='ok'?{intent:'draft',query:m.query,text:'已读取教学并整理出：'+intake.candidates.map(c=>c.name).join('、')+'。请核对做法、类型和来源后再保存。',intake:{...intake,candidates:intake.candidates.map(c=>({...c,lowTrust:true}))},webSource:prepared.web}:{intent:'research_action',query:m.query,text:intake.reason||intake.question||'教学暂时无法整理为明确动作。',readSource:{url:reading.url,title:reading.title}};
  });},
  async send(value,{planMessageId=null}={}){if(busy||!valid()||!thread)return;const text=assistantText(value);
   const explicit=planMessageId&&thread.messages.find(m=>m.id===planMessageId&&m.planPreview&&!m.planReplacedBy&&!m.planUsed);
   if(planMessageId&&!explicit)throw Error('这套预览已变化，请从当前版本调整。');
   const cardMode=thread.context?.kind==='knowledge_card';
   const personal=!cardMode&&!explicit&&combinedDraft(getState(),text);
   const recall=personal?{intent:'combined',text:'这条分享里还有你自己的记录。可以分别核对，未勾选的内容不保存。'}:
     !cardMode&&!explicit&&(crossIntent(text,thread.messages,new Date(),getState().specialties)||localRecall(getState(),text));
   if(recall){
    // Keep these two turns on this device, including on a later follow-up.
    if(recall.practice)recall.practice={at:recall.practice.at};
    thread.messages.push({id:crypto.randomUUID(),role:'user',text,privateLookup:true},
      {id:crypto.randomUUID(),role:'assistant',...recall,privateLookup:true});
    thread.activeActionMessageId=null;thread.draftText='';thread.updatedAt=new Date().toISOString();
    error='';busy=true;paint();
    try{await persist();}catch(e){error=e.message;}finally{busy=false;paint();}
    return;
   }
   const followup=!cardMode&&trainingPlan&&(explicit||planForAssistantFollowup(thread,text));
   thread.allowWeb=!cardMode&&assistantOnlinePermission(text,thread.allowWeb);const defaults=videoDefaults();
   const input=buildAssistantInput(getState(),thread,text,defaults),ticket=++generation;thread.messages.push({id:crypto.randomUUID(),role:'user',text});thread.draftText='';thread.updatedAt=new Date().toISOString();busy=true;progress=cardMode?'正在阅读这张知识卡…':'正在理解需求并查找动作库…';error='';paint();
   try{
    await persist();
    if(!live(ticket))return;
    const videoRequest=cardMode?null:assistantVideoRequest(text,input.history.filter(m=>m.role==='user').map(m=>m.text).join('\n'),defaults);
    // Local matches are display-only. Store IDs, never forward an inbox entry to the chat model.
    const offline=!canAsk();
    const hits=cardMode||followup||input.actionTask?.editRequest||/https?:\/\//i.test(text)?[]:
      searchCollection(collectionIndex(getState()),text).slice(0,4);
    const local=hits.map(h=>({id:h.id,field:h.label,others:h.ids.filter(id=>id!==h.id)}));
    let result;
    if(!cardMode&&!followup&&!input.actionTask?.editRequest&&lookupIntent(text,thread.context,hits.length,offline)){
      result={intent:'local_collection',text:hits.length?'找到这些收藏，点标题可核对原文。':'没有找到匹配的收藏，可以试试作者、器械或部位。',local};
    }else if(!cardMode&&!canAsk()&&/跟练|视频推荐/.test(text)){
      const local=followAlongRecommendations(getState(),videoRequest);
      result={intent:'local_video',text:local.rows.length?'按本机收藏匹配，可选择一套跟练。':local.reason||'没有匹配的已确认跟练。可以到知识库核对原片与使用条件。'};
    }else if(followup)result=await makeTrainingPreview(text,followup,ticket);
    else if(input.actionTask?.savedScene&&input.actionTask.editRequest)result={intent:'clarify',text:'这组动作已保存到场景，请打开场景编辑页调整，确认后更新。',savedScene:input.actionTask.savedScene,query:input.taskQuery};
    else{
      const link=cardMode?null:assistantProvidedLink(text);
      result=link||await ask('assistant-turn',input,x=>validateAssistantTurn(x,input));
    }
    if(!result||!live(ticket))return;
    if(result.handoff==='plan'&&trainingPlan){result=await makeTrainingPreview(text,null,ticket);if(!result||!live(ticket))return;}
    if(result.handoff==='scene'){result={intent:'scene_review',text:'先核对要加入的动作与场景设置，确认后才保存。',query:result.query,sceneDraft:sceneDraftFromTask(thread,text,getState())};}
    if(result.intent==='knowledge'&&knowledge){
      progress='正在查阅已入库的知识…';paint();
      try{
        const answer=await knowledge(result.query);
        // Show direct links to cited cards even if the model shortened a conversational question.
        const cards=new Set(getState().knowledge.filter(k=>k.status==='saved'&&!k.linkOnly).map(k=>k.id));
        const cited=new Set((answer.knowledgeAnswer?.answer||[]).flatMap(row=>(row.sources||[]).map(s=>s.id)).filter(id=>cards.has(id)));
        const references=[...[...cited].map(id=>({id,field:'引用来源',others:[]})),...local.filter(r=>!cited.has(r.id))].slice(0,4);
        result={...result,...answer,local:references};
        if(local.length&&answer.knowledgeAnswer?.status==='empty')result.text='已入库的知识不足以回答。以下收藏可供回看。';
      }catch(err){
        if(!local.length)throw err;
        result={intent:'local_collection',local,text:'AI 回答未完成。可以先查看本机找到的收藏。'};
      }
      if(!live(ticket))return;
    }
    if(result.intent==='find_actions'&&result.actions?.length)result={...decorateActionResult(thread,result,input.sceneHint),purposeText:[input.taskQuery,input.question].filter(Boolean).join('\n')};
    if(['find_actions','research_action'].includes(result.intent)&&!result.providedLink&&thread.allowWeb&&search){const found=await searchFor(result.query,ticket);if(!live(ticket))return;result={...result,...found,actions:result.actions};}
    if(result.intent==='describe_action'){progress='正在整理你提供的动作描述…';paint();const description=thread.messages.filter(m=>m.role==='user'&&!m.privateLookup).slice(-4).map(m=>m.text).join('\n').slice(-4000),built=buildActivityIntakeInput(getState(),{text:description}),intake=await ask('activity-intake',built,x=>validateActivityIntake(x,built));if(!live(ticket))return;result=intake.status==='ok'?{intent:'draft',text:'已根据你提供的描述整理草稿，请核对。',query:result.query,intake}:{intent:'clarify',text:intake.question||intake.reason||'请补充能确认的具体做法。',query:result.query};}
    const matchedRequest=result.planPreview?.request||videoRequest;
    if(!cardMode&&!input.painMentioned&&!result.providedLink&&!result.sceneDraft&&
      (['local_video','find_actions','training_preview','knowledge'].includes(result.intent)||result.videoPicks?.length)){
      const rows=followAlongRecommendations(getState(),matchedRequest).rows;
      if(rows.length)result={...result,videoRequest:matchedRequest,videoIds:rows.map(r=>r.id)};
    }
    const message={id:crypto.randomUUID(),role:'assistant',...result};
    if(message.planPreview&&message.planPreviousId){
      const old=thread.messages.find(m=>m.id===message.planPreviousId);
      if(old)old.planReplacedBy=message.id;
    }
    if(message.planPreview)thread.activeActionMessageId=null;
    if(message.actions?.length){thread.activeActionMessageId=message.id;if(message.previousActionMessageId){const old=thread.messages.find(m=>m.id===message.previousActionMessageId);if(old)old.supersededBy=message.id;}}else if(['knowledge','local_collection','research_action','draft','handoff','find_actions'].includes(message.intent))thread.activeActionMessageId=null;thread.messages.push(message);thread.updatedAt=new Date().toISOString();await persist();
   }catch(e){if(ticket===generation&&valid()){error=e.message||'这次未完成，可继续描述或重试。';thread.draftText=text;await persist().catch(()=>{});}}
   finally{if(ticket===generation&&valid()){busy=false;progress='';paint();}}
  },
  stop(){stopped=true;generation++;abort?.abort();busy=false;}
 };return api;
}
