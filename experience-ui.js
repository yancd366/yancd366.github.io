import {esc,icon} from './ui.js';
import {calendarDay,experienceRows,experienceDetail,findExperiences,saveExperience} from './experiences.js';
import {historyPeriod} from './history-query.js';
import {showFormError} from './form-layout.js';

const span=e=>e.start+(e.start===e.end?'':' 至 '+e.end);
const action=(key,label)=>'<button type="button" class="text-button" '+key+'>'+esc(label)+'</button>';
function rowHTML(r,clip=false){
  const text=esc(clip&&r.text.length>90?r.text.slice(0,90)+'…':r.text);
  const attr=r.kind==='sessions'?'data-session':r.kind==='knowledge'?'data-open-knowledge':'';
  const label=r.kind==='sessions'?'训练详情':'原收藏';
  return '<div class="memory-row"><small>'+esc(r.date+' · '+r.label)+'</small><p>'+text+'</p>'+
    (!clip&&attr?action(attr+'="'+esc(r.id)+'"',label):'')+'</div>';
}
function content(s,e,compact=false,rows=experienceRows(s)){
  const {linked,missing}=experienceDetail(s,e,rows);
  const quote=(name,value)=>value?'<p><b>'+name+'</b> · '+esc(compact&&value.length>130?value.slice(0,130)+'…':value)+'</p>':'';
  const extra=compact&&linked.length>4?'<small>另有 '+(linked.length-4)+' 项关联</small>':'';
  return '<strong>'+esc(e.title)+'</strong><small>'+esc(span(e))+'</small>'+
    quote('我的原话',e.story)+quote('收到的建议',e.advice)+
    (compact?linked.slice(0,4):linked).map(r=>rowHTML(r,compact)).join('')+extra+
    (missing.length?'<p>'+missing.length+' 项原记录已变化或移除，未计入。</p>':'')+
    (!linked.some(x=>x.kind==='sessions')?'<p>没有已关联的实练记录。</p>':'')+
    quote('后来感觉',e.later)+'<small>按本人记录回顾，无法据此判断是哪项起了作用。</small>';
}
export function memoryReply(s,query,at){
  if(!at)return '';
  const found=findExperiences(s,historyPeriod(query,new Date(at)));
  const rows=experienceRows(s);
  return '<div class="local-matches memory-reply">'+(found.length?found.slice(0,3).map(e=>
    '<section class="local-match">'+content(s,e,true,rows)+action('data-memory="'+esc(e.id)+'"','看经历和来源')+'</section>').join(''):
    '<p>没有匹配的个人经历。可以先回看训练记录，再补记一段经历。</p>')+
    action('data-action="memories"',found.length>3?'全部经历 · 匹配 '+found.length+' 段':'我的经历')+'</div>';
}
export function createExperienceUI({getState,commit,showModal,render,toast}){
  function display(title,key,html,button,submit){
    showModal(title,'<form id="'+key+'" class="review-sheet memory-sheet">'+html+
      '<button type="submit" class="primary full">'+esc(button)+'</button></form>');
    const form=document.querySelector('#sheet form');
    form.addEventListener('submit',event=>{
      event.preventDefault();event.stopPropagation();
      if(!form.isConnected)return;
      try{submit(new FormData(form));}catch(e){showFormError(form,e.message);}
    });
    return form;
  }
  function index(){
    const items=[...(getState().experiences||[])].sort((a,b)=>b.end.localeCompare(a.end));
    const tiles=items.map(e=>'<button type="button" class="topic-tile" data-memory="'+esc(e.id)+'"><strong>'+esc(e.title)+
      '</strong><small>'+esc(span(e))+'</small>'+icon('arrow')+'</button>');
    const form=display('个人经历','memory-index',tiles.length?
      '<label>查找经历<input type="search" name="search" placeholder="试试 腰疼 或 三个月前"></label>'+tiles.join('')+'<p hidden>没有匹配的经历。</p>':
      '<div class="review-hero"><small>连起几天的记录</small><h3>后来感觉怎么样？</h3><p>写下当时的原话、别人的建议，勾选实际做过的动作。以后能从助手回查。</p></div>',
      '记一段经历',()=>edit());
    if(tiles.length)form.elements.search.oninput=()=>{
      const hits=new Set(findExperiences(getState(),historyPeriod(form.elements.search.value)).map(x=>x.id));
      for(const b of form.querySelectorAll('[data-memory]'))b.hidden=!hits.has(b.dataset.memory);
      form.querySelector('p').hidden=hits.size>0;
    };
  }
  function detail(id){
    const s=getState(),e=s.experiences.find(x=>x.id===id);
    if(!e)return index();
    const {nearby}=experienceDetail(s,e);
    const more=nearby.length?'<details><summary>同期未关联 · '+nearby.length+' 项</summary><p>仅日期相近，编辑时可以勾选。</p>'+
      nearby.map(r=>rowHTML(r,true)).join('')+'</details>':'';
    const form=display('经历与来源','memory-detail',content(s,e)+more+'<div class="review-tools">'+
      action('data-action="memories"','全部经历')+action('data-delete-memory','删除经历')+'</div>',
      '编辑与关联记录',()=>edit(e));
    form.querySelector('[data-delete-memory]').onclick=()=>{
      display('删除这段经历？','memory-delete','<p>将删除「'+esc(e.title)+'」的文字和关联。原训练、收藏和随记保留。</p>','确认删除',()=>{
        if(s!==getState())throw Error('经历有更新，请重新打开。');
        if(commit(x=>{x.experiences=x.experiences.filter(y=>y.id!==id);})){render();index();}
      });
    };
  }
  function edit(e={}){
    const s=getState(),today=calendarDay(new Date()),rows=experienceRows(s);
    const day=(label,name,value)=>'<label>'+label+'<input type="date" name="'+name+'" value="'+esc(value)+'" max="'+today+'" required></label>';
    const field=(label,name,hint)=>'<label>'+label+'<textarea rows="2" maxlength="3000" name="'+name+'" placeholder="'+hint+'">'+esc(e[name])+'</textarea></label>';
    const form=display(e.id?'编辑经历':'记一段经历','memory-edit',
      '<label>标题<input name="title" required maxlength="80" placeholder="例如 上次腰疼那一周" value="'+esc(e.title)+'"></label>'+
      '<div class="memory-dates">'+day('开始','start',e.start||today)+day('结束','end',e.end||today)+'</div>'+
      field('我的原话','story','当时发生了什么？')+
      '<details data-memory-picker><summary></summary><p>只关联勾选的记录。取消勾选可解除关联。</p><div data-rows></div></details>'+
      '<div data-memory-changed></div>'+field('收到的建议','advice','谁提了什么建议？可不填')+field('后来感觉','later','按自己的感受写，可稍后补记'),
      '保存经历',f=>{
        if(getState()!==s)throw Error('原记录有更新，请重新打开核对。');
        let saved;
        if(commit(x=>{saved=saveExperience(x,{...Object.fromEntries(f),id:e.id,refs:f.getAll('refs')});})){
          render();detail(saved.id);toast('经历已保存，训练记录未改变。');
        }
      });
    const picked=new Set(e.refs||[]),box=form.querySelector('[data-rows]'),{start,end}=form.elements;
    function list(){
      const filtered=rows.filter(r=>r.date>=start.value&&r.date<=end.value);
      const active=new Set(filtered.map(r=>r.key));
      const old=[...picked].filter(k=>!active.has(k));
      form.querySelector('summary').textContent='关联记录 · 已选 '+(picked.size-old.length)+' / '+filtered.length;
      form.querySelector('[data-memory-changed]').innerHTML=old.length?'<label class="review-check"><input type="checkbox" required>确认解除 '+old.length+' 项日期不符或已移除的关联</label>':'';
      box.innerHTML=
        (filtered.length?filtered.map(r=>'<label class="review-check"><input type="checkbox" name="refs" value="'+esc(r.key)+'" '+
        (picked.has(r.key)?'checked':'')+'><span><small>'+esc(r.date+' · '+r.label)+'</small>'+esc(r.text)+'</span></label>').join(''):
        '<p>这段时间没有可关联的记录。可单独保存文字。</p>');
    }
    box.onchange=event=>{
      const x=event.target;
      if(x.checked)picked.add(x.value);else picked.delete(x.value);
      form.querySelector('summary').textContent='关联记录 · 已选 '+box.querySelectorAll(':checked').length+' / '+box.querySelectorAll('input').length;
    };
    start.oninput=end.oninput=list;list();
  }
  return {index,detail};
}
