import {activityById} from './catalog.js';
import {entryKind,SOURCE_KINDS,normalizeTopics} from './corpus.js';
import {captureEvidence,CONTENT_TYPES} from './knowledge.js';
import {cleanKnowledgeTitle,isActionImage,knowledgePresentation,shareUses,SHARE_USES} from './knowledge-presentation.js';
import {sourceLabel} from './knowledge-notebook.js';

const clip=(value,max)=>String(value??'').trim().slice(0,max);

export function assistantCardInput(state,id){
  const card=state.knowledge.find(k=>k.id===id);
  if(!card)throw Error('这张知识卡已移除。可以返回知识库或开始新对话。');
  const capture=(state.captures||[]).find(c=>c.knowledgeId===id);
  const draft=card.status!=='saved'?capture?.cardDraft:null,shown=draft||card;
  const brief=shown.sourceBrief||(card.status!=='saved'?capture?.sourceBrief:null);
  const claims=(shown.claims||[]).slice(0,10);
  const linked=[...new Set([...(card.activityIds||[]),...(state.activityExtractions||[]).filter(x=>x.knowledgeId===id).flatMap(x=>x.activityIds)])];
  const sourceKind=entryKind(card,capture),seen=new Set();
  const pieces=claims.flatMap((p,n)=>p.evidenceQuote?[{
    id:`claim:${n}`,kind:p.evidenceKind,evidenceSource:p.evidenceSource,imageIndex:p.imageIndex,text:p.evidenceQuote
  }]:[]);
  if(!capture?.cardDraft||card.status!=='saved')pieces.push(...captureEvidence(capture));
  if((!capture||capture.book)&&!pieces.length&&card.text)pieces.push({id:'card-text',kind:'card_text',text:card.text});
  const evidence=[];
  for(const piece of pieces){
    const text=clip(piece.text,600);if(!text||seen.has(text))continue;
    seen.add(text);
    const label=piece.id==='user-text'&&!capture?.book?'原分享文案':piece.kind==='card_text'?'卡片中的文字':sourceLabel({...piece,evidenceKind:piece.kind});
    evidence.push({id:piece.id,label,text});
    if(evidence.length===14)break;
  }
  return {
    title:clip(cleanKnowledgeTitle(draft?.title||card.title),120),
    status:knowledgePresentation(card,capture).label,
    sourceKind:SOURCE_KINDS[sourceKind]||'收藏',
    contentType:CONTENT_TYPES[shown.contentType||brief?.primaryType]||'待确认',
    uses:shareUses(card,capture).map(k=>SHARE_USES[k]),
    summary:clip(shown.summary||brief?.summary||((card.status==='saved'&&!card.linkOnly)?card.text:''),700),
    points:claims.map(p=>clip(p.text,280)).filter(Boolean),
    authorStatements:(shown.authorStatements||[]).slice(0,6).map(x=>clip(x.statement,220)).filter(Boolean),
    topics:normalizeTopics(shown.topics).slice(0,6),
    linkedActions:linked.slice(0,8).map(id=>activityById(id)?.name).filter(Boolean),
    useInPlanning:card.status==='saved'&&card.useInPlanning===true,
    visualExamples:Boolean(capture?.actionSegments?.length||capture?.imageEvidence?.some(isActionImage)||capture?.liveVideoEvidence?.some(x=>x.status==='analyzed')||capture?.videoEvidence?.some(x=>['keyframe_description','omni_audio_video_summary'].includes(x.kind))),
    hasLink:Boolean(capture?.rawUrl||card.url),
    followAlongConfirmed:Boolean(card.followAlong),
    userNote:clip(capture?.userNote||(card.linkOnly?card.text:''),400),
    evidence
  };
}

export function validateCardReferences(references,card){
  if(!Array.isArray(references)||references.length>4)return null;
  const used=new Set(),result=[];
  for(const row of references){
    const piece=card.evidence.find(p=>p.id===row?.evidenceId),quote=clip(row?.evidenceQuote,240);
    if(!piece||!quote||used.has(piece.id)||!piece.text.includes(quote))return null;
    used.add(piece.id);
    result.push({label:piece.label,quote});
  }
  return result;
}
