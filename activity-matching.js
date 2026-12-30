import {activities,activityById} from './catalog.js';
import {createPersonalActivity} from './personal-activities.js';
import {esc} from './ui.js';

const clean=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
function source(state,{sessionId,itemId}){
  const session=state.sessions.find(s=>s.id===sessionId);
  const item=session?.items.find(i=>i.id===itemId);
  if(!item?.customName||item.activityId||item.followRecord||item.status!=='completed')throw Error('这条临时记录已变化，请重新打开。');
  return {session,item};
}

// These are search hints. Even an exact spelling needs a confirmation.
export function identityOptions(state,text){
  const q=clean(text),known=new Set();
  if(q)for(const s of state.sessions)for(const i of s.items){
    if(i.activityMatch?.activityId&&clean(i.customName)===q)known.add(i.activityMatch.activityId);
  }
  const score=name=>{
    const n=clean(name);
    if(!q)return 1;
    if(n===q)return 100;
    if(n.includes(q))return 60;
    if(n.length>=2&&q.includes(n))return 50;
    let count=0;
    for(let i=1;i<n.length;i++)if(q.includes(n.slice(i-1,i+1)))count++;
    return Math.min(40,count);
  };
  return activities.filter(a=>!a.archived).map(a=>{
    const prior=known.has(a.id),rank=prior?120:Math.max(...[a.name,...a.aliases].map(score));
    return {id:a.id,name:a.name,rank,prior};
  }).filter(a=>a.rank>0).sort((a,b)=>b.rank-a.rank);
}

export function reviewIdentity(state,review,decision,now=new Date()){
  const {item,session}=source(state,review);
  if((review.name!=null&&review.name!==item.customName)||
    JSON.stringify(review.previous||null)!==JSON.stringify(item.activityMatch||null))throw Error('关联已变化，请重新打开记录核对。');
  const kind=decision.kind;
  if(kind==='undo'){
    if(!item.activityMatch)throw Error('没有需要撤销的关联。');
    delete item.activityMatch;
  }else{
    if(!['alias','independent','variant'].includes(kind))throw Error('先选择处理方式。');
    let id=null;
    if(kind!=='independent'){
      const a=activityById(decision.activityId);
      if(!a||a.archived||(a.personal&&!state.personalActivities.some(x=>x.id===a.id&&x.status==='confirmed')))throw Error('请选择当前库中的一个动作。');
      id=a.id;
      if(kind==='variant'){
        const name=String(decision.name||'').trim(),description=String(decision.description||'').trim();
        if(!name||name.length>40||!description||description.length>200)throw Error('填写变式名称和做法，名称最多 40 字，做法最多 200 字。');
        const variant=createPersonalActivity(state,{name,description,category:a.category,phase:a.phase,
          equipment:a.equipment,primaryRegions:a.primaryRegions,places:a.places,system:a.system},
          {parentActivityId:id,planningUse:'manual_only'},now);
        id=variant.id;
      }
    }
    item.activityMatch={version:1,kind,activityId:id,decidedAt:now.toISOString()};
  }
  session.updatedAt=now.toISOString();
}

export function matchLabel(item){
  const match=item.activityMatch;
  if(!match)return '核对动作';
  if(match.kind==='independent')return '独立记录';
  return (match.kind==='variant'?'变式 · ':'已关联 · ')+(activityById(match.activityId)?.name||'已归档');
}
export function identityOptionsHTML(state,text){
  const matches=identityOptions(state,text);
  return '<option value="">'+(matches.length?'请选择动作':'没找到，试试缩短名称')+'</option>'+
    matches.map(a=>`<option value="${esc(a.id)}">${a.prior?'上次关联 · ':''}${esc(a.name)}</option>`).join('');
}
export function identityForm(state,review){
  const {item}=source(state,review);
  return `<form id="identity-form">
    <p>原名「${esc(item.customName)}」</p>
    <p class="small muted">只处理这次记录。原名、重量和次数不变。同名的其他记录需要分别核对。</p>
    ${item.activityMatch?`<div class="notice">${esc(matchLabel(item))}。撤销保留已建的个人动作。</div>
      <button type="button" data-undo-match class="secondary full">撤销这次核对</button>`:''}
    <label>怎么保存<select name="kind">
      <option value="alias">与库中动作相同，合并查看历史</option>
      <option value="variant">另存个人变式，单独统计</option>
      <option value="independent">独立保留这次记录</option>
    </select></label>
    <div data-match-search>
      <label>搜索动作或别名<input name="search" type="search" value="${esc(item.customName)}" maxlength="120"></label>
      <label>库中动作<select name="activityId">${identityOptionsHTML(state,item.customName)}</select></label>
    </div>
    <div data-match-variant hidden>
      <label>变式名称<input name="name" value="${esc(item.customName.slice(0,40))}" maxlength="40"></label>
      <label>变式做法<textarea name="description" maxlength="200" rows="2" placeholder="和原动作有什么不同？"></textarea></label>
      <p class="small muted">沿用所选动作的分类、场地和器械，默认仅手动使用。可在个人动作中继续编辑。</p>
    </div>
    <button type="submit" class="primary full" data-confirm-match>确认这条记录</button>
    <button type="button" class="text-button" data-session="${esc(review.sessionId)}">返回原记录</button>
  </form>`;
}
