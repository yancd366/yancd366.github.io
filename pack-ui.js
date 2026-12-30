import {composeTopic} from './topic-composer.js';
import {createInbox} from './pack-inbox.js';
import {addPackImages,attachPackImages} from './pack-images.js';
import {readScopedImage,saveVerifiedScopedImage} from './media-store.js';
import {durationLabel} from './follow-along.js';
import {bodyRegions,places,publicActivities} from './catalog.js';
import {exportPack,validatePack,parsePack,previewPack,applyPack,PACK_LIMIT} from './content-pack.js';
import {esc} from './ui.js';
import {showFormError} from './form-layout.js';
import {cleanKnowledgeTitle} from './knowledge-presentation.js';

export const packButton=where=>`<button class="secondary open-packs" data-open-packs="${where}">资料包</button>`;
const tabs={knowledge:'知识',activity:'我的动作',public:'公共动作',template:'训练模板'};
const tabButton=(id,current)=>`<button type="button" data-pack-tab="${id}" aria-pressed="${id===current}">${tabs[id]}</button>`;
function packRows(s){
  return [
    ...s.knowledge.filter(k=>k.status==='saved').reverse().map(k=>({kind:'knowledge',id:k.id,title:cleanKnowledgeTitle(k.title),detail:k.text||k.url})),
    ...s.personalActivities.filter(a=>a.status==='confirmed').map(a=>({kind:'activity',id:a.id,title:a.name,detail:a.description})),
    ...s.savedPlans.map(t=>{
      const blocked=t.items.some(i=>!i.activityId&&i.customName);
      return {kind:'template',id:t.id,title:t.name,blocked,detail:blocked?'含临时动作，仅供本人记录，暂不分享':t.items.length+' 个动作 · '+t.request.minutes+' 分钟'};
    }),
    ...publicActivities.map(a=>({kind:'public',id:a.id,title:a.name,detail:a.body.join('、')}))
  ];
}
function buildSelection(s,selected,name,videos){
  const ids=kind=>selected.filter(r=>r.kind===kind).map(r=>r.id);
  const builtins=ids('public');
  const entries=selected.some(r=>r.kind!=='public')?exportPack(s,{name,knowledge:ids('knowledge'),activities:ids('activity'),templates:ids('template'),videos}).entries:[];
  if(builtins.length)entries.push({kind:'knowledge',id:'public-list',title:name+' · 动作清单',
    text:selected.filter(r=>r.kind==='public').map(r=>r.title).join('、'),activityIds:builtins});
  return validatePack({format:'xundong-pack-v1',name,entries});
}
function packThumbnails(pack){
  return pack.images.length?`<div class="pack-images">${pack.images.map(i=>`<img loading="lazy" alt="配图预览" src="data:${i.type};base64,${i.data}">`).join('')}</div>`:'';
}
function contents(row){
  const source=row.url||row.source?.url||'';
  const points=[...(row.claims||[]),...(row.planPoints||[])];
  return `<div class="pack-contents">
    <p>${esc(row.text||row.description||'')}</p>
    ${row.followAlong?`<p>跟练 · ${durationLabel(row.followAlong.userDurationMs)} · ${row.followAlong.primaryRegions.map(r=>bodyRegions[r].label).join('、')} · ${row.followAlong.places.map(id=>places[id]).join('、')}。接收后需自行开启推荐。</p>`:''}
    ${row.kind==='template'?`<p>${row.request.minutes} 分钟 · ${places[row.request.place]}</p><ol>${row.items.map(i=>`<li>${esc(publicActivities.find(a=>a.id===i.activityId)?.name||i.activityId)} · ${i.plannedMinutes} 分钟</li>`).join('')}</ol>`:''}
    ${row.steps?.length?`<ol>${row.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
    ${row.topics?.length?`<small>${esc(row.topics.join(' · '))}</small>`:''}
    ${row.sourceTitle?`<p>${esc(row.sourceTitle)}</p>`:''}
    ${source?`<p>${esc(source)}</p>`:''}
    ${points.map(c=>`<p>${esc(c.text)}</p><blockquote>${esc(c.evidenceQuote)}</blockquote>`).join('')}
    ${row.source?.quote?`<blockquote>${esc(row.source.quote)}</blockquote>`:''}
    ${row.activityIds?.length?`<small>关联 ${row.activityIds.length} 个动作，未选的个人动作不会导入。</small>`:''}
  </div>`;
}
function reviewRow(p,i){
  const {row,status,candidates}=p;
  const move=row.kind==='activity',label=move?'动作':row.kind==='template'?'训练模板':'知识';
  const select=`<select name="choice-${i}" aria-label="处理方式">
    <option value="">暂不导入</option>
    ${candidates.length?'<option value="link">关联已有，保留本机内容</option>':''}
    ${move&&candidates.length?'<option value="variant">另存为变式</option>':''}
    <option value="copy">改名另存</option></select>`;
  return `<article class="pack-review-row" data-review-index="${i}">
   <label class="pack-check"><input type="checkbox" name="accept" value="${i}">
    <span><small>${label} · ${{new:'新增',same:'相同，复用已有',conflict:'同名或同来源，需核对'}[status]}</small>
    <strong>${esc(p.label)}</strong></span></label>
   <details><summary>查看内容和来源</summary>${contents(row)}</details>
   ${status==='conflict'?`<div class="pack-resolve">${select}
     ${candidates.length?`<label hidden>匹配到的本机内容<select name="target-${i}">${candidates.map(c=>`<option value="${esc(c.id)}">${esc(c.label)}${c.public?'（公共）':''}</option>`).join('')}</select><small data-local-copy></small></label>`:''}
     <label hidden>另存名称<input name="name-${i}" maxlength="${move?40:120}"></label>
   </div>`:''}
  </article>`;
}

export function createPackUI({getState,getMediaScope,showModal,commit,render,toast}){
  const sheet=document.getElementById('sheet');
  const inbox=createInbox({showModal,receive,toast});
  let delivery=null,composing=false,topicName='';
  let rows=[],tab,selected,prepared,review,received,includeImages,includeVideo,missing;
  const query=s=>sheet.querySelector(s);
  function open(start){
    showModal('资料包',`<div class="pack-menu">
      <button class="secondary full" data-compose-start>对照观点与编排动作</button>
      <button class="primary full" data-pack-create="${start}">多选并分享</button>
      <p>只分享勾选内容，不含训练历史、档案、心得和账号设置。</p>
      <label class="secondary full">接收资料包<input id="pack-file" type="file" accept=".json,application/json"></label>
      <button class="secondary full" data-inbox="home">云端收件箱</button>
      <p>从文件中选择 .xundong.json，核对后再加入自己的库。个人备份请从记录页恢复。</p>
      <p class="notice error" role="alert" hidden></p>
    </div>`);
  }
  function tally(form,count){
    const button=form.querySelector('.sheet-actions button.primary');
    button.disabled=!count;
    button.textContent=(form.id==='pack-builder'?(composing?'对照与编排':'预览资料包'):'确认选中内容')+' · '+count+' 项';
  }
  function refresh(){
    const q=query('#pack-query').value.trim().toLowerCase();
    const matches=rows.filter(r=>r.kind===tab&&[r.title,r.detail].join(' ').toLowerCase().includes(q));
    query('.pack-options').innerHTML=matches.map(r=>`<label class="pack-check">
      <input type="checkbox" data-pack-row="${r.index}" ${r.blocked?'disabled':''} ${selected.has(r.index)?'checked':''}>
      <span><strong>${esc(r.title)}</strong><small>${esc(r.detail)}</small></span></label>`).join('')||'<p class="small muted">暂无可选内容。仅展示已入库的知识和可用动作。</p>';
    for(const b of sheet.querySelectorAll('[data-pack-tab]'))b.setAttribute('aria-pressed',String(b.dataset.packTab===tab));
    query('[data-pack-all]').textContent='选中本页 '+matches.filter(r=>!r.blocked).length+' 项';
    tally(query('#pack-builder'),selected.size);
  }
  function builder(start,restore=false,topic=false){
    composing=topic;
    if(!restore){
      includeImages=false;includeVideo=true;
      rows=packRows(getState()).filter(row=>!composing||row.kind!=='template'&&(row.kind!=='knowledge'||!getState().knowledge.find(k=>k.id===row.id)?.linkOnly)).map((r,index)=>({...r,index}));
      selected=new Set();tab=Object.hasOwn(tabs,start)?start:'knowledge';
      if(tab==='activity'&&!rows.some(x=>x.kind===tab))tab='public';
    }
    showModal(composing?'选择已核对的来源或动作':'挑选分享内容',`<form id="pack-builder">
      <label>${composing?'专题或方案名称':'资料包名称'}<input name="title" maxlength="${composing?60:80}" required value="${esc(composing?topicName:restore?prepared.name:'我的运动专题')}"></label>
      ${composing?'<p class="small muted">可选多位作者的知识卡作对照，也可直接挑选动作编成一套训练。</p>':''}
      <div class="pack-flags" ${composing?'hidden':''}><label><input type="checkbox" name="videos" ${includeVideo?'checked':''}>附跟练资料</label>
      <label><input type="checkbox" name="images" ${includeImages?'checked':''}>附本机配图</label></div>
      <div class="pack-tabs">${Object.keys(tabs).filter(id=>!composing||id!=='template').map(id=>tabButton(id,tab)).join('')}</div>
      <input type="search" id="pack-query" aria-label="搜索资料" placeholder="搜索名称或内容">
      <div class="pack-bulk"><button type="button" class="text-button" data-pack-all></button>
        <button type="button" class="text-button" data-pack-none>全部清空</button></div>
      <button type="button" class="text-button" ${composing?'hidden':''} data-pack-related>一并选中关联的个人动作</button>
      <div class="pack-options"></div>
      <button type="submit" class="primary full">预览资料包</button>
    </form>`);
    refresh();
  }
  function preview(){
    const data=JSON.stringify(prepared);
    showModal('发送前核对',`<div class="pack-menu">
      <h3>${esc(prepared.name)}</h3><p>共 ${prepared.entries.length} 项 · ${Math.ceil(new Blob([data]).size/1024)} KB</p>
      <p>配图 ${prepared.images.length} 张 · 模板 ${prepared.entries.filter(x=>x.kind==='template').length} 套 · 跟练 ${prepared.entries.filter(x=>x.followAlong).length} 条</p>
      ${missing?`<p class="notice">有 ${missing} 张图片本机缺失，本包未包含这些图片。</p>`:''}
      <p>请检查正文、引文和链接是否适合分享。公共动作会以清单形式发送。</p>
      <div class="quick-pair"><button class="secondary" data-pack-edit>返回修改</button><button class="primary" data-pack-download>保存文件</button></div>
      ${navigator.share?'<button class="secondary full" data-pack-share>系统分享</button>':''}
      <p role="alert" class="notice error" hidden></p>
      ${packThumbnails(prepared)}
      ${prepared.entries.map(row=>`<details><summary>${esc(row.title||row.name)}</summary>${contents(row)}<details><summary>完整字段</summary><pre>${esc(JSON.stringify(row,null,2))}</pre></details></details>`).join('')}
    </div>`);
  }
  function receive(input,origin=null){
    delivery=origin;
    received=validatePack(input);review=previewPack(getState(),received);
    showModal('核对资料包',`<form id="pack-review">
      <h3>${esc(received.name)} · ${review.length} 项</h3>
      <p class="small muted">只导入亲自勾选的条目。新动作仅手动使用，资料不会自动用于安排。核对引用与来源后再保存。</p>
      ${received.images.length?`<label class="checkbox-line"><input type="checkbox" name="images">同时保存所选条目的配图（包内共 ${received.images.length} 张）</label>${packThumbnails(received)}`:''}
      ${review.map(reviewRow).join('')}
      <button type="submit" class="primary full">确认选中内容</button>
    </form>`);
    tally(query('#pack-review'),0);
  }
  function report(error){
    const el=query('.pack-menu [role=alert]');
    if(el){el.hidden=false;el.textContent=error.message;el.scrollIntoView({block:'nearest'});}
    else toast(error.message);
  }
  sheet.addEventListener('input',e=>{if(e.target.id==='pack-query')refresh();});
  sheet.addEventListener('change',async e=>{
    const el=e.target;
    if(el.id==='pack-file'){
      const file=el.files[0];if(!file)return;
      try{
        if(file.size>PACK_LIMIT)throw Error('资料包文件过大。');
        const pack=parsePack(await file.text());
        if(el.isConnected&&sheet.open)receive(pack);
      }catch(error){report(error);el.value='';}
    }else if(el.hasAttribute('data-pack-row')){
      const i=Number(el.dataset.packRow);
      if(el.checked)selected.add(i);else selected.delete(i);
      tally(el.form,selected.size);
    }else if(el.form?.id==='pack-review'){
      const section=el.closest('[data-review-index]'),i=section.dataset.reviewIndex;
      const choice=query(`[name="choice-${i}"]`)?.value;
      if(choice!=null){
        const target=query(`[name="target-${i}"]`);
        if(target){
          target.closest('label').hidden=!['link','variant'].includes(choice);
          section.querySelector('[data-local-copy]').textContent=review[i].candidates.find(c=>c.id===target.value)?.detail||'';
        }
        query(`[name="name-${i}"]`).closest('label').hidden=!['copy','variant'].includes(choice);
        if(el.name==='choice-'+i)section.querySelector('[name=accept]').checked=Boolean(choice);
      }
      tally(el.form,new FormData(el.form).getAll('accept').length);
    }
  });
  sheet.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('composeStart' in d){topicName='我的运动专题';builder('knowledge',false,true);return;}
    if(d.packCreate)builder(d.packCreate);
    if(d.packTab){tab=d.packTab;query('#pack-query').value='';refresh();}
    if('packAll' in d){for(const el of sheet.querySelectorAll('[data-pack-row]:enabled'))selected.add(Number(el.dataset.packRow));refresh();}
    if('packRelated' in d){
      const s=getState();
      const include=id=>{const row=rows.find(r=>r.kind==='activity'&&r.id===id);if(row)selected.add(row.index);};
      for(const i of selected){
        const r=rows[i];
        if(r.kind==='knowledge')s.knowledge.find(k=>k.id===r.id)?.activityIds.forEach(include);
        if(r.kind==='template')s.savedPlans.find(t=>t.id===r.id)?.items.forEach(x=>include(x.activityId));
        if(r.kind==='activity'){
          const a=s.personalActivities.find(a=>a.id===r.id);
          include(a?.parentActivityId);
        }
      }
      refresh();
    }
    if('packNone' in d){selected.clear();refresh();}
    if('packEdit' in d)builder(tab,true);
    if('packDownload' in d||'packShare' in d){
      const filename=prepared.name.replace(/[^\p{L}\p{N}_-]/gu,'_')+'.xundong.json';
      const file=new File([JSON.stringify(prepared)],filename,{type:'application/json'});
      if('packShare' in d){
        try{
          if(!navigator.canShare?.({files:[file]}))throw Error('本机不支持直接分享，请先保存文件。');
          await navigator.share({title:prepared.name,files:[file]});
        }catch(error){if(error.name!=='AbortError')report(error);}
      }else{
        const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }
    }
  });
  sheet.addEventListener('submit',async e=>{
    const form=e.target;
    if(!['pack-review','pack-builder'].includes(form.id))return;
    e.preventDefault();e.stopPropagation();
    try{
      if(form.dataset.busy)return;
      form.dataset.busy='1';
      const f=new FormData(form),before=getState(),scope=getMediaScope();
      const read=id=>readScopedImage(scope,id);
      const current=()=>form.isConnected&&sheet.open&&before===getState()&&scope===getMediaScope();
      if(form.id==='pack-builder'&&composing){
        topicName=String(f.get('title')||'').trim();
        composeTopic({selection:[...selected].map(i=>rows[i]),title:topicName,getState,showModal,commit,render,
          back:()=>builder(tab,true,true),
          share:(kept,name)=>{
            builder(kept.knowledge.length?'knowledge':'template');
            for(const r of rows){
              const ids=r.kind==='knowledge'?kept.knowledge:r.kind==='template'?kept.templates:kept.activities;
              if(ids.includes(r.id))selected.add(r.index);
            }
            query('#pack-builder [name=title]').value=name;
            query('[data-pack-related]').click();
          }});
        return;
      }
      if(form.id==='pack-builder'){
        includeImages=f.has('images');includeVideo=f.has('videos');
        const bundle=buildSelection(before,rows.filter(r=>selected.has(r.index)),f.get('title'),includeVideo);
        const media=includeImages?await addPackImages(bundle,before,read):{images:[],missing:0};
        if(!current())throw Error('资料已变化，请重新选择。');
        missing=media.missing;prepared=validatePack({...bundle,images:media.images});
        preview();return;
      }
      const accept=f.getAll('accept').map(i=>({key:review[i].key,choice:f.get('choice-'+i),targetId:f.get('target-'+i),name:f.get('name-'+i)}));
      const result=applyPack(getState(),received,accept);
      let imageCount=0;
      if(f.has('images'))imageCount=await attachPackImages(result,received,{read,save:(id,blob)=>saveVerifiedScopedImage(scope,id,blob)});
      if(!current())throw Error('本机内容已变化，请重新核对。');
      if(!commit(s=>Object.assign(s,result.state)))throw Error('写入失败，未导入，请核对本机空间和当前账号。');
      const summary=`已新增 ${result.added} 项，更新关联 ${result.linked} 项，处理 ${imageCount} 张图。`;
      sheet.close();render();
      if(delivery)inbox.accepted(delivery,summary);else toast(summary);
      delivery=null;
    }catch(error){if(form.isConnected)showFormError(form,error.message);}finally{delete form.dataset.busy;}
  });
  return {open,receive};
}
