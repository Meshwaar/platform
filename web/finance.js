import {stressPlan} from './decisions32.js'
const money=n=>(n/100).toLocaleString('ar-EG',{maximumFractionDigits:2})+' ج'
function dash(){
return '<section><h2>محاكاة شهرية منفصلة</h2><small>جرّب نسب مختلفة على الطلبات المكتملة في السجل المعروض. المصاريف هنا افتراضية ولا تُجمع مع دفتر المصروفات.</small><form id="rates" onsubmit="return false" oninput="report()">'+
[['عمولة النقل ٪',10,100],['عمولة السلع ٪',5,100],['تكلفة متغيرة لكل طلب بالجنيه',2,100000],['مصاريف ثابتة شهرية بالجنيه',6000,100000000],['عدد الطلبات المكتملة المتوقع شهريًا',1800,10000000],['متوسط الأجرة عند غياب السجل',50,50000]].map(([s,v,m],i)=>'<label>'+s+'<input type=number required min=0 max='+m+' step='+(i===4?1:0.01)+' value='+v+'></label>').join('')+'</form><div id=report></div></section>'
}
function report(){
 let f=$('rates');if(!f)return
 let out=$('report')
 if(!f.checkValidity()){out.textContent='راجع القيم والنسب';return}
 let [a,b,c,fixed,count,fare]=Array.from(f.elements,x=>+x.value)
 let {rows,sum}=ledger(d.jobs,a,b,c),n=rows.length
 let unit=n?sum('margin')/n:Math.round(fare*a)-Math.round(100*c)
 let result=Math.round(unit*count)-Math.round(fixed*100)
 let groups={}
 for(let r of rows){let k=r.line+' • '+r.service;let g=groups[k]??={n:0,v:0};g.n++;g.v+=r.margin}
 const en=document.documentElement.lang==='en',t=(ar,eng)=>en?eng:ar
 const num=x=>x.toLocaleString(en?'en-US':'ar-EG',{maximumFractionDigits:2})
 const eg=x=>num(x/100)+t(' ج',' EGP')
 const costs=Math.round(fixed*100)
 const risk=stressPlan(count,unit,costs)
 const target=unit>0?Math.ceil(costs/unit):null
 const delta=target===null?0:target-count
 const pct=target?Math.min(100,Math.floor(count/target*100)):100
 const status=x=>x<0?t('خسارة','Loss'):x>0?t('ربح','Profit'):t('تعادل','Break-even')
 const tone=x=>x<0?'loss':x>0?'gain':'even'
 const cases=[.7,1,1.3].map((factor,i)=>{
  const qty=Math.round(count*factor),net=Math.round(qty*unit)-costs
  return `<div class="case31 ${tone(net)}"><span>${[t('انخفاض ٣٠٪','Down 30%'),t('الخطة الحالية','Current plan'),t('نمو ٣٠٪','Up 30%')][i]}</span><b>${num(qty)} ${t('طلب','orders')}</b><strong>${status(net)} ${net?eg(Math.abs(net)):''}</strong></div>`
 }).join('')
 const hint=target===null?t('الهامش غير موجب. راجع العمولة وتكلفة الطلب.','Review your fee and variable cost.'):delta>0?t('ناقصك '+num(delta)+' طلب لتغطية المصاريف','Another '+num(delta)+' orders to break even'):delta===0?t('غطّيت المصاريف الثابتة','Fixed costs covered'):t('فوق نقطة التعادل بـ '+num(-delta)+' طلب',num(-delta)+' orders above break-even')
 out.innerHTML=`<div class="sim31">
 <div class="top31"><b>${t('صافي الشهر المتوقع','Projected monthly net')}</b><span>${n?t('بناءً على '+num(n)+' طلب مكتمل','Based on '+num(n)+' completed orders'):t('مثال افتراضي للنقل','Sample ride data')}</span></div>
 <div class="hero31"><div><strong aria-live="polite">${status(result)} ${result?eg(Math.abs(result)):''}</strong>
 <div>${t('هامش الطلب','Margin per order')} <b>${eg(unit)}</b></div></div>
 <div><b>${hint}</b>${target!==null?`<progress max="100" value="${pct}" aria-label="${t('تغطية المصاريف','Cost coverage')}"></progress><div>${num(count)} ${t('طلب متوقع','planned')} · ${t('التعادل عند','Break-even at')} ${num(target)} ${t('طلب','orders')}</div>`:''}</div></div>
 <div class="calc31">${t('إجمالي الهامش','Contribution')} <b>${eg(Math.round(count*unit))}</b> ${t('ناقص المصاريف الثابتة','minus fixed costs')} <b>${eg(costs)}</b></div>
 <b>${t('لو عدد الطلبات اتغيّر','What if order volume changes?')}</b><div class="cases31">${cases}</div>
 <details class="tip32"><summary>${t('اختبار تحمّل الخطة','Stress test')} · ${status(risk.worst.net)} ${eg(Math.abs(risk.worst.net))}</summary>
 <p>${t('بنجرّب لحد صدمتين مع بعض. النتائج افتراضية، من غير احتمالات مفترضة.','Up to two shocks together. No probabilities assumed.')}</p>
 ${risk.states.map(r=>'<div class="stress32"><span>'+([t('طلبات أقل ٢٠٪','Orders −20%'),t('هامش أقل ١٠٪','Margin down 10% of magnitude'),t('ثابت أعلى ١٠٪','Fixed +10%')].filter((_,i)=>r.mask&(1<<i)).join(' + ')||t('الخطة الحالية','Base'))+'</span><b>'+status(r.net)+' '+eg(Math.abs(r.net))+'</b></div>').join('')}
 <p>${risk.target===null?t('راجع هامش الطلب قبل زيادة العدد','Review margin first'):t('عدد الطلبات المخطط لتغطية التكاليف في كل الحالات المختبرة','Planned volume to cover costs across tested states')+' · '+num(risk.target)}</p></details>
 <small>${t('تقدير قبل الضرائب وأي مصاريف غير مدخلة، مع ثبات الأسعار ومزيج الخدمات.','Before taxes and unentered costs, assuming unchanged prices and service mix.')}</small>
 </div>`+
 '<details><summary>توزيع الأداء حسب الخدمة</summary>'+services.map(k=>{let g=rows.filter(x=>x.service===k);return '<article>'+k+' · '+g.length+' طلب مكتمل<br>العمولة '+money(g.reduce((n,r)=>n+r.fees,0))+' · هامش المساهمة '+money(g.reduce((n,r)=>n+r.margin,0))+'</article>'}).join('')+'</details>'+
 (n?'<h3>توزيع قيمة الطلبات المكتملة</h3>'+[['إجمالي العملاء','total'],['نصيب الكباتن','driver'],['نصيب المتجر','seller'],['عمولات مشوار','fees'],['الهامش بعد التكلفة المتغيرة','margin']].map(([s,k])=>'<div class=row><span>'+s+'</span><b>'+money(sum(k))+'</b></div>').join('')+'<hr><h3>الهامش حسب الخط والخدمة</h3>'+Object.entries(groups).sort((x,y)=>y[1].v-x[1].v).map(([k,g])=>'<p>'+esc(k)+' × '+g.n+'　<b>'+money(g.v)+'</b></p>').join('')+btn('تنزيل كشف تقديري CSV','downloadRows()'):'')
}
function downloadRows(){
 let [a,b,c]=Array.from($('rates').elements,x=>+x.value)
 let {rows}=ledger(d.jobs,a,b,c)
 let data=['الطلب,الخط,الخدمة,الإجمالي,الكابتن,التاجر,العمولات,الهامش',...rows.map(r=>Object.values(r).map(x=>typeof x==='number'?(x/100).toFixed(2):csvCell(x)).join(','))]
 let el=document.createElement('a');el.href=URL.createObjectURL(new Blob(['\ufeff'+data.join('\r\n')],{type:'text/csv;charset=utf-8'}));el.download='meshwaar.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),1000)
}
function csvCell(x){return '"'+(/^[=+@-]/.test(x)?"'":"")+x.replaceAll('"','""')+'"'}
export function finance(data){
 d.jobs=data.trips.map(j=>({id:j.id,a:j.src,b:j.dest,st:j.state,t:services[j.kind],goods:{total:j.goods},chosen:{p:j.fare}}))
 window.downloadRows=downloadRows;window.report=report
 return dash()
}
import {ledger} from './margin.js?v=8'
import {services} from './config.js'
const $=id=>document.getElementById(id),d={},esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),btn=(s,act)=>'<button onclick="'+act+'">'+s+'</button>'
