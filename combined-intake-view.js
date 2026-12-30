import {esc} from './ui.js';
import {followURL} from './follow-record.js';
import {trialLabels} from './trial-ideas.js';

export function personalIdeasHTML(k){
  if(!k.trialIdeas?.length&&!k.personalSourceUrl)return '';
  const url=k.personalSourceUrl&&followURL(k.personalSourceUrl);
  return `<div class="personal-ideas">
    ${url?`<a class="text-button" href="${esc(url)}" target="_blank" rel="noopener noreferrer">查看个人笔记来源</a>`:''}
    ${k.trialIdeas?.length?`<h3>我想学的</h3><ul>${k.trialIdeas.map(x=>`<li><button class="text-button" type="button" data-trial-card="${esc(k.id)}" data-idea="${esc(x.id)}">${esc(x.text)} · ${esc(trialLabels[x.status]||'待核对时机')}</button></li>`).join('')}</ul>`:''}
  </div>`;
}

export function combinedForm(d,original){
  const field=(name,label,details)=>`<section class="combined-option">
    <label class="checkbox-line"><input name="${name}" type="checkbox">${esc(label)}</label>
    <fieldset data-choice="${name}" disabled hidden>${details}</fieldset>
  </section>`;
  const practice=`<div class="field-row">
    <label>实际分钟<input type="number" name="minutes" inputmode="numeric" placeholder="未记录" min="1" max="1440" value="${d.minutes??''}"></label>
    <label>完成情况<select name="completion">
      <option value="unknown">不确定</option><option value="partial">部分跟练</option><option value="full">全部跟完</option>
    </select></label></div>
    ${d.planId?`<label>记到哪里<select name="destination"><option value="join">加入当前自由训练</option><option value="separate">另记一次训练</option></select></label>`:''}
    <p data-destination class="small muted"></p>
    <label class="checkbox-line" hidden data-repeat-video><input type="checkbox" name="repeat">同一天确实又练了，再记一次</label>`;
  const feedback=`<label>我的感受<input name="note" maxlength="2000" value="${esc(d.note)}" placeholder="填写自己的感受"></label>
    <label data-practice-state>练过吗<select name="practiceState">
      <option value="">先确认</option><option value="not_yet">只记想法</option><option value="partial">练了部分</option><option value="complete">完整练过</option>
    </select></label>
    <label>下次整套推荐<select name="nextUse">
      <option value="review">先停用，待核对</option>
      <option value="pause" ${d.nextUse==='pause'?'selected':''}>暂不推荐</option>
      <option value="again">还想用，仍需原有授权</option>
    </select></label>`;
  return `<form id="combined-form">
    <details><summary>查看原话和链接</summary><p class="small">${esc(original)}</p></details>
    <label>视频名称<input name="title" maxlength="120" required value="${esc(d.title)}"></label>
    ${d.existingId?'<p class="small muted">已在收藏中，沿用原资料。</p>':
      '<label class="checkbox-line combined-option"><input name="bookmark" type="checkbox">收藏原链接</label>'}
    ${field('practice','记实际跟练'+(d.minutes?' · '+d.minutes+' 分钟':''),practice)}
    ${field('feedback','保留反馈与推荐偏好',feedback)}
    ${field('learn','记录想学的内容',`<label>待学内容<input name="idea" maxlength="500" value="${esc(d.idea)}" placeholder="例如，第二个动作"></label>
      <p class="small muted">仅记想法，核对做法后再加入动作库。</p>`)}
    <label data-combined-day hidden>日期<input type="date" name="day" value="${esc(d.day)}"></label>
    <p class="small muted" data-combined-note></p>
    <button class="primary full" type="submit" disabled>请勾选要保存的内容</button>
  </form>`;
}

export function updateCombined(form,d){
  const checked=name=>form.elements.namedItem(name)?.checked;
  const hasLog=checked('practice'),hasFeedback=checked('feedback');
  let count=checked('bookmark')?1:0;
  for(const section of form.querySelectorAll('[data-choice]')){
    const enabled=checked(section.dataset.choice);
    if(enabled)count++;
    section.disabled=section.hidden=!enabled;
  }
  const joined=hasLog&&form.elements.namedItem('destination')?.value==='join';
  form.querySelector('[data-destination]').textContent=joined?'随本场结束一起计入训练时长。':'单独记录一场。只填实际练习时间。';
  form.querySelector('[data-combined-day]').hidden=joined||!(hasLog||hasFeedback);
  if(joined)form.elements.namedItem('day').value=d.day;
  form.querySelector('[data-practice-state]').hidden=hasLog;
  const personal=!d.existingId&&!checked('bookmark')&&(hasFeedback||checked('learn'));
  form.querySelector('[data-combined-note]').textContent=personal?'反馈或待学项将放在一张个人笔记里，附原片链接。':'只保存勾选的项目。原文不会交给视频解析服务。';
  const submit=form.querySelector('[type=submit]');
  submit.disabled=!count;
  submit.textContent=count?'确认保存 '+count+' 项':'请勾选要保存的内容';
}
