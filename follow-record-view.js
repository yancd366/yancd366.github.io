import {choiceGroup,esc,icon} from './ui.js';
import {safeURL} from './domain.js';
import {splitSharedText,capturePlatform} from './knowledge.js';
import {durationLabel,followAlongDuration,followAlongResource} from './follow-along.js';
import {followURL,buildFollowItem,FOLLOW_COMPLETION,followTotals} from './follow-record.js';

// A one-off record can point back to an unreviewed share. It cannot opt that
// share into recommendation and it cannot borrow an edited link's runtime.
export function onceSource(state,id){
  const k=state.knowledge.find(k=>k.id===id);
  if(!k)return null;
  const c=state.captures.find(x=>x.knowledgeId===id);
  const url=followURL(k.url||c?.rawUrl);
  if(!url)return null;
  const aligned=!c?.rawUrl||url===followURL(c.rawUrl);
  const title=k.status==='inbox'&&aligned&&c?.sourceBrief?.title||k.title||'视频跟练';
  return {knowledgeId:id,title:title.slice(0,120),url,videoDurationMs:aligned&&!c?.imageAnalysis?followAlongDuration(k,c).ms:null};
}
export function savedVideos(state){
  const captures=new Map(state.captures.map(c=>[c.knowledgeId,c]));
  return state.knowledge.flatMap(k=>{
    const r=followAlongResource(k,captures.get(k.id));
    return r?[{knowledgeId:k.id,title:r.title.slice(0,120),url:r.url,videoDurationMs:r.duration.ms}]:[];
  }).reverse();
}

export function followSummary(i,showMinutes=true){
  if(i.status!=='completed')return i.status==='pending'?'待确认':'已跳过';
  const platform=({bilibili:'B 站',douyin:'抖音',xiaohongshu:'小红书'})[capturePlatform(i.followRecord.url)];
  return [platform,FOLLOW_COMPLETION[i.followRecord.completion],
    showMinutes&&(i.actualMinutes==null?'实际时长未填':`实练 ${i.actualMinutes} 分钟`)].filter(Boolean).join(' · ');
}

export function followCard(i){
  const pending=i.status!=='completed',id=esc(i.id),url=safeURL(i.followRecord.url);
  return `<article class="video-log-card">
    <span class="small">视频跟练 · ${followSummary(i)}${pending&&i.followRecord.videoDurationMs?' · 原片 '+durationLabel(i.followRecord.videoDurationMs):''}</span><h3>${esc(i.customName)}</h3>
    ${i.feedback?`<p class="small">${esc(i.feedback)}</p>`:''}
    <div class="video-log-actions">${url?`<a class="text-button" href="${esc(url)}" target="_blank" rel="noopener noreferrer">原视频</a>`:''}
    <button class="secondary" data-edit-video="${id}">${pending?'记录实际跟练':'修改'}</button><button class="text-button" data-remove-video="${id}">移除</button></div>
  </article>`;
}

export function followFields(item,source,prefix='',single=false){
  const v=item?.followRecord||source,field=name=>esc(prefix+name);
  return `<label>视频名称（选填）<input name="${field('title')}" maxlength="120" placeholder="视频跟练" value="${esc(item?.customName||source?.title)}"></label>
    <label>链接或分享文案（选填）<input name="${field('share')}" maxlength="4000" placeholder="可粘贴 B 站、抖音等分享" value="${esc(v?.url)}"></label>
    <span class="small muted" data-video-runtime>${v?.videoDurationMs?`原片 ${durationLabel(v.videoDurationMs)}，请按实际练习时间填写。`:''}</span>
    ${single?'':`<label>实际跟练（分钟）<input type="number" name="${field('minutes')}" inputmode="numeric" min="1" max="1440" placeholder="不清楚可留空" value="${item?.actualMinutes??''}"></label>`}
    ${choiceGroup(prefix+'completion','完成情况',FOLLOW_COMPLETION,v?.completion||'unknown')}
    <label>这段的感受（选填）<input name="${field('note')}" maxlength="2000" value="${esc(item?.feedback)}"></label>`;
}

export function readFollowFields(f,id,source,prefix='',total){
  const read=key=>String(f.get(prefix+key)||'').trim(),raw=read('share');
  const {rawUrl,shareText}=splitSharedText(raw);
  if(raw&&!rawUrl)throw Error('分享里没有读到链接，请清空链接栏或把文字放到名称里。');
  return buildFollowItem({id,source,title:read('title')||shareText.slice(0,120),url:rawUrl,
    completion:read('completion'),minutes:total===undefined?read('minutes'):total,feedback:read('note')});
}

export function videoDialogHTML({state,item,source,canJoin,day,fromStudio}){
  const options=source||item?[]:savedVideos(state);
  return `<form id="video-log" class="video-log">
    ${!item&&canJoin&&!fromStudio?choiceGroup('destination','已有自由训练草稿',{join:'加入本次',separate:'另记一场'},'join'):''}
    ${options.length?`<label>从跟练收藏带入<select id="video-source"><option value="">自己填写</option>${options.map(r=>`<option value="${esc(r.knowledgeId)}">${esc(r.title)}</option>`).join('')}</select></label>`:''}
    ${!item?`<label id="video-day" ${canJoin?'hidden':''}>日期<input type="date" name="day" value="${day}" max="${day}" required></label>`:''}
    ${followFields(item,source)}
    <p class="small muted" id="video-help"></p>
    <p class="notice error" role="alert" hidden></p>
    <button type="submit" class="primary full">确认记录</button></form>`;
}

export function followFinishHTML(items){
  const {videos,minutes}=followTotals(items);
  if(!videos.length)return '';
  return `<div class="video-log-note">${videos.map(i=>`<strong>${esc(i.customName)}</strong><span>${followSummary(i)}</span>`).join('')}
    <p>整场时间包含跟练${minutes?` ${minutes} 分钟`:''}，只计一次。</p></div>`;
}

export function followEditHTML(item,single){
  const url=safeURL(item.followRecord.url);
  return `<details class="edit-record-item log-edit-card"><summary>${esc(item.customName)} · ${followSummary(item)}</summary>
    <div class="log-edit-body">${url?`<a class="secondary" target="_blank" rel="noopener noreferrer" href="${esc(url)}">打开原视频 ${icon('arrow')}</a>`:''}
    ${item.status==='completed'?followFields(item,null,'video_'+item.id+'_',single):''}</div></details>`;
}
