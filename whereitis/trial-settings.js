function webTrialSettings(){
 const removed=store.removedItems().length;
 app.innerHTML=`<section class="web-settings">
 <h1>设置</h1>
 <div class="card hero section">
 <b>记录保存在当前浏览器</b>
 <p class="muted">云备份需主动上传。更换设备或清理浏览器前，请先备份。</p>
 </div>
 <details id="cloud-section" class="card section settings-details" ${cloud.status||cloud.error?'open':''}><summary>个人云备份 · ${cloud.session?'已登录':'登录与恢复'}</summary>
 <div id="cloud-panel">${cloudPanelHTML()}</div></details>
 <div class="card section backup-card"><div class="section-title">带照片的本机备份</div><p class="muted">仅含已保存的记录与照片，不含未提交的草稿。</p><div class="backup-actions">${btn('下载记录与照片','export','','primary')}<label class="btn">从备份恢复<input type="file" id="backup-file" accept=".json,application/json" hidden></label></div><p class="backup-warning">恢复会替换当前浏览器记录，请先保留备份。</p><details class="backup-details"><summary>备份包含哪些内容？</summary><p class="muted">包含已保存的物品、位置、日期、分层关系和照片，不包含未入库草稿。微信旧JSON中的本机照片路径不能在网页恢复为照片；从微信迁移请使用上方的个人云备份。</p></details></div>
 
 <details id="removed-section" class="card section settings-details"><summary>已移除的物品 · ${removed}</summary>${removedItemsHtml(true)}</details>
 <div class="card section"><label class="check-label"><input id="settings-ai-enabled" type="checkbox" ${aiPreferences.enabled()?'checked':''}>启用智能识别</label>
 <details class="settings-details"><summary>识别时会发送哪些内容？</summary><p class="muted">${esc(window.WhereitisPreferences.notice)}</p></details></div>
 <details class="card section settings-details"><summary>安装到桌面、录音与试用说明</summary><p class="muted">iPhone：用Safari打开，通过分享菜单添加到主屏幕。安卓：可查看浏览器的安装 / 添加到桌面选项。智能识别需联网；相机与录音由浏览器授权。微信内打开异常时，可改用Safari或Chrome。尚未接入Siri、自动云同步或离线通知。</p></details>
 <details class="card section settings-details"><summary>退出或清空</summary><p class="muted">退出不删除本机记录，原邀请码重新进入可继续查看。分享网址和试用邀请码即可邀请体验，请保密自己的个人云登录码及备份。</p><div class="settings-account-actions">${btn('退出试用','web-logout','','small')}${btn('清空本机全部记录','clear','','danger small')}</div></details>
 <p class="muted web-version section">在哪儿网页 v0.4.0</p></section>`;
}
document.addEventListener('click',async e=>{if(e.target.closest('[data-action="web-logout"]')){try{await window.WhereitisWeb.adapter.flush();const r=await fetch('/trial/logout',{method:'POST'});if(!r.ok)throw new Error('退出未完成，请重试');location.replace(window.WhereitisPages?.loginUrl||'/');}catch(e){toast(e.message);}}});
