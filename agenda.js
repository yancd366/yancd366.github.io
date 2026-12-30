// The home screen is a projection. Opening the app never picks a plan or records a session.
import {icon,esc,dateText} from './ui.js';
import {currentList,suggestTopics} from './specialties.js';
import {topicIdentities} from './topic-evidence.js';
import {sceneDay} from './movement-scenes.js';
import {activityById} from './catalog.js';
import {cleanKnowledgeTitle} from './knowledge-presentation.js';

const valid=x=>Number.isFinite(Date.parse(x))?Date.parse(x):-1;
const ordered=(rows,stamp)=>[...rows].sort((a,b)=>valid(stamp(b))-valid(stamp(a)));
const glyph=(name,cls='')=>'<span class="agenda-glyph '+cls+'">'+icon(name)+'</span>';
export function currentWeek(s,now=new Date()){
  const first=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const rows=(s.sessions||[]).filter(x=>valid(x.endedAt)>=+first&&valid(x.endedAt)<=+now&&x.items?.some(i=>i.status==='completed'));
  const days=Array.from('一二三四五六日',(label,n)=>({label,today:(now.getDay()+6)%7===n,
    done:rows.some(x=>(new Date(x.endedAt).getDay()+6)%7===n)}));
  const missing=rows.filter(x=>x.actualMinutes==null).length;
  return {count:rows.length,days,missing,minutes:rows.length===missing?null:Math.round(rows.reduce((n,x)=>n+(x.actualMinutes||0),0)*10)/10};
}
export function agendaTitle(now=new Date()){
  return '<div class="agenda-title"><h1>今天</h1><span>'+now.toLocaleDateString('zh-CN',{month:'long',day:'numeric'})+'　周'+'日一二三四五六'[now.getDay()]+'</span></div>';
}
export function agendaStart(s,now=new Date()){
  const w=currentWeek(s,now);
  const tally=w.count?w.count+' 次'+(w.minutes!=null?' · '+w.minutes+' 分钟':''):'还没有记录';
  const known=w.missing?'<small>'+w.missing+' 次时长未记</small>':'';
  const days=w.days.map(d=>'<span class="'+(d.today?'now ':'')+(d.done?'logged':'')+'" aria-label="周'+d.label+(d.done?'有实练':'无记录')+'">'+d.label+'<i>'+(d.done?icon('check'):'')+'</i></span>').join('');
  return '<section class="agenda-start"><button type="button" class="agenda-week" data-nav="records">'+
    '<span><small>本周已练</small><strong>'+tally+'</strong>'+known+'</span><span class="agenda-days">'+days+'</span></button>'+
    '<div class="free-entry"><button class="free-entry-start" data-action="free-start">开始自由训练<span class="free-entry-icon">'+icon('strength')+'</span></button></div></section>';
}
function item(attr,name,hint,logo,action=''){
  return '<button type="button" class="agenda-row" '+attr+'>'+glyph(logo)+'<span class="agenda-copy"><b>'+esc(name)+'</b>'+
    (hint?'<small>'+esc(hint)+'</small>':'')+'</span>'+(action?'<em>'+esc(action)+'</em>':icon('chevron'))+'</button>';
}
export function latestCue(s){
  const recent=ordered(s.knowledge||[],k=>k.createdAt).filter(k=>k.status==='inbox'&&!k.linkOnly&&!k.independentTopics?.length);
  if(!s.specialties?.length||!recent.length)return recent.length?{k:recent[0]}:null;
  const resolve=topicIdentities(s);
  for(const k of recent.slice(0,16)){
    const t=suggestTopics(s,k.id,resolve)[0];
    if(t&&!s.specialties.some(x=>x.sources.some(v=>v.knowledgeId===k.id)))return {k,t};
  }
  return recent.length?{k:recent[0]}:null;
}
export function agendaLinks(s,{trial=false}={},now=new Date()){
  const recent=ordered(s.sessions||[],x=>x.endedAt).find(x=>valid(x.endedAt)<=+now&&x.items.some(i=>i.status==='completed'));
  const topic=ordered(s.specialties||[],t=>t.updatedAt).find(t=>currentList(t)?.items.length);
  const favorite=ordered(s.savedPlans||[],x=>x.lastUsedAt||x.updatedAt||x.createdAt)[0];
  const tasks=(s.movementScenes||[]).filter(x=>x.enabled).map(x=>sceneDay(s,x.id,now)).filter(Boolean);
  const todo=tasks.find(x=>x.items.some(i=>i.status==='pending'));
  const cue=trial?null:latestCue(s);
  const main=[];
  if(todo)main.push(item('data-scene-open="'+esc(todo.sceneId)+'"',todo.sceneName,'今日清单 · 剩余 '+todo.items.filter(i=>i.status==='pending').length+' 项','clock','继续'));
  if(topic)main.push(item('data-start-list="'+esc(topic.id)+'"',topic.name,'常用清单 · '+currentList(topic).items.length+' 项','crag','开练'));
  main.push(item('data-action="video-log"','记一段跟练','按实际跟练时间记录','play'));
  const tiles=[];
  if(recent){
    const list=recent.items.filter(i=>i.status==='completed');
    const name=recent.planSnapshot?.topicSnapshot?.name||recent.planSnapshot?.sceneName||
      list.slice(0,3).map(i=>i.customName||i.activitySnapshot?.name||activityById(i.activityId)?.name||'训练').join('、');
    tiles.push(item('data-repeat-session="'+esc(recent.id)+'"',name,'上次 · '+dateText(recent.endedAt)+' · '+list.length+' 项','refresh','再练一次'));
  }
  if(favorite)tiles.push(item('data-load-template="'+esc(favorite.id)+'"',favorite.name,'常用方案 · '+favorite.items.length+' 项','records','载入'));
  let pending='';
  if(cue){
    const {k,t}=cue;
    pending='<section class="agenda-group"><h2>待整理</h2>'+item(t?'data-topic-offer="'+esc(k.id)+'"':'data-open-knowledge="'+esc(k.id)+'"',
      cleanKnowledgeTitle(k.title)||'待整理的收藏',t?'和「'+t.name+'」有关':'回看原资料','bookmark',t?'对照':'查看')+'</section>';
  }
  return '<section class="agenda-group"><div class="agenda-head"><h2>常用</h2>'+
    (topic?'<button type="button" data-quick-topic="'+esc(topic.id)+'">管理清单 '+icon('chevron')+'</button>':
      '<button type="button" data-all-specialties>我的专项 '+icon('chevron')+'</button>')+'</div>'+main.join('')+'</section>'+
    pending+(tiles.length?'<section class="agenda-group"><h2>再来一次</h2>'+tiles.join('')+'</section>':'');
}
