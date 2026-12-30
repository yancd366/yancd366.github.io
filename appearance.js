// A classic head script on both entry points. Apply the local choice before
// first paint, independently of accounts, sync, backup and the training draft.
(()=>{
  const key='xundong.appearance.v1';
  const themes=[
    ['rock','岩馆深色','炭黑 · 青柠','#151819'],
    ['paper','留白笔记','米白 · 墨黑 · 赭红','#fcfaf5'],
    ['pine','松针青','雾白 · 松绿 · 青苔','#f6f8f2'],
    ['clay','杏桃','杏白 · 赤陶 · 咖啡','#fff6ed'],
    ['dusk','暮山紫','浅藤 · 桑葚 · 雾紫','#f9f6fc']
  ];
  const root=document.documentElement;
  const active=()=>root.dataset.theme||'rock';
  function apply(value,temporary=false){
    const [id,,,color]=themes.find(([k])=>k===value)||themes[0];
    if(id==='rock')delete root.dataset.theme;
    else root.dataset.theme=id;
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.content=color;
    for(const panel of document.querySelectorAll('xd-theme-picker'))panel.update(temporary);
  }
  function load(){
    let value;
    try{value=localStorage.getItem(key);}catch{}
    apply(value);
  }
  load();
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)load();});
  window.addEventListener('pageshow',e=>{if(e.persisted)load();});

  customElements.define('xd-theme-picker',class extends HTMLElement{
    connectedCallback(){
      this.innerHTML=themes.map(([id,name,description])=>
        '<button type="button" class="appearance-option" data-palette="'+id+'">'+
        '<span class="appearance-art" aria-hidden="true"></span>'+
        '<span class="appearance-label">'+name+'<small>'+description+'</small></span>'+
        '<span class="appearance-check" aria-hidden="true">✓</span></button>'
      ).join('')+'<p class="appearance-scope" role="status"></p>';
      this.update();
      this.onclick=e=>{
        const id=e.target.closest('button[data-palette]')?.dataset.palette;
        if(!themes.some(([k])=>k===id))return;
        let temporary=false;
        try{localStorage.setItem(key,id);}catch{temporary=true;}
        apply(id,temporary);
      };
    }
    update(temporary=false){
      for(const button of this.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.palette===active()));
      this.querySelector('p').textContent=temporary?'浏览器无法保存，仅本次生效。':'配色保存在当前浏览器。';
    }
  });
})();
