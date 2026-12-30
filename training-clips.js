import {focusTimes,MAX_FOCUS_MS} from './clip-window.js';
// Clip bytes and unconfirmed suggestions live in this browser's account partition.
const MAX_CLIP_BYTES = 35 * 1024 * 1024;
let database;
function openDB() {
  if (!database) database = new Promise((resolve, reject) => {
    const r = indexedDB.open('xundong-training-clips', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('clips', {keyPath: ['scope', 'id']}).createIndex('scope', 'scope');
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => { database = null; reject(Error('无法打开本机视频存储。')); };
  });
  return database;
}

async function transaction(mode, operation) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('clips', mode);
    const request = operation(tx.objectStore('clips'));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = tx.onerror = () => reject(Error('本机视频读取或保存失败，请检查存储空间。'));
  });
}

export const listClips = scope => transaction('readonly', clips => clips.index('scope').getAll(scope));
export const readClip = (scope, id) => transaction('readonly', clips => clips.get([scope,id]));
export const writeClip = row => transaction('readwrite', clips => clips.put(row));
export const deleteClip = (scope,id) => transaction('readwrite', clips => clips.delete([scope,id]));

function waitForMedia(video, event, act) {
  return new Promise((resolve,reject) => {
    const stop = () => { clearTimeout(timeout);video.removeEventListener(event, ready);video.removeEventListener('error', failed); };
    const ready = () => { stop();resolve(); };
    const failed = () => { stop();reject(Error('浏览器没能读取这段视频。请换一个 MP4 或 MOV 短片。')); };
    const timeout = setTimeout(failed,10000);
    video.addEventListener(event, ready, {once:true});
    video.addEventListener('error', failed, {once:true});
    try{act();}catch{failed();}
  });
}

async function withVideo(blob, task, selected=false) {
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    await waitForMedia(video,'loadedmetadata',() => {video.src = url;});
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration < (selected?0.4:1) || duration > (selected?MAX_FOCUS_MS/1000:20.1) || !video.videoWidth || !video.videoHeight)
      throw Error(selected?'请使用能在本设备播放、时长 0.4 秒至 3 小时的视频。':'请选择 1～20 秒、包含完整动作的短片。');
    return await task(video, duration);
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function inspectClip(file) {
  if (!(file instanceof Blob) || !(file.type.startsWith('video/') || (!file.type && /\.(mov|mp4|webm|m4v)$/i.test(file.name||''))) || !file.size || file.size>MAX_CLIP_BYTES)
    throw Error('请选择 35 MB 以内的视频短片。');
  return withVideo(file, (_,duration) => Math.round(duration*1000));
}

export async function inspectSourceVideo(file){
  if(!(file instanceof Blob)||!file.size||!file.type.startsWith('video/')&&!/\.(mov|mp4|webm|m4v)$/i.test(file.name||''))throw Error('请选择本机视频。');
  return withVideo(file,(_,duration)=>Math.round(duration*1000),true);
}

export function clipFrames(blob,section=null) {
  return withVideo(blob, async (video,duration) => {
    const canvas = document.createElement('canvas'), scale = Math.min(1,448/Math.max(video.videoWidth,video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth*scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight*scale));
    const ctx = canvas.getContext('2d');
    const frames = [];
    const times=section?focusTimes(Math.round(duration*1000),section.startMs,section.endMs):
      Array.from({length:5},(_,n)=>Math.round(duration*(n+1)*1000/6));
    for (const atMs of times){
      await waitForMedia(video,'seeked',() => {video.currentTime=atMs/1000;});
      const actual=Math.round(video.currentTime*1000);
      if(section&&(actual<section.startMs||actual>=section.endMs||frames.at(-1)?.atMs>=actual))
        throw Error('无法准确定位，请换一段视频或缩短选段。');
      ctx.drawImage(video,0,0,canvas.width,canvas.height);
      frames.push({atMs:actual,jpeg:canvas.toDataURL('image/jpeg',0.68)});
    }
    return frames;
  },Boolean(section));
}
