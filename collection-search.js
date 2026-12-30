// Local recall only. Never include this index, notes or unreviewed material in a model prompt.
import {canonicalCaptureURL,capturePlatform} from './knowledge.js';
import {activityById} from './catalog.js';
import {needsVisualReview,transcriptQuality} from './source-quality.js';
import {TRAINING_GOALS} from './training-features.js';

const clean=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const words=x=>clean(x)
  .replace(/抱石|爬岩/g,'攀岩').replace(/攀岩(?:之|以)?前/g,'攀岩热身')
  .replace(/肩膀|肩关节/g,'肩部').replace(/膝盖|膝关节/g,'膝部')
  .replace(/敏捷梯|速度梯|软梯|梯子|绳梯/g,'绳梯')
  .replace(/足步|步伐|步法/g,'脚步').replace(/髋关节|胯部|髋部/g,'髋部')
  .replace(/练背|训练背部/g,'背部').replace(/上墙(?:以|之)?前|爬墙(?:以|之)?前/g,'攀岩热身').replace(/上墙/g,'攀岩')
  .replace(/活动开|暖身/g,'热身').replace(/家里|在家/g,'居家')
  .replace(/一[只个把片块根张](?=壶铃|哑铃|杠铃片|弹力带|瑜伽垫|凳子)/g,'单')
  .replace(/练一身/g,'练全身').replace(/壶玲/g,'壶铃').replace(/下背部/g,'下背').replace(/动物移动|动物爬行/g,'动物爬')
  .replace(/b站|bilibili/g,'哔哩哔哩').replace(/热身的?热身/g,'热身');
// Discard conversational scaffolding before measuring coverage. Keep domain
// nouns, numbers and directions: a piece of equipment alone is a weak match.
const shrink=s=>words(s)
  .replace(/前(?:一)?(?:阵子?|段时间|几天)|那时候|上周|上个月|最近|刚刚|是不是|在哪里|在哪儿|在哪|哪一条|能不能|可不可以|有没有|有哪些|有印象|还记得|之前|以前|上次|上回|刚才|原来|曾经|记得|还可以/g,'')
  .replace(/帮我|给我|你能|我曾|可以|找一下|搜一下|分享过|收藏过|保存过|存了|看过|回看|收藏的|我存的|我存过|存过|我的|知识库|收藏夹|收藏|想看|我要|找找|查下|能找到/g,'')
  .replace(/准备|打算|想要|的分享$|的教程$/g,'')
  .replace(/那一[个条篇段套]|那[个条篇段套]|只(?:有|用|需)|就能|的内容|一[个条段只块副把片套]|合集|短片|视频|有关|相关|原片|原链接|讲的|关于|介绍|如何|怎么|什么|适合|练习|训练|动作|一下/g,'')
  .replace(/^(?:我|想|找|说|查|搜|讲|有|练)+|[吗呢啊吧的]+$/g,'')
  .replace(/([\p{Script=Han}]{2,4})\1+/gu,'$1');
