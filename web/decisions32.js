import {sameArea} from './route.js'

// All money in piastres. Enumerate simultaneous shocks without assigning probabilities.
export function stressPlan(count,margin,fixed,budget=2){
 if(!Number.isSafeInteger(count)||count<0||!Number.isFinite(margin)||!Number.isSafeInteger(fixed)||fixed<0||![0,1,2,3].includes(budget))throw RangeError('Invalid forecast inputs')
 const states=[]
 for(let mask=0;mask<8;mask++){
  if([1,2,4].filter(bit=>bit&mask).length>budget)continue
  const qty=mask&1?Math.floor(count*8/10):count
  const unit=mask&2?margin-Math.abs(margin)*.1:margin
  const cost=mask&4?Math.ceil(fixed*11/10):fixed
  const need=unit>0?Math.ceil(cost/unit):cost===0&&unit===0?0:null
  states.push({mask,qty,net:Math.round(qty*unit)-cost,planned:need===null?null:mask&1?Math.ceil(need*5/4):need})
 }
 return {states,worst:states.reduce((a,b)=>b.net<a.net?b:a),target:states.some(s=>s.planned===null)?null:Math.max(...states.map(s=>s.planned))}
}

// A batch is a single round of invitations. Never allocate the same driver twice.
export function dispatchPlan({trips,shifts,invites},now){
 const jobs=trips.filter(j=>j.state===1&&!j.offers.length&&now<Math.max(j.updated+1800000,j.scheduled)).sort((a,b)=>a.scheduled-b.scheduled)
 const busy=trips.filter(j=>j.state>=2&&j.state<=4)
 const edges=jobs.map(j=>{
  const when=Math.max(now,j.scheduled)
  return shifts.filter(s=>s.start_at<=when&&when<s.end_at&&j.vehicles.includes(s.vehicle)&&sameArea(s.src,j.src)&&sameArea(s.dest,j.dest)
   &&!invites.some(i=>i.driver===s.driver&&i.trip===j.id)
   &&!busy.some(b=>b.driver===s.driver&&(Math.abs(b.scheduled-j.scheduled)<3600000||Math.abs(b.scheduled-when)<3600000||b.state>=3)))
 })
 const used=new Map(),plan=new Map()
 function augment(i,seen){
  for(const shift of edges[i]){
   const id=shift.driver
   if(seen.has(id))continue
   seen.add(id)
   if(!used.has(id)||augment(used.get(id),seen)){
    used.set(id,i);plan.set(jobs[i].id,shift);return true
   }
  }
  return false
 }
 jobs.forEach((_,i)=>augment(i,new Set()))
 return {plan,total:jobs.length}
}

// Route-specific k-nearest-neighbour regression. Validate on later completed rides.
export function learnFare(rows,b,now){
 const history=rows.filter(r=>r.state===5&&r.kind===b.kind&&r.fare>0&&Number.isFinite(r.fare)&&r.updated<now&&r.created<=r.updated&&sameArea(r.src,b.src)&&sameArea(r.dest,b.dest)&&b.vehicles.includes(r.vehicle))
 .sort((a,b)=>a.updated-b.updated).slice(-120)
 if(history.length<24)return null
 const predict=(prior,q,time)=>{
  const distance=r=>Math.abs((r.seats||1)-(Number(q.seats)||1))+Math.abs((r.stops?.length||0)-(q.stops?.length||0))+Math.abs((r.items?.length||0)-(q.items?.length||0))+(time-r.updated)/2592000000
  const near=prior.map(r=>({fare:r.fare,d:distance(r)})).sort((a,b)=>a.d-b.d).slice(0,5)
  return Math.round(near.reduce((s,r)=>s+r.fare/(1+r.d),0)/near.reduce((s,r)=>s+1/(1+r.d),0))
 }
 let err=0,base=0,n=0
 for(const r of history.slice(-Math.ceil(history.length/4))){
  const prior=history.filter(x=>x.updated<r.created)
  if(prior.length<16)continue
  const median=prior.map(x=>x.fare).sort((a,b)=>a-b)[Math.floor(prior.length/2)]
  err+=Math.abs(predict(prior,r,r.created)-r.fare);base+=Math.abs(median-r.fare);n++
 }
 if(n<6||err>=.95*base)return null
 return {fare:predict(history,b,now),mae:err/n,reference:base/n,n}
}
