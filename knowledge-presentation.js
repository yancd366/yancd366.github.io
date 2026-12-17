// Display-only state, derived from the existing records; never rewrites data.
import {needsVisualReview} from './source-quality.js';
export const KNOWLEDGE_STATES={
  pending:{label:'待整理',action:'开始整理'},
  processing:{label:'整理中',action:'查看进度'},
  review:{label:'待核对',action:'核对入库'},
  saved:{label:'已入库',action:'查看详情'},
  attention:{label:'需处理',action:'查看原因'}
};
export const SHARE_USES={follow:'跟练',actions:'提取动作',summary:'知识总结',bookmark:'只收藏'};
const visualAction=/\b(?:squat|lunge|push[- ]?up|plank)\b|(?:有人|人物|人正在|运动者|示范者|动作示意|动作分解)|屈(?:膝|髋)|伸(?:髋|膝)|抬(?:腿|臂|手|髋|脚)|俯(?:卧|身)|仰卧|支撑姿势|侧弓步|提踵|跨步|臀桥/iu;
const textLayout=/只有文字|纯文字|文字截图|无(?:动作|人物)|没有(?:人物|动作演示)|以文字为主|文字排版|文字为主/iu;
export function isActionImage(image){
  const observation=String(image.observation||(!image.visibleText?image.text:'')||'');
  if(textLayout.test(observation))return false;
  return visualAction.test(observation)||(!image.visibleText&&Boolean(observation.trim()));
}

