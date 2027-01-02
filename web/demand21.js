import {localDay} from './audit.js'
export function predict21(rows,now){
 const day=86400000,base=Date.parse(localDay(now)),a=Array(56).fill(0)
 let oldest=0
 for(const r of rows){
  const age=(base-Date.parse(localDay(+r.created)))/day
  oldest=Math.max(age,oldest)
  if(age>=1&&age<=56)a[56-age]++
 }
 if(oldest<36||a.reduce((x,y)=>x+y)<30)return null
 function predict(i){
  const candidates=[]
  for(let j=Math.max(8,57-oldest);j<i-1;j++){
   const dw=Math.abs((i-j)%7)
   const distance=Math.min(dw,7-dw)*2+Math.abs(Math.log1p(a[j-7])-Math.log1p(a[i-7]))+Math.abs(Math.log1p(a[j-2])-Math.log1p(a[i-2]))
   candidates.push([distance,a[j]])
  }
  const k=candidates.sort((x,y)=>x[0]-y[0]).slice(0,3)
  return k.reduce((s,x)=>s+x[1]/(1+x[0]),0)/k.reduce((s,x)=>s+1/(1+x[0]),0)
 }
 let err=0,baseErr=0
 for(let i=49;i<56;i++){err+=Math.abs(predict(i)-a[i]);baseErr+=Math.abs(a[i-7]-a[i])}
 return {value:Math.round(predict(57)),error:+(err/7).toFixed(1),baseline:+(baseErr/7).toFixed(1)}
}
