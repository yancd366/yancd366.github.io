import {captureEvidence} from './knowledge.js';
import {evidenceSignature,buildSourceBriefInput} from './source-brief.js';
import {sourceLabel} from './knowledge-notebook.js';
import {esc} from './ui.js';

export const SOURCE_FORMS={lesson:'分章教学',collection:'动作合集',sequence:'顺序组合',comparison:'对照与进退阶',opinion:'观点讲解',plan:'训练方案',guided:'同步带练',unknown:'待辨认'};
const stamp=n=>Math.floor(n/60000)+':'+String(Math.floor(n/1000)%60).padStart(2,'0');
const multi=/^\s*(?:[一二三四五六七八九十\d]+[.、]|第[一二三四五六七八九十\d]+[个项种])/;
function headline(text){
 const plain=String(text||'').replace(/\s+/g,' ').trim();
 // These are literal excerpts, not invented chapter headings.
 const part=plain.split(/音频摘要（非逐字稿）[：:]/).at(-1).replace(/^画面观察[：:]/,'').trim();
 return [...part].slice(0,40).join('')+(part.length>40?'…':'');
}
function inferForm(c,k,rows,brief,gallery,long){
 if(k?.followAlong&&(!k.followAlong.pace||k.followAlong.pace==='continuous'))return 'guided';
 const type=brief?.primaryType||k?.contentType;
 const describe=[c.shareText,brief?.title,brief?.summary].join(' ');
 if(type==='training_idea')return 'opinion';
 if(type==='training_plan'&&k?.planPoints?.length)return 'plan';
 if(/对比|对照|进退阶|进阶与退阶|不同版本/.test(describe))return 'comparison';
 if(long)return 'lesson';
 if(/串联|组合动作|接下一个|依次衔接|循环组合/.test(describe))return 'sequence';
 if(gallery||type==='movement_demo'&&rows.length>1)return 'collection';
 return 'unknown';
}
export function sourceOutline(c,k={}){
 if(!c||c.ingestStatus==='queued'||k.url&&c.rawUrl&&k.url!==c.rawUrl)return null;
 const source=captureEvidence(c);
 const byTime=source.filter(p=>Number.isFinite(p.startMs));
 const omni=byTime.filter(p=>p.kind==='omni_audio_video_summary').sort((a,b)=>a.startMs-b.startMs);
 const pictures=source.filter(p=>Number.isInteger(p.imageIndex));
 const gallery=pictures.length>0;
 const parts=c.actionSegments||[];
 const rows=[];
 function include(key,label,title,items){
  if(items.length)rows.push({key,label,title:headline(title||items[0].text),items});
 }
 if(gallery){
  const numbers=[...new Set(pictures.map(p=>p.imageIndex))].sort((a,b)=>a-b);
  for(const n of numbers){
   const items=pictures.filter(p=>p.imageIndex===n);
   const live=items.some(p=>p.kind==='live_video_description');
   const preferred=items.find(p=>p.kind==='frame_ocr')||items.find(p=>p.kind==='live_video_description');
   include('image:'+n,'图 '+(n+1)+(live?' · 动图':''),preferred?.text,items);
  }
 }else if(omni.length){
  for(const p of omni)include('omni:'+p.id,stamp(p.startMs),p.text,[p]);
 }else if(parts.length){
  for(const p of [...parts].sort((a,b)=>a.startMs-b.startMs)){
   if(!Number.isFinite(p.startMs)||!Number.isFinite(p.endMs))continue;
   const items=byTime.filter(e=>e.startMs<p.endMs&&e.endMs>p.startMs);
   const refs=captureEvidence({videoEvidence:(p.evidence||[]).filter(e=>e.startMs<p.endMs&&e.endMs>p.startMs).map(e=>({...e,text:e.quote}))});
   include('segment:'+p.id,stamp(p.startMs),p.name,refs.length?refs:items);
  }
 }else{
  for(const p of byTime.slice(0,60))include('time:'+p.id,stamp(p.startMs),p.text,[p]);
 }
 for(const p of c.focusSegments||[]){
   const samples=p.evidence.map((e,n)=>({id:p.id+'-'+n,kind:e.kind,text:e.quote,startMs:e.startMs,endMs:e.endMs,evidenceSource:e.evidenceSource}));
   include('focus:'+p.id,'本人选段 '+(p.startMs/1000)+'–'+(p.endMs/1000)+' 秒',p.name,samples);
 }
 if(!rows.length)return null;
 const brief=c.sourceBrief||c.cardDraft?.sourceBrief||k.sourceBrief;
 const label=gallery?'图文位置':omni.length?'音画章节':parts.length?'候选片段':'时间索引';
 const signature=evidenceSignature([{id:c.id,kind:c.platform,text:c.rawUrl},...source,...rows.map(r=>({id:r.key,kind:r.label,text:r.title+' '+evidenceSignature(r.items)}))]);
 const confirmed=c.structure?.signature===signature?c.structure.form:null;
 const form=confirmed||inferForm(c,k,rows,brief,gallery,omni.length>0);
 const declared=[c.shareText,c.resolvedSource?.title].join(' ').match(/(\d{1,2})\s*(?:个动作|个练习|个训练|种步法|步协调|个地面|个高阶|个身体|个专项|个网球)/);
 const numbers=rows.map(r=>r.title).filter(t=>multi.test(t));
 const warnings=[];
 if(declared&&Number(declared[1])!==rows.length)warnings.push(`文案提到 ${Number(declared[1])} 项，目录有 ${rows.length} 处。请核对过渡、封面、重复或漏项。`);
 if(new Set(rows.map(x=>x.label)).size<rows.length)warnings.push('有多个片段落在同一时间，可能是并排示范，请对照画面。');
 if(numbers.length&&numbers.length<rows.length)warnings.push('只有部分位置含明确编号，顺序以原作为准。');
 return {signature,rows,form,confirmed,label,warnings};
}
export function outlineSegmentInput(c,row){
 return buildSourceBriefInput({source:{platform:c.platform,segment:row.label},evidence:row.items});
}
export function saveStructure(state,id,signature,form){
 const c=state.captures.find(x=>x.id===id),k=state.knowledge.find(x=>x.id===c?.knowledgeId);
 const view=sourceOutline(c,k);
 if(!k||!view||view.signature!==signature||!Object.hasOwn(SOURCE_FORMS,form))throw Error('材料或形式已变化，请重新打开目录。');
 c.structure={form,signature};c.updatedAt=new Date().toISOString();
 // Classifying the format never confirms timing, recommendation or training access.
}
export function outlineHTML(c,k){
 const info=sourceOutline(c,k);
 if(!info)return '';
 const {label,rows,warnings,form,signature,confirmed}=info;
 const hint=confirmed?'已核对':'建议';
 return `<details open class="source-outline" data-outline="${esc(c.id)}" data-signature="${esc(signature)}">
   <summary>回看目录 · ${rows.length} 处 <span>${hint} · ${esc(SOURCE_FORMS[form])}</span></summary>
   <p class="small muted">${label}只用于定位，片段数不等于独立动作数。识别文字和画面概述需对照原作。</p>
   ${warnings.map(w=>`<p class="small notice">${esc(w)}</p>`).join('')}
   <form class="outline-form"><label>作品形式<select name="form">${Object.entries(SOURCE_FORMS).map(([key,v])=>`<option value="${key}" ${key===form?'selected':''}>${v}</option>`).join('')}</select></label><button class="secondary" type="submit">确认形式</button></form>
   <p class="small muted">确认形式不会开启跟练推荐。</p>
   ${rows.map((r,n)=>`<details class="outline-item"><summary><strong>${esc(r.label)}</strong><span>${esc(r.title)}</span></summary>
   ${r.items.map(p=>`<small>${esc(sourceLabel({...p,evidenceKind:p.kind}))}</small><blockquote>${esc(p.text)}</blockquote>`).join('')}
   <button type="button" class="secondary" data-outline-ask="${n}">只分析这段材料</button>
   <div role="status" class="outline-answer"></div></details>`).join('')}
 </details>`;
}
