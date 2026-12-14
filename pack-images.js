import {activityMediaItems,attachActivityMedia} from './activity-media.js';
import {imageSignatureOK,MAX_CLOUD_IMAGES} from './cloud-media.js';
import {MAX_ACTIVITY_IMAGE_BYTES} from './image-compression.js';
import {publicActivities} from './catalog.js';

export function unpackImage(file){
  if(!file||typeof file.data!=='string'||file.data.length>4*Math.ceil(MAX_ACTIVITY_IMAGE_BYTES/3)||
    !/^[a-zA-Z0-9+/]+=*$/.test(file.data))throw Error('包内配图编码无效。');
  const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));
  if(bytes.length>MAX_ACTIVITY_IMAGE_BYTES||!imageSignatureOK(bytes,file.type))throw Error('包内配图格式或大小有误。');
  return new Blob([bytes],{type:file.type});
}

export function cleanPackImages(value,entries){
  if(!Array.isArray(value)||value.length>MAX_CLOUD_IMAGES)throw Error('资料包图片数量不正确。');
  const allowed=new Set(entries.map(r=>r.kind+':'+r.id));
  for(const r of entries)if(r.kind==='knowledge'&&r.id==='public-list')for(const id of r.activityIds)if(publicActivities.some(a=>a.id===id))allowed.add('public:'+id);
  return value.map(file=>{
    if(!allowed.has(file?.owner)||!['video_frame','image_post'].includes(file.kind)||file.owner.startsWith('template:'))throw Error('配图缺少对应条目。');
    unpackImage(file);
    return {owner:file.owner,type:file.type,kind:file.kind,data:file.data};
  });
}

export async function addPackImages(pack,state,read){
  const pending=new Map();
  function add(owner,rows){
    for(const row of rows||[])if(row.thumbnailId)pending.set(owner+'/'+row.thumbnailId,{owner,thumbnailId:row.thumbnailId,kind:row.kind||'image_post'});
  }
  for(const row of pack.entries){
    if(row.kind==='activity')add('activity:'+row.id,activityMediaItems(state,row.id,state.personalActivities.find(a=>a.id===row.id)));
    if(row.kind!=='knowledge')continue;
    if(row.id==='public-list')for(const id of row.activityIds)add('public:'+id,activityMediaItems(state,id));
    const source=state.captures.find(c=>c.knowledgeId===row.id);
    add('knowledge:'+row.id,source?.sourceMedia);
    add('knowledge:'+row.id,state.knowledge.find(k=>k.id===row.id)?.packImageIds?.map(thumbnailId=>({thumbnailId})));
  }
  const images=[];let missing=0,bytes=0;
  for(const {owner,thumbnailId,kind} of pending.values()){
    const blob=await read(thumbnailId);
    if(!blob){missing++;continue;}
    bytes+=blob.size;
    if(bytes>3750000||images.length>=MAX_CLOUD_IMAGES)throw Error('配图较多，请分包或取消包含配图。');
    const raw=new Uint8Array(await blob.arrayBuffer());
    let binary='';
    for(let i=0;i<raw.length;i+=8192)binary+=String.fromCharCode(...raw.subarray(i,i+8192));
    images.push({owner,kind,type:blob.type,data:btoa(binary)});
  }
  return {images,missing};
}

export async function attachPackImages(result,pack,{read,save}){
  const {state,mapped}=result;let count=0;
  for(const file of pack.images||[]){
    const activity=file.owner.startsWith('public:')&&mapped.has('knowledge:public-list')?file.owner.slice(7):mapped.get(file.owner);
    if(!activity)continue;
    const blob=unpackImage(file);
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));
    const id='pack-'+Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
    const existing=await read(id);
    if(existing){
      const old=new Uint8Array(await existing.arrayBuffer()),incoming=new Uint8Array(await blob.arrayBuffer());
      if(existing.type!==blob.type||old.length!==incoming.length||!old.every((b,n)=>b===incoming[n]))throw Error('配图与本机文件不一致，已取消导入。');
    }else await save(id,blob);
    if(file.owner.startsWith('knowledge:')){
      const k=state.knowledge.find(k=>k.id===activity);
      k.packImageIds=[...new Set([...(k.packImageIds||[]),id])];
    }else attachActivityMedia(state,activity,{kind:file.kind,thumbnailId:id,lowTrust:true,caption:'来自资料包'});
    count++;
  }
  return count;
}
