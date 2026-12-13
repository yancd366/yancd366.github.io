let homeRemoveId='',homeUndoRemoval=null,homeSpaceContext=null,homeFindText='';
let homeError='',homeErrorMode='remember';
let homeText='',homeResult=null,homeRows=[],homeBusy=false,homeStage='',homeStale=false,homeAudio='',homeAudioMode='remember',homeRecording=false,homeRecordMode='remember',homeRecorder=null,homeStream=null,homeTimer=null,homeStopSuppressed=false;
let homeFiltersOpen=false,homeEditing=false,homeSeconds=0,homeTicker,homeStarting=false;
function homeQuestion(text){
  // The same question should work in both fields, including “我把钥匙放哪儿了”.
  return /哪(?:里|儿|个位置|个房间|个柜子|边|一层|一格)|[在放收搁存到]哪|什么地方|什么位置|何处|找不到|没找到|不见了|帮我找|查一下/.test(text)
    && !!D.findQuery(text);
}
function homeStatus(mode){
  const live=homeRecording&&homeRecordMode===mode;
  return `${live?'<p class="record-status" role="status">正在录音 · <span id="home-clock">'+homeSeconds+'</span> 秒</p>':''}
    ${homeStage&&homeRecordMode===mode?`<p class="process-status" role="status">${esc(homeStage)}</p>`:''}
    ${homeError&&homeErrorMode===mode?`<p class="action-error" role="alert">${esc(homeError)}</p>`:''}
    ${homeAudio&&homeAudioMode===mode&&!homeBusy?btn('重试刚才的录音','home-audio','','small'):''}`;
}
function homePage(){
  const review=homeResult&&!homeEditing&&!homeStale;
  const locked=homeBusy||homeRecording||homeStarting;
  const off=locked?'disabled':'';
  const recording=homeRecording&&homeRecordMode==='remember';
  const asking=homeRecording&&homeRecordMode==='find';
  const retry=homeResult||homeStale;
  const place=homeSpaceContext?`<span class="memory-context">${glyph('pin')}${esc(homeSpaceContext.name)}
    ${btn('×','home-clear-space','aria-label="清除已选空间"','icon-btn')}</span>`:'';
  const forms=`<section class="remember-box">
    <div class="row between"><h1>记一下</h1>${place||'<span class="subtle">说一句，或拍张照</span>'}</div>
    <textarea id="home-text" class="remember-input" aria-label="记一下，一句话描述" maxlength="4000"
      placeholder="比如，备用钥匙在卧室书桌右边的抽屉里" ${off}>${esc(homeText)}</textarea>
    <div class="remember-primary">
      ${btn(recording?'■ 说完了':glyph('mic')+(homeStarting&&homeRecordMode==='remember'?'开启中…':'录音'),'home-record',`data-mode="remember" ${recording?'':off}`,'speak')}
      ${recording?'':btn(homeBusy&&homeRecordMode==='remember'?'处理中…':retry?'重新理解':homeQuestion(homeText)?'查找':'帮我记住','home-understand',off,'primary')}
    </div>
    ${homeStatus('remember')}
    <div class="quick-links">
      <label class="btn">${glyph('photo')}拍照<input id="home-camera-file" type="file" accept="image/*" capture="environment" hidden ${off}></label>
      <label class="btn">${glyph('image')}截图<input id="home-screenshot-file" type="file" accept="image/*" hidden ${off}></label>
      ${btn(glyph('pen')+'手动记','record',off)}
    </div></section>`;
  app.innerHTML=`<section class="web-home">
    <div class="home-start">
      ${review?`<div class="review-head row between"><h1>核对后保存</h1><div class="row">${btn('改原话','home-amend','','small')}${btn('放弃','home-discard','','small')}</div></div>
        <p class="draft-quote">${esc(homeText)}</p>${homeReview()}`:forms}
      <section class="find-box">
        <form id="home-find-form" class="find-entry">
          <label for="search">找一下</label>
          <div class="search-line">
            <input id="search" name="question" type="search" enterkeyhint="search" aria-label="搜索物品" maxlength="200" placeholder="我的钥匙在哪儿？" value="${esc(homeFindText)}" ${off}>
            ${btn(asking?'■ 结束':glyph('mic'),'home-record',`data-mode="find" aria-label="${asking?'说完了':'语音查找'}" ${asking?'':off}`,'find-voice')}
            ${asking?'':`<button type="submit" class="btn primary" ${off}>查找</button>`}
          </div></form>${homeStatus('find')}
      </section>
      <div class="home-shortcuts" aria-label="常用功能">
        ${btn(glyph('layers')+'多图记柜子','scene-start','aria-label="多图记柜子或架子"')}
        ${btn(glyph('box')+'批量装箱','packing-start')}
        ${btn(glyph('food')+'食物临期','supplies-open','data-kind="food"')}
        ${btn(glyph('medicine')+'家庭药箱','supplies-open','data-kind="medicine"')}
      </div>
    </div>
    <section class="home-recent">
      <div class="row between list-title"><div><b id="result-title">最近的记忆</b> <span id="result-count" class="count"></span></div>
        ${btn((filter==='unknown'?'待补 / 待找':esc(store.rooms().find(r=>r.id===filter)?.name||'全部'))+' ﹀','home-filters',`aria-expanded="${homeFiltersOpen}"`,'small')}
      </div>
      <div class="filters" ${homeFiltersOpen?'':'hidden'}>${[['all','全部'],['unknown','待补 / 待找']].concat(store.rooms().map(r=>[r.id,r.name])).map(([id,name])=>`<button class="pill ${filter===id?'active':''}" data-action="filter" data-id="${esc(id)}">${esc(name)}</button>`).join('')}</div>
      <div class="stack" id="results"></div>
      <p class="muted local-hint">记录与照片保存在本机浏览器，请到设置定期备份。</p>
    </section></section>`;
  homeResults();
}
function homeField(label,key,value,i,type='text'){return `<div class="field section"><label class="label" for="home-${key}-${i}">${label}</label><input id="home-${key}-${i}" data-home-index="${i}" data-key="${key}" value="${esc(value)}" type="${type}" ${type==='number'?'min="1" max="999" step="1"':''} maxlength="200"></div>`;}
function homeReview(){const rooms=store.rooms(),selected=homeRows.filter(r=>r.selected).length;return `<section class="draft-review"><div class="draft-state">待确认 · 尚未入库</div>${homeStale?'<div class="hint">原话已变化，请重新理解后再保存。</div>':''}${D.locationWarnings(homeResult,homeRows).map(w=>`<p class="muted">${esc(w)}</p>`).join('')}${homeRows.map((r,i)=>`<div class="card draft-card"><div class="row between"><b>${esc(r.name)} × ${esc(r.quantity)}</b>${btn(r.selected?'✓ 已选':'已跳过','home-select',`data-index="${i}" aria-pressed="${r.selected}"`,'small')}</div>${['药品','食物'].includes(r.category)&&r.action!=='purchased'?btn('去'+(r.category==='药品'?'药箱':'食物专栏')+'核对期限','home-supply',`data-index="${i}"`,'small primary section'):''}<div class="location">${esc(r.action==='placed'?(r.roomIndex>=0?rooms[r.roomIndex].name+' › '+r.placeName:'房间待补充'):r.action==='purchased'?'待收货':'已持有，位置待补')}</div>${r.locationLabel?`<p class="muted">${esc(r.locationReason)}：${esc(r.locationLabel)}</p>`:''}${r.needsLocationChoice?`<div class="hint section">你说的是哪一处位置？${r.locationOptions.map((o,j)=>btn(esc(o.label),'home-location-choice',`data-index="${i}" data-choice="${j}"`,'small section')).join('')}${btn('不是这些，手动补充','home-other-location',`data-index="${i}"`,'small section')}</div>`:r.needsRoom?`<div class="hint section">「${esc(r.placeName||'这个位置')}」在哪个房间？${rooms.map((room,j)=>btn(esc(room.name),'home-room-choice',`data-index="${i}" data-room="${j}"`,'small section')).join('')}</div>`:''}<div class="muted">${r.matchIndex?'更新已有档案':'新建物品'} · ${esc([r.category,r.color,r.clothingType,r.material,r.size,r.brand].filter(Boolean).join(' · '))}</div>${btn(r.expanded?'收起修改':'修改 / 选择已有物品','home-expand',`data-index="${i}"`,'small section')}${r.expanded?`<label class="label section" for="home-match-${i}">新建还是更新？</label><select id="home-match-${i}" data-home-index="${i}" data-key="matchIndex">${r.matchOptions.map((o,j)=>`<option value="${j}" ${j===r.matchIndex?'selected':''}>${esc(o.name)}</option>`).join('')}</select>${homeField('物品名称','name',r.name,i)}${homeField('数量','quantity',r.quantity,i,'number')}<label class="label section" for="home-category-${i}">分类</label><select id="home-category-${i}" data-home-index="${i}" data-key="category">${store.categories().map(c=>`<option ${c===r.category?'selected':''}>${esc(c)}</option>`).join('')}</select><label class="label section" for="home-action-${i}">记录状态</label><select id="home-action-${i}" data-home-index="${i}" data-key="action">${D.voiceActions.map(a=>`<option value="${a.value}" ${a.value===r.action?'selected':''}>${a.label}</option>`).join('')}</select>${r.action==='placed'?`<label class="label section" for="home-room-${i}">房间</label><select id="home-room-${i}" data-home-index="${i}" data-key="roomIndex"><option value="-1">请选择房间</option>${rooms.map((room,j)=>`<option value="${j}" ${j===r.roomIndex?'selected':''}>${esc(room.name)}</option>`).join('')}</select>${homeField('具体位置','placeName',r.placeName,i)}`:''}${homeField('颜色','color',r.color,i)}${homeField('款式','clothingType',r.clothingType,i)}${homeField('材质（可留空）','material',r.material,i)}`:''}</div>`).join('')||`<div class="hint">${esc(homeResult.summary||'没有可保存物品，可以补充名称、数量或位置。')}</div>`}${homeRows.length?btn('确认保存 '+selected+' 条','home-save',homeBusy||homeRecording||homeStale||!selected?'disabled':'','primary section commit'):''}</section>`;}
async function homeCall(route,body,options){return webCall(route,body,undefined,options);}
async function understandHome(){if(homeBusy)return;if(homeRecording){stopHomeRecording(false);return;}if(homeAudio&&homeAudioMode==='remember')return processHomeAudio();const text=homeText.trim();if(!text){homeError='先输入一句话，或点录音说出物品和位置。';homeErrorMode='remember';homePage();return;}homeError='';if(homeQuestion(text)){openFind(text);return;}homeRecordMode='remember';homeBusy=true;homeStale=true;homeStage='正在理解…';homePage();try{await interpretHome(text);}catch(e){homeError=e.message;homeErrorMode='remember';}finally{homeBusy=false;homeStage='';if(page==='home')homePage();}}
async function interpretHome(text){if(text.length>4000)throw new Error('内容较长，请精简到 4000 字以内后重新整理');homeStage='正在整理物品和位置…';const context=homeSpaceContext?.name||'',requestText=context?'当前已选空间：'+context+'。原话明确提到其他空间时按原话，否则用已选空间。\n用户原话：'+text:text;const result=await homeCall('/api/interpret',{transcript:requestText},{fresh:!!homeResult});const target=window.WhereitisSupplyRouting.only(result.items);if(target&&result.items.every(x=>x.action!=='purchased')){startSupplies(target,{text,context:'inventory',names:result.items.map(x=>x.name)});return;}if(context)result.items=result.items.map(r=>r.action==='placed'&&(!r.roomName||!text.includes(r.roomName))?{...r,roomName:context}:r);homeResult=result;homeEditing=false;homeRows=D.prepareLocatedDrafts(store,result,text+(homeSpaceContext?'\n已选空间：'+homeSpaceContext.name:'')).map(r=>({...r,expanded:r.action==='placed'&&!r.needsRoom&&!r.needsLocationChoice&&!r.placeName}));homeStale=false;if(page==='home')app.scrollTop=0;}
function stopHomeRecording(suppress=true){homeStopSuppressed=suppress;clearInterval(homeTicker);clearTimeout(homeTimer);if(homeRecorder?.state==='recording')homeRecorder.stop();if(homeStream)homeStream.getTracks().forEach(t=>t.stop());homeRecording=false;}
async function recordHome(mode){if(homeBusy||homeStarting)return;homeError='';homeRecordMode=mode;if(homeRecording){stopHomeRecording(false);return;}if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('此浏览器无法录音，可用键盘语音输入文字');return;}homeStarting=true;homePage();try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});homeStarting=false;if(page!=='home'){stream.getTracks().forEach(t=>t.stop());return;}homeStream=stream;const type=['audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t)),recorder=new MediaRecorder(stream,type?{mimeType:type}:undefined),chunks=[];homeRecorder=recorder;homeRecordMode=mode;homeStopSuppressed=false;recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=async()=>{clearInterval(homeTicker);clearTimeout(homeTimer);stream.getTracks().forEach(t=>t.stop());homeRecording=false;try{homeAudio=await readAudioFile(new Blob(chunks,{type:recorder.mimeType}));homeAudioMode=mode;if(!homeStopSuppressed&&page==='home')processHomeAudio();else if(page==='home')homePage();}catch(e){toast(e.message);}};recorder.start();homeRecording=true;homeSeconds=0;
 homeTicker=setInterval(()=>{const node=document.getElementById('home-clock');if(node)node.textContent=String(++homeSeconds);},1000);homeAudio='';homeTimer=setTimeout(()=>stopHomeRecording(false),60000);homePage();}catch(e){homeStarting=false;stopHomeRecording(true);homeError='录音未开始，请检查麦克风权限，也可以直接打字';homeErrorMode=mode;if(page==='home')homePage();}}
