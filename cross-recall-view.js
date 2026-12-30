import {crossLookup} from './cross-recall.js';
import {esc,icon} from './ui.js';
import {PRACTICE_STATUS} from './source-feedback.js';
import {setsText,LOAD_BASES,FEELINGS} from './training.js';

const link=(a,b,t)=>'<button type="button" class="text-button" '+a+'="'+esc(b)+'">'+esc(t)+' '+icon('arrow')+'</button>';
const shortDate=t=>new Date(t).toLocaleDateString('zh-CN',{year:'numeric',month:'numeric',day:'numeric'});
const clip=t=>esc(t?.slice(0,132))+(t?.length>132?'…':'');
const group=(label,values,open=true)=>values.length?'<details class="cross-group" '+(open?'open':'')+'><summary>'+label+' · '+values.length+'</summary>'+values.slice(0,12).join('')+
 (values.length>12?'<small>仅列前 12 项，可按月份缩小范围。</small>':'')+'</details>':'';
export function crossHTML(s,q){
 if(!q)return '';
 const r=crossLookup(s,q);
 const rows=new Map((s.sessions||[]).map(x=>[x.id,x]));
 const home=new Map((s.knowledge||[]).map(x=>[x.id,x.title]));
 const workouts=items=>items.map(x=>{
   const session=rows.get(x.sessionId),i=session?.items.find(i=>i.id===x.itemId);
   if(!i)return '';
   const raw=i.actualSetDetails||[];
   const details=raw.slice(0,3).map(a=>[setsText([a])+(a.reps!=null&&a.seconds==null?' 次':''),a.loadKg!=null&&(LOAD_BASES[a.loadBasis]||'口径未记'),FEELINGS[a.feeling]].filter(Boolean).join(' · '));
   const amount=details.length?details.join(' / ')+(raw.length>3?' …':''):[i.actualSets&&i.actualSets+' 组',i.actualReps&&i.actualReps+' 次',i.actualLoadKg!=null&&i.actualLoadKg+' kg（口径未记）',i.actualMinutes&&i.actualMinutes+' 分钟'].filter(Boolean).join(' · ')||'用量未记';
   return '<section class="local-match"><small>'+esc(shortDate(x.date))+'</small><b>'+esc(x.name)+'</b><p>'+esc(amount)+'</p>'+
     (i.feedback?'<p>动作反馈 · '+clip(i.feedback)+'</p>':'')+(session.feedback?'<p>本场感受 · '+clip(session.feedback)+'</p>':'')+
     link('data-session',x.sessionId,'原训练')+'</section>';
 });
 const single=r.untried&&r.sources.length===1?r.sources[0]:null;
 const selected=r.sources.map(x=>{
   const names=!single&&x.remaining?.length?'<strong>'+esc(x.remaining.join('、'))+'</strong>':'';
   const status=r.untried?(x.linked?'同一收藏的其他动作有记录':''):(x.linked?'有直接关联':'未找到直接关联的实练');
   return '<div class="cross-source">'+names+link('data-open-knowledge',x.id,home.get(x.id))+(status?'<small>'+status+'</small>':'')+'</div>';
 });
 const topics=r.topics.map(id=>link('data-quick-topic',id,s.specialties.find(x=>x.id===id)?.name));
 const feedback=r.notes.map(x=>{
  const v=s.sourceFeedback.find(t=>t.id===x.id);
  return '<section class="local-match"><small>'+esc(x.date)+' · '+esc(PRACTICE_STATUS[v.practice])+'</small><p>'+clip([v.practiced,v.note].filter(Boolean).join(' · '))+'</p>'+link('data-feedback-open',v.knowledgeId,'原反馈')+'</section>';
 });
 const episode=r.episodes.map(id=>{
  const e=s.experiences.find(x=>x.id===id);
  return '<section class="local-match">'+link('data-memory',id,e.title)+(e.later?'<p>后来自述 · '+clip(e.later)+'</p>':'')+'</section>';
 });
 const showNotes=/反馈|感受|后来|情况/.test(q.question||q.phrase);
 const comment=group('本人反馈',feedback)+group('个人经历',episode);
 const answer=single?(single.remaining?.length?esc(single.remaining.join('、')):'这条收藏')+'还没有对应的实练记录。':
   r.untried?(r.sources.length?r.sources.length+' 条收藏还有内容未见实练记录。':'没有找到符合条件的收藏。'):
   r.sessions?'有 '+r.sessions+' 场实练直接关联到这些资料或专项。':'没有找到直接关联的实练。';
 return '<section class="local-matches cross-answers"><small>'+esc(r.period)+' · 本机回查</small><strong>'+answer+'</strong>'+
    (showNotes?comment:'')+group('对应实练',workouts(r.done),!r.untried)+group('专项',topics)+(single?selected[0]:group('相关收藏',selected,r.untried||!r.sessions&&selected.length<5))+
    (showNotes?'':comment)+group('同名或相关动作，未确认来源',workouts(r.other),false)+
    ((!comment&&showNotes)?'<small>没有单独保存的实践反馈或关联经历。</small>':'')+
    (r.untried?'':'<small>只按你确认的来源计数，不能据此判断训练效果。</small>')+'</section>';
}
export function questionExamples(s){
 const t=s.specialties?.find(x=>x.name.length<=16),c=s.knowledge?.some(x=>x.trialIdeas?.length);
 const choices=[s.sessions?.length?'我最近练过什么？':'最近收藏了什么？',t?'我的'+t.name+'清单有哪些？':c?'我收藏的动作哪些试过？':'我最近练过什么？',
   s.experiences?.length?'我之前的个人经历有哪些？':'我收藏的动作哪些试过？'];
 return '<div class="assistant-welcome ask-welcome"><span class="ask-logo">'+icon('spark')+'</span><h2>想回看什么？</h2>'+
  '<div class="ask-shortcuts">'+[...new Set(choices)].map(q=>'<button type="button" data-card-question="'+esc(q)+'">'+esc(q)+icon('arrow')+'</button>').join('')+'</div></div>';
}
