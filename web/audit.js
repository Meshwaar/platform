const cairoDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'})
export const localDay=ms=>cairoDate.format(ms)
export const recordDay=j=>localDay(j.state>=5?j.updated:j.created)
export function range(days,now,offset=0){
 const today=localDay(now),date=new Date(today+'T12:00:00Z')
 const move=n=>new Date(+date-n*86400000).toISOString().slice(0,10)
 const first=days?move(days*(offset+1)-1):'0000-01-01',last=move(days*offset)
 return {first,last,has:day=>day>=first&&day<=last}
}
export function fee(egp,percent){
 return Math.round(Math.round(egp*100)*Math.round(percent*100)/10000)
}
export function breakdown(rows,expenses,role,ride=10,shop=5){
 let value=0,fees=0,transport=0,goods=0,n=0,cancel=0
 const routes=new Map(),products=new Map()
 for(const j of rows){
  if(j.state===6)cancel++
  if(j.state!==5)continue
  n++
  const fare=role==='merchant'?0:j.fare,sales=role==='captain'?0:j.goods
  transport+=fee(fare,ride);goods+=fee(sales,shop)
  value+=Math.round(100*(fare+sales))
  const key=JSON.stringify([j.src.trim(),j.dest.trim()])
  const route=routes.get(key)||{label:j.src.trim()+' ← '+j.dest.trim(),count:0,amount:0}
  route.count++;route.amount+=Math.round((fare+sales)*100);routes.set(key,route)
  if(['merchant','admin'].includes(role)&&j.kind===3)for(const p of j.items||[]){
   const key=JSON.stringify([j.shop,p.name.trim()]),entry=products.get(key)||{name:p.name.trim(),shop:j.shop,count:0,amount:0}
   entry.count+=p.qty;entry.amount+=Math.round(100*p.price*p.qty);products.set(key,entry)
  }
 }
 fees=role==='customer'?0:transport+goods
 const cost=expenses.reduce((s,x)=>s+Math.round(x.amount*100),0)
 const income=role==='admin'?fees:value-fees
 const rank=m=>[...m.values()].sort((a,b)=>b.count-a.count||b.amount-a.amount)
 return {n,cancel,closed:n+cancel,completion:n+cancel?100*n/(n+cancel):null,value,fees,transport,goods,cost,income,net:income-cost,routes:rank(routes),products:rank(products)}
}
