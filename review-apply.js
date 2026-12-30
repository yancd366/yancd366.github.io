// A review result is untrusted input. Resolve every reference in this partition
// again before writing. Build a new state and let the application commit once.
import {uid} from './domain.js';
import {issues} from './review-metrics.js';
import {normalizeStore} from './storage.js';
import {stableJSON} from './sync-data.js';
import {applyPack,previewPack,exportPack,validatePack,PACK_FORMAT,rowKey,packAssert,packText} from './content-pack.js';
import {REQUEST_FORMAT,reviewDigest,verifyReviewSources} from './review-request.js';
import {checkReviewResult} from './review-contract.js';
import {validateReceipt,bindReceipt,addReceipt} from './review-receipt.js';

const fingerprint=x=>reviewDigest(stableJSON(x));
const bucket=kind=>kind==='template'?'savedPlans':kind==='activity'?'personalActivities':'knowledge';
const target=(s,kind,id)=>s[bucket(kind)].find(row=>row.id===id);

export async function registerLocalReceipt(state,receipt,owner){
  const r=bindReceipt(receipt,owner);
  const current=await verifyReviewSources(state,r);
  packAssert(current.length&&current.every(v=>v.status==='same'),'部分原始资料缺失或已变化，请回原分区重新导出。');
  addReceipt(state,r,owner);
}

function removeAddition(k,event){
  if(event.kind==='trial'){
    k.trialIdeas=k.trialIdeas.filter(x=>x.id!==event.addedId);
    if(event.beforeEmpty&&!k.trialIdeas.length)delete k.trialIdeas;
  }else k.activityIds=k.activityIds.filter(id=>id!==event.addedId);
  if(event.beforeUpdatedAt==null)delete k.updatedAt;
  else k.updatedAt=event.beforeUpdatedAt;
}

// Earlier selections from this batch can add a link or a pending idea to a
// source. Reconstruct its exported shape only on a copy, and only while the
// recorded post-image still matches exactly. Any other edits stay visible.
async function reviewSnapshot(state,receipt,events){
  const snapshot=structuredClone(state);
  const pending=events.filter(x=>x.status==='applied'&&['link','trial'].includes(x.kind));
  for(const id of new Set(pending.map(x=>x.targetId))){
    const k=target(snapshot,'knowledge',id);
    if(!k)continue;
    const chain=pending.filter(x=>x.targetId===id);
    while(chain.length){
      const current=await fingerprint(k);
      const n=chain.findIndex(x=>x.after===current);
      if(n<0)break;
      removeAddition(k,chain.splice(n,1)[0]);
    }
  }
  const values=await verifyReviewSources(snapshot,receipt);
  const records=receipt.records.map((r,i)=>({...r,data:values[i].data}));
  return {format:REQUEST_FORMAT,batchId:receipt.id,period:receipt.period,timeZone:receipt.timeZone,
    items:records.filter(x=>x.role!=='context'),context:records.filter(x=>x.role==='context')};
}

function asPack(s,p,byRef){
  const id='incoming-'+p.id.slice(0,100),ref=p.sources[0],entries=[];
  if(p.kind==='knowledge'){
    entries.push({kind:p.kind,id,title:p.title,text:p.text,sourceTitle:'复盘 · 本人核对',
      claims:p.sources.map(x=>({text:p.text,evidenceQuote:x.quote,evidenceKind:'review_excerpt',evidenceSource:'workflow_model'}))});
  }else if(p.kind==='activity'){
    entries.push({kind:p.kind,id,name:p.title,description:p.text,category:p.category,source:{quote:ref.quote}});
  }else{
    const items=p.items.map(x=>({activityId:byRef.get(x.ref).id,plannedMinutes:x.minutes}));
    const ids=new Set(items.map(x=>x.activityId));
    for(const key of ids){
      const a=target(s,'activity',key);
      packAssert(a?.status==='confirmed','引用动作已变化，请重新核对。');
      if(a.parentActivityId?.startsWith('my-'))ids.add(a.parentActivityId);
    }
    const deps=exportPack(s,{name:'仅匹配本地动作',activities:[...ids]});
    entries.push(...deps.entries,{kind:'template',id,name:p.title,items,
      request:{minutes:items.reduce((n,x)=>n+x.plannedMinutes,0),place:p.place,focus:'balanced',targetRegions:[]}});
  }
  return validatePack({format:PACK_FORMAT,name:'月度复盘',entries});
}

