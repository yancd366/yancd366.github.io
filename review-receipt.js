import {RECEIPT_FORMAT,reviewDigest,reviewPeriod,reviewDefaults} from './review-request.js';

const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^[-_a-zA-Z0-9:.]{1,150}$/.test(x);
import {issues} from './review-metrics.js';
const kinds=['session','knowledge','activity','template','feedback','note','observation','assessment','specialty','experience','correction'];
export const receiptOwner=key=>reviewDigest(['xundong-review-owner',key]);
const keysAllowed=(x,allowed)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>allowed.includes(k));
export function validateReceipt(r){
  if(!keysAllowed(r,['format','id','createdAt','period','timeZone','scope','records','digest','owner'])||
    r.format!==RECEIPT_FORMAT||!id(r.id)||!hex(r.owner)||!hex(r.digest)||
    typeof r.createdAt!=='string'||!Number.isFinite(Date.parse(r.createdAt))||
    !keysAllowed(r.period,['start','end'])||typeof r.timeZone!=='string'||!r.timeZone||
    !keysAllowed(r.scope,Object.keys(reviewDefaults))||Object.values(r.scope).some(v=>typeof v!=='boolean')||
    !Array.isArray(r.records)||!r.records.length||r.records.length>10000)throw Error('复盘批次索引无效。');
  reviewPeriod({...r.period,timeZone:r.timeZone});
  const refs=new Set(),seen=new Set();
  for(const row of r.records){
    const key=row?.kind+':'+row?.id;
    if(!keysAllowed(row,['id','kind','ref','role','revision','work','sourceCheck'])||!id(row.id)||
      !kinds.includes(row.kind)||!/^r\d{1,5}$/.test(row.ref)||!hex(row.revision)||
      !['period','revision','undated','context'].includes(row.role)||seen.has(key)||refs.has(row.ref)||
      ((row.work!=null||row.sourceCheck!=null)&&(row.kind!=='knowledge'||!/^work-\d+$/.test(row.work)||!hex(row.sourceCheck))))
      throw Error('复盘资料索引无效或重复。');
    seen.add(key);refs.add(row.ref);
  }
  return r;
}
export function bindReceipt(receipt,owner){
  if(receipt.owner&&receipt.owner!==owner)throw Error('请切回导出时的资料分区。');
  return validateReceipt({...receipt,owner});
}
export function addReceipt(state,receipt,owner){
  validateReceipt(receipt);
  if(receipt.owner!==owner)throw Error('本机资料分区已变化。');
  if(state.reviewBatches.some(b=>b.id===receipt.id))throw Error('这个复盘批次已存在。');
  state.reviewBatches.push(structuredClone(receipt));
}
export function validateDecision(row){
  const saved=['applied','undone'].includes(row?.status);
  if(!keysAllowed(row,['id','owner','batchId','runId','proposalId','kind','title','status','at','signature',
      'targetId','addedId','beforeUpdatedAt','beforeEmpty','after','reason','editText','updatedAt','semantic','issue','renamed'])||
    !id(row.id)||!hex(row.owner)||!id(row.batchId)||!id(row.runId)||!id(row.proposalId)||
    !['knowledge','activity','template','trial','link'].includes(row.kind)||(!saved&&!['declined','deferred'].includes(row.status))||
    !hex(row.signature)||(row.semantic!=null&&!hex(row.semantic))||(saved&&(!hex(row.after)||!id(row.targetId)))||
    typeof row.title!=='string'||row.title.length>60||
    (row.issue!=null&&(typeof row.issue!=='string'||!Object.hasOwn(issues,row.issue)))||
    (row.renamed!=null&&typeof row.renamed!=='boolean')||
    (row.reason!=null&&(typeof row.reason!=='string'||row.reason.length>300))||
    (row.editText!=null&&(typeof row.editText!=='string'||row.editText.length>500))||
    (row.updatedAt!=null&&!Number.isFinite(Date.parse(row.updatedAt)))||
    !Number.isFinite(Date.parse(row.at))||(row.beforeUpdatedAt!=null&&!Number.isFinite(Date.parse(row.beforeUpdatedAt)))||
    (row.beforeEmpty!=null&&typeof row.beforeEmpty!=='boolean')||(saved&&['trial','link'].includes(row.kind)&&!id(row.addedId)))
      throw Error('复盘处理回执无效。');
}
function encoded(bytes){
  let data='';
  for(let n=0;n<bytes.length;n+=8192)data+=String.fromCharCode(...bytes.subarray(n,n+8192));
  return btoa(data);
}
export async function attachReviewMedia(bundle,files){
  if(!files.length)return bundle;
  const media=[],refs=new Set([...bundle.request.items,...bundle.request.context].map(x=>x.ref));
  let total=0;
  for(const {ref,blob} of files){
    if(!refs.has(ref))throw Error('附件来源未勾选，请选择对应条目。');
    if(!(blob instanceof Blob)||!blob.size||blob.size>3000000||(total+=blob.size)>3400000)throw Error('附件过大，请选用短片或分批处理。');
    const b=new Uint8Array(await blob.arrayBuffer()),tag=String.fromCharCode(...b.slice(4,8));
    const valid=blob.type==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255||
      blob.type==='image/png'&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71||
      blob.type==='image/webp'&&String.fromCharCode(...b.slice(8,12))==='WEBP'||
      ['video/quicktime','video/mp4'].includes(blob.type)&&tag==='ftyp';
    if(!valid)throw Error('附件格式无效，请换图片、MP4 或 MOV 短片。');
    media.push({ref,type:blob.type,bytes:blob.size,base64:encoded(b)});
  }
  const request={...bundle.request,media};
  if(new TextEncoder().encode(JSON.stringify(request)).length>5000000)throw Error('整包超过 5 MB，请减少附件或缩小范围。');
  return {request,receipt:{...bundle.receipt,digest:await reviewDigest(request)}};
}
