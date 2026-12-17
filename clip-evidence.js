// Model input/output contracts for locally sampled frames. No video bytes or audio.
export function clipObservationMessages(prompt, input, photo=false) {
  const frames = input?.frames;
  if (!Array.isArray(frames) || frames.length < (photo?1:2) || frames.length > 5 || frames.some((frame,index) =>
    !Number.isInteger(frame?.atMs) || frame.atMs < 0 || frame.atMs > 20100 || index>0 && frame.atMs<=frames[index-1].atMs ||
    typeof frame.jpeg!=='string' || frame.jpeg.length>300000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(frame.jpeg)
  )) throw Error('视频取样图片无效。');
  return [{role:'system',content:prompt},{role:'user',content:frames.flatMap((frame,index)=>[
    {type:'text',text:`画面 ${index+1}，${(frame.atMs/1000).toFixed(2)} 秒`},
    {type:'image_url',image_url:{url:frame.jpeg}}
  ])}];
}

export function validateClipObservation(raw, frames) {
  if(raw?.status==='unclear')return {ok:true,status:'unclear',message:'画面不足以辨认动作。可以换一段主体清楚、包含完整动作的视频，或自己填写。'};
  if(raw?.status!=='ok'||!Array.isArray(raw.observations)||raw.observations.length>5)return {ok:false,errors:['需要逐张画面观察。']};
  const rows=[],seen=new Set();
  for(const row of raw.observations){
    const n=row?.frame,frame=frames[n-1];
    const text=typeof row?.text==='string'?row.text.trim().slice(0,400):'';
    if(!Number.isInteger(n)||!frame||seen.has(n)||!text||/诊断|治疗|治愈|矫正|保证|消除疼痛|医疗/.test(text))continue;
    seen.add(n);rows.push({kind:'keyframe_description',text,startMs:frame.atMs,endMs:frame.atMs,evidenceSource:'workflow_model'});
  }
  if(rows.length<2)return {ok:false,errors:['少于两张有效的画面观察。']};
  return {ok:true,status:'ok',rows:rows.sort((a,b)=>a.startMs-b.startMs)};
}
