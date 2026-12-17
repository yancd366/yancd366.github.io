import {clipFrames} from './training-clips.js';
import {compressActivityImage} from './image-compression.js';
import {activityById} from './catalog.js';
import {canIdentify,validateIdentification,addIdentified,matchRecognition,similarActivities} from './training-identification.js';
import {esc} from './ui.js';

async function previewInput(file){
  if(file.type.startsWith('image/')||!file.type&&/\.(heif|heic|jpe?g|webp|png)$/i.test(file.name)){
    if(/svg/i.test(file.type))throw Error('请使用相机照片或截图。');
    const small=await compressActivityImage(file,{maxSide:960,maxBytes:210000,targetBytes:175000});
    if(small.type!=='image/jpeg')throw Error('当前设备无法转换为 JPEG，请改用截图。');
    const jpeg=await new Promise((resolve,reject)=>{
      const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('照片读取失败。'));r.readAsDataURL(small);
    });
    return {kind:'photo',frames:[{atMs:0,jpeg}]};
  }
  if(!file.size||file.size>35000000||!(file.type.startsWith('video/')||!file.type&&/\.(mov|mp4|m4v|webm)$/i.test(file.name)))throw Error('请选择照片或 35 MB 以内的短片。');
  return {kind:'video',frames:await clipFrames(file)};
}

function previews(input){
  return `<div class="identify-frames ${input.kind}">${input.frames.map((f,n)=>`<figure><img src="${f.jpeg}" alt="待发送画面 ${n+1}">${input.kind==='video'?`<figcaption>${(f.atMs/1000).toFixed(1)} 秒</figcaption>`:''}</figure>`).join('')}</div>`;
}
function compareRows(candidates,query){
  const rows=similarActivities(candidates,query);
  return rows.map(a=>`<label class="identify-choice"><input type="radio" name="pick" value="local:${esc(a.id)}"><span><strong>${esc(a.name)}</strong><small>库内说明 · ${esc(a.description||a.body?.join('、'))}</small></span></label>`).join('')||'<p class="small muted">没有找到相近名称，可以在下方自己填写。</p>';
}
function choiceHTML(result){
  const heading=result.equipment?`<p class="identify-device">可能的器械 · <strong>${esc(result.equipment)}</strong></p>`:'';
  const notes=`<details><summary>查看画面依据</summary>${result.observations.map(o=>`<p class="small">画面 ${o.frame} · ${esc(o.text)}</p>`).join('')}</details>`;
  return heading+`<p class="small muted">${result.candidates.length?(result.candidates.every(c=>c.option)?'只认出器械，以下是可选动作，请自行核对。':'请选择要记录的动作，核对后再加入。'):'已辨认到器械，暂时无法确定动作，可按实际情况手填。'}</p>`
   +result.candidates.map((a,i)=>{
     const real=a.activityId?activityById(a.activityId):null;
     return `<label class="identify-choice"><input type="radio" name="pick" value="${i}"><span><strong>${esc(real?.name||a.name)}</strong><small>${a.option?'器械可选练法':'画面候选'} · ${real?'匹配动作库':'仅本次记名'}</small><small>画面 ${a.evidence.map(o=>o.frame).join('、')}</small>
       ${real?.description?`<small class="identify-definition">库内说明 · ${esc(real.description)}</small>`:''}</span></label>`;
   }).join('')+notes+`<details class="identify-compare"><summary>在动作库改选相近动作</summary>
    <p class="small muted">以下是本机名称匹配，用于对照，不表示画面中做过这些动作。</p>
    <input type="search" name="lookup" autocomplete="off" placeholder="搜索名称或别名" aria-label="查找相近动作">
    <div data-local-options>${compareRows(result.candidates,'')}</div></details>`;
}

