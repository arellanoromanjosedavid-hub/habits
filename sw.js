// Keeps a copy of the page on the device. Your data is handled separately, by Firestore's own offline copy.
const NAME='habits-1',SDK='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const FONT='https://fonts.googleapis.com/css2?family=Baskervville:wght@400;600&display=swap';
const PAGE=['./','cloud.js?v=3','manifest.json','icon-180.png','icon-192.png','icon-512.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(NAME);
  await Promise.all([...PAGE.map(async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(u);await c.put(u,r)}),...['app','auth','firestore'].map(n=>c.add(SDK+n+'.js'))]);
  try{const r=await fetch(FONT),t=await r.clone().text();await c.put(FONT,r);await Promise.all([...t.matchAll(/url\((https:[^)]+)\)/g)].map(m=>c.add(m[1])))}catch{}
})())});
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('habits-')&&k!==NAME)await caches.delete(k);await clients.claim()})()));
// newest version when there is a connection, the saved one when there isn't or it is very slow
async function fresh(key,url){
  const c=await caches.open(NAME),net=fetch(url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
  net.catch(()=>{});
  const old=()=>c.match(key).then(r=>r||c.match(key,{ignoreSearch:true}));
  try{const r=await Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]);if(r.ok)return r;return await old()||r}catch{return await old()||net}
}
async function saved(q){const c=await caches.open(NAME),r=await c.match(q.url);if(r)return r;const n=await fetch(q);if(n.ok)c.put(q.url,n.clone());return n}
addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(q.mode==='navigate'&&u.origin===location.origin)e.respondWith(fresh('./','./'));
  else if(u.origin===location.origin)e.respondWith(fresh(q.url,q.url));
  else if(u.href.startsWith(SDK)||u.hostname==='fonts.gstatic.com'||u.href===FONT)e.respondWith(saved(q));
});
