import {validatePack} from './content-pack.js';
// A recipient uses their normal account session. The separate, short-lived
// drop credential is displayed only here and never stored in app state.
import {browserSyncContext} from './sync-browser.js';
import {createAccountClient} from './account-client.js';
import {esc} from './ui.js';

export function createInbox({showModal,receive,toast}){
  const sheet=document.getElementById('sheet');
  let busy=false;
  const button=(text,action,style='secondary')=>`<button class="${style} full" type="button" data-inbox="${action}">${text}</button>`;
  const panel=(title,html)=>showModal(title,`<section class="pack-menu" data-inbox-page>${html}</section>`);
  const closeCode=()=>{const code=sheet.querySelector('#drop-code');if(code&&!sheet.open)code.value='';};
  sheet.addEventListener('close',closeCode);
  function home(){
    const who=browserSyncContext();
    if(!who){
      panel('云端收件箱',`<p>登录自己的邀请账号后，可以接收待核对资料。文件导入无需登录。</p>
        <button class="primary full" data-action="account">账号与云备份</button>`);
      return;
    }
    panel('云端收件箱',`<p>当前账号 · ${esc(who.scope.displayName)}</p>
      <p>收到的内容先保存在收件箱。核对并勾选后才会加入你的库。</p>
      ${button('查看待接收资料','list','primary')}
      ${button('申请一次性投递码','prepare')}
      <p>投递方只能提交一个候选包，不能查看、修改你的资料。请勿提供账号登录码。</p>`);
  }
  async function handle(b){
    if(busy)return;
    const action=b.dataset.inbox;
    if(action==='home'){home();return;}
    if(action==='prepare'){
      panel('确认申请投递码',`<p>投递码有效期 24 小时，只能投递一份资料。仅交给你信任的整理方。</p>${button('生成一次性投递码','issue','primary')}${button('返回','home')}`);return;
    }
    if(action==='copy'){
      await navigator.clipboard.writeText(sheet.querySelector('#drop-code').value);
      b.textContent='已复制';return;
    }
    const ctx=browserSyncContext();
    if(!ctx)return home();
    const {session}=ctx,client=createAccountClient(session.serviceOrigin),id=b.dataset.id;
    const current=()=>b.isConnected&&sheet.open&&browserSyncContext()?.session.token===session.token;
    busy=true;b.disabled=true;
    try{
      if(action==='issue'){
        const grant=await client.issueDrop(session);
        if(current())panel('一次性投递码',`<p>有效至 ${esc(new Date(grant.expiresAt).toLocaleString('zh-CN'))}。关闭后不会保留明文。</p>
          <label>投递码<textarea readonly id="drop-code" autocomplete="off" rows="4">${esc(grant.code)}</textarea></label>
          ${button('复制投递码','copy','primary')}${button('返回收件箱','home')}`);
      }
      if(action==='list'){
        const result=await client.listInbox(session);
        if(current())panel('待接收资料',`<p>${result.items.length?'点开资料包逐条核对。':'还没有收到资料包。'}</p>
          ${result.items.map(x=>`<button class="secondary full" data-inbox="read" data-id="${esc(x.id)}">${esc(new Date(x.createdAt).toLocaleString('zh-CN'))} · ${Math.ceil(x.bytes/1024)} KB · 查看</button>`).join('')}
          ${button('刷新','list')}${button('返回收件箱','home')}`);
      }
      if(action==='read'){
        const pack=validatePack((await client.readInbox(session,id)).pack);
        if(!current())return;
        panel(pack.name,`<p>${pack.entries.length} 项资料 · ${pack.images.length} 张配图</p>
          <button class="primary full" data-inbox-review>核对并选择</button>
          ${button('返回列表','list')}
          <button class="secondary danger full" data-inbox="discard" data-id="${esc(id)}">移除云端副本</button>`);
        if(sheet.querySelector('[data-inbox-review]'))sheet.querySelector('[data-inbox-review]').onclick=()=>{
          if(browserSyncContext()?.session.token===session.token)receive(pack,{session,id});else home();
        };
      }
      if(action==='discard'){
        panel('移除待接收资料？',`<p>只移除此账号收件箱里的资料包，不影响已导入的内容。</p>
          <button class="secondary danger full" data-inbox="remove" data-id="${esc(id)}">确认移除</button>${button('取消','list')}`);
      }
      if(action==='remove'){
        await client.removeInbox(session,id);
        if(current())home();
      }
    }finally{busy=false;b.disabled=false;}
  }
  sheet.addEventListener('click',e=>{
    const b=e.target.closest('button[data-inbox]');if(!b)return;
    handle(b).catch(error=>{
      if(!sheet.open||!b.isConnected)return;
      const area=b.closest('.pack-menu');
      if(!area)return toast('暂时无法访问云端收件箱。');
      area.querySelector('[role=alert]')?.remove();
      area.insertAdjacentHTML('afterbegin',`<p class="notice error" role="alert">${esc(error.message||'操作未完成，请稍后再试。')}</p>`);
    });
  });
  function accepted({session,id},message){
    if(browserSyncContext()?.session.token!==session.token)return;
    panel('已保存到本机',`<p>${esc(message)}</p><p>云端副本仍留在收件箱。开启同步后，已保存条目会随账号同步。</p>
      <button class="primary full" data-action="close">保留副本并完成</button>
      <button class="secondary full" data-inbox="discard" data-id="${esc(id)}">移除云端副本</button>`);
  }
  return {home,accepted};
}
