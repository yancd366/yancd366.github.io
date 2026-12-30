import {esc} from './ui.js';
import {issueField,metricDetails,reviewMetrics,metricsHTML,issues} from './review-metrics.js';
import {showFormError} from './form-layout.js';
import {MAX_RESULT_BYTES,readReviewResult} from './review-contract.js';
import {receiptOwner} from './review-receipt.js';
import {applyReview,previewResult,registerLocalReceipt,undoReview} from './review-apply.js';

const kindLabel={activity:'个人动作',knowledge:'知识卡',template:'备选模板',trial:'待学',link:'关联动作'};
const statusLabel={ready:'待决定',blocked:'无法核对',conflict:'有同名项',same:'已有相同内容',applied:'已采纳',deferred:'稍后处理',declined:'已拒绝',undone:'已撤销'};
const quoteList=x=>x.sources.map(s=>`<blockquote><small>${esc(s.ref)} · ${esc(s.path)}</small>${esc(s.quote)}</blockquote>`).join('');
const questions=(title,rows)=>!rows.length?'':`<details><summary>${title} · ${rows.length}</summary>
  <ul>${rows.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></details>`;

function row(p,i){
 const enabled=['ready','conflict','deferred'].includes(p.status);
 return `<article class="result-item">
   <label class="review-check"><input type="checkbox" data-result-pick="${i}" ${enabled?'':'disabled'}>
    <span><small>${kindLabel[p.kind]} · ${statusLabel[p.status]}</small>${esc(p.title)}</span>
   </label>
   ${enabled?`<p>${esc(p.text)}</p><small>${esc(p.effect)}</small>
    <div data-decision="${i}" hidden>
      <label>处理方式<select name="decision${i}">
        <option value="apply">${p.status==='conflict'?'改名另存':'采纳建议'}</option>
        <option value="deferred">稍后再看</option><option value="declined">拒绝这项</option>
      </select></label>
      <div data-revision>
        ${['knowledge','activity','template'].includes(p.kind)?`<label>${p.status==='conflict'?'另存名称（必填）':'换个名称（选填）'}<input name="copy${i}" maxlength="40" placeholder="${esc(p.title)}"></label>`:''}
        ${p.kind==='trial'?`<label>改成我的待学提示（选填）<input name="edit${i}" maxlength="500" placeholder="${esc(p.text)}"></label>`:''}
      </div>
      ${issueField(i,p.previousIssue)}
      <label>原因（选填）<input name="reason${i}" maxlength="300" value="${esc(p.previousReason||'')}"></label>
    </div>
    <details><summary>核对原话</summary>${quoteList(p)}</details>`:
    `<p>${esc(p.reason||'不重复写入。')}</p>`}
 </article>`;
}
export function resultHTML(p,pair){
 const {stats}=p;
 return `<form id="review-result-form" class="review-sheet">
   <div class="review-hero"><small>${esc(p.period.start)} 至 ${esc(p.period.end)} · 本机复算</small>
     <h3>${stats.sessions} 场 · ${stats.minutes==null?'无已填时长':'已知 '+stats.minutes+' 分钟'}</h3>
     <p>${stats.unreported} 场时长未填 · 只统计还能核实的当期资料</p>
   </div>
   ${p.remaining.length?`<p>尚有 ${p.remaining.length} 项未处理或来源已变化，当前为部分报告。</p>`:''}
   ${p.report.length?`<details open><summary>本月回顾 · ${p.report.length} 条</summary>${p.report.map(x=>x.eligible?
     `<p>${esc(x.text)}</p><details><summary>查看依据</summary>${quoteList(x)}</details>`:
     `<p>略去一条无法核对的内容 · ${esc(x.reason)}</p>`).join('')}</details>`:''}
   ${questions('留待核对的问题',p.questions)}${questions('整理方的改进建议',p.improvements)}
   <h3>逐项核对 · ${p.proposals.length}</h3>
   <p>勾选后可以采纳、拒绝或稍后再看。不会改写训练、身体记录或推荐授权。</p>
   ${pair?'<label class="review-check"><input type="checkbox" name="pair">确认这是从本人当前分区导出的本机索引，随所选建议保存。</label>':''}
   ${p.proposals.map(row).join('')}
   <button type="button" class="secondary full" data-review-another>重新选文件</button>
   <button type="submit" class="primary full" disabled>未勾选建议</button>
 </form>`;
}

