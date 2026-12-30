import {icon,esc} from './ui.js';
import {currentList,topicOptions} from './specialties.js';
import {trialList} from './trial-list.js';

export const dataRoutes=['topics','trials','knowledge','library'];
export function materialTabs(s,page){
  const n=trialList(s).filter(t=>t.status==='pending').length;
  const names={topics:'专项',trials:'待试',knowledge:'收藏',library:'动作'};
  return '<nav class="material-tabs" aria-label="资料类型">'+dataRoutes.map(k=>
    '<button type="button" data-nav="'+k+'" '+(k===page?'aria-current="page"':'')+'>'+names[k]+
    (k==='trials'&&n?'<small>'+n+'</small>':'')+'</button>').join('')+'</nav>';
}
export function resourceHead(page){
 return '<div class="material-heading"><h1>资料库</h1><div class="knowledge-entry"><div class="knowledge-main-actions">'+
  '<button data-action="knowledge-ask" class="vault-ask">'+icon('spark')+'<span>问资料</span></button>'+
  '<button data-action="capture" class="vault-capture">'+icon('plus')+'<span>收藏</span></button></div></div></div>';
}
export function topicsPage(s){
 const topics=[...(s.specialties||[])].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
 const section=topics.map(t=>{
  const items=currentList(t).items,options=topicOptions(t),id=esc(t.id);
  const first=items.slice(0,3).map(x=>x.name);
  return '<article class="topic-summary"><div class="shelf-topic-row">'+
    '<button class="topic-shelf-view" data-quick-topic="'+id+'"><span class="shelf-icon">'+icon('crag')+'</span>'+
    '<span class="shelf-label"><strong>'+esc(t.name)+'</strong><small>'+items.length+' 个环节 · '+options.length+' 项备选 · '+t.sources.length+' 条来源</small></span></button>'+
    (items.length&&!s.draft?'<button type="button" class="topic-launch" data-start-list="'+id+'">开练 '+icon('arrow')+'</button>':
      '<button type="button" class="topic-launch" data-quick-topic="'+id+'">查看 '+icon('chevron')+'</button>')+'</div>'+
    (first.length?'<p>'+esc(first.join('、'))+(items.length>3?'…':'')+'</p>':'')+'</article>';
 }).join('');
 return '<section class="topics-page"><div class="vault-label"><h2>我的专项</h2><button type="button" class="text-button" data-new-topic>'+icon('plus')+' 新建专项</button></div>'+
   (section||'<div class="shelf-empty"><h2>从常练的一组动作开始</h2><p>把热身笔记每行写一项。以后收藏相关视频时，可以只加需要的部分。</p><button class="primary" data-new-topic>写一份清单</button></div>')+
   '<button type="button" class="text-button" data-all-specialties>管理全部专项 '+icon('chevron')+'</button></section>';
}
