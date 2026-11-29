import {equipmentLabels,places} from './catalog.js';
import {captureEvidence} from './knowledge.js';
import {SHARE_USES,primaryShareUse,isActionImage} from './knowledge-presentation.js';
import {sourceLabel} from './knowledge-notebook.js';
import {sourceExtractionState,sourceExtractionSnapshot} from './source-extractions.js';
import {TRAINING_GOALS,goalIds,suggestTrainingFeatures} from './training-features.js';
import {esc} from './ui.js';

const stamp=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
const timeRange=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?`${stamp(a)}–${stamp(b)}`:'';
const useFields={goals:[TRAINING_GOALS,'训练目标'],places:[places,'场地'],equipment:[{none:'无需器械',...equipmentLabels},'器械']};
export function sourceReviewGroups(state,capture){
  if(!capture||capture.ingestStatus==='queued')return [];
  const base={...capture,shareText:'',noteBody:'',manualSummary:'',transcript:null,videoEvidence:[],imageEvidence:[],liveVideoEvidence:[]};
  const groups=[];
  function collect(key,segment,title,evidence){
    const snapshot=sourceExtractionSnapshot(capture,segment);
    if(!snapshot||sourceExtractionState(state,capture,segment).complete||!evidence.length)return;
    groups.push({key,segment,title,snapshot,evidence});
  }
  for(const segment of capture.actionSegments||[]){
    const scoped={...base,videoEvidence:(segment.evidence||[]).map(e=>({kind:e.kind,text:e.quote,startMs:e.startMs,endMs:e.endMs,evidenceSource:e.evidenceSource}))};
    collect(`segment:${segment.id}`,segment,[timeRange(segment.startMs,segment.endMs),segment.name||'待核对片段'].filter(Boolean).join(' · '),captureEvidence(scoped));
  }
  for(const item of capture.videoEvidence||[]){
    if(item.kind!=='omni_audio_video_summary')continue;
    const segment={...item,omni:true,description:item.text};
    collect(`omni:${item.id}`,segment,timeRange(item.startMs,item.endMs)||'待核对片段',captureEvidence({...base,videoEvidence:[item]}));
  }
  const images=capture.imageEvidence||[],live=(capture.liveVideoEvidence||[]).filter(x=>x.status==='analyzed');
  const indices=new Set([...images.filter(isActionImage),...live].map(x=>x.imageIndex));
  for(const index of indices){
    const image=images.find(x=>x.imageIndex===index),item=live.find(x=>x.imageIndex===index);
    const segment={kind:'image_post',imageIndex:index,id:`image:${index}`,thumbnail:image?.thumbnail||item?.coverThumbnail||null,description:[image?.observation||image?.text,item?.text].filter(Boolean).join('\n')};
    collect(`image:${index}`,segment,`第 ${index+1} 张${item?' · 动态片段':''}`,captureEvidence({...base,imageEvidence:image?[image]:[],liveVideoEvidence:item?[item]:[]}));
  }
  return groups;
}
export function batchPickerHTML(captureId,groups){
  return `<form id="share-batch-picker" data-capture="${esc(captureId)}">
  <label class="checkbox-line"><input type="checkbox" data-batch-all checked> 全选待核对（${groups.length}）</label>
  <div class="batch-picker-list">${groups.map(group=>`<label class="checkbox-line"><input type="checkbox" name="source" value="${esc(group.key)}" checked>${esc(group.title)}</label>`).join('')}</div>
  <button type="submit" class="primary full">提取勾选的动作</button></form>`;
}
export function batchActivityInput(input,groups){
  const evidence=groups.flatMap((group,index)=>group.evidence.slice(0,6).map(piece=>({...piece,id:`batch:${index}:${piece.id}`})));
  const sourceGroups=groups.map((g,index)=>({title:g.title,evidenceIds:evidence.filter(p=>p.id.startsWith(`batch:${index}:`)).map(p=>p.id)}));
  return {...input,evidence,sourceGroups};
}
const basisHTML=row=>row?.evidenceQuote?`<span class="small muted">${esc(row.evidenceKind==='asr_transcript'?'口播转写':sourceLabel(row))}${row.startMs!=null?` · ${timeRange(row.startMs,row.endMs)}`:''}</span><blockquote>${esc(row.evidenceQuote)}</blockquote>`:row?.source==='video_metadata'?'<p class="small muted">来源视频的时长信息</p>':'';
export function metadataDuration(capture){
  const ms=capture?.resolvedSource?.durationMs;
  return Number.isFinite(ms)&&ms>=1000?{value:Math.round(ms/1000),source:'video_metadata'}:null;
}
export function featureFieldsHTML(features={},prefix='',onlyGoals=false){
  const rows=Object.entries(useFields).filter(([key])=>!onlyGoals||key==='goals').map(([key,[vocab,label]])=>{
    const chosen=features[key]||[],summary=chosen.length?chosen.map(r=>vocab[r.value]).filter(Boolean).join('、'):'待补充';
    return `<details class="share-feature-field"><summary>${label}<span>${esc(summary)}</span></summary><div class="equipment-checks">${Object.entries(vocab).map(([v,n])=>`<label class="check-pill"><input type="checkbox" name="${prefix+key}" value="${v}" ${chosen.some(r=>r.value===v)?'checked':''}>${esc(n)}</label>`).join('')}</div>
    ${chosen.some(r=>r.evidenceQuote)?`<details class="share-basis"><summary>查看依据</summary>${chosen.filter(r=>r.evidenceQuote).map(r=>`<p class="small">${esc(vocab[r.value])}</p>${basisHTML(r)}`).join('')}</details>`:''}</details>`;
  }).join('');
  return rows+(onlyGoals?'':`<label>整套时长（秒，可选）<input type="number" min="1" max="86400" name="${prefix}duration" value="${esc(features.duration?.value??'')}"></label>${features.duration?`<details class="share-basis"><summary>时长依据</summary>${basisHTML(features.duration)||'<p class="small muted">手动填写</p>'}</details>`:''}`);
}
export function readFeatures(form,original={},prefix='',onlyGoals=false){
  const result={};
  for(const [key,[vocab]] of Object.entries(useFields)){
    if(onlyGoals&&key!=='goals')continue;
    const values=[...new Set(form.getAll(prefix+key))].filter(x=>Object.hasOwn(vocab,x));
    if(key==='equipment'&&values.includes('none')&&values.length>1)throw Error('「无需器械」和具体器械请选一种。');
    if(values.length)result[key]=values.map(value=>original[key]?.find(r=>r.value===value)||{value,source:'user'});
  }
  const seconds=String(form.get(prefix+'duration')||'').trim();
  if(!onlyGoals&&seconds){
    const value=Number(seconds);
    if(!Number.isInteger(value)||value<1||value>86400)throw Error('时长请填写 1～86400 秒的整数。');
    result.duration=original.duration?.value===value?original.duration:{value,source:'user'};
  }
  return result;
}
export function shareMetadataHTML(knowledge,capture,features,choice=primaryShareUse(knowledge,capture),compact=false){
  const values=Object.entries(useFields).flatMap(([key,[vocab]])=>(features[key]||[]).map(x=>vocab[x.value]).filter(Boolean));
  if(features.duration)values.push(`${features.duration.value} 秒`);
  const details=compact?`<details class="share-feature-panel"><summary>训练标签与条件 <small>${esc(values.join(' · ')||'待补充')}</small></summary>${featureFieldsHTML(features)}</details>`:featureFieldsHTML(features);
  return `<fieldset class="share-metadata"><legend>收藏分类与训练特征</legend>
    <label>主分类<select name="primaryShareUse">${Object.entries(SHARE_USES).map(([v,label])=>`<option value="${v}" ${choice===v?'selected':''}>${label}</option>`).join('')}</select></label>
    ${details}<label class="checkbox-line"><input type="checkbox" name="sharePlanning" ${knowledge.useInPlanning?'checked':''}>允许训练安排参考这条收藏</label>
  </fieldset>`;
}
export function initialShareFeatures(k,c,brief){
  if(k.trainingFeatures)return k.trainingFeatures;
  const fallback=suggestTrainingFeatures(captureEvidence(c));
  const features={...fallback,...brief?.trainingFeatures};
  const duration=metadataDuration(c);
  if(duration)features.duration=duration;
  return features;
}
export function shareFeatureDisplay(k){
  const features=k.trainingFeatures;
  if(!features)return '';
  return `<div class="share-feature-tags">${goalIds(features).map(id=>TRAINING_GOALS[id]).filter(Boolean).map(label=>`<span class="share-use-tag">${esc(label)}</span>`).join('')}</div>`;
}