async function processHomeAudio(){if(homeBusy||!homeAudio)return;homeBusy=true;homeError='';homeStage='正在转写…';homePage();try{const asr=await homeCall('/api/transcribe',{audioData:homeAudio});if(!String(asr.transcript||'').trim())throw new Error('没有听清录音，请重录或直接打字。');homeAudio='';if(homeAudioMode==='find'||homeQuestion(asr.transcript)){if(page==='home')openFind(asr.transcript);}else{homeText=homeText.trim()?homeText+'\n补充：'+asr.transcript:asr.transcript;await interpretHome(homeText);}}catch(e){homeError=e.message;homeErrorMode=homeAudioMode;}finally{homeBusy=false;homeStage='';if(page==='home')homePage();}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-action]');if(!t)return;const a=t.dataset.action;try{if(a==='home-discard'){
  if(confirm('放弃尚未保存的这批草稿和原话？')){homeResult=null;homeText='';homeRows=[];homeStale=false;homeEditing=false;homeError='';homePage();app.scrollTop=0;}
 }else if(a==='home-filters'){homeFiltersOpen=!homeFiltersOpen;homePage();}else if(a==='home-amend'){homeEditing=true;homePage();app.scrollTop=0;document.querySelector('#home-text')?.focus();}
else if(a==='home-record')recordHome(t.dataset.mode);else if(a==='home-understand')understandHome();else if(a==='home-audio')processHomeAudio();else if(a==='home-location-choice'){const i=Number(t.dataset.index);homeRows[i]=D.chooseDraftLocation(store,homeRows[i],Number(t.dataset.choice));homePage();}else if(a==='home-room-choice'){const i=Number(t.dataset.index);homeRows[i]=D.chooseDraftRoom(store,homeRows[i],Number(t.dataset.room));homePage();}else if(a==='home-other-location'){const i=Number(t.dataset.index);homeRows[i]={...D.clearDraftLocation(homeRows[i]),expanded:true};homePage();}else if(a==='home-expand'){homeRows[Number(t.dataset.index)].expanded=!homeRows[Number(t.dataset.index)].expanded;homePage();}else if(a==='home-select'){homeRows[Number(t.dataset.index)].selected=!homeRows[Number(t.dataset.index)].selected;homePage();}else if(a==='home-save'){if(homeBusy||homeRecording||homeStale||homeAudio)throw new Error('内容有变化，请重新理解后再保存');if(homeRows.some(x=>x.selected&&x.action!=='purchased'&&['食物','药品'].includes(x.category)))throw new Error('请到食物 / 药品专栏核对期限后记入');const inputs=D.voiceInputs(store,homeRows,homeText);store.batchRecord(inputs);homeEditing=false;homeSpaceContext=null;homeText='';homeError='';query='';filter='all';homeFiltersOpen=false;homeRows=[];homeResult=null;homeStale=false;homePage();showSection('#results > :first-child');toast('已记下 '+inputs.length+' 条');}else if(a==='home-clear-space'){homeSpaceContext=null;homeStale=!!homeResult;homePage();}else if(a==='home-remove-menu'){homeRemoveId=homeRemoveId===t.dataset.id?'':t.dataset.id;homeResults();}else if(a==='home-remove'){const item=store.item(t.dataset.id);store.removeItem(item.id,t.dataset.reason);homeUndoRemoval={id:item.id,name:item.name};homeRemoveId='';webRemovalUndo=homeUndoRemoval;homeUndoRemoval=null;homeResults();showRemovalUndo();}else if(a==='home-undo-remove'){store.restoreItem(homeUndoRemoval.id);homeUndoRemoval=null;homePage();toast('已恢复，位置请核对');}else if(a==='home-missing'){const item=store.item(t.dataset.id);if(item?.known){store.event(item.id,'missing',null,null,'首页查找，用户确认未找到');homeResults();toast('已标为待确认');}}else if(a==='record-ai'){homeText=document.querySelector('#quick').value;go('home');understandHome();}else if(a==='record-audio'){go('home');recordHome('remember');}}catch(err){toast(err.message);}});
document.addEventListener('input',e=>{if(e.target.id==='home-text'){homeText=e.target.value;const understand=document.querySelector('[data-action="home-understand"]');if(understand)understand.textContent=homeQuestion(homeText)?'查找':homeResult?'重新理解':'帮我记住';if(homeResult){homeStale=true;const save=document.querySelector('[data-action="home-save"]');if(save)save.disabled=true;}}else if(e.target.dataset.homeIndex!==undefined&&e.target.tagName==='INPUT'){const r=homeRows[Number(e.target.dataset.homeIndex)],key=e.target.dataset.key;if(key==='placeName'){Object.assign(r,D.clearDraftLocation(r));r.locationMention=e.target.value;}r[key]=e.target.value;if(key==='material'){r.materialSource='manual';r.materialEvidence='你手动填写';}}});
document.addEventListener('change',e=>{if(e.target.dataset.homeIndex===undefined||e.target.tagName!=='SELECT')return;try{const i=Number(e.target.dataset.homeIndex),key=e.target.dataset.key;if(key==='matchIndex')homeRows[i]=D.fillVoiceMatch(store,homeRows[i],Number(e.target.value));else if(key==='roomIndex')homeRows[i]=D.chooseDraftRoom(store,homeRows[i],Number(e.target.value));else {homeRows[i][key]=e.target.value;if(key==='action')homeRows[i]={...D.clearDraftLocation(homeRows[i]),action:e.target.value};}homePage();}catch(err){toast(err.message);}});

document.addEventListener('click',e=>{const t=e.target.closest('[data-action="home-supply"]');if(!t)return;const r=homeRows[Number(t.dataset.index)];startSupplies(r.category==='药品'?'medicine':'food',{text:homeText,context:'inventory',names:[r.name]});});
