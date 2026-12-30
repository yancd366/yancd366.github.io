import {focusTimes,selectedFrames,locateObservations,addFocusSegment} from './clip-window.js';
import {clipFrames,inspectSourceVideo} from './training-clips.js';
import {validateClipObservation} from './clip-evidence.js';
import {showFormError} from './form-layout.js';
import {esc} from './ui.js';

const seconds=v=>String(Math.round(v)/1000);
const showTime=v=>(v/1000).toFixed(2)+' 秒';
export const rangeFields=(start,end)=>'<div class="frame-bounds">'+['start','end'].map((key,n)=>
  '<label>'+(n?'结束':'开始')+'（秒）<input type="number" name="'+key+'" step="0.001" min="0" inputmode="decimal" required value="'+seconds(n?end:start)+'">'+
  '<button type="button" class="secondary" data-bound="'+key+'">用当前画面</button></label>').join('')+'</div>';

export function rangeOf(root,durationMs){
  const value=k=>Math.round(root.querySelector('[name='+k+']').valueAsNumber*1000);
  const startMs=value('start'),endMs=value('end');
  focusTimes(durationMs,startMs,endMs);
  return {durationMs,startMs,endMs};
}

export function bindBounds(root,video){
  for(const b of root.querySelectorAll('[data-bound]'))b.onclick=()=>{
    video.pause();const input=root.querySelector('[name='+b.dataset.bound+']');
    input.value=seconds(video.currentTime*1000);input.dispatchEvent(new Event('input',{bubbles:true}));
  };
}

export function focusReview(captureId,{getState,showModal,commit,render,toast,previewURL,ensureAI,askAI,active}){
  const s=getState(),c=s.captures.find(x=>x.id===captureId);
  if(!c?.rawUrl||c.ingestStatus==='queued')return toast('请在原资料处理结束后选段。');
  showModal('核对视频选段','<form class="review-sheet" id="focus-review">'+
    '<p>选与这条收藏对应的本机视频，拖到动作发生的位置。文件和声音留在本机。</p>'+
    '<label>本机原片<input type="file" name="file" accept="video/*" required></label>'+
    '<div data-timing hidden><video controls playsinline muted preload="metadata"></video>'+
    rangeFields(0,1000)+'<p>选 0.4 到 20 秒。可以重复选段，分别记录不同动作。</p></div>'+
    '<div role="status" data-focus-info></div><div data-frame-preview></div><div data-observe></div>'+
    '<button type="submit" class="primary full" disabled>在本机预览 5 帧</button></form>');
  const form=document.querySelector('#focus-review'),sheet=form.closest('dialog'),file=form.elements.file;
  const video=form.querySelector('video'),button=form.querySelector('[type=submit]'),timing=form.querySelector('[data-timing]');
  const info=form.querySelector('[data-focus-info]'),strip=form.querySelector('[data-frame-preview]'),list=form.querySelector('[data-observe]');
  let ticket=0,duration=0,frames=null,rows=null,range=null;
  const live=n=>ticket===n&&form.isConnected&&sheet.open&&active();
  function clear(){
    ticket++;frames=rows=range=null;info.textContent='';strip.replaceChildren();list.replaceChildren();
    form.querySelector('[data-form-error]')?.remove();button.textContent='在本机预览 5 帧';button.disabled=!duration;
  }
  file.onchange=async()=>{
    duration=0;timing.hidden=true;clear();
    const blob=file.files[0],n=ticket;if(!blob)return;
    try{
      const length=await inspectSourceVideo(blob);
      if(!live(n))return;
      video.src=previewURL(blob);duration=length;
      form.elements.start.value='0';form.elements.end.value=seconds(Math.min(20000,length));
      button.disabled=false;timing.hidden=false;
    }catch(e){if(live(n))showFormError(form,e.message);}
  };
  timing.oninput=clear;bindBounds(timing,video);
  form.onsubmit=async e=>{
    e.preventDefault();e.stopPropagation();
    if(button.disabled)return;
    const n=++ticket;
    if(!live(n))return;
    button.disabled=true;
    try{
      if(getState()!==s)throw Error('资料已更新，请重新打开核对。');
      form.querySelector('[data-form-error]')?.remove();video.pause();
      if(!frames){
        range=rangeOf(timing,duration);
        const data=await clipFrames(file.files[0],range);
        if(!live(n))return;
        frames=data;
        strip.innerHTML=data.map(x=>'<button type="button" aria-pressed="false" aria-label="放大 '+showTime(x.atMs)+' 的画面"><img alt="取样画面" src="'+x.jpeg+'"><span>'+seconds(x.atMs)+'</span></button>').join('')+
          '<img alt="选中画面放大" data-frame-enlarged hidden>';
        for(const b of strip.querySelectorAll('button'))b.onclick=()=>{
          const open=b.getAttribute('aria-pressed')!=='true',img=strip.querySelector('[data-frame-enlarged]');
          for(const other of strip.querySelectorAll('button'))other.setAttribute('aria-pressed',String(open&&other===b));
          img.hidden=!open;
          if(open){img.src=b.querySelector('img').src;img.scrollIntoView({block:'nearest'});}
        };
        info.textContent='仅发送这 5 帧及相对时间给已配置的 AI。看不清请先调整起止点。';
        button.textContent='发送这 5 帧，观察动作';strip.scrollIntoView({block:'nearest'});return;
      }
      if(!rows){
        if(!ensureAI())return;
        const relative=selectedFrames(frames,range.startMs);
        info.textContent='正在核对选段…';
        const out=await askAI('clip-observe',{frames:relative},raw=>validateClipObservation(raw,relative),{repair:false});
        if(!live(n))return;
        if(out.status!=='ok')throw Error(out.message||'未看清动作，请缩小片段。');
        rows=locateObservations(out.rows,range.startMs);
        info.textContent='请对照画面，至少勾选两条准确观察。取样之间的过程未知。';
        list.innerHTML='<label>片段名称<input required maxlength="80" name="label" placeholder="按看到的动作命名"></label>'+
          rows.map((x,i)=>'<label class="review-check"><input type="checkbox" name="keep" value="'+i+'"><span><small>'+showTime(x.startMs)+' · AI 观察</small>'+esc(x.text)+'</span></label>').join('')+
          '<label class="review-check"><input type="checkbox" name="same" required>确认这段来自本条收藏对应的原片</label>';
        button.textContent='保存勾选的选段依据';list.scrollIntoView({block:'start'});return;
      }
      const f=new FormData(form),chosen=f.getAll('keep').map(i=>rows[Number(i)]);
      if(!f.has('same')||chosen.length<2)throw Error('请核对原片并至少勾选两条观察。');
      if(commit(x=>addFocusSegment(x,c.id,range,f.get('label'),chosen))){
        sheet.close();render();toast('已保存选段。可继续逐项核对并提取动作。');
      }
    }catch(error){
      if(live(n)){info.textContent='';showFormError(form,error.message);}
    }finally{if(live(n))button.disabled=false;}
  };
}
