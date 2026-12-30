// User-recorded corrections only. Never copy a conversation, frame or recommendation automatically.
import {uid} from './domain.js';
import {issues} from './review-metrics.js';

export const locations={knowledge:'收藏整理',assistant:'助手回复',identify:'动作识别',plan:'训练安排',general:'其他操作'};
export const outcomes={open:'待核对',checked:'已处理',fixed:'复查通过'};
const forbidden=/(?:登录码|邀请码|访问码|投递码|口令|密码|密钥|api[_ -]?key|authorization|bearer|(?:access|refresh)[_-]?token)\s*[:：= ]|(?:sk-|LTAI)[\w-]{10,}|xd(?:-session-v1|-drop-v1|1)\./i;
const allowed=['id','location','kind','expected','actual','knowledgeId','status','createdAt','updatedAt','verification'];
const id=value=>typeof value==='string'&&/^[-_a-zA-Z0-9:.]{1,150}$/.test(value);
const clean=x=>String(x??'').trim();
export function validateCorrection(c){
 if(!c||!id(c.id)||Object.keys(c).some(k=>!allowed.includes(k))||
   ![c.kind,c.location,c.status].every(x=>typeof x==='string')||!Object.hasOwn(issues,c.kind)||
   !Object.hasOwn(locations,c.location)||!Object.hasOwn(outcomes,c.status)||(c.knowledgeId!=null&&!id(c.knowledgeId))||
   ![c.createdAt,c.updatedAt].every(x=>typeof x==='string'&&Number.isFinite(Date.parse(x)))||
   ![c.expected,c.actual,c.verification].every(x=>typeof x==='string'&&x.length<=500)||
   !c.actual.trim()||c.status==='fixed'&&!c.verification.trim())throw Error('请核对纠错内容、来源或复查说明。');
 if([c.expected,c.actual,c.verification].some(x=>forbidden.test(x.normalize('NFKC'))))throw Error('请先去除登录凭据。');
 return c;
}
export function saveCorrection(s,input,now=new Date()){
 const old=input.id?s.corrections?.find(x=>x.id===input.id):null;
 if(input.id&&(!old||input.updatedAt!==old.updatedAt))throw Error('记录已改变，请重新打开。');
 if(!old&&input.knowledgeId&&!s.knowledge.some(k=>k.id===input.knowledgeId))throw Error('原资料已移除。');
 const at=now.toISOString();
 const row=validateCorrection({id:old?.id||uid(),location:old?.location||input.location,kind:input.kind,status:input.status||'open',
   knowledgeId:old?old.knowledgeId:input.knowledgeId||null,expected:clean(input.expected),actual:clean(input.actual),verification:clean(input.verification),
   createdAt:old?.createdAt||at,updatedAt:at});
 if(old)Object.assign(old,row);
 else{
  if((s.corrections?.length||0)>=10000)throw Error('请先整理现有纠错记录。');
  if(s.corrections?.some(x=>x.location===row.location&&x.kind===row.kind&&x.knowledgeId===row.knowledgeId&&x.actual===row.actual&&x.status==='open'))throw Error('已有相同的待核对记录。');
  (s.corrections??=[]).push(row);
 }
 return row;
}
export function issueHistory(s,filter='open',month=''){
 return (s.corrections||[]).filter(x=>{
   const d=new Date(x.createdAt),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
   return (!month||month===key)&&(!filter||x.status===filter);
 }).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
}
