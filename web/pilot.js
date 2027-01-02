import {map15} from './live15.js'
import {areaKey} from './route.js'
export const coords=s=>s?.match(/\[(-?\d+\.\d+),(-?\d+\.\d+)\]$/)?.slice(1).map(Number)
export function km([a,b],[c,d]){
 const r=Math.PI/180
 return 12742*Math.asin(Math.sqrt(Math.min(1,Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2)))
}
export function forecast(rows,now){
 const areas=new Map(),day=86400000
 for(const j of rows){
  const age=Math.floor((now-j.created)/day)
  if(age<0||age>=28)continue
  const key=areaKey(j.src),a=areas.get(key)||{name:j.src,count:0,closed:0,lost:0,sum:0}
  a.count++;a.sum+=age<7?2:1
  if(j.state>=5){a.closed++;if(j.state===6)a.lost++}
  areas.set(key,a)
 }
 return [...areas.values()].sort((a,b)=>b.sum-a.sum).slice(0,6).map(x=>({...x,next:x.count>=10?(x.sum/35).toFixed(1):'—',risk:x.closed>=10?Math.round(100*x.lost/x.closed)+'%':'—'}))
}
export function groups(rows){
 const batches=[]
 for(const j of rows.filter(x=>x.state===1&&x.kind!==0).sort((a,b)=>a.scheduled-b.scheduled)){
  const found=batches.find(x=>j.scheduled-x[0].scheduled<=1800000&&areaKey(x[0].src)===areaKey(j.src)&&areaKey(x[0].dest)===areaKey(j.dest)&&j.vehicles.some(v=>x.every(t=>t.vehicles.includes(v))))
  if(found)found.push(j);else batches.push([j])
 }
 return batches.filter(x=>x.length>1)
}
export function wireLocation(api,T,say){
 const state=new Map()
 const label=(n,s)=>{if(n)n.textContent=s}
 document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-live]')
 if(!btn)return
 const id=btn.dataset.live,box=btn.parentElement.querySelector('output')
 if(state.has(id)){
  clearInterval(state.get(id));state.delete(id)
  label(btn,T('شارك موقعي','Share location'))
  label(box,T('المشاركة متوقفة','Sharing stopped'))
  try{await api('stopTracking',{id})}catch{say(T('ينتهي ظهور آخر موقع خلال دقيقة','Last position expires within one minute'))}
  return
 }
 if(!navigator.geolocation)return say(T('الموقع غير متاح','GPS unavailable'))
 if(!confirm(T('مشاركة موقعك مع العميل أثناء فتح الصفحة؟ آخر نقطة تختفي عنه بعد دقيقة من توقف التحديث.','Share with the customer while this page is open? Last point expires in one minute.')))return
 let busy=false
 function post(){
 if(document.hidden||busy)return
 const end=()=>{busy=false;label(box,T('تعذّر التحديث، راجع إذن الموقع','Unable to update. Check permissions.'))}
 busy=true
 navigator.geolocation.getCurrentPosition(async ({coords:c})=>{
 if(!state.has(id)||document.hidden){busy=false;return}
 try{await api('locate',{id,lat:c.latitude,lng:c.longitude,accuracy:c.accuracy});label(box,T('تم التحديث • دقة ± ','Updated • accuracy ± ')+Math.ceil(c.accuracy)+' m');busy=false}catch{clearInterval(state.get(id));state.delete(id);end();label(btn,T('شارك موقعي','Share location'))}
 },end,{timeout:9000,maximumAge:4000,enableHighAccuracy:true})
 }
 state.set(id,setInterval(post,12000));label(btn,T('إيقاف المشاركة','Stop sharing'));post()
 })
 async function refresh(){
 if(document.hidden)return
 for(const el of document.querySelectorAll('[data-position]')){
  try{
   const {point:p}=await api('position',{id:el.dataset.position})
   if(!p){label(el,T('موقع السائق غير متاح حاليًا','Driver location unavailable'));continue}
   const dst=coords(el.dataset.end)
   const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.href='https://www.google.com/maps/search/?api=1&query='+p.lat+','+p.lng
   a.textContent=T('موقع السائق','Driver location')+' ↗ · '+new Date(p.ts).toLocaleTimeString()+(dst?' · '+km([p.lat,p.lng],dst).toFixed(2)+T(' كم بخط مستقيم',' km straight-line'):'')
   if(p.accuracy!=null)a.textContent+=' · ±'+p.accuracy+' m'
   if(!el.querySelector('button')){
    const btn=document.createElement('button');btn.type='button';btn.className='small'
    btn.textContent=T('عرض الخريطة عبر OpenStreetMap','Show map via OpenStreetMap')
    btn.onclick=()=>{
     const on=el.dataset.open!=='1';el.dataset.open=on?'1':'0'
     btn.textContent=on?T('إخفاء الخريطة','Hide map'):T('عرض الخريطة عبر OpenStreetMap','Show map via OpenStreetMap')
     if(on)refresh();else el.querySelectorAll('.geo15,.key15').forEach(n=>n.remove())
    }
    el.dataset.open='0';el.replaceChildren(a,btn)
   }else el.firstChild.replaceWith(a)
   if(el.dataset.open==='1')map15(el,p,dst,T)
   const token=String(p.ts);el.dataset.sample=token
   clearTimeout(el.expiry15)
   el.expiry15=setTimeout(()=>{if(el.dataset.sample===token)label(el,T('انتهت صلاحية الموقع','Position expired'))},Math.max(0,60000-(p.age||0)))
  }catch{label(el,T('تعذّر تحديث الموقع','Location update failed'))}
 }
 }
 setInterval(refresh,12000)
 return ()=>{for(const btn of document.querySelectorAll('[data-live]'))if(state.has(btn.dataset.live))label(btn,T('إيقاف المشاركة','Stop sharing'));refresh()}
}
