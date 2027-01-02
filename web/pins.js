import {areaKey} from './route.js'
const mark=/\s*\[(-?\d{1,2}\.\d{5}),(-?\d{1,3}\.\d{5})\]$/
const rad=Math.PI/180
export const xy=([a,b],n)=>[(b+180)/360*n,(1-Math.asinh(Math.tan(a*rad))/Math.PI)/2*n]
export const ll=([x,y],n)=>[Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad,360*x/n-180]
const read=v=>v?.match(mark)?.slice(1).map(Number)
export function pinLinks(addresses,T){
 const a=read(addresses.from),b=read(addresses.to)
 const dir=a&&b?'<a class="btn small" rel="noopener noreferrer" target="_blank" href="https://www.google.com/maps/dir/?api=1&origin='+a.join(',')+'&destination='+b.join(',')+'">'+T('الاتجاهات على خرائط جوجل','Directions in Google Maps')+' ↗</a>':''
 return dir+['from','to'].map((key,i)=>{
 const pin=read(addresses[key])
 return pin?'<a class="btn small" rel="noopener noreferrer" target="_blank" href="https://www.google.com/maps/search/?api=1&query='+pin.join(',')+'">'+(i?T('خريطة الوصول','Destination map'):T('خريطة الاستلام','Pickup map'))+' ↗</a>':''
 }).join('')
}
export function bindPins(T,popup,places=[],api){
 for(const input of document.querySelectorAll('form[data-op=new] input[name=detail],form[data-op=new] input[name=from],form[data-op=new] input[name=to],form[data-op=address] input[name=detail],form[data-op=savePlace] input[name=detail]')){
 if(input.type==='hidden'||input.readOnly||input.disabled||input.dataset.mapped)continue
 input.dataset.mapped='1'
 const region=input.closest('.fields')?.querySelector('[name=area]')||input.form.elements[input.name==='from'?'src':input.name==='to'?'dest':'area']
 const open=document.createElement('button')
 open.type='button';open.className='small map9'
 open.textContent=T('◎ تحديد على الخريطة','◎ Pick on map')
 input.parentElement.after(open)
 open.onclick=()=>{
 const icon=path=>'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
 const pinIcon30=icon('M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10')
 popup(`<div class="pick30">
 <header><i>${pinIcon30}</i><div><h2>${T('حدّد مكانك','Choose a location')}</h2><span>${T('ابحث بالاسم أو حدّد على الخريطة','Search or choose a point on the map')}</span></div></header>
 <div class="search30"><input id=find9 maxlength=4096 autocomplete=off dir=auto aria-label="${T('بحث عن مكان','Location search')}" placeholder="${T('اسم المكان أو رابط خرائط جوجل','Place or Maps link')}"><button type=button id=world9>${T('بحث','Search')}</button></div>
 <div id=list9 class=stack></div>
 <div class="tools30">
 <button id=gps9>${icon('M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M12 1V6M12 18V23M1 12H6M18 12H23M14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12')}${T('موقعي الآن','Locate me')}</button>
 <button id=tiles9>${icon('M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22')}${T('الخريطة','Map')}</button>
 <button type=button id=paste9>${icon('M8 5H4V22H20V5H16M8 3H16V7H8ZM8 12H16M8 16H14')}${T('لصق الرابط','Paste link')}</button>
 <a aria-label="Google Maps" id=google9 target="_blank" rel="noopener noreferrer">${icon('M10 4H4V20H20V14M13 3H21V11M21 3L10 14')}Google</a>
 </div>
 <p id=acc9 role=status></p>
 <div id=map9 dir=ltr hidden></div>
 <div id=zoom9 hidden><button aria-label="Zoom in" id=plus9>+</button><button aria-label="Zoom out" id=minus9>−</button><a href="https://www.openstreetmap.org/copyright" target="_blank" rel=noopener>© OpenStreetMap</a></div>
 <div class=point30><span id=coords9 dir=ltr></span><button id=reset9 type=button>${T('مسح الدبوس','Clear pin')}</button></div>
 <label>${T('اسم الشارع أو علامة قريبة','Street or landmark')}<input id=street9 maxlength=135 autocomplete=off></label>
 <button class=primary id=use9 disabled>${T('تأكيد العنوان','Use address')}</button>
 <details><summary>${T('خصوصية الموقع','Location privacy')}</summary>${T('الخريطة بتشارك المنطقة المعروضة مع OpenStreetMap. البحث بالاسم بيبعته لـ Photon، والخادم بيفتح الروابط المختصرة.','OpenStreetMap receives the map area, Photon receives search terms and our server resolves short links.')}</details>
 </div>`)
 const $=id=>document.getElementById(id+'9'),map=$('map'),msg=$('acc'),street=$('street'),use=$('use')
 street.value=input.value.replace(mark,'')
 let pos=read(input.value),center=pos||[30.297,30.976],z=pos?17:14,version=0
 let leaflet,marker,library
 const find=$('find'),list=$('list')
 let selected='',query=0
 const results=rows=>{
 list.replaceChildren()
 for(const row of rows.slice(0,6)){
 const btn=document.createElement('button')
 btn.type='button';btn.textContent=row.name
 btn.onclick=()=>{
 selected=row.coordinate?'':row.name.slice(0,70);find.value=selected
 street.value=(row.coordinate?street.value:row.detail||selected).replace(mark,'').slice(0,135)
 pos=row.coords||read(row.detail)
 if(pos){center=pos;z=17;map.hidden=false;$('zoom').hidden=false}
 list.replaceChildren();msg.textContent=pos?'':T('كمّل العنوان أو حدد نقطة','Complete address or pin');draw()
 }
 list.append(btn)
 }
 if(!rows.length)list.textContent=T('مفيش نتيجة. اكتب العنوان تحت أو جرّب البحث الخارجي.','No result. Enter details below or search externally.')
 }
 $('paste').onclick=async()=>{
  try{const data=await navigator.clipboard.readText();if(!find.isConnected)return;find.value=data.slice(0,4096);find.oninput()}
  catch{find.focus();msg.textContent=T('الصق الرابط يدويًا في خانة البحث','Paste manually into search')}
 }
 find.oninput=async()=>{
 const current=++query;selected='';pos=undefined;version++;if(marker){marker.remove();marker=null};google()
 let raw=find.value.trim()
 if(/https?:\/\//i.test(raw)||/^[0-9٠-٩.-]+\s*[,،]\s*[0-9٠-٩.-]+$/.test(raw)){
  list.replaceChildren();pos=undefined;draw();use.disabled=true
  try{
   const link=raw.match(/https?:\/\/[^\s]+/i)?.[0]
   if(link&&/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//.test(link)){
    msg.textContent=T('بنفتح رابط المكان…','Resolving link…')
    raw=(await api('mapLink',{url:link})).url
   }
   if(!find.isConnected||query!==current)return
   const parsed=googlePoint(raw)
   if(!parsed)throw Error()
   pos=center=parsed.point;z=17;selected=parsed.name||'';find.value=selected||region?.value||''
   if(selected)street.value=selected
   if(parsed.approx)selected=''
   map.hidden=false;$('zoom').hidden=false
   msg.textContent=parsed.approx?T('دي نقطة وسط الخريطة. راجع الدبوس قبل التأكيد.','Map center only. Check the pin.'):T('تم تحديد المكان. راجع الدبوس واكتب تفاصيل العنوان.','Check the pin and add details.')
   draw()
  }catch{if(query===current){find.value='';msg.textContent=T('الرابط مش محدد نقطة. انسخ الإحداثيات من خرائط جوجل أو اختار يدويًا.','No point found. Copy coordinates or select manually.');use.disabled=false}}
  return
 }
 use.disabled=false
 const k=areaKey(find.value)
 if(!k){list.replaceChildren();return}
 const pair=k.match(/^(-?\d{1,2}\.\d+)[,، ]+(-?\d{1,3}\.\d+)$/)
 if(pair&&Math.abs(+pair[1])<85&&Math.abs(+pair[2])<=180){
  results([{name:T('استخدام الإحداثيات','Use coordinates'),coords:pair.slice(1).map(Number),coordinate:true}]);return
 }
 results(places.filter(x=>areaKey(x.name).includes(k)).sort((a,b)=>Number(areaKey(b.name)===k)-Number(areaKey(a.name)===k)))
 }
 find.value=region?.value||''
 if(find.value&&!pos)results(places.filter(x=>areaKey(x.name).includes(areaKey(find.value))))
 find.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('world').click()}}
 $('world').onclick=async()=>{
 const q=find.value.trim()
 if(q.length<2){find.focus();msg.textContent=T('اكتب اسم المكان الأول','Enter a place first');return}
 if(q.includes('://')||googlePoint(q))return find.oninput()
 const seq=++query
 const local=places.filter(x=>areaKey(x.name).includes(areaKey(q))&&read(x.detail))
 const exact=local.find(x=>areaKey(x.name)===areaKey(q))
 if(exact){results([exact,...local.filter(x=>x!==exact)]);list.firstElementChild.click();return}
 list.textContent=T('جاري البحث…','Searching…')
 try{
 const url=new URL('https://photon.komoot.io/api/')
 url.search=new URLSearchParams({lat:'30.297',lon:'30.976',limit:'15',q:q.slice(0,120),bbox:'24.7,21.7,36.95,31.95'})
 const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7500)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(seq!==query||!find.isConnected)return
 const rows=data.features.map(({geometry:g,properties:p})=>({name:[...new Set([p.name,p.street,p.city,p.state].filter(Boolean))].join('، '),coords:[g.coordinates[1],g.coordinates[0]]})).filter(x=>x.name&&x.coords.every(Number.isFinite))
 const score=x=>(areaKey(x.name).includes(areaKey(q))?0:100)+Math.hypot(x.coords[0]-30.297,x.coords[1]-30.976)
 rows.sort((a,b)=>score(a)-score(b))
 const choices=[...local,...rows]
 results(choices)
 if(choices.length===1||choices.length&&areaKey(choices[0].name.split('،')[0])===areaKey(q)&&choices.filter(x=>areaKey(x.name.split('،')[0])===areaKey(q)).length===1)list.firstElementChild.click()
 else if(choices.length){
  const first=choices[0]
  center=first.coords||read(first.detail);map.hidden=false;$('zoom').hidden=false;z=16
  await draw()
  if(leaflet&&seq===query)leaflet.setView(center,z)
  msg.textContent=T('اختار النتيجة الصح لتثبيت الدبوس','Select a result to pin it')
 }else msg.textContent=T('جرّب خرائط جوجل وانسخ رابط المكان','Try Google Maps and paste a link')
 }catch{if(seq===query){results(local);msg.textContent=T('البحث الخارجي غير متاح. افتح جوجل وانسخ الرابط أو الإحداثيات.','Search unavailable. Paste a Google link or coordinates.')}}
 }
 function google(){
  const q=find.value.trim()
  $('google').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(pos?pos.join(','):q.includes(',')?q:[q,'مركز أشمون','المنوفية','مصر'].filter(Boolean).join('، '))
 }
 function pin(point){
  query++;pos=center=[point.lat,point.lng]
  msg.textContent=T('راجع الدبوس قبل تأكيد العنوان','Confirm the position before saving')
  draw()
 }
 async function draw(){
  const v=++version
  google()
  $('reset').hidden=!pos
  use.disabled=false
  $('coords').textContent=pos?pos.map(x=>x.toFixed(5)).join(', '):T('اضغط على الخريطة أو اكتب العنوان يدويًا','Tap the map or enter a manual address')
  if(map.hidden)return
  try{
   library ||= await import('./leaflet19.js')
   if(v!==version||!map.isConnected)return
   if(!leaflet){
    leaflet=library.map(map,{attributionControl:false,zoomControl:false,maxZoom:19,minZoom:6,worldCopyJump:true})
    leaflet.setView(center,z)
    library.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'origin',updateWhenIdle:true}).on('tileerror',()=>{msg.textContent=T('تعذّر تحميل بعض الشوارع. جرّب خرائط جوجل أو اكتب العنوان.','Map partially unavailable. Try Google Maps or type your address.')}).addTo(leaflet)
    leaflet.on('click',e=>pin(e.latlng.wrap()))
    leaflet.on('zoomend',()=>z=leaflet.getZoom())
    map.closest('dialog').addEventListener('close',()=>leaflet.remove(),{once:true})
   }
   leaflet.invalidateSize()
   if(marker)marker.remove()
   if(pos){
    leaflet.setView(pos,z,{animate:false})
    marker=library.marker(pos,{draggable:true,icon:library.divIcon({className:'marker19',iconSize:[32,32],iconAnchor:[16,32]}),title:T('اسحب الدبوس','Drag the pin')}).addTo(leaflet)
    marker.on('dragend',e=>pin(e.target.getLatLng().wrap()))
   }
  }catch{msg.textContent=T('اكتب العنوان يدويًا أو افتح خرائط جوجل','Use a manual address or Google Maps')}
 }
 $('reset').onclick=()=>{
  version++;query++;pos=undefined;selected='';find.value='';list.replaceChildren()
  input.value=input.value.replace(mark,'');input.dispatchEvent(new Event('input',{bubbles:true}))
  msg.textContent=T('اتمسح الدبوس من العنوان','Pin removed');draw()
 }
 $('tiles').onclick=()=>{map.hidden=false;if(find.value.trim()&&!pos){draw();return $('world').click()}$('zoom').hidden=false;draw()}
 $('plus').onclick=()=>leaflet?.zoomIn()
 $('minus').onclick=()=>leaflet?.zoomOut()
  $('gps').onclick=()=>{
 const fail=()=>{if(before!==version)return;msg.textContent=T('تعذّر تحديد موقعك. راجع إذن الموقع أو اختار يدويًا.','GPS unavailable. Allow location or pick manually.')}
 query++;const before=++version
 if(!navigator.geolocation)return fail()
 msg.textContent=T('جاري تحديد الموقع…','Locating…')
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
 if(!map.isConnected||before!==version)return
 selected='';find.value='';list.replaceChildren();pos=center=[c.latitude,c.longitude];map.hidden=false;$('zoom').hidden=false;z=17;msg.textContent=T('دقة تقريبية بالمتر ± ','Approximate accuracy in metres ± ')+Math.ceil(c.accuracy);draw()
 },fail,{enableHighAccuracy:true,timeout:12000})
 }
 use.onclick=()=>{
 if(!pos&&find.value.includes('://')){msg.textContent=T('راجع الرابط أولًا','Check the link first');return}
 if(!street.value.trim()&&pos)street.value=selected||region?.value||T('موقع على الخريطة','Pinned point')
 if(!street.value.trim()){street.focus();msg.textContent=T('اكتب اسم الشارع أو علامة قريبة','Enter a landmark');return}
 if(region&&(selected||!region.value))region.value=selected||find.value.trim()||street.value.trim().slice(0,60)
 input.value=street.value.trim()+(pos?' ['+pos.map(x=>x.toFixed(5)).join(',')+']':'')
 input.dispatchEvent(new Event('input',{bubbles:true}));map.closest('dialog').close()
 }
 draw()
 }
 }
}

export function googlePoint(value){
 const raw=value.trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/،/g,',')
 let name='',coords=raw,approx=false
 if(raw.includes('://')){
  try{
   const u=new URL(raw.match(/https:\/\/[^\s]+/i)?.[0])
   if(!/^(?:(?:maps|www)\.)?google\.(com|com\.eg)$/.test(u.hostname)||u.username||u.password)return null
   const path=decodeURIComponent(u.pathname),exact=path.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
   const place=path.match(/\/place\/([^/]+)/)?.[1]?.replace(/\+/g,' ')
   if(place&&!/^-?[\d.]+,/.test(place))name=place.slice(0,60)
   coords=exact?exact.slice(1).join(','):u.searchParams.get('destination')||u.searchParams.get('query')||u.searchParams.get('q')||place||''
   if(!/^-?[\d.]+,/.test(coords)){
    const center=path.match(/@(-?[\d.]+,-?[\d.]+)/)
    if(!center)return null
    coords=center[1];approx=true
   }
  }catch{return null}
 }
 const m=coords.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/)
 if(!m||Math.abs(+m[1])>=85||Math.abs(+m[2])>180)return null
 return {name,point:m.slice(1).map(Number),approx}
}