const pieces=a=>Array.isArray(a)?a:[];
const clips=c=>pieces(c?.videoEvidence);
const validId=x=>typeof x==='string'&&/^[a-z0-9_-]{3,80}$/i.test(x);
export function workKey(k,c){
  const link=canonicalCaptureURL(k.url||c?.rawUrl);
  if(!link)return 'local:'+k.id;
  const platform=capturePlatform(link), original=canonicalCaptureURL(c?.rawUrl);
  const source=original===link?c?.resolvedSource:null;
  const id=source?.contentId;
  if(['douyin','xiaohongshu','bilibili'].includes(platform)&&validId(id)&&(!source.platform||source.platform===platform))return platform+':'+id;
  return 'url:'+link;
}
export function materialLabel(c){
  if(!c)return '';
  if(c.focusSegments?.length)return '本人选段 · 已核对画面';
  const seen=clips(c);
  if(seen.some(x=>x.kind==='omni_audio_video_summary'))return '分段音画摘要';
  if(seen.some(x=>['frame_ocr','keyframe_description'].includes(x.kind)&&x.text))return '视频关键帧';
  if(pieces(c.liveVideoEvidence).some(x=>x.status==='analyzed'&&x.text))return '图文与动图';
  if(pieces(c.imageEvidence).some(x=>x.text||x.visibleText))return '图文材料';
  if(needsVisualReview(c))return '疑似配乐，画面待补';
  if(c.manualSummary)return '手动总结';
  if(c.noteBody)return '笔记正文';
  if((c.transcript?.text&&transcriptQuality(c.transcript.text).status!=='suspected_music')||seen.some(x=>x.kind==='asr_transcript'&&transcriptQuality(x.text).status==='unverified'))return '仅字幕或转写';
  return c.rawUrl?(c.shareText?.trim()?'仅分享文字':'仅链接'):'原文';
}
export function collectionDocument(k,c){
  if(k.url&&c?.rawUrl&&canonicalCaptureURL(k.url)!==canonicalCaptureURL(c.rawUrl))c=null;
  const brief=c?.sourceBrief||c?.cardDraft?.sourceBrief||k.sourceBrief,source=c?.resolvedSource;
  const features=brief?.trainingFeatures||k.trainingFeatures;
  const tags=[...pieces(k.topics),...pieces(brief?.tags),...pieces(brief?.bodyRegions),...pieces(c?.cardDraft?.topics),
    ...pieces(features?.goals).map(x=>TRAINING_GOALS[x.value]),
    ...pieces(k.activityIds).map(id=>activityById(id)?.name),...pieces(c?.actionSegments).map(x=>x.name)];
  const fields=[
    ['本人选段',9,pieces(c?.focusSegments).flatMap(x=>[x.name,...pieces(x.evidence).map(r=>r.quote)])],
    ['我的备注',10,[c?.userNote,c?.manualSummary,...pieces(c?.savedFor),...pieces(k.trialIdeas).flatMap(i=>[i.text,i.trigger])]],
    ['标题或作者',9,[k.title,k.sourceTitle,c?.sourceTitle,source?.creatorName,source?.title,brief?.title,c?.cardDraft?.title]],
    ['分享文字',8,[c?.shareText,c?.noteBody,source?.description]],
    ['主题或动作',7,tags],
    ['内容简介',6,[brief?.summary,k.status==='saved'?k.text:'',c?.cardDraft?.summary,k.followAlong?.description,...pieces(k.claims).map(p=>p.text),...pieces(k.planPoints).map(p=>p.text)]],
    ['画面或转写',3,[...clips(c).filter(x=>x.kind!=='asr_transcript'||transcriptQuality(x.text).status==='unverified').map(x=>x.text),
      ...pieces(c?.imageEvidence).map(x=>x.visibleText||x.observation),...pieces(c?.liveVideoEvidence).map(x=>x.text),
      ...(c?.transcript?.text&&transcriptQuality(c.transcript.text).status==='unverified'?[c.transcript.text]:[])]],
    ['来源',2,[c?.platform,({douyin:'抖音',xiaohongshu:'小红书',bilibili:'B站'})[c?.platform],k.url]]
  ];
  return {id:k.id,key:workKey(k,c),fields:fields.map(([label,weight,list])=>({label,weight,text:list.filter(t=>typeof t==='string'&&t.trim()).map(words).join(' ')}))};
}
export function collectionIndex(state,items=state.knowledge||[]){
  const byId=new Map((state.captures||[]).map(c=>[c.knowledgeId,c]));
  const topics=new Map(),aliases=new Map(),confirmed=new Map();
  function include(map,id,values){if(!map.has(id))map.set(id,new Set());for(const v of values)if(v)map.get(id).add(v);}
  for(const t of state.specialties||[])for(const r of t.sources)include(topics,r.knowledgeId,[t.name,...t.aliases]);
  for(const x of state.activityExtractions||[])include(confirmed,x.knowledgeId,x.activityIds);
  for(const x of state.sessions||[])for(const i of x.items||[]){
    if(i.status==='completed'&&i.activityMatch?.kind==='alias')include(aliases,i.activityMatch.activityId,[i.customName]);
  }
  return items.map(k=>{
    const d=collectionDocument(k,byId.get(k.id));
    const movements=[...new Set([...pieces(k.activityIds),...(confirmed.get(k.id)||[])])];
    const names=movements.flatMap(id=>[activityById(id)?.name,...pieces(activityById(id)?.aliases),...(aliases.get(id)||[])]).filter(Boolean);
    if(names.length)d.fields.push({label:'动作别名',weight:7,text:names.map(words).join(' ')});
    const linked=topics.get(k.id);
    if(linked?.size)d.fields.push({label:'关联专项',weight:7,text:[...linked].map(words).join(' ')});
    return d;
  });
}
const noise=new Set(['一个','这个','一下','的是','相关','我们','你有','可以','之前','有没有','我的','哪里','什么','那个','训练','还是','方法','需要','适合','分享','怎么','视频','这些','哪个','老师']);
function rank(doc,q,terms){
  if(!q)return {score:0,label:''};
  let weight=0,label='',exact=false,primary=0;
  const found=new Set();
  for(const field of doc.fields){
    if(!field.text)continue;
    const full=field.text.includes(q);
    if(full)exact=true;
    let n=0;
    for(const term of terms)if(field.text.includes(term)){n++;found.add(term);}
    if(field.weight>=6)primary=Math.max(primary,n);
    const value=(full?100:0)+n*field.weight;
    if(value>weight){weight=value;label=field.label;}
  }
  const required=terms.length<=1?1:Math.max(2,Math.ceil(terms.length/3));
  // A three-character prefix alone can refer to a different movement
  // (e.g. a shared equipment name followed by two different actions).
  const prefixOnly=q.length>=5&&found.size===2&&found.has(q.slice(0,2))&&found.has(q.slice(1,3));
  if(!weight||(!exact&&(found.size<required||prefixOnly)))return null;
  return {score:weight+found.size*5+primary*9,label,exact};
}
// Group after filtering, so a repeated share with its own note is never made unfindable.
export function searchCollection(index,question=''){
  const raw=String(question||'').trim().slice(0,500);
  const q=shrink(raw)||words(raw);
  const terms=q.length<=2?[q]:[...new Set([...q].slice(1).map((_,i)=>q.slice(i,i+2)).filter(s=>!noise.has(s)))];
  const groups=new Map();
  for(const doc of index){
    const hit=rank(doc,q,terms);
    const group=groups.get(doc.key)||{ids:[],score:-1};
    group.ids.push(doc.id);
    if(hit&&hit.score>group.score)Object.assign(group,hit,{id:doc.id});
    groups.set(doc.key,group);
  }
  const ranked=[...groups.values()].filter(g=>g.id).sort((a,b)=>b.score-a.score);
  if(!q||!ranked.length)return ranked;
  return ranked.filter(g=>g.exact||g.score>=ranked[0].score*0.45);
}
export function lookupIntent(text,context,hasHits,offline){
  if(context?.kind==='knowledge_card'||/https?:\/\//i.test(text))return false;
  const asking=/总结|归纳|对比|分析|解释|为什么|怎么(做|练)|注意事项|区别|建议|教我|如何练|说了什么/.test(text);
  const find=/找|查|搜|翻|哪条|哪个|记得|存过|收藏过|有没有|打开|链接/.test(text);
  const library=/收藏|知识库|我存|以前保存|之前保存|以前看|之前看|我记得/.test(text);
  if(/帮我安排|加入|生成计划|制定|添加到|记一笔|这次练了|推荐.*跟练/.test(text))return false;
  if(asking&&!offline)return false;
  return library||context?.kind==='knowledge'&&(!asking||offline)||Boolean(hasHits)&&(
    offline||find&&/原片|视频|笔记|老师|作品|分享|记录|以前|之前/.test(text)||
    clean(text).length<=10&&!/帮|找|推荐|安排|计划|给我|来个|跟练|疼|痛|如何|想要|想练|换|加入|生成|教|几个/.test(text));
}