export function shareUses(knowledge,capture){
  if(!capture?.rawUrl&&!knowledge.url)return [];
  if(knowledge.primaryShareUse==='bookmark')return ['bookmark'];
  if(!knowledge.primaryShareUse&&knowledge.linkOnly&&!capture?.cardDraft)return knowledge.followAlong?['follow']:['bookmark'];
  const draft=capture?.cardDraft,brief=knowledge.sourceBrief||draft?.sourceBrief||capture?.sourceBrief;
  const type=knowledge.contentType||draft?.contentType||brief?.primaryType;
  const types=[type,...(brief?.secondaryTypes||[])];
  const uses=[];
  if(knowledge.followAlong||types.includes('follow_along'))uses.push('follow');
  if(types.includes('movement_demo')||knowledge.activityIds?.length||capture?.actionSegments?.length||capture?.imageEvidence?.some(isActionImage)||capture?.liveVideoEvidence?.some(x=>x.status==='analyzed'))uses.push('actions');
  if(types.some(t=>['training_idea','training_plan','mixed'].includes(t))||(!['follow_along','movement_demo'].includes(type)&&(knowledge.claims?.length||draft?.claims?.length||capture?.noteBody||(!capture&&knowledge.status==='saved'&&knowledge.text))))uses.push('summary');
  return Object.hasOwn(SHARE_USES,knowledge.primaryShareUse)?[...new Set([knowledge.primaryShareUse,...uses])]:uses.length?uses:['bookmark'];
}
export function primaryShareUse(knowledge,capture){
  if(Object.hasOwn(SHARE_USES,knowledge.primaryShareUse))return knowledge.primaryShareUse;
  return shareUses(knowledge,capture)[0]||'bookmark';
}
const platforms=new Set(['douyin','xiaohongshu','bilibili']);
export function knowledgePresentation(knowledge,capture){
  const saved=knowledge.status==='saved',manual=capture?.ingestErrorCode==='too_long'||Boolean(capture?.manualSummary);
  const id=saved?'saved':capture?.ingestStatus==='queued'?'processing':capture?.cardDraft?'review':needsVisualReview(capture)||capture?.ingestStatus==='failed'&&!manual?'attention':'pending';
  const overview=!saved&&id==='pending'&&capture?.sourceBrief;
  const updated=saved?(capture?.ingestStatus==='queued'?'正在更新，原卡仍可查看':capture?.cardDraft?'有新草稿待核对':capture?.ingestStatus==='failed'&&!manual?'本次更新未完成，原卡已保留':''):'';
  const step=saved?3:id==='review'?2:1;
  return {id,...KNOWLEDGE_STATES[id],...(overview?{label:'已有简介'}:{}),action:overview?'看简介':manual&&!saved?'自己整理':KNOWLEDGE_STATES[id].action,notice:updated,
    flow:Boolean(capture&&platforms.has(capture.platform)&&capture.rawUrl&&!manual&&!knowledge.linkOnly&&knowledge.primaryShareUse!=='bookmark'),
    steps:['收藏','解析','核对','入库'].map((label,index)=>({label,state:saved?'done':index<step?'done':index===step?id==='attention'?'failed':'current':'next'}))};
}
export function cleanKnowledgeTitle(value){
  const original=String(value||'').trim();
  const plain=original.replace(/#[^\s#]+/gu,'').replace(/\s+/g,' ').trim()||original;
  if(!plain)return '未命名收藏';
  if(Array.from(plain).length<=30)return plain;
  // Derive a display title only. The full source text remains available in the record.
  const line=plain.split(/[。！？!；]|[⚡🧭📌🔥💪👉]/u).find(s=>s.trim().length>=5)?.trim()||plain;
  const head=line.split(/[：:]/u)[0].trim();
  if(head.length>=5&&head.length<=16&&head!==line){
    const quantity=line.slice(head.length).match(/^[:：]\s*(\d+\s*(?:个动作|组动作|式|分钟))/u);
    return quantity?head+' · '+quantity[1]:head;
  }
  const chars=Array.from(line);
  return chars.length>26?chars.slice(0,25).join('').replace(/[，、：\s]+$/u,'')+'…':line;
}
export function knowledgeExcerpt(knowledge,capture){
  const p=knowledgePresentation(knowledge,capture);
  const brief=knowledge.status==='saved'?knowledge.sourceBrief:capture?.sourceBrief||capture?.cardDraft?.sourceBrief;
  if(knowledge.linkOnly)return String(knowledge.followAlong?.description||knowledge.text||'原链接已保存').slice(0,130);
  if(brief?.summary)return brief.summary.slice(0,130);
  if(p.id!=='saved'&&needsVisualReview(capture))return '视觉解析未完成，目前只有疑似歌词文字。请重新读取画面。';
  if(p.id==='processing')return '正在读取来源内容，整理完成后可核对入库。';
  if(p.id==='review')return String(capture.cardDraft.summary||'草稿已准备好，核对观点与来源后即可入库。').replace(/\s+/g,' ').slice(0,130);
  if(p.id==='attention')return '整理暂未完成，原始链接已保留。打开详情查看处理方式。';
  if(capture?.ingestErrorCode==='too_long'&&p.id!=='saved')return '视频超过 30 分钟，可写下自己的总结并保留原链接。';
  return String(knowledge.text||'打开详情，继续整理你的收藏。').replace(/\s+/g,' ').slice(0,130);
}
export function knowledgeAddedDate(knowledge,capture){
  for(const value of [capture?.capturedAt,knowledge.createdAt]){
    if(typeof value!=='string'||!value.trim())continue;
    const date=new Date(value);if(!Number.isFinite(date.getTime()))continue;
    return {iso:date.toISOString(),text:date.toLocaleString('zh-CN',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})};
  }
  return {iso:null,text:'未记录'};
}
export function newestKnowledgeFirst(rows,captures=[]){
  const byKnowledge=new Map(captures.map(c=>[c.knowledgeId,c]));
  const added=k=>{
    for(const value of [byKnowledge.get(k.id)?.capturedAt,k.createdAt]){
      if(typeof value==='string'&&value.trim()&&Number.isFinite(Date.parse(value)))return Date.parse(value);
    }
    return -Infinity;
  };
  // A tie (or missing dates) uses reverse insertion order; never sort the store in place.
  return rows.map((row,index)=>({row,index,time:added(row)})).sort((a,b)=>a.time===b.time?b.index-a.index:b.time-a.time).map(x=>x.row);
}
