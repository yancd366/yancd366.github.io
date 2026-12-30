import {materialLabel} from './collection-search.js';
import {memoryReply} from './experience-ui.js';
import {topicReply} from './topic-recall.js';
import {crossHTML,questionExamples} from './cross-recall-view.js';
import {trendReply} from './trend-ui.js';
import {recordedName,practiceLookup} from './history-query.js';
import {setsText,LOAD_BASES,FEELINGS,recordedSetGroups} from './training.js';
import {safeURL} from './domain.js';
import {assistantPlanHTML} from './assistant-plan.js';
import {esc,icon} from './ui.js';
import {activityById} from './catalog.js';
import {assistantCandidatesHTML,assistantSceneCardHTML,sceneSavedHTML} from './assistant-scene-view.js';
import {assistantProvidedLink} from './assistant-research.js';
import {cleanKnowledgeTitle} from './knowledge-presentation.js';
function researchHTML(m,captures=[]){
 if(m.intent==='combined')return `<button type="button" class="primary" data-combined-message="${esc(m.id)}">分项核对</button>`;
 if(m.sceneDraft)return assistantSceneCardHTML(m);
 if(m.savedScene&&!m.actions?.length)return sceneSavedHTML(m.savedScene);
 if(m.savedActivityIds?.length)return `<details class="assistant-draft saved"><summary>已保存 ${m.savedActivityIds.length} 个动作 · 查看</summary>${m.savedActivityIds.map(id=>`<button class="text-button" data-detail="${esc(id)}">查看「${esc(activityById(id)?.name||'已保存动作')}」 ${icon('arrow')}</button>`).join('')}</details>`;
 if(m.intake)return `<div class='assistant-draft'><span class='badge warm'>动作草稿 · 待你核对</span>${m.intake.candidates.map(c=>`<p><strong>${esc(c.name)}</strong><small>${{existing:'库中已有',new:'新动作建议',variant:'变式建议'}[c.type]||'待辨认'}</small></p>`).join('')}${m.webSource?`<p class='small muted'>已读取：${esc(m.webSource.title)}</p><a class='text-button' href='${esc(m.webSource.url)}' target='_blank' rel='noopener noreferrer'>打开教学原文 ${icon('arrow')}</a>`:''}<button class='primary full' data-assistant-review='${esc(m.id)}'>核对做法与保存</button></div>`;
 if(m.intent==='media_source'||m.captureId){const c=captures.find(c=>c.id===m.captureId);return `<div class='assistant-source-row'><a href='${esc(c?.rawUrl||m.sourceUrl)}' target='_blank' rel='noopener noreferrer'>打开原分享 ${icon('arrow')}</a>${c?.ingestStatus==='queued'?'<p class="small muted">正在解析，稍后会显示可提取的材料。</p>':c&&['complete','transcribed'].includes(c.ingestStatus)?`<button class='primary' data-assistant-extract='${esc(m.id)}'>从解析材料提取动作</button>`:`<button class='secondary' data-assistant-capture='${esc(m.id)}'>${c?'重试解析这条分享':'收藏并解析这条分享'}</button>`}${c?.ingestError?`<p class='small muted'>${esc(c.ingestError)}</p>`:''}</div>`;}
 if(m.searchPoints)return `<div class='assistant-search-results'>${m.searchPoints.map((p,i)=>`<section class='assistant-source-card'><span class='badge'>${m.providedLink?'提供的网页 · 尚未读取':'检索摘要 · 待辨认'}</span><p>${esc(p.text)}</p>${p.sources.map((s,j)=>`<div class='assistant-source-row'><a href='${esc(s.url)}' target='_blank' rel='noopener noreferrer'>${esc(s.title)} ${icon('arrow')}</a><button class='secondary' ${assistantProvidedLink(s.url)?.intent==='media_source'?'data-assistant-capture-source':'data-assistant-read'}='${esc(m.id)}' data-point='${i}' data-source='${j}'>${assistantProvidedLink(s.url)?.intent==='media_source'?'收藏并解析视频教学':'读取这份教学'}</button></div>`).join('')}<button class='text-button' data-assistant-source-manual='${esc(m.id)}' data-point='${i}'>我来提供原文或描述</button></section>`).join('')}</div>`;
 return m.readSource?`<p class='small muted'>已读来源：${esc(m.readSource.title)}</p><a class='text-button' href='${esc(m.readSource.url)}' target='_blank' rel='noopener noreferrer'>打开来源 ${icon('arrow')}</a>`:'';
}
function collectionCards(matches,knowledge,captures){
 if(!matches?.length)return '';
 const rows=matches.map(hit=>{
   const k=[hit.id,...(hit.others||[])].map(id=>knowledge.find(x=>x.id===id)).find(Boolean);
   if(!k)return '';
   const c=captures.find(x=>x.knowledgeId===k.id),url=safeURL(k.url||c?.rawUrl);
   const label=materialLabel(c);
   const brief=c?.sourceBrief||k.sourceBrief||c?.cardDraft?.sourceBrief;
   const title=k.status==='saved'?k.title:brief?.title||c?.resolvedSource?.title||c?.shareText||k.title;
   return `<section class="local-match"><small>${esc(hit.field)} · ${esc(label||'已存资料')}${hit.others?.length?' · 同作品多次收藏':''}</small>
    <button class="text-button" data-open-knowledge="${esc(k.id)}">${esc(cleanKnowledgeTitle(title))}</button>
    ${label==='仅字幕或转写'?'<small>转写可能有同音错字，动作名称和次数请核对原片。</small>':''}
    ${brief?.summary?`<p>AI 简介 · ${esc(brief.summary.slice(0,130))}</p>`:''}
    ${url?`<a class="text-button" href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开原链接 ${icon('arrow')}</a>`:''}</section>`;
 }).filter(Boolean);
 const others=rows.length>1?`<details><summary>其他相关收藏（${rows.length-1}）</summary>${rows.slice(1).join('')}</details>`:'';
 return rows.length?`<div class="local-matches"><small>本机收藏 · 含待核对线索</small>${rows[0]}${others}</div>`:'<small>相关收藏已移除。</small>';
}
function recordedAmount(i){
 const sets=i.actualSetDetails||[];
 if(!sets.length){
   return [i.actualSets!=null&&i.actualSets+' 组',i.actualReps!=null&&i.actualReps+' 次',i.actualLoadKg!=null&&i.actualLoadKg+' kg（口径未注明）',i.actualMinutes!=null&&i.actualMinutes+' 分钟'].filter(Boolean).join(' · ')||'已完成，未记用量';
 }
 const groups=recordedSetGroups(sets);
 const units=groups.slice(0,3).map(g=>g.sets.map(x=>[
   setsText([x])+(x.reps!=null&&x.seconds==null?' 次':''),x.loadKg!=null&&(LOAD_BASES[x.loadBasis]||'口径未注明'),FEELINGS[x.feeling]
 ].filter(Boolean).join(' ')).join(' / '));
 return groups.length+' 组 · '+units.join('，')+(groups.length>3?'…':'');
}
function practiceHTML(matches,sessions,observations){
 if(!matches)return '';
 const date=t=>new Date(t).toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'});
 const sections=[];
 for(const row of matches.rows){
   const session=sessions.find(x=>x.id===row.id);
   if(!session)continue;
   const items=session.items.filter(i=>i.status==='completed'&&row.itemIds.includes(i.id));
   if(!items.length)continue;
   const list=items.map(i=>'<p>'+esc(recordedName(i))+' · '+esc(recordedAmount(i))+'</p>'+
     (i.feedback?'<small>动作反馈 · '+esc(i.feedback.slice(0,120))+'</small>':''));
   sections.push(`<section class="local-match"><small>${esc(date(session.endedAt))} · ${session.actualMinutes!=null?'整场 '+esc(session.actualMinutes)+' 分钟':'整场时长未记'}</small>
     ${list.slice(0,3).join('')}${list.length>3?'<details><summary>另有 '+(list.length-3)+' 项</summary>'+list.slice(3).join('')+'</details>':''}
     ${session.feedback?'<small>本场反馈 · '+esc(session.feedback.slice(0,120))+'</small>':''}
     <button type="button" class="text-button" data-session="${esc(row.id)}">查看训练详情 ${icon('arrow')}</button></section>`);
 }
 const more=sections.splice(2);
 if(more.length)sections.push('<details><summary>更多训练（'+more.length+'）</summary>'+more.join('')+'</details>');
 if(matches.follow)sections.push('<small>'+(matches.observations.length?'以下为次日随记，时间相邻不代表有关联。':'未找到对应的次日随记。')+'</small>');
 for(const id of matches.observations){
   const o=observations.find(x=>x.id===id);
   if(o)sections.push(`<details class="local-match"><summary>${esc(date(o.createdAt))} · 身体随记</summary><p>${esc(o.text)}</p></details>`);
 }
 const summary=matches.total>0?[matches.last?'最近一场':'共 '+matches.total+' 场',
   matches.minutes?'整场合计 '+matches.minutes+' 分钟':'',
   matches.unreported?matches.unreported+' 场未记时长':'',
   matches.total>matches.rows.length?'列出最近 '+matches.rows.length+' 场':''].filter(Boolean).join(' · '):'';
 return `<div class="local-matches practice-history"><small>本机记录 · ${esc(matches.label||'按日期回查')}</small>${summary?'<strong>'+esc(summary)+'</strong>':''}${sections.join('')}
  <button type="button" class="text-button" data-nav="records">全部训练记录 ${icon('arrow')}</button></div>`;
}
function messageHTML(m,n,captures,busy,knowledge,sessions,observations,previous,memoryState){
 const history=m.practice?.at&&previous?.role==='user'?practiceLookup({sessions,observations},m.scopeQuery||previous.text,new Date(m.practice.at)):m.practice;
 const saved=m.savedActivityIds?.length,text=history?m.unlinked?m.text:history.rows.length||history.observations.length?'找到这些本机记录。':'没找到匹配的实练记录或随记。可以试试当时填写的动作名。':m.sceneDraft&&m.savedScene?'场景已保存。':saved?'已保存到动作库，做法和来源可以继续查看。':m.text;
 return `<article class="assistant-message ${m.role}" aria-label="${m.role==='user'?'你':'循动助手'}">${text?`<p>${esc(text.slice(0,1000))}</p>`:''}${text.length>1000?`<details><summary>查看完整原文</summary><p>${esc(text)}</p></details>`:''}${researchHTML(m,captures)}${collectionCards(m.local,knowledge,captures)}
 ${practiceHTML(history,sessions,observations)}
 ${memoryReply(memoryState,m.scopeQuery||previous?.text||'',m.memoryAt)}
 ${m.intent==='local_topic'&&previous?.role==='user'?topicReply(memoryState,previous.text):''}
 ${crossHTML(memoryState,m.cross)}
 ${trendReply(memoryState,previous?.text||'',m.trendAt)}
 ${assistantCandidatesHTML(m,busy)}
 ${assistantPlanHTML(m,busy)}
 ${m.knowledgeAnswer?.answer?`<details class="assistant-citations"><summary>查看知识引用</summary>${m.knowledgeAnswer.answer.flatMap(p=>p.sources).map(src=>`<p><strong>${esc(src.title)}</strong></p><blockquote>${esc(src.quote)}</blockquote>`).join('')}</details>`:''}
 ${m.cardReferences?.length?`<details class="assistant-citations"><summary>查看卡片依据</summary>${m.cardReferences.map(src=>`<p><strong>${esc(src.label)}</strong></p><blockquote>${esc(src.quote)}</blockquote>`).join('')}</details>`:''}
 ${m.intent==='research_action'&&!m.searchPoints?`<button class="secondary" data-assistant-research="${n}">查找教学与示范 ${icon('search')}</button>`:''}
 ${m.intent==='research_action'?`<button class="text-button" data-assistant-keep="${esc(m.id)}" ${m.savedNoteId?'disabled':''}>${m.savedNoteId?'已暂存到知识库':'暂存线索'}</button>`:''}
 ${m.knowledgeId&&!m.intake?`<button class="secondary" data-open-knowledge="${esc(m.knowledgeId)}">打开来源知识卡</button>`:''}
 ${m.handoff?`<button class="secondary" data-assistant-handoff="${esc(m.handoff)}" data-message="${esc(m.id)}">打开${{plan:'训练安排',log:'记录整理',body:'身体情况',scene:'日常场景'}[m.handoff]}</button>`:''}${m.role==='assistant'?'<button type="button" class="text-button response-issue" data-issue-at="assistant">记录问题</button>':''}</article>`;
}
export function assistantHistoryHTML(rows,thread,knowledge=[]){
 return `<div class="assistant-history">${rows.length?rows.map(t=>{
 const card=t.context?.kind==='knowledge_card'?knowledge.find(k=>k.id===t.context.knowledgeId):null;
 const label=card?cleanKnowledgeTitle(card.title):t.messages.find(m=>m.role==='user')?.text.slice(0,48)||'新对话';
 return `<button class="assistant-history-row" data-assistant-thread="${esc(t.id)}" ${t.id===thread?.id?'aria-current="true"':''}><strong>${esc(label)}</strong><small>${esc(new Date(t.updatedAt||t.createdAt).toLocaleDateString('zh-CN'))}</small></button>`;
 }).join(''):'<p class="muted">还没有对话。</p>'}
 ${thread?.context?.label?`<details><summary>当前资料关联：${esc(thread.context.label)}</summary><button class="secondary" data-assistant-context-clear>解除资料关联</button></details>`:''}
 <button class="text-button" data-action="ai-settings">AI 服务设置 ${icon('arrow')}</button><p class="small muted">对话保存在当前账号的本机分区。动作草稿核对后才写入动作库。</p></div>`;
}
export function assistantHTML(thread,{busy=false,canCancel=true,progress='',error='',captures=[],knowledge=[],sessions=[],observations=[],experiences=[],specialties=[],activityExtractions=[],sourceFeedback=[],videoPanel=''}={}){
 if(!thread){
  const status=error?
    '<h2>暂时打不开本机对话</h2><p role="alert">'+esc(error)+'</p><button type="button" class="primary" data-assistant-retry>重新读取</button>':
    '<p role="status">正在读取本机对话…</p>';
  return '<section class="assistant-page"><header class="assistant-heading"><button type="button" class="assistant-icon-button" data-assistant-back aria-label="返回">'+icon('arrow','assistant-back-icon')+'</button><h1>循动助手</h1></header>'+
    '<div class="assistant-messages"><div class="assistant-welcome ask-welcome">'+status+'</div></div></section>';
 }
 const messages=thread.messages||[];
 const cardMode=thread?.context?.kind==='knowledge_card';
 const card=cardMode?knowledge.find(k=>k.id===thread.context.knowledgeId):null,missing=cardMode&&!card;
 const placeholder=cardMode?'问问这张卡怎么整理…':'输入需求、动作名称或分享链接…';
 const welcome=cardMode?`<div class="assistant-welcome"><div class="card-question-options">${['这条适合怎么整理？','哪些可以提取成动作？'].map(q=>`<button class="secondary" data-card-question="${q}" ${busy||missing?'disabled':''}>${q}</button>`).join('')}</div></div>`:questionExamples({sessions,knowledge,experiences,specialties});
 return `<section class="assistant-page${cardMode?' assistant-card-page':''}"><header class="assistant-heading"><button class="assistant-icon-button" data-assistant-back aria-label="返回">${icon('arrow','assistant-back-icon')}</button><h1>循动助手</h1><button class="assistant-icon-button" data-assistant-history aria-label="历史对话" ${busy?'disabled':''}>${icon('clock')}</button><button class="assistant-icon-button" data-assistant-new aria-label="新对话" ${busy?'disabled':''}>${icon('edit')}</button></header>
 ${card?`<div class="assistant-card-context"><strong>${esc(cleanKnowledgeTitle(card.title))}</strong><button class="secondary" data-open-knowledge="${esc(card.id)}">看原卡</button></div>`:missing?'<p class="assistant-card-context">知识卡已移除</p>':''}
 <div class="assistant-messages" role="log" aria-label="对话内容" aria-live="polite" data-thread="${esc(thread?.id||'')}">${messages.length?messages.map((m,n)=>messageHTML(m,n,captures,busy,knowledge,sessions,observations,messages[n-1],{sessions,knowledge,observations,sourceFeedback,experiences,specialties,captures,activityExtractions})).join(''):missing?'':welcome}${videoPanel}${busy?`<p class="assistant-progress" role="status">${esc(progress||'正在理解你的需求…')}</p>`:''}${error?`<p class="notice error">${esc(error)}</p>`:''}</div>
 <form id="assistant-form"><label for="assistant-input" class="assistant-sr">${placeholder}</label><textarea id="assistant-input" name="text" maxlength="8000" rows="1" required placeholder="${placeholder}" ${busy||missing?'disabled':''}>${esc(thread?.draftText||'')}</textarea><div class="assistant-composer-actions">${cardMode?'':`<label class="assistant-web"><input type="checkbox" name="web" aria-label="允许联网补充" ${thread?.allowWeb?'checked':''} ${busy?'disabled':''}>${icon('globe')}<span>${thread?.allowWeb?'联网已开':'联网'}</span></label>`}<button class="assistant-send" type="${busy?'button':'submit'}" ${busy&&canCancel?'data-assistant-cancel':''} ${missing||busy&&!canCancel?'disabled':''} aria-label="${busy&&canCancel?'停止生成':'发送消息'}">${icon(busy?'stop':'send')}</button></div></form></section>`;
}
