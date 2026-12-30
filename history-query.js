// Read-only lookups. A saved link is never evidence of a completed workout.
import {activityById} from './catalog.js';
import {recordedActivityId} from './training-identity.js';
import {collectionIndex,searchCollection} from './collection-search.js';
import {regionsInText} from './safety.js';
import {capturePlatform} from './knowledge.js';
import {findExperiences} from './experiences.js';
import {lookupTopics} from './topic-recall.js';

import {compact,dayStamp,historyPeriod} from './history-period.js';
import {trendQuestion} from './progress-trends.js';
export {historyPeriod};
const changes=/安排|想练|要练|能做|能练|可以做|适合|推荐|计划怎么|制定|加入|添加|记一笔|帮我记|补记|记录一下|再练一次|教我|怎么做|怎么练|如何练|怎么学|如何做/;
const past=/前一?(?:阵子?|段时间)|刚才|最近|上次|上一[次回]|上回|以前|之前|那时|去年|前年|今年|上个月|上月|本月|上周|这周|本周|昨天|前天|过去|历史|曾经|当时|[月周年天]前|\d+月|近[\d一二三四五六七八九十两]/;
const collection=/收藏|知识库|我存过|我保存|保存的|刷到|看过的/;
const recentCollection=/^(?:(?:帮我|给我|请|找一下|看看|查看|查下|我|的|最近|上次|刚刚|都|之前|新|有哪些))*(?:收藏|保存|存)(?:过|了|的|夹)?(?:哪些|什么|了什么|过什么|有哪些|了哪些)?(?:内容|视频|作品|资料|东西|链接|笔记|卡片)?(?:来着|呢|吗)?$/;
export function recallKind(text){
  if(/https?:\/\//i.test(text))return null;
  const q=compact(text);
  const historyOnly=(past.test(q)||/那次|那阵|那会|那段/.test(q))&&
    /当时怎么|怎么做的|怎么练的|如何练的|怎么处理的|还记得|后来怎样|那时做了什么/.test(q);
  if(historyOnly&&!collection.test(q)&&!/现在应该|这次能|如今|计划|推荐|安排|今天想|再练|怎么治|怎么缓解/.test(q)&&
    /腰|疼|痛|不舒服|不适|个人经历/.test(q))return 'experience';
  if(!changes.test(q)&&!collection.test(q)&&(/我的经历|个人经历|回顾.*经历|那段经历/.test(q)||
    (past.test(q)||/那次|那阵|那会|那段时间/.test(q))&&/回忆|经历|建议|后来|当时怎么|那阵|那会|那段时间/.test(q)))return 'experience';
  const priorPlan=past.test(q)&&/(怎么|怎样|如何)安排的|当时的安排/.test(q);
  if(!q||(changes.test(q)&&!priorPlan))return null;
  if(collection.test(q)){
    if(recentCollection.test(q)&&(past.test(q)||/哪些|什么|刚刚/.test(q)))return 'recent_collection';
    return null;
  }
  const record=/训练记录|实练记录|健身记录|运动记录|身体随记/.test(q);
  const done=/练过|练了|做过|做了|跟过|跟了|完成了|用过|训练过/.test(q);
  const asking=/那几个|那几项|那一套|哪几个|什么|啥|哪些|哪个|哪[次天]|多少|几[组次天场月号]|多久|怎么|如何|怎样|何时|感受|反馈|随记|有没有|查|找|回顾|回看|记录|练过的.*动作|跟练.*视频|不舒服/.test(q);
  if(record||((past.test(q)||done||/\d{4}-\d\d?-\d\d?/.test(text))&&asking&&/练|做|运动|健身|反馈|感受|记录|随记|感觉|不舒服|疼|痛|几组|几次|公斤|是什么时候|几月几号|了几场/.test(q)))return 'local_history';
  return null;
}

const stamp=x=>Date.parse(x)||0;
export const recordedName=i=>i.activitySnapshot?.name||activityById(i.activityId)?.name||i.customName||'未命名动作';
const normalize=x=>compact(x).replace(/(腰|腿|肩|背|膝|颈|肘|腕|髋|踝)(?:部|盖)?(?:疼痛|痛|疼)/g,'$1疼');
function filterTerm(q){
  const pain=normalize(q).match(/(?:腰|腿|肩|背|膝|颈|肘|腕|髋|踝)疼/);
  if(pain)return pain[0];
  const feeling=q.match(/不舒服|不适|吃力|轻松|费力|疲劳|发紧|合适/);
  if(feeling)return feeling[0];
  return q.replace(/前一?(?:阵子?|段时间)|那几个|那几项|那一套|哪几个|是什么时候|什么时候|是几月几号|几月几号|哪一天|在何时|怎么安排的|怎样安排的|如何安排的|次日|第二天|随记|数据|以及|并且|上一[次回]|上次|上回|最近一次|最近|以前|之前|刚才|昨天|前天|上个?月|上周|去年|前年|过去|曾经|当时|那时|历史/g,'')
    .replace(/跟着|跟随|我有过|看一下|[了过]没|是(?=多少|几|哪)|哪个视频|在?(?:b站|哔哩哔哩|bilibili|小红书|抖音)/g,'')
    .replace(/总共|一共|几场|几回|几趟|多长时间|总时长|时长|及|和|练习|做的是|是什么|做了几组|哪次|哪天|几分钟|分钟|最近的|什么时间|多少次|几公斤|多少组|次数|数量|多少场|实练/g,'')
    .replace(/帮我|给我|我|能不能|有没有|查一下|查询|查看|找一下|查|找|想知道|告诉|请|看看|回顾|回看|一下|训练数据|训练记录|健身记录|运动记录|实练记录|身体随记|记录/g,'')
    .replace(/跟练过|跟练了|跟练|训练过|训练|运动|健身|完成了|做过|练过|练了|做了|有哪些|哪些|什么|是啥|啥|哪个|多少|几组|几次|几天|多久|公斤|重量|体感|感受|反馈|动作|视频|组数|次数|做|练|的|都|了|过|吗|呢|来着/g,'');
}
export function practiceLookup(state,text,now=new Date()){
  const {start,end,rest:q,label}=historyPeriod(text,now);
  const term=filterTerm(q),within=t=>stamp(t)>=start&&stamp(t)<end;
  const last=/上一?次|上回|最近一次/.test(q);
  const linked=new Set(),feedbackWord=({不舒服:'discomfort',不适:'discomfort',吃力:'hard',费力:'hard',轻松:'easy',合适:'right'})[term];
  if(term)for(const s of state.sessions||[])for(const i of s.items)if(i.activityMatch?.activityId&&normalize(i.customName)===term)linked.add(i.activityMatch.activityId);
  const region=/^(?:肩膀?|腿|胳膊|手臂|前臂|背|腰|核心|颈|膝|胸|髋|臀腿|胸肌|小腿)部?$/.test(term)?regionsInText(term):[];
  const sessions=(state.sessions||[]).filter(x=>within(x.endedAt)).sort((a,b)=>stamp(b.endedAt)-stamp(a.endedAt));
  const platform=/b站|哔哩哔哩|bilibili/.test(q)?'bilibili':q.includes('抖音')?'douyin':q.includes('小红书')?'xiaohongshu':null;
  const videoOnly=Boolean(platform)||/跟练|跟了|跟过|跟着|跟随|视频/.test(q);
  const rows=[],followingDays=new Set();
  let minutes=0,unreported=0,total=0;
  for(const session of sessions){
    const done=session.items.filter(i=>i.status==='completed'&&(!videoOnly||i.followRecord)&&
      (!platform||capturePlatform(i.followRecord.url)===platform));
    if(!done.length)continue;
    const whole=!term||normalize(session.planSnapshot?.topicSnapshot?.name||session.planSnapshot?.sceneName).includes(term)||
      (/疼|痛|不适|不舒服|吃力|感觉|反馈|发紧|疲劳/.test(q)&&normalize(session.feedback).includes(term));
    const items=whole?done:done.filter(i=>{
      const id=recordedActivityId(i),entry=activityById(id);
      if(linked.has(id)||feedbackWord&&i.actualSetDetails?.some(x=>x.feeling===feedbackWord))return true;
      if(region.length&&region.some(r=>(entry?.primaryRegions||i.activitySnapshot?.primaryRegions||[]).includes(r)))return true;
      return [recordedName(i),entry?.name,...(entry?.aliases||[]),...(/疼|痛|不适|感觉|反馈|发紧|疲劳|不舒服|吃力|费力/.test(q)?[i.feedback]:[])].some(t=>normalize(t).includes(term));
    });
    if(!items.length)continue;
    total++;
    if(session.actualMinutes==null)unreported++;else minutes+=session.actualMinutes;
    if(rows.length<12)rows.push({id:session.id,itemIds:items.map(i=>i.id)});
    if(/次日|第二天/.test(q)){
      const d=new Date(session.endedAt);d.setDate(d.getDate()+1);followingDays.add(dayStamp(d));
    }
    if(last)break;
  }
  const follow=followingDays.size>0;
  const observations=term||/随记|反馈|感觉/.test(q)?(state.observations||[]).filter(x=>
    stamp(x.createdAt)<=+now&&(follow?followingDays.has(dayStamp(x.createdAt)):within(x.createdAt)&&normalize(x.text).includes(term))
  ).sort((a,b)=>stamp(b.createdAt)-stamp(a.createdAt)).slice(0,6).map(x=>x.id):[];
  return {rows,observations,total,minutes,unreported,follow,last,label,at:now.toISOString()};
}

export function localRecall(state,text,now=new Date()){
  if(trendQuestion(text))return {intent:'local_trend',trendAt:now.toISOString(),text:'按同样的记录条件对照。'};
  if(lookupTopics(state,text).length)return {intent:'local_topic',text:'找到你确认过的专项。以下是当前常用版。'};
  const intent=recallKind(text);
  if(!intent)return null;
  if(intent==='experience'||intent==='local_history'&&/疼|痛|不舒服/.test(text)){
    const found=findExperiences(state,historyPeriod(text,now));
    if(!found.length&&intent==='experience'&&/疼|痛|不舒服/.test(text)){
      const practice=practiceLookup(state,text,now);
      if(practice.rows.length||practice.observations.length)return {intent:'local_history',practice,text:'找到提及相关词的记录，尚未确认属于同一段经历。',unlinked:true};
    }
    if(found.length||intent==='experience')return {intent:'local_experience',memoryAt:now.toISOString(),text:'按个人经历回查。'};
  }
  if(intent==='recent_collection'){
    const sorted=[...(state.knowledge||[])].sort((a,b)=>stamp(b.createdAt)-stamp(a.createdAt));
    const hits=searchCollection(collectionIndex(state,sorted),'').slice(0,/上次/.test(text)?1:4);
    return {intent:'local_collection',text:hits.length?'按收藏时间从新到旧排列。':'还没有收藏记录。',
      local:hits.map(h=>({id:h.id,field:'最近收藏',others:h.ids.filter(id=>id!==h.id)}))};
  }
  const practice=practiceLookup(state,text,now);
  return {intent,practice,text:practice.rows.length||practice.observations.length?'找到这些本机记录。':'没找到匹配的实练记录或随记。可以试试当时填写的动作名。'};
}
