import {esc,icon} from './ui.js';
import {showFormError} from './form-layout.js';
import {templateRevisions,activeRevision,revisionNumber,templateRows,previewRevision,confirmRevision} from './template-versions.js';

const list=t=>'<ol class="topic-order">'+templateRows(t).map(i=>'<li>'+esc(i.name)+(i.quantity?'<small class="ver-qty">'+esc(i.quantity)+'</small>':'')+'</li>').join('')+'</ol>';
const differences=rows=>rows.length?'<ul class="ver-diff">'+rows.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'<p>动作、顺序和用量没有变化。</p>';
const stamp=v=>v.createdAt?new Date(v.createdAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'早期保存';
export function templatePicker(s){
  if(!s.savedPlans?.length)return '';
  return '<label>保存到<select name="target"><option value="">新建独立方案</option>'+s.savedPlans.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+' · 第 '+revisionNumber(t)+' 版</option>').join('')+'</select></label><div data-version-diff></div>';
}
export function configurePicker(form,s,candidate){
  const select=form.elements.target;
  if(!select)return;
  const submit=form.querySelector('[type=submit]'),original=submit.innerHTML,blocked=submit.disabled;
  function refresh(){
    const target=s.savedPlans.find(x=>x.id===select.value);
    const name=form.elements.namedItem('name');
    name.disabled=!!target;name.closest('label').hidden=!!target;
    const preview=target&&candidate.items.length?previewRevision(target,candidate):null;
    form.querySelector('[data-version-diff]').innerHTML=preview?'<p class="review-context">将保留原版，把修改存为第 '+(templateRevisions(target).length+1)+' 版。</p>'+differences(preview.diff):'';
    submit.innerHTML=target?'确认增加版本':original;submit.disabled=blocked||!!target&&!preview?.diff.length;
    form.reviewedVersion=preview||null;
  }
  select.onchange=refresh;refresh();
}
export function templateHistory(id,{getState,commit,showModal,toast,render}){
 const saved=getState().savedPlans.find(x=>x.id===id);
 if(!saved)return toast('原方案已移除。');
 const rows=templateRevisions(saved),current=activeRevision(saved);
 showModal('方案版本','<form class="review-sheet" id="version-form">'+
  '<div class="review-hero"><small>当前第 '+revisionNumber(saved)+' 版 · 共 '+rows.length+' 版</small><h3>'+esc(saved.name)+'</h3></div>'+
  '<label>查看版本<select name="version">'+rows.map((v,n)=>'<option value="'+esc(v.id)+'" '+(v.id===current?'selected':'')+'>第 '+(n+1)+' 版 · '+stamp(v)+(v.id===current?' · 当前使用':'')+'</option>').reverse().join('')+
  '</select></label><section data-ver-content></section><p>切换版本只影响以后载入。已开始的训练和历史不变，开练前仍需检查当日条件。</p>'+
  '<button type="submit" class="primary full">关闭</button></form>');
 const form=document.getElementById('version-form'),select=form.elements.version,submit=form.querySelector('[type=submit]');
 let preview;
 function show(){
   const v=rows.find(x=>x.id===select.value);
   preview=previewRevision(saved,v.id);
   const self=v.id===current;
   form.querySelector('[data-ver-content]').innerHTML=(self?'':'<small>切换后相对当前版</small>'+differences(preview.diff))+
    '<div class="ver-count">动作顺序 · '+v.items.length+' 项</div>'+list(v);
   submit.textContent=self?'关闭':'确认设为常用版';
   submit.disabled=!self&&!preview.diff.length;
 }
 select.onchange=show;show();
 form.onsubmit=e=>{
  e.stopPropagation();e.preventDefault();
  if(!form.isConnected||submit.disabled)return;
  if(select.value===current){form.closest('dialog').close();return;}
  try{
    if(select.value!==preview.target)throw Error('版本选择有更新，请重新核对。');
    if(commit(s=>confirmRevision(s,preview))){form.closest('dialog').close();render();toast('已切换常用版本，过去的记录保持原样。');}
  }catch(err){showFormError(form,err.message);}
 };
}
export function versionInfo(t){
 return '<button class="text-button" data-template-versions="'+esc(t.id)+'">第 '+revisionNumber(t)+' 版 '+icon('chevron')+'</button>';
}
