import {xy} from './pins.js'
export function tileScene(point,dest){
 const z0=16
 let z=z0,a,b
 do{
  a=xy(point,256*2**z);b=dest?xy(dest,256*2**z):a
  if(Math.abs(a[0]-b[0])<=250&&Math.abs(a[1]-b[1])<=132||z<=2)break
  z--
 }while(true)
 return {z,a,b,x:(a[0]+b[0])/2-160,y:(a[1]+b[1])/2-100}
}
export function map15(el,p,dest,T){
 const {z,a,b,x,y}=tileScene([p.lat,p.lng],dest)
 if(![x,y,...a,...b].every(Number.isFinite))return
 let box=el.querySelector('.geo15')
 if(!box){
  box=document.createElement('div');box.className='geo15';box.dir='ltr'
  box.innerHTML='<div class=tiles15></div><i class=driver15></i><i class=target15></i><a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'
  const key=document.createElement('small');key.textContent=dest?T('الأزرق السائق • البرتقالي نقطة الاستلام أو الوصول','Blue driver • Orange next endpoint'):T('الأزرق موقع السائق','Blue driver position');key.className='key15';el.append(box,key)
 }
 const tiles=box.firstChild,keep=new Set()
 for(let i=Math.floor(x/256);i<=Math.floor((x+320)/256);i++)for(let j=Math.floor(y/256);j<=Math.floor((y+200)/256);j++){
  if(i<0||j<0||i>=2**z||j>=2**z)continue
  const id=z+'/'+i+'/'+j
  let img=[...tiles.children].find(t=>t.dataset.id===id)
  if(!img){img=new Image();img.alt='';img.dataset.id=id;img.src='https://tile.openstreetmap.org/'+id+'.png';tiles.append(img)}
  keep.add(img);img.style.left=(256*i-x)/3.2+'%';img.style.top=(256*j-y)/2+'%'
 }
 for(const img of [...tiles.children])if(!keep.has(img))img.remove()
 for(const [cls,pos] of [['driver15',a],['target15',b]]){
  const pin=box.querySelector('.'+cls)
  pin.hidden=cls==='target15'&&!dest
  pin.style.left=(pos[0]-x)/3.2+'%';pin.style.top=(pos[1]-y)/2+'%'
 }
}
