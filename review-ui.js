import {esc,icon} from './ui.js';
import {reminderState,changeReminder,reminderOptions,resumeExport,lastMonth,wholeMonth} from './review-reminder.js';
import {showFormError} from './form-layout.js';
import {syncStatusText} from './sync-view.js';
import {reviewInventory,buildReviewRequest,reviewDefaults,verifyReviewSources} from './review-request.js';
import {receiptOwner,bindReceipt,addReceipt,attachReviewMedia} from './review-receipt.js';
import {compressActivityImage} from './image-compression.js';
import {openResult,openDecisions} from './review-result-view.js';

const labels={training:'实际训练',knowledge:'收藏与知识',activities:'个人动作',templates:'训练模板',
  text:'正文、原文摘录和旧摘要',links:'原链接',sets:'逐组重量、次数和用途',personal:'我的笔记、想法和待学项',
  feedback:'训练感受与反馈',body:'身体随记、观察及相关原话',context:'本期引用的旧资料',undated:'日期不明的资料',decisions:'历次处理与原因',specialties:'专项清单与备选',experiences:'个人经历',segments:'核对过的视频选段',corrections:'日常纠错（含手写说明）'};
const roles={period:'本期',revision:'历史修订',undated:'日期不明',context:'背景'};
const kinds={session:'训练',knowledge:'收藏',activity:'动作',template:'模板',note:'心得',feedback:'反馈',observation:'随记',assessment:'观察',specialty:'专项',experience:'个人经历',correction:'日常纠错'};
const dateLabel=p=>p.start+' 至 '+p.end;
function controls(flags,names){
  return names.map(k=>`<label><input type="checkbox" name="${k}" ${flags[k]?'checked':''}>${labels[k]}</label>`).join('');
}
function initialOptions(now){
  const last=new Date(now.getFullYear(),now.getMonth(),0);
  const month=last.getFullYear()+'-'+String(last.getMonth()+1).padStart(2,'0');
  return {...reviewDefaults,month,start:month+'-01',end:month+'-'+last.getDate(),range:false,
    timeZone:new Intl.DateTimeFormat().resolvedOptions().timeZone,questions:''};
}
function scopeHTML(c){
  const sync=c.guest?'游客资料 · 仅本机':c.name+' · '+syncStatusText(c.sync);
  return `<p class="review-context">${esc(sync)}${c.sync?.lastCompleteAt?'<br>上次完整同步 '+esc(new Date(c.sync.lastCompleteAt).toLocaleString('zh-CN')):''}</p>`;
}
function optionsHTML(options,context){
  return `<form id="review-export-form" class="review-sheet">
    <div class="review-tools"><button type="button" class="secondary" data-review-receive>接收结果 ${icon('arrow')}</button>
      <button type="button" class="secondary" data-review-log>处理记录</button></div>
    ${scopeHTML(context)}
    <div class="review-range">
      <label>时间范围<select name="range"><option value="month">自然月</option><option value="range" ${options.range?'selected':''}>自选日期</option></select></label>
      <label data-month>月份<input type="month" name="month" value="${esc(options.month)}"></label>
    </div>
    <div class="review-range" data-range hidden>
      <label>开始<input type="date" name="start" value="${esc(options.start)}"></label>
      <label>结束（含）<input type="date" name="end" value="${esc(options.end)}"></label>
    </div>
    <details><summary>时区 · <span data-zone>${esc(options.timeZone)}</span></summary>
      <label>统计时区<input name="timeZone" value="${esc(options.timeZone)}" maxlength="80" placeholder="Asia/Shanghai"></label></details>
    <div class="review-options">${controls(options,['training','knowledge','activities','templates'])}</div>
    <details><summary>额外资料 · <span data-extras></span></summary>
      <div class="review-options">${controls(options,['text','links','sets','context','personal','feedback','body','undated','decisions','specialties','experiences','segments','corrections'])}</div>
      <p>经历按结束日计，含整段原话和他人建议。需同时选我的笔记和身体随记，后来感受另选反馈。选段需同时选收藏与正文，只含画面观察。请逐条核对。</p>
    </details>
    <details><summary>选择具体条目 · <span data-review-count></span></summary>
      <div class="review-tools"><button type="button" data-select-all>全选</button><button type="button" data-select-none>清空</button></div>
      <div data-review-rows></div>
    </details>
    <details><summary>另外附一张图片或一段短片</summary>
      <label>对应资料<select name="mediaTarget"></select></label>
      <label>附件<input name="attachment" type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime"></label>
      <p>图片将压缩。MP4 或 MOV 短片不超过 3 MB，原文件可能含声音、人像和位置信息。</p>
      <button type="button" data-clear-media>取消附件</button>
    </details>
    <label>这次想了解什么（选填）<textarea name="questions" rows="2" maxlength="300" placeholder="例如，哪些视频我保存了但还没试过？">${esc(options.questions)}</textarea></label>
    <p data-review-warning role="status"></p>
    <button type="submit" class="primary full" data-review-preview>核对导出内容</button>
  </form>`;
}

