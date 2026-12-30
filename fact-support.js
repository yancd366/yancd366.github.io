// A direct quote and the assertion attributed to it are separate checks.
// Never concatenate evidence fields. Preserve the decimal point, sign, range,
// movement, scope and completion language even when normalizing notation.
import {publicActivities} from './catalog.js';
const literal=value=>typeof value==='string'?value.normalize('NFKC').replace(/\s/g,''):'';
const boundary=(s,start,end)=>{
  const before=s.slice(0,start),after=s.slice(end);
  if(/\d$/.test(s.slice(start,end))&&/^(?:\d|[.]\d)/.test(after))return false;
  if(/^[0-9零一二两三四五六七八九十百千]/.test(s.slice(start))&&
    /(?:[0-9零一二两三四五六七八九十百千.+\-~～至]|计划|目标|建议|不要|并非|未完成|预计|每侧|每只)$/.test(before))return false;
  return !/(?:未|没|不|别|没有|不做|未做|未完成|没完成|计划|预计|打算|建议|跳过|取消|不是|并非|禁止|不宜|避免|每侧|每只|单侧|单手|每组)[:，,]?$/.test(before)&&
    !/^[，,、]?(?:未完成|没完成|没做|未做|没练|未练|待做|未开始|已取消|未执行|左右|以内|以下|以上|至\d|[-~～]\d)/.test(after);
};
function inside(source,phrase,checkBoundary){
  if(!phrase)return false;
  for(let at=source.indexOf(phrase);at!==-1;at=source.indexOf(phrase,at+1)){
    if(!checkBoundary||boundary(source,at,at+phrase.length))return true;
  }
  return false;
}
export function exactPassage(source,quote){
  return inside(literal(source),literal(quote),preciseClaim(quote));
}
const amount=/\d|[零一二两三四五六七八九十百千半]+(?:个|组|轮|趟|天|次|秒|分钟|小时|公斤|千克|斤|遍|年|周|月|日|套|下|圈|米)|每天|每周|隔天|一共|至多|至少/;
const event=/练过|试过|做过|跟过|用过|执行了|[做练试]了|完成|已练|已做|跳过|上次|刚才|今天|昨天|前天|[上下本]周|去年|[上下]个?月|已经|上一次|[早午晚]上|次日|从未/;
// List labels number the answers, not the user's sets or reps.
const caption=/[“「](\d{1,2}[.、][\u4e00-\u9fff]{2,16})[”」]/g;
const body=text=>literal(text).replace(/^(?:视频)?第\d+(?:段|条|点)[:、]?/,'')
  .replace(/(介绍|收集|整理|展示)一组(?=[\u4e00-\u9fff])/g,'$1')
  .replace(caption,'');
export const preciseClaim=text=>amount.test(body(text))||event.test(body(text));
const numbers={零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
function numerals(raw){
  const m=raw.match(/^([一二两三四五六七八九]?)十([一二三四五六七八九]?)$/);
  if(m)return String((numbers[m[1]]||1)*10+(numbers[m[2]]||0));
  return raw.includes('十')?raw:[...raw].map(k=>numbers[k]).join('');
}
function notation(value){
  return literal(value).toLowerCase()
    .replace(/[零一二两三四五六七八九十]+(?=组|轮|次|秒|分钟|小时|公斤|千克|斤|遍|周|天|年|月|日|下|圈|米)/g,numerals)
    .replace(/千克|公斤/g,'kg').replace(/分钟/g,'min')
    .replace(/(每侧|每只|单侧|每组|每轮)做(?=\d)/g,'$1')
    .replace(/(\d)组,?(?:每组(?:做)?|[x×*])/g,'$1组')
    .replace(/[。！；，,;!、：“”「」]/g,'')
    .replace(/(?:每坐|久坐)(\d+(?:小时|min))(?:起来|后)/g,'坐$1后');
}

// Precise details must occur together in one excerpt. If the model cannot
// reproduce the scope faithfully, it should return a shorter original passage.
export function supportsFact(text,quotes){
  for(const [,label] of literal(text).matchAll(caption)){
    if(!quotes.some(q=>literal(q).includes(label)))return false;
  }
  const section=literal(text).match(/^(?:视频)?第(\d+)段/);
  if(section&&!quotes.some(q=>literal(q).includes('第'+section[1]+'段')))return false;
  if(!preciseClaim(text))return true;
  const statement=notation(body(text)).replace(/^(?:(?:这条|该|原)?(?:视频|口播|笔记|作者|资料|原文|文中|正文|分享|字幕|卡片)(?:里|中)?(?:写了|写着|记录了|提到|说|称|提出|指出|描述|建议|推荐|显示)?)+/,'')
    .replace(/^[‘'](.+)[’'](?:的说法)?\.?$/,'$1');
  return quotes.some(quote=>inside(notation(quote),statement,true));
}

// A summary, a model's old paraphrase or a title cannot substantiate details
// missing from the original passage when one is available.
export function sourceFields(entry){
  const fields=[{text:entry.title,originals:[]}];
  for(const point of entry.points||entry.principles||entry.claims||[]){
    const originals=(point.quotes||[point.quote]).filter(Boolean);
    fields.push({text:point.text,originals:originals.length?originals:[point.text]});
    for(const t of originals)fields.push({text:t,originals:[t]});
  }
  return fields;
}
export function supportedCitation(fields,quote,statement){
  return Boolean(fields?.some(f=>exactPassage(f.text,quote)&&supportsFact(statement,[quote])&&supportsFact(statement,f.originals)));
}

const movements=publicActivities.map(a=>[a.name,...a.aliases].map(literal));
// A named library exercise must be grounded in a quote, not just in the
// question or a search tag. Variants with a different name stay separate.
export function supportsMovements(text,quotes){
  const subject=literal(text),originals=quotes.map(literal);
  const covers=name=>originals.some(q=>q.includes(name));
  for(const [name,...aliases] of movements){
    if(name.length>1&&subject.includes(name)&&!covers(name)&&!aliases.some(a=>a.length>1&&covers(a)))return false;
  }
  return true;
}

// Titles and summaries are often descriptive ("第 2 段" is a locator).
// A training dose or claim of practice still needs a supporting excerpt.
export function supportedSummary(text,quotes){
  return !preciseClaim(text)||supportsFact(text,quotes);
}
