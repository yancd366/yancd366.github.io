import {packButton} from './pack-ui.js';
import {activities,goals,places,bodyRegions,systems,phases} from './catalog.js';
import {LIBRARY_GROUPS,LIBRARY_SECTIONS,LIBRARY_PAGE_SIZE,inLibraryGroup,libraryRows,libraryShowsList} from './library-browse.js';
import {esc,icon,empty} from './ui.js';

function advanced(filters){
  const pills=(key,attr,options)=>options.map(([id,label])=>`<button class='pill ${id===(filters[key]||'all')?'selected':''}' data-${attr}='${id}'>${esc(label)}</button>`).join('');
  return `<details class='library-advanced' ${filters.expanded?'open':''}><summary>按部位、阶段等筛选</summary><label class='library-place-label'>练习场地<select id='library-place' aria-label='筛选场地'><option value='all'>全部场地</option>${Object.entries(places).map(([id,label])=>`<option value='${id}' ${filters.place===id?'selected':''}>${label}</option>`).join('')}</select></label><div class='filter-pills' role='group' aria-label='训练阶段'>${pills('phase','library-phase',[['all','全部阶段'],...Object.entries(phases)])}</div><div class='filter-pills' role='group' aria-label='训练部位'>${pills('region','library-region',[['all','全部部位'],...Object.entries(bodyRegions).map(([id,x])=>[id,x.label])])}</div><div class='filter-pills' role='group' aria-label='筛选训练体系'>${pills('system','system',[['all','全部体系'],...Object.entries(systems)])}</div><div class='filter-pills' role='group' aria-label='筛选能力'>${pills('category','category',[['all','全部能力'],...Object.entries(goals).filter(([id])=>id!=='balanced')])}</div></details>`;
}
function overview(s,count){
  return `<section class='library-overview' aria-label='动作分类'><div class='section-heading'><h2>按类别查找</h2><button class='text-button' data-library-group='all'>全部 ${count} 个 ${icon('chevron')}</button></div><p class='library-overlap-note'>同一动作可以属于多个类别。</p>${LIBRARY_SECTIONS.map(section=>`<section class='library-category-section library-tone-${section.tone}'><h3>${section.label}</h3><div class='library-category-grid'>${section.groups.map(id=>`<button class='library-group library-category-card' data-library-group='${id}'><span>${LIBRARY_GROUPS[id]}</span><small>${activities.filter(a=>!a.archived&&inLibraryGroup(a,id,s)).length} 个</small>${icon('chevron')}</button>`).join('')}</div></section>`).join('')}</section>`;
}
function results(s,filters,rows){
  const limit=Math.max(LIBRARY_PAGE_SIZE,filters.visibleCount||LIBRARY_PAGE_SIZE),shown=rows.slice(0,limit);
  const title=filters.group&&filters.group!=='all'?LIBRARY_GROUPS[filters.group]:(filters.search||'').trim()?'搜索结果':({mine:'我的动作',recent:'最近练过',notes:'有我的心得'}[filters.personal]||'全部动作');
  const scope=[phases[filters.phase],bodyRegions[filters.region]?.label,systems[filters.system],goals[filters.category],places[filters.place]].filter(Boolean);
  const list=shown.length?`<div class='library-name-list' aria-label='${esc(title)}动作名称'>${shown.map(a=>`<button class='activity-card library-name-row ${a.archived?'archived':''}' data-detail='${esc(a.id)}'><span>${esc(a.name)}</span>${a.archived?'<small>已归档</small>':''}${icon('chevron')}</button>`).join('')}</div>${rows.length>shown.length?`<button class='secondary library-load-more' data-action='library-more'>再显示 ${Math.min(LIBRARY_PAGE_SIZE,rows.length-shown.length)} 个动作</button>`:''}`:`<div class='library-empty'>${empty(filters.group==='face'?'还没有面部动作':filters.personal==='mine'?'还没有自己的动作':'没有找到对应动作',filters.group==='face'?'添加自己的动作，核对后会归入相应类别。':filters.personal==='mine'?'从分享里提取动作，或添加自己学到的动作。':'试试其他名称、类别或筛选条件。',(filters.search||'').trim()||filters.personal==='mine'||filters.group==='face'?`<button class='primary' data-action='add-activity'>${icon('plus')} 添加我的动作</button>`:'')}</div>`;
  if(filters.search?.trim()){
    const active=[filters.group&&filters.group!=='all'?LIBRARY_GROUPS[filters.group]:'',...scope].filter(Boolean);
    return `<section class="library-results library-matches">
      <div class="library-match-count"><span>${rows.length} 个结果${active.length?' · '+esc(active.join(' · ')):''}</span>
        <button class="text-button" data-action="library-categories">返回分类</button></div>
      ${list}</section>`;
  }
  return `<section class='library-results'><div class='library-results-nav'><button class='text-button' data-action='library-categories'>← 返回分类</button><select id='library-group-switch' aria-label='切换动作分类'>${Object.entries(LIBRARY_GROUPS).map(([id,label])=>`<option value='${id}' ${id===(filters.group||'all')?'selected':''}>${label}</option>`).join('')}</select></div><div class='section-heading'><h2>${esc(title)}</h2><span class='count-label'>${rows.length} 个动作</span></div>${scope.length?`<p class='library-current-scope'>${esc(scope.join(' · '))}</p>`:''}${advanced(filters)}<div class='library-filter-status'><span>${rows.length?`显示 ${shown.length} / ${rows.length}`:'暂无匹配动作'}</span><button class='text-button' data-action='clear-library'>清除筛选</button></div>${filters.group==='traditional'?'<p class=library-result-note>整套功法保留来源入口；仅供浏览的项目需在详情中核对。</p>':''}${list}</section>`;
}
export function libraryContentHTML(s,filters,count=activities.filter(a=>!a.archived).length){
  const rows=libraryRows(activities,s,filters);
  const newActionAtEmpty=libraryShowsList(filters)&&!rows.length&&((filters.search||'').trim()||filters.personal==='mine'||filters.group==='face');
  const tools=`<div class='library-entry-actions'>${newActionAtEmpty?'':`<button class='primary' data-action='add-activity'>${icon('plus')}<span>添加我的动作</span></button>`}<button class='secondary' data-action-search=''>${icon('search')}<span>AI 搜索动作</span></button></div><div class='library-personal-tabs' role='group' aria-label='个人动作范围'>${[['all','全部'],['recent','最近练过'],['notes','我的心得'],['mine','我的动作']].map(([id,label])=>`<button class='pill ${filters.personal===id?'selected':''}' data-personal='${id}' aria-pressed='${filters.personal===id}'>${label}</button>`).join('')}</div>`;
  if(filters.search?.trim()){
    return results(s,filters,rows)+tools+advanced(filters);
  }
  return tools+(libraryShowsList(filters)?results(s,filters,rows):overview(s,count)+advanced(filters));
}
export function libraryHTML(s,filters){
  const count=activities.filter(a=>!a.archived).length;
  return `<div class='library-browser'><header class='library-header'><div class='library-heading-line'><h1>动作库</h1><span class='count-label'>${count} 个动作</span>${packButton('activity')}</div></header><label class='search library-search'>${icon('search')}<input id='activity-search' type='search' placeholder='搜索动作、部位或英文名' value='${esc(filters.search)}' aria-label='搜索动作'></label><div id="library-content">${libraryContentHTML(s,filters,count)}</div></div>`;
}
