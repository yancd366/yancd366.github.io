const CACHE='xundong-shell-v57';
const ASSETS=['/','/styles.css','/app.js','/views.js','/ui.js','/domain.js','/catalog.js','/ai.js','/ai-direct.js','/skill-prompts.js','/training.js','/timing.js','/abilities.js','/knowledge.js','/creators.js','/saved-plans.js','/corpus.js','/activity-uses.js','/digest.js','/sources.js','/personal-activities.js','/media-store.js','/method-plan.js','/self-check.js','/ingest.js','/safety.js','/storage.js','/experience.js','/icon.svg','/manifest.webmanifest','/apple-touch-icon.png','/icon-192.png','/icon-512.png',...['entry','core','gym','bodyweight','convict','isometric','boxing','mobility','functional','foot-hand-rope'].map(x=>`/library/${x}.js`)];
ASSETS.push('/account.html','/account.css','/account-config.js','/account-scope.js','/account-client.js','/account-view.js','/account-portal.js','/cloud-backup.js');
ASSETS.push('/cloud-media.js','/source-media-cache.js');
ASSETS.push('/sync-data.js','/sync-metadata.js','/sync-controller.js','/sync-browser.js','/sync-view.js','/sync.css');
ASSETS.push('/free-training.js','/free-training-view.js','/free-training.css','/activity-history.js','/activity-media.js','/media-backup.js');
ASSETS.push('/activity-review.js','/image-compression.js');
ASSETS.push('/collection-search.js','/knowledge-presentation.js','/knowledge-cards.css');
ASSETS.push('/media-policy.js');
ASSETS.push('/knowledge-notebook.js','/knowledge-image-view.js','/share-review.js','/training-features.js');
ASSETS.push('/follow-along.js','/video-options.js','/follow-record.js','/follow-record-view.js');
ASSETS.push('/training-duration.js','/training-add.js','/training-clips.js','/clip-evidence.js','/training-identification.js','/identify-ui.js');
ASSETS.push('/library-browse.js');
ASSETS.push('/library-browser-view.js','/library-browser.css');
ASSETS.push('/assistant-core.js','/assistant-store.js','/assistant-controller.js','/assistant-view.js','/assistant-knowledge-card.js','/assistant.css');
ASSETS.push('/assistant-source.js');
ASSETS.push('/assistant-research.js','/assistant-io.js','/assistant-tasks.js','/assistant-scene-view.js','/assistant-plan.js');
ASSETS.push('/daily-practice.js');
ASSETS.push('/source-quality.js');
ASSETS.push('/source-feedback.js');
ASSETS.push('/topic-composer.js','/source-brief.js','/source-outline.js');
ASSETS.push('/planner-layout.js');
ASSETS.push('/activity-regions.js');
ASSETS.push('/source-extractions.js');
ASSETS.push('/movement-scenes.js','/scene-views.js','/scene-styles.css');
ASSETS.push('/scene-ai.js','/action-discovery.js','/action-discovery-view.js');
ASSETS.push('/training-studio.js','/training-studio-view.js');
ASSETS.push('/training-log-view.js','/training-record.css','/form-layout.css','/form-layout.js');
ASSETS.push('/pack-inbox.js','/pack-ui.js','/pack-images.js','/pack-extras.js','/content-pack.js','/pack.css');
ASSETS.push('/scene-pool.js','/scene-pool-view.js');
function safeResponse(path,response){
  if(!response.ok||response.redirected)return false;
  const mime=response.headers.get('content-type')||'';
  if(path.endsWith('.js'))return /javascript|ecmascript/.test(mime);
  if(path.endsWith('.css'))return /text\/css/.test(mime);
  if(path==='/'||path.endsWith('.html'))return /text\/html/.test(mime);
  return true;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const downloaded=await Promise.all(ASSETS.map(async path=>{
    const response=await fetch(path,{credentials:'same-origin',cache:'reload'});
    if(!safeResponse(path,response))throw new Error(`Offline asset unavailable: ${path}`);
    return [path,response];
  }));
  const cache=await caches.open(CACHE);
  await Promise.all(downloaded.map(([path,response])=>cache.put(path,response)));
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('xundong-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('message',event=>{
  if(event.data?.type!=='OFFLINE_STATUS'||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const ready=(await Promise.all(ASSETS.map(path=>cache.match(path)))).every(Boolean);
    event.ports[0].postMessage({ready,cache:CACHE});
  })());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/')||!ASSETS.includes(url.pathname))return;
  event.respondWith(fetch(event.request).then(response=>{
    if(!safeResponse(url.pathname,response))throw new Error('Static response not cacheable');
    const copy=response.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put(event.request,copy)));return response;
  }).catch(()=>caches.match(event.request).then(r=>r||Response.error())));
});
