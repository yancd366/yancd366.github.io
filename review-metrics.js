import {practiceSource} from './practice-source.js';
// Compute from explicit choices only. Opening a page does not add to the tally.
import {esc} from './ui.js';
import {calendarDay} from './experiences.js';
import {recordedActivityId} from './training-identity.js';
export const issues={source:'拿不到原材料',lookup:'没查到已有记录',model:'理解或提取有误',write:'保存漏项或截断',friction:'操作太多'};
export function issueField(i,selected){
  return '<label>遇到的问题（选填）<select name="issue'+i+'"><option value="">没有标记</option>'+
    Object.entries(issues).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>';
}
export function reviewMetrics(s,owner,month,now=new Date()){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('请选择统计月份。');
  const inMonth=t=>!!t&&Date.parse(t)<=+now&&calendarDay(new Date(t)).startsWith(month);
  const decisions=(s.reviewDecisions||[]).filter(x=>x.owner===owner&&inMonth(x.at));
  const dailyIssues=(s.corrections||[]).filter(x=>inMonth(x.createdAt));
  const count=keys=>Object.fromEntries(keys.map(k=>[k,decisions.filter(x=>x.issue===k).length+dailyIssues.filter(x=>x.kind===k).length]));
  const r={month,decisions:decisions.length,dailyIssues:dailyIssues.length,edited:decisions.filter(x=>x.editText||x.renamed).length,
    issues:count(Object.keys(issues)),reading:0,unmarked:0,intended:0,retrieved:0,tried:0,again:0,unrelated:0};
  const training=(s.sessions||[]).filter(x=>Date.parse(x.endedAt)<=+now)
    .sort((a,b)=>Date.parse(a.endedAt)-Date.parse(b.endedAt));
  const source=practiceSource(s),attempts=new Map(),latest=new Map();
  for(const x of training)for(const i of x.items){
    if(i.status!=='completed')continue;
    const a=recordedActivityId(i);
    if(a)latest.set(a,Date.parse(x.endedAt));
    const ref=source(x,i);if(!ref?.ideaId)continue;
    const key=JSON.stringify([ref.knowledgeId,ref.ideaId]);
    if(!attempts.has(key))attempts.set(key,{first:Date.parse(x.endedAt),activity:a});
  }
  for(const k of s.knowledge||[]){
    const ideas=k.trialIdeas||[];
    if(inMonth(k.createdAt)&&!ideas.length)r.unmarked++;
    const kept=ideas.filter(x=>inMonth(x.intendedAt||x.createdAt));
    for(const i of ideas)if(inMonth(i.unrelatedAt))r.unrelated++;
    const intended=kept.filter(i=>i.pickedAt||i.activityId&&(i.status!=='reference'||i.intendedAt)||attempts.has(JSON.stringify([k.id,i.id])));
    if(kept.length&&!intended.length&&kept.every(i=>i.status==='reference'))r.reading++;
    else if(kept.length&&!intended.length)r.unmarked++;
    if(!intended.length)continue;
    r.intended++;
    const tried=intended.map(x=>attempts.get(JSON.stringify([k.id,x.id]))).filter(Boolean);
    if(tried.length||intended.some(x=>x.pickedAt&&Date.parse(x.pickedAt)<=+now))r.retrieved++;
    if(tried.length)r.tried++;
    if(tried.some(x=>x.activity&&latest.get(x.activity)>x.first))r.again++;
  }
  return r;
}
export function metricDetails(state,owner){
  const now=new Date();
  const prev=calendarDay(new Date(now.getFullYear(),now.getMonth(),0)).slice(0,7);
  return '<details class="review-metrics"><summary>收藏使用与纠错统计</summary>'+
    '<label>月份<input type="month" data-stats-month max="'+calendarDay(now).slice(0,7)+'" value="'+prev+'"></label>'+
    '<div data-stats>'+metricsHTML(reviewMetrics(state,owner,prev,now))+'</div></details>';
}
export function metricsHTML(r){
  const rows=[['留了动作想试',r.intended],['训练时选中',r.retrieved],['完成试用',r.tried],['后来再练',r.again]];
  return '<div class="stat-grid">'+rows.map(([k,n])=>'<div>'+esc(k)+'<strong>'+n+'</strong></div>').join('')+
    '</div><p>按当月新增用途的收藏去重，跟踪到今天。选中指点过本次试用，再练指之后另一场完成同一动作。未记录的回看无法统计。</p>'+
    '<p>只作参考 '+r.reading+' 条 · 未明确试用 '+r.unmarked+' 条 · 当月标记无关 '+r.unrelated+' 项</p>'+
    '<p>当月处理 '+r.decisions+' 项 · 手改 '+r.edited+' 项 · 日常纠错 '+r.dailyIssues+' 条</p>'+
    '<ul>'+Object.entries(issues).map(([k,v])=>'<li>'+esc(v)+' · '+r.issues[k]+'</li>').join('')+'</ul>'+
    '<p>只统计明确标记的问题。手改按修改名称或待学文字的建议计，重复操作只计一项。</p>';
}
