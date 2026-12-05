// CardSlinger Capture v1.10.1
const CACHE = 'cardslinger-capture-v1.10.1';
const SHELL = new URL('./index.html', self.registration.scope).href;
const ASSETS = ['./assets/css/app.css','./assets/js/app.js','./assets/js/install.js','./index.html','./manifest.webmanifest','./assets/icons/favicon.svg','./assets/icons/favicon.ico','./assets/icons/icon-32.png','./assets/icons/icon-180.png','./assets/icons/icon-192.png','./assets/icons/icon-512.png','./assets/icons/icon-maskable-512.png'];
const ASSET_URLS = new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install', event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate', event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('cardslinger-capture-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
// Prefer the network so publishing a new release does not strand users on an older cached page.
self.addEventListener('fetch', event=>{
 const request=event.request;const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 const path=url.href.split(/[?#]/)[0];
 const isAppNavigation=request.mode==='navigate'&&(path===self.registration.scope||path===SHELL);
 if(!isAppNavigation&&!ASSET_URLS.has(path))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);const key=isAppNavigation?SHELL:path;
  try{const response=await fetch(request,{cache:'no-cache'});if(response.ok){try{await cache.put(key,response.clone());}catch(err){console.warn('Cache update failed',err);}return response;}
   if(response.status<500)return response;
  }catch(err){}
  return (await cache.match(key))||new Response('CardSlinger is offline and not cached yet.',{status:503,headers:{'Content-Type':'text/plain'}});
 })());
});