export function openResult({getState,getContext,showModal,commit,render},back){
  const origin=getContext();
  const check=(form,s)=>{
    if(!form.isConnected||!form.closest('dialog')?.open||!getContext().available||origin.key!==getContext().key||
        s!==getState())throw Error('分区或本机内容已变化，请重新核对。');
  };
  function choose(){
    showModal('接收复盘结果',`<form id="review-import-form" class="review-sheet">
      <p class="review-context">${esc(origin.guest?'游客资料':origin.name)}</p>
      <label>整理方返回的结果文件<input name="result" type="file" required accept=".json,application/json"></label>
      <p>选择复盘结果 JSON。查看预览不会修改本机资料。</p>
      <details><summary>在电脑上准备的材料？</summary>
        <label>仅本机保存的索引<input name="local" type="file" accept=".json,application/json"></label>
        <p>只使用电脑端工具生成的本人索引。请勿选择原始备份。所有来源须与当前分区一致。</p>
      </details>
      <button type="button" class="secondary full" data-return-export>返回准备资料</button>
      <button class="primary full" type="submit">只读预览</button>
    </form>`);
    const form=document.getElementById('review-import-form');
    form.querySelector('[data-return-export]').onclick=back;
    form.addEventListener('submit',async e=>{
      e.preventDefault();e.stopPropagation();
      const submit=form.querySelector('[type=submit]');
      if(submit.disabled)return;
      submit.disabled=true;
      try{
        const s=getState(),file=form.elements.namedItem('result').files[0],local=form.elements.namedItem('local').files[0];
        if(!file||file.size>MAX_RESULT_BYTES||local?.size>5000000)throw Error('请核对结果文件与大小。结果上限 2 MB，索引上限 5 MB。');
        const raw=readReviewResult(await file.text()),owner=await receiptOwner(origin.key);
        const next=local?structuredClone(s):s;
        if(local){
          const receipt=JSON.parse(await local.text());
          if(receipt?.id!==raw.batchId)throw Error('本机索引与结果属于不同批次。');
          await registerLocalReceipt(next,receipt,owner);
        }
        const result=await previewResult(next,raw,owner);
        check(form,s);review(s,next,result,raw,owner);
      }catch(error){showFormError(form,error instanceof SyntaxError?'文件格式不正确。':error.message);}
      finally{submit.disabled=false;}
    });
  }
  function review(snapshot,prepared,p,raw,owner){
    const pair=snapshot!==prepared;
    showModal('核对复盘建议',resultHTML(p,pair));
    const form=document.getElementById('review-result-form');
    const submit=form.querySelector('[type=submit]');
    form.querySelector('[data-review-another]').onclick=choose;
    const selection=()=>[...form.querySelectorAll('[data-result-pick]:checked:enabled')].map(el=>{
      const i=Number(el.dataset.resultPick);
      const read=k=>form.elements.namedItem(k+i)?.value.trim();
      return {id:p.proposals[i].id,name:read('copy'),decision:read('decision'),editText:read('edit'),issue:read('issue'),reason:read('reason')};
    });
    form.addEventListener('change',e=>{
      for(const area of form.querySelectorAll('[data-decision]')){
        const i=area.dataset.decision;
        area.hidden=!form.querySelector('[data-result-pick="'+i+'"]').checked;
        const applying=form.elements.namedItem('decision'+i).value==='apply';
        area.querySelector('[data-revision]').hidden=!applying;
        const name=form.elements.namedItem('copy'+i);
        if(name)name.required=!area.hidden&&applying&&p.proposals[i].status==='conflict';
      }
      const n=selection().length;
      submit.disabled=!n||(pair&&!form.elements.namedItem('pair').checked);
      submit.textContent=n?'确认处理 '+n+' 项':'未勾选建议';
    });
    form.addEventListener('submit',async e=>{
      e.preventDefault();e.stopPropagation();
      if(submit.disabled)return;
      submit.disabled=true;
      try{
        check(form,snapshot);
        const result=await applyReview(prepared,raw,owner,selection());
        check(form,snapshot);
        if(!commit(s=>Object.assign(s,result.state)))throw Error('保存失败，请保留文件，稍后重新核对。');
        render();
        showModal('已保存处理决定',`<div class="review-sheet">
          <p>本次采纳 ${result.events.filter(x=>x.status==='applied').length} 项。未选建议未写入，原训练保持不变。</p>
          <ul>${result.events.map(x=>'<li>'+statusLabel[x.status]+' · '+esc(x.title)+'</li>').join('')}</ul>
          <button class="primary full" data-action="close">完成</button></div>`);
      }catch(error){showFormError(form,error.message);submit.disabled=false;}
    });
  }
  choose();
}