export function previewHTML(request,context){
  const {stats,items,scope,media=[]}=request;
  const extra=Object.keys(labels).filter(k=>scope[k]&&!reviewDefaults[k]).map(k=>labels[k]);
  const display={...request};
  if(media.length)display.media=media.map(({base64,...rest})=>rest);
  const list=rows=>rows.map(x=>`<details><summary>${esc(x.ref)} · ${kinds[x.kind]} · ${esc(x.data.title||x.data.name||x.data.day||roles[x.role])}</summary>
    <pre>${esc(JSON.stringify(x.data,null,2))}</pre></details>`).join('');
  return `<form id="review-preview-form" class="review-sheet">
    ${scopeHTML(context)}
    <div class="review-hero"><small>${esc(dateLabel(request.period))} · ${esc(request.timeZone)}</small>
      <h3>${items.length} 项资料 · ${request.context.length} 项背景</h3>
      <p>${stats.sessions} 场训练 · ${stats.minutes==null?'无已填时长':'已知 '+stats.minutes+' 分钟'}${stats.unreported?' · '+stats.unreported+' 场未填':''}</p>
    </div>
    <p>额外资料 · ${esc(extra.join('、')||'无')}${media.length?' · 附件 '+media.length+' 份':''}</p>
    ${request.priorDecisions.length?`<details><summary>将带入的处理决定 · ${request.priorDecisions.length}</summary><pre>${esc(JSON.stringify(request.priorDecisions,null,2))}</pre></details>`:''}
    ${request.questions.length?'<p>问题 · '+esc(request.questions.join('，'))+'</p>':''}
    ${media.map(x=>`<p>附件 · ${esc(x.ref)} · ${esc(x.type)} · ${Math.ceil(x.bytes/1024)} KB</p>`).join('')}
    <details><summary>逐条查看将发出的资料</summary>${list(items)}${list(request.context)}</details>
    <details><summary>完整字段与缺失说明${media.length?'（附件仅列信息）':''}</summary><pre>${esc(JSON.stringify(display,null,2))}</pre></details>
    <p>只保存文件，不会自动发送。内部索引留在当前分区，开启同步后随本人资料同步。</p>
    <button type="button" class="secondary full" data-review-back>返回调整范围</button>
    <button type="submit" class="primary full" data-review-download>${icon('download')} 确认并保存文件</button>
  </form>`;
}

