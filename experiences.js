// A link is a weak reference, never a copy of a workout or a deleted private note.
// Resolve against the current partition on every read, including saved assistant replies.
import {uid} from './domain.js';
import {activityById} from './catalog.js';
export const calendarDay=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dayOK=d=>typeof d==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(d)&&calendarDay(new Date(d+'T12:00'))===d;
const idOK=v=>typeof v==='string'&&/^[-_a-zA-Z0-9:.]{1,150}$/.test(v);
const refOK=v=>{
  if(typeof v!=='string')return false;
  const [kind,...ids]=v.split('/');
  return ids.every(idOK)&&(kind==='sessions'?ids.length===2:ids.length===1&&['knowledge','sourceFeedback','observations'].includes(kind));
};
export function validateExperiences(entries){
  if(!Array.isArray(entries)||entries.length>10000)throw Error('个人经历格式无效。');
  const seen=new Set();
  for(const e of entries){
    if(!idOK(e?.id)||seen.has(e.id)||!dayOK(e.start)||!dayOK(e.end)||e.start>e.end||
      ![e.createdAt,e.updatedAt].every(x=>typeof x==='string'&&Number.isFinite(Date.parse(x)))||
      ![e.title,e.story,e.advice,e.later].every(x=>typeof x==='string'&&x.length<=3000)||
      !e.title.trim()||e.title.length>80||!Array.isArray(e.refs)||e.refs.length>250||
      !e.refs.every(refOK)||new Set(e.refs).size!==e.refs.length)throw Error('个人经历的标题、日期或关联格式无效。');
    seen.add(e.id);
  }
}
export function experienceRows(s){
  const rows=[];
  function add(kind,id,stamp,label,text,itemId=null){
    const key=[kind,id,...(itemId?[itemId]:[])].join('/');
    const date=dayOK(stamp)?stamp:calendarDay(new Date(stamp));
    if(refOK(key)&&stamp&&dayOK(date)&&text)rows.push({key,kind,id,itemId,label,text,date});
  }
  for(const x of s.sessions||[])for(const i of x.items)if(i.status==='completed'&&i.id){
    const name=i.activitySnapshot?.name||activityById(i.activityId)?.name||i.customName||'未命名动作';
    add('sessions',x.id,x.endedAt,'实练',name,i.id);
  }
  for(const x of s.knowledge||[])add('knowledge',x.id,x.createdAt,'收藏资料',x.title||'未命名收藏');
  for(const x of s.observations||[])add('observations',x.id,x.createdAt,'身体随记',x.text);
  for(const x of s.sourceFeedback||[])add('sourceFeedback',x.id,x.date,'自述反馈',[x.practiced,x.note].filter(Boolean).join(' · '));
  return rows.sort((a,b)=>a.date.localeCompare(b.date));
}
export function experienceDetail(s,e,rows=experienceRows(s)){
  const keys=new Set(e.refs),within=r=>r.date>=e.start&&r.date<=e.end;
  const linked=rows.filter(r=>keys.has(r.key)&&within(r));
  const live=new Set(linked.map(x=>x.key));
  return {linked,missing:e.refs.filter(k=>!live.has(k)),nearby:rows.filter(r=>!keys.has(r.key)&&within(r))};
}
export function saveExperience(s,input,now=new Date()){
  const prev=input.id?s.experiences?.find(e=>e.id===input.id):null;
  if(input.id&&!prev)throw Error('找不到这段经历，请重新打开。');
  const clean=x=>String(x||'').trim(),stamp=now.toISOString();
  const e={id:prev?.id||uid(),title:clean(input.title),start:input.start,end:input.end||input.start,
    story:clean(input.story),advice:clean(input.advice),later:clean(input.later),
    refs:[...(input.refs||[])],createdAt:prev?.createdAt||stamp,updatedAt:stamp};
  if(!dayOK(e.start)||!dayOK(e.end)||e.start>e.end||e.end>calendarDay(now))throw Error('请核对起止日期，仅能记录已经发生的经历。');
  if(!e.story&&!e.advice&&!e.later&&!e.refs.length)throw Error('写一点回忆，或勾选至少一条来源。');
  validateExperiences([e]);
  if(experienceDetail(s,e).missing.length)throw Error('选择的来源已变化或不在日期内，请重新核对。');
  if(!prev&&(s.experiences?.length||0)>=10000)throw Error('已达个人经历数量上限。');
  if(prev)Object.assign(prev,e);else (s.experiences??=[]).push(e);
  return e;
}
const fold=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'')
  .replace(/(腰|腿|肩|背|膝|颈|肘|腕|髋|踝)(?:部|盖)?(?:疼痛|痛|疼|不舒服)/g,'$1疼')
  .replace(/抱石|爬岩/g,'攀岩');
export function findExperiences(s,{rest,start,end}){
  if(start>=end||!s.experiences?.length)return [];
  const q=fold(rest);
  const part=q.match(/(?:腰|腿|肩|背|膝|颈|肘|腕|髋|踝)疼/)?.[0];
  const term=part||q.replace(/那一?阵子?|那一?段时间|那次|那会儿?|当时|上次|情况|做了什么|做过什么|练了什么|有哪些|还记得|怎么回事|怎么了|自己的|之前|以前|后来|当初|原来|最近|怎么样|感觉|当时|有关|相关|别人|给过|建议|经过|个人|经历|回忆|一起|回顾|回看|看看|帮我|想查|记得|查询|随记|记录|感受|什么|时候|哪些|怎么|怎样|有没有|我|查|的|呢|吗|了|时|过|和/g,'');
  const first=calendarDay(new Date(start)),last=calendarDay(new Date(end-1));
  const rows=experienceRows(s);
  return s.experiences.filter(e=>{
    if(e.end<first||e.start>last)return false;
    if(!term)return true;
    const d=experienceDetail(s,e,rows);
    return [e.title,e.story,e.advice,e.later,...d.linked.map(x=>x.text)].some(t=>{
      const value=fold(t);
      return value.includes(term)||(!part&&value.length>=2&&term.includes(value));
    });
  }).sort((a,b)=>b.end.localeCompare(a.end)||b.updatedAt.localeCompare(a.updatedAt));
}