export async function openDecisions({getState,getContext,showModal,commit,render},back){
  const origin=getContext(),owner=await receiptOwner(origin.key),state=getState();
  if(!getContext().available||getContext().key!==origin.key)return;
  const rows=state.reviewDecisions.filter(x=>x.owner===owner).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  showModal('处理记录',`<form id="review-log-form" class="review-sheet">
    <p>重新打开原文件可继续处理“稍后再看”的内容。仅能撤销没有再编辑、也没有被其他记录引用的新增内容。</p>
    <button type="button" class="secondary" data-review-back>返回月度复盘</button>
    <button type="button" data-issues class="text-button">纠错与改进</button>
    ${metricDetails(state,owner)}
    ${!rows.length?'<p>这个分区还没有处理记录。</p>':''}
    ${rows.map(x=>`<label class="review-check"><input type="checkbox" name="event" value="${esc(x.id)}" ${x.status==='applied'?'':'disabled'}>
      <span><small>${esc(new Date(x.updatedAt||x.at).toLocaleDateString('zh-CN'))} · ${statusLabel[x.status]} · ${kindLabel[x.kind]}</small>
      ${esc(x.title)}${x.issue?'<p>问题 · '+esc(issues[x.issue])+'</p>':''}${x.editText?'<p>改为 · '+esc(x.editText)+'</p>':''}${x.reason?'<p>原因 · '+esc(x.reason)+'</p>':''}</span></label>`).join('')}
    <button type="submit" class="primary full" disabled>请勾选需要撤销的项</button>
  </form>`);
  const form=document.getElementById('review-log-form'),button=form.querySelector('[type=submit]');
  form.querySelector('[data-review-back]').onclick=back;
  const picker=form.querySelector('[data-stats-month]');
  if(picker)picker.oninput=()=>{form.querySelector('[data-stats]').innerHTML=picker.value&&picker.validity.valid?metricsHTML(reviewMetrics(state,owner,picker.value)):'请选择有效月份。';};
  const ids=()=>new FormData(form).getAll('event');
  form.addEventListener('change',()=>{
    const n=ids().length;button.disabled=!n;
    button.textContent=n?'确认撤销 '+n+' 项':'请勾选需要撤销的项';
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();e.stopPropagation();
    if(button.disabled)return;
    button.disabled=true;
    try{
      const r=await undoReview(state,ids(),owner);
      if(!form.isConnected||!form.closest('dialog')?.open)return;
      if(!getContext().available||getContext().key!==origin.key||state!==getState())throw Error('记录已变化，请重新打开。');
      if(r.undone.length&&!commit(s=>Object.assign(s,r.state)))throw Error('未能保存撤销结果。');
      render();
      showModal('已撤销 '+r.undone.length+' 项',`<div class="review-sheet">${r.kept.map(x=>'<p>'+esc(x.title)+' · '+esc(x.reason)+'</p>').join('')}
        <p>原有训练记录保持不变。</p><button class="primary full" data-action="close">完成</button></div>`);
    }catch(error){showFormError(form,error.message);button.disabled=false;}
  });
}
