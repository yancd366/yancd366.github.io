// Absolute times stay on the user's device. Only 5 relative frame times are sent.
import {uid} from './domain.js';
export const MAX_FOCUS_MS=3*60*60*1000;
export function focusTimes(durationMs,startMs,endMs){
  if(![durationMs,startMs,endMs].every(Number.isSafeInteger)||durationMs>MAX_FOCUS_MS||startMs<0||
    endMs>durationMs||endMs-startMs<400||endMs-startMs>20000)throw Error('请在视频内选择 0.4 到 20 秒的片段。');
  return [.025,.25,.5,.75,.975].map(x=>Math.round(startMs+(endMs-startMs)*x));
}
export function selectedFrames(frames,startMs){
  return frames.map(x=>({atMs:x.atMs-startMs,jpeg:x.jpeg}));
}
export function locateObservations(observations,startMs){
  return observations.map(x=>({...x,startMs:x.startMs+startMs,endMs:x.endMs+startMs}));
}
export function checkFocusSegments(c){
  const rows=c?.focusSegments;
  if(rows==null)return;
  if(!Array.isArray(rows)||rows.length>50)throw Error('选段数量无效。');
  const seen=new Set((c.actionSegments||[]).map(x=>x.id));
  for(const r of rows){
    const ok=r&&typeof r.id==='string'&&/^focus-[\w-]{1,90}$/.test(r.id)&&!seen.has(r.id)&&
      r.local===true&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=80&&Array.isArray(r.evidence)&&
      r.evidence.length>=2&&r.evidence.length<=5&&r.evidence.every((x,i)=>x?.kind==='keyframe_description'&&
        x.evidenceSource==='workflow_model'&&typeof x.quote==='string'&&x.quote.trim()&&x.quote.length<=400&&
        Number.isInteger(x.startMs)&&x.endMs===x.startMs&&x.startMs>=r.startMs&&x.startMs<r.endMs&&
        (!i||x.startMs>r.evidence[i-1].startMs));
    if(!ok)throw Error('选段时间或依据无效。');
    focusTimes(r.durationMs,r.startMs,r.endMs);seen.add(r.id);
  }
}
export function addFocusSegment(s,captureId,window,name,rows,now=new Date()){
  const c=s.captures.find(x=>x.id===captureId);
  if(!c||!s.knowledge.some(x=>x.id===c.knowledgeId&&(!x.url||x.url===c.rawUrl))||c.ingestStatus==='queued'||!c.rawUrl)throw Error('原资料已变化或仍在处理，请重新打开。');
  const {durationMs,startMs,endMs}=window;
  const entry={id:'focus-'+uid(),durationMs,startMs,endMs,local:true,name:String(name||'').trim(),
    evidence:rows.map(x=>({kind:x.kind,quote:x.text,startMs:x.startMs,endMs:x.endMs,evidenceSource:x.evidenceSource})),
    uncertainty:'仅核对了选中的画面，未读取音轨和其他时段。'};
  entry.description=entry.evidence.map(x=>x.quote).join(' ').slice(0,500);
  const list=c.focusSegments||[];
  if(list.some(x=>x.startMs===startMs&&x.endMs===endMs))throw Error('这个时间段已经保存。');
  checkFocusSegments({...c,focusSegments:[...list,entry]});
  c.focusSegments=[...list,entry];c.updatedAt=now.toISOString();
  return entry;
}
export function removeFocusSegment(s,captureId,id,now=new Date()){
  const c=s.captures.find(x=>x.id===captureId);
  if(!c?.focusSegments?.some(x=>x.id===id))throw Error('该选段已经移除。');
  if(s.activityExtractions?.some(x=>x.captureId===captureId&&JSON.parse(x.sourceSnapshot)?.id===id))throw Error('该段已有动作引用，保留原依据。');
  c.focusSegments=c.focusSegments.filter(x=>x.id!==id);c.updatedAt=now.toISOString();
}
