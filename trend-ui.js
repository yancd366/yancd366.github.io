import {phases,equipmentLabels} from './catalog.js';
import {LOAD_BASES} from './training.js';
import {showFormError} from './form-layout.js';
import {esc,icon} from './ui.js';
import {trendReport,trendMatches,trendTerm,comparable,setConditions} from './progress-trends.js';

const date=t=>new Date(t).toLocaleDateString('zh-CN',{year:'numeric',month:'numeric',day:'numeric'});
const round=n=>Math.round(n*10)/10;
const duration=r=>r.sessions===r.unreported?'时长未记':round(r.minutes)+' 分钟'+(r.unreported?' · 另 '+r.unreported+' 场时长未记':'');
function lineLabel(line){
  const weight=line.measure==='weight';
  const fixed=weight?line.fixed+' '+line.unit:line.fixed!=null?line.fixed+' kg':'未填重量';
  const unit=weight?'kg':line.unit;
  const first=line.points[0],last=line.points.at(-1);
  const diff=line.delta==null?'仅一场':line.delta===0?'持平':(line.delta>0?'+':'')+line.delta+' '+unit;
  const values=first.best+' '+unit+(line.delta==null?'':' → '+last.best+' '+unit);
  const metric=weight?line.op==='min'?'最低辅助重量':'最高重量':'单组最高';
  return {unit,values,metric,fixed,diff,range:date(first.at)+(line.delta==null?'':' 至 '+date(last.at))};
}
function lineHTML(line,open=false){
  const l=lineLabel(line);
  const list=line.points.map(p=>'<button type="button" class="trend-point" data-session="'+esc(p.id)+'"><span>'+esc(date(p.at))+
    '</span><span>'+p.count+' 组</span><b>'+p.best+' '+l.unit+'</b>'+icon('arrow')+'</button>');
  return '<details class="trend-line" '+(open?'open':'')+'><summary><small>'+esc(line.conditions)+'</small>'+
    '<b>'+esc(l.fixed)+' · '+l.values+'</b><small>'+l.metric+' · '+line.points.length+' 场 · '+l.diff+'</small></summary>'+
    '<p>每场只取上述条件内的'+l.metric+'。点日期核对原记录。</p>'+list.reverse().join('')+'</details>';
}
const premier=e=>e.series[0]?.delta!=null?e.series[0]:e.loads[0]?.delta!=null?e.loads[0]:null;
function summary(e){
  const line=premier(e);
  if(!line)return '<small>缺少两场相同条件的明细</small>';
  const l=lineLabel(line);
  return '<small>'+esc(line.conditions)+'</small><span>'+l.fixed+' · '+l.values+'</span><small>'+l.metric+' · '+line.points.length+' 场 · '+l.range+'</small>';
}
const metrics=r=>'<div class="trend-metrics"><strong>'+r.sessions+' 场 · '+r.days+' 天</strong><small>'+duration(r)+' · '+r.groups+' 组明细</small></div>';
export function trendReply(s,text,at){
  if(!at)return '';
  const r=trendReport(s,text,new Date(at)),q=trendTerm(r.rest),hits=trendMatches(r,q);
  return '<div class="local-matches trend-reply"><small>'+esc(r.label)+'</small>'+(q?'':metrics(r))+
    hits.slice(0,2).map(e=>'<section class="local-match"><strong>'+esc(e.name)+' · '+e.sessions+' 场</strong>'+summary(e)+
      '<button type="button" class="text-button" data-trend-key="'+esc(e.key)+'" data-trend-query="'+esc(text)+'" data-trend-at="'+esc(at)+'">核对条件与原记录</button></section>').join('')+
    (hits.length?'<small>只反映记录值的变化。器械按动作资料分组，实际设备可能不同。</small>':'<p>没有匹配的已完成动作。</p>')+
    '<button type="button" class="text-button" data-action="trends">全部训练趋势</button></div>';
}

