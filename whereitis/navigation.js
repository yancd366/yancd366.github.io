// Web navigation keeps local context in memory. Never put names, photos or queries in URLs.
const webTabs = [
  ['home','home','记与找'], ['rooms','rooms','空间'],
  ['collections','grid','专栏'], ['care','care','养护']
];
const webGlyphs = {
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z',
  rooms:'M3 20V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v15H3ZM12 3v17M8.5 11v2m7-2v2M6 20v2m12-2v2',
  grid:'M4 3h5v7H3V4q0-1 1-1ZM14 3h6q1 0 1 1v6h-7ZM3 14h6v7H4q-1 0-1-1ZM14 14h7v6q0 1-1 1h-6Z',
  care:'M12 21S2.5 15 2.5 8.5C2.5 3 9 1.5 12 6c3-4.5 9.5-3 9.5 2.5C21.5 15 12 21 12 21ZM6 11h3l2-3 2 6 2-3h3',
  settings:'M10 3h4l.6 2.2 2 .9 2-.9 2.1 3.5-1.6 1.7v3.2l1.6 1.7-2.1 3.5-2-.9-2 .9L14 21h-4l-.6-2.2-2-.9-2 .9-2.1-3.5 1.6-1.7v-3.2L3.3 8.7l2.1-3.5 2 .9 2-.9ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  mic:'M9 6a3 3 0 1 1 6 0v5a3 3 0 1 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v3m-3 0h6',
  pin:'M12 22S4 14.7 4 9.5a8 8 0 1 1 16 0c0 5.2-8 12.5-8 12.5ZM15 9.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 5 5',
  photo:'M3 8q0-2 2-2h3l1.5-2h5L16 6h3q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 5 5 4-4 4 4M16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  pen:'m4 16 12-12q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1Zm10-10 4 4M13 21h8',
  box:'m3 7 9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4m-9 4v10M8 5l9 4v4',
  food:'M12 7C1 2 2 15 7 20q2 2 5 0 3 2 5 0c5-5 6-18-5-13Zm0 0c0-3 2-5 5-5M8 3q4 0 4 4',
  medicine:'M5 6h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V8q0-2 2-2Zm4 0V3h6v3m-3 4v6m-3-3h6',
  next:'M4 12h15m-6-6 6 6-6 6',back:'m15 5-7 7 7 7',
  help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 9a3 3 0 1 1 5 2.2c-1 1-2 1-2 2.3M12 17h.01',
  layers:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5'
};
function glyph(key){
  return `<svg aria-hidden="true" class="glyph" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${webGlyphs[key]}"/></svg>`;
}
const webTrail = [];
function render(){
  const isTab=webTabs.some(([p])=>p===page);
  const active=isTab?page:webTrail[0]?.page;
  const back=document.querySelector('#back');
  back.classList.toggle('hidden',isTab);
  back.innerHTML=glyph('back');
  const actions=document.querySelector('#header-actions');
  if(actions)actions.innerHTML=(page==='home'?btn(glyph('help'),'show-guide','aria-label="使用例子"','icon-btn'):'')+
    (page!=='settings'&&!findContext?btn(glyph('settings'),'nav','data-page="settings" aria-label="设置" title="设置"','icon-btn'):'');
  nav.innerHTML=webTabs.map(([p,i,l])=>`<button data-action="nav" data-page="${p}" ${active===p?'aria-current="page" class="active"':''}>${glyph(i)}${l}</button>`).join('');
  nav.hidden=page==='find'||!!(findContext&&['item','record','supplies'].includes(page));
  app.dataset.page=page;
  ({home,find:findPage,rooms,care,guide:guidePage,settings,record,item:detail,collections,collection,
    recognize:recognizePage,voice:voicePage,space:spacePage,place:placePage,room:roomPage,container:containerPage,
    packing:packingPage,supplies:suppliesPage,scene:scenePage,storageUpdate:storageUpdatePage,inventory:roomInventory})[page]();
}
function go(target,mode='push'){
  if(page==='record' && target!=='record' && mode!=='saved')rememberManual();
  if(page==='packing' && target!=='packing')pausePacking();
  if(target==='settings'&&webRemovalUndo){
    document.getElementById('removal-undo')?.remove();webRemovalUndo=null;
  }
  const old=page, last=webTrail.at(-1);
  if(old!==target)document.querySelector('#toast').classList.remove('visible');
  // Search owns its question and its own browser-history entries.
  if((mode==='tab'&&target!=='settings')||target==='home')webTrail.length=0;
  else if(old!==target && mode!=='back' && old!=='find' && target!=='find'){
    if(last?.page===target && (mode==='saved'||['room','recognize','container'].includes(target)))webTrail.pop();
    else if(mode!=='saved')webTrail.push({page:old,scroll:app.scrollTop||0,itemId,spaceRoomId,containerId,filter});
  }
  findBeforeGo(old,target);
  webLeavePage(old,target);
  if(old==='supplies'&&target!==old)stopSupplyRecording(true);
  if(old==='packing'&&target!==old)stopPackingRecording(true);
  if(old==='collection'&&target!==old)stopCollectionRecording(true);
  if(old==='home'&&target!==old)stopHomeRecording();
  if(old==='voice'&&target!==old)stopVoiceRecording();
  if(old==='container'&&target!==old)stopContainerRecording();
  page=target;
  editing='';
  render();
  app.scrollTop=0;
  window.scrollTo({top:0,behavior:'instant'});
}
function webBack(){
  if(page==='recognize'&&scanCropEditor){scanCropEditor=null;recognizePage();return;}
  if(page==='place'&&placeReturnStack.length){placeDraft=placeReturnStack.pop();placePage();return;}
  if(findContext&&['find','item','record','supplies'].includes(page)){findBack();return;}
  const prev=webTrail.pop();
  if(!prev){go('home','tab');return;}
  if(prev.page==='item')itemId=prev.itemId;
  if(prev.page==='container')containerId=prev.containerId;
  if(['room','inventory'].includes(prev.page))spaceRoomId=prev.spaceRoomId;
  if(prev.page==='home')filter=prev.filter;
  go(prev.page,'back');
  app.scrollTop=prev.scroll;
}
function showSection(selector){
  const section=app.querySelector(selector);
  if(!section)return;
  section.scrollIntoView({block:'nearest',behavior:'instant'});
}
function roomInventory(){
  const room=store.rooms().find(r=>r.id===spaceRoomId);
  if(!room){go('rooms','tab');return;}
  app.innerHTML=`<section class="inventory"><div class="row between"><h1>${esc(room.name)}</h1>
    ${btn('记录物品','space-remember',`data-room="${esc(room.id)}"`,'small primary')}</div>
    <div class="row between list-title"><b id="result-title">全部物品</b><span class="count" id="result-count"></span></div>
    <div class="stack" id="results"></div></section>`;
  homeResults();
}

