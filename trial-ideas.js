// Personal intentions stay separate from a source and its planning permission.
import {activityById} from './catalog.js';
import {uid} from './domain.js';
import {esc} from './ui.js';
import {splitSharedText} from './knowledge.js';

export const trialLabels={pending:'下次提醒',reference:'只作参考',later:'稍后再看',muted:'不再提示',tried:'试过了',favorite:'想常用'};
const uses=['学动作','以后跟练','记住观点','参考方案'];
const normalize=v=>String(v||'').trim().normalize('NFKC').toLowerCase().replace(/\s+/g,'');

export function trialMoves(s,k){
  const ids=new Set(k.status==='saved'&&!k.linkOnly?k.activityIds:[]);
  for(const x of s.activityExtractions||[])if(x.knowledgeId===k.id)for(const id of x.activityIds)ids.add(id);
  return [...ids].map(activityById).filter(a=>a&&!a.archived);
}
export function saveTrialIdea(state,knowledgeId,input,now=new Date()){
  const k=state.knowledge.find(x=>x.id===knowledgeId);
  if(!k)throw Error('原资料已移除。');
  const old=input.id&&k.trialIdeas?.find(x=>x.id===input.id);
  if(input.id&&!old)throw Error('这项用途已变化，请重新核对。');
  const trigger=String(input.trigger||'').trim(),text=String(input.text||'').trim()||trigger;
  const activityId=input.activityId||null,status=input.status||'pending';
  if(!text||text.length>500||trigger.length>80)throw Error('请填写想回看的内容或时机，提示最多 500 字。');
  if(!['pending','reference','muted'].includes(status))throw Error('请选择提示方式。');
  if(activityId&&!trialMoves(state,k).some(a=>a.id===activityId))throw Error('请先在原资料中核对这个动作。');
  if(k.trialIdeas?.some(x=>x!==old&&normalize(x.text)===normalize(text)&&normalize(x.trigger)===normalize(trigger)&&
    (x.activityId||null)===activityId))throw Error('已有相同的用途，请在原条目调整。');
  const time=now.toISOString();
  const item={id:old?.id||uid(),text,trigger,status,activityId,createdAt:old?.createdAt||time,updatedAt:time};
  if(activityId&&status==='pending'&&!old?.intendedAt)item.intendedAt=time;
  if(old){Object.assign(old,item);delete old.resumeAfter;}
  else{ k.trialIdeas||=[];k.trialIdeas.push(item); }
  k.updatedAt=time;
  return item;
}
export function addCaptureReason(s,captureId,{trigger,note,uses:chosen=[]},now=new Date()){
  const c=s.captures.find(x=>x.id===captureId);
  if(!c)throw Error('原始收藏已变化。');
  if(!Array.isArray(chosen)||chosen.some(x=>!uses.includes(x)))throw Error('用途无效。');
  const extra=chosen.filter(x=>!c.savedFor?.includes(x));
  if(note?.length>500)throw Error('这次补充的用途最多 500 字，原有备注不会改动。');
  if(trigger||note)saveTrialIdea(s,c.knowledgeId,{trigger,text:note,status:trigger?'pending':'reference'},now);
  else if(!extra.length)throw Error('已有相同用途，原收藏保持不变。');
  if(extra.length)c.savedFor=[...new Set([...(c.savedFor||[]),...extra])];
  c.updatedAt=now.toISOString();
}
export function savePersonalText(s,{raw,trigger='',note='',title=''},now=new Date()){
  const text=String(raw||'').trim();
  if(!text||text.length>8000||splitSharedText(text).rawUrl)throw Error('请填写不带链接的原文，最多 8000 字。');
  if(s.knowledge.some(k=>k.sourceKind==='self'&&k.text?.trim()===text))throw Error('已有相同的个人笔记，请在原笔记里添加用途。');
  const name=String(title||'').trim()||text.split(/\r?\n/)[0];
  const k={id:uid(),title:name.slice(0,100),text,sourceKind:'self',sourceTitle:'我的笔记',status:'saved',
    activityIds:[],topics:[],claims:[],planPoints:[],useInPlanning:false,createdAt:now.toISOString(),updatedAt:now.toISOString()};
  if(trigger||note)saveTrialIdea({knowledge:[k]},k.id,{trigger,text:note,status:trigger?'pending':'reference'},now);
  s.knowledge.push(k);
  return k;
}
export function trialForm(s,id,ideaId){
  const k=s.knowledge.find(x=>x.id===id),old=k?.trialIdeas?.find(x=>x.id===ideaId);
  if(!k||ideaId&&!old)throw Error('资料已变化，请重新打开。');
  const moves=trialMoves(s,k);
  const status=old?.status==='reference'?'reference':old?.status==='muted'?'muted':'pending';
  return `<form id="trial-form" class="review-sheet" data-knowledge="${esc(id)}" data-idea="${esc(ideaId||'')}">
    <p>${esc(k.title)}</p>
    <label>下次什么时候用<input name="trigger" maxlength="80" value="${esc(old?.trigger)}" placeholder="例如，练背时、攀岩热身"></label>
    <label>想学什么<textarea name="text" maxlength="500" rows="2" placeholder="例如，只看第二段划船手位">${esc(old?.text)}</textarea></label>
    <label>出现时可以做什么<select name="activityId">
      <option value="">回看原资料</option>
      ${moves.map(a=>`<option value="${esc(a.id)}" ${old?.activityId===a.id?'selected':''}>试一次 · ${esc(a.name)}</option>`).join('')}
    </select></label>
    <p>${moves.length?'只用本人选中的动作，不自动改计划。':'还没有核对过的关联动作，先留作回看。'}</p>
    <label>提醒方式<select name="status">${['pending','reference','muted'].map(x=>`<option value="${x}" ${x===status?'selected':''}>${trialLabels[x]}</option>`).join('')}</select></label>
    <button class="primary full" type="submit">保存用途</button>
  </form>`;
}
