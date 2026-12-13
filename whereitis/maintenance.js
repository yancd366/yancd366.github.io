const MAINT=window.WhereitisCare;
function freshCareDraft(){return {editingCareId:'',open:false,kind:'cleaning',objectType:'other',name:'',roomId:'',intervalDays:'',note:'',photo:'',brand:'',model:'',shoeType:'',batteryType:'',batteryCount:'',batteryStatus:'unknown',itemId:''};}
let careDraft=freshCareDraft(),careRecordId='',carePhotoBusy=false,carePhotoError='';
const careDay=raw=>{const d=raw?new Date(raw):new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function maintenancePage(){const d=careDraft,rows=store.care();app.innerHTML=`<div class="row between"><h1>${d.open?(d.editingCareId?'修改养护资料':'添加养护对象'):careRecordId?'记录一次':'养护记录'}</h1>
 ${careRecordId?'':btn(d.open?'收起':'＋ 添加对象','care2-toggle','','small primary')}</div>
 ${d.open||careRecordId?'':`<div class="tags section">${btn('换电池','care2-preset','data-kind="battery"','small')}${btn('鞋子清洗','care2-preset','data-object="shoes"','small')}${btn('冰箱清洁','care2-preset','data-name="冰箱"','small')}${btn('除螨 / 喷洒','care2-preset','data-kind="mite" data-name="床垫除螨"','small')}</div>`}
 ${d.open?`<form id="care2-form" class="card section">${d.photo?`<img class="scan-photo" src="${esc(d.photo)}" alt="本对象照片">`:''}<label class="btn small">${carePhotoBusy?'正在识别…':'添加照片'}<input id="care2-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden ${carePhotoBusy?'disabled':''}></label>${d.photo?btn('分析照片','care2-analyze',carePhotoBusy?'disabled':'','small')+btn('移除照片','care2-remove-photo','','small section'):''}${carePhotoError?`<p class="hint">${esc(carePhotoError)}</p>`:''}${field('对象名称','name',d.name,'白色跑鞋、遥控器…')}<div class="manual-grid"><div class="field"><label class="label" for="care2-kind">养护类型</label><select id="care2-kind" name="kind">${MAINT.kinds.map(k=>`<option value="${k.value}" ${k.value===d.kind?'selected':''}>${k.label}</option>`).join('')}</select></div><div class="field"><label class="label" for="care2-room">空间 · 选填</label><select id="care2-room" name="roomId"><option value="">空间稍后补</option>${roomOptions(d.roomId)}</select></div></div> ${d.editingCareId?'':`<div class="manual-grid care-when">
 <label>本次动作<select name="firstType">${d.kind==='battery'?`<option value="replaced">更换电池</option><option value="checked" ${d.firstType==='checked'?'selected':''}>仅检查电量</option>`:`<option value="${MAINT.kind(d.kind).event}">${esc(MAINT.kind(d.kind).action)}</option>`}</select></label>
 <label>实际完成日期<input type="date" name="firstDate" max="${careDay()}" value="${esc(d.firstDate||careDay())}"></label>
 </div>`}
 <details class="extra-fields" ${d.editingCareId||d.more?'open':''} id="care-more"><summary>${d.kind==='battery'?'电量、规格与提醒':'更多资料与提醒'}</summary>${d.kind==='battery'?`<div class="care-power"><label class="label" for="care2-status">电量 · 由你确认</label><select id="care2-status" name="batteryStatus">${MAINT.batteryStates.map(b=>`<option value="${b.value}" ${b.value===d.batteryStatus?'selected':''}>${b.label}</option>`).join('')}</select></div>`:''}${d.kind==='battery'?`<div class="manual-grid">${field('电池规格 · 选填','batteryType',d.batteryType,'7号 / AAA')}${field('节数 · 选填','batteryCount',d.batteryCount,'可留空','number')}</div>`:''}${d.objectType==='shoes'?`<div class="manual-grid section">${field('品牌 · 需核对','brand',d.brand,'可留空')}${field('鞋型 · 需核对','shoeType',d.shoeType,'跑鞋、板鞋…')}</div>${field('准确型号 · 选填','model',d.model,'以鞋标 / 鞋盒 / 订单核对')}<p class="muted">每双单独记录，准确型号请核对鞋标或订单。</p>`:''}${field('提醒间隔（天）· 可留空','intervalDays',d.intervalDays,'留空只记历史','number')}${field('备注 · 选填','note',d.note,'喷剂名称、护理要求…')}<label class="label" for="care2-item">关联已有物品 · 选填</label><select id="care2-item" name="itemId"><option value="">不关联库存，单独记养护</option>${store.items().map(x=>`<option value="${esc(x.id)}" ${x.id===d.itemId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></details>
 <div class="row section care-submit commit">
 ${d.editingCareId?'':`<button type="submit" value="only" ${carePhotoBusy?'disabled':''}>仅建档</button>`}
 <button type="submit" class="btn primary grow" value="record" ${carePhotoBusy?'disabled':''}>${d.editingCareId?'保存资料修改':'建档并记录这一次'}</button></div></form>`:''}
 <div class="stack section" ${d.open?'hidden':''}>${rows.map(c=>`<div class="card care-card" data-care="${esc(c.id)}" ${careRecordId&&careRecordId!==c.id?'hidden':''}><div class="row">${c.photo?`<img class="care-cover" src="${esc(c.photo)}" alt="${esc(c.name)}">`:''}<div class="grow"><b>${esc(c.name)}</b><div class="muted">${esc(c.kindLabel)} · ${esc(c.roomName)}</div></div><span class="badge ${c.due?'warn':''}">${c.paused?'已暂停':c.kind==='battery'&&c.batteryStatus==='low'?'低电':c.due?'建议核对':c.history.length?'已记录':'仅建档'}</span></div><p class="location">${c.lastLabel}：${c.lastAt?careDay(c.lastAt):'还没有完成记录'}</p><div ${careRecordId?'hidden':''}>${c.kind==='battery'?`<p class="muted">${esc(c.batteryType||'规格待补充')} ${c.batteryCount?c.batteryCount+'节':''} · 电量：${c.batteryStatusLabel}</p>`:''}<p class="muted">${c.intervalDays?'每 '+c.intervalDays+' 天检查，到期不代表已经脏了或没电。':'只记历史，不设固定提醒。'}</p><p class="muted">${esc(c.note)}</p></div><div class="row between">${careRecordId?'':btn('编辑资料','care2-edit',`data-id="${esc(c.id)}"`,'small')}${!c.paused?btn(careRecordId===c.id?'取消本次':'＋ 记录一次','care2-record',`data-id="${esc(c.id)}"`,careRecordId?'small':'small primary'):''}</div>${careRecordId===c.id&&!c.paused?`<form id="care2-record-form" class="hint section" data-id="${esc(c.id)}"><label class="label" for="care-record-date">实际完成日期</label><input id="care-record-date" name="date" type="date" value="${careDay()}" max="${careDay()}" required>${c.kind==='battery'?`<div class="manual-grid"><div><label class="label section" for="care-record-type">动作</label><select id="care-record-type" name="type"><option value="replaced">更换电池</option><option value="checked">只检查电量</option></select></div><div><label class="label section" for="care-record-status">检查后状态</label><select id="care-record-status" name="batteryStatus">${MAINT.batteryStates.map(b=>`<option value="${b.value}">${b.label}</option>`).join('')}</select></div></div><details><summary>更正规格和节数</summary><div class="manual-grid section">${field('本次规格','batteryType',c.batteryType,'可留空')}${field('节数','batteryCount',c.batteryCount||'','可留空','number')}</div></details>`:''}${field('本次备注','note','','选填')}<button type="submit" class="btn primary section commit">确认记录</button></form>`:''}${c.history.length?`<details class="care-history"><summary>历史记录 · ${c.history.length} 次</summary>`:''}${c.history.map(h=>`<div class="muted">${careDay(h.at)} · ${h.type==='checked'?'检查电量':h.type==='replaced'?'更换电池':c.actionLabel}${h.note?' · '+esc(h.note):''}</div>`).join('')}${c.history.length?'</details>':''}</div>`).join('')||'<div class="empty">先选一个对象就好：遥控器电池、常穿的鞋，或冰箱。</div>'}</div><p class="muted section">打开应用时查看提醒。电量由你记录，周期可按需要设置。</p>`;}
document.addEventListener('input',e=>{if(e.target.closest('#care2-form')&&e.target.name)careDraft[e.target.name]=e.target.value;});
document.addEventListener('change',async e=>{if(e.target.closest('#care2-form')&&e.target.name)careDraft[e.target.name]=e.target.value;if(e.target.id==='care2-kind'){maintenancePage();return;}if(e.target.id!=='care2-photo')return;const file=e.target.files[0];if(!file)return;try{
   const original=careDraft;
   const path=await packingImage(file);
   if(original!==careDraft)return;
   original.photo=path;carePhotoError='';
 }catch(error){carePhotoError=error.message;}
 if(page==='care')maintenancePage();
});
document.addEventListener('toggle',e=>{if(e.target.id==='care-more'&&e.target.isConnected)careDraft.more=e.target.open;},true);
async function analyzeCarePhoto(){
 if(!careDraft.photo||carePhotoBusy)return;
 try{const target=careDraft,photoPath=careDraft.photo,before={name:careDraft.name,brand:careDraft.brand,shoeType:careDraft.shoeType};carePhotoBusy=true;carePhotoError='';maintenancePage();const result=await homeCall('/api/recognize',{imageData:careDraft.photo,kind:'photo',categoryHint:careDraft.objectType==='shoes'?'鞋履':'家电'});if(careDraft!==target||careDraft.photo!==photoPath)return;if(result.items.length===1){const values={name:result.items[0].name,brand:result.items[0].brand||'',shoeType:result.items[0].clothingType||''};for(const key of Object.keys(values))if(careDraft[key]===before[key])careDraft[key]=values[key];}else carePhotoError='照片里有多个对象或看不清，请填写这一条要记录的名称。';}catch(error){carePhotoError=error.message+'；照片会保留，可手动填写。';}finally{carePhotoBusy=false;if(page==='care')maintenancePage();}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-action]');if(!t)return;const a=t.dataset.action;if(carePhotoBusy&&a.startsWith('care2-'))return;if(a==='care2-analyze')analyzeCarePhoto();else if(a==='care2-edit'){const c=store.care().find(x=>x.id===t.dataset.id);careDraft={...c,open:true,roomId:c.roomId||'',itemId:c.itemId||'',intervalDays:c.intervalDays||'',batteryCount:c.batteryCount||'',editingCareId:c.id};maintenancePage();app.scrollTop=0;}else if(a==='care2-remove-photo'){careDraft.photo='';carePhotoError='';maintenancePage();}else if(a==='care2-toggle'){if(!careDraft.open&&careDraft.editingCareId)careDraft=freshCareDraft();careRecordId='';careDraft.open=!careDraft.open;maintenancePage();app.scrollTop=0;}else if(a==='care2-preset'){careDraft={...freshCareDraft(),open:true,kind:t.dataset.kind||'cleaning',objectType:t.dataset.object||'other',name:t.dataset.name||'',photo:'',brand:'',model:'',shoeType:''};carePhotoError='';maintenancePage();app.scrollTop=0;}else if(a==='care2-record'){careRecordId=careRecordId===t.dataset.id?'':t.dataset.id;maintenancePage();if(careRecordId)app.scrollTop=0;else showSection(`[data-care="${t.dataset.id}"]`);}});
function completedAt(day){
 if(!day||day>careDay())throw new Error('请选择实际完成日期');
 return day===careDay()?new Date().toISOString():new Date(day+'T12:00:00').toISOString();
}
document.addEventListener('submit',e=>{
 if(!['care2-form','care2-record-form'].includes(e.target.id))return;
 e.preventDefault();
 if(carePhotoBusy)return;
 try{
  const data=Object.fromEntries(new FormData(e.target));
  let id=e.target.dataset.id,notice='已记录';
  if(e.target.id==='care2-form'){
   const input={...careDraft,...data};
   if(careDraft.editingCareId){
     id=careDraft.editingCareId;store.updateCare(id,input);notice='资料已更新';
   }else if(e.submitter?.value==='record'){
     // Validate both changes against a private snapshot before the single local write.
     const next=store.snapshot();
     id=MAINT.add(next,input,webNewId('care'));
     MAINT.record(next,id,{...input,type:data.firstType,at:completedAt(data.firstDate),dateOnly:true,note:''},webNewId('care_event'));
     store.importData(JSON.stringify(next));
     notice='已建档并记录这一次';
   }else{id=store.addCare(input);notice='已建档，尚未记录完成';}
   careDraft=freshCareDraft();carePhotoError='';
  }else store.recordCare(id,{...data,at:completedAt(data.date),dateOnly:true});
  careRecordId='';maintenancePage();showSection(`[data-care="${id}"]`);toast(notice);
 }catch(error){toast(error.message);}
});
