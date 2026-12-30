// Split an explicit personal message into independent choices. Never send a
// training note to the media resolver or treat it as an author's transcript.
import {splitSharedText,canonicalCaptureURL,captureEntry,capturePlatforms,saveLinkBookmark} from './knowledge.js';
import {uid} from './domain.js';
import {followURL,buildFollowItem,putFollowItem} from './follow-record.js';
import {followAlongDuration} from './follow-along.js';
import {logToRecords} from './ai.js';
import {saveSourceFeedback} from './source-feedback.js';

const day=now=>[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
const pause=/(?:别|不要|不想|停止|暂停|不用).{0,9}(?:推|跟练|整套)|(?:整套|跟练).{0,5}(?:别|不再|暂停)/;
const feelings=/节奏|太快|太慢|喜欢|吃力|费力|太累|舒服|合适|强度|感受|感觉|反馈/;
const learning=/想(?:要)?(?:学|试|练|再看|研究)|下次.{0,9}(?:试|看|学)|留着学|待学|加入备选/;
const exercise=/(?:跟着练|跟练|跟|照着练|练习|练)\s*(?:了|过)\s*(?:大约|约|差不多|将近)?\s*(\d{1,4})\s*(?:分钟|分(?:钟)?(?!\d)|min\b)/i;
const sameUrl=(a,b)=>Boolean(a&&b)&&canonicalCaptureURL(a)===canonicalCaptureURL(b);
function source(state,url){
  const cap=state.captures.find(c=>sameUrl(c.rawUrl,url));
  return state.knowledge.find(k=>sameUrl(k.url,url)||(!k.url&&k.id===cap?.knowledgeId));
}
function resolveURL(text){
  if((text.match(/https?:\/\//gi)||[]).length!==1)return '';
  try{return followURL(splitSharedText(text).rawUrl);}catch{return '';}
}
export function combinedDraft(state,text,now=new Date(),id=uid()){
  if(typeof text!=='string'||text.length>8000)return null;
  const url=resolveURL(text);
  if(!url)return null;
  const {platform,shareText}=splitSharedText(text);
  const clauses=shareText.split(/[，,。！？;；\n]/).map(x=>x.trim()).filter(Boolean);
  const performed=clauses.filter(x=>exercise.test(x)&&!/没|未|准备|打算|明天|想跟|计划|目标|如果|假如|假设|不要|预计/.test(x));
  const idea=clauses.find(x=>learning.test(x)&&!/不想|不再|不要/.test(x))||'';
  const feeling=clauses.filter(x=>feelings.test(x)&&x!==idea);
  const stopped=clauses.find(x=>pause.test(x));
  if(!performed.length&&!idea&&!stopped&&!(feeling.length&&/我觉得|感觉|太快|太慢/.test(shareText))&&!/跟练了|跟着练了|我跟了|跟完了/.test(shareText))return null;
  const minutes=performed.length===1?Number(performed[0].match(exercise)[1]):null;
  const old=source(state,url),draft=state.draft;
  const date=new Date(now);
  if(shareText.includes('昨天'))date.setDate(date.getDate()-1);
  if(shareText.includes('前天'))date.setDate(date.getDate()-2);
  const joinable=draft?.studioVersion===1&&!draft.pausedForDiscomfort&&!draft.activeTimer&&day(date)===day(now);
  return {id,url,existingId:old?.id||null,title:old?.title?.slice(0,120)||capturePlatforms[platform]+'视频',
    day:day(date),minutes:minutes>0&&minutes<=1440?minutes:null,
    destination:joinable?'join':'separate',planId:joinable?draft.id:null,
    note:(feeling.join('，')||stopped||'').slice(0,2000),nextUse:stopped?'pause':'review',idea:idea.slice(0,500)};
}
function checkDay(date,now){
  const parsed=new Date(date+'T12:00:00');
  if(!Number.isFinite(+parsed)||day(parsed)!==date||date>day(now))throw Error('请核对实际日期。');
}
function makeSource(s,d,title,bookmark,now){
  if(bookmark){
    const {capture,knowledge}=captureEntry({rawUrl:d.url},s,now);
    s.captures.push(capture);s.knowledge.push(knowledge);
    saveLinkBookmark(s,capture.id,now);knowledge.title=title;
    return knowledge;
  }
  // With no bookmark selected, keep just the person's own note and a private
  // reference. Ordinary share packs omit the private fields.
  const prior=s.knowledge.find(k=>sameUrl(k.personalSourceUrl,d.url));
  if(prior)return prior;
  const k={id:uid(),title:'我的笔记 · '+title,text:'个人记录，详见我的实践。',status:'saved',sourceKind:'self',
    personalSourceUrl:d.url,sourceTitle:'我的想法',activityIds:[],claims:[],topics:[],useInPlanning:false,
    createdAt:now.toISOString(),updatedAt:now.toISOString()};
  s.knowledge.push(k);return k;
}
function duplicatePractice(s,d,date){
  const matches=i=>i.status==='completed'&&sameUrl(i.followRecord?.url,d.url);
  return s.sessions.some(row=>day(new Date(row.endedAt))===date&&row.items.some(matches))||
    s.draft?.items.some(matches);
}
export function applyCombined(state,d,pick,now=new Date()){
  if(['bookmark','practice','feedback','learn','repeat'].some(k=>pick[k]!=null&&typeof pick[k]!=='boolean'))throw Error('请重新核对选择。');
  const choices=['bookmark','practice','feedback','learn'].filter(k=>pick[k]===true);
  if(!choices.length)throw Error('请至少选择一项。');
  const s=structuredClone(state),date=pick.day??d.day;
  const url=followURL(d.url),title=String(pick.title??d.title).trim();
  if(!url||!title||title.length>120||!/^[-_a-zA-Z0-9:.]{1,150}$/.test(d.id))throw Error('请核对视频标题和来源。');
  const existing=source(s,url);
  if((existing?.id||null)!==d.existingId)throw Error('关联的收藏已变化，请重新打开核对。');
  if(pick.practice||pick.feedback)checkDay(date,now);
  const note=pick.feedback?String(pick.note??d.note).trim():'';
  if(pick.feedback&&!note)throw Error('请填写自己的感受，或取消反馈。');
  const idea=pick.learn?String(pick.idea??d.idea).trim():'';
  if(pick.learn&&(!idea||idea.length>500))throw Error('请填写 500 字以内的待学内容。');
  const k=existing||((pick.bookmark||pick.feedback||pick.learn)?makeSource(s,d,title,pick.bookmark,now):null);
  const joined=Boolean(pick.practice&&(pick.destination??d.destination)==='join');
  const completion=pick.completion||'unknown';
  if(pick.practice){
    if(s.sessions.some(row=>row.id===d.id||row.items.some(i=>i.id===d.id))||s.draft?.items.some(i=>i.id===d.id))throw Error('这次跟练已经记录。');
    if(!pick.repeat&&duplicatePractice(s,d,date))throw Error('同一天已记录这条视频，确认不是重复记录后可选择“再记一次”。');
    if(joined&&(!d.planId||d.planId!==s.draft?.id||date!==day(now)))throw Error('训练草稿或日期已变化，请重新选择。');
    const minutes=pick.minutes===undefined?d.minutes:pick.minutes;
    const capture=k&&s.captures.find(c=>c.knowledgeId===k.id);
    const linked=k&&sameUrl(k.url||capture?.rawUrl,url);
    const sameMedia=linked&&(!capture||(!capture.imageAnalysis&&sameUrl(capture.rawUrl,url)));
    const videoDurationMs=sameMedia?followAlongDuration(k,capture).ms:null;
    const item=buildFollowItem({id:d.id,title,url,minutes,completion,feedback:note,source:linked?{knowledgeId:k.id,url,videoDurationMs}:null});
    if(joined)putFollowItem(s.draft,item,{now});
    else{
      const {sessions:[row]}=logToRecords([{date,durationMinutes:item.actualMinutes,items:[{name:title,sets:[],confirmed:true}]}],'',now);
      row.id=d.id;row.items=[item];s.sessions.push(row);
      s.sessions.sort((a,b)=>Date.parse(a.endedAt)-Date.parse(b.endedAt));
    }
  }
  if(pick.feedback){
    if(pick.practice&&completion==='unknown')throw Error('同时保存反馈时，请核对是部分跟练还是完整跟练。');
    const practice=pick.practice?(completion==='full'?'complete':'partial'):pick.practiceState;
    if(!practice)throw Error('请确认这条反馈对应的练习情况。');
    if(s.sourceFeedback?.some(f=>f.knowledgeId===k.id&&f.date===date&&f.note===note&&f.nextUse===(pick.nextUse??d.nextUse)))throw Error('这条反馈已经保存，请取消勾选反馈。');
    saveSourceFeedback(s,k.id,{date,practice,nextUse:pick.nextUse??d.nextUse,note},now);
  }
  if(pick.learn){
    k.trialIdeas||=[];
    if(k.trialIdeas.some(x=>x.text===idea||x.id===d.id))throw Error('这项待学内容已经保存。');
    k.trialIdeas.push({id:d.id,text:idea,createdAt:now.toISOString()});
    k.updatedAt=now.toISOString();
  }
  return {state:s,knowledgeId:k?.id||null,joined,choices};
}