function download(request){
  const a=document.createElement('a');
  a.download='循动复盘-'+request.period.start+'-'+request.period.end+'.xundong-review.json';
  const url=URL.createObjectURL(new Blob([JSON.stringify(request)],{type:'application/json'}));
  a.href=url;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function openReviewExport({getState,getContext,commit,showModal,toast,render}){
  const origin=getContext();
  const options=initialOptions(new Date()),omitted=new Set();
  function assertCurrent(){
    if(!getContext().available||getContext().key!==origin.key)throw Error('资料分区或本机记录发生变化，请重新打开。');
  }
  function setup(){
    showModal('月度复盘',optionsHTML(options,getContext()));
    const form=document.getElementById('review-export-form');
    const query=selector=>form.querySelector(selector),field=name=>form.elements.namedItem(name);
    const reminder=document.createElement('div');
    query('.sheet-fields').append(reminder);
    const refreshReminder=()=>{reminder.innerHTML=reminderOptions(reminderState(localStorage,origin.key));};
    refreshReminder();
    reminder.onclick=e=>{
      const action=e.target.closest('[data-review-switch]')?.dataset.reviewSwitch;
      if(!action)return;
      try{
        assertCurrent();
        changeReminder(localStorage,origin.key,action,lastMonth());
        refreshReminder();reminder.querySelector('details').open=true;
        render();toast(action==='disable'?'本机提醒已关闭。':action==='reset'?'已恢复上月提醒。':'已开启本机提醒，不会自动发送资料。');
      }catch{showFormError(form,'当前分区或本机存储不可用，提醒设置未保存。');}
    };
    query('[data-review-receive]').onclick=()=>openResult({getState,getContext,showModal,commit,render},setup);
    query('[data-review-log]').onclick=()=>openDecisions({getState,getContext,showModal,commit,render},setup);
    let candidates=[];
    function read(){
      for(const key of ['month','start','end','timeZone','questions'])options[key]=field(key).value.trim();
      options.range=field('range').value==='range';
      for(const k of Object.keys(labels))options[k]=field(k).checked;
      const {range,month,start,end,questions,...flags}=options;
      return {...flags,...(range?{start,end}:{month}),questions:questions?[questions]:[]};
    }
    function tally(){
      const selected=candidates.filter(x=>!omitted.has(x.key));
      const count=selected.filter(x=>x.role!=='context').length;
      query('[data-review-count]').textContent=selected.length+' / '+candidates.length;
      query('[data-review-warning]').textContent=count?'请先预览。可取消勾选任何一项。':'此范围没有选中的当期资料。可换月份或更改范围。';
      query('[data-review-preview]').disabled=!count;
      query('[data-review-preview]').textContent=count?'核对 '+selected.length+' 项':'暂无可导出内容';
      const prior=field('mediaTarget').value;
      field('mediaTarget').innerHTML='<option value="">选择附件来源</option>'+selected.map(r=>`<option value="${esc(r.key)}">${esc(r.label)} · ${esc(r.day)}</option>`).join('');
      if(selected.some(x=>x.key===prior))field('mediaTarget').value=prior;
    }
    function refresh(){
      const params=read();
      query('[data-month]').hidden=options.range;query('[data-range]').hidden=!options.range;
      query('[data-zone]').textContent=options.timeZone||'设备时区';
      const extras=Object.keys(labels).filter(k=>options[k]&&!reviewDefaults[k]);
      query('[data-extras]').textContent=extras.length?'已选 '+extras.length+' 类':'默认不含私密原话';
      try{candidates=reviewInventory(getState(),params);}
      catch(e){candidates=[];query('[data-review-rows]').replaceChildren();tally();query('[data-review-warning]').textContent=e.message;return;}
      query('[data-review-rows]').innerHTML=candidates.map((r,i)=>`<label class="review-check">
        <input type="checkbox" data-review-row="${i}" ${omitted.has(r.key)?'':'checked'}>
        <span><small>${roles[r.role]} · ${kinds[r.kind]} · ${esc(r.day||'未知日期')}</small>${esc(r.label)}</span></label>`).join('');
      tally();
    }
    form.addEventListener('change',e=>{
      if(e.target.hasAttribute('data-review-row')){
        const key=candidates[Number(e.target.dataset.reviewRow)].key;
        if(e.target.checked)omitted.delete(key);else omitted.add(key);
        tally();
      }else if(!['attachment','questions','mediaTarget'].includes(e.target.name))refresh();
    });
    query('[data-select-none]').onclick=()=>{for(const x of candidates)omitted.add(x.key);refresh();};
    query('[data-select-all]').onclick=()=>{for(const x of candidates)omitted.delete(x.key);refresh();};
    query('[data-clear-media]').onclick=()=>{field('attachment').value='';field('mediaTarget').value='';};
    let preparing=false;
    form.addEventListener('submit',async e=>{
      e.preventDefault();e.stopPropagation();
      if(preparing)return;
      preparing=true;
      const submit=query('[data-review-preview]');submit.disabled=true;
      try{
        assertCurrent();
        const selected=candidates.filter(x=>!omitted.has(x.key)).map(x=>x.key);
        const file=field('attachment').files[0],target=field('mediaTarget').value;
        const owner=await receiptOwner(origin.key);
        const bundle=await buildReviewRequest(getState(),{...read(),selected},{owner});
        if(!bundle.request.items.length)throw Error('未选中当期资料。');
        let prepared=bundle;
        if(file){
          const ref=bundle.receipt.records.find(r=>r.kind+':'+r.id===target)?.ref;
          if(!ref)throw Error('请选择附件对应的资料。');
          const blob=file.type.startsWith('image/')?await compressActivityImage(file):file;
          prepared=await attachReviewMedia(bundle,[{ref,blob}]);
        }
        assertCurrent();
        const checked=await resumeExport(getState(),prepared,owner);
        assertCurrent();
        if(form.isConnected&&form.closest('dialog')?.open)preview(checked,owner);
      }catch(error){if(form.isConnected)showFormError(form,error.message);}
      finally{preparing=false;submit.disabled=false;}
    });
    refresh();
  }
  function preview({request,receipt,resumed,otherVersion},owner){
    showModal('核对复盘材料',previewHTML(request,getContext()));
    const form=document.getElementById('review-preview-form');
    if(resumed||otherVersion){
      const note=document.createElement('p');note.className='review-context';
      note.textContent=resumed?'上次已生成相同内容，继续使用同一批次。若已交给整理方，请先核对进度，避免重复提交。':
        '这个时段已有其他版本，请核对差异和原任务进度。这次将另建一批。';
      form.querySelector('.sheet-fields').prepend(note);
    }
    form.querySelector('[data-review-back]').onclick=()=>{setup();if(request.media?.length)toast('返回调整后，请重新选择附件。');};
    form.addEventListener('submit',async e=>{
      e.preventDefault();e.stopPropagation();
      const submit=form.querySelector('[data-review-download]');if(submit.disabled)return;
      submit.disabled=true;
      try{
        assertCurrent();
        const before=getState(),rows=await verifyReviewSources(before,receipt);
        assertCurrent();
        if(!form.isConnected||!form.closest('dialog')?.open)return;
        if(before!==getState()||rows.some(x=>x.status!=='same'))throw Error('预览后有资料变化，请返回重新核对。');
        const local=bindReceipt(receipt,owner);
        if(resumed&&!before.reviewBatches.some(x=>x.id===local.id&&x.owner===owner&&x.digest===local.digest))
          throw Error('原批次索引已变化，请返回重新核对。');
        if(!before.reviewBatches.some(x=>x.id===local.id)){
          if(!commit(s=>addReceipt(s,local,owner)))throw Error('本机索引未能保存，没有导出文件。');
        }
        download(request);
        const month=wholeMonth(request.period);
        if(month)try{changeReminder(localStorage,origin.key,'prepared',month);}catch{/* the local receipt is already saved */}
        render();
        submit.textContent='再保存一次相同文件';
        toast('已准备下载，请在“文件”中确认。');
      }catch(error){showFormError(form,error.message);}
      finally{submit.disabled=false;}
    });
  }
  setup();
}
