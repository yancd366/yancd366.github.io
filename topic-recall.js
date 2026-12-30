// Offline paths point to current user-approved lists. Similar words never merge items.
import {topicTerm,currentList,topicOptions} from './specialties.js';
import {esc,icon} from './ui.js';
function subject(text){
  return topicTerm(text).replace(/攀岩热身的?热身/g,'攀岩热身').replace(/帮我|之前|上次|以前|当时|怎么做的|怎么排的|怎么热身的|的内容|有什么|有哪几项|有哪些|哪几个|给我|我的|清单|专项|常用|习惯|练习|查一下|回看|看一下|看看|动作|打开|我|怎么|什么|能否|一下|的|了|吗|呢|找|搜/g,'');
}
export function lookupTopics(s,text){
  if(/怎么做|怎么练|如何做|如何练|教我/.test(text)&&!/怎么做的|怎么练的|怎么排的/.test(text))return [];
  if(!text||/https?:|收藏|资料|跟练|链接|查询训练|练了|练过|最近练|计划|安排|想练|应该|能练|疼|受伤|怎么做$|记一笔|保存|新增|加入|添加|删除|改成|合并|创建|推荐|视频/.test(text))return [];
  if(!/专项|清单|常用|怎么排的|上墙前|攀岩热身|抱石前|之前怎么热身|热身.*有哪些/.test(text))return [];
  const q=subject(text);
  return (s.specialties||[]).filter(t=>{
    if(!q)return /专项|清单/.test(text);
    return [t.name,...t.aliases].some(raw=>{
      const term=subject(raw);
      return term.length>=2&&(q.includes(term)||q.length>=2&&term.includes(q));
    });
  });
}
export function topicReply(s,text){
 const found=lookupTopics(s,text);
 if(!found.length)return '<small>当前分区没有这份专项。</small>';
 return '<div class="local-matches">'+found.slice(0,4).map(t=>{
   const v=currentList(t);
   return '<section class="local-match"><strong>'+esc(t.name)+'</strong><small>常用清单 · '+v.items.length+' 项 · '+topicOptions(t).length+' 个备选</small>'+
     '<p>'+esc(v.items.slice(0,5).map(x=>x.name).join('、'))+(v.items.length>5?'…':'')+'</p>'+
     '<button type="button" class="text-button" data-quick-topic="'+esc(t.id)+'">看清单与来源 '+icon('arrow')+'</button></section>';
 }).join('')+'<button type="button" class="text-button" data-all-specialties>全部专项</button></div>';
}
