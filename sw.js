/* خدمة تشغيل التطبيق من غير نت.
   بتخزّن صفحة التطبيق نفسها (نت-فرست: أي نسخة جديدة توصل أول ما النت يرجع)
   وكمان خط الإيموجي وملفات الخط اللي التطبيق استخدمها فعلاً.
   كل حاجة تانية (فايربيز، كلاوديناري) بتسيبها للشبكة زي ما هي. */
const V='uc-shell-v1';
const SHELL=['./','./index.html'];

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V);
    for(const u of SHELL){
      try{await c.add(new Request(u,{cache:'reload'}))}catch(err){}
    }
    try{await self.skipWaiting()}catch(err){}
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)));
    try{await self.clients.claim()}catch(err){}
  })());
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  let url;try{url=new URL(req.url)}catch(err){return}

  /* الخطوط: من الكاش الأول، روابطها ثابتة ومش بتتغير */
  if(url.host==='fonts.googleapis.com'||url.host==='fonts.gstatic.com'){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const hit=await c.match(req);
      if(hit)return hit;
      try{
        const r=await fetch(req);
        if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone()).catch(()=>{});
        return r;
      }catch(err){
        return hit||Response.error();
      }
    })());
    return;
  }

  /* نفس الموقع */
  if(url.origin===location.origin){
    if(req.mode==='navigate'){
      e.respondWith((async()=>{
        try{
          const r=await fetch(req);
          if(r&&r.ok){const c=await caches.open(V);c.put('./index.html',r.clone()).catch(()=>{})}
          return r;
        }catch(err){
          const c=await caches.open(V);
          return (await c.match('./index.html'))||(await c.match('./'))||(await c.match(req))||Response.error();
        }
      })());
      return;
    }
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const hit=await c.match(req);
      if(hit)return hit;
      try{const r=await fetch(req);if(r&&r.ok)c.put(req,r.clone()).catch(()=>{});return r}
      catch(err){return Response.error()}
    })());
    return;
  }

  /* فايربيز / كلاوديناري / أي حاجة برّه: للشبكة زي ما هي */
});
