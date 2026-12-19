const prefix='thuc-'+self.registration.scope;
const cacheName=prefix+'v9';
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await c.addAll(['./','index.html','portable.js','manifest.webmanifest','icon192.png','icon512.png',"https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm", "https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js", "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs", "js/app.js", "js/layout-engine.js", "js/ooxml-writer.js", "js/pdf-analyzer.js", "js/sample-pdf.js", "js/word-pdf.js", "styles.css"]);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!(r.url.startsWith(self.registration.scope)||r.url.startsWith('https://cdn.jsdelivr.net/')))return;
 e.respondWith((async()=>{
  const c=await caches.open(cacheName);
  try{
   const res=await fetch(r);
   if(res.ok && res.status===200 && !r.url.includes('?mau'))await c.put(r,res.clone()).catch(()=>{});
   return res;
  }catch(err){
   const cached=await c.match(r) || (r.mode==='navigate' && await c.match('./'));
   if(cached)return cached;
   throw err;
  }
 })());
});
