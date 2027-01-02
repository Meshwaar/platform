// All amounts in piastres. Additional volume has incremental costs only.
export function plan(x,extra,unit,recurring,target){
 if(![extra,unit,recurring,target,x.n,x.income,x.cost].every(v=>Number.isSafeInteger(v)&&v>=0))throw RangeError()
 const base=x.income-x.cost+recurring
 const contribution=x.n?Math.round(x.income/x.n)-unit:null
 const required=goal=>base>=goal?0:contribution>0?Math.ceil((goal-base)/contribution):null
 return {base,contribution,net:extra&&contribution===null?null:base+extra*contribution,zero:required(0),goal:required(target)}
}
export function serviceRows(rows,role){
 const map=new Map()
 for(const j of rows){
  const s=map.get(j.kind)||{kind:j.kind,count:0,lost:0,total:0,open:0}
  if(j.state===5){
   s.count++
   s.total+=Math.round(100*((role==='merchant'?0:j.fare)+(role==='captain'?0:j.goods)))
  }else if(j.state===6)s.lost++
  else s.open++
  map.set(j.kind,s)
 }
 return [...map.values()].sort((a,b)=>b.total-a.total||a.kind-b.kind)
}
export function compareServices(current,previous,role){
 const summarize=(rows)=>new Map(serviceRows(rows,role).map(s=>{
  const closed=s.count+s.lost
  return [s.kind,{...s,average:s.count?s.total/s.count:null,cancel:closed?100*s.lost/closed:null}]
 }))
 const a=summarize(current),b=summarize(previous||[])
 const empty={count:0,lost:0,open:0,total:0,cancel:null,average:null}
 return [...new Set([...a.keys(),...b.keys()])].map(kind=>{
  const now=a.get(kind)||empty,prev=previous?b.get(kind)||empty:null
  return {kind,now,prev,delta:prev?now.total-prev.total:null,points:prev?.cancel!=null&&now.cancel!=null?now.cancel-prev.cancel:null}
 })
}