function inspect(s,p,byRef){
  if(!p.eligible)return {status:'blocked'};
  if(p.kind==='link'||p.kind==='trial'){
    const k=target(s,'knowledge',byRef.get(p.target).id);
    packAssert(k,'目标资料已移除。');
    const a=p.activityRef&&target(s,'activity',byRef.get(p.activityRef).id);
    if(p.kind==='link')packAssert(a?.status==='confirmed','动作已变化。');
    const same=a?k.activityIds.includes(a.id):k.trialIdeas?.some(i=>i.text===p.text);
    return {status:same?'same':'ready',targetId:k.id,activityId:a?.id,
      effect:(a?'关联「'+a.name+'」':'增加待学项')+'至「'+k.title+'」'};
  }
  const pack=asPack(s,p,byRef),rows=previewPack(s,pack),main=rows.at(-1);
  for(const dep of rows.slice(0,-1))packAssert(dep.status==='same'&&dep.existing===dep.row.id,'模板依赖未能唯一匹配原动作。');
  const effect=main.status==='conflict'?'同名内容有差异，可改名另存':p.kind==='activity'?'新增个人动作 · 仅手动使用':
    p.kind==='template'?'新增备选模板 · '+p.items.map(i=>byRef.get(i.ref).data.name+' '+i.minutes+' 分钟').join('、'):'新增知识 · 不自动用于安排';
  return {status:main.status==='new'?'ready':main.status,effect};
}

async function prepare(state,raw,owner){
  const receipt=state.reviewBatches?.find(x=>x.id===raw?.batchId);
  packAssert(receipt,'本机没有对应批次。请回原设备或核对电脑端的本机索引。');
  validateReceipt(receipt);
  packAssert(receipt.owner===owner,'批次属于另一资料分区，请切换账号后核对。');
  const events=(state.reviewDecisions||[]).filter(x=>x.batchId===receipt.id&&x.owner===owner);
  const snapshot=await reviewSnapshot(state,receipt,events);
  const byRef=new Map([...snapshot.items,...snapshot.context].map(x=>[x.ref,x]));
  const result=checkReviewResult(raw,snapshot);
  const proposals=[];
  for(const proposal of result.proposals){
    const {eligible,reason,...content}=proposal;
    const signature=await fingerprint(content);
    const semantic=await fingerprint({kind:proposal.kind,title:proposal.title,text:proposal.text,
      category:proposal.category,place:proposal.place,target:byRef.get(proposal.target)?.id,move:byRef.get(proposal.activityRef)?.id,
      items:proposal.items?.map(i=>[byRef.get(i.ref)?.id,i.minutes]),
      sources:proposal.sources.map(x=>[byRef.get(x.ref)?.id,x.quote])});
    const earlier=events.find(x=>x.proposalId===proposal.id);
    const prior=earlier||state.reviewDecisions.find(x=>x.owner===owner&&x.semantic===semantic&&x.status!=='deferred');
    let inspection;
    if(earlier&&earlier.signature!==signature)inspection={status:'blocked',reason:'该编号的建议已处理且内容发生变化，请换用新编号。'};
    else if(prior&&prior.status!=='deferred')inspection={status:prior.status,reason:prior.reason||''};
    else try{
      inspection=inspect(state,proposal,byRef);
      if(earlier&&inspection.status==='ready')inspection={...inspection,status:'deferred',previousReason:earlier.reason||'',previousIssue:earlier.issue||''};
    }catch(e){inspection={status:'blocked',reason:e.message};}
    proposals.push({...proposal,signature,semantic,...inspection});
  }
  return {preview:{...result,proposals,period:receipt.period},byRef};
}
export async function previewResult(state,raw,owner){
  return (await prepare(state,raw,owner)).preview;
}

