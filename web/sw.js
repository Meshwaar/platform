const version='meshwaar-static-15a'
const safe=['/offline.html','/arabic.woff2','/icon192.png','/icon512.png','/welcome.webp','/scene.webp','/rides.webp','/meals.webp']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 for(const path of safe.slice(0,3)){
  const r=await fetch(path,{cache:'reload'})
  if(!r.ok||r.redirected||r.type!=='basic')throw Error('Unavailable asset')
  await cache.put(path,r)
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('meshwaar-static-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return
 if(e.request.mode==='navigate'){
  e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')))
  return
 }
 if(!safe.includes(url.pathname)||url.search)return
 e.respondWith((async()=>{
  const cache=await caches.open(version),hit=await cache.match(e.request)
  if(hit)return hit
  const r=await fetch(e.request)
  if(r.ok&&r.type==='basic'&&!r.redirected&&r.headers.get('content-type')?.startsWith('image/'))await cache.put(e.request,r.clone()).catch(()=>{})
  return r
 })())
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil(self.clients.openWindow('/today'))
})
self.addEventListener('push',e=>{
 e.waitUntil(self.registration.showNotification('مشوار | Meshwaar',{body:'عندك تحديث جديد • New activity',tag:'meshwaar-activity',icon:'/icon192.png'}))
})
