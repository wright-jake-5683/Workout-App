// Cache only this edition's public application code and artwork. No journal requests.
const version = "kestrel-local-af870ae06f92f4fc";
const list = ["app.html","device.css","device.js","dish-0.webp","dish-1.webp","dish-10.webp","dish-11.webp","dish-2.webp","dish-3.webp","dish-4.webp","dish-5.webp","dish-6.webp","dish-7.webp","dish-8.webp","dish-9.webp","favicon.svg","fonts/BarlowCondensed_700Bold.ttf","fonts/BarlowCondensed_700Bold_Italic.ttf","fonts/DMSans_400Regular.ttf","fonts/DMSans_700Bold.ttf","icon.png","manifest.webmanifest","ridge.webp","small.png","touch.png"];
const scope = self.registration.scope;
const urls = list.map(file=>new URL(file,scope).href);
const home = new URL("app.html",scope).href;
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(version);
   for(let i=0;i<urls.length;i+=6){
     await Promise.all(urls.slice(i,i+6).map(async url=>{
       const response=await fetch(url,{cache:"reload",credentials:"same-origin"});
       if(!response.ok||new URL(response.url).origin!==self.location.origin)throw Error("Missing offline file");
       if(url.endsWith(".mp4")&&response.status!==200)throw Error("Incomplete home video");
       if(url===home){
         if(!(await response.clone().text()).includes('id="kestrel"'))throw Error("Sign in and reload");
       }else if(/text\/html/i.test(response.headers.get("content-type")||""))throw Error("Unavailable asset");
       const safe=response.redirected?new Response(await response.blob(),{headers:response.headers}):response;
       await cache.put(url,safe);
     }));
   }
 })());
});
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith("kestrel-local-")&&name!==version)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener("message",event=>{
 if(event.data==="verify"&&event.ports[0])event.waitUntil((async()=>{
   const files=(await (await caches.open(version)).keys()).map(r=>r.url);
   event.ports[0].postMessage(urls.every(url=>files.includes(url)));
 })());
});
// Safari probes the first bytes before requesting the rest of an offline movie.
async function movieResponse(found,range){
 const blob=await found.blob(),size=blob.size;
 const headers={"Content-Type":"video/mp4","Accept-Ranges":"bytes"};
 const m=range?.trim().match(/^bytes=(\d*)-(\d*)$/i);
 if(!m||(!m[1]&&!m[2]))return new Response(blob,{headers:{...headers,"Content-Length":String(size)}});
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
 const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(start>end)return new Response(null,{status:416,headers:{...headers,"Content-Range":"bytes */"+size}});
 return new Response(blob.slice(start,end+1),{status:206,headers:{...headers,
   "Content-Length":String(end-start+1),"Content-Range":"bytes "+start+"-"+end+"/"+size}});
}
self.addEventListener("fetch",event=>{
 const req=event.request, url=new URL(req.url);
 if(req.method!=="GET"||!url.href.startsWith(scope))return;
 const key=url.origin+url.pathname;
 const local=req.mode==="navigate"&&(key===scope||key===new URL("app",scope).href||key===home)?home:key;
 if(!urls.includes(local))return;
 event.respondWith((async()=>{
   const cache=await caches.open(version);
   const found=await cache.match(local);
   if(found&&local.endsWith(".mp4"))return movieResponse(found,req.headers.get("range"));
   return found||fetch(req);
 })());
});
