import {sameArea,areaKey} from './route.js'
import {localDay} from './audit.js'
export function pricing(rows,b,now){
 const matches=rows.filter(x=>x.state===5&&x.kind===b.kind&&x.fare>0&&sameArea(x.src,b.src)&&sameArea(x.dest,b.dest)&&b.vehicles.includes(x.vehicle))
 const ranked=matches.map(x=>({fare:x.fare,weight:1/(1+Math.abs(x.stops.length-b.stops.length)+Math.abs(x.items.length-b.items.length)+Math.max(0,now-x.updated)/2592000000)})).sort((a,b)=>b.weight-a.weight).slice(0,21).sort((a,b)=>a.fare-b.fare)
 if(ranked.length<3)return null
 const q=f=>{let rest=f*ranked.reduce((s,x)=>s+x.weight,0);for(const x of ranked)if((rest-=x.weight)<=0)return x.fare;return ranked.at(-1).fare}
 return {low:q(.25),price:q(.5),high:q(.75),n:ranked.length}
}
export function tomorrow(rows,now){
 const base=Date.parse(localDay(now)+'T12:00Z'),index=new Map(),areas=new Map()
 for(let i=0;i<4;i++)index.set(new Date(base-(6+7*i)*86400000).toISOString().slice(0,10),i)
 for(const row of rows){
  const i=index.get(localDay(row.created));if(i===undefined)continue
  const k=areaKey(row.src),a=areas.get(k)||{name:row.src,days:[0,0,0,0]}
  a.days[i]++;areas.set(k,a)
 }
 return [...areas.values()].filter(x=>x.days.filter(Boolean).length>=2).map(x=>({...x,expected:x.days.reduce((s,v,i)=>s+v*(4-i),0)/10})).sort((a,b)=>b.expected-a.expected).slice(0,6)
}
export function backtest(rows,now){
 const ordered=rows.filter(x=>x.state===5&&x.vehicle&&x.fare>0).sort((a,b)=>a.updated-b.updated)
 const errors=[]
 for(const x of ordered.slice(-100)){
  const sample=ordered.filter(t=>t.updated<x.created)
  const quote=pricing(sample,{...x,vehicles:[x.vehicle]},x.created)
  if(quote)errors.push(quote.price-x.fare)
 }
 const demand=[]
 const first=Math.min(...rows.map(x=>x.created))
 const base=Date.parse(localDay(now)+'T12:00Z')
 for(let i=1;i<=14;i++){
  const day=base-86400000*i
  if(day-first<28*86400000)continue
  const past=rows.filter(t=>localDay(t.created)<localDay(day))
  const actual=rows.filter(t=>localDay(t.created)===localDay(day))
  for(const p of tomorrow(past,day-86400000))demand.push(p.expected-actual.filter(t=>sameArea(t.src,p.name)).length)
 }
 const score=values=>({n:values.length,mae:values.length?values.reduce((s,n)=>s+Math.abs(n),0)/values.length:null})
 return {price:score(errors),demand:score(demand)}
}
