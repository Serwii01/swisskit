const cacheName='swisskit-v1';
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['/es/','/en/','/mark.svg'])));
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('swisskit-')&&key!==cacheName).map(key=>caches.delete(key))))]));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const response=await fetch(request);
      if(response.ok && response.type==='basic') await cache.put(request,response.clone()).catch(()=>{});
      return response;
    }catch{
      const saved=await cache.match(request);
      if(saved)return saved;
      if(request.mode==='navigate')return Response.redirect(new URL(new URL(request.url).pathname.startsWith('/en/')?'/en/':'/es/',self.location.origin));
      return Response.error();
    }
  })());
});
