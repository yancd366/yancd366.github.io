export const compact=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
export const dayStamp=t=>{const d=new Date(t);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('/');};
const numerals={一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
function count(raw){
  if(/^\d+$/.test(raw))return Number(raw);
  if(raw.includes('十')){
    const [left,right]=raw.split('十');
    return (numerals[left]||1)*10+(numerals[right]||0);
  }
  return numerals[raw]||0;
}
// Half-open local calendar intervals, never subtract a fixed 24 h across DST.
export function historyPeriod(text,now=new Date()){
  const q=compact(String(text).replace(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/g,'$1年$2月$3日')).replace('半年','六个月');
  const y=now.getFullYear(),m=now.getMonth(),d=now.getDate();
  const day=n=>+new Date(y,m,d+n);
  const month=n=>+new Date(y,m+n,1);
  const span=(start,end,phrase)=>{
    const last=Math.min(+now+1,end);
    const dates=dayStamp(start)===dayStamp(last-1)?dayStamp(start):dayStamp(start)+' 至 '+dayStamp(last-1);
    return {start,end:last,rest:q.replace(phrase,''),label:start>=last?'日期无效或尚未到达':dates};
  };
  const fixed=q.match(/(?:(\d{4}年|今年|去年|前年))?(\d{1,2})月(?:(\d{1,2})[日号])?(?!前)/);
  if(fixed){
    const year=({去年:y-1,前年:y-2,今年:y})[fixed[1]]||Number(fixed[1]?.slice(0,-1))||y;
    const mo=Number(fixed[2])-1,date=Number(fixed[3]??1);
    const at=new Date(year,mo,date);
    if(at.getMonth()!==mo||at.getDate()!==date)return span(0,0,fixed[0]);
    return span(+at,+new Date(year,mo+(fixed[3]?0:1),fixed[3]?date+1:1),fixed[0]);
  }
  const relative=q.match(/(最近|近|过去)?([\d一二三四五六七八九十两]{1,4})(天|周|个?月)(前|内|以来)?/);
  if(relative&&(relative[1]||relative[4])){
    const n=count(relative[2]),unit=relative[3],back=relative[4]==='前';
    if(!n)return span(0,0,relative[0]);
    if(unit.endsWith('月')){
      if(back)return span(month(-n),month(1-n),relative[0]);
      const anchor=Math.min(d,new Date(y,m-n+1,0).getDate());
      return span(+new Date(y,m-n,anchor),day(1),relative[0]);
    }
    const days=unit==='周'?n*7:n;
    return back?span(day(-days),day(1-days),relative[0]):span(day(1-days),day(1),relative[0]);
  }
  const date=q.match(/去年|前年|今年|上个?月|本月|这个月|上周|本周|这周|昨天|前天|今天/);
  if(date){
    const [w]=date;
    if(w.endsWith('年')){const year=y-({去年:1,前年:2,今年:0})[w];return span(+new Date(year,0,1),+new Date(year+1,0,1),w);}
    if(w.endsWith('月')){const i=w.startsWith('上')?-1:0;return span(month(i),month(i+1),w);}
    if(w.endsWith('周')){const start=-((now.getDay()+6)%7)-(w==='上周'?7:0);return span(day(start),day(start+7),w);}
    const i=({昨天:-1,前天:-2,今天:0})[w];return span(day(i),day(i+1),w);
  }
  return {start:0,end:+now+1,rest:q,label:'全部已保存记录'};
}