// A sheet owns only the transient samples. Closing the sheet or changing the plan
// invalidates the callback even if a provider replies late.
export function openIdentification({planId,position,getState,current,showModal,ask,ensureAI,commit,done}){
  const sheet=document.getElementById('sheet');
  const formal=getState().draft.source!=='free';
  showModal('识别器械或动作',`<form id="identify-form">
    <div class="identify-pickers">
      <label class="secondary clip-picker">拍照<input type="file" name="photo" accept="image/*" capture="environment"></label>
      <label class="secondary clip-picker">拍短片<input type="file" name="movie" accept="video/*" capture="environment"></label>
      <label class="secondary clip-picker">从相册选<input type="file" name="album" accept="image/*,video/*"></label>
    </div>
    <p class="small muted" data-prompt>拍清器械结构或完整动作。短片 1～20 秒，最大 35 MB。请避开旁人正脸，拍摄他人前先征得同意。</p>
    <div data-preview></div>
    <p role="status" data-status>先在本机预览。点识别才会把压缩照片或 5 张截图发给已配置的 AI，不发送原视频或声音。</p>

    <div data-recognized></div>
    <label class="identify-choice"><input type="radio" name="pick" value="custom"><span>自己填写本次动作名</span></label>
    <label data-custom hidden>仅记本次<input name="custom" maxlength="40" placeholder="输入你要记录的动作"></label>
    ${formal?`<label>加入位置<select name="position"><option value="next">下一项</option><option value="end" ${position==='end'?'selected':''}>清单末尾</option></select></label>`:''}
    <p class="notice error" role="alert" hidden></p>
    <div class="capture-submit-actions">
      <button type="button" class="primary full" data-recognize disabled>发送预览画面并识别</button>
      <button type="submit" class="primary full" disabled hidden>确认加入本次训练</button>
    </div>
  </form>`);
  const form=sheet.querySelector('#identify-form'),find=selector=>form.querySelector(selector);
  const preview=find('[data-preview]'),status=find('[data-status]'),result=find('[data-recognized]'),error=find('[role=alert]'),run=find('[data-recognize]'),add=find('[type=submit]');
  let media=null,candidates=[],generation=0,busy=false;
  const alive=()=>current()&&form.isConnected&&sheet.open;
  const planReady=()=>canIdentify(getState().draft)&&getState().draft.id===planId;
  const fail=text=>{error.textContent=text;error.hidden=false;error.scrollIntoView({block:"nearest"});};
  function candidate(value){
    if(value.startsWith('local:')){
      const a=activityById(value.slice(6));
      return a&&!a.archived?{activityId:a.id,name:a.name}:null;
    }
    return value?candidates[Number(value)]:null;
  }
  function reflect(){
    const pick=(find('[name=pick]:checked')?.value||'');
    const custom=pick==='custom';
    find('[data-custom]').hidden=!custom;
    const selected=candidate(pick);
    const id=custom?matchRecognition(form.elements.custom.value)?.id:selected?.activityId;
    const already=id&&getState().draft?.items.some(i=>i.activityId===id);
    add.disabled=busy||(formal&&Boolean(already))||(!selected&&!(custom&&form.elements.custom.value.trim()));
    add.textContent=already?(formal?'已经在本次训练中':'回到清单中的已有动作'):custom&&id?'确认使用库中同名动作':selected?'确认加入 · '+selected.name:'确认加入本次训练';
    run.hidden=custom||result.childElementCount>0;
    add.hidden=!run.hidden;
    run.disabled=!media||busy;
  }
  form.oninput=e=>{
    if(e.target.name==='lookup')find('[data-local-options]').innerHTML=compareRows(candidates,e.target.value);
    reflect();
  };
  form.onkeydown=e=>{if(e.target.name==='lookup'&&e.key==='Enter')e.preventDefault();};
  form.onchange=async e=>{
    const file=e.target.files?.[0];
    if(!file){reflect();return;}
    const ticket=++generation;
    e.target.value='';
    media=null;candidates=[];busy=false;error.hidden=true;
    result.replaceChildren();preview.replaceChildren();find('[data-prompt]').hidden=false;run.hidden=false;run.textContent='发送预览画面并识别';
    form.querySelectorAll('[name=pick]').forEach(x=>x.checked=false);
    status.textContent='正在本机准备预览…';reflect();
    try{
      const input=await previewInput(file);
      if(!alive()||ticket!==generation)return;
      media=input;preview.innerHTML=previews(media);
      status.textContent='仅发送以上画面给已配置的 AI。图片不写入训练记录。';
    }catch(err){if(alive()&&ticket===generation){status.textContent='没有发送图片。';fail(err.message);}}
    finally{if(alive()&&ticket===generation)reflect();}
  };
  run.onclick=async()=>{
    if(!media||busy||!alive())return;
    if(!planReady())return fail('训练已变化，请回到当前训练。');
    if(!ensureAI())return;
    if(!alive())return;
    const input=media,ticket=++generation;
    find('[name=pick][value=custom]').checked=false;
    busy=true;error.hidden=true;status.textContent='正在辨认器械与动作…';reflect();
    try{
      const data=await ask('training-identify',input,x=>validateIdentification(x,input),{repair:false});
      if(!alive()||ticket!==generation)return;
      if(!planReady())return fail('训练已变化，未执行添加。');
      if(data.status==='unclear'){status.textContent=data.message;run.textContent='重新识别';return;}
      candidates=data.candidates;result.innerHTML=choiceHTML(data);
      find('[data-prompt]').hidden=true;
      form.querySelector('.sheet-fields')?.scrollTo({top:0});
      run.hidden=true;
      status.textContent='相近动作容易混淆，请对照库内说明核对。仅用于记录，不代表适合练习。';
    }catch(err){if(alive()&&ticket===generation){status.textContent='识别未完成，可重新选择或手填。';fail(err.message);}}
    finally{if(alive()&&ticket===generation){busy=false;reflect();}}
  };
  form.onsubmit=e=>{
    e.preventDefault();e.stopPropagation();if(!alive()||busy||add.disabled)return;
    const value=(find('[name=pick]:checked')?.value||'');
    const choice=value==='custom'?{name:form.elements.custom.value,activityId:matchRecognition(form.elements.custom.value)?.id||null}:candidate(value);
    try{
      if(!choice||!planReady())throw Error('训练已变化，请重新核对。');
      if(!commit(s=>addIdentified(s,planId,choice,form.elements.position?.value||'end')))throw Error('本次未保存，请检查训练清单。');
      generation++;sheet.close();done();
    }catch(err){fail(err.message);}
  };
  sheet.addEventListener('close',()=>{generation++;media=null;candidates=[];preview.replaceChildren();result.replaceChildren();},{once:true});
}