export async function applyReview(state,raw,owner,selected,now=new Date()){
  packAssert(Array.isArray(selected)&&selected.length,'请勾选要采纳的建议。');
  const choices=selected.map(x=>typeof x==='string'?{id:x}:x);
  const ids=new Set(choices.map(x=>x.id));
  packAssert(ids.size===choices.length,'同一项不能重复选择。');
  const {preview,byRef}=await prepare(state,raw,owner);
  const work=preview.proposals.filter(p=>ids.has(p.id));
  packAssert(work.length===ids.size,'选中的建议不存在。');
  packAssert(new Set(work.map(p=>p.semantic)).size===work.length,'本次勾选包含相同的建议，请只保留一个。');
  // Normalize legacy optional fields before measuring post-images. The same
  // defaults are supplied by backup restore and sync on the next load.
  let next=normalizeStore(state);
  const at=now.toISOString(),events=[];
  for(const p of work){
    const choice=choices.find(x=>x.id===p.id);
    const decision=choice.decision||'apply';
    packAssert(['apply','declined','deferred'].includes(decision),'选择无效。');
    const rename=choice.name&&['knowledge','activity','template'].includes(p.kind)?packText(choice.name,40,true).trim():null;
    packAssert(['ready','deferred'].includes(p.status)||p.status==='conflict'&&(rename||decision!=='apply'),p.reason||'这条建议已处理或不能直接采纳。');
    const prior=next.reviewDecisions.find(x=>x.batchId===preview.batchId&&x.proposalId===p.id&&x.owner===owner);
    const event={id:prior?.id||uid(),owner,batchId:preview.batchId,runId:preview.runId,proposalId:p.id,signature:p.signature,
      semantic:p.semantic,kind:p.kind,title:rename||p.title,status:decision==='apply'?'applied':decision,at,
      reason:packText(choice.reason??prior?.reason,300).trim()};
    const issue=choice.issue??prior?.issue;
    if(issue){packAssert(typeof issue==='string'&&Object.hasOwn(issues,issue),'请选择有效的问题类型。');event.issue=issue;}
    if(decision!=='apply'){events.push(event);continue;}
    if(rename&&rename!==p.title)event.renamed=true;
    if(['link','trial'].includes(p.kind)){
      const k=target(next,'knowledge',p.targetId);
      event.targetId=k.id;event.beforeUpdatedAt=k.updatedAt??null;
      if(p.kind==='link'){
        packAssert(!k.activityIds.includes(p.activityId),'同一动作已经关联。');
        k.activityIds.push(p.activityId);event.addedId=p.activityId;
      }else{
        event.beforeEmpty=!k.trialIdeas;k.trialIdeas||=[];
        const text=choice.editText?packText(choice.editText,500,true).trim():p.text;
        if(text!==p.text)event.editText=text;
        packAssert(!k.trialIdeas.some(i=>i.text===text),'该待学项已存在。');
        event.addedId=uid();k.trialIdeas.push({id:event.addedId,text,createdAt:at});
      }
      k.updatedAt=at;
    }else{
      const pack=asPack(next,p,byRef),keys=pack.entries.map(rowKey),key=keys.at(-1);
      const result=applyPack(next,pack,rename?[...keys.slice(0,-1),{key,choice:'copy',name:rename}]:keys,now);
      packAssert(result.added===1,'建议重复或依赖已变化，请重新核对。');
      next=result.state;event.targetId=result.mapped.get(key);
      target(next,event.kind,event.targetId).createdByReview=event.id;
    }
    event.after=await fingerprint(target(next,p.kind,event.targetId));
    events.push(event);
  }
  next.reviewDecisions=next.reviewDecisions.filter(x=>!events.some(e=>e.id===x.id)).concat(events);
  return {state:normalizeStore(next),events};
}

function referenced(state,kind,id,ignore=target(state,kind,id)){
  // Include planned work, private notes, media and source links. Receipts are
  // audit records, not training dependencies. Never cascade deletions.
  function has(value){
    if(value===id)return true;
    return Boolean(value&&value!==ignore&&typeof value==='object'&&Object.values(value).some(has));
  }
  return Object.entries(state).some(([key,v])=>!['reviewDecisions','reviewBatches'].includes(key)&&has(v));
}
export async function undoReview(state,ids,owner,now=new Date()){
  packAssert(Array.isArray(ids)&&ids.length&&new Set(ids).size===ids.length,'请勾选要撤销的项目。');
  const next=structuredClone(state),todo=next.reviewDecisions.filter(x=>ids.includes(x.id)).reverse();
  packAssert(todo.length===ids.length&&todo.every(e=>e.owner===owner&&e.status==='applied'),'项目已变化或不属于当前分区。');
  const undone=[];
  // Resolve dependencies first, even if sync delivered records in another order.
  while(todo.length){
    const count=todo.length;
    for(const event of [...todo]){
      const row=target(next,event.kind,event.targetId);
      if(!row||await fingerprint(row)!==event.after)continue;
      if(['link','trial'].includes(event.kind)){
        if(event.kind==='trial'){
          const idea=row.trialIdeas?.find(x=>x.id===event.addedId);
          if(!idea||referenced(next,'knowledge',event.addedId,idea))continue;
        }
        if(event.kind==='link'&&!row.activityIds.includes(event.addedId))continue;
        removeAddition(row,event);
      }else{
        if(row.createdByReview!==event.id||referenced(next,event.kind,event.targetId))continue;
        next[bucket(event.kind)]=next[bucket(event.kind)].filter(x=>x!==row);
      }
      event.status='undone';event.updatedAt=now.toISOString();
      undone.push(event);todo.splice(todo.indexOf(event),1);
    }
    if(todo.length===count)break;
  }
  const kept=todo.map(e=>({id:e.id,title:e.title,reason:'已变化、被引用或无法核对，保留原状。'}));
  return {state:normalizeStore(next),undone,kept};
}
