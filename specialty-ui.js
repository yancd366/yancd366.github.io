import {esc,icon} from './ui.js';
import {showFormError} from './form-layout.js';
import {topicIdentities} from './topic-evidence.js';
import {versionChoices,reviseList,selectList,startTopic,savePerformedVersion} from './specialty-version.js';
import {createTopic,topicById,currentList,topicOptions,sourceById,sourceLines,compareSource,acceptSource,detachSource,suggestTopics,relationLabel} from './specialties.js';

export function topicInvitation(s,k){
  const match=suggestTopics(s,k.id)[0];
  const linked=s.specialties?.find(t=>t.sources.some(x=>x.knowledgeId===k.id));
  const label=match?'对照「'+match.name+'」':linked?'已关联 · '+linked.name:'加入专项';
  return `<button type="button" class="text-button topic-invite" data-topic-offer="${esc(k.id)}">${icon('knowledge')}${esc(label)}</button>
    ${match?`<p class="small muted">可能相关 · ${esc(match.reason)}。可单独保留。</p>`:''}`;
}
const action=(attr,label)=>`<button type="button" class="secondary" ${attr}>${esc(label)}</button>`;
const showSourceTitle=(s,id)=>sourceById(s,id)?.title||'原资料已变化';
function indexHTML(s){
  const topics=s.specialties.map(t=>`<button type="button" class="topic-tile" data-topic-id="${esc(t.id)}">
    <strong>${esc(t.name)}</strong><small>${currentList(t).items.length} 个环节 · ${topicOptions(t).length} 项备选 · ${t.sources.length} 份来源</small>${icon('arrow')}</button>`);
  return `<form id="topic-index" class="review-sheet">
    ${topics.join('')||'<div class="review-hero"><small>从自己的经验开始</small><h3>先记一份常用清单</h3><p>以后看到相关资料，可以只挑想补充的内容。</p></div>'}
    <button type="submit" class="primary full">新建专项</button>
  </form>`;
}
function createHTML(s,sourceId){
  const k=sourceById(s,sourceId),lines=sourceLines(k);
  return `<form class="review-sheet" id="topic-create">
    <label>专项名称<input name="name" maxlength="60" required placeholder="例如，攀岩热身" value="${esc(k?.title?.slice(0,60))}"></label>
    <label>常用清单 · 每行一个环节<textarea rows="6" maxlength="10000" name="outline" placeholder="可留空，之后再补充">${esc(lines.join('\n'))}</textarea></label>
    <p>${k?'保存后会关联「'+esc(k.title)+'」。原资料保持不变。':''}只保留你确认的顺序，不自动设置组次和时间。</p>
    <label>其他叫法（选填）<input name="aliases" maxlength="400" placeholder="用顿号分开，例如，上墙前、岩馆热身"></label>
    <button class="primary full" type="submit">确认建立专项</button>
  </form>`;
}
function detailHTML(state,t){
  const current=currentList(t),options=topicOptions(t);
  const sourceRows=t.sources.map(s=>`<div class="topic-source">
    <button type="button" class="text-button" data-open-knowledge="${esc(s.knowledgeId)}">${esc(showSourceTitle(state,s.knowledgeId))}</button>
    <div class="review-tools">
      ${action('data-compare-again="'+esc(s.knowledgeId)+'"','再对照')}
      ${action('data-topic-detach="'+esc(s.knowledgeId)+'"','移除关联')}
    </div></div>`);
  return `<form id="topic-detail" class="review-sheet">
    <div class="review-hero"><small>我的专项 · 常用版 ${t.lists.indexOf(current)+1}</small>
      <h3>${esc(t.name)}</h3><p>${current.items.length} 个环节 · ${options.length} 项备选 · ${t.sources.length} 份来源</p>
    </div>
    <div class="review-tools">
      ${current.items.length?action('data-topic-start','按清单记录'):''}
      ${action('data-topic-edit','调整清单')}
    </div>
    <details ${current.items.length&&current.items.length<=5?'open':''}><summary>我的常用清单 · ${current.items.length} 项</summary>
      <ol class="topic-order">${current.items.map(i=>'<li>'+esc(i.name)+'</li>').join('')}</ol>
      ${current.items.length?'':'<p>还没有常用环节。关联原片不会自动生成清单。</p>'}</details>
    <details data-topic-options ${options.length?'open':''}><summary>备选动作与观点 · ${options.length}</summary>
      ${options.map(x=>{
        const slot=current.items.find(i=>i.id===x.slotId);
        return `<article class="result-item"><small>${x.kind==='activity'?'动作':'观点'}${slot?' · '+esc(slot.name):''}</small>
          <strong>${esc(x.name)}</strong>
          ${x.sources.map(r=>`<p>${esc(r.quote||'')}${r.position?' · '+esc(r.position):''}</p>
           <button type="button" class="text-button" data-open-knowledge="${esc(r.knowledgeId)}">来源 · ${esc(showSourceTitle(state,r.knowledgeId))}</button>`).join('')}</article>`;
      }).join('')||'<p>在对照时勾选新做法，随时回来查看。</p>'}
    </details>
    <details data-topic-sources><summary>已关联的原资料 · ${t.sources.length}</summary>${sourceRows.join('')}</details>
    ${t.lists.length>1?`<details data-list-versions><summary>历史版本 · ${t.lists.length}</summary>
      ${t.lists.map((v,n)=>`<section><h4>第 ${n+1} 版 · ${v.items.length} 项</h4><p>${esc(v.items.map(i=>i.name).join('、'))}</p>
        ${v.id===t.currentId?'<small>目前使用</small>':action('data-list-restore="'+esc(v.id)+'"','设为常用版')}</section>`).join('')}</details>`:''}
    ${action('data-all-topics','全部专项')}
    <button type="submit" class="primary full">找资料对照</button>
  </form>`;
}
function sourceChoice(s,t){
  const resolve=topicIdentities(s);
  const sorted=s.knowledge.map(k=>({k,match:suggestTopics(s,k.id,resolve).find(x=>x.id===t.id)}))
    .sort((a,b)=>(b.match?.points||0)-(a.match?.points||0));
  return `<form id="topic-sources" class="review-sheet">
    <p>对照「${esc(t.name)}」 · 可选尚未整理的来源</p>
    <label>搜索当前分区的资料<input type="search" name="search" maxlength="100" placeholder="标题、主题、作者"></label>
    ${sorted.map(({k,match})=>`<label class="review-check" data-keywords="${esc([k.title,k.sourceTitle,...(k.topics||[])].join(' ').toLowerCase())}">
      <input type="radio" name="sourceId" required value="${esc(k.id)}">
      <span>${esc(k.title)}${match?'<small>'+esc(match.reason)+'</small>':''}</span></label>`).join('')||'<p>请先在知识库收藏资料。</p>'}
    <button type="submit" class="primary full" ${sorted.length?'':'disabled'}>查看差异</button>
  </form>`;
}
function manualClip(c){
  return '<button type="button" class="primary full" data-manual-activity="'+esc(c.captureId)+'" data-source-id="'+esc(c.id)+'">手动核对动作</button>';
}
function clipNotes({clips,entries},single){
  if(!clips.length)return '';
  return `<details data-topic-clips ${!entries.length&&clips.length<=2?'open':''}>
    <summary>已核对画面 · ${clips.length} 段</summary>
    ${clips.map(c=>`<article class="result-item">
     <small>${c.startMs/1000}–${c.endMs/1000} 秒 · ${c.ids.length?'已核对动作':'只看过选段'}</small>
     <strong>${esc(c.name)}</strong>
     ${c.observations.map(o=>'<p>'+o.atMs/1000+' 秒　'+esc(o.quote)+'</p>').join('')}
     ${c.ids.length||single?'':manualClip(c)}
    </article>`).join('')}
  </details>`;
}
function compareHTML(s,k,t,snap){
  const matches=suggestTopics(s,k.id);
  const canPick=snap.entries.some(x=>!x.selected);
  const single=!canPick&&snap.clips.length===1&&!snap.clips[0].ids.length;
  const slots=currentList(t).items;
  const entries=snap.entries.map((e,i)=>`<article class="result-item">
    <label class="review-check"><input type="checkbox" name="accept" value="${i}" ${e.selected?'disabled':''}>
      <span><small>${e.kind==='activity'?'动作':'观点'} · ${e.selected?'已采纳':relationLabel[e.relation]}</small>${esc(e.name)}</span></label>
    ${e.match?'<p>现有内容 · '+esc(e.match)+'</p>':''}
    ${e.quote?'<blockquote>'+esc(e.quote)+' · '+esc(e.position)+'</blockquote>':''}
    ${slots.length?`<label data-slot="${i}" hidden>放在哪个环节<select name="slot${i}"><option value="">只作通用备选</option>
      ${slots.map(x=>`<option value="${esc(x.id)}" ${x.id===e.slotId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`:''}
  </article>`);
  return `<form id="topic-compare" class="review-sheet">
    <p>新来源 · ${esc(k.title)}</p>
    <label>对照专项<select name="topic">${s.specialties.map(x=>`<option value="${esc(x.id)}" ${x.id===t.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
    <p>${esc(matches.find(x=>x.id===t.id)?.reason||'由你选择的专项')}。关联或加入备选都不会改变常用版。</p>
    <div class="review-tools">${action('data-only-source',snap.linked?'查看专项':'仅关联原片')}
      ${!snap.linked?action('data-independent','独立保存'):''}</div>
    ${clipNotes(snap,single)}
    ${entries.length?`<h3>逐项核对 · ${entries.length}</h3>${entries.join('')}`:snap.clips.length?
      '<p>画面只作线索。核对并保存动作后，再回来选入备选。</p>':
      '<div class="review-hero"><h3>先保留线索</h3><p>还没有核对过的动作或带依据的观点，不能仅凭标题提取。</p></div>'}
    ${action('data-create-from','用这份资料另建专项')}
    ${canPick?'<button type="submit" class="primary full" disabled>勾选后加入备选</button>':
      '<div class="capture-submit-actions">'+(single?manualClip(snap.clips[0]):action('data-action="close"','返回'))+'</div>'}
  </form>`;
}
function versionHTML(t){
  return `<form id="topic-edit-form" class="review-sheet">
    <div class="topic-selection"><span data-selection-total aria-live="polite"></span>
      ${action('data-select-list','全选')}${action('data-clear-list','清空')}</div>
    <div data-version-items>${versionChoices(t).map(x=>`<div class="topic-sort">
      <label class="review-check"><input type="checkbox" name="selected" value="${esc(x.id)}" ${x.current?'checked':''}>
      <span>${x.current?'':'<small>备选动作</small>'}${esc(x.name)}</span></label>
      <button type="button" class="secondary" data-up aria-label="上移 ${esc(x.name)}">↑</button>
      <button type="button" class="secondary" data-down aria-label="下移 ${esc(x.name)}">↓</button>
    </div>`).join('')}</div>
    <label>补充环节，每行一项<textarea name="extra" rows="2" maxlength="8000"></textarea></label>
    <div class="capture-submit-actions">
      <button type="submit" class="secondary">另存常用版</button>
      <button type="button" class="primary" data-use-once>仅本次使用</button>
    </div>
  </form>`;
}
export function createSpecialtyUI({getState,commit,render,showModal,toast,getRequest,navigate}){
  function display(title,html,submit){
    showModal(title,html);
    const form=document.querySelector('#sheet form');
    form.addEventListener('submit',event=>{
      event.preventDefault();event.stopPropagation();
      if(!form.isConnected)return;
      try{submit(new FormData(form));}catch(e){showFormError(form,e.message);}
    });
    return form;
  }
  function index(){
    const form=display('我的专项',indexHTML(getState()),()=>create());
    form.querySelectorAll('[data-topic-id]').forEach(b=>b.onclick=()=>detail(b.dataset.topicId));
  }
  function create(sourceId){
    const snapshot=getState();
    display('新建专项',createHTML(snapshot,sourceId),f=>{
      if(getState()!==snapshot)throw Error('原资料已变化，请重新打开。');
      let id;
      if(commit(s=>{id=createTopic(s,{sourceId,name:f.get('name'),lines:f.get('outline').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),aliases:f.get('aliases').split(/[,，、]/)}).id;})){
        render();detail(id);
      }
    });
  }
  function detail(topicId){
    const s=getState(),t=topicById(s,topicId);
    if(!t)return index();
    const form=display('专项清单',detailHTML(s,t),()=>sources(topicId));
    form.querySelector('[data-topic-edit]').onclick=()=>edit(topicId);
    const start=form.querySelector('[data-topic-start]');
    if(start)start.onclick=()=>begin(form,topicId,{listId:t.currentId,selected:currentList(t).items.map(x=>x.id)});
    for(const button of form.querySelectorAll('[data-list-restore]'))button.onclick=()=>{
      try{if(commit(x=>selectList(x,topicId,button.dataset.listRestore))){render();detail(topicId);}}
      catch(e){showFormError(form,e.message);}
    };
    form.querySelector('[data-all-topics]').onclick=index;
    form.querySelectorAll('[data-compare-again]').forEach(b=>b.onclick=()=>offer(b.dataset.compareAgain,topicId));
    form.querySelectorAll('[data-topic-detach]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.topicDetach;
      const confirm=display('移除关联',`<form id="topic-detach" class="review-sheet">
        <p>移除「${esc(showSourceTitle(s,id))}」及它单独提供的备选。原资料、其他专项和常用清单均保留。</p>
        ${action('data-back-topic','取消')}<button class="primary full" type="submit">确认移除关联</button></form>`,()=>{
          if(commit(x=>detachSource(x,topicId,id))){render();detail(topicId);}
        });
      confirm.querySelector('[data-back-topic]').onclick=()=>detail(topicId);
    });
  }
  function begin(form,topicId,input){
    try{if(commit(s=>startTopic(s,topicId,input,getRequest())))navigate('today');}
    catch(e){showFormError(form,e.message);}
  }
  function edit(topicId){
    const t=topicById(getState(),topicId);
    const selected=f=>({listId:t.currentId,selected:f.getAll('selected'),extra:f.get('extra').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)});
    const form=display('调整「'+t.name+'」',versionHTML(t),f=>{
      if(commit(s=>reviseList(s,topicId,selected(f)))){render();detail(topicId);}
    });
    form.querySelector('[data-use-once]').onclick=()=>begin(form,topicId,selected(new FormData(form)));
    const updateTotal=()=>{
      const entry=selected(new FormData(form)),n=entry.selected.length+entry.extra.length;
      form.querySelector('[data-selection-total]').textContent='已选 '+n+' 项';
      form.querySelectorAll('.sheet-actions button').forEach(b=>b.disabled=n===0);
    };
    for(const b of form.querySelectorAll('[data-select-list],[data-clear-list]'))b.onclick=()=>{
      for(const input of form.querySelectorAll('[name=selected]'))input.checked=b.hasAttribute('data-select-list');
      updateTotal();
    };
    form.addEventListener('input',updateTotal);updateTotal();
    for(const b of form.querySelectorAll('[data-up],[data-down]'))b.onclick=()=>{
      const row=b.closest('.topic-sort');
      if(b.hasAttribute('data-up'))row.previousElementSibling?.before(row);
      else row.nextElementSibling?.after(row);
      b.focus({preventScroll:true});row.scrollIntoView({block:'nearest'});
    };
  }
  function performed(sessionId){
    const session=getState().sessions.find(x=>x.id===sessionId);
    if(!session?.planSnapshot?.topicSnapshot)return toast('这次训练没有专项来源。');
    const names=session.items.filter(i=>i.status==='completed'&&!i.followRecord).map(i=>i.activitySnapshot?.name||i.customName);
    display('以后也这样排',`<form id="topic-from-session" class="review-sheet">
      <p>将这次实际完成的 ${names.length} 项保存为「${esc(session.planSnapshot.topicSnapshot.name)}」的新常用版。跳过的动作、视频、实际重量和次数不带入。</p>
      <ol class="topic-order">${names.map(n=>'<li>'+esc(n)+'</li>').join('')}</ol>
      <button type="submit" class="primary full">确认另存为常用版</button>
    </form>`,()=>{
      let topicId;
      if(commit(s=>{
        const record=s.sessions.find(x=>x.id===sessionId);
        if(JSON.stringify(record)!==JSON.stringify(session))throw Error('记录已修改，请重新核对。');
        savePerformedVersion(s,record);topicId=record.planSnapshot.topicSnapshot.topicId;
      })){render();detail(topicId);}
    });
  }
  function sources(topicId){
    const s=getState(),t=topicById(s,topicId);
    const form=display('选择对照资料',sourceChoice(s,t),f=>offer(f.get('sourceId'),topicId));
    form.elements.namedItem('search').oninput=e=>{
      const q=e.target.value.toLowerCase().trim();
      for(const row of form.querySelectorAll('[data-keywords]')){
        row.hidden=!row.dataset.keywords.includes(q);
        if(row.hidden)row.querySelector('input').checked=false;
      }
    };
  }
  function offer(knowledgeId,chosen){
    const s=getState(),k=sourceById(s,knowledgeId);
    if(!k)return toast('原资料已移除。');
    if(!s.specialties.length)return create(knowledgeId);
    const id=chosen||suggestTopics(s,k.id)[0]?.id||s.specialties.find(t=>t.sources.some(v=>v.knowledgeId===k.id))?.id||s.specialties[0].id;
    const t=topicById(s,id),snap=compareSource(s,id,knowledgeId);
    const form=display('对照已有专项',compareHTML(s,k,t,snap),f=>{
      const indices=f.getAll('accept').map(Number);
      const keys=indices.map(n=>snap.entries[n].key);
      const slots=Object.fromEntries(indices.map(n=>[snap.entries[n].key,f.get('slot'+n)||null]));
      if(commit(x=>acceptSource(x,snap,{mode:'pick',keys,slots}))){render();detail(id);}
    });
    form.elements.namedItem('topic').onchange=e=>offer(k.id,e.target.value);
    form.onchange=()=>{
      const picked=[...form.querySelectorAll('[name=accept]:checked')];
      for(const b of form.querySelectorAll('[data-manual-activity]')){
        b.disabled=!!picked.length;b.textContent=b.disabled?'先保存或取消勾选':'手动核对动作';
      }
      form.querySelectorAll('[data-slot]').forEach(l=>l.hidden=!picked.some(x=>x.value===l.dataset.slot));
      const submit=form.querySelector('[type=submit]');
      if(!submit)return;
      submit.disabled=!picked.length;submit.textContent=picked.length?'确认加入 '+picked.length+' 项备选':'勾选后加入备选';
    };
    form.querySelector('[data-create-from]').onclick=()=>create(k.id);
    form.querySelector('[data-only-source]').onclick=()=>{
      try{if(snap.linked||commit(x=>acceptSource(x,snap,{mode:'source'}))){render();detail(id);}}
      catch(e){showFormError(form,e.message);}
    };
    const independent=form.querySelector('[data-independent]');
    if(independent)independent.onclick=()=>{
      try{if(commit(x=>acceptSource(x,snap,{mode:'independent'}))){
        document.getElementById('sheet').close();render();toast('已独立保留，原专项未修改。');
      }}catch(e){showFormError(form,e.message);}
    };
  }
  function quickStart(id){
    try{
      const t=topicById(getState(),id),list=t&&currentList(t);
      if(!list?.items.length)throw Error('请先选择常用清单。');
      if(commit(s=>startTopic(s,id,{listId:list.id,selected:list.items.map(x=>x.id)},getRequest())))navigate('today');
    }catch(e){toast(e.message);}
  }
  return {index,detail,offer,create,performed,quickStart};
}
