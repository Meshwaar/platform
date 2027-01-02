import {areaKey} from './route.js'
import {localDay} from './audit.js'
export function urgent(t){return !t.answer&&/عاجل\]/.test(t.body)}
export function ticketRank(t){return t.answer?2:urgent(t)?0:1}
export function reviewQueue(d,role){
 const now=d.serverTime,visible=d.trips.filter(j=>j.state<5),result=[]
 for(const j of visible){
 const waiting=j.state===1,expired=waiting&&now>=Math.max(j.updated+1800000,j.scheduled)
 const priority=role==='customer'?(waiting&&j.offers.length?0:expired?1:2):role==='merchant'?(j.state===0?0:2):role==='captain'?(j.state>=2?0:d.invites.some(x=>x.trip===j.id)?1:2):((expired||waiting&&!j.offers.length&&now>j.scheduled+600000)?0:2)
 result.push({j,priority,expired})
 }
 return result.sort((a,b)=>a.priority-b.priority||a.j.scheduled-b.j.scheduled)
}
export function gapSummary(tasks){
 const rows=tasks.filter(t=>!t.done).sort((a,b)=>a.at.localeCompare(b.at))
 const mins=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5))
 let end=0,busy=0,overlap=0
 for(const t of rows){
 const start=mins(t.at),until=mins(t.end)
 if(start<end)overlap++
 busy+=Math.max(0,until-Math.max(start,end));end=Math.max(end,until)
 }
 return {busy,overlap,left:rows.length}
}
export function matchOrder(j,{term='',kind='',state='',day=''}){
 return (!term||areaKey([j.id,j.src,j.dest,j.captain,...j.vehicles,...j.items.map(i=>i.name)].join(' ')).includes(areaKey(term)))&&
 (kind===''||j.kind===Number(kind))&&(state===''||j.state===Number(state))&&(!day||localDay(j.scheduled)===day)
}
export function stockAlerts(products){
 return products.filter(p=>p.active&&p.quantity!==null&&p.quantity<=3).sort((a,b)=>a.quantity-b.quantity)
}
export function bestQuotes(offers){
 const by=k=>[...offers].sort((a,b)=>a[k]-b[k]||a.fare-b.fare)[0]
 return {cheap:by('fare'),fast:by('eta')}
}
export function cartCheck(items,products,count){
 const index=new Map(products.map(p=>[p.id,p]))
 return items.filter(i=>{const p=index.get(i.id);return !p||p.quantity!=null&&p.quantity<i.qty*count}).map(x=>index.get(x.id)?.name||'—')
}
export function exportDay(tasks,day){
 const clean=x=>String(x).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&')
 const at=t=>day.replaceAll('-','')+'T'+t.replace(':','')+'00'
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Meshwaar//Tasks//AR',...tasks.filter(t=>t.day===day&&!t.done).flatMap(t=>['BEGIN:VEVENT','UID:'+clean(t.id)+'@meshwaar','DTSTAMP:'+stamp,'DTSTART;TZID=Africa/Cairo:'+at(t.at),'DTEND;TZID=Africa/Cairo:'+at(t.end),'SUMMARY:'+clean(t.title),'END:VEVENT']),'END:VCALENDAR',''].join('\r\n')
}
export function calendarHour(t){
 return Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',hourCycle:'h23'}).format(t))
}
export function hours(rows){
 const profile=Array.from({length:24},(_,hour)=>({hour,total:0,done:0,canceled:0}))
 for(const j of rows){
 const x=profile[calendarHour(j.scheduled)]
 x.total++;x.done+=Number(j.state===5);x.canceled+=Number(j.state===6)
 }
 return profile.filter(x=>x.total).sort((a,b)=>b.total-a.total||a.hour-b.hour)
}
export function merchantList(trips){
 const all=new Map()
 for(const j of trips)if(j.state===0)for(const i of j.items){
 const key=i.id||i.name
 if(!all.has(key))all.set(key,{name:i.name,qty:0})
 all.get(key).qty+=i.qty
 }
 return [...all.values()].sort((a,b)=>b.qty-a.qty)
}
