import {fee} from './audit.js'
// Money in piastres. Round each commission separately for each order.
export function ledger(jobs, ride=10, shop=5, cost=2){
 const rows=jobs.filter(j=>j.st===5).map(j=>{
  let fare=100*j.chosen.p, goods=100*(j.goods?.total||0)
  let a=fee(fare/100,ride),b=fee(goods/100,shop)
  return {id:j.id,line:j.a+' ← '+j.b,service:j.t,total:fare+goods,driver:fare-a,seller:goods-b,fees:a+b,margin:a+b-Math.round(cost*100)}
 })
 let sum=k=>rows.reduce((s,x)=>s+x[k],0)
 return {rows,sum}
}
if(typeof module!=='undefined')module.exports=ledger
