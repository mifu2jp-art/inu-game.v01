/* オフラインで遊ぶための仕組み。最初に開いたとき、下のファイルをすべて端末に保存する。
   VERSION が変わると新しい版として扱われる。値は tools/version.py がファイルの中身から決める。 */
const VERSION='a4f6c3d367',NAME='wanwan-'+VERSION,FONT='wanwan-font';
const FILES=['./','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','js/three.min.js','js/bird.js','js/dog-mesh.js','js/dog.js','js/pond.js','js/garden.js','js/game.js','js/sound.js','js/walk.js','js/walk-view.js','js/treat.js','js/treat-view.js','js/ui.js','js/app.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('wanwan-')&&k!==NAME&&k!==FONT)await caches.delete(k);await clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='swap')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){                       // 文字の形は、一度使ったものを残しておく
    e.respondWith(caches.open(FONT).then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.ok||n.type==='opaque')c.put(r,n.clone());return n}));return}
  if(u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
  e.respondWith(caches.open(NAME).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
