// Only user-approved whole videos can be recommended. The model gets text
// and IDs for eligible, permitted sources only; it never supplies a link.
import {bodyRegions,places} from './catalog.js';
import {followAlongRecommendations,durationLabel,VIDEO_CONTEXTS} from './follow-along.js';
import {TRAINING_GOALS} from './training-features.js';

import {esc} from './ui.js';

export function assistantVideoRequest(question,previous='',defaults={}){
  const text=String(question||''),context=String(previous||'');
  const followup=/^(还有|再|短|换|有没有|也|那|只|改|想换|能不能|来个|在家)/.test(text);
  const query=followup?[context,text].filter(Boolean).join(' '):text;
  const place=/健身房/.test(text)?'gym':/办公室|工位|办公间隙/.test(text)?'office':/在家|居家|家里/.test(text)?'home':defaults.place||'home';
  const minutes=[...query.matchAll(/(\d+(?:\.\d+)?|[一二两三四五六七八九十]+)\s*(?:分钟|分\b|min)/gi)].at(-1)?.[1];
  const digit=s=>'零一二三四五六七八九'.indexOf(s.replace('两','二'));
  function duration(s){
    if(!s)return /半小时/.test(query)?30:defaults.minutes||30;
    if(Number.isFinite(Number(s)))return Number(s);
    if(s.includes('十')){
      const [tens,ones]=s.split('十');
      return (tens?digit(tens):1)*10+(ones?digit(ones):0);
    }
    return digit(s);
  }
  const limit=duration(minutes);
  const equipment=/无器械|徒手|不用器械|不带器械/.test(query)?[]:defaults.place===place?defaults.equipment:undefined;
  return {place,minutes:limit,readiness:defaults.readiness||'normal',focus:'balanced',
    targetRegions:[],userText:query.slice(-1500),painContextText:[defaults.userText,context].filter(Boolean).join(' ').slice(-2000),
    ...(equipment?{equipment}:{})};
}

export function modelVideos(state,request){
  if(!state?.knowledge?.length)return [];
  const selected=state.settings?.planningReferences;
  return followAlongRecommendations(state,request).rows.flatMap(r=>{
    const card=state.knowledge.find(k=>k.id===r.id);
    if(!card||r.allowAssistant===false||!(r.allowAssistant||card.status==='saved'&&(card.useInPlanning||selected?.mode==='selected'&&selected.selectedIds?.includes(r.id))))return [];
    const evidence=String(r.how||r.description||card.title).trim().slice(0,350);
    if(!evidence||/https?:\/\/|sk-[\w-]{20,}|xd[-\w]*-v1\./i.test(evidence))return [];
    return [{id:r.id,evidence,title:r.title.replace(/https?:\/\/\S+/gi,'').slice(0,80),
      seconds:Math.ceil(r.budgetMs/1000),places:r.places.map(id=>places[id]),
      contexts:(r.contexts||[]).map(id=>VIDEO_CONTEXTS[id]),goals:r.trainingGoals.map(id=>TRAINING_GOALS[id]),
      regions:r.primaryRegions.map(id=>bodyRegions[id].label)}];
  });
}

export function validateVideoPicks(value,candidates,errors){
  if(value==null)return [];
  if(!Array.isArray(value)||value.length>3){errors.push('跟练候选最多三项。');return [];}
  const result=[];
  for(const pick of value){
    const match=candidates?.find(r=>r.id===pick?.id);
    const quote=pick?.evidenceQuote;
    if(!match||typeof quote!=='string'||!quote.trim()||!match.evidence.includes(quote)||result.some(p=>p.id===pick.id)||
       Object.keys(pick).some(k=>!['id','evidenceQuote'].includes(k))){
      errors.push('跟练只能选已给出的编号，且须逐字引证对应的 evidence。');continue;
    }
    result.push({id:pick.id,evidenceQuote:quote});
  }
  return result;
}

export function rankedVideos(state,request,picks=[]){
  const options=followAlongRecommendations(state,request);
  const valid=new Map();
  if(Array.isArray(picks)&&picks.length){
    const eligible=modelVideos(state,request);
    for(const p of picks)if(typeof p?.evidenceQuote==='string'&&eligible.some(r=>r.id===p.id&&r.evidence.includes(p.evidenceQuote)))valid.set(p.id,p.evidenceQuote);
  }
  return options.rows.map(r=>({...r,quote:valid.get(r.id)})).sort((a,b)=>Number(!!b.quote)-Number(!!a.quote));
}

export function videoOptionsHTML(rows,{messageId='',busy=false}={}){
  if(!rows.length)return '';
  return `<div class="video-options">${rows.map(r=>`<article class="video-option">
    <small>${r.quote?'AI 选中的跟练':'收藏中的跟练'} · 原片 ${durationLabel(r.duration.ms)}${r.practiceMinutes?' · 预计实练 '+r.practiceMinutes+' 分钟':''}</small>
    <strong>${esc(r.title)}</strong>
    <p>${esc(r.reason)}</p>
    ${r.how?`<p>${esc(r.how)}</p>`:''}
    <p>${esc([...r.places.map(k=>places[k]),...(r.contexts||[]).map(k=>VIDEO_CONTEXTS[k])].join(' · '))}</p>
    ${r.quote?`<details><summary>查看推荐依据</summary><blockquote>${esc(r.quote)}</blockquote></details>`:''}
    <div><button class="secondary" data-choose-video="${esc(r.id)}" data-message-id="${esc(messageId)}" ${busy?'disabled':''}>选这套跟练</button>
    <button class="text-button" data-open-knowledge="${esc(r.id)}">查看原卡</button></div>
  </article>`).join('')}</div>`;
}