const ranges=['最近30天','最近90天','最近半年','今年','去年','全部'];
function dialog(show,title,id,html,label,next){
  show(title,'<form class="review-sheet trends" id="'+id+'">'+html+
    '<button class="primary full" type="submit">'+label+'</button></form>');
  const form=document.querySelector('#sheet form');
  form.onsubmit=event=>{event.preventDefault();event.stopPropagation();if(form.isConnected)next();};
  return form;
}
export function createTrendUI({getState,showModal,commit,render}){
  function verify(row,back){
    const s=getState(),set=s.sessions.find(x=>x.id===row.id)?.items.find(i=>i.id===row.itemId)?.actualSetDetails?.[row.index];
    if(!set)return back();
    const select=(name,title,dict,value)=>'<label>'+title+'<select name="'+name+'">'+Object.entries(dict).map(([k,v])=>
      '<option value="'+esc(k)+'" '+(value===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
    const form=dialog(showModal,'核对这一组','trend-check',
      '<strong>'+esc(date(row.at)+' · '+row.name+' · 第 '+row.number+' 组')+'</strong><p>'+esc(row.text)+'</p>'+
      select('phase','组次用途',{'':'未记',...phases},set.phase||'')+
      select('side','侧别',{'':'未记',unilateral:'单侧',bilateral:'双侧'},set.side||'')+
      (set.loadKg==null?'':select('basis','重量口径',LOAD_BASES,set.loadBasis||'unknown'))+
      select('equipment','器械',{'':'按原动作资料 · '+row.equipment,none:'确认无器械',...equipmentLabels},set.recordedEquipment||'')+
      '<p>只修改这组的条件。记不清时保留未知，次数与重量保持原值。</p>'+
      '<button type="button" class="text-button" data-session="'+esc(row.id)+'">核对原训练</button>',
      '确认这组条件',()=>{
        try{
          if(getState()!==s)throw Error('训练数据有更新，请重新打开。');
          const values=Object.fromEntries(new FormData(form));
          if(commit(state=>setConditions(state,{...row,...values,before:JSON.stringify(set)}))){render();back();}
        }catch(error){showFormError(form,error.message);}
      });
  }

  function index(phrase='最近90天',search=''){
    const s=getState();
    const form=dialog(showModal,'训练趋势','trend-index',
      '<div class="trend-options"><label>统计范围<select name="period">'+ranges.map(x=>'<option '+(phrase===x?'selected':'')+'>'+x+'</option>').join('')+
      '</select></label><label>查找动作<input type="search" name="query" value="'+esc(search)+'" placeholder="动作或别名"></label></div>'+
      '<div data-trend-report></div><div data-trend-hits></div>','返回记录',()=>document.querySelector('#sheet').close());
    let r;
    const {period,query}=form.elements;
    function filter(){
      const hits=trendMatches(r,query.value);
      const list=hits.map(e=>'<button class="trend-tile" type="button" data-trend-tile="'+esc(e.key)+'">'+
        '<strong>'+esc(e.name)+' · '+e.sessions+' 场</strong>'+summary(e)+
        (e.activityId?'':'<small>临时动作 · 最近 '+esc(date(e.latest))+'</small>')+
        (e.gaps.length?'<small>'+e.gaps.length+' 项仅看原值</small>':'')+icon('arrow')+'</button>');
      const box=form.querySelector('[data-trend-hits]');
      box.innerHTML=list.length?list.join(''):'<p>没有匹配的实练动作。跟练时长按整场计入，未拆成动作。</p>';
      for(const el of box.querySelectorAll('button'))el.onclick=()=>detail(el.dataset.trendTile,period.value,new Date(),query.value);
    }
    function refresh(){
      r=trendReport(s,period.value);
      const history=r.periods.map(p=>'<div class="trend-month"><span>'+p.month+'</span><span>'+p.sessions+' 场 · '+duration(p)+'</span></div>');
      form.querySelector('[data-trend-report]').innerHTML=metrics(r)+'<small>全部训练 · '+esc(r.label)+'</small>'+
        (history.length?'<details><summary>按月核对 · '+r.exercises.filter(comparable).length+' 个动作有对照</summary>'+
        history.join('')+'<p>按结束日期归到有记录的月份，首尾月可能不完整。每场时长只加一次。搜索只筛选下方动作。</p></details>':'');
      filter();
    }
    period.onchange=refresh;query.oninput=filter;refresh();
  }
  function detail(key,phrase='最近90天',now=new Date(),search=''){
    const r=trendReport(getState(),phrase,now),e=r.exercises.find(x=>x.key===key);
    if(!e)return index();
    const gaps=e.gaps.map(g=>'<button type="button" class="trend-gap" data-session="'+esc(g.id)+'"><small>'+esc(date(g.at)+' · '+g.reason)+
      '</small><span>'+esc(g.text)+'</span></button>').join('');
    const hasWeights=e.loads.length>0;
    const form=dialog(showModal,'核对训练变化','trend-detail',
      '<div class="trend-title"><strong>'+esc(e.name)+'</strong><small>'+esc(r.label)+' · '+e.sessions+' 场 · '+e.groups+' 组明细</small></div>'+
      (hasWeights?'<label>对比方式<select name="measure"><option value="quantity">看同重量下的次数或时间</option><option value="weight">看同次数或时间下的重量</option></select></label>':'')+
      '<div data-trend-lines></div>'+
      (gaps?'<details class="trend-gaps" '+(!e.series.length?'open':'')+'><summary>只看原值 · '+e.gaps.length+' 项</summary>'+gaps+'</details>':'')+
      (e.details.length?'<details class="trend-verify"><summary>补记或更正每组条件</summary>'+e.details.map((d,n)=>
        '<button type="button" class="trend-gap" data-verify="'+n+'"><small>'+esc(date(d.at)+' · 第 '+d.number+' 组 · '+d.current)+'</small><span>'+esc(d.text)+'</span></button>').reverse().join('')+'</details>':'')+
      '<p>仅比较记录值。组次用途、侧别、器械和重量口径分别统计。器械取自本人补记或当次动作资料，无法确认是否同一台设备。未知时保留缺口，不能据此判断进步或效果。</p>',
      '查看全部趋势',()=>index(ranges.includes(phrase)?phrase:'最近90天',search));
    form.querySelectorAll('[data-verify]').forEach(btn=>btn.onclick=()=>verify(e.details[Number(btn.dataset.verify)],()=>detail(key,phrase,now,search)));
    const picker=form.elements.measure;
    function draw(){
      const lines=picker?.value==='weight'?e.loads:e.series;
      const pairs=lines.filter(x=>x.delta!=null),single=lines.filter(x=>x.delta==null);
      form.querySelector('[data-trend-lines]').innerHTML=
        (pairs.length?pairs.map((x,i)=>lineHTML(x,i===0)).join(''):'<p>没有两场可对照的明细，暂时只能核对原值。</p>')+
        (single.length?'<details><summary>仅一场 · '+single.length+' 种条件</summary>'+single.map(x=>lineHTML(x)).join('')+'</details>':'');
    }
    if(picker)picker.onchange=draw;
    if(picker&&e.series[0]?.delta==null&&e.loads[0]?.delta!=null)picker.value='weight';
    draw();
  }
  return {index,detail};
}
