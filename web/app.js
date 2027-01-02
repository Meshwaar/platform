import {dispatchPlan,learnFare} from './decisions32.js'
import {pricing,tomorrow,backtest} from './intel15.js'
import {areaKey} from './route.js'
import {hours,merchantList,reviewQueue,urgent,ticketRank,gapSummary,exportDay,matchOrder,stockAlerts,bestQuotes,cartCheck} from './desk.js'
import {coords,km,wireLocation,forecast,groups} from './pilot.js'
import {bindPins,pinLinks} from './pins.js?v=30'
import {sameArea} from './route.js'
import {range,recordDay,breakdown,fee as fee8} from './audit.js'
import {english,translate,initLanguage} from './language.js'
initLanguage()
import {places,services,vehicles,states,roles} from './config.js?v=17'
import {finance} from './finance.js?v=32'
const $=id=>document.getElementById(id), E=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const path=location.pathname,params=new URLSearchParams(location.search),kind=+params.get('kind')||0
const cards=['اركب لوحدك أو مع العيلة','طرد واحد أو أكتر','من كرتونة لنقلة','اختار من المحلات']
let viewerScope='',u,role,d={},verifiedOwner=false,setup=false,timer,loading=false
const title={desk:english?'Assistant desk':'مكتب المساعد',calendar:english?'Weekly calendar':'جدول الأسبوع',earnings:english?'Earnings':'الدخل',customer:english?'My dashboard':'صفحة العميل',sandbox:'حسابات التجربة',deliverables:'ملفات التسليم',book:'طلب جديد',orders:'الطلبات',account:'حسابي',address:'عناويني',shifts:'وردياتي',store:'منتجاتي',admin:'التشغيل',users:'الحسابات',finance:'الربحية',library:'مكتبة الفريق',support:'الدعم',guide:'دليل الاستخدام',brand:'الإعلان والهوية',login:'تسجيل الدخول',signup:'حساب عميل',setup:'إعداد الإدارة'}
const pages={admin:['admin','users','book','orders','finance','library','support','sandbox'],customer:['customer','book','orders','address','support'],captain:['shifts','orders','support'],merchant:['store','orders','support']}
for(let [key,arr] of Object.entries(pages))arr.splice(arr.indexOf('orders')+1,0,'calendar',...(['captain','merchant'].includes(key)?['earnings']:[]))
function directory17(){
 return '<section class=stack><h2>'+T('دليل الأماكن','Place directory')+'</h2><p>'+T('اكتب الاسم كما تريد ظهوره للجميع. احفظ نفس الاسم لتحديثه. لا تضف عناوين شخصية.','Shared with all users. Save the same name to update. Avoid private addresses.')+'</p>'+form('savePlace',field('name',T('اسم المكان','Place'),'','text','required minlength=2 maxlength=70')+field('detail',T('علامة عامة أو نقطة على الخريطة','Public landmark or pin'),'','text','maxlength=160'),T('حفظ المكان','Save place'))+d.places.map(x=>form('removePlace','<input type=hidden name=name value="'+E(x.name)+'"><strong>'+E(x.name)+'</strong><small>'+E(x.detail)+'</small>',T('حذف','Delete'),'','danger')).join('')+'</section>'
}
const modules7=[
 ['places','دليل الأماكن','Place directory','pin',['admin']],
 ['payments','المدفوعات','Payments','money',['customer','admin']],
 ['wallet','المحفظة','Wallet','money',Object.keys(pages)],
 ['dispatch','غرفة التشغيل','Dispatch','pin',['admin']],
 ['radar','فرص على خطي','Route offers','pin',['captain']],
 ['kitchen','شاشة التجهيز','Preparation','clock',['merchant']],
 ['saved','مشاوير محفوظة','Saved routes','star',['customer']],
 ['messages','رسائل الرحلة','Trip messages','inbox',['customer','captain']],
 ['reports','تقارير الأداء','Reports','money',['admin','merchant','captain','customer']],
 ['costs','دفتر المصروفات','Expenses','money',['admin','merchant','captain']],
 ['quality','جودة الخدمة','Service quality','star',['admin','captain']],
 ['today','مركز المتابعة','Action centre','bell',Object.keys(pages)],
 ['readiness','جاهزية الإطلاق','Launch checks','admin',['admin']]
]
for(const [k,ar,en,,rs] of modules7){title[k]=english?en:ar;for(const r of rs)pages[r].push(k)}
pages.assistant=['desk'];roles.assistant=english?'Assistant':'مساعد الإدارة';const page=path.slice(1).replace(/\/+$/,''),home=()=>'/'+pages[role][0]
const fmt=t=>new Date(t).toLocaleString(english?'en-GB':'ar-EG',{timeZone:'Africa/Cairo',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
function cairo(value){
 if(!value)return 0
 let target=Date.parse(value+'Z'),t=target
 const stamp=ms=>{let f=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),p=Object.fromEntries(f.formatToParts(ms).map(k=>[k.type,k.value]));return Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)}
 for(let i=0;i<3;i++)t+=target-stamp(t)
 if(stamp(t)!==target)throw Error('الموعد غير متاح بسبب تغيير التوقيت')
 return t
}
function say(t){$('msg').textContent=translate(t);clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',4800)}
async function api(op,b){
 let preview=sessionStorage.getItem('preview'),tab=sessionStorage.getItem('meshTab')
 let r=await fetch('/api/'+op,{method:b?'POST':'GET',headers:{'Content-Type':'application/json',...(b?.tabMode?{'x-session-mode':'tab'}:{}),...(tab?{'x-mesh-session':tab}:{}),...(preview?{'x-mesh-preview':preview}:{})},body:b?JSON.stringify(b):undefined,cache:'no-store'})
 if(preview&&[401,403,410].includes(r.status)&&op==='session'){sessionStorage.removeItem('preview');return api('session')}
 let data=await r.json().catch(()=>null)
 if(!data)throw Error('الخدمة غير متاحة حاليًا')
 if(data.tab)sessionStorage.setItem('meshTab',data.tab)
 if(r.ok&&data.user&&['login','signup','setup','password','recover','owner'].includes(op)&&!data.tab){
  sessionStorage.removeItem('meshTab')
  if(!(await api('session')).user){
   if(['owner','login'].includes(op))return api(op,{...b,tabMode:true})
   return api('login',{login:data.user.login,password:b.password,tabMode:true})
  }
 }
 if(op==='session'&&tab&&!data.user)sessionStorage.removeItem('meshTab')
 if(r.status===401&&u&&op!=='login'){sessionStorage.clear();location.replace('/login?as='+role);throw Error(T('انتهت الجلسة','Session expired'))}
 if(!r.ok){if(r.status===401&&u&&op!=='login')location.assign('/login');throw Error(data.error)}
 return data
}
function popup(html){$('pop').innerHTML='<button class="small push" style="float:left" id="close">إغلاق</button>'+html;$('close').onclick=()=>$('pop').close();$('pop').onclose=()=>$('pop').replaceChildren();$('pop').showModal()}
function video(){return '<video controls playsinline preload="metadata" poster="/poster19.webp?v=20" src="/ad.mp4?v=24"><track src="/ar.vtt?v=24" kind="captions" label="العربية" srclang="ar"></video>'}
function link(to,label,c='btn'){return '<a class="'+c+'" href="'+to+'">'+label+'</a>'}
function act(op,label,id='',cl='small',val=''){return '<button type="button" class="'+cl+'" data-act="'+op+'" data-id="'+E(id)+'" data-value="'+E(val)+'">'+label+'</button>'}
function field(n,label,ph='',type='text',extra='',value=''){return '<label>'+label+'<input name="'+n+'" type="'+type+'" placeholder="'+E(ph)+'" '+extra+' value="'+E(value)+'"></label>'}
function num(n,l,v=1,max=50000,min=1){return field(n,l,'','number','required min='+min+' max='+max,v)}
function select(n,l,opts){return '<label>'+l+'<select required name="'+n+'">'+opts.map(o=>'<option value="'+E(Array.isArray(o)?o[0]:o)+'">'+E(Array.isArray(o)?o[1]:o)+'</option>').join('')+'</select></label>'}
const date=(n,l,required=false)=>field(n,l,'','datetime-local',required?'required':'')
const form=(op,body,label,id='',cl='primary')=>'<form autocomplete=off class="stack" data-op="'+op+'" data-id="'+E(id)+'">'+body+'<div role="alert" class=error hidden></div><button type="submit" class="'+cl+'">'+label+'</button></form>'
const tag=(s,c='')=>'<span class="tag '+c+'">'+E(s)+'</span>'
const empty=(s,l='')=>'<article><p>'+s+'</p>'+l+'</article>'
let opts=''
const area=(n,l,ph)=>field(n,l,ph,'text','required maxlength=70 list="places"')
const pass=(n,l,newPass=false)=>field(n,l,newPass?T('٨ أحرف على الأقل','8 characters minimum'):'','password','required minlength='+(newPass?8:1)+' maxlength=128 autocomplete="'+(newPass?'new-password':'current-password')+'"')
const loginField=field('login','اسم المستخدم','مثال moustafa','text','required dir=ltr minlength=3 maxlength=40 autocomplete=username')
const nameField=field('name','الاسم الظاهر','اكتب اسم مختصر','text','required minlength=2 maxlength=50')
const bar=(s,x='')=>'<div class=bar><h2>'+s+'</h2>'+x+'</div>'
function header(){
 document.querySelector('footer a[href="/deliverables"]').hidden=role!=='admin'
 document.body.dataset.view=page||'start';document.querySelector('meta[name=theme-color]').content=night()?'#0c1922':'#023c40'
 if(!u){
  document.body.classList.remove('workspace')
  $('nav').innerHTML='<div class="wrap guestNav"><a href="/" class=brand><img src="/icon192.png" alt=""><div>مشوار<span>MESHWAAR</span></div></a><nav>'+link('/',T('الرئيسية','Home'),!page?'active':'')+link('/guide',T('دليل الاستخدام','User guide'),page==='guide'?'active':'')+link('/brand',T('عن مشوار','About Meshwaar'),page==='brand'?'active':'')+'</nav><div class=tools>'+themeButton()+act('language',icon('globe',17)+(english?'العربية':'English'),'','small langButton')+link(page==='login'||page==='signup'||page==='admin'?'/':setup?'/setup':verifiedOwner?'/admin':'/login',page==='login'||page==='signup'||page==='admin'?T('البداية','Home'):setup?'إعداد الإدارة':T('تسجيل الدخول','Sign in'),'btn dark small')+'</div></div>'
  document.title=(choice?label(choice):!page?T('ابدأ مشوارك','Start here'):translate(title[page]||'أشمون'))+' | Meshwaar'
  return
 }
 $('nav').innerHTML=deskHeader()
  document.title=translate(title[page]||'أشمون')+' | Meshwaar'
}
function serviceCards(){return '<div class=services>'+services.map((x,i)=>link('/book?kind='+i,'<div><h3>'+(english&&!i?'Ride':x)+'</h3><small>'+cards[i]+'</small></div><i class="art i'+i+'"></i>','service '+(page==='book'&&i===kind?'active':''))).join('')+'</div>'}
const T=(ar,en)=>english?en:ar
const icons={
 customer:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
 captain:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M2 11l8 1m4 0 8-1m-10 3v8',
 merchant:'M3 10v11h18V10M4 3h16l2 5a3.34 3.34 0 0 1-6.67 0 3.34 3.34 0 0 1-6.66 0A3.34 3.34 0 0 1 2 8L4 3ZM9 21v-6h6v6',
 admin:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8.5 11.5l2.5 2.5 5-5',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 arrow:'M20 12H4m7 7-7-7 7-7', play:'M9 6l9 6-9 6z',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20',
 inbox:'M4 4h16l2 10v6H2v-6zM2 14h6l1 3h6l1-3h6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
}
const icon=(i,size=23)=>'<svg aria-hidden="true" class="ico ico-'+i+'" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+(icons[i]||icons.customer)+'"/></svg>'
Object.assign(icons,{
 menu:'M4 6h16M4 12h16M4 18h16',close:'M5 5l14 14M5 19 19 5',
 star:'M12 2l3 6.3 7 .8-5.1 5 1.4 7-6.3-3.4-6.3 3.4 1.4-7-5.1-5 7-.8z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 moon:'M20 14A9 9 0 0 1 10 3a9.4 9.4 0 1 0 10 11z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 bell:'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 20q2 3 4 0',
 orders:'M5 4h14v17H5zM9 2h6v4H9zM9 11h6m-6 5h4',
 calendar:'M3 5h18v16H3zM8 3v5M16 3v5M3 11h18M8 15h1m5 0h1',
 support:'M3 13v-2a9 9 0 0 1 18 0v6q0 4-5 4h-4M3 12h4v6H3zM17 12h4v5h-4z',
 home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',
 money:'M3 3v18h18M7 16l5-6 3 3 6-8M16 5h5v5',
 plus:'M5 12h14M12 5v14',
 ask:'M21 11a9 9 0 0 1-9 9H4l1-3A9 9 0 1 1 21 11zM9.5 8a2.5 2.5 0 1 1 4 2.4Q12 11 12 13m0 3h.1',
 users:'M10 12a4 4 0 1 1 0-8 4 4 0 1 1 0 8zM2 20a8 6 0 0 1 16 0M17 5q6 4 0 7m1 3q4 1 4 5',
 book:'M12 3v18M3 4q6-2 9 1 4-3 9-1v16q-5-2-9 1-4-3-9-1z',
 exit:'M11 4H4v16h7M9 12h12m-5-5 5 5-5 5'
})
const night=()=>document.documentElement.dataset.theme==='night'
function tool(op,key,l,cls=''){
 return '<button type=button data-act="'+op+'" class="tool '+cls+'" title="'+E(l)+'" aria-label="'+E(l)+'">'+icon(key,20)+'</button>'
}
const themeButton=()=>tool('theme',night()?'sun':'moon',night()?T('الوضع النهاري','Light mode'):T('الوضع الليلي','Dark mode'))
const navIcons={admin:'home',customer:'home',users:'users',orders:'orders',book:'plus',shifts:'captain',finance:'money',library:'book',address:'pin',store:'merchant',support:'support',sandbox:'admin',calendar:'calendar',earnings:'money',account:'customer',guide:'ask'}
for(const [k,,,i] of modules7)navIcons[k]=i
function favorites(){
 try{return JSON.parse(localStorage.getItem('stars/'+viewerScope+'/'+u.id+'/'+role)||'[]').filter(x=>pages[role].includes(x))}catch{return []}
}
const itemLink=k=>link('/'+k,icon(navIcons[k]||'home',19)+'<span>'+title[k]+'</span>',k===page?'active':'')
function drawRail(){
 const ready=!u.renew&&!u.application
 const menu=ready?pages[role]:[]
 const f=ready?favorites():[]
 return '<div class=railTop><a href="/" class=brand><img src="/icon192.png" alt=""><div>مشوار<span>MESHWAAR</span></div></a>'+tool('hideRail','close',T('إغلاق القائمة','Close menu'),'closeRail')+'</div>'+
 '<button class=lookup type=button data-act=find>'+icon('search',18)+T('ابحث عن صفحة','Find a page')+'<kbd>Ctrl K</kbd></button><nav>'+
 (f.length?'<small>'+T('المفضلة','Favorites')+'</small>'+f.map(itemLink).join(''):'')+
 (menu.length?'<small>'+T('مساحة العمل','Workspace')+'</small>'+menu.filter(x=>!f.includes(x)&&!modules7.some(m=>m[0]===x)).map(itemLink).join('')+'<small>'+T('المتابعة والتحليل','Tools and reports')+'</small>'+menu.filter(x=>!f.includes(x)&&modules7.some(m=>m[0]===x)).map(itemLink).join(''):'')+
 '<small>'+T('المزيد','More')+'</small>'+(!u.preview?itemLink('account'):'')+itemLink('guide')+'</nav><div class=bottomRail>'+
 (u.preview?act('exit',icon('exit',19)+'العودة للإدارة','','ghost'):act('logout',icon('exit',19)+T('تسجيل الخروج','Sign out'),'','ghost'))+'</div>'
}
function deskHeader(){
 document.body.classList.add('workspace')
 const current=page&&pages[role].includes(page)&&!u.renew&&!u.application
 const star=current?tool('star','star',T('تثبيت أو إزالة من المفضلة','Toggle favorite'),favorites().includes(page)?'favorited':''):''
 const account='<span class=avatar>'+icon(role,20)+'</span><span class=identity><bdi>'+E(english&&u.name==='مصطفى فتح الله'?'Moustafa Fathalla':u.name)+'</bdi><small>'+shortRole(role)+'</small></span>'
 return '<div class=veil data-act=hideRail></div><div id=rail>'+drawRail()+'</div><div class="worktop">'+
 tool('showRail','menu',T('القائمة','Menu'),'mobileMenu')+
 (u.preview?'<div class=profile>'+account+'</div>':link('/account',account+'<span class=myLabel>'+T('افتح حسابي','My account')+'</span>','profile'))+
 '<div class="row push deskTools">'+star+act('ask',icon('ask',18)+'<span>'+T('اسأل مشوار','Ask Meshwaar')+'</span>','','askBtn')+
 tool('notices','bell',T('متابعة النشاط','Activity'),'noticeBtn')+themeButton()+act('language',english?'عربي':'EN','','tool lang')+'</div></div>'+
 (u.preview?'<div class=training>'+T('تجربة معزولة','Demo')+' · '+shortRole(role)+' '+act('exit','العودة للإدارة','','small')+'</div>':'')
}
function helpTopics(){
 const list=[
 ['account','إزاي أثبّت الصفحات اللي بستخدمها؟','How do I pin shortcuts?','من حسابي افتح اختصاراتي وهدفي الشهري، اختار لحد ٥ صفحات واضغط حفظ.','Open preferences in Account, choose up to five pages and save.'],
 ['orders','أغيّر ميعاد مشوار؟','Can I reschedule?','العميل يقدر يغيّر ميعاد طلب النقل قبل قبول سائق، بشرط مفيش عرض ساري. طلب المحل له مواعيد تجهيز منفصلة.','Customers can reschedule non-store requests before assignment when there are no active offers.'],
 ['radar','أسحب عرض بعتّه؟','How to withdraw a bid?','اسحب عرضك من فرص على خطي أو الطلبات قبل ما العميل يقبله.','Withdraw in Orders or Route offers before acceptance.'],
 ['kitchen','أراجع تجهيز أكتر من طلب؟','How to pack orders?','شوف إجمالي الأصناف من شاشة التجهيز، وبعدين راجع كل طلب واحفظ تقدّمك.','Use the combined list, then check each order and save progress.'],
 ['guide','إزاي أستخدم مشوار؟','How do I get started?','اختار الخدمة من البداية. حسابك بيفتح الصفحات المسموحة لدورك.','Choose a service on the start page. Your role controls access.'],
 ['account','إزاي أغيّر الباسورد أو أربط الإيميل؟','How do I change my password or add email?','افتح حسابي واكتب كلمتك الحالية. لو لسه معندكش إيميل مرتبط، هتلاقي خانة لإضافته.','Open Account and use your current password. Older accounts can link an email there.'],
 ['book','عايز أركب وأحجز الرجوع','How do I book the return ride?','اختار مشوار وحدد من وإلى، فعّل رحلة الرجوع واكتب ميعادها. كل اتجاه له عروضه.','Pick a ride, enter both addresses and add a return time. Compare offers for each direction.'],
 ['book?kind=2','أنقل بضائع وعفش إزاي؟','How do I move cargo?','حدّد المركبات واكتب وصف كل حمولة ووزن القطعة والعدد. استخدم إضافة حمولة للصنف التالي.','Pick vehicles and list quantity and weight per cargo item. Add another line for each type.'],
 ['book?kind=1','أبعت أكتر من طرد؟','Can I send multiple parcels?','اختار إضافة طرد لكل صنف. لو الوجهة مختلفة أضف محطة وعنوانها.','Add a parcel for each item type and stops for intermediate addresses.'],
 ['address','أحفظ عنوان البيت فين؟','Where do I save my home address?','اكتب اسم المكان والمنطقة والتفاصيل. العنوان المحفوظ متاح في نموذج الطلب.','Save a place name, area and details to use it in the booking form.'],
 ['shifts','ليه مفيش طلبات متاحة للسائق؟','Why are there no driver requests?','راجع وقت الوردية واتجاه الخط والمركبة، واكتب المنطقة زي العميل بالضبط.','Verify shift times, direction, vehicle and exact area names.'],
 ['store','أضيف منتج أو أوقف البيع إزاي؟','How do I add or pause a product?','اكتب اسم الصنف وسعر الوحدة، وبعدها استخدم إيقاف البيع لو خلص.','List the product with its unit price, then pause sales when unavailable.'],
 ['users','أوافق على سائق أو تاجر إزاي؟','How do I approve drivers and merchants?','راجع طلبات الانضمام وتحقق من المتقدم قبل الضغط على موافقة.','Check the applicant in Join requests before selecting Approve.'],
 ['sandbox','أجرّب أدوار العميل والسائق والتاجر إزاي؟','How do I preview other roles?','اختار الدور، واستخدم admin والرمز 0000. البيانات هنا منفصلة.','Pick a role and use admin with 0000. Demo data is separate.'],
 ['finance','أحسب الأرباح والعمولة ونقطة التعادل إزاي؟','How do I estimate profit and break-even?','عدّل نسب النقل والسلع والتكاليف. نقطة التعادل هي المصاريف الثابتة مقسومة على هامش الطلب الموجب، مع التقريب لأعلى.','Set fees and costs. Break-even is fixed cost divided by a positive unit margin, rounded up.'],
 ['earnings','أحسب صافي الدخل إزاي؟','What are my estimated earnings?','افتح صفحة الدخل. بنحسب المكتمل فقط وتقدر تغيّر نسبة العمولة للتجربة.','Only completed orders count. Adjust the commission to test a scenario.'],
 ['calendar','ألاقي جدول الأسبوع فين؟','Where is my weekly schedule?','اختار يوم من جدول الأسبوع واعرض الطلبات المسجلة في اليوم ده بتوقيت مصر.','Pick a day to see requests for that date in Egypt time.'],
 ['orders','أتابع حالة الطلب فين؟','How do I track an order?','افتح الطلبات، اختار جارية واضغط تحديث لمراجعة أحدث حالة.','Open Orders, filter by active and refresh to see changes.'],
 ['support','عندي مشكلة أو شكوى','How do I contact support?','سجّل رسالة بدون بيانات خاصة وتابع الرد من نفس المكان.','Send a message without private details, then follow the reply here.']
 ]
 return list.filter(x=>x[0]==='guide'||x[0]==='account'&&!u.preview||!u.application&&!u.renew&&pages[role].includes(x[0].split('?')[0]))
}
function finder(ask){
 const norm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[؟?]/g,'')
 popup('<h2>'+T(ask?'اسأل مشوار':'ابحث عن صفحة',ask?'Ask Meshwaar':'Find a page')+'</h2>'+(ask?'<p>'+T('ابحث في دليل دورك. الإجابات من دليل مشوار.','Search the Meshwaar guide for your role.')+'</p>':'')+'<input type=search id=query aria-label="Search" placeholder="'+T('اكتب كلمة للبحث','Type to search')+'"><div id=answers></div>')
 const source=helpTopics();if(ask&&d.trips)$('query').insertAdjacentHTML('beforebegin',insights())
 function show(){
  const words=norm($('query').value).split(/\s+/).filter(w=>w.length>1&&!['ازاي','اين','فين','كيف','ان','how','do','i','is','the','can'].includes(w))
  const score=text=>words.reduce((n,w)=>n+Number(norm(text).includes(w.replace(/^ال/,''))),0)
  const list=ask?source.map(x=>[score(x.join(' ')),x]).filter(([n])=>!words.length||n).sort(([a],[b])=>b-a).map(([,x])=>'<details><summary>'+T(x[1],x[2])+'</summary><p>'+T(x[3],x[4])+'</p>'+link('/'+x[0],T('افتح الصفحة','Open page'),'btn primary small')+'</details>'):[...(!u.application&&!u.renew?pages[role]:[]),...(!u.preview?['account']:[]),'guide'].filter(k=>!words.length||score(k+' '+title[k]+' '+translate(title[k]))).map(itemLink)
  $('answers').innerHTML=list.join('')||'<p>'+T('جرّب كلمة تانية أو افتح دليل الاستخدام.','Try another keyword or open the guide.')+'</p>'+itemLink('guide')
 }
 $('query').oninput=show;show();$('query').focus()
}
function activity(){
 const items=[]
 if(d.tasks)items.push(['calendar',T('مهام النهارده','Tasks today'),d.tasks.filter(x=>!x.done&&x.day===dayKey(Date.now())).length])
 if(d.users)items.push(['users',T('طلبات انضمام','Join requests'),d.requests.length+d.users.filter(x=>x.application==='pending').length])
 if(d.trips){
  if(role==='captain')items.push(['radar',T('دعوات التشغيل','Dispatch invites'),d.invites.length])
  if(['captain','customer'].includes(role))items.push(['messages',T('رسائل جديدة','New messages'),unread7()])
  if(role==='admin')items.push(['dispatch',T('طلبات بدون عروض','No bids'),d.trips.filter(j=>j.state===1&&!j.offers.length).length])
  if(role==='customer')items.push(['orders',T('طلبات وصلها عروض','Requests with offers'),d.trips.filter(t=>t.state===1&&t.offers.length).length])
  if(role==='merchant')items.push(['orders',T('بانتظار تجهيز المحل','Awaiting preparation'),d.trips.filter(t=>t.state===0).length])
  if(role==='captain')items.push(['orders',T('طلبات متاحة على خطك','Open requests on your route'),d.trips.filter(t=>t.state===1&&Math.max(t.updated+1800000,t.scheduled)>Date.now()).length])
  items.push(['orders',T('رحلات محجوزة أو جارية','Booked or underway'),d.trips.filter(t=>[2,3,4].includes(t.state)).length])
  items.push(['support',role==='admin'?T('رسائل بلا رد','Unanswered tickets'):T('رسائل لها رد','Answered tickets'),d.tickets.filter(t=>role==='admin'?!t.answer:t.answer).length])
 }
 return items.filter(x=>x[2])
}
function deskAction(op){
 if(op==='theme'){
  const mode=night()?'light':'night';document.documentElement.dataset.theme=mode;document.querySelector('meta[name=theme-color]').content=night()?'#0c1922':'#023c40';localStorage.setItem('mwTheme',mode)
  document.querySelectorAll('[data-act=theme]').forEach(n=>n.outerHTML=themeButton());return true
 }
 if(op==='showRail'||op==='hideRail'){document.body.classList.toggle('expanded',op==='showRail');return true}
 if(op==='find'||op==='ask'){finder(op==='ask');return true}
 if(op==='star'){
  const old=favorites(),starred=old.includes(page)
  localStorage.setItem('stars/'+viewerScope+'/'+u.id+'/'+role,JSON.stringify(starred?old.filter(x=>x!==page):[page,...old]))
  $('rail').innerHTML=drawRail();document.querySelector('[data-act=star]').classList.toggle('favorited',!starred)
  say(T(starred?'تمت الإزالة من المفضلة':'اتحفظت في المفضلة',starred?'Removed from favorites':'Saved to favorites'));return true
 }
 if(op==='notices'){
  localStorage.setItem('seen/'+u.id,stamp());badge();popup('<h2>'+T('متابعة النشاط','Activity')+'</h2>'+alertOption15()+'<div class=stack>'+(activity().map(([k,n,c])=>link('/'+k,n+' · '+c)).join('')||T('مفيش حاجة محتاجة متابعة حاليًا.','Nothing needs attention right now.'))+'</div>');return true
 }
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')document.body.classList.remove('expanded')
 if(u&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();finder(false)}
})
const dayKey=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(ms)
const moneyText=n=>new Intl.NumberFormat(english?'en-GB':'ar-EG',{maximumFractionDigits:2}).format(n)+T(' ج',' EGP')
function calendar(){
 const today=dayKey(Date.now()),req=params.get('day')||'',picked=/^20\d\d-\d\d-\d\d$/.test(req)&&Number.isFinite(+new Date(req))?req:today
 const cursor=Date.parse(picked+'T12:00:00Z'),step=86400000,first=cursor-(new Date(cursor).getUTCDay()+1)%7*step
 const goto=ms=>'/calendar?day='+dayKey(ms)
 const rows=d.trips.filter(t=>t.state!==6&&(role!=='captain'||t.driver===u.id)).sort((a,b)=>a.scheduled-b.scheduled)
 const work=(role==='captain'||role==='admin')?d.shifts:[]
 const schedules=key=>work.filter(s=>dayKey(s.start_at)<=key&&dayKey(s.end_at-1)>=key)
 const day=rows.filter(j=>dayKey(j.scheduled)===picked)
 const days=Array.from({length:7},(_,i)=>{
  let ms=first+i*step,k=dayKey(ms),count=rows.filter(j=>dayKey(j.scheduled)===k).length+schedules(k).length+d.tasks.filter(x=>x.day===k).length
  return link(goto(ms),'<span>'+new Date(ms).toLocaleDateString(english?'en-GB':'ar-EG',{weekday:'short',timeZone:'Africa/Cairo'})+'</span><strong>'+new Date(ms).getUTCDate()+'</strong><small>'+(count?count+' •':k===today?T('اليوم','Today'):'–')+'</small>','day '+(k===picked?'picked':k===today?'today':''))
 }).join('')
 const shifts=schedules(picked).map(s=>'<article><b>'+T('وردية','Shift')+' · '+E(s.src)+' ← '+E(s.dest)+'</b><br>'+E(s.name)+' · '+E(s.vehicle)+'<p>'+fmt(s.start_at)+' – '+fmt(s.end_at)+'</p></article>').join('')
 return '<section><div class="row calControls">'+link(goto(cursor-step*7),T('الأسبوع السابق','Previous week'),'btn small')+link('/calendar',T('النهارده','Today'),'btn small')+link(goto(cursor+step*7),T('الأسبوع التالي','Next week'),'btn small')+'</div><div class=week>'+days+'</div><h3>'+new Date(cursor).toLocaleDateString(english?'en-GB':'ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Cairo'})+'</h3><p>'+T('بتوقيت مصر · الطلبات غير الملغاة والورديات المتاحة','Egypt time · Non-cancelled orders and available shifts')+'</p><div class=stack>'+
 taskPanel(picked)+(day.map(j=>'<a class=quickTrip href="/orders#trip-'+j.id+'"><b>'+E(j.src)+' ← '+E(j.dest)+'</b><span>'+fmt(j.scheduled)+'</span>'+tag(states[j.state])+'</a>').join('')+shifts||empty(T('اليوم ده مفيهوش مواعيد مسجلة.','No bookings on this date.')))+
 link(home(),T('ارجع لصفحتك','Back to workspace'),'link')+'</div></section>'
}
function earnings(){
 const merchant=role==='merchant',rate=merchant?5:10
 return '<section><h2>'+T(merchant?'صافي بيع المنتجات':'صافي أجرة الرحلات',merchant?'Net product sales':'Net fares')+'</h2><p>'+T('تقدير للطلبات المكتملة الظاهرة فقط، مفيش تحصيل أو تحويل فعلي.','Estimate for visible completed orders only. No money is collected or transferred.')+'</p><div class=fields>'+field('percent',T('نسبة العمولة المفترضة ٪','Assumed commission %'),'','number','min=0 max=100 step=0.01 required',rate)+select('window',T('الفترة','Period'),[['all',T('كل المعروض','All visible')],['month',T('الشهر الحالي','This month')],['today',T('اليوم','Today')]])+'</div><div id=earns></div></section>'
}
function computeEarnings(){
 const f=document.querySelector('[name=percent]'),period=document.querySelector('[name=window]').value
 if(!f.checkValidity())return $('earns').textContent=T('اكتب نسبة من ٠ إلى ١٠٠','Enter a percentage from 0 to 100')
 const count=period==='today'?10:period==='month'?7:0
 let sum=0,fee=0
 const rows=d.history.filter(j=>j.state===5&&dayKey(j.updated).slice(0,count)===dayKey(Date.now()).slice(0,count)).map(j=>{
  let value=role==='merchant'?j.goods:j.fare,cut=fee8(value,+f.value)
  sum+=value;fee+=cut
  return '<a class=quickTrip href="/orders#trip-'+j.id+'"><b>'+E(j.src)+' ← '+E(j.dest)+'</b><span>'+fmt(j.updated)+'</span><strong>'+moneyText(value-cut/100)+'</strong></a>'
 })
 const expenses=sum7(d.expenses.filter(x=>x.day.slice(0,count)===dayKey(Date.now()).slice(0,count)),x=>Math.round(x.amount*100))
 $('earns').innerHTML='<div class=metrics>'+[[T('المكتمل','Completed'),rows.length],[T('الإجمالي','Gross'),moneyText(sum)],[T('العمولة','Commission'),moneyText(fee/100)],[T('مصاريف','Costs'),moneyText(expenses/100)],[T('الصافي','Net'),moneyText(sum-(fee+expenses)/100)]].map(([n,v])=>'<article><small>'+n+'</small><h2>'+v+'</h2></article>').join('')+'</div><div class=stack>'+(rows.join('')||empty(T('مفيش طلبات مكتملة في الفترة دي.','No completed orders for this period.')))+'</div>'
}
function gaps(){
 const lines=new Map()
 for(const j of d.trips){
  const route=j.src+' ← '+j.dest
  if(!lines.has(route))lines.set(route,{n:0,done:0,empty:0,aborted:0,cash:0})
  let s=lines.get(route);s.n++
  if(j.state===5){s.done++;s.cash+=j.fare}
  if(j.state===1&&!j.offers.length&&Math.max(j.updated+1800000,j.scheduled)>Date.now())s.empty++
  if(j.state===6)s.aborted++
 }
 return '<section class=routeReport><h2>'+T('الطلب على الخطوط','Demand by route')+'</h2><p>'+T('من آخر ٥٠٠ طلب ظاهر. الخطوط اللي لسه مستنية عروض في الأول. أجرة النقل للمكتمل قبل أي عمولات.','Up to 500 visible requests, ordered by uncovered demand. Completed fares are before commission.')+'</p>'+
 ([...lines].sort((a,b)=>b[1].empty-a[1].empty||b[1].n-a[1].n).map(([l,v])=>'<article><div class=row><b>'+E(l)+'</b>'+tag(T('بدون عروض ','Awaiting offers ')+v.empty,v.empty?'warn':'')+'<b class=push>'+moneyText(v.cash)+'</b></div><small>'+T('إجمالي ','Total ')+v.n+T(' · مكتمل ',' · Completed ')+v.done+T(' · إلغاء ',' · Cancelled ')+v.aborted+'</small></article>').join('')||empty(T('التقرير هيظهر بعد تسجيل أول طلب.','The first request starts the report.')))+'</section>'
}

const journeys=[
 ['ride','customer','عايز أركب','Get a ride','لوحدي أو مع حد','Solo or with others','/book?kind=0'],
 ['cargo','customer','نقل بضائع','Move goods','عفش أو حمولة','Furniture or cargo','/book?kind=2'],
 ['delivery','customer','توصيل طرد','Send a parcel','شحنة أو أكتر','One or more parcels','/book?kind=1'],
 ['shop','customer','من المحل','Shop locally','مشتريات البيت','Groceries to your door','/book?kind=3'],
 ['customer','customer','عميل','Customer','طلباتي وعناويني','Orders and places','/customer'],
 ['captain','captain','سائق','Driver','وردياتي والرحلات','Shifts and rides','/shifts'],
 ['merchant','merchant','تاجر','Merchant','المتجر والطلبات','Stock and orders','/store'],
 ['admin','admin','أدمن','Admin','إدارة مشوار','Operations','/admin']
]
const byKey=k=>journeys.find(j=>j[0]===k)
const choice=byKey(params.get('as'))||(page==='book'?journeys.find(j=>j[6]==='/book?kind='+kind):null)
const label=j=>T(j[2],j[3])
const sub=j=>T(j[4],j[5])
const shortRole=r=>byKey(r)?label(byKey(r)):roles[r]
const qChoice=j=>j?'?as='+j[0]:''
const landingHref=j=>j[6].includes('?kind=')?'/login?service='+j[0]:!u?'/login'+qChoice(j):role===j[1]?j[6]:role==='admin'?'/sandbox'+qChoice(j):'/login'+qChoice(j)
const journeyArt=j=>j[6].includes('?kind=')?'<i aria-hidden="true" class="art i'+j[6].slice(-1)+'"></i>':'<i class="badgeIcon">'+icon(j[1],26)+'</i>'
function landing(){
 const cards=journeys.map((j,i)=>'<a data-journey="'+j[0]+'" href="'+landingHref(j)+'" class="'+(i<4?'rideTile':'roleTile')+'">'+journeyArt(j)+'<span class=tileText><strong>'+label(j)+'</strong><small>'+sub(j)+'</small></span><span class=goArrow>'+icon('arrow',18)+'</span></a>')
 return '<div class=first>'+(u&&!u.preview?'<div class=welcomeBar><b>'+E(u.name)+'</b>'+tag(shortRole(role))+link(home(),T('لوحة التحكم','Dashboard'),'btn small push')+link('/account',T('افتح حسابي','My account'),'btn small primary')+'</div>':'')+'<div class=scenic><img alt="" src="/welcome.webp" fetchpriority="high"><div class=heroWords><div class=location>'+icon('pin',17)+T('أشمون، المنوفية','Ashmoun, Menoufia')+'</div><h1>'+T('محتاج إيه <span>النهارده؟</span>','What do you <span>need today?</span>')+'</h1><p>'+T('اختار خدمة أو نوع حسابك عشان تبدأ.','Choose a service or your account type to begin.')+'</p>'+act('film','<span>'+icon('play',17)+'</span>'+T('شوف مشوار في ٢٨ ثانية','Watch the 28-second tour'),'','watch')+'</div></div>'+
 '<div class="tileGrid rides">'+cards.slice(0,4).join('')+'</div>'+
 '<div class="bar roleBar"><h2>'+T('ادخل بحسابك','Continue by role')+'</h2>'+link('/guide',T('محتاج مساعدة؟','Need help?'),'link')+'</div><div class="tileGrid roles">'+cards.slice(4,7).join('')+'</div>'+(!u?'<div class=owner25>'+link(location.protocol==='https:'&&!d.googleOwner?'https://meshwaar-ashmoun.subtlemoss32.chatgpt.site/admin':'/admin',T('دخول الإدارة','Admin sign-in'),'btn primary')+'</div>':'')+
 '</div>'
}
const emailField=(name='email')=>field(name,T('البريد الإلكتروني','Email address'),'name@example.com','email','required maxlength=254 dir=ltr autocomplete=username inputmode=email autocapitalize=none spellcheck=false')
function hint8(roleKey,action='read',email=''){
 if(!viewerScope||viewerScope==='preview'||!roleKey||roleKey==='admin')return ''
 const key='mwEmail8/'+viewerScope+'/'+roleKey
 try{
  if(action==='save'&&email.includes('@'))localStorage.setItem(key,JSON.stringify({email,until:Date.now()+2592000000}))
  if(action==='forget')localStorage.removeItem(key)
  const row=JSON.parse(localStorage.getItem(key)||'null')
  if(row?.until>Date.now())return row.email
  localStorage.removeItem(key)
 }catch{}
 return ''
}
function auth(){
 const service=byKey(params.get('service'))
 if(!setup&&!choice&&page==='login'&&service?.[6].includes('?kind='))return chooseRole(service)
 const entry=choice||byKey(({users:'admin',admin:'admin',finance:'admin',library:'admin',sandbox:'admin',customer:'customer',address:'customer',store:'merchant',shifts:'captain'})[page])
 const signup=page==='signup'&&entry?.[1]!=='admin'
 const mode=setup?'setup':signup?'apply':'login', j=setup?byKey('admin'):entry
 const name=j?label(j):T('حساب مشوار','Meshwaar account')
 const target=page==='desk'?'assistant':setup?'admin':j?.[1]||(signup?'customer':'')
 const manager=target==='admin'
 const remembered=''
 const remember=''
 const heading=setup?T('إعداد الإدارة','Set up owner'):signup?T('طلب انضمام','Request access'):T('تسجيل الدخول','Sign in')
 const fields=setup?(!verifiedOwner?emailField():'')+pass('password','كلمة المرور',true)+pass('confirm','تأكيد كلمة المرور',true)+(d.keyRequired?field('key','رمز التهيئة الخاص بالخادم','','password','required'):''):('<input type=hidden name=accountType value="'+(target||(signup?'customer':''))+'">'+(signup?nameField+emailField()+joinFields():'') )
 const intro=signup?T('فريق مشوار هيراجع طلبك وتسلّمك بيانات الدخول بشكل خاص.','Our team reviews requests and shares credentials privately.'):manager?T('الدخول مخصص للمالك.','Owner access only.'):T('استخدم بيانات الحساب اللي استلمتها من مشوار.','Use your Meshwaar account.')
 const switchMode=setup||manager||page==='desk'?'':signup?link('/login'+qChoice(j),T('عندي حساب','Sign in'),'link'):link('/signup'+qChoice(j),T('أول مرة؟ قدّم طلب انضمام','New here? Request access'),'link')
 return '<div class=authFrame><div class=authBody><div class=selectedPath>'+(j?journeyArt(j):icon('customer'))+'<b>'+name+'</b>'+link('/',T('تغيير','Change'),'link push')+'</div><h1>'+heading+'</h1><p>'+intro+'</p>'+(mode==='login'?'<div id=signin24></div>':form(mode,fields+remember,signup?T('إرسال الطلب','Send request'):setup?T('حفظ','Save'):T('دخول','Sign in')))+'<div class=authLinks>'+switchMode+'</div></div><div class=authScene><img src="/welcome.webp" alt=""><div><h2>'+T('من قريتك لأشمون وراجع.','From your village to Ashmoun and back.')+'</h2></div></div></div>'
}
function chooseRole(j){
 return '<section class=rolePick>'+journeyArt(j)+'<h1>'+label(j)+'</h1><p>'+T('هتدخل بصفتك إيه؟','Choose your role')+'</p><div class="tileGrid roles">'+journeys.slice(4,7).map((r,i)=>link('/login'+qChoice(i?r:j),journeyArt(r)+'<strong>'+label(r)+'</strong>'+icon('arrow'),'roleTile')).join('')+'</div><br>'+link('/',T('تغيير الخدمة','Change service'),'link')+'</section>'
}
function customerHub(){
 const active=d.trips.filter(j=>j.state<5&&!(j.state===1&&Date.now()>=Math.max(j.updated+1800000,j.scheduled)))
 return '<div class="adminBanner"><div><small>'+T('حساب العميل','Customer account')+'</small><h2>'+T('أهلًا، ','Hi, ')+'<bdi>'+E(u.name)+'</bdi></h2><p>'+T('اختار طلب جديد أو كمّل متابعة طلباتك.','Book a service or check your existing orders.')+'</p></div><div class=row>'+link('/orders',T('طلباتي','My orders')+' ('+active.length+')','btn primary')+link('/address',T('عناويني','My places'),'btn ghost')+'</div></div>'+serviceCards()+bar(T('آخر الطلبات','Recent orders'),link('/orders',T('عرض الكل','View all'),'link'))+
 (d.trips.length?'<div class=cards>'+d.trips.slice(0,4).map(j=>'<a class=quickTrip href="/orders#trip-'+j.id+'"><b>'+E(j.src)+' ← '+E(j.dest)+'</b>'+tag(states[j.state])+'<small>'+fmt(j.scheduled)+'</small></a>').join('')+'</div>':empty(T('مفيش طلبات لسه. اختار خدمة من فوق عشان نبدأ.','No orders yet. Pick a service above to begin.')))
}
function waitForTeam(){
 const declined=u.application==='declined'
 return '<section class="application"><i class=badgeIcon>'+icon(declined?'inbox':'clock',28)+'</i><h1>'+T(declined?'طلب الانضمام محتاج مراجعة':'طلبك في انتظار موافقة الإدارة',declined?'Application declined':'Awaiting admin approval')+'</h1><bdi>'+E(u.email)+'</bdi><p>'+shortRole(role)+' · '+E(u.name)+'</p>'+
 (declined?form('reapply',field('name',T('راجع الاسم','Check your name'),'','text','required minlength=2 maxlength=50',u.name),T('إعادة التقديم','Apply again')):'<p>'+T('بعد الموافقة اضغط تحديث وهتدخل على صفحتك مباشرة.','After approval, refresh to open your workspace.')+'</p>'+act('refresh','تحديث','','primary'))+' '+act('logout','خروج','','ghost')+'</section>'
}
function verifyDemo(r){
 popup('<h2>'+T('تأكيد الدخول للتجربة','Verify demo access')+'</h2>'+form('sandbox','<input type=hidden name=role value="'+E(r)+'"><input type=hidden name=login value=admin><input type=hidden name=password value=0000>'+field('ownerPassword',T('كلمة مرور المالك','Owner password'),'','password','required maxlength=128 autocomplete=current-password'),T('تأكيد الدخول','Continue')))
 $('pop').querySelector('[name=ownerPassword]').focus()
}
function sandbox(){
 return '<section class=fastDemo><h2>'+T('تجربة سريعة','Quick preview')+'</h2><p>'+T('اختار دور لفتح نسخة منفصلة عن طلبات التشغيل لمدة ٣٠ دقيقة.','Choose a role for a separate 30-minute demo.')+'</p><div class=bar5>'+journeys.slice(4,7).map(j=>act('quickDemo',icon(j[1],20)+label(j),j[1],'small primary')).join('')+'</div></section><details><summary>'+T('الدخول اليدوي للتجربة','Manual demo sign-in')+'</summary><div class=columns><section><h2>معاينة واجهات الفريق</h2><p>اختار دور واحد. الطلبات التجريبية منفصلة عن بيانات التشغيل، وجلسة التجربة مدتها ٣٠ دقيقة.</p>'+form('sandbox',select('role','الدور',[['customer','العميل'],['captain','الكابتن'],['merchant','التاجر']])+field('login','اسم المستخدم','','text','required autocomplete=off','admin')+field('password','رمز التجربة','0000','password','required autocomplete=off maxlength=4')+'<small>الرمز 0000 يعمل هنا فقط بعد دخول المدير.</small>','بدء التجربة')+'</section><aside><section class=deep><h2>مصطفى فتح الله</h2><p>جرّب تسجيل وردية ككابتن، ثم ارجع للإدارة واختار العميل لطلب نفس الخط.</p><p>اختار التاجر لمراجعة السلة وتأكيد التجهيز.</p></section></aside></div></details>'
}
function files(){return '<div class=cards>'+[['guide',T('الدليل المحدّث','Updated guide'),'WEB'],['Meshwaar-Guide.pdf','دليل الإصدار السابق','PDF'],['ad.mp4','فيديو الإعلان','MP4'],['qr.png','رمز الموقع الخاص','PNG'],['icon512.png','الشعار','PNG'],['scene.webp','صورة الحملة','WEBP'],['ar.vtt','نص الإعلان الموقّت','VTT']].map(([f,l,t])=>'<section class=row><span><b>'+l+'</b><br><small>'+t+'</small></span><a class="btn dark" '+(f==='guide'?'':'download')+' href="/'+f+'">'+(f==='guide'?T('فتح','Open'):T('تنزيل','Download'))+'</a></section>').join('')+'</div>'}
function account(){return (!u.renew&&!u.email&&!u.preview?'<section class="mailLink"><h2>'+T('اربط بريدك بالحساب','Add an email to your account')+'</h2><p>'+T('بعد الحفظ، هتقدر تدخل بالإيميل أو باسم المستخدم القديم.','Keep your existing username and sign in with either identifier.')+'</p>'+form('attachmail',emailField()+pass('old','الكلمة الحالية'),T('حفظ البريد','Save email'))+'</section>':'')+(verifiedOwner&&role==='admin'?'<details id=ownerKey open style="margin-bottom:18px"><summary>تعيين كلمة مرور المالك</summary><p>تقدر تختار كلمة جديدة باستخدام هوية المالك المتصلة. هتنتهي الجلسات التانية.</p>'+form('recover',pass('password','الكلمة الجديدة',true)+pass('confirm','تأكيد كلمة المرور',true),'حفظ كلمة مرور جديدة')+'</details>':'')+ '<div class=columns>'+(role==='admin'&&!verifiedOwner?'<section id=security><h2>تغيير كلمة المرور</h2>'+form('password',pass('old','الكلمة الحالية')+pass('password','الكلمة الجديدة',true)+pass('confirm','تأكيد كلمة المرور',true),'حفظ')+'</section>':role!=='admin'?'<p class=tip>'+T('لو محتاج كلمة مرور جديدة، تواصل مع الإدارة.','Contact the administrator for a new password.')+'</p>':'')+'<section class=deep><h2>'+E(u.name)+'</h2><p>'+roles[role]+' · '+'<bdi>'+E(u.email||u.login)+'</bdi></p>'+act('logout','تسجيل الخروج')+'</section></div>'}
function addresses(){return '<div class=columns><section>'+opts+form('address',field('title','اسم المكان','البيت أو الشغل','text','required maxlength=32')+area('area','المنطقة','اكتب أي قرية أو مدينة')+field('detail','العنوان بالتفصيل','الشارع، رقم المبنى، أقرب علامة','text','required maxlength=160'),'احفظ العنوان')+'</section><section><h2>الأماكن المحفوظة</h2>'+(d.addresses.map(x=>'<article data-place11><b>'+E(x.title)+'</b><p>'+E(x.area)+' · '+E(x.detail)+'</p>'+link('/book?kind=0&pickup='+x.id,T('اركب من هنا','Ride from here'),'btn small')+act('forget','حذف',x.id,'small danger')+'</article>').join('')||empty('احفظ عنوان عشان تختاره بسرعة في الطلب الجاي.'))+'</section></div>'}
function endpoint(n,detail,l,ph){return '<div>'+area(n,l,ph)+field(detail,'العنوان بالتفصيل','الشارع، المبنى، علامة مميزة','text','required maxlength=160')+(d.addresses.length?'<select aria-label="عنوان محفوظ" data-save="'+n+'"><option value="">استخدم عنوان محفوظ</option>'+d.addresses.map((a,i)=>'<option value="'+i+'">'+E(a.title)+'</option>').join('')+'</select>':'')+'</div>'}
function removable(html){return '<article class="stack extra">'+html+act('remove','إزالة','','small danger')+'</article>'}
function packages(){return '<div class=fields>'+field('item','الوصف','كرتونة كتب مثلاً','text','required maxlength=80')+'<div class=row>'+num('qty','العدد',1,100)+num('weight','كجم للقطعة',1,10000)+'</div></div>'}
function schedule(){return '<div class=stack><div class=row><label class=choice><input type=radio name=when value=now checked>دلوقتي</label><label class=choice><input type=radio name=when value=later>حجز مجدول</label></div><div class=stack id=times hidden>'+date('time','ميعاد الطلب بتوقيت مصر')+'<div id=moreTimes></div>'+act('addTime','+ إضافة موعد تاني')+act('month10',T('كرر أسبوعيًا ٤ مرات إجمالًا','Book four weekly dates'))+'<small>كل موعد طلب منفصل بنفس السعر والتفاصيل. حتى ٧ مواعيد خلال ٣١ يوم.</small></div></div>'}
function food(p){
 if(p.pictured&&!u.preview)return '<img class="meal photo9" alt="'+E(p.name)+'" data-sku9="'+E(p.id)+'">'
 const index=['burger','pizza','wrap','fries','juice','cake','rice','milk','bread'].indexOf(p.id)
 return index<0?'<i class=badgeIcon>'+icon('merchant',22)+'</i>':'<i aria-hidden="true" class=meal style="background-position:'+index%3*50+'% '+Math.floor(index/3)*50+'%"></i>'
}
const mealName=p=>english&&u.preview?({burger:'Cheeseburger',pizza:'Medium pizza',wrap:'Chicken shawarma',fries:'Fries',juice:'Mango juice',cake:'Chocolate cake',rice:'Rice • kg',milk:'Milk • litre',bread:'Baladi bread'})[p.id]||p.name:p.name
function shelves(shops){
 return '<div class=stack>'+select('shop','اختار المحل',shops)+'<div id=shopInfo></div>'+field('findItem',T('ابحث في المحل','Search the store'),T('اسم المنتج','Product name'),'search','autocomplete=off')+
 '<div class=shelves>'+d.products.map(p=>'<div class=sku data-shop="'+p.shop+'" data-item="'+E(p.name+' '+mealName(p)+' '+p.category)+'">'+food(p)+'<div class=foodLabel><bdi>'+E(mealName(p))+'</bdi><small>'+moneyText(p.price)+' · '+E(p.category)+(p.quantity===null?'':' · '+T('متاح ','Available ')+p.quantity)+'</small></div><div class=counter dir=ltr>'+act('minus','−',p.id,'less')+'<input aria-label="'+E(mealName(p))+'" name="qty_'+p.id+'" type=number min=0 max=20 value=0 required>'+act('plus','+',p.id,'more')+'</div></div>').join('')+'</div><p id=noMatch hidden>'+T('مفيش منتجات بالاسم ده.','No matching products.')+'</p><div id=cartLine aria-live=polite></div></div>'
}
function merchantPanel(){
 let s=d.settings||{}
 return '<details class=mailLink><summary>'+icon('merchant',19)+' '+T('إعدادات المحل وساعات العمل','Shop settings and hours')+' · '+(s.open===false?T('مغلق','Closed'):T('مفتوح للطلبات','Accepting orders'))+'</summary>'+
 form('shopsettings','<label class=choice><input type=checkbox name=open '+(s.open===false?'':'checked')+'>'+T('استقبال طلبات جديدة','Accept new orders')+'</label><div class=fields>'+
 field('start',T('يفتح الساعة','Opens at'),'','time','required',s.start||'00:00')+field('end',T('يغلق الساعة','Closes at'),'','time','required',s.end||'00:00')+
 field('area',T('منطقة المحل','Pickup area'),'','text','maxlength=70',s.area||'')+field('place',T('عنوان الاستلام الظاهر للعملاء','Public pickup address'),'','text','maxlength=160',s.place||'')+'</div>'+
 num('minutes',T('مدة التجهيز بالدقائق','Prep time in minutes'),s.minutes||20,240)+
 '<small>'+T('بتوقيت مصر. الوقتان المتطابقان يعنيان ٢٤ ساعة. اغلق استقبال الطلبات لإيقاف البيع مؤقتًا.','Egypt time. Equal times mean 24 hours. Uncheck to pause new orders.')+'</small>',T('حفظ إعدادات المحل','Save shop settings'))+'</details>'
}
function shopState(f){
 const holder=$('shopInfo'),shop=f.elements.shop.value,p=d.products.find(x=>x.shop===shop)
 if(!p)return
 const i=p.info||{}
 if(holder.dataset.shop!==shop){
  if(holder.dataset.shop){f.elements.findItem.value='';f.elements.src.value='';f.elements.from.value=''}
  holder.dataset.shop=shop
  if(i.area)f.elements.src.value=i.area
  if(i.place)f.elements.from.value=i.place
  holder.innerHTML='<div class=shopTitle>'+icon('merchant')+'<div><bdi>'+E(p.store)+'</bdi><small>'+(i.open===false?T('مغلق مؤقتًا','Temporarily closed'):!i.start||i.start===i.end?T('متاح للطلب','Accepting orders'):i.start+' – '+i.end+T(' بتوقيت مصر',' Egypt time'))+(i.minutes?' · '+T('تجهيز ','Prep ')+i.minutes+T(' دقيقة',' min'):'')+'</small></div></div>'
 }
 f.querySelector('[type=submit]').disabled=i.open===false
 let matched=0
 for(let l of f.querySelectorAll('.sku[data-shop]')){
  const selected=l.dataset.shop===shop
  l.hidden=!selected||!l.dataset.item.toLowerCase().includes(f.elements.findItem.value.trim().toLowerCase())
  const q=l.querySelector('input');q.disabled=!selected;l.classList.toggle('inCart',+q.value>0)
  if(!l.hidden)matched++
 }
 $('noMatch').hidden=!!matched
}
function basket(b,goods){
 const sum=b.items.reduce((s,r)=>s+r.qty,0)
 $('cartLine').innerHTML='<div class=cartSum>'+T('السلة','Basket')+' · '+sum+'<b class=push>'+moneyText(goods)+'</b></div>'+
 b.items.map(x=>'<div class=cartSum><bdi>'+E(mealName(d.products.find(p=>p.id===x.id)))+' × '+x.qty+'</bdi><b class=push>'+moneyText(x.qty*x.price)+'</b>'+act('clearItem',T('حذف','Remove'),x.id,'small danger')+'</div>').join('')
}
const returnBlock=()=>kind!==0?'':'<div class=backBox><label class=choice><input name=round type=checkbox>'+T('احجز الرجوع كمان','Add a return ride')+'</label><div id=backTime hidden>'+date('returnAt',T('ميعاد الرجوع بتوقيت مصر','Return in Egypt time'))+'<small>'+T('مع ميعاد ذهاب واحد، هنعكس العناوين والمحطات في طلب تاني بنفس السعر المقترح. عروض كل اتجاه مستقلة.','One outbound time. We reverse the route for a separate return request at the same proposed price. Each has its own offers.')+'</small></div></div>'
function tracker(j){
 if(j.state===6)return ''
 const current=j.state-(j.kind===3?0:1),steps=j.kind===3?states.slice(0,6):states.slice(1,6)
 return '<div class=tracker>'+steps.map((s,i)=>'<span class="'+(i<=current?'reached':'')+'" title="'+translate(s)+'"></span>').join('')+'</div>'
}
function quoteOptions(j,cust){
 const summary=(o)=>o.votes?Number(o.stars).toFixed(1)+' ★ ('+o.votes+')':T('بدون تقييم بعد','No reviews yet')
 return (j.offers.length>1?'<label>'+T('ترتيب العروض','Compare offers')+'<select data-sort="'+j.id+'"><option value="fare">'+T('أقل سعر','Lowest price')+'</option><option value="eta">'+T('أسرع وصول','Fastest arrival')+'</option><option value="stars">'+T('أعلى تقييم','Top rated')+'</option></select></label>':'')+
 '<div class="stack quotes">'+j.offers.map(o=>'<article data-fare="'+o.fare+'" data-eta="'+o.eta+'" data-stars="'+(o.stars||0)+'"><div class=row><bdi>'+E(o.name)+'</bdi><b class=push>'+moneyText(o.fare)+'</b></div><small>'+summary(o)+'</small><p>'+E(o.vehicle)+' · '+o.eta+' دقيقة '+(o.returning_trip?' · راجع على الخط':'')+'</p><small>صالح حتى '+fmt(o.expires)+'</small><br>'+(cust?act('choose','احجز بإجمالي '+(j.goods+o.fare)+' ج',j.id,'primary',o.id):'')+'</article>').join('')+'</div>'
}
function receipt(j){
 popup('<div id=receipt><h2>'+T('مشوار · ملخص طلب مكتمل','Meshwaar · Completed order')+'</h2><bdi>#'+j.id.slice(0,8)+'</bdi><p>'+fmt(j.scheduled)+'</p><h3>'+E(j.src)+' ← '+E(j.dest)+'</h3>'+j.items.map(x=>'<p>'+E(x.name)+' × '+x.qty+(x.price?' · '+moneyText(x.price*x.qty):'')+'</p>').join('')+(j.discount?'<p>'+T('خصم الكوبون','Coupon discount')+' − '+moneyText(j.discount)+'</p>':'')+'<hr><p>'+T('المشتريات','Goods')+' · '+moneyText(j.goods)+'</p><p>'+T('أجرة النقل','Fare')+' · '+moneyText(j.fare)+'</p><h2>'+T('الإجمالي','Total')+'　'+moneyText(j.goods+j.fare)+'</h2><small>'+(j.payment==='cash'?T('كاش','Cash'):j.payment==='credit'?T('رصيد مشوار','Meshwaar credit'):j.payment==='vodafone'?T('فودافون كاش','Vodafone Cash'):'InstaPay')+' · '+T('ملخص الطلب لا يثبت السداد. راجع المدفوعات.','Order summary only. See Payments for receipts.')+'</small></div>'+act('printReceipt',T('طباعة أو حفظ PDF','Print or save PDF'),'','primary'))
}

function content(){
 if(kind===0)return num('seats','عدد الركاب',1,14)
 if(kind!==3)return '<div class=stack><h3>'+(kind===1?'الطرود':'بيانات الحمولة')+'</h3>'+packages()+'<div id=items></div>'+act('addItem',kind===1?'+ إضافة طرد':'+ إضافة حمولة')+'</div>'
 const shops=[...new Map(d.products.map(x=>[x.shop,x.store]))]
 if(!shops.length)return empty('مفيش منتجات متاحة. التاجر يقدر يضيف منتجات من حسابه.')
 return shelves(shops)
}
function book(){
 if(d.paused)return empty(T('الحجز متوقف مؤقتًا. تقدر تتابع طلباتك الحالية.','Bookings are paused. You can still track current requests.'),link('/orders',T('متابعة الطلبات','Track orders')))
 if(!services[kind])return empty('اختار نوع الخدمة',link('/book','حجز'))
 if(kind===3&&!d.products.length)return serviceCards()+'<section class=application><i class=badgeIcon>'+icon('merchant')+'</i><h2>'+T('المحلات لسه ما ضافتش منتجات','No shop items available yet')+'</h2><p>'+T('تقدر تطلب توصيل طرد أو ترجع بعد ما التاجر يضيف منتجاته.','Book a parcel delivery or check again once merchants list their products.')+'</p>'+link('/book?kind=1',T('توصيل طرد','Send a parcel'),'btn primary')+'</section>'
 const clients=role==='admin'?d.users.filter(x=>x.role==='customer'&&x.active&&!x.renew&&!x.application):[]
 if(role==='admin'&&!clients.length)return empty(T('لازم يكون عندك عميل نشط فعّلت حسابه عشان تضيف له طلب.','An active customer must first change their new password.'),link('/users',T('إدارة العملاء','Manage customers')))
 const body=opts+(role==='admin'?select('forUser',T('طلب بالنيابة عن العميل','Order for customer'),[['',T('اختر العميل','Select customer')],...clients.map(x=>[x.id,x.name+' · '+(x.email||x.login)])]):'')+(kind===3?content()+'<hr><h3 id=dropoff>'+T('تفاصيل التوصيل','Delivery details')+'</h3>':'')+'<div class=route>'+endpoint('src','from','من','قرية أو مدينة')+act('swap','⇆','','ghost')+endpoint('dest','to','إلى','وجهتك')+'</div><div id=stops></div>'+act('addStop','+ إضافة محطة في الطريق')+'<hr><h3>المركبات المناسبة</h3><small>اختار واحدة أو أكتر. هتحجز مركبة واحدة من العروض.</small><div class=row>'+vehicles[kind].map((v,i)=>'<label class=choice><input type=checkbox name=vehicle value="'+v+'" '+(i===0?'checked':'')+'>'+vehicleLabel(v)+'</label>').join('')+'</div>'+(kind===3?'':content())+'<hr><h3>ميعاد '+(kind?'التوصيل':'المشوار')+'</h3>'+schedule()+returnBlock()+'<h3>'+T('الأجرة والدفع','Fare and payment')+'</h3>'+(kind===0?select('pricing',T('طريقة الحساب','Fare basis'),[['person',T('لكل راكب','Per rider')],['vehicle',T('للعربية كلها','Whole vehicle')]]):'')+num('fare',T('السعر بالجنيه حسب الاختيار','Price in EGP for selected basis'),50)+select('payment',T('دفع الطلب بعد التنفيذ','Pay after completion'),[['cash',T('كاش للكابتن','Cash to driver')],['instapay','InstaPay'],...(d.vodafoneEnabled?[['vodafone',T('فودافون كاش','Vodafone Cash')]]:[]),...(role==='customer'&&!u.preview?[['credit',T('رصيد مشوار · ','Meshwaar credit · ')+moneyText(d.credit/100)]]:[])])+(role==='customer'&&u.email&&!u.preview?'<div class=row>'+act('savePay27',T('حفظ طريقة الدفع','Save method'))+act('loadPay27',T('استدعاء المحفوظة','Load saved method'))+act('clearPay27',T('مسح المحفوظة','Forget method'))+'</div><small>'+T('نحفظ نوع الدفع فقط لحسابك عند الطلب. لا نحفظ رقمًا سريًا أو تفويض خصم.','Only the chosen method is saved on request. No PIN or debit authorization.')+'</small>':'')+field('note','ملاحظات للكابتن بعد الحجز','اختياري','text','maxlength=200')+'<div class=tip id=total></div>'
 return serviceCards()+'<br><div class=columns><section class=stack><h2>'+['احجز مشوار','وصّل طرودك','انقل حمولتك','اطلب من المحل'][kind]+'</h2>'+form('new',body+(kind===3?field('coupon',T('كوبون اختياري','Optional coupon'),'','text','maxlength=18'):'')+(role==='customer'&&!u.preview?'<label class=choice><input type=checkbox name=secure checked>'+T('تأكيد الاستلام والتسليم برمزين. لازم تكون متاح وقت الاستلام والتسليم.','Require codes at pickup and delivery. Be available at both steps.')+'</label>':''),T('راجع الطلب','Review order'))+'</section><aside class=stack><section class=deep id=summary></section><section><h3>مواعيد الكباتن</h3><div id=matching></div></section><small>خلي العنوان التفصيلي في خانته. اسم المنطقة بيظهر للكباتن المطابقين، والتفاصيل للكابتن المقبول أثناء التنفيذ. راجع نقطة اللقاء مع الكابتن.</small></aside></div>'
}
function readOrder(f,preview=false){
 let data=new FormData(f),b=Object.fromEntries(data)
 const vals=k=>data.getAll(k)
 let items=kind===3?d.products.filter(p=>p.shop===b.shop&&+b['qty_'+p.id]>0).map(p=>({id:p.id,price:p.price,qty:+b['qty_'+p.id]})):vals('item').map((name,i)=>({name,weight:+vals('weight')[i],qty:+vals('qty')[i]}))
 let times=b.when==='now'?[0]:vals('time').map(x=>{if(!x&&!preview)throw Error('حدّد كل المواعيد');return cairo(x)})
 if(!preview&&new Set(times).size!==times.length)throw Error('فيه موعد مكرر')
 const returnAt=b.round&&b.returnAt?cairo(b.returnAt):0
 if(!preview&&b.round&&(!returnAt||times.length!==1||returnAt<=(times[0]||Date.now())))throw Error('اختار ميعاد رجوع بعد الذهاب مع موعد ذهاب واحد')
 return {secure:!!b.secure,coupon:b.coupon?.trim(),forUser:b.forUser,kind,items,times,returnAt,src:b.src,dest:b.dest,from:b.from,to:b.to,note:b.note,vehicles:vals('vehicle'),pricing:b.pricing||'vehicle',payment:b.payment,unitFare:+b.fare,fare:+b.fare*(b.pricing==='person'?+b.seats:1),seats:+b.seats||1,stops:vals('area').map((area,i)=>({area,detail:vals('detail')[i]}))}
}
function summary(){
 const f=document.querySelector('form[data-op=new]');if(!f)return
 const later=f.elements.when.value==='later';$('times').hidden=!later
 for(let e of f.querySelectorAll('[name=time]')){e.disabled=!later;e.required=later}
 if(kind===0){for(let el of f.querySelectorAll('[name=vehicle]')){el.disabled=capacity[el.value]<+f.elements.seats.value;if(el.disabled)el.checked=false}
 const on=f.elements.round.checked;$('backTime').hidden=!on;f.elements.returnAt.disabled=!on;f.elements.returnAt.required=on}
 if(kind===3)shopState(f)
 const b=readOrder(f,true),goods=b.items.reduce((n,p)=>n+p.qty*(p.price||0),0),total=goods+b.fare
 const n=b.times.length+(b.returnAt?1:0)
 if(kind===3)basket(b,goods)
 let route=[b.src||'البداية',...b.stops.map(s=>s.area||'محطة'),b.dest||'الوصول'].map(E).join('　←　')
 $('total').textContent=T('إجمالي الطلب ','Order total ')+(b.pricing==='person'?b.unitFare+' × '+b.seats+' = ':'')+total+' ج'+(n>1?' · لكل المواعيد '+total*n+' ج':'')
 $('summary').innerHTML='<h2>ملخص طلبك</h2><p>'+route+'</p><p>'+b.vehicles.map(E).join(' أو ')+'</p><hr>'+(kind===3?'<p>المنتجات　'+goods+' ج</p>':'')+'<p>'+T('الأجرة','Fare')+' <bdi dir=ltr>'+fare27(b)+'</bdi></p>'+(n>1?'<p>'+T('عدد الطلبات','Orders')+' · <bdi dir=ltr>'+total+' × '+n+'</bdi></p>':'')+'<strong>'+T('الإجمالي','Total')+' · '+moneyText(total*n)+'</strong><p>السعر النهائي حسب العرض اللي تختاره.</p>'
 $('summary').insertAdjacentHTML('beforeend',estimate(b))
 const start=coords(b.from),end=coords(b.to)
 if(start&&end)$('summary').insertAdjacentHTML('beforeend','<p>'+km(start,end).toFixed(2)+T(' كم بخط مستقيم بين الطرفين',' km straight-line')+' · <a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&origin='+start.join(',')+'&destination='+end.join(',')+'">'+T('عرض الطريق ووقت القيادة','Route and driving time')+' ↗</a></p>')
 if(b.coupon)$('summary').insertAdjacentHTML('beforeend','<small>'+T('المبلغ قبل الخصم. هتشوف السعر بعد الخصم قبل تأكيد الإرسال.','Discounted price will appear before final confirmation.')+'</small>')
 if(kind===3){
  const missing=cartCheck(b.items,d.products,n)
  if(missing.length)$('summary').insertAdjacentHTML('beforeend','<p role=alert>'+T('الكمية لا تكفي لكل المواعيد • ','Insufficient stock for all dates • ')+missing.map(E).join('، ')+'</p>')
 }
 if(kind===3&&b.items.length)$('summary').insertAdjacentHTML('beforeend',link('#dropoff',T('كمّل بيانات التوصيل','Continue to delivery'),'btn primary'))
 const matches=d.shifts.filter(s=>b.vehicles.includes(s.vehicle)&&(!b.src||sameArea(s.src,b.src))&&(!b.dest||sameArea(s.dest,b.dest))&&b.times.some(t=>s.start_at<=(t||Date.now())&&s.end_at>(t||Date.now())))
 $('matching').innerHTML=matches.map(s=>'<article><b>'+E(s.name)+' · '+E(s.vehicle)+'</b><p>'+E(s.src)+' ← '+E(s.dest)+'</p><small>'+fmt(s.start_at)+' حتى '+fmt(s.end_at)+'</small>'+act('use','استخدم الخط',s.id)+'</article>').join('')||'<p>مفيش وردية مطابقة حاليًا. راجع المنطقة والميعاد أو اطلب عروض وانتظر توفر كابتن.</p>'
}
function shifts(){return '<div class=columns><section><h2>سجّل تواجدك</h2>'+opts+form('shift','<div class=fields>'+area('src','من','منطقة البداية')+area('dest','إلى','منطقة الوصول')+'</div>'+select('vehicle','المركبة',[...new Set(vehicles.flat())])+'<div class=fields>'+date('start','من • فارغ يعني دلوقتي')+date('end','حتى • بتوقيت مصر',true)+'</div><label class=choice><input type=checkbox name=back> راجع على الخط</label><small>اكتب اسم المنطقة بنفس كتابة العميل. تقدر تسجّل أكتر من وردية بمواعيد مختلفة.</small>','حفظ الوردية')+'</section><aside><section><h2>الورديات النشطة</h2>'+(d.shifts.map(s=>'<article><h3>'+E(s.src)+' ← '+E(s.dest)+'</h3><p>'+E(s.vehicle)+(s.returning_trip?' · رجوع':'')+'</p><p>'+fmt(s.start_at)+' حتى '+fmt(s.end_at)+'</p>'+'<button type=button class=jump11 data-back11="'+E(s.id)+'">'+T('جهّز وردية الرجوع','Prepare return shift')+'</button>'+act('off','إنهاء الوردية',s.id,'small danger')+'</article>').join('')||empty('سجّل أول وردية عشان توصلك الطلبات.'))+'</section></aside></div>'}
function store(){return merchantPanel()+'<div class=columns><section><h2>منتجات '+E(u.name)+'</h2>'+(d.products.map(p=>'<article class=row data-stock11="'+E(p.id)+'" id="sku11-'+E(p.id)+'">'+food(p)+'<span>'+E(mealName(p))+' • '+p.price+' ج</span>'+tag(p.active?'متوفر':'متوقف')+act('editStock',T('تعديل','Edit'),p.id)+act('stock',p.active?'إيقاف البيع':'إتاحة المنتج',p.id)+camera9(p.id,'product')+'<details><summary>'+T('المخزون والقسم','Stock and category')+' · '+(p.quantity??'—')+'</summary>'+form('inventory','<input type=hidden name=revision value="'+(p.quantity??'')+'">'+field('category',T('القسم','Category'),'','text','maxlength=36',p.category)+num('quantity',T('الرصيد المتاح','Available units'),p.quantity??0,999999,0),T('حفظ','Save'),p.id)+'</details></article>').join('')||empty('أضف منتجات عشان تظهر في متجر العميل.'))+'</section><section><h2>منتج جديد</h2>'+form('product',field('name','اسم المنتج والوحدة','مثلاً أرز كيس كيلو','text','required minlength=2 maxlength=60')+num('price','سعر الوحدة بالجنيه',35),'إضافة للمتجر')+'</section></div>'}
function trip(j){
 const cust=role==='customer',capt=role==='captain',seller=role==='merchant',expired=j.state===1&&Date.now()>=Math.max(j.updated+1800000,j.scheduled)
 let h='<section id="trip-'+E(j.id)+'" class=stack><div class=row>'+tag(expired?'انتهت العروض':states[j.state],j.state===6||expired?'warn':'')+'<small>'+services[j.kind]+' · '+fmt(j.scheduled)+'</small><small class=push>#'+j.id.slice(0,6)+'</small></div><div><h3>'+[j.src,...j.stops.map(x=>x.area),j.dest].map(E).join(' ← ')+'</h3><small>'+E(j.vehicle||j.vehicles.join(' أو '))+'</small></div>'
 h+=tracker(j)+trip11(j)
 if(j.discount)h+=tag(T('خصم المنتجات ','Goods discount ')+moneyText(j.discount))
 if(j.pin)h+='<div class=tip>'+T('أعطِ السائق الرمز عند ','Give this code only at ')+(j.state===4?T('التسليم','delivery'):T('الاستلام','pickup'))+' · <bdi>'+E(j.pin)+'</bdi></div>'
 if([2,3,4].includes(j.state)&&j.addresses){
 const end=j.state===4?j.addresses.to:j.addresses.from
 h+='<div class=live10>'+(capt?'<button type=button class=small data-live="'+E(j.id)+'">'+T('شارك موقعي','Share location')+'</button><output></output>':'<div data-position="'+E(j.id)+'" data-end="'+E(end)+'"></div>')+'<div class=row><button type=button class="small danger" data-alert10="'+E(j.id)+'">'+T('بلاغ عاجل','Urgent report')+'</button><a class="btn small" href="/support?trip='+E(j.id)+'">'+T('دعم الطلب','Support')+'</a><button class=small type=button data-share10="'+E(j.id)+'">'+T('مشاركة الملخص','Share summary')+'</button></div></div>'
 }
 if(cust&&j.state===5&&!u.preview)h+=link('/payments#bill-'+j.id,T('سداد ومراجعة الدفعات','Payments and receipts'),'btn small')
 if(!u.preview&&cust&&[2,3,4].includes(j.state))h+='<div class=row>'+act('showPhoto',T('صورة السائق','Driver photo'),j.driver,'small','avatar')+act('showPhoto',T('المركبة','Vehicle'),j.driver,'small','car')+'</div>'
 if(!u.preview&&[1,2].includes(j.kind)&&(cust||role==='admin'||capt&&j.addresses))h+='<details><summary>'+T('صورة الشحنة','Shipment photo')+'</summary><div class=row>'+act('showPhoto',T('عرض','View'),j.id,'small','cargo')+(cust&&j.state===1?camera9(j.id,'cargo'):cust?act('removePhoto',T('حذف الصورة','Remove photo'),j.id,'small danger','cargo'):'')+'</div></details>'
 h+='<p class=tip>'+(j.seats?j.seats+T(' ركاب · إجمالي المجموعة ',' riders · group total ')+moneyText(j.fare)+' · ':'')+(j.payment==='cash'?T('كاش للكابتن','Cash to driver'):j.payment==='credit'?T('رصيد مشوار','Meshwaar credit'):j.payment==='vodafone'?T('فودافون كاش','Vodafone Cash'):'InstaPay')+'</p>'
 if(capt&&j.state===5&&j.payment==='cash'&&!u.preview)h+=j.received?tag(T('تم التحصيل','Collected')):form('cashReceived','',T('استلمت كاش ','Received cash ')+moneyText(j.goods+j.fare),j.id)
 if(j.kind===3&&(role==='merchant'||role==='admin'))h+='<p class=tip>'+T('صافي المحل بعد العمولة ','Merchant net after fee ')+moneyText(j.goods-fee8(j.goods,j.shopRate||0)/100)+' · '+(j.shopRate||0)+'%</p>'
 if(j.addresses)h+=pinLinks(j.addresses,T)
 h+='<div class=actions7>'+orderLinks7(j)+'</div>'
 if(cust&&j.state===1&&!j.offers.length&&j.scheduled>Date.now()-86400000)h+='<details><summary>'+T('عدّل السعر وجدّد طلب العروض','Edit price and reopen bidding')+'</summary>'+form('renewOffer','<input type=hidden name=revision value="'+j.updated+'"><small>'+T('متاح قبل الحجز وفي غياب عرض سارٍ، خلال يوم من الموعد.','Before booking with no live offer, until one day past pickup.')+'</small>'+num('fare',T('إجمالي الأجرة الجديد','New total fare'),j.fare),T('تجديد العروض','Reopen bidding'),j.id)+'</details>'
 if(j.addresses?.back)h+=tag(T('رحلة الرجوع','Return ride'))
 if(j.addresses?.prep&&j.state===0)h+=tag(T('وقت التجهيز التقريبي ','Estimated prep ')+j.addresses.prep+T(' دقيقة',' min'))
 if(j.state===5)h+=act('receipt',T('ملخص الطلب والطباعة','Order summary and print'),j.id)
 if(j.addresses)h+='<details><summary>تفاصيل العنوان والمحطات</summary>'+[j.addresses.from,...j.stops.map(s=>s.detail),j.addresses.to,j.addresses.note].filter(Boolean).map(x=>'<p>'+E(x)+'</p>').join('')+'</details>'
 if(j.items.length)h+='<div>'+j.items.map(l=>'<p>'+E(l.name)+' × '+l.qty+(l.price?' · '+l.qty*l.price+' ج':l.weight?' · '+l.weight+' كجم للقطعة':'')+'</p>').join('')+'</div>'
 h+='<div><b>'+(j.driver?'الإجمالي':'الإجمالي المقترح')+'　'+(j.fare+j.goods)+' ج</b>'+(j.goods?'<p>سلع '+j.goods+' ج · نقل '+j.fare+' ج</p>':'')+(j.captain?'<p>الكابتن '+E(j.captain)+'</p>':'')+'</div>'
 if(u.preview&&cust&&j.state===0)h+=act('switchPreview','انتقل للتاجر لتجهيز الطلب','merchant','primary')
 if(u.preview&&cust&&[2,3,4].includes(j.state))h+=act('switchPreview','انتقل للكابتن لإكمال الطلب','captain','primary')
 if(u.preview&&!cust&&((seller&&j.state===1)||(capt&&j.state===5)))h+=act('switchPreview','ارجع للعميل','customer','primary')
 if(j.state===0&&seller)h+=act('ready','جاهز للتوصيل',j.id,'primary')
 if(j.state===1&&!expired){
  if(capt)h+=form('bid','<div class=fields>'+num('fare','إجمالي أجرة النقل',j.fare)+num('eta','الوصول بالدقائق',8,180)+'</div>','إرسال أو تعديل العرض',j.id)
  if(cust&&u.preview&&!j.offers.length)h+=act('simulate','استلام عرض تجريبي',j.id,'primary')
  if(cust&&!j.offers.length)h+=empty('لسه مفيش عروض. اضغط تحديث لما الكابتن يبعت عرضه.')
  if(j.offers.length)h+=quoteOptions(j,cust)
 }
 if(capt&&j.state>=2&&j.state<=4)h+=act('next',['وصلت','بدء الرحلة','إنهاء الطلب'][j.state-2],j.id,'primary',j.state)
 if((cust&&j.state<=3)||(seller&&j.state===0)||(capt&&[2,3].includes(j.state)))h+=act('cancel','إلغاء الطلب',j.id,'danger')
 if(j.rating)h+='<b>'+j.rating+' / ٥ ★</b>'
 if(j.state===5&&cust&&!j.rating)h+=form('rate',select('rating','تقييم الكابتن',[5,4,3,2,1]),'حفظ التقييم',j.id)
 if(cust&&(expired||j.state>=5))h+=link('/book?kind='+j.kind+'&repeat='+j.id,'اطلب نفس المسار','btn')
 if(role==='admin')h+='<p>'+T('العميل','Customer')+' · '+E(d.users.find(x=>x.id===j.owner)?.name)+'</p>'
 return h+'</section>'
}
function orders(){
 let filter=params.get('filter')||'all',rows=d.trips.filter(j=>filter==='active'?j.state<5:filter==='done'?j.state===5:filter==='future'?j.scheduled>Date.now()&&j.state<5:true)
 return '<div class=tabs>'+Object.entries({all:'الكل',active:'جارية',future:'مجدولة',done:'مكتملة'}).map(([k,v])=>link('/orders?filter='+k,v,k===filter?'active':'')).join('')+'</div><div class=cards style="align-items:start">'+(rows.map(trip).join('')||empty(role==='captain'?'مفيش طلبات متاحة. اتأكد من ورديتك والاتجاه والمركبة.':'مفيش طلبات هنا حاليًا.',link(home(),'رجوع','link')))+'</div>'
}
function admin(){
 const n=d.requests.length+d.users.filter(x=>x.application==='pending').length
 return (n?'<div class="row reviewBanner"><b>'+T('طلبات انضمام مستنية موافقتك','Applications awaiting approval')+' · '+n+'</b>'+link('/users',T('مراجعة الطلبات','Review applications'),'btn primary small push')+'</div>':'')+'<div class=adminBanner><div><small>MESHWAAR　 /　 OPERATIONS</small><h2>أهلًا يا مصطفى</h2><p>تابع الطلبات وراجع حسابات الفريق.</p></div><div class=row>'+link('/account',T('افتح حسابي','My account'),'btn primary')+link('/users',T('إدارة الحسابات','Manage accounts'),'btn ghost')+'</div></div>' + '<div class=metrics>'+[['الطلبات المعروضة',d.trips.length],['طلبات مكتملة',d.trips.filter(t=>t.state===5).length],['ورديات متاحة',d.shifts.length],['بلاغات مفتوحة',d.tickets.filter(t=>!t.answer).length]].map(([l,v])=>'<article><small>'+l+'</small><div class=number>'+v+'</div></article>').join('')+'</div><br><div class=columns><section><h2>إجراءات سريعة</h2><p>سجّل طلب لعميل أو تابع المواعيد وحسابات الفريق.</p><div class=row>'+link('/book','＋ طلب جديد','btn primary')+link('/calendar','جدول الأسبوع')+link('/users','إنشاء حسابات')+link('/finance','حساب الربحية')+link('/library','أدلة الفريق')+'</div><hr><h3>آخر الطلبات</h3>'+(d.trips.slice(0,5).map(t=>link('/orders#trip-'+t.id,'<b>'+E(t.src)+' ← '+E(t.dest)+'</b>'+tag(states[t.state]),'quickTrip')).join('')||empty('لم يتم تسجيل طلبات بعد.'))+'</section><aside class=stack><section class=deep><h2>'+(d.paused?'الاستقبال متوقف':'استقبال الطلبات متاح')+'</h2><p>الإيقاف يمنع الحجز والعروض الجديدة ويسمح بإتمام الطلبات المحجوزة.</p>'+act('pause',d.paused?'استئناف':'إيقاف مؤقت','','primary')+'</section><section class=plans><h3>أدوات المشرف</h3>'+link('/brand','الهوية والإعلان وQR','link')+link('/guide','خطوات تجربة التشغيل','link')+link('/sandbox','حسابات التجربة','link')+link('/deliverables','ملفات التسليم','link')+'</section></aside></div>'
}
function users(){
 const pending=d.users.filter(x=>x.application==='pending')
 return access16()+(pending.length?'<section class="mailLink"><h2>'+T('طلبات الانضمام','Join requests')+' · '+pending.length+'</h2><p>'+T('راجع بيانات المتقدم قبل تفعيل حسابه. البريد مُدخل يدويًا.','Check the application before approving. The email is self-reported.')+'</p>'+pending.map(x=>'<article class=row><span><b>'+E(x.name)+'</b> · '+shortRole(x.role)+'<br><bdi>'+E(x.email)+'</bdi></span><div class="row push">'+act('review',T('موافقة','Approve'),x.id,'primary',1)+act('review',T('رفض','Decline'),x.id,'danger',0)+'</div></article>').join('')+'</section>':'')+ '<div class=columns><section><h2>فريق مشوار</h2><input id=directorySearch type=search placeholder="ابحث بالاسم أو الإيميل أو الدور">'+d.users.filter(x=>x.application!=='pending').sort((a,b)=>Number(d.pins.includes(b.id))-Number(d.pins.includes(a.id))).map(x=>'<article data-u11="'+E(x.id)+'" class="person '+(d.pins.includes(x.id)?'pinned8':'')+'">'+(x.role==='admin'?link(verifiedOwner?'/account#ownerKey':'/account#security',T('كلمة مروري','My password'),'link'):act('pinUser',d.pins.includes(x.id)?T('إلغاء التثبيت','Unpin'):T('تثبيت','Pin'),x.id,'small',d.pins.includes(x.id)?0:1))+person(x)+'<div class=row><span><b>'+E(x.name)+'</b> · '+roles[x.role]+'<br><bdi>'+E(x.email||x.login)+'</bdi></span>'+tag(x.application==='declined'?T('مرفوض','Declined'):!x.active?'موقوف':x.renew?'يحتاج تعيين كلمة':'نشط')+'</div>'+(x.role==='admin'||x.application?'':'<div class=row>'+act('editPass',T('تعيين كلمة المرور','Set password'),x.id,'small primary')+act('reset',T('توليد كلمة جديدة','Generate new password'),x.id)+act('toggle',x.active?'إيقاف':'تفعيل',x.id,'small ghost',x.active)+'</div>')+'</article>').join('')+'</section><section><h2>إضافة حساب</h2><p>اكتب كلمة مرور، أو سيب الخانتين فاضيين عشان تتولد كلمة جديدة تظهر مرة واحدة.</p>'+form('invite',select('role','نوع الحساب',[['customer','عميل'],['captain','كابتن'],['merchant','تاجر'],['assistant','مساعد الإدارة']])+nameField+emailField()+password8(false),'إنشاء الحساب')+'</section></div>'}
function support(){return '<div class=columns><section><h2>الرسائل</h2>'+(d.tickets.slice().sort((a,b)=>ticketRank(a)-ticketRank(b)||Number(b.plus)-Number(a.plus)).map(t=>'<article data-ticket11="'+E(t.id)+'">'+(t.plus?tag('Plus'):'')+(urgent(t)?tag(T("عاجل","Urgent"),"warn"):"")+'<small>'+E(t.name)+' · '+fmt(t.created)+'</small><p data-original>'+E(t.body)+'</p>'+(t.trip?link('/orders#trip-'+t.trip,T('فتح الطلب','Open order')+' #'+t.trip.slice(0,6),'btn small'):'')+(t.answer?'<b>رد الإدارة • '+E(t.answer)+'</b>':role==='admin'?form('answer',field('answer','رد الإدارة','','text','required minlength=2 maxlength=500'),'إرسال الرد',t.id):tag('بانتظار الرد'))+'</article>').join('')||empty('لسه مفيش رسائل.'))+'</section><section><h2>تواصل مع الإدارة</h2>'+form('ticket',select('topic','القسم',['مشكلة طلب','دخول الحساب','الحسابات المالية','المتجر','اقتراح'])+select('priority','الأولوية',['عادي','عاجل'])+'<label>وصف المشكلة<textarea name=body rows=4 required minlength=3 maxlength=455 placeholder="اشرح المشكلة بدون بيانات حساسة"></textarea></label>','تسجيل رسالة')+'</section></div>'}
function guide(){return '<div class=cards>'+[
 ['البداية',T('اختار الخدمة أو الدور، واكتب إيميلك وكلمة المرور. لو عندك اسم مستخدم قديم اكتبه مكان البريد، واربط بريدك من حسابي. طلبات السائق والتاجر بتظهر للمدير في الحسابات.','Select a service or role and sign in by email. For a legacy username, enter it instead of email and link your email under Account. Drivers and merchants require admin review.')],
 ...(role==='admin'?[['الإدارة','إنشاء الحسابات من صفحة الحسابات للمالك فقط. من «حسابي» تقدر تستعيد كلمة المرور. إضافة حسابات للفريق لا تمنحهم دخول الاستضافة الخاصة.']]:[]),
 ['العميل','اكتب المنطقتين والعنوانين، وأضف محطات لو محتاج. اختار المركبات والكمية والموعد. راجع الإجمالي لكل موعد قبل طلب العروض.'],
 ['الكابتن','من وردياتي اختار نفس اسم المنطقة واتجاه الرحلة والمركبة ووقت التوفر، وبعدها افتح الطلبات. ابعت عرض سعر، وبعد الحجز سجّل وصولك وبداية الرحلة ونهايتها.'],
 ['المتجر','أضف المنتجات كوحدات بأسعار بالجنيه. العميل يختار منتجات من محل واحد في الطلب. اضغط جاهز للتوصيل لفتح عروض الكباتن.'],
 ...(role==='admin'?[['اختبار سريع','من حسابات التجربة اختار العميل واطلب مشوار. اضغط «استلام عرض تجريبي» واحجزه. بدّل للكابتن وسجّل الوصول وبدء الرحلة وإنهاءها، ثم ارجع للعميل للتقييم.']]:[]),
 ['البيانات والتكلفة','الطلبات المسجلة محفوظة على الخادم. اختار سعر الفرد أو المركبة قبل التأكيد. عروض الكباتن إجمالية. ادفع كاش للكابتن أو حوّل عبر InstaPay وسجّل مرجع التحويل للمراجعة من المدفوعات. الخريطة تقترح أسماء الدليل وتسمح بعنوان يدوي.']].map(([l,t])=>'<section><h2>'+l+'</h2><p>'+t+'</p></section>').join('')+'</div>'}
function brand(){return '<div class=columns><section>'+video()+'<br>'+link('/ad.mp4','فتح فيديو الإعلان','link')+'</section><aside class=stack><section><h2>هوية مشوار</h2><img width="100%" style="border-radius:18px" src="/scene.webp" alt="سيارة مشوار ومندوب التوصيل"><div class=row><a href="/icon512.png" download><img width=104 src="/icon512.png" alt="الشعار"><br>حفظ الشعار</a><a href="/qr.png" download><img width=120 src="/qr.png" alt="رمز الاستجابة"><br>حفظ الرمز</a></div><p>الكود بيفتح موقع مشوار. الخدمة حسب توفّر السائقين في منطقتك.</p><a href="/ad.mp4" download class="btn dark">تنزيل الفيديو</a></section></aside></div>'}
function library(){
 const t=(a,b)=>english?b:a
 return '<section class=lib><h2>'+t('مكتبة الفريق','Team library')+'</h2><p>'+t('١٧٧ دليل تطبيقي لمشوار و٤٠٦ مراجع من الحزم. الأدلة بالعربي وتقدر تنزّلها. فهرسة الحزم لا تثبّت أي إضافات.','177 downloadable Arabic playbooks and 406 package references. Catalog entries do not install extensions.')+'</p><div class=fields><label>'+t('بحث','Search')+'<input type=search id=search placeholder="'+t('مثال، عرض السعر','e.g. bid')+'"></label><label>'+t('المجموعة','Category')+'<select id=category></select></label></div><div class=row><p id=count aria-live=polite></p><button type=button class="btn small dark" id=saveAll>'+t('تنزيل الأدلة المعروضة','Save visible playbooks')+'</button></div><div id=list></div></section>'
}
async function showLibrary(){
 const t=(a,b)=>english?b:a
 const {playbooks}=await api('playbooks',{})
 const refs=await fetch('/catalog.json').then(r=>r.json())
 const guides=[...playbooks,...refs]
 $('category').innerHTML='<option value="">'+t('كل المجموعات','All categories')+'</option><option value="*">'+t('أدلة مشوار فقط','Playbooks only')+'</option>'+[...new Set(guides.map(x=>x[0]))].map(s=>'<option value="'+E(s)+'">'+E(s)+'</option>').join('')
 function md([g,n,title,example,test,tools]){
  return ['# '+title,g+' · '+n,'## الأدوات',tools,'## خطوات التطبيق','حدّد الدور واستخدم بيانات وهمية. طبّق المثال مع تسجيل النتيجة، ثم غيّر مدخلًا واحدًا وقارن الحالتين.','## مثال',example,'## اختبار القبول',test,'## النتيجة','اكتب النتيجة الفعلية والدليل، وحالة الاختبار، والمسؤول عن المتابعة.','## ضوابط الاستخدام','نص أصلي للمشروع بلا كود تنفيذي. لا ترسل معلومات خاصة. راجع تراخيص الأدوات الخارجية واحصل على الموافقة قبل أي إجراء على حساب حقيقي.'].join('\n\n')
 }
 let rows=[]
 function save(set,name){
  const file=new Blob([set.map(md).join('\n\n---\n\n')],{type:'text/markdown;charset=utf-8'}),a=document.createElement('a')
  a.download=name+'.md';a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 const refresh=()=>{
  const filter=$('category').value,word=$('search').value.trim().toLowerCase()
  rows=guides.filter(x=>(!filter||(filter==='*'?x.length>3:x[0]===filter))&&x.join(' ').toLowerCase().includes(word))
  $('count').textContent=rows.length+' / '+guides.length
  $('saveAll').disabled=!rows.some(x=>x.length>3)
  $('list').innerHTML=rows.map(([g,n,title,example,test,tools],i)=>'<details data-original dir="rtl"><summary>'+(test?E(title):'<bdi>'+E(n)+'</bdi>')+' <small> · '+E(g)+'</small></summary>'+(test?'<bdi dir="ltr">'+E(n)+'</bdi><p><b>الأدوات</b>　'+E(tools)+'</p><p><b>مثال</b>　'+E(example)+'</p><p><b>اختبار القبول</b>　'+E(test)+'</p><button type=button class="btn small" data-pick="'+i+'">'+t('تحميل الدليل','Save playbook')+'</button>':'<p>'+E(title)+'</p>')+'</details>').join('')||'<p>'+t('مفيش نتائج مطابقة. جرّب كلمة تانية.','No matches. Try another keyword.')+'</p>'
 }
 $('list').onclick=e=>{let b=e.target.closest('[data-pick]');if(b){let row=rows[b.dataset.pick];save([row],row[1])}}
 $('saveAll').onclick=()=>save(rows.filter(x=>x.length>3),'Meshwaar-Playbooks')
 $('search').oninput=$('category').onchange=refresh;refresh()
}

async function render(){
 const sess=await api('session')
 viewerScope=sess.scope||'preview';verifiedOwner=!!sess.isOwner;setup=sess.setup;u=sess.user;role=u?.role;d=sess;header()
 if(u?.renew&&page!=='account')return location.replace('/account')
 if(u?.application&&page!=='account'&&page!=='guide')return $('app').innerHTML=waitForTeam()
 if(page==='signup'&&location.hash.startsWith('#edit=')){
  if(u)return $('app').innerHTML='<section class=application>'+T('افتح رابط التعديل في نافذة خاصة بدون تسجيل دخول.','Open the edit link in a private signed-out window.')+'</section>'
  return edit27()
 }
 if(!page){sessionStorage.removeItem('after');return $('app').innerHTML=landing()}
 if(page==='deliverables'&&role==='admin'&&!u.renew)return $('app').innerHTML=bar(title[page])+files()
 if(page==='guide'||page==='brand')return $('app').innerHTML=bar(title[page])+(page==='guide'&&u&&!u.renew&&!u.application?'<section class=panel11><h2>'+T('دليل حسابك','Your quick guide')+'</h2>'+helpTopics().map(x=>'<details><summary>'+T(x[1],x[2])+'</summary><p>'+T(x[3],x[4])+'</p></details>').join('')+'</section>':'')+(page==='guide'?extrasGuide()+guide():brand())
 if(!setup&&page==='login'&&!choice&&byKey(params.get('service'))?.[6].includes('?kind='))return $('app').innerHTML=chooseRole(byKey(params.get('service')))
 if(!u&&['sandbox','deliverables'].includes(page))return location.replace('/')
 if(!u){
  if(page==='admin'&&!verifiedOwner&&sess.googleOwner)return googleOwner29()
  if(page==='admin'&&!verifiedOwner&&!setup&&location.protocol==='https:'&&location.hostname.endsWith('.chatgpt.site'))return $('app').innerHTML='<a class="btn primary" target="_top" href="/signin-with-chatgpt?return_to=/admin">'+T('تحقق من هويتك','Verify identity')+'</a>'
  if(page==='admin'&&!verifiedOwner&&!setup&&location.protocol==='https:')return $('app').innerHTML='<a class="btn primary" target="_top" href="https://meshwaar-ashmoun.subtlemoss32.chatgpt.site/admin">'+T('تحقق من هويتك','Verify identity')+'</a>'
  if(page!=='admin'&&!verifiedOwner&&!setup&&(choice?.[1]==='admin'||pages.admin.includes(page)&&!pages.customer.includes(page)))return location.replace('/login')
  if(!['login','signup','setup'].includes(page))sessionStorage.setItem('after',path+location.search)
  $('app').innerHTML=auth()
  if($('signin24'))mountLogin24()
  return
 }
 if(['login','signup','setup'].includes(page)){
  if(choice&&choice[1]!==role){
   if(role==='admin')return location.replace('/sandbox'+qChoice(choice))
   return $('app').innerHTML='<section class=application><h2>'+T('تبديل الحساب','Switch account')+'</h2><p>'+shortRole(role)+' · '+E(u.name)+'</p><p>'+T('لازم تخرج من حسابك الحالي عشان تدخل بحساب تاني.','Sign out to continue with a different account.')+'</p><div class=row>'+act('changeAccount',T('خروج ومتابعة','Sign out and continue'),choice[0],'primary')+link(home(),T('ارجع لحسابي','Back to my account'))+'</div></section>'
  }
  return location.replace(choice?choice[6]:home())
 }
 if(page==='admin'&&role!=='admin')return $('app').innerHTML=empty(T('أنت في حساب مختلف.','Another account is active.'),u.preview?act('exit',T('ارجع للإدارة','Back to admin')):act('changeAccount',T('خروج ودخول الإدارة','Switch to administrator'),'admin','primary'))
 if((u.preview&&page==='account')||(page!=='account'&&!pages[role].includes(page))){ $('app').innerHTML=empty('الصفحة دي مش متاحة لنوع حسابك.',link(home(),'افتح صفحتي'));return }
 if(role==='assistant'){
  if(page==='account'){$('app').innerHTML=bar(title.account)+account();return}
  if(page!=='desk')return location.replace('/desk')
  const work=await api('desk',{});d.requests=work.requests||[]
  $('app').innerHTML=bar(title.desk,act('refresh',T('تحديث','Refresh')))+desk16(work)
  return
 }
 if(!u.renew&&!u.application){
 const focus=page==='orders'?location.hash.slice(6):page==='support'?params.get('trip'):''
 d=await api(focus?'data?focus='+encodeURIComponent(focus):page==='payments'?'data?ledger=1':'data')
 opts='<datalist id="places">'+(d.places||[]).map(x=>'<option value="'+E(x.name)+'"></option>').join('')+'</datalist>'
 if(['reports','finance','costs','quality','earnings'].includes(page)){
  d.history=[];let cursor=''
  do{const result=await api('history',{cursor});d.history.push(...result.rows);cursor=result.next}while(cursor)
  d.history.sort((a,b)=>b.updated-a.updated)
 }
 }
 if(page==='wallet'&&!u.renew&&!u.application)d.wallet=await api('wallet',{})
 if(page==='payments'&&!u.preview)d.payments=await api('payments',{})
 const view={places:directory17,payments:payments16,wallet:wallet15,readiness:readiness8,dispatch:board7,radar:board7,kitchen:board7,saved:saved7,messages:messages7,reports:reports7,costs:costs7,quality:quality7,today:today7,calendar,earnings,customer:customerHub,sandbox,orders,shifts,store,finance:()=>range7()+financial8()+finance({...d,trips:history7()})+gaps(),address:addresses,account,book,support,users,admin,library}
 $('app').innerHTML=bar(title[page],page==='account'?'':act('refresh','تحديث'))+(d.paused?'<p class=tip>استقبال الطلبات الجديدة متوقف حاليًا.</p>':'')+dashboard11()+enhance()+extra10()+view[page]()
 wireExtras()
 pulse15()
 tools11()
 bind11();jump11()
 if(page==='sandbox'&&choice&&choice[1]!=='admin'){
   document.querySelector('.fastDemo h2').textContent=T('تجربة','Preview')+' · '+label(choice)
   document.querySelector('select[name=role]').value=choice[1]
   document.querySelector('form[data-op=sandbox]').insertAdjacentHTML('beforebegin','<p class=tip>'+T('هتجرّب ','Preview · ')+label(choice)+'</p>')
 }
 if(page==='payments'&&location.hash.startsWith('#bill-')){const bill=document.getElementById(location.hash.slice(1));if(bill){const panel=bill.querySelector('.pay27');if(panel)panel.open=true;bill.scrollIntoView({block:'center'})}}
 if(page==='orders'&&location.hash.startsWith('#trip-'))document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'center'})
 if(page==='shifts'||page==='store')$('app').insertAdjacentHTML('beforeend','<div class=nextAction>'+link('/orders',T(page==='shifts'?'شوف الطلبات المتاحة':'راجع طلبات المحل',page==='shifts'?'See available requests':'View shop orders')+icon('arrow',18),'btn dark')+'</div>')
 if(page==='finance')window.report()
 if(page==='earnings')computeEarnings()
 badge()
 if(page==='orders'){
  $('app').querySelector('.bar').insertAdjacentHTML('beforeend','<small id=autoState>'+T('متابعة تلقائية كل ٢٠ ثانية','Updates every 20 seconds')+'</small>')
  const saved=(sessionStorage.getItem('lastOrder')||'').split(',').filter(id=>d.trips.some(x=>x.id===id))
  sessionStorage.removeItem('lastOrder')
  if(saved.length){
   $('app').querySelector('.bar').insertAdjacentHTML('afterend','<section class="reviewBanner row" role="status"><b>'+T('تم تسجيل الطلبات','Requests saved')+' · '+saved.length+'</b>'+saved.map(id=>link('/orders?focus='+encodeURIComponent(id)+'#trip-'+encodeURIComponent(id),T('متابعة','Track')+' #'+E(id.slice(0,6)),'btn small')).join('')+'</section>')
   say(english?'Request saved':'تم حفظ طلبك')
  }
 }
 if(page==='library')await showLibrary()
 if(page==='book'&&services[kind]&&document.querySelector('form[data-op=new]')){
  document.querySelector('[data-op=new]').classList.add('bookingForm')
  const place=d.addresses?.find(x=>x.id===params.get('pickup'))
  if(place){const f=document.querySelector('form[data-op=new]');f.elements.src.value=place.area;f.elements.from.value=place.detail}
  let prev=d.trips.find(j=>j.id===params.get('repeat')&&j.kind===kind)
  if(prev&&prev.addresses){let f=document.querySelector('form[data-op=new]');for(let k of ['src','dest','fare','from','to'])f.elements[k].value=prev[k]??prev.addresses[k]
  if(kind===0){f.elements.pricing.value='vehicle';f.elements.seats.value=prev.seats||1}
  f.elements.payment.value='cash'
  for(let s of prev.stops){append('stops',5,stopHtml());let el=$('stops').lastElementChild;el.querySelector('[name=area]').value=s.area;el.querySelector('[name=detail]').value=s.detail}
  say('راجع المركبة والمحتويات والموعد قبل التأكيد')}
  setup14(document.querySelector('form[data-op=new]'))
  summary()
 }
}
function append(id,max,body){if($(id).children.length>=max)return say('وصلت للحد الأقصى');$(id).insertAdjacentHTML('beforeend',removable(body))}
const stopHtml=()=>'<div class=fields>'+area('area','منطقة المحطة','اسم المنطقة')+field('detail','العنوان التفصيلي','','text','required maxlength=160')+'</div>'
function showTemp(x,extra=""){popup('<h2>كلمة مرور جديدة</h2><p>احفظها دلوقتي وسلّمها لصاحب الحساب بشكل خاص. مش هتظهر تاني.</p><bdi>'+E(x.login)+'</bdi><input readonly dir=ltr aria-label="كلمة جديدة" value="'+E(x.temporary)+'" onclick="this.select()">'+extra)}
document.addEventListener('submit',async e=>{
 const f=e.target,op=f.dataset.op;if(!op)return;e.preventDefault();if(loading)return
 loading=true;let submit=f.querySelector('[type=submit]'),error=f.querySelector('.error');submit.disabled=true;error.hidden=true
 try{
 let b=op==='new'?readOrder(f):Object.fromEntries(new FormData(f))
 if(op==='access'){
  for(const k of ['photoIds'])b[k]=new FormData(f).getAll(k)
 }
 if(op==='login'){
  b.login=f.dataset.identity
  b.accountType=f.dataset.role
  if(!b.login||!b.accountType)throw Error(T('اكتب اسم المستخدم تاني','Enter your username again'))
 }
 if(op==='vodafoneConfig'&&!confirm(T('تحديث رقم الاستلام للطلبات الجديدة فقط؟','Update recipient for new orders?')))return
 if(op==='requestRevision'){
  const row=d.requests.find(x=>x.id===f.dataset.id)
  const result=await api(op,{id:row.id,note:b.note,created:row.created})
  const url='https://meshwaar-six.vercel.app/signup#edit='+row.id.slice(5)+'.'+result.code
  const msg=T('محتاجين تعديل بسيط في طلب انضمامك لمشوار. افتح الرابط الخاص خلال ٤٨ ساعة واقرأ الملاحظة ثم أعد الإرسال. ','Please update your application within 48 hours. ')+url
  await render()
  popup('<h2>'+T('ابعث الرابط لصاحب الطلب فقط','Share privately with applicant')+'</h2><p>'+T('صالح ٤٨ ساعة ولمرة واحدة. إنشاء رابط جديد يلغي السابق. لم يُرسل تلقائيًا.','One use within 48 hours. Reissuing cancels old links. Not sent automatically.')+'</p><input id=revisionLink dir=ltr readonly value="'+E(url)+'"><div class=row><button type=button id=copy27>'+T('نسخ الرابط','Copy link')+'</button><a class=btn href="mailto:'+encodeURIComponent(row.email)+'?subject=Meshwaar&body='+encodeURIComponent(msg)+'">'+T('فتح البريد','Email')+'</a>'+(row.whatsapp&&row.phone?'<a class=btn target=_blank rel=noreferrer href="https://wa.me/20'+row.phone.slice(1)+'?text='+encodeURIComponent(msg)+'">WhatsApp</a>':'')+'</div>')
  $('copy27').onclick=async()=>{try{await navigator.clipboard.writeText(url);say(T('تم النسخ','Copied'))}catch{$('revisionLink').select()}}
  return
 }
 if(op==='apply'){
  if(f.dataset.code){b.code=f.dataset.code;b.key=f.dataset.key}
  const file=f.querySelector('#joinImage').files[0]
  if(file)b.image=await resizePhoto(file,'avatar')
  b.whatsapp=!!b.whatsapp;b.emailNotice=!!b.emailNotice
 }
 if(op==='invite'&&f.dataset.review){
  const r=d.requests.find(x=>x.id===f.dataset.review)
  if(!r||r.email!==b.email.trim().toLowerCase()||r.role!==b.role)throw Error(T('راجع البريد ونوع الحساب أو حدّث الصفحة لإلغاء المراجعة','Check email and role or reload to cancel review'))
  if(!confirm(T('تفعيل الحساب ونقل الصورة بعد التحقق من صاحب الطلب؟','Verified applicant? Activate and transfer photo?')))return
  b.review=r.id;b.reviewedAt=r.created
 }
 if(['removePlace','cashReceived'].includes(op)&&!confirm(submit.textContent+'؟'))return
 if(op==='grantCredit'&&!confirm(f.elements.person.selectedOptions[0].text+' · '+moneyText(+b.amount)+'؟'))return
 if(op==='verify'&&!confirm(T('تأكيد قرار مراجعة الدفعة؟','Confirm payment review?')))return
 if(op==='subscribe'||op==='settle'){
  if(!confirm(op==='settle'?T('تم التحقق من السداد الخارجي؟ لا يتم تحويل مبلغ هنا.','Verified payment externally? This records it without a transfer.'):T('تأكيد عضوية حتى نهاية الشهر الحالي؟','Confirm membership until the end of this month?')))return
  b.month=d.wallet.month
 }
 if(op==='preferences'){b.favorites=new FormData(f).getAll('favorites');if(b.favorites.length>5)throw Error(T('اختار ٥ صفحات على الأكثر','Choose five pages at most'))}
 if(op==='pack')b.indices=new FormData(f).getAll('packItem').map(Number)
 if(op==='retime'){b.revision=+b.revision;b.when=cairo(b.when)}
 if(op==='new'){

 if(!b.vehicles.length)throw Error('اختار مركبة واحدة على الأقل')
 if(kind===3&&!b.items.length)throw Error('اختار منتج بكمية واحدة على الأقل')
 if(kind===3){
  const missing=cartCheck(b.items,d.products,b.times.length)
  if(missing.length)throw Error(T('الكمية المطلوبة غير متاحة • ','Not enough stock • ')+missing.join('، '))
  if(b.coupon){
   const quote=await api('quote',{coupon:b.coupon,items:b.items,count:b.times.length})
   b.quotedDiscount=quote.discount

  }
 }
 if(!await review14(b,f))return
 if(b.payment==='credit')b.authorized=true
 }
 if('confirm' in b&&b.confirm!==b.password)throw Error('تأكيد كلمة المرور غير مطابق')
 delete b.confirm
 if(f.dataset.id)b.id=f.dataset.id
 for(let k of ['price','eta','fare','rating','revision'])if(k in b)b[k]=+b[k]

 if(op==='expense')b.amount=Number(b.amount)
 if(op==='ticket'){if(b.body.trim().length<3)throw Error(T('اكتب وصف المشكلة','Describe your issue'));b.trip=params.get('trip')||'';b.body='['+b.topic+' · '+b.priority+'] '+b.body}
 if(op==='shopsettings'){b.minutes=+b.minutes;b.open=!!b.open}
 if(op==='shift'){b.start=cairo(b.start);b.end=cairo(b.end);b.back=!!b.back}
 let retryKey
 if(op==='new'){
  const bytes=new TextEncoder().encode(JSON.stringify([viewerScope,u.id,u.preview,b]))
  retryKey='booking:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')
  b.requestId=sessionStorage.getItem(retryKey)||crypto.randomUUID()
  sessionStorage.setItem(retryKey,b.requestId)
 }
 const person21=op==='invite'&&b.review?d.requests.find(r=>r.id===b.review):null
 let x=await api(op,b)
 const wa21=person21?.whatsapp&&/^01[0125]\d{8}$/.test(person21.phone)?'<p>'+T('راجع الرقم قبل الإرسال. لو الإشعار التلقائي شغال، تجنّب تكرار الرسالة.','Verify the number. Avoid duplicating automated messages.')+'</p><a class="btn primary" target="_blank" rel="noopener noreferrer" href="https://wa.me/20'+person21.phone.slice(1)+'?text='+encodeURIComponent('أهلًا بيك في مشوار أشمون! طلب انضمامك اتقبل. تواصل مع الإدارة لاستلام بيانات الدخول بشكل خاص. https://meshwaar-six.vercel.app/login')+'">'+T('فتح واتساب لإرسال القبول','Open WhatsApp to send approval')+'</a>':''
 if(x.revised){history.replaceState({},'',location.pathname);$('app').innerHTML='<section class=application><h2>'+T('وصل تعديلك للإدارة للمراجعة','Changes submitted for review')+'</h2>'+link('/',T('الرئيسية','Home'))+'</section>';return}
 if(op==='apply'){$('app').innerHTML='<section class=application><h2>'+T('تم استلام طلبك','Request received')+'</h2><p>'+T('لو الإيميل جديد، استنى بيانات الدخول من الإدارة. لو عندك حساب بالفعل استخدم بياناتك الحالية.','For new addresses, wait for admin-issued credentials. Existing users may sign in.')+'</p>'+link('/login'+qChoice(choice),T('تسجيل الدخول','Sign in'))+'</section>';return}
 if(['editproduct','setPass'].includes(op))$('pop').close()
 if(x.verifyDemo){verifyDemo(b.role);return}
 if(x.ownerPasswordRequired){
  f.elements.password.value=''
  f.elements.password.type='password'
  error.hidden=false
  error.textContent=T('اكتب كلمة مرور المالك للتأكيد. رمز التجربة وحده لا يفتح الحساب.','Enter the owner password. The preview PIN alone cannot sign you in.')
  f.elements.password.focus()
  return
 }
 if(x.preview){sessionStorage.setItem('preview',x.preview);return location.assign(choice&&choice[1]===x.role?choice[6]:x.role==='customer'?'/book':'/'+pages[x.role][0])}
 if(x.user){
  const r=x.user.role,after=sessionStorage.getItem('after')
  if(op==='login')hint8(r,'forget')
  const dest=choice?.[1]===r?choice[6]:pages[r].some(p=>after?.split('?')[0]==='/'+p)?after:'/'+pages[r][0]
  if(x.user.renew){sessionStorage.setItem('after',dest);return location.assign('/account')}
  sessionStorage.removeItem('after')
  return location.assign(dest)
 }
 if(op==='task')return location.assign('/calendar?day='+encodeURIComponent(b.day))
 if(op==='new'){sessionStorage.removeItem(key14());sessionStorage.setItem('lastOrder',x.ids.join(','));sessionStorage.removeItem(retryKey);return location.assign('/orders')}
 await render()
 if(x.temporary)showTemp(x,wa21);else if(wa21)popup(wa21);else say('تم الحفظ')
 }catch(err){error.hidden=false;error.textContent=translate(err.message);say(err.message)}
 finally{loading=false;submit.disabled=false}
})
document.addEventListener('input',e=>{if(page==='earnings'&&$('earns'))computeEarnings();if(e.target.closest('form[data-op=new]'))summary()})
document.addEventListener('change',e=>{
 if(page==='earnings'&&$('earns'))computeEarnings()
 if(e.target.dataset.sort){
   let key=e.target.value,box=e.target.closest('label').nextElementSibling
   ;[...box.children].sort((a,b)=>(key==='stars'?-1:1)*(+a.dataset[key]- +b.dataset[key])).forEach(n=>box.append(n));return
 }
 if(e.target.hasAttribute('data-show')){for(const el of e.target.form.querySelectorAll('[name=password],[name=confirm],[name=old]'))el.type=e.target.checked?'text':'password';return}
 const n=e.target.dataset.save
 if(n&&e.target.value!==''){let a=d.addresses[+e.target.value],f=e.target.form;f.elements[n].value=a.area;f.elements[n==='src'?'from':'to'].value=a.detail;summary()}
})
document.addEventListener('click',async e=>{
 let el=e.target.closest('[data-act]');if(!el||loading)return
 const {act:op,id,value}=el.dataset;let f=el.form
 try{
 if(['savePay27','loadPay27','clearPay27'].includes(op)){
  const pick=f.elements.payment
  if(op==='loadPay27'){
   const x=await api('readMethod',{})
   if(!x.method||![...pick.options].some(o=>o.value===x.method))return say(T('مفيش طريقة محفوظة متاحة','No saved method available'))
   pick.value=x.method;summary();return say(T('تم استدعاء وسيلة الدفع','Method restored'))
  }
  await api('saveMethod',{method:op==='clearPay27'?'':pick.value});return say(op==='clearPay27'?T('تم المسح','Cleared'):T('اتحفظت لحسابك','Saved for this account'))
 }
 if(['minus','plus','clearItem'].includes(op)){
  const amount=f.elements['qty_'+id]
  amount.value=op==='clearItem'?0:Math.min(20,Math.max(0,+amount.value+(op==='plus'?1:-1)))
  summary();return
 }
 if(op==='editStock'){
  let item=d.products.find(p=>p.id===id)
  popup('<h2>'+T('تعديل المنتج','Edit product')+'</h2>'+form('editproduct',field('name',T('اسم المنتج','Product'),'','text','required minlength=2 maxlength=60',item.name)+num('price','سعر الوحدة بالجنيه',item.price),T('حفظ التعديل','Save changes'),id));return
 }
 if(special(op,id,value,el))return
 if(op==='receipt')return receipt(d.trips.find(x=>x.id===id))
 if(op==='printReceipt')return window.print()
 if(op==='notices'&&d.trips){const fresh=await api('data');const saved=d;d=fresh;try{deskAction(op)}finally{d=saved}return}
 if(deskAction(op))return
 if(op==='language'){
 let f=document.querySelector('form[data-op=new]')

 localStorage.setItem('mw_language',english?'ar':'en');location.reload();return}
 if(op==='exit'){try{await api('exit',{})}finally{sessionStorage.removeItem('preview');location.assign('/admin')}return}
 if(op==='changeAccount'){
  await api('logout',{});sessionStorage.clear();return location.assign('/login'+qChoice(byKey(id)))
 }
  if(op==='switchPreview'||op==='quickDemo'){
   el.disabled=true;loading=true
   let result=await api('sandbox',{role:id,login:'admin',password:'0000'})
   if(result.verifyDemo){verifyDemo(id);return}
   sessionStorage.setItem('preview',result.preview)
   location.assign(op==='quickDemo'?(choice?.[1]===id?choice[6]:byKey(id)[6]):'/orders');return
  }
  if(op==='film'){popup('<h2>مشوار في ٢٨ ثانية</h2>'+video());$('pop').querySelector('video').play().catch(()=>{});return}
 if(op==='addStop'){append('stops',5,stopHtml());bindPins(T,popup,d.places||[],api)}
 else if(op==='month10'){
 const first=f.querySelector('[name=time]').value
 if(!first||f.elements.round?.checked||$('moreTimes').children.length)return say(T('حدد موعد بداية واحد بدون رجوع أو مواعيد إضافية','Select one start time without a return or extra dates'))
 for(let w=1;w<=3;w++){
  const day=new Date(first.slice(0,10)+'T12:00:00Z')
  day.setUTCDate(day.getUTCDate()+7*w)
  append('moreTimes',6,date('time',T('الأسبوع ','Week ')+(w+1),true))
  $('moreTimes').lastElementChild.querySelector('input').value=day.toISOString().slice(0,10)+first.slice(10)
 }
 }
 else if(op==='addTime')append('moreTimes',6,date('time','موعد إضافي',true))
 else if(op==='addItem')append('items',11,packages())
 else if(op==='remove')el.closest('.extra').remove()
 else if(op==='swap'){for(let [x,y] of [['src','dest'],['from','to']]){let a=f.elements[x],b=f.elements[y];[a.value,b.value]=[b.value,a.value]}}
 else if(op==='use'){let s=d.shifts.find(x=>x.id===id);f=document.querySelector('form[data-op=new]');f.elements.src.value=s.src;f.elements.dest.value=s.dest}
 else {
  if(op==='ready'){
   const pack=Array.from(document.querySelectorAll('form[data-op=pack]')).find(x=>x.dataset.id===id)
   if(pack){
    const steps=Array.from(pack.querySelectorAll('[name=packItem]'))
    if(steps.some(x=>x.checked)&&!steps.every(x=>x.checked))return say(T('كمّل مراجعة الأصناف الأول','Finish checking items first'))
    if(steps.some(x=>x.checked!==x.defaultChecked))await api('pack',{id,indices:steps.filter(x=>x.checked).map(x=>+x.value)})
   }
  }
  if(op==='withdraw'&&!confirm(T('سحب العرض من العميل؟','Withdraw this bid?')))return
  if(['logoutAll','review','reset','toggle','cancel','forget','pause','off'].includes(op)&&!confirm(translate('تأكيد الإجراء؟')))return
  loading=true;el.disabled=true
  if(op==='refresh'){if(page==='book'&&!confirm(english?'Reloading clears unsaved details. Continue?':'التحديث هيمسح بيانات الطلب غير المحفوظ. تكمّل؟'))return;await render();say('تم التحديث');return}
  let pin
  if(op==='next'&&+value>=3&&d.trips.find(j=>j.id===id)?.protected){
   pin=prompt(T('أدخل رمز العميل المكون من ٦ أرقام','Enter the customer’s six-digit code'))
   if(pin===null)return
  }
  let x=await api(op,{id,pin,prev:+value,offer:value,active:+value,pause:!d.paused})
  if(['logout','logoutAll'].includes(op)){sessionStorage.clear();return location.assign('/')}
  if(op==='reset'){let r=d.users.find(r=>r.id===id);x.login=r.email||r.login}
  await render();if(x.temporary)showTemp(x);else say('تم التحديث');return
 }
 summary()
 }catch(err){say(err.message)}finally{loading=false;el.disabled=false}
})
render().catch(e=>{$('app').innerHTML='<section><h2>مقدرناش نفتح الصفحة</h2><p>'+E(e.message)+'</p>'+link('/','الرئيسية')+link('/login','تسجيل الدخول')+'</section>'})

setInterval(async()=>{
 if(!d.trips||document.hidden||loading||page==='admin'||page==='orders'||$('pop').open)return
 try{const fresh=await api('data');const saved=d;d=fresh;try{badge()}finally{d=saved}}catch{}
},60000)
if(page==='orders'){
 let checking=false
 setInterval(async()=>{
  if(document.hidden||checking||loading||!$('autoState')||$('pop').open||document.querySelector('main details[open],main select:focus,main input:focus'))return
  checking=true
  try{
   const fresh=await api('data')
   if(loading||!$('autoState')||$('pop').open||document.querySelector('main details[open],main select:focus,main input:focus'))return
   if(JSON.stringify(fresh.trips)!==JSON.stringify(d.trips)&&!document.querySelector('main form[data-dirty]')){
    await render()
    say(T('فيه تحديث جديد لطلباتك','Your orders were updated'))
   }else $('autoState').textContent=T('آخر متابعة ','Last checked ')+new Date().toLocaleTimeString(english?'en-GB':'ar-EG',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Cairo'})
  }catch{if($('autoState'))$('autoState').textContent=T('تعذر التحديث. هنحاول تاني.','Refresh failed. Retrying.')}
  finally{checking=false}
 },20000)
}

const capacity={'موتوسيكل':1,'توك توك':3,'سيارة اقتصادية':4,'سيارة عائلية':6,'فان ٧ ركاب':7,'ميكروباص':14}
function vehicleLabel(v){
 const art={'موتوسيكل':'🏍️','توك توك':'🛺','دراجة':'🚲','سيارة اقتصادية':'🚗','سيارة عائلية':'🚙','فان ٧ ركاب':'🚐','ميكروباص':'🚌'}
 return '<span class=vehicleArt>'+(art[v]||'🚚')+'</span>'+E(v)+(kind===0&&capacity[v]?' · '+capacity[v]+' '+T('مقعد','seats'):'')
}
function taskPanel(day){
 const tasks=d.tasks.filter(t=>t.day===day).sort((a,b)=>a.at.localeCompare(b.at))
 return '<div class=taskList>'+tasks.map((t,i)=>'<article class=row><bdi class=slot>'+t.at+' – '+t.end+'</bdi><b class="'+(t.done?'strike':'')+'">'+E(t.title)+'</b>'+(!t.done&&tasks.some((x,j)=>j!==i&&!x.done&&t.at<x.end&&x.at<t.end)?tag(T('تداخل','Overlap'),'warn'):'')+act('finishTask',t.done?T('إعادة فتح','Reopen'):T('تمت','Done'),t.id,'small push')+act('deleteTask',T('حذف','Delete'),t.id,'danger small')+'</article>').join('')+'<details><summary>＋ '+T('مهمة شخصية','Personal task')+' · '+day+'</summary>'+form('task',field('title',T('المهمة','Task'),'','text','required minlength=2 maxlength=100')+field('day',T('اليوم','Day'),'','date','required',day)+'<div class=fields>'+field('at',T('من','From'),'','time','required','09:00')+field('end',T('إلى','Until'),'','time','required','10:00')+'</div>',T('حفظ المهمة','Save task'))+'</details></div>'
}
function password8(required){
 const input=(n,label)=>field(n,label,T('٨ أحرف على الأقل','At least 8 characters'),'password',(required?'required ':'')+'minlength=8 maxlength=128 autocomplete=new-password')
 return '<small>'+T('الإدارة فقط تقدر تغيّر كلمة المرور.','Only the administrator can change passwords.')+'</small>'+input('password',T('كلمة المرور الجديدة','New password'))+input('confirm',T('تأكيد كلمة المرور','Confirm password'))+'<label class=showpass><input type=checkbox data-show>'+T('إظهار كلمة المرور','Show password')+'</label>'
}
function person(x){
 const z=d.directory[x.id]||{}
 return '<details><summary>'+T('الملف والصور','Profile and images')+'</summary><p>'+[z.phone,z.area,z.vehicle,z.model,z.color,z.bio].filter(Boolean).map(E).join(' · ')+'</p>'+photoButtons(x.role,x.id,true)+'</details>'
}
function camera9(id,slot){
 if(u.preview)return ''
 const pick=(camera)=>'<label class="btn small upload">'+(camera?T('تصوير','Camera'):T('صورة من الجهاز','Choose file'))+'<input hidden type=file accept="image/jpeg,image/png,image/webp" '+(camera?'capture="environment"':'')+' data-person="'+E(id)+'" data-slot="'+slot+'"></label>'
 return pick(false)+pick(true)+act('removePhoto',T('حذف الصورة','Remove photo'),id,'small danger',slot)
}
function photoButtons(r,id,edit){
 return ['avatar','id','idBack',...(r==='captain'?['car','license','registration']:[])].map((slot,i)=>{
 const title=[T('الصورة الشخصية','Portrait'),T('وجه البطاقة','ID front'),T('ظهر البطاقة','ID back'),T('صورة المركبة','Vehicle photo'),T('رخصة القيادة','Driver license'),T('رخصة المركبة','Vehicle registration')][i]
 return '<article><b>'+title+'</b> '+(d.images?tag(d.images.includes(id+'/'+slot)?T('محفوظة','Saved'):T('لم تُرفع','Missing')):'')+'<div class=row>'+act('showPhoto',T('عرض','View'),id,'small',slot)+(edit?camera9(id,slot):'')+'</div></article>'
 }).join('')
}
function profilePanel(){
 const z=d.details
 const input=(k,l,n)=>field(k,l,'','text','maxlength='+n,z[k])
 return '<section class=panel5><h2>'+T('بياناتي','My profile')+'</h2><div class=columns>'+form('details',input('phone',T('الهاتف','Phone'),24)+input('area',T('منطقة العمل أو السكن','Home or service area'),65)+input('bio',role==='merchant'?T('وصف نشاط المحل','Business description'):T('نبذة','About'),180)+(role==='captain'?select('vehicle',T('المركبة الأساسية','Primary vehicle'),[...new Set([z.vehicle||vehicles[0][0],...vehicles.flat()])])+input('model',T('الماركة والموديل','Make and model'),60)+input('color',T('اللون','Color'),30):''),T('حفظ البيانات','Save profile'))+'<div><small>'+T('مستندات الهوية خاصة بك وبالمشرف. صورة السائق والمركبة تظهر للعميل خلال الرحلة. للتجربة استخدم صورًا وهمية، من غير بيانات هوية حقيقية.','IDs are private to you and the administrator. Customers see driver and vehicle photos during trips. Use mock images only. Never upload real IDs here.')+'</small>'+photoButtons(role,u.id,true)+'</div></div></section>'
}
async function upload(file,slot,person){
 if(!file)return
 const image=await resizePhoto(file,slot)
 showUpload(image,slot,person)
}
async function resizePhoto(file,slot){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8000000)throw Error(T('الصورة حتى ٨ ميجا','Maximum image size 8 MB'))
 const img=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,(slot==='avatar'?360:920)/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 let image=c.toDataURL('image/jpeg',.79)
 if(image.length>(slot==='avatar'?94000:239900))image=c.toDataURL('image/jpeg',.49)
 if(image.length>(slot==='avatar'?94000:239900))throw Error(T('اختار صورة أصغر','Use a smaller image'))
 return image
}
function showUpload(image,slot,person){
 popup('<h2>'+T('تأكيد حفظ الصورة','Confirm upload')+'</h2><img class=proof5 src="'+image+'"><p>'+(slot==='product'?T('الصورة هتظهر للعملاء مع المنتج.','Customers will see this product image.'):slot==='cargo'?T('الصورة متاحة للسائق أثناء التنفيذ ولفريق التشغيل.','Visible to dispatch and the assigned driver during delivery.'):['avatar','car'].includes(slot)&&role==='captain'?T('تظهر للعميل أثناء الرحلة ولفريق التشغيل.','Visible to the customer during active trips and to staff.'):T('خاص بالحساب والمشرف. استخدم صور اختبار فقط حاليًا.','Private to the account and administrator. Use test images for now.'))+'</p><button class=primary id=confirmPhoto>'+T('حفظ الصورة','Save image')+'</button>')
 $('confirmPhoto').onclick=async e=>{e.target.disabled=true;try{await api('photo',{slot,image,person});$('pop').close();say(T('تم الحفظ','Saved'));await render()}catch(err){say(err.message);e.target.disabled=false}}
}
function special(op,id,value,el){
 if(op==='editPass'){
 const x=d.users.find(x=>x.id===id)
 popup('<h2>'+T('تعيين كلمة المرور','Set password')+'</h2><bdi>'+E(x.name)+' · '+E(x.email||x.login)+'</bdi><p>'+T('الحفظ بينهي جلسات المستخدم الحالية.','Saving signs the user out of existing sessions.')+'</p>'+form('setPass',password8(true),T('حفظ كلمة المرور','Save password'),id));return true
 }
 if(op==='forget8'){
 hint8(id,'forget')
 if($('remember8')){$('remember8').checked=false;document.querySelector('[name=login]').value=''}
 el.remove();say(T('تم مسح الإيميل المحفوظ','Saved email removed'));return true
 }
 if(op==='export7'){download7();return true}
 if(op==='showPhoto'){api('getPhoto',{slot:value,person:id}).then(({image})=>popup(image?'<img class=proof5 src="'+E(image)+'">':T('مفيش صورة محفوظة','No saved image'))).catch(e=>say(e.message));return true}
 if(['joinPhoto','staffImage'].includes(op)){api(op,{id,slot:value}).then(x=>popup(x.image?'<img class=proof5 alt="" src="'+E(x.image)+'">':T('الصورة غير متاحة','Unavailable'))).catch(e=>say(e.message));return true}
 if(op==='eventsKey'){
  if(confirm(T('ده هيلغي مفتاح الربط القديم. متأكد؟','Revoke the previous key?')))api(op,{disable:id==='off'}).then(async x=>{await render();if(x.key)popup('<h2>n8n</h2><p>'+T('انسخ المفتاح دلوقتي واحفظه في خزنة بيانات الربط فقط.','Store in your credential vault. Shown once.')+'</p><input dir=ltr readonly onclick="this.select()" value="'+E(x.key)+'">')}).catch(e=>say(e.message))
  return true
 }
 if(op==='requestNote'){
  const x=d.requests.find(r=>r.id===id)
  popup('<h2>'+T('طلب تعديل','Request changes')+' · '+E(x.name)+'</h2>'+form('requestRevision','<label>'+T('اكتب المطلوب تعديله بدون بيانات حساسة','Describe the change without sensitive information')+'<textarea name=note required minlength=2 maxlength=400 rows=4>'+E(x.revision?.note||'')+'</textarea></label>',T('إنشاء رابط خاص','Create private link'),id))
  return true
 }
 if(op==='staffApprove'){
  const r=d.requests.find(x=>x.id===id)
  if(r&&confirm(T('تفعيل حساب وإصدار كلمة جديدة لـ ','Issue account and new password for ')+r.email+'؟')){
   el.disabled=true
   api('invite',{name:r.name,role:r.role,email:r.email,review:r.id,reviewedAt:r.created}).then(x=>{showTemp(x);return render()}).catch(e=>{el.disabled=false;say(e.message)})
  }
  return true
 }
 if(op==='approveJoin'){
 const row=d.requests.find(x=>x.id===id),f=document.querySelector('form[data-op=invite]')
 f.reset();f.dataset.review=id
 for(const k of ['role','name','email'])f.elements[k].value=row[k]
 f.scrollIntoView({block:'center'});f.elements.name.focus();return true
 }
 if(['eraseCost','deleteTask','dismissJoin','removePhoto'].includes(op)&&!confirm(T('تأكيد الحذف؟','Confirm removal?')))return true
 if(op==='removePhoto'){api(op,{slot:value,person:id}).then(render).catch(e=>say(e.message));return true}
 if(op==='topic5'){const box=document.querySelector('[name=body]');if(box){const related=d.trips.find(x=>x.id===params.get('trip'));box.value=el.textContent+' — ';box.focus()}return true}
 return false
}
function estimate(b){
 const learned=learnFare(d.trips,b,d.serverTime)
 const insight=learned?'<p class=tip32>'+T('تقدير إجمالي الأجرة','Estimated total fare')+' · '+moneyText(learned.fare)+'<br><small>'+T('متوسط الخطأ بالجنيه','Mean error in EGP')+' '+learned.mae.toFixed(1)+' '+T('مقابل','vs')+' '+learned.reference.toFixed(1)+' · '+learned.n+T(' رحلات اختبار',' validation trips')+'</small></p>':''
 const x=pricing(d.trips,b,d.serverTime)
 if(!x)return ''
 if(b.pricing==='person')return insight+'<small>'+T('نطاق إجمالي الرحلة تاريخيًا','Historical trip total')+' '+x.low+' – '+x.high+' EGP</small>'
 return insight+'<div class=tip>'+T('نطاق الأجرة المعتاد','Typical fare range')+' · <bdi>'+x.low+' – '+x.high+'</bdi> '+T('ج','EGP')+'<br><small>'+T('من رحلات مشابهة في سجلك، مع وزن أكبر للأحدث','Recent similar trips in your records weighted more heavily')+' · '+x.n+'</small><br><button type=button class=small id=fare15 data-price="'+x.price+'">'+T('استخدم المقترح','Use suggestion')+' · '+moneyText(x.price)+'</button></div>'
}
document.addEventListener('click',e=>{
 if(e.target.id==='fare15'){
 const input=document.querySelector('[data-op=new] [name=fare]')
 input.value=e.target.dataset.price;input.dispatchEvent(new Event('input',{bubbles:true}))
 }
})
function stats(rows){
 return '<div class=measure>'+rows.map(([a,b])=>'<article><small>'+a+'</small><strong>'+E(b)+'</strong></article>').join('')+'</div>'
}
function insights(){
 let rows=d.trips||[],done=rows.filter(x=>x.state===5),cancel=rows.filter(x=>x.state===6),delayed=rows.filter(x=>x.state===1&&!x.offers?.length&&x.scheduled<Date.now()-900000)
 const top=activity()[0]
 return '<div class=advice><b>'+T('مساعد مشوار','Meshwaar assistant')+'</b> · '+(delayed.length&&['admin','customer'].includes(role)?T('طلبات فات موعدها بأكتر من ١٥ دقيقة من غير عرض. راجع الوقت والخط.','Overdue requests without offers. Check timing and route.')+' '+link('/orders?filter=active',String(delayed.length),'link'):top?link('/'+top[0],top[1]+' · '+top[2],'link'):T('مفيش إجراءات معلقة','No urgent actions'))+'<br><small>'+T('مكتمل','Completed')+' '+done.length+' / '+rows.length+'　·　'+T('ملغي','Cancelled')+' '+cancel.length+'</small></div>'
}
function enhance(){
 if(!d.trips)return ''
 if(page===pages[role][0]&&role!=='merchant')return shortcuts7()+insights()
 if(page==='account'&&!u.renew&&!u.application)return gps16()+alertOption15()+'<div class=welcomeBar><b>'+E(u.name)+'</b>'+tag(shortRole(role))+link(home(),T('لوحة التحكم','Dashboard'),'btn small push')+link('#security',T('الأمان','Security'),'btn small')+act('logout',icon('exit',17)+T('خروج','Sign out'),'','small danger')+'</div><section class=panel5><div class=row><b>'+T('جلسات الدخول النشطة','Active sessions')+' · '+d.sessionCount+'</b>'+act('logoutAll',T('خروج من كل الأجهزة','Sign out everywhere'),'','danger small push')+(hint8(role)?act('forget8',T('مسح الإيميل من الجهاز','Clear saved email'),role):'')+'</div></section>'+profilePanel()+insights()
 if(page==='users')return integrations21()+stats([[T('الحسابات','Accounts'),d.users.length],[T('نشط','Active'),d.users.filter(x=>x.active&&!x.renew&&!x.application).length],[T('طلبات انضمام','Applications'),d.requests.length]])+(d.requests.length?'<section class=panel5><h2>'+T('طلبات الانضمام','Applications')+'</h2>'+d.requests.map(joinCard).join('')+'</section>':'')
 if(page==='calendar')return '<div class=bar5>'+link('/today',title.today)+link('/orders?filter=future',T('الطلبات المجدولة','Scheduled orders'))+'</div>'
 if(page==='orders')return '<div class=bar5>'+link('/today',title.today)+link('/reports',title.reports)+(role==='customer'?link('/book?kind=0',T('＋ طلب جديد','＋ New order'),'btn primary')+link('/book?kind=1',T('توصيل طرد','Parcel'))+link('/book?kind=2',T('حمولة','Freight'))+link('/book?kind=3',T('من المحل','Shop')):role==='admin'?link('/book',T('＋ طلب لعميل','＋ Order for customer'),'btn primary')+link('/users',T('إدارة الحسابات','Accounts')):role==='merchant'?link('/store',T('تحديث المنتجات','Manage catalog')):link('/shifts',T('إضافة وردية','Add shift')))+'<input type=search id=orderSearch placeholder="'+T('ابحث بالمنطقة أو المركبة','Search route or vehicle')+'"></div>'+insights()
 if(page==='support')return insights()+'<div class=bar5>'+act('ask',T('اسأل مشوار','Ask Meshwaar'))+['تأخر طلب','تعديل بيانات','مشكلة في السعر'].map(t=>act('topic5',t)).join('')+'</div>'
 if(page==='store')return shortcuts7()+stats([['المنتجات',d.products.length],['تحت التجهيز',d.trips.filter(x=>x.state===0).length],['مبيعات مكتملة بالجنيه',d.trips.filter(x=>x.state===5).reduce((a,x)=>a+x.goods,0)]])+insights()
 if(page==='library')return '<div class=advice>'+T('دي تعليمات عمل للفريق. اختار المجموعة، افتح الدليل وراجع خطواته قبل التنفيذ. لو عايز تتابع التنفيذ ضيف مهمة في الجدول.','Search the operating manuals and schedule follow-up tasks.')+' '+link('/calendar',T('جدول الأسبوع','Schedule'),'link')+'</div>'
 if(['finance','earnings'].includes(page))return '<div class=bar5>'+link('/costs',title.costs)+link('/reports',title.reports)+'</div>'+insights()
 return ''
}
function extrasGuide(){
 const guide9='<section><h2>'+T('العنوان والصور','Locations and photos')+'</h2><p>'+T('في الحجز أو الأماكن المحفوظة اضغط تحديد على الخريطة. اختر موقع الجهاز أو اعرض الشوارع واضغط على النقطة، ثم اكتب اسم الشارع أو علامة. تأكد من دقة الموقع قبل الإرسال.','In booking or saved places, pick GPS or load streets and tap a point. Add a street or landmark and check accuracy before sending.')+'</p><p>'+T('أضف صورة الشحنة من الطلب قبل اختيار السائق. صور السائق والمركبة متاحة للعميل خلال الرحلة إذا رُفعت. التاجر يضيف صورة المنتج من المتجر.','Attach a shipment image from Orders before choosing a driver. Driver and vehicle photos, when available, are visible during the trip. Merchants add product photos in Store.')+'</p></section>'
 const notes=[
 T('اختار طلب مفتوح ووردية مطابقة واطلب عرض سعر. العميل بيختار العرض.','Invite a matching driver to bid. Customers choose the offer.'),
 T('راجع دعوات الإدارة وقدّم وقت الوصول والأجرة من نفس الصفحة.','Review invitations and bid with a fare and ETA.'),
 T('راجع الأصناف والكميات، واضغط تم التجهيز لفتح عروض النقل.','Check quantities and mark orders ready to start bidding.'),
 T('احفظ مسار من الطلبات. راجع المركبة ومحتويات الطلب والسعر قبل إعادة الحجز.','Save routes in Orders. Recheck vehicle, items and price before confirming.'),
 T('متاحة أثناء الحجز بين السائق والعميل، وبتتحدث كل ٩ ثواني والصفحة مفتوحة.','During booked trips the driver and customer can chat. Refreshes every nine seconds.'),
 T('اختار فترة وشوف قيمة المكتمل حسب الخدمة ونزّل كشف CSV.','Select a period, compare service totals and export CSV.'),
 T('سجّل مصاريفك وغيّر العمولة لمعرفة تأثيرها على الصافي التقديري.','Log expenses and adjust assumptions to estimate net income.'),
 T('تابع التقييمات المنخفضة وافتح الطلب المرتبط بكل تقييم.','Review lower ratings and inspect the related orders.'),
 T('تابع مهامك المتأخرة والطلبات المفتوحة والتنبيهات اليومية.','See overdue tasks, open orders and alerts.')
 ]
 notes.push(T('راجع شروط التشغيل الفعلية والحسابات المفعّلة قبل توسيع الوصول.','Review operational checks before expanding access.'))
 const extra=u&&!u.renew&&!u.application?'<section class=panel5><h2>'+T('أدوات حسابك','Your tools')+'</h2>'+modules7.map(([k,,,i,rs],n)=>rs.includes(role)?'<article>'+link('/'+k,icon(i,18)+' '+title[k],'link')+'<p>'+notes[n]+'</p></article>':'').join('')+'</section>':''

 return extra+guide9+'<section class=panel5><h2>'+T('خصوصية الجهاز','Device privacy')+'</h2><p>'+T('حفظ الإيميل اختياري لمدة ٣٠ يومًا على نفس المتصفح والدور وحساب الاستضافة. تقدر تمسحه من شاشة الدخول أو حسابي. الخروج من كل الأجهزة ينهي الجلسات ولا يمسح البيانات المخزنة محليًا على الأجهزة الأخرى.','Remember email is optional for 30 days in this browser, role and hosting identity. Clear it at sign-in or under My account. Signing out everywhere ends sessions without deleting local hints on other devices.')+'</p></section><section class=panel5><h2>'+T('الحسابات والتقارير','Accounts and reporting')+'</h2><p>'+T('من الحسابات، اختار تعيين كلمة المرور أو توليد كلمة جديدة. تغيير الكلمة أو إيقاف الحساب ينهي الجلسات. التثبيت يرفع الحساب لأعلى القائمة فقط. استخدم صور اختبار.','Admins can set a password, generate a temporary one, pin a profile or suspend access. Reset and suspension end existing sessions. Use mock images.')+'</p><p>'+T('للمقارنة اختار ٧ أو ٣٠ أو ٩٠ يوم. بنحسب الإيراد يوم الإكمال. نسبة الإكمال = المكتمل ÷ (المكتمل + الملغي). مصروفات كل حساب خاصة به. صافي المنصة هو العمولة ناقص مصاريفها، وصافي السائق والتاجر هو حصتهما بعد خصم العمولة ومصاريف كل واحد.','Compare 7, 30 or 90 days. Revenue uses the completion date. Completion = completed / (completed + cancelled). Net deducts fees and personal expenses. Platform net equals fees less its expenses.')+'</p><p>'+T('جدّد السعر قبل الحجز لو مفيش عرض ساري. افتح المساعدة من الطلب لربط البلاغ تلقائيًا. افتح محادثة الرحلة بعد الحجز، والتحديث كل ٩ ثوانٍ والصفحة ظاهرة.','Reopen bidding before booking with no live offer. Open Help on an order to link a ticket. A visible chat refreshes every nine seconds during a booked trip.')+'</p></section><section class=panel5><h2>'+T('من طلب الانضمام لأول مشوار','Getting started')+'</h2><ol>'+[T('اختار الخدمة ثم عميل أو سائق أو تاجر.','Choose a service and your role.'),T('أول مرة؟ ابعت طلب الانضمام. الإدارة فقط بتنشىء الحساب وبترسل لك بياناته بشكل منفصل.','Request access. Only the admin creates accounts and shares the credentials separately.'),T('كمّل بياناتك من حسابي. تغيير كلمة السر من خلال الإدارة.','Complete your profile. Contact the admin for password changes.'),T('من الطلبات أضف طلبًا. للمواعيد الشخصية افتح الجدول واضغط على اليوم.','Add a request from Orders. Choose a calendar day for personal tasks.')].map(x=>'<li>'+x+'</li>').join('')+'</ol></section>'
}
function badge(){
 const el=document.querySelector('.noticeBtn');if(!el)return
 const count=activity().reduce((n,a)=>n+a[2],0)
 const visible=count>0&&localStorage.getItem('seen/'+u.id)!==stamp()
 el.classList.toggle('hasNotice',visible);el.dataset.count=visible?count:''
}
function stamp(){return JSON.stringify([activity().map(a=>[a[0],a[2]]),d.trips?.map(x=>x.updated),d.tickets?.map(x=>[x.id,!!x.answer]),d.requests?.map(x=>x.created),d.messages?.at(-1)?.ts,d.invites?.at(-1)?.ts])}
const tracking10=wireLocation(api,(a,b)=>T(a,b),say)
function wireExtras(){
 tracking10()
 bindPins(T,popup,d.places||[],api)
 const loadPics=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return
  loadPics.unobserve(target)
  api('getPhoto',{slot:'product',person:target.dataset.sku9}).then(x=>{if(x.image)target.src=x.image}).catch(()=>{})
 }))
 document.querySelectorAll('[data-sku9]').forEach(n=>loadPics.observe(n))
 wire7()
 if(page==='shifts'&&d.details?.vehicle)document.querySelector('[name=vehicle]').value=d.details.vehicle
 if($('directorySearch'))$('directorySearch').oninput=e=>document.querySelectorAll('.person').forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 if($('orderSearch'))$('orderSearch').oninput=e=>document.querySelectorAll('main .cards > *').forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 document.querySelectorAll('input[data-slot]').forEach(n=>n.onchange=()=>upload(n.files[0],n.dataset.slot,n.dataset.person).catch(e=>say(e.message)))
 if(!u.preview&&!u.renew&&!u.application)api('getPhoto',{slot:'avatar'}).then(x=>{const n=document.querySelector('.avatar');if(x.image&&n)n.innerHTML='<img src="'+E(x.image)+'" alt="">' }).catch(()=>{})
}
document.addEventListener('input',e=>{if(e.target.form)e.target.form.dataset.dirty='1'})

function shortcuts7(){
 const rows=modules7.filter(x=>x[4].includes(role))
 const actions={admin:['users','book'],customer:['orders','address'],merchant:['orders','earnings'],captain:['orders','earnings']}
 rows.unshift(...actions[role].map(k=>[k,'','',navIcons[k]]))
 return '<div class=launch7>'+rows.map(([k,,,i])=>link('/'+k,'<i>'+icon(i,21)+'</i><b>'+title[k]+'</b>'+icon('arrow',15),'jump7')).join('')+'</div>'
}
function wrap7(head,body){return '<section class=box7><h2>'+head+'</h2>'+body+'</section>'}
function none7(msg,url,label){return '<div class=none7>'+icon('inbox',28)+'<p>'+msg+'</p>'+(url?link(url,label,'btn small'): '')+'</div>'}
function way7(j){return E(j.src)+' ← '+E(j.dest)}
function ref7(j){return link('/orders#trip-'+j.id,'#'+j.id.slice(0,6)+' · '+way7(j),'link')}
function open7(j){return j.state>=2&&j.state<=4}
function expired7(j){return j.state===1&&Date.now()>=Math.max(j.updated+1800000,j.scheduled)}
function orderLinks7(j){
 let out=''
 if(role==='customer'){
  const saved=d.saved.includes(j.id)
  out+=act('pinTrip',icon('star',16)+T(saved?'إزالة من المحفوظات':'حفظ المسار',saved?'Unsave':'Save route'),j.id,'small',saved?0:1)
 }
 if(open7(j)&&['captain','customer'].includes(role))out+=link('/messages?trip='+j.id,icon('inbox',16)+T('محادثة الرحلة','Chat'),'btn small')
 if(role==='admin'&&j.state===1)out+=link('/dispatch#job-'+j.id,title.dispatch,'btn small')
 return out+link('/support?trip='+j.id,T('مساعدة','Help'),'btn small')
}
function saved7(){
 const rows=d.trips.filter(j=>d.saved.includes(j.id))
 return '<div class=cards>'+ (rows.map(j=>wrap7(way7(j),tag(services[j.kind])+'<p>'+E(j.vehicles.join(' · '))+'</p><p>'+T('آخر أجرة','Last fare')+' '+moneyText(j.fare)+'</p><div class=actions7>'+link('/book?kind='+j.kind+'&repeat='+j.id,T('احجز المسار','Book route'),'btn primary small')+orderLinks7(j)+'</div>')).join('')||none7(T('اضغط حفظ المسار على أي طلب عشان تلاقيه هنا.','Save any order route to access it here.'),'/orders',title.orders))+'</div>'
}
function board7(){
 const admin=role==='admin',shop=role==='merchant'
 const round=admin?dispatchPlan(d,Date.now()):null
 const rows=d.trips.filter(j=>j.state<5).sort((a,b)=>a.scheduled-b.scheduled)
 const groups=shop?[[T('مطلوب تجهيزه','To prepare'),0],[T('جاهز للاستلام','Prepared'),1],[T('مع الكابتن','Assigned'),2]]:[[T('بانتظار عرض','Open'),1],[T('محجوز وجاري','Underway'),2],[T('محتاج متابعة','Attention'),3]]
 const lane=j=>shop?Math.min(2,j.state):j.state===0||expired7(j)||j.state===1&&!j.offers.length&&j.scheduled<Date.now()-900000?3:j.state===1?1:2
 const cards=j=>{
 let matches=d.shifts.filter(s=>sameArea(s.src,j.src)&&sameArea(s.dest,j.dest)&&j.vehicles.includes(s.vehicle)&&s.start_at<=Math.max(Date.now(),j.scheduled)&&s.end_at>Math.max(Date.now(),j.scheduled)&&!d.trips.some(x=>open7(x)&&x.driver===s.driver&&Math.abs(x.scheduled-j.scheduled)<3600000))
 let body='<div class=row>'+tag(expired7(j)?T('انتهت المهلة','Expired'):states[j.state],lane(j)===3?'warn':'')+'<small>'+fmt(j.scheduled)+'</small></div>'+ref7(j)+'<p>'+services[j.kind]+' · '+moneyText(shop?j.goods:j.fare)+'</p>'
 if(shop&&j.state===0)body+=pack11(j)
 if(shop)body+='<p>'+j.items.map(i=>E(i.name)+' × '+i.qty).join('<br>')+'</p>'+(j.state===0?act('ready',T('تم التجهيز','Mark ready'),j.id,'primary small'):'')
 if(admin&&j.state===1&&!expired7(j)){
 const pick=round.plan.get(j.id)
 if(pick)body+='<p class=tip32>'+T('اقتراح الجولة','Suggested driver')+' · '+E(pick.name)+' · '+E(pick.vehicle)+'</p>'
 const available=matches.filter(s=>!d.invites.some(x=>x.trip===j.id&&x.driver===s.driver))
 body+='<small>'+T('ورديات مطابقة','Matching shifts')+' '+matches.length+' · '+T('عروض','Bids')+' '+j.offers.length+'</small>'
 if(pick)available.sort((a,b)=>Number(b.id===pick.id)-Number(a.id===pick.id))
 if(available.length)body+=form('dispatch',select('shift',T('دعوة كابتن','Invite driver'),available.map(s=>[s.id,s.name+' · '+s.vehicle])),T('اطلب عرض سعر','Request bid'),j.id,'small primary')
 else body+='<p>'+T(matches.length?'اتبعَتت الدعوات':'مفيش وردية متاحة',matches.length?'Invitations sent':'No available shift')+'</p>'
 }
 if(role==='captain'&&j.state===1&&!expired7(j))body+=(d.invites.some(x=>x.trip===j.id)?tag(T('دعوة من الإدارة','Dispatch invite')):'')+form('bid',num('fare',T('إجمالي عرضك','Total offer'),j.fare)+num('eta',T('الوصول بالدقائق','ETA in minutes'),8,180),T('إرسال العرض','Send bid'),j.id,'primary small')
 if(role==='captain'&&j.state===1&&j.offers.length)body+=trip11(j)
 if(role==='captain'&&open7(j))body+=orderLinks7(j)
 if(j.captain)body+='<p>'+E(j.captain)+'</p>'
 return '<article id="job-'+j.id+'" class=job7>'+body+'</article>'
 }
 return (admin?'<section class=tip32><b>'+T('توزيع مقترح للطلبات بلا عروض','Suggested matches for orders without bids')+' · '+round.plan.size+' / '+round.total+'</b><br>'+T('كل كابتن مرة واحدة في الجولة. راجع الاختيار واضغط «اطلب عرض سعر» لكل طلب.','One suggestion per driver. Review and request each bid manually.')+'</section>':'')+'<div class=bar5><input type=search id=searchBoard placeholder="'+T('منطقة أو رقم طلب','Area or order ID')+'"><small>'+T('تحديث كل ٣٠ ثانية أثناء عدم الكتابة','Auto-refresh every 30s when idle')+'</small>'+link('/orders',title.orders)+'</div><div class=lanes7>'+groups.map(([label,num])=>{const part=rows.filter(j=>lane(j)===num);return '<section><div class=bar><h3>'+label+'</h3>'+tag(part.length)+'</div>'+ (part.map(cards).join('')||none7(T('مفيش طلبات هنا','No jobs here')))+'</section>'}).join('')+'</div>'
}
function unread7(){
 return d.messages.filter(m=>m.role!==role&&m.ts>Number(localStorage.getItem('read7/'+u.id+'/'+m.trip)||0)).length
}
function bubbles7(list,j){
 const key='read7/'+u.id+'/'+j.id
 if(list.length&&!document.hidden)localStorage.setItem(key,String(list.at(-1).ts))
 return list.map(m=>'<div class="bubble7 '+(m.role===role?'mine7':'')+'"><small>'+shortRole(m.role)+' · '+fmt(m.ts)+'</small><div data-original dir=auto>'+E(m.body)+'</div></div>').join('')||none7(T('ابدأ برسالة عن مكان المقابلة أو وقت الوصول.','Ask about pickup or arrival.'))
}
function messages7(){
 const rows=d.trips.filter(open7),j=params.has('trip')?rows.find(x=>x.id===params.get('trip')):rows[0]
 if(!j&&rows.length)return none7(T('انتهت محادثة الطلب المحدد','This chat has closed'),'/messages',title.messages)
 if(!j)return none7(T('المحادثة متاحة للعميل والسائق من الحجز لحد نهاية الطلب.','Chat opens after booking and closes when the order ends.'),'/orders',title.orders)
 return '<div class=bar5>'+rows.map(x=>link('/messages?trip='+x.id,way7(x)+' #'+x.id.slice(0,6),x===j?'btn primary':'btn')).join('')+'</div>'+wrap7(ref7(j),'<p>'+T('الرسائل بين العميل والكابتن. تجنّب بيانات الدفع وأكواد التحقق.','Customer and driver only. Never share payment details or verification codes.')+'</p><div id=chat7 data-trip="'+j.id+'" aria-live=polite>'+bubbles7(d.messages.filter(x=>x.trip===j.id),j)+'</div><div class=actions7>'+[T('أنا في المكان','I am here'),T('هتوصّل إمتى؟','When will you arrive?'),T('دقايق وهكون عندك','Almost there')].map(t=>'<button class=small data-draft7>'+t+'</button>').join('')+'</div>'+form('message',field('body',T('اكتب رسالة','Write a message'),'','text','required maxlength=300 autocomplete=off'),T('إرسال','Send'),j.id))
}
function today7(){
 const day=dayKey(Date.now()),todo=d.tasks.filter(x=>!x.done&&x.day<=day).sort((x,y)=>(x.day+x.at).localeCompare(y.day+y.at))
 const jobs=d.trips.filter(j=>j.state<5).sort((a,b)=>a.scheduled-b.scheduled)
 return stats([[T('مهام مستحقة','Due tasks'),todo.length],[T('مواعيد اليوم','Today'),jobs.filter(x=>dayKey(x.scheduled)===day).length],[T('قيد التنفيذ','In progress'),jobs.filter(open7).length]])+'<div class=columns>'+wrap7(T('الطلبات حسب الموعد','Orders by time'),jobs.map(j=>'<article>'+ref7(j)+'<p>'+fmt(j.scheduled)+' · '+tag(expired7(j)?T('انتهت المهلة','Expired'):states[j.state])+'</p></article>').join('')||none7(T('لا توجد طلبات مفتوحة','No open orders'),'/orders',title.orders))+'<aside class=stack>'+wrap7(T('تنبيهات الحساب','Account alerts'),activity().map(([k,l,n])=>link('/'+k,l+' · '+n,'quickTrip')).join('')||T('لا توجد تنبيهات','No alerts'))+wrap7(T('مهام اليوم والمتأخر','Due and overdue'),todo.map(t=>'<article>'+E(t.title)+'<p>'+E(t.day)+' · '+E(t.at)+'</p>'+act('finishTask',T('تمت','Complete'),t.id)+'</article>').join('')+link('/calendar',title.calendar,'link'))+'</aside></div>'
}
const sum7=(a,f)=>a.reduce((n,x)=>n+f(x),0)
const value7=j=>role==='merchant'?j.goods:role==='captain'?j.fare:j.fare+j.goods
const cash7=()=>T(({admin:'حجم التعاملات',merchant:'مبيعات السلع',customer:'قيمة الطلبات',captain:'إجمالي الأجرة'})[role],({admin:'Order volume',merchant:'Product sales',customer:'Order value',captain:'Gross fares'})[role])
function bars7(rows,label){
 const max=Math.max(1,...rows.map(x=>x[1]))
 return rows.map(([name,n])=>'<div class=chart7><div><span>'+E(name)+'</span><b>'+E(label(n))+'</b></div><progress max="'+max+'" value="'+n+'"></progress></div>').join('')
}
function range7(){
 return '<div class=bar5>'+[[7,T('٧ أيام','7 days')],[30,T('٣٠ يوم','30 days')],[90,T('٩٠ يوم','90 days')],[0,T('كل السجل','All records')]].map(([n,l])=>link('/'+page+'?days='+n,l,'btn small '+(days7()===n?'primary':''))).join('')+act('export7',T('تنزيل CSV','Download CSV'),'','small push')+'</div>'
}
function days7(){const x=Number(params.get('days')??30);return [0,7,30,90].includes(x)?x:30}
function period7(day){return range(days7(),d.serverTime).has(day)}
function history7(offset=0){const r=range(days7(),d.serverTime,offset);return d.history.filter(x=>r.has(recordDay(x)))}
function figures8(offset=0,ride=10,shop=5){
 const r=range(days7(),d.serverTime,offset)
 return breakdown(history7(offset),d.expenses.filter(x=>r.has(x.day)),role,ride,shop)
}
function financial8(){
 const x=figures8(),r=range(days7(),d.serverTime)
 const previous=days7()?figures8(1):null
 const diff=(a,b)=>moneyText((a-b)/100)
 return '<section class=summary8><div class=bar><b>'+T('ملخص الفترة','Period summary')+'</b><bdi>'+(days7()?r.first+' — '+r.last:T('كل السجل','All records'))+'</bdi></div>'+
 stats([[cash7(),moneyText(x.value/100)],[T('طلبات مكتملة','Completed'),x.n],[T('متوسط الطلب','Average order'),x.n?moneyText(x.value/100/x.n):'—']])+
 (role==='customer'?'':stats([[T('عمولات تقديرية','Estimated fees'),moneyText(x.fees/100)],[T('مصروفات مسجلة','Recorded expenses'),moneyText(x.cost/100)],[T('صافي تقديري','Estimated net'),moneyText(x.net/100)]])+
 '<small>'+T('افتراضات الملخص: ١٠٪ للنقل و٥٪ للسلع، كل حساب حسب حصته. التجارب أسفل الصفحة مستقلة.','Summary assumes 10% on fares and 5% on goods according to role. Scenarios below are separate.')+'</small>')+
 (previous?'<p>'+T('الفرق عن الفترة السابقة بنفس المدة','Change vs preceding period')+' · '+cash7()+' '+diff(x.value,previous.value)+(role==='customer'?'':' · '+T('الصافي','Net')+' '+diff(x.net,previous.net))+'</p>':'')+'</section>'
}
function reports7(){
 const all=history7(),done=all.filter(x=>x.state===5),x=figures8()
 const list=(items,product)=>items.length?items.slice(0,10).map((i,n)=>'<article class=rank8><b>'+(n+1)+'</b><div><strong data-original>'+E(product?i.name:i.label)+'</strong><small>'+(product&&role==='admin'?E(d.users.find(v=>v.id===i.shop)?.name||i.shop)+' · ':'')+i.count+T(product?' وحدة':' طلب',product?' units':' orders')+'</small></div><bdi>'+moneyText(i.amount/100)+'</bdi></article>').join(''):none7(T('لا توجد مبيعات مكتملة','No completed sales'))
 return range7()+byService12()+financial8()+'<p>'+T('بتوقيت القاهرة، المكتمل والملغي بتاريخ الإغلاق، والجاري بتاريخ الإنشاء. نسبة الإكمال من الطلبات المغلقة فقط.','Cairo time. Closed orders by closing date, active orders by creation. Completion uses closed orders only.')+'</p>'+
 stats([[T('نسبة الإكمال','Completion'),x.closed?x.completion.toFixed(1)+'%':'—'],[T('مكتمل من المغلق','Completed / closed'),x.n+' / '+x.closed],[T('مفتوح','Open'),all.length-x.closed]])+
 '<div class=columns><div class=stack>'+wrap7(T('القيمة حسب الخدمة','Value by service'),bars7(services.map((s,i)=>[s,sum7(done.filter(j=>j.kind===i),value7)]),moneyText))+wrap7(T('أكثر الخطوط استخدامًا','Most frequent routes'),list(x.routes,false))+'</div><aside class=stack>'+wrap7(T('حالات الطلبات','Order status'),bars7(states.map((s,i)=>[s,all.filter(j=>j.state===i).length]),String))+(['merchant','admin'].includes(role)?wrap7(T('الأكثر مبيعًا بالوحدة','Top products by quantity'),list(x.products,true)):'')+'</aside></div>'
}
function costs7(){
 const rows=d.expenses.filter(x=>period7(x.day)).sort((a,b)=>b.day.localeCompare(a.day)||b.ts-a.ts),total=sum7(rows,x=>x.amount),done=history7().filter(x=>x.state===5)
 const gross=sum7(done,value7),cats=role==='captain'?['وقود','صيانة','انتظار','أخرى']:role==='merchant'?['بضاعة','تغليف','عمالة','إيجار','أخرى']:['تسويق','استضافة','تشغيل','دعم','أخرى']
 return range7()+stats([[T('المصروفات','Expenses'),moneyText(total)],[T('الطلبات المكتملة','Completed'),done.length],[T('تكلفة لكل طلب','Cost per order'),done.length?moneyText(total/done.length):'—']])+'<div class=columns><div class=stack>'+wrap7(T('توزيع المصروفات','Expenses by category'),bars7([...new Set([...cats,...rows.map(x=>x.category)])].map(c=>[c,sum7(rows.filter(x=>x.category===c),x=>x.amount)]),moneyText))+wrap7(T('السجل الخاص','Private ledger'),rows.map(x=>'<article class=row><div><b>'+E(x.category)+' · '+moneyText(x.amount)+'</b><br><small>'+E(x.day)+'　'+E(x.memo)+'</small></div>'+act('eraseCost',T('حذف','Delete'),x.id,'small danger push')+'</article>').join('')||T('لا توجد مصروفات','No expenses'))+'</div><aside class=stack>'+wrap7(T('مصروف جديد','New expense'),form('expense',select('category',T('البند','Category'),cats)+field('amount',T('المبلغ بالجنيه','Amount in EGP'),'','number','required min=0.01 step=0.01 max=1000000')+field('day',T('التاريخ','Date'),'','date','required max="'+dayKey(Date.now())+'"',dayKey(Date.now()))+field('memo',T('ملاحظة','Note'),'','text','maxlength=120'),T('تسجيل المصروف','Add expense')))+wrap7(T('محاكاة الصافي','Estimated net'),'<p>'+T('نسب افتراضية لكل طلب مكتمل، مع خصم المصاريف المسجلة مرة واحدة.','Illustrative rates per completed order, expenses deducted once.')+'</p><div id=rates7>'+ (role!=='merchant'?field('transport',T('عمولة النقل ٪','Ride fee %'),'','number','required min=0 max=100 step=0.01',10):'')+(role!=='captain'?field('product',T('عمولة السلع ٪','Shop fee %'),'','number','required min=0 max=100 step=0.01',5):'')+scenario12()+'</div><div id=cuts8></div><h2 id=net7></h2><small>'+cash7()+' · '+moneyText(gross)+'</small>')+'</aside></div>'
}
function quality7(){
 const rows=history7().filter(j=>j.state===5),votes=rows.filter(j=>j.rating)
 return range7()+stats([[T('متوسط التقييم','Average rating'),votes.length?(sum7(votes,j=>j.rating)/votes.length).toFixed(1)+' ★':'—'],[T('تقييمات','Ratings'),votes.length],[T('بدون تقييم','Unrated'),rows.length-votes.length]])+'<div class=columns>'+wrap7(T('توزيع التقييمات','Rating breakdown'),bars7([5,4,3,2,1].map(n=>[n+' ★',votes.filter(x=>x.rating===n).length]),String))+wrap7(T('متابعة تقييمات ٣ أو أقل','Review ratings of 3 or lower'),votes.filter(x=>x.rating<=3).map(j=>'<article>'+ref7(j)+'<p>'+fmt(j.scheduled)+' · '+j.rating+' ★</p></article>').join('')||T('لا توجد تقييمات منخفضة','No low ratings'))+'</div>'
}
function download7(){
 const rows=page==='costs'?[['date','category','amount_EGP','memo'],...d.expenses.filter(x=>period7(x.day)).map(x=>[x.day,x.category,x.amount,x.memo])]:[['id','date','service','status','value_EGP_completed','rating'],...history7().filter(x=>page!=='quality'||x.state===5).map(j=>[j.id,recordDay(j),services[j.kind],states[j.state],j.state===5?value7(j):'',j.rating||''])]
 if(['finance','reports'].includes(page)){
  const z=figures8()
  rows.push([],['service','period','first_day','last_day','completed','cancelled','open','value_EGP','average_EGP','completion_pct','cancellation_pct'])
  for(const {kind,now,prev} of comparison13()){
   for(const [i,r] of [now,prev].entries()){
    if(!r)continue
    const dates=range(days7(),d.serverTime,i)
    rows.push([services[kind],i?'previous':'current',days7()?dates.first:'',dates.last,r.count,r.lost,r.open,r.total/100,r.average==null?'':(r.average/100).toFixed(2),r.cancel==null?'':(100-r.cancel).toFixed(1),r.cancel==null?'':r.cancel.toFixed(1)])
   }
  }
  rows.push([],['metric','value'],['closed',z.closed],['completed',z.n],['completion_pct',z.closed?z.completion.toFixed(1):''])
  if(role!=='customer')rows.push(['fees_EGP',z.fees/100],['expenses_EGP',z.cost/100],['net_EGP',z.net/100])
  rows.push([],['route','orders','EGP'],...z.routes.map(x=>[x.label,x.count,x.amount/100]),[],['store','product','units','EGP'],...z.products.map(x=>[x.shop,x.name,x.count,x.amount/100]))
 }
 const csv=rows.map(row=>row.map(v=>'"'+(/^\s*[=+@-]/.test(String(v))?"'":'')+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const el=document.createElement('a');el.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));el.download='Meshwaar-'+page+'-'+days7()+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),2000)
}
function wire7(){
 if($('searchBoard'))$('searchBoard').oninput=e=>document.querySelectorAll('.job7').forEach(n=>n.hidden=!n.innerText.toLowerCase().includes(e.target.value.trim().toLowerCase()))
 const room=$('chat7')
 if(room){
 room.scrollTop=room.scrollHeight
 document.querySelectorAll('[data-draft7]').forEach(b=>b.onclick=()=>{const box=document.querySelector('[name=body]');box.value=b.textContent;box.focus()})
 }
 if(page==='support'&&params.has('trip')){
 const target=d.trips.find(x=>x.id===params.get('trip'));if(target)document.querySelector('[name=body]').insertAdjacentHTML('beforebegin','<div class=advice>'+ref7(target)+'</div>')
 }
 if($('rates7')){
 const compute=()=>{
 if($('rates7').querySelector(':invalid')){$('result12').textContent='';$('cuts8').textContent='';$('net7').textContent=T('راجع النسب','Check rates');return}
 const a=Number(document.querySelector('[name=transport]')?.value||0),b=Number(document.querySelector('[name=product]')?.value||0)
 const x=figures8(0,a,b);estimate12(x)
 $('cuts8').innerHTML='<p>'+T('عمولة النقل','Transport fee')+' '+moneyText(x.transport/100)+' · '+T('عمولة السلع','Sales fee')+' '+moneyText(x.goods/100)+'</p><p>'+T('قبل المصاريف','Before expenses')+' '+moneyText(x.income/100)+' − '+moneyText(x.cost/100)+'</p>'
 $('net7').textContent=moneyText(x.net/100)
 }
 $('rates7').oninput=compute;compute()
 }
 if(['#ownerKey','#security'].includes(location.hash))$(location.hash.slice(1))?.scrollIntoView({block:'center'})
 if(location.hash.startsWith('#job-'))$(location.hash.slice(1))?.scrollIntoView({block:'center'})
}
if(['dispatch','kitchen','radar','messages'].includes(page)){
 let busy7=false
 setInterval(async()=>{
 if(busy7||loading||document.hidden||!d.trips||$('pop').open)return
 busy7=true
 try{
 const room=$('chat7')
 if(room){
 const data=await api('thread',{id:room.dataset.trip})
 if(room!==$('chat7')||loading)return
 const j=d.trips.find(j=>j.id===room.dataset.trip&&open7(j))
 if(!j||data.closed){await render();return}
 if(JSON.stringify(data.messages)!==JSON.stringify(d.messages.filter(m=>m.trip===j.id))){
 const stick=room.scrollHeight-room.scrollTop-room.clientHeight<45
 d.messages=d.messages.filter(m=>m.trip!==j.id).concat(data.messages)
 room.innerHTML=bubbles7(d.messages.filter(m=>m.trip===j.id),j)
 if(stick)room.scrollTop=room.scrollHeight;badge()
 }
 }else if(page!=='messages'&&!$('searchBoard')?.value&&!document.querySelector('main form[data-dirty],main :focus'))await render()
 }catch{say(T('فشل التحديث التلقائي','Automatic refresh failed'))}finally{busy7=false}
 },page==='messages'?9000:30000)
}

window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
document.addEventListener('visibilitychange',async()=>{
 if(document.hidden||!u)return
 try{const x=await api('session');if(x.user?.id!==u.id||!!x.user?.preview!==!!u.preview)location.reload()}catch{}
})
function readiness8(){
 const active=r=>d.users.filter(x=>x.role===r&&x.active&&!x.renew&&!x.application).length
 const checks=[
 [d.ownerRotated,T('تغيير كلمة المرور الأولية للمالك','Change the initial owner password'),'/account#ownerKey'],
 [!d.paused,T('استقبال الطلبات','Order intake'),'/admin'],
 [active('customer'),T('عملاء نشطون','Active customers'),'/users'],
 [active('captain'),T('سائقون نشطون','Active drivers'),'/users'],
 [d.shifts.filter(s=>s.start_at<=d.serverTime&&s.end_at>d.serverTime).length,T('ورديات شغالة الآن','Shifts in progress'),'/dispatch'],
 [active('merchant'),T('تجّار نشطون','Active merchants'),'/users'],
 [d.products.length,T('منتجات معروضة','Listed products'),'/reports'],
 [!d.tickets.some(x=>!x.answer),T('الرد على البلاغات المعروضة','Visible tickets answered'),'/support']]
 const total=checks.filter(x=>x[0]).length
 const allocation=dispatchPlan(d,d.serverTime)
 const completed=d.trips.filter(j=>j.state===5).length
 const panel=wrap7(T('متابعة القرارات','Decision overview'),
  link('/dispatch',T('طلبات بلا عروض لها كابتن مقترح','Matched orders without bids')+' · '+allocation.plan.size+' / '+allocation.total,'quickTrip')+
  link('/finance',T('راجع تحمّل الربح لسبعة سيناريوهات','Check seven profit scenarios'),'quickTrip')+
  link('/reports',T('طلبات مكتملة في السجل المعروض','Completed in current history')+' · '+completed,'quickTrip')+
  '<small>'+T('توقع الأجرة بيتقيّم لكل خط وخدمة على حدة من ٢٤ رحلة مكتملة على الأقل. العدد وحده مش كفاية.','Fare estimates require at least 24 comparable trips and a validation gain.')+'</small>')
 return panel+'<div class=advice>'+T('تشغيل خاص. دي فحوص للبيانات المتاحة، والنتيجة وحدها لا تعني جاهزية النشر العام.','Private pilot. These checks reflect current data and do not certify public readiness.')+'</div><div class=columns>'+wrap7(T('متابعة التشغيل','Operations')+' · '+total+' / '+checks.length,checks.map(([ok,n,k])=>link(k,'<b>'+n+'</b>'+tag(typeof ok==='number'?ok:ok?T('تم','Done'):T('مراجعة','Review'),ok?'':'warn'),'quickTrip')).join(''))+wrap7(T('قبل استقبال الجمهور','Before going public'),'<ul>'+[T('غيّر كلمة مرور المالك وأمّن صلاحيات الاستضافة.','Secure owner credentials and hosting access.'),T('اختبر الدخول من حسابات مستقلة خارج حساب المالك.','Test independent customer and partner access.'),T('استخدم صورًا وهمية لحين اعتماد حفظ الهوية وحذفها.','Use mock ID images until retention and protection are ready.'),T('اختبر استرجاع نسخة من بيانات التشغيل، وراجع سياسة الخصوصية.','Verify a production data restore and review privacy practices.'),T('اختبر السعة الفعلية وخطة الدعم والتسويات.','Validate capacity, support and settlement procedures.')].map(x=>'<li>'+x+'</li>').join('')+'</ul>'+link('/guide',title.guide,'link'))+'</div>'
}
const sources10=['اشتراك سائق','اشتراك تاجر','ترويج','عقد توصيل','اشتراك راكب','توصيل سريع']
function extra10(){
 if(!d.trips)return ''
 const done=d.trips.filter(j=>j.state===5)
 if(page==='customer')return link('/payments',T('المدفوعات · رصيدي ','Payments · balance ')+moneyText((d.credit||0)/100),'btn small')
 if(page==='store'&&role==='merchant')return '<details class=pilot10><summary>'+T('كوبون المتجر','Store coupon')+' · '+E(d.coupon?.code||'—')+'</summary><p>'+T('كود واحد للمتجر. اتركه فارغًا لإلغاء العرض. الخصم من قيمة المنتجات فقط.','One code. Leave blank to deactivate. Goods only.')+'</p>'+form('coupon',field('code',T('الكود','Code'),'SAVE10','text','maxlength=18',d.coupon?.code||'')+num('percent',T('نسبة الخصم','Discount %'),d.coupon?.percent||10,80)+num('days',T('الأيام من وقت الحفظ','Days from save'),7,90),T('حفظ','Save'))+'</details>'
 if(page==='shifts'&&role==='captain'){
 const last=done.sort((a,b)=>b.updated-a.updated)[0]
 const back=last&&d.trips.filter(j=>j.state===1&&sameArea(last.dest,j.src)&&sameArea(last.src,j.dest))
 return back?.length?'<section class=pilot10>'+T('طلبات للرجوع','Return requests')+' · '+back.map(j=>link('/orders#trip-'+j.id,E(j.dest),'btn small')).join('')+'</section>':''
 }
 if(page==='admin'&&role==='admin'){
 const now=d.serverTime,open=d.trips.filter(j=>j.state<5),late=open.filter(j=>j.state<=1&&!j.offers.length&&now-Math.max(j.updated,j.scheduled)>600000)
 const forecastRows=forecast(d.trips,now),nextDay=tomorrow(d.trips,now)
 return '<section class=pilot10><div class=row><h2>'+T('متابعة التشغيل','Operations watch')+'</h2><small id=watch10 class=push></small></div><div id=kpis10>'+watch10(d)+'</div><div id=ops15></div>'+prediction21(d.trips,now)+'<details><summary>'+T('توقع حجوزات بكرة','Tomorrow’s booking forecast')+'</summary><p>'+T('متوسط مرجّح لنفس يوم الأسبوع آخر ٤ أسابيع من السجل المعروض، بحد أقصى ٥٠٠ طلب.','Weighted same weekday over the last four weeks, based on up to 500 displayed orders.')+'</p>'+(nextDay.map(x=>'<p>'+E(x.name)+' · '+x.expected.toFixed(1)+' '+T('طلب متوقع','expected orders')+'</p>').join('')||T('محتاج حجوزات في أسبوعين مختلفين على الأقل لكل منطقة','At least two weeks of matching bookings needed per area'))+'</details><div class=row>'+late.slice(0,6).map(j=>link('/orders#trip-'+j.id,'#'+j.id.slice(0,6),'btn small')).join('')+'</div><details><summary>'+T('الطلب المتوقع والإلغاء حسب المنطقة','Demand and cancellation by area')+'</summary><p>'+T('متوسط يومي لآخر ٢٨ يوم بوزن مضاعف لآخر أسبوع. نسبة الإلغاء تاريخية من الطلبات المنتهية. الحد الأدنى ١٠ مشاهدات لكل مؤشر من السجل المعروض.','28-day daily average, double weight for the latest week. Historical cancellation share of closed trips. Minimum 10 observations per metric in visible history.')+'</p>'+forecastRows.map(x=>'<article class=row><b>'+E(x.name)+'</b><span>'+x.next+T(' طلب/يوم',' orders/day')+'</span><span>'+T('إلغاء ','Cancelled ')+x.risk+'</span></article>').join('')+'</details><details><summary>'+T('توصيلات قابلة للتجميع','Potential delivery groups')+'</summary>'+ (groups(open.filter(j=>now<Math.max(j.updated+1800000,j.scheduled))).map(g=>'<p>'+E(g[0].src)+' ← '+E(g[0].dest)+' · '+g.map(j=>link('/orders#trip-'+j.id,'#'+j.id.slice(0,6),'link')).join(' ')+'</p>').join('')||T('مفيش طلبات متوافقة خلال نصف ساعة.','No compatible requests within 30 minutes.'))+'</details></section>'
 }
 if(page==='finance'&&role==='admin'){
 const assigned=done.filter(j=>Number.isFinite(j.rate)),total=assigned.reduce((a,j)=>a+fee8(j.fare,j.rate),0)/100
 return '<section class=pilot10><h2>'+T('دفتر الإيرادات','Revenue log')+'</h2>'+stats([[T('عمولات الأجرة المسجلة','Recorded fare fees'),total],[T('عمولات المحلات','Merchant fees'),done.reduce((a,j)=>a+fee8(j.goods,j.shopRate||0),0)/100],[T('إيراد إضافي مسجّل','Other receipts'),d.income.reduce((s,x)=>s+x.amount,0)]])+'<p>'+T('العمولة للطلبات المكتملة المعروضة بسعر العمولة وقت إنشاء الطلب. الدفتر منفصل عن حاسبة السيناريوهات. لا يتم تحصيل أي أموال هنا.','Completed visible trips at booking rates. Separate from the simulator. No money is collected here.')+'</p><details><summary>'+T('نسبة العمولة لكل خدمة','Commission by service')+'</summary>'+form('rates',services.map((name,i)=>num('rate'+i,T('أجرة الكابتن · ','Driver · ')+name+' %',d.rates?.[i]??0,100,0)).join('')+num('shopRate',T('المحل أو المطعم بعد الخصم %','Merchant after discounts %'),d.rates?.[4]??0,100,0),T('تطبيق على الطلبات الجديدة','Apply to future bookings'))+'</details><details><summary>'+T('إضافة إيصال يدوي','Log a manual receipt')+'</summary>'+form('income',select('source',T('المصدر','Source'),sources10.map((s,i)=>[i,s]))+field('note',T('مرجع الإيصال','Reference'),'','text','required maxlength=100')+num('amount',T('المبلغ بالجنيه','Amount EGP')),T('تسجيل','Record'))+'</details>'+d.income.sort((a,b)=>b.ts-a.ts).slice(0,8).map(x=>'<article>'+sources10[x.type]+' · '+E(x.note)+' · '+moneyText(x.amount)+'</article>').join('')+'</section>'
 }
 return ''
}
function watch10(data){
 const waiting=data.trips.filter(j=>j.state<=1&&!j.offers.length&&data.serverTime-Math.max(j.updated,j.scheduled)>600000)
 return stats([[T('جارية','Active'),data.trips.filter(j=>j.state>=2&&j.state<=4).length],[T('بدون عرض بعد ١٠ د','Waiting 10 min'),waiting.length],[T('ورديات الآن','On shift'),new Set(data.shifts.filter(s=>s.start_at<=data.serverTime&&s.end_at>data.serverTime).map(s=>s.driver)).size],[T('بلاغات مفتوحة','Tickets'),data.tickets.filter(t=>!t.answer).length]])
}


document.addEventListener('click',async e=>{
 if(e.target.dataset.alert10){
 const id=e.target.dataset.alert10
 if(!confirm(T('إرسال بلاغ عاجل لفريق مشوار؟ لا يتصل بخدمات الطوارئ ولا يضمن استجابة فورية.','Send an urgent report to Meshwaar? This does not contact emergency services or guarantee immediate help.')))return
 try{await api('ticket',{trip:id,body:'[عاجل] طلب تواصل عاجل أثناء الرحلة #'+id.slice(0,6)});say(T('تم تسجيل البلاغ','Report filed'))}catch(e){say(e.message)}
 return
 }
 const j=d.trips?.find(x=>x.id===e.target.dataset.share10)
 if(!j)return
 const text=['مشوار #'+j.id.slice(0,6),j.src+' ← '+j.dest,j.captain,j.vehicle,states[j.state]].filter(Boolean).join(' · ')
 try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);say(T('تم نسخ الملخص','Copied'))}}catch(err){if(err.name!=='AbortError')popup('<p>'+E(text)+'</p>')}
})

function dashboard11(){
 if(!d.preferences||u.renew||u.application)return ''
 const defaults={customer:['book','orders','address','saved'],captain:['radar','orders','earnings','shifts'],merchant:['kitchen','orders','store','earnings'],admin:['dispatch','users','orders','finance']}
 const favorites=d.preferences.favorites.filter(p=>pages[role].includes(p))
 const links=(favorites.length?favorites:defaults[role]).filter(p=>p!==page)
 const nav='<div class=desk11>'+links.map(p=>link('/'+p,E(title[p]),'jump11')).join('')+(u.preview?'':link('/account#prefs11',icon('star',16)+T('تخصيص','Customize'),'jump11'))+'</div>'
 let result=''
 if(page==='account'&&!u.preview){
 const options=pages[role].map(p=>'<label><input type=checkbox name=favorites value="'+p+'" '+(favorites.includes(p)?'checked':'')+'>'+E(title[p])+'</label>').join('')
 result='<details class=panel11 id=prefs11 '+(location.hash==='#prefs11'?'open':'')+'><summary>'+T('اختصاراتي وهدفي الشهري','My shortcuts and monthly goal')+'</summary><p>'+T('اختار لحد ٥ صفحات. لو شلت كل الاختيارات هترجع الاختصارات الأساسية.','Select up to five. Clear all for defaults.')+'</p>'+form('preferences','<div class=opts11>'+options+'</div>'+num('goal',role==='customer'?T('ميزانية الطلبات الشهرية بالجنيه','Monthly budget in EGP'):T('الهدف الشهري بالجنيه','Monthly goal in EGP'),d.preferences.goal,10000000,0)+'<small>'+T('الصفر يلغي المتابعة. القياس على الطلبات المكتملة قبل المصاريف.','Zero disables tracking. Completed orders before expenses.')+'</small>',T('حفظ التفضيلات','Save preferences'))+'</details>'
 }
 if([pages[role][0],'today','reports','finance','earnings','costs'].includes(page)&&d.preferences.goal){
 const month=dayKey(d.serverTime).slice(0,7)
 const amount=(d.history||d.trips).filter(t=>t.state===5&&dayKey(t.updated).startsWith(month)).reduce((s,j)=>s+(role==='captain'?j.fare:role==='merchant'?j.goods:j.goods+j.fare),0)
 const delta=d.preferences.goal-amount
 result+='<div class="panel11 goal11"><b>'+cash7()+' · '+month+'</b><progress aria-label="'+T('تقدم الشهر','Month progress')+'" max="'+d.preferences.goal+'" value="'+Math.min(amount,d.preferences.goal)+'"></progress><span>'+amount+' / '+d.preferences.goal+' '+T('ج','EGP')+'</span><strong>'+T(delta<0?'تجاوز':'متبقي',delta<0?'Over':'Left')+' '+Math.abs(delta)+'</strong>'+(!d.history?link('/reports',T('حسب المعروض · السجل الكامل','Visible records · full history'),'link'):'')+'</div>'
 }
 if(page===pages[role][0]||page==='today'){
 const queue=reviewQueue(d,role),rush=d.tickets.filter(urgent),low=stockAlerts(d.products),available=d.trips.filter(j=>j.state===1&&!expired7(j)&&!j.offers.length)
 let label,url
 if(role==='admin'){
 label=rush.length?rush.length+T(' بلاغات عاجلة مفتوحة',' urgent tickets'):T('طلبات تحتاج تدخل','Requests to review')+' · '+queue.filter(x=>!x.priority).length
 url=rush.length?'/support?urgent=1':'/dispatch'
 }else if(role==='customer'){
 const n=d.trips.filter(j=>j.offers.length&&!expired7(j)).length
 label=n?n+T(' طلبات عليها عروض',' orders with offers'):T('رايح فين النهارده؟','Where to today?')
 url=n?'/orders?filter=active':'/book?kind=0'
 }else if(role==='merchant'){
 label=T('طلبات قيد التجهيز','Preparing')+' · '+d.trips.filter(j=>!j.state).length
 url='/kitchen'
 }else{
 label=T('فرص من غير عرض منك','Opportunities without your bid')+' · '+available.length
 url='/radar'
 }
 const actions=queue.slice(0,3).map(({j,expired})=>'<a href="/orders#trip-'+j.id+'"><span>'+way7(j)+'</span><b>'+E(expired?T('انتهت المهلة','Expired'):j.offers.length&&role==='customer'?T('قارن العروض','Compare'):states[j.state])+'</b></a>')
 if(role==='merchant'&&low.length)actions.unshift('<a href="/store#low11"><span>'+T('مخزون منخفض','Low stock')+'</span><b>'+low.length+'</b></a>')
 if(!actions.length)for(const p of defaults[role].filter(p=>p!==page).slice(0,3))actions.push('<a href="/'+p+'"><span>'+E(title[p])+'</span>'+icon('arrow',16)+'</a>')
 const cta=url.startsWith('/support')?T('راجع البلاغات','Review tickets'):title[url.split(/[?#]/)[0].slice(1)]
 result+='<section class=focus11><div><small>'+E(shortRole(role))+'　/　'+dayKey(d.serverTime)+'</small><h2>'+label+'</h2>'+link(url,E(cta)+'　'+icon('arrow',16),'lead11')+'</div><div class=queue11>'+actions.join('')+'</div></section>'
 }
 if(page==='store'){
 const low=stockAlerts(d.products)
 if(low.length)result+='<div class=panel11 id=low11><b>'+T('باقي ٣ وحدات أو أقل','3 units or fewer')+'</b><div class=row>'+low.map(p=>link((page==='store'?'':'/store')+'#sku11-'+p.id,E(p.name)+' · '+p.quantity,'jump11')).join('')+'</div></div>'
 }
 if(page==='calendar'){
 const day=/^20\d\d-\d\d-\d\d$/.test(params.get('day'))?params.get('day'):dayKey(d.serverTime)
 const info=gapSummary(d.tasks.filter(x=>x.day===day))
 result+='<div class="panel11 row"><b>'+day+'</b><span>'+info.left+T(' مهام باقية',' tasks left')+'</span><span>'+info.busy+T(' دقيقة مشغولة',' minutes busy')+'</span>'+ (info.overlap?tag(T('تداخل','Overlap')+' · '+info.overlap,'warn'):'')+(info.left?'<button type=button class="small push" data-ics11="'+day+'">'+T('تصدير المهام للتقويم','Export tasks · ICS')+'</button>':'')+'</div>'
 }
 return nav+result+contextual11()+(page==='admin'?brief16()+audit16():'')
}
function pack11(j){
 const checked=d.packing?.[j.id]||[]
 return '<details class=panel11><summary>'+T('مراجعة الأصناف','Packing checklist')+' · '+checked.length+' / '+j.items.length+'</summary>'+form('pack','<div class=opts11>'+j.items.map((x,i)=>'<label><input type=checkbox name=packItem value="'+i+'" '+(checked.includes(i)?'checked':'')+'>'+E(x.name)+' × '+x.qty+'</label>').join('')+'</div>',T('حفظ المراجعة','Save checklist'),j.id,'small')+'</details>'
}
function trip11(j){
 if(role==='merchant'&&j.state===0)return pack11(j)
 if(role==='captain'&&j.state===1&&j.offers.length)return act('withdraw',T('اسحب عرضي','Withdraw my bid'),j.id,'small danger',j.offers[0].id)
 if(role==='customer'&&j.state===1&&j.offers.length>1){
 const {cheap,fast}=bestQuotes(j.offers)
 return '<div class=panel11><b>'+T('أقل إجمالي','Lowest total')+' · '+moneyText(j.goods+cheap.fare)+'</b><p>'+E(cheap.name)+' · '+cheap.eta+T(' دقيقة',' min')+'</p><b>'+T('أسرع وصول حسب العرض','Fastest quoted arrival')+' · '+fast.eta+T(' دقيقة',' min')+'</b><p>'+E(fast.name)+' · '+moneyText(j.goods+fast.fare)+'</p></div>'
 }
 if(role==='customer'&&j.state===1&&j.kind!==3&&!j.offers.length&&!d.paused)return '<details class=panel11><summary>'+T('تغيير الموعد','Reschedule')+'</summary>'+form('retime',date('when',T('موعد جديد بتوقيت مصر','New time in Cairo'),true)+'<input type=hidden name=revision value="'+j.updated+'"><small>'+T('هيتجدد طلب العروض للطلب ده فقط.','Reopens bidding for this order only.')+'</small>',T('تأكيد الموعد','Confirm time'),j.id)+'</details>'
 return ''
}
function tools11(){
 if(!d.trips)return
 const option=(id,name,options)=>'<label>'+name+'<select id="'+id+'"><option value="">'+T('الكل','All')+'</option>'+options.map(([k,v])=>'<option value="'+E(k)+'">'+E(v)+'</option>').join('')+'</select></label>'
 const index=items=>items.map((v,i)=>[i,v])
 function filterBox(container,rows,html,match,extra,sort){
 if(!container||!rows.length)return
 const box=document.createElement('div')
 box.className='panel11 filters11'
 box.innerHTML=html+'<button type=button class=small>'+T('مسح الفلاتر','Clear filters')+'</button><output aria-live=polite></output>'
 container.before(box)
 const inputs=[...box.querySelectorAll('input,select'),...(extra?[extra]:[])]
 function refresh(){
 let n=0
 for(const row of rows){row.hidden=!match(row);if(!row.hidden)n++}
 box.querySelector('output').textContent=n+' / '+rows.length
 if(sort)sort(rows)
 }
 const save=()=>{for(const el of inputs)filterMemory11[el.id]=el.value;refresh()}
 inputs.forEach(el=>{el.value=filterMemory11[el.id]||el.value;el.oninput=save;el.onchange=save})
 box.querySelector('button').onclick=()=>{inputs.forEach(el=>el.value='');save()}
 refresh()
 }
 const find='<label>'+T('بحث','Search')+'<input type=search id=q11></label>'
 const includes=t=>areaKey(t).includes(areaKey($('q11').value))
 const all=s=>[...document.querySelectorAll(s)]
 if(page==='orders'){
 const dict=new Map(d.trips.map(j=>['trip-'+j.id,j]))
 const rows=all('main section[id^="trip-"]').filter(r=>dict.has(r.id))
 filterBox(rows[0]?.parentElement,rows,option('service11',T('الخدمة','Service'),index(services))+option('stage11',T('الحالة','Status'),index(states))+'<label>'+T('تاريخ الموعد','Date')+'<input type=date id=date11></label>'+option('sort11',T('الترتيب','Order'),[['time',T('أقرب موعد','Earliest')],['sum',T('أقل إجمالي','Lowest total')]]),r=>matchOrder(dict.get(r.id),{term:$('orderSearch').value,kind:$('service11').value,state:$('stage11').value,day:$('date11').value}),$('orderSearch'),list=>{
 const value=j=>$('sort11').value==='time'?j.scheduled:$('sort11').value==='sum'?j.goods+j.fare:d.trips.indexOf(j)
 const parent=list[0].parentElement
 for(const row of list.slice().sort((a,b)=>value(dict.get(a.id))-value(dict.get(b.id))))parent.append(row)
 })
 }
 if(page==='support'){
 const rows=all('[data-ticket11]')
 const tickets=new Map(d.tickets.map(x=>[x.id,x]))
 if(params.has('urgent')&&!('open11' in filterMemory11))filterMemory11.open11='urgent'
 filterBox(rows[0],rows,find+option('open11',T('الأولوية والحالة','Priority and status'),[['urgent',T('عاجل مفتوح','Urgent open')],['waiting',T('مستني رد','Waiting')],['answered',T('تم الرد','Answered')]]),r=>{
 const t=tickets.get(r.dataset.ticket11),k=$('open11').value
 return includes([t.name,t.body,t.answer,t.trip].join(' '))&&(!k||(k==='urgent'?urgent(t):k==='answered'?!!t.answer:!t.answer))
 })
 }
 if(page==='users'){
 const rows=all('[data-u11]')
 filterBox(rows[0],rows,option('role11',T('الدور','Role'),Object.entries(roles))+option('active11',T('حالة الحساب','Account status'),[['off',T('موقوف','Suspended')],['on',T('نشط','Active')],['renew',T('يحتاج تعيين كلمة','Needs admin reset')]]),r=>{
 const x=d.users.find(x=>x.id===r.dataset.u11),k=$('active11').value
 return (!$('role11').value||x.role===$('role11').value)&&(!k||(k==='renew'?x.renew:k==='on'?x.active:!x.active))&&areaKey(r.textContent).includes(areaKey($('directorySearch').value))
 },$('directorySearch'))
 }
 if(page==='store'){
 const rows=all('[data-stock11]')
 filterBox(rows[0],rows,find+option('supply11',T('التوفر','Availability'),[['low',T('٣ أو أقل','3 or fewer')],['paused',T('موقوف','Paused')],['unknown',T('بدون رصيد محدد','Untracked')]]),r=>{
 const p=d.products.find(x=>x.id===r.dataset.stock11),k=$('supply11').value
 return includes(p.name+' '+p.category)&&(!k||(k==='paused'?!p.active:k==='unknown'?p.quantity===null:p.quantity!==null&&p.quantity<=3))
 })
 }
 if(page==='address'){
 const rows=all('[data-place11]');filterBox(rows[0],rows,find,r=>includes(r.textContent))
 }
}
const filterMemory11={}
document.addEventListener('click',e=>{
 const day=e.target.dataset.ics11
 if(!day)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([exportDay(d.tasks,day)],{type:'text/calendar;charset=utf-8'}))
 a.download='Meshwaar-'+day+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
})
function contextual11(){
 if(['reports','quality','earnings','costs','finance'].includes(page)){
 const peaks=hours(history7())
 if(!peaks.length)return ''
 return '<details class=panel11><summary>'+T('أكثر ساعة حجزًا حسب موعد الطلب','Busiest scheduled hour')+' · <bdi>'+String(peaks[0].hour).padStart(2,'0')+':00</bdi> · '+peaks[0].total+T(' طلب',' orders')+'</summary><small>'+T('حسب السجل للفترة المختارة بتوقيت القاهرة، بما فيه الطلبات الملغاة.','Based on visible period in Cairo time, including cancellations.')+'</small>'+peaks.slice(0,5).map(x=>'<article class=row><bdi>'+String(x.hour).padStart(2,'0')+':00</bdi><progress max="'+peaks[0].total+'" value="'+x.total+'"></progress><span>'+x.done+T(' مكتمل',' complete')+' · '+x.canceled+T(' ملغي',' canceled')+' / '+x.total+'</span></article>').join('')+'</details>'
 }
 if(page==='kitchen'){
 const list=merchantList(d.trips)
 if(list.length)return '<details class=panel11 open><summary>'+T('إجمالي المطلوب تجهيزه','Total units to prepare')+' · '+list.reduce((n,x)=>n+x.qty,0)+'</summary>'+list.map(x=>'<article class=row><span>'+E(x.name)+'</span><b class=push>× '+x.qty+'</b></article>').join('')+'</details>'
 }
 if(page==='dispatch'){
 const gaps=d.trips.filter(j=>j.state===1&&!expired7(j)&&!d.shifts.some(s=>sameArea(s.src,j.src)&&sameArea(s.dest,j.dest)&&j.vehicles.includes(s.vehicle)&&s.start_at<=Math.max(d.serverTime,j.scheduled)&&s.end_at>Math.max(d.serverTime,j.scheduled)))
 if(gaps.length)return '<details class=panel11 open><summary>'+T('خطوط بدون وردية مطابقة','No matching shift')+' · '+gaps.length+'</summary>'+gaps.map(j=>'<article class=row>'+ref7(j)+'<b>'+way7(j)+'</b><span>'+E(j.vehicles.join(' / '))+'</span><small>'+fmt(j.scheduled)+'</small></article>').join('')+'</details>'
 }
 if(page==='messages'&&d.trips.some(open7))return '<div class="panel11 row"><label>'+T('بحث في المحادثة المفتوحة','Find in this conversation')+'<input type=search id=threadSearch11></label><output id=threadCount11 aria-live=polite></output></div>'
 return ''
}
function bind11(){
 if($('threadSearch11')&&$('chat7')){
 const find=()=>{
 const term=areaKey($('threadSearch11').value)
 let count=0
 for(const bubble of $('chat7').querySelectorAll('.bubble7')){
 const hit=!term||areaKey(bubble.textContent).includes(term)
 bubble.hidden=!hit
 if(hit)count++
 }
 $('threadCount11').textContent=String(count)
 }
 $('threadSearch11').oninput=find
 new MutationObserver(find).observe($('chat7'),{childList:true})
 find()
 }
 if(role==='captain')for(const f of document.querySelectorAll('form[data-op=bid]')){
 const j=d.trips.find(j=>j.id===f.dataset.id)
 if(!Number.isFinite(j?.rate))continue
 const out=document.createElement('small')
 f.querySelector('button[type=submit]').before(out)
 function update(){
 const fare=+f.elements.fare.value
 const fee=fee8(fare,j.rate)/100
 out.textContent=f.elements.fare.validity.valid?T('العمولة ','Fee ')+moneyText(fee)+' · '+T('بعد العمولة وقبل المصروفات ','After fee before expenses ')+moneyText(fare-fee):''
 }
 f.elements.fare.addEventListener('input',update);update()
 }
}
document.addEventListener('click',e=>{
 const id=e.target.dataset.back11
 if(!id)return
 const shift=d.shifts.find(s=>s.id===id),f=document.querySelector('form[data-op=shift]')
 if(!shift||!f)return
 f.elements.src.value=shift.dest;f.elements.dest.value=shift.src;f.elements.vehicle.value=shift.vehicle
 f.elements.back.checked=true
 f.elements.start.value='';f.elements.end.value=''
 f.elements.start.focus();f.scrollIntoView({block:'center'})
 say(T('حدد توقيت الرجوع ثم احفظ','Set return times and save'))
})

function jump11(){
 const target=document.getElementById(location.hash.slice(1))
 if(!target)return
 if(target.id==='prefs11')target.open=true
 if(target.id.startsWith('sku11-')){
  if(target.hidden)document.querySelector('.filters11 button')?.click()
  const form=target.querySelector('details')
  if(form)form.open=true
 }
 if(target.id.startsWith('trip-')&&target.hidden)document.querySelector('.filters11 button')?.click()
 if(target.id==='prefs11'||target.id.startsWith('sku11-'))target.scrollIntoView({block:'start'})
}
window.addEventListener('hashchange',jump11)

import {plan,compareServices} from './plan.js'
function comparison13(){
 return compareServices(history7(),days7()?history7(1):null,role)
}
function byService12(){
 const data=comparison13()
 if(!data.length)return ''
 const pct=v=>v===null?'—':v.toFixed(1)+'%'
 const signed=v=>v>0?'+':''
 const prev=days7()?range(days7(),d.serverTime,1):null
 return '<details class=panel11 open><summary>'+T('تفاصيل كل خدمة','Service breakdown')+' · '+cash7()+'</summary>'+
 (prev?'<p>'+T('المقارنة مع الفترة السابقة','Compared with prior period')+' <bdi>'+prev.first+' – '+prev.last+'</bdi></p>':'')+
 '<div class=cards12>'+data.map(({kind,now:s,prev:p,delta,points})=>{
 const closed=s.count+s.lost
 return '<article><div class=row><b>'+E(services[kind])+'</b><strong class=push>'+moneyText(s.total/100)+'</strong></div><p>'+T('متوسط المكتمل','Average completed')+' · '+(s.count?moneyText(s.average/100):'—')+'</p><small>'+T('مكتمل','Done')+' '+s.count+' · '+T('ملغي','Cancelled')+' '+s.lost+' · '+T('مفتوح','Open')+' '+s.open+'</small>'+
 (closed?'<progress max="'+closed+'" value="'+s.count+'" aria-label="'+T('نسبة الإكمال','Completion')+'"></progress><small>'+T('إكمال','Completed')+' <bdi>'+pct(100-s.cancel)+'</bdi> · '+T('إلغاء','Cancelled')+' <bdi>'+pct(s.cancel)+'</bdi></small>':'<p>'+T('لا طلبات مغلقة','No closed orders')+'</p>')+
 (p?'<div class=compare13>'+T('القيمة السابقة','Prior value')+' '+moneyText(p.total/100)+'<br>'+T('فرق القيمة','Value change')+' <bdi>'+signed(delta)+moneyText(delta/100)+'</bdi><br>'+T('تغيّر الإلغاء','Cancellation change')+' <bdi>'+(points===null?'—':signed(points)+points.toFixed(1)+T(' نقطة مئوية',' pp'))+'</bdi></div>':'')+'</article>'
 }).join('')+'</div></details>'
}
function scenario12(){
 const input=(n,l,v=0)=>field(n,l,'','number','required min=0 max=1000000 step='+(n==='extra12'?1:0.01),v)
 return '<details class=panel11 id=plan12><summary>'+T('خطّة الربح ونقطة التعادل','Profit and break-even planner')+'</summary><p>'+T('محاكاة للفترة المختارة بالجنيه. استخدم متوسط دخل الطلب بعد العمولة. التكلفة الإضافية تخص الطلبات الجديدة فقط. القيم لا تُسجّل كإيراد.','Simulation for this period in EGP using average income after fees. Extra costs apply only to new orders. No revenue is posted.')+'</p>'+
 input('extra12',T('طلبات مكتملة إضافية','Additional completed orders'),10)+input('unit12',T('تكلفة كل طلب إضافي','Cost per extra order'))+
 (role==='admin'?input('plans12',T('دخل الاشتراكات المتوقع','Expected subscriptions'))+input('ads12',T('دخل الترويج المتوقع','Expected promotion revenue')):'')+
 input('target12',T('صافي الربح المستهدف','Target net profit'))+'<div aria-live=polite id=result12></div></details>'
}
function estimate12(x){
 const read=n=>Math.round(100*Number($('rates7').querySelector('[name='+n+']')?.value||0))
 const p=plan(x,read('extra12')/100,read('unit12'),read('plans12')+read('ads12'),read('target12'))
 const cash=v=>v===null?'—':moneyText(v/100)
 $('result12').innerHTML=stats([[T('هامش الطلب الإضافي','Extra order margin'),cash(p.contribution)],[T('الصافي المتوقع','Projected net'),cash(p.net)],[T('إضافي للتعادل','Extra to break even'),p.zero??'—'],[T('إضافي للهدف','Extra to reach target'),p.goal??'—']])+'<small>'+T('الأعداد المطلوبة محسوبة من الوضع الحالي قبل إضافة الطلبات الافتراضية.','Required counts start from the current period before hypothetical orders.')+'</small>'+(!x.n?'<p>'+T('محتاج طلب مكتمل لتقدير الهامش.','Complete an order to estimate margin.')+'</p>':p.contribution<=0?'<p>'+T('زيادة الطلبات بالهامش ده مش هتزود الربح.','More orders at this margin cannot increase profit.')+'</p>':'')
}

function key14(){return 'draft14:'+JSON.stringify([viewerScope,u.id,role,!!u.preview,kind])}
function capture14(f){
 const fields=[...f.querySelectorAll('input,select')].filter(e=>e.name&&!['password','file','hidden'].includes(e.type)).map(e=>[e.name,e.value,e.checked])
 return {at:Date.now(),url:location.href,fields,sizes:['stops','items','moreTimes'].map(id=>$(id)?.children.length||0)}
}
function setup14(f){
 const key=key14(),read=k=>{
  try{const x=JSON.parse(sessionStorage.getItem(k));if(x&&Date.now()-x.at<3600000)return x}catch{}
  sessionStorage.removeItem(k)
 }
 const restore=x=>{
  const fields=new Map()
  for(const [name,value,checked] of x.fields){
   if(!fields.has(name))fields.set(name,[])
   fields.get(name).push({value,checked})
  }
  if(['shop','forUser'].some(n=>fields.get(n)?.[0].value&&![...f.elements[n].options].some(o=>o.value===fields.get(n)[0].value)))return say(T('المحل أو العميل غير متاح','Shop or customer unavailable'))
  const unavailable=x.fields.some(([n,v])=>n.startsWith('qty_')&&Number(v)>0&&!f.elements[n])
  if(unavailable)return say(T('منتج في المسودة بقى غير متاح. راجع السلة.','An item is unavailable. Review your basket.'))
  if(kind===3){f.elements.shop.value=fields.get('shop')[0].value;shopState(f)}
  for(const [i,id] of ['stops','items','moreTimes'].entries()){
   if(!$(id))continue
   $(id).replaceChildren()
   for(let n=0;n<x.sizes[i];n++)append(id,[5,11,6][i],i===0?stopHtml():i===1?packages():date('time','موعد إضافي',true))
  }
  for(const e of f.querySelectorAll('input,select')){
   const list=fields.get(e.name)
   if(['checkbox','radio'].includes(e.type))e.checked=!!list?.find(x=>x.value===e.value)?.checked
   else if(list?.length)e.value=list.shift().value
   else if(e.name.startsWith('qty_'))e.value='0'
  }
  summary()
  say(T('راجع المواعيد والأسعار قبل الإرسال','Check dates and prices before sending'))
 }
 sessionStorage.removeItem(key+'-lang')

 const panel=document.createElement('div')
 panel.className='panel11 draft14';f.before(panel)
 const paint=()=>{
  const x=read(key)
  panel.innerHTML='<div class=row><button type=button class=small id=save14>'+T('حفظ مسودة','Save draft')+'</button>'+(x?'<button type=button class=small id=load14>'+T('استرجاع','Restore')+'</button><button type=button class=ghost id=erase14>'+T('حذف المسودة','Delete draft')+'</button>':'')+'</div><small role=status>'+(x?fmt(x.at)+' · ':'')+T('مسودة واحدة للخدمة في التبويب ده لمدة ساعة. الحفظ يستبدل السابقة.','One draft per service in this tab for one hour. Saving replaces the previous draft.')+'</small>'
  $('save14').onclick=()=>{sessionStorage.setItem(key,JSON.stringify(capture14(f)));paint();say(T('اتحفظت المسودة','Draft saved'))}
  if(x){
   $('load14').onclick=()=>{const saved=read(key);if(!saved)return paint();if(confirm(T('استبدال بيانات النموذج بالمسودة؟','Replace current fields with the saved draft?')))restore(saved)}
   $('erase14').onclick=()=>{sessionStorage.removeItem(key);paint()}
  }
 }
 paint()
}
function review14(b,f){
 const n=b.times.length+Number(!!b.returnAt),discount=b.quotedDiscount||0
 const goods=b.items.reduce((v,p)=>v+p.qty*(p.price||0),0)-discount
 const line=(label,val)=>'<div><small>'+label+'</small><bdi data-original>'+E(String(val))+'</bdi></div>'
 const stops=[{area:b.src,detail:b.from},...b.stops,{area:b.dest,detail:b.to}]
 const dlg=document.createElement('dialog')
 dlg.className='review14';dlg.setAttribute('aria-labelledby','heading14')
 dlg.innerHTML='<h2 id=heading14>'+T('مراجعة الطلب','Review order')+'</h2><section>'+
 line(T('الخدمة','Service'),english?['Ride','Parcel','Cargo','Store'][kind]:services[kind])+
 (b.forUser?line(T('العميل','Customer'),f.elements.forUser.selectedOptions[0].text):'')+
 (kind===3?line(T('المحل','Shop'),f.elements.shop.selectedOptions[0].text):'')+
 stops.map((x,i)=>line(i===0?T('من','From'):i===stops.length-1?T('إلى','To'):T('محطة ','Stop ')+i,x.area+' · '+x.detail)).join('')+
 line(T('المركبات','Vehicles'),b.vehicles.map(v=>translate(v)).join(' / '))+
 (kind===0?line(T('الركاب','Passengers'),b.seats):'')+
 b.items.map(p=>line(kind===3?E(mealName(d.products.find(x=>x.id===p.id))):E(p.name),'× '+p.qty+(p.price!=null?' · '+moneyText(p.price*p.qty):' · '+p.weight+T(' كجم',' kg')))).join('')+
 line(T('المواعيد بتوقيت القاهرة','Cairo times'),b.times.map(t=>t?fmt(t):T('الآن','Now')).join(' • '))+
 (b.returnAt?line(T('الرجوع','Return'),fmt(b.returnAt)):'')+
 (b.note?line(T('ملاحظات','Notes'),b.note):'')+
 (b.secure?line(T('التحقق','Verification'),T('رمز استلام ورمز تسليم','Pickup and delivery codes')):'')+
 line(T('الدفع','Payment'),b.payment==='cash'?T('كاش','Cash'):b.payment==='credit'?T('رصيد مشوار','Meshwaar credit'):b.payment==='vodafone'?T('فودافون كاش','Vodafone Cash'):'InstaPay')+
 (b.pricing==='person'?line(T('سعر الفرد × العدد','Unit × riders'),fare27(b)):'')+
 line(T('أجرة الطلب','Fare per order'),moneyText(b.fare))+
 (discount?line(T('خصم الطلب','Discount per order'),moneyText(discount)):'')+
 line(T('عدد الطلبات المنفصلة','Separate orders'),n)+
 '<strong>'+T('الإجمالي المقترح','Proposed total')+' · '+moneyText((goods+b.fare)*n)+'</strong></section><p>'+T('الأجرة النهائية حسب العرض اللي تختاره.','Final fare depends on the offer you accept.')+'</p><footer class=row><button id=edit14 type=button class=ghost autofocus>'+T('تعديل','Edit')+'</button><button id=send14 type=button class=primary>'+T('تأكيد وإرسال','Confirm and send')+'</button></footer>'
 if(b.payment==='credit'){
  const box=document.createElement('label')
  box.className='choice'
  box.innerHTML='<input type=checkbox>'+T('أوافق على خصم قيمة كل طلب عند اكتماله من رصيد مشوار فقط، بحد أقصى للطلب ','I authorize a deduction from my Meshwaar credit at completion, capped per order at ')+moneyText(goods+b.fare)+T('. عند نقص الرصيد لن يتم الخصم وسأدفع يدويًا عبر InstaPay.',' If insufficient, pay manually by InstaPay.')
  const send=dlg.querySelector('#send14')
  send.disabled=true
  box.firstChild.onchange=()=>send.disabled=!box.firstChild.checked
  send.closest('footer').before(box)
 }
 document.body.append(dlg)
 return new Promise(resolve=>{
  dlg.onclose=()=>{dlg.remove();resolve(dlg.returnValue==='send')}
  $('edit14').onclick=()=>dlg.close()
  $('send14').onclick=()=>dlg.close('send')
  dlg.showModal()
 })
}

function wallet15(){
 const {entries,points,subscriptions,month}=d.wallet
 const admin=role==='admin'
 const name=id=>E(d.users?.find(x=>x.id===id)?.name||id)
 const total=items=>moneyText(items.reduce((a,x)=>a+x.net,0)/100)
 const members=subscriptions.filter(x=>x.month===month)
 const pending=entries.filter(x=>!x.receipt&&x.net!=null)
 const settled=entries.filter(x=>x.receipt)
 const unknown=entries.filter(x=>x.net==null)
 const ref=()=>field('reference',T('مرجع السداد الخارجي','External receipt reference'),'','text','required minlength=3 maxlength=80')
 const clients=admin?d.users.filter(x=>x.active&&!x.application&&x.role!=='admin'&&!members.some(m=>m.uid===x.id)):[]
 const plan=admin?(clients.length?form('subscribe',select('member',T('الحساب','Member'),[['',T('اختر حسابًا','Select account')],...clients.map(x=>[x.id,x.name+' · '+x.login])])+num('amount',T('الاشتراك المدفوع بالجنيه','Paid amount in EGP'),1,1000000)+ref(),T('تسجيل اشتراك مدفوع','Record paid membership')):'')+stats([[T('أعضاء الشهر','Members'),members.length],[T('اشتراكات مسجلة','Paid plans'),moneyText(members.reduce((a,x)=>a+x.amount,0))]]):
 stats([[T('نقاط متاحة','Available points'),points],[T('عضوية الشهر','Membership'),members.length?T('نشطة','Active'):T('غير نشطة','Inactive')]])+
 '<p>'+T('كل طلب مكتمل بنقطة. استبدل ١٠ نقاط بعضوية حتى آخر الشهر أو تواصل مع الإدارة للتفعيل اليدوي.','Earn one point per completion. Redeem 10 for membership until month end or contact support for manual activation.')+'</p>'+
 (!members.length&&points>=10?form('subscribe','<input type=hidden name=redeem value=yes>',T('استبدال ١٠ نقاط','Redeem 10 points')):link('/support',T('الدعم','Support'),'btn small'))
 const rows=items=>items.map(x=>'<article class=pay15>'+(x.cash&&x.side==='captain'?'<p class=tip>'+T('كاش · لا تدفع للكابتن مرة ثانية. المطلوب توريده بعد استلام الكاش ','Cash · do not pay twice. Driver remits after collection ')+moneyText(x.remit/100)+'</p>':'')+'<b>'+T(x.side==='captain'?'أجرة سائق':'قيمة سلع',x.side==='captain'?'Driver fare':'Merchant goods')+' · '+(admin?name(x.uid):'')+'</b> '+link('/orders#trip-'+x.trip,'#'+x.trip.slice(0,8))+'<p>'+fmt(x.ts)+' · '+moneyText(x.gross/100)+' − '+(x.cut==null?'—':moneyText(x.cut/100))+' = <strong>'+(x.net==null?'—':moneyText(x.net/100))+'</strong></p>'+
 (x.receipt?'<small>'+fmt(x.receipt.ts)+' · '+E(x.receipt.reference)+'</small>':admin&&x.net>0?'<details><summary>'+T('تسجيل تسوية','Record settlement')+'</summary>'+form('settle','<input type=hidden name=trip value="'+E(x.trip)+'"><input type=hidden name=side value="'+x.side+'"><input type=hidden name=net value="'+x.net+'">'+ref(),T('تأكيد السداد الخارجي','Confirm external payment'))+'</details>':'')+'</article>').join('')
 const group=(label,items,open=false)=>items.length?'<details class=panel11 '+(open?'open':'')+'><summary>'+label+' · '+items.length+'</summary>'+rows(items)+'</details>':''
 return (role==='customer'?'<section class=deep><h2>'+T('رصيد مشوار · ','Meshwaar credit · ')+moneyText((d.credit||0)/100)+'</h2>'+link('/payments',T('المدفوعات وحركة الرصيد','Payments and activity'),'btn')+'</section>':'')+'<div class=columns><section class=stack><div class="panel11 plus15"><h2>Meshwaar Plus · '+month+'</h2><p>'+T('أولوية في الدعم بعد الحالات العاجلة حتى نهاية الشهر بتوقيت القاهرة. لا تجديد تلقائي.','Priority support after emergencies through the end of the Cairo calendar month. No auto-renewal.')+'</p>'+plan+'</div><details class=panel11><summary>'+T('سجل العضوية','Membership history')+'</summary>'+subscriptions.sort((a,b)=>b.ts-a.ts).map(m=>'<p>'+m.month+' · '+(admin?name(m.uid)+' · ':'')+(m.points?m.points+T(' نقطة',' points'):moneyText(m.amount)+' · '+E(m.reference))+'</p>').join('')+'</details></section>'+
 '<section class=stack><div class=panel11><h2>'+T('محفظة التشغيل','Operations wallet')+'</h2><p>'+T('دفتر داخلي فقط. لا يحوّل أموالًا. سجّل التسوية بعد التحقق من السداد خارج الموقع. لا تكرر تسجيل الاشتراك في دفتر الإيرادات.','Internal records only. No transfers. Confirm external payment before settlement. Do not log subscriptions twice.')+'</p>'+
 (role==='customer'?link('/reports',T('تفاصيل الإنفاق','Spending report'),'btn small'):stats([[T('بانتظار التسوية','Pending'),total(pending)],[T('تمت تسويته','Settled'),total(settled)]])+'<small>'+T('الأجرة بعد عمولة الحجز والسلع بعد الخصم. الأجرة غير محددة العمولة مستبعدة.','Fare after booked commission and discounted goods. Missing fare rates excluded.')+'</small>')+'</div>'+group(T('بانتظار التسوية','Pending'),pending,true)+group(T('سجل التسويات','Settled'),settled)+group(T('بدون نسبة مسجلة','Missing rate'),unknown)+'</section></div>'
}

let install15,prior15,busy15=false
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install15=e})
if($('install15')){
 $('install15').textContent=T('تثبيت مشوار','Install Meshwaar')
 $('install15').onclick=async()=>{
  if(install15){const prompt=install15;install15=null;await prompt.prompt();return}
  popup('<h2>'+T('تثبيت مشوار','Install Meshwaar')+'</h2><p>'+T('افتح الموقع في متصفح مستقل. من قائمة المتصفح أو مشاركة على آيفون اختار إضافة للشاشة الرئيسية لو متاحة. الحجز والتتبع محتاجين إنترنت.','Open in your browser. Use the browser menu or Share on iPhone and choose Add to Home Screen if available. Booking and tracking require internet.')+'</p>')
 }
}
function alertKey15(){return 'alerts15/'+viewerScope+'/'+u.id}
function alertOption15(){
 return '<div class=panel11><button type=button class=small data-alert-pref>'+T('تنبيهات الجهاز','Device alerts')+' · '+(localStorage.getItem(alertKey15())?T('إيقاف','Disable'):T('تفعيل','Enable'))+'</button><p>'+T('تنبيهات أثناء فتح الموقع وPush عند دعم الجهاز خلال جلسة الدخول. بدون عناوين أو محتوى الرسائل.','Push on supported devices during this session. No addresses or message content.')+'</p></div>'
}
document.addEventListener('click',async e=>{
 if(!e.target.matches('[data-alert-pref]'))return
 const k=alertKey15()
 try{
 if(localStorage.getItem(k)){
  if(!u.preview){await api('pushOff',{});const r=await navigator.serviceWorker.getRegistration();await (await r?.pushManager?.getSubscription())?.unsubscribe()}
  localStorage.removeItem(k)
 }
 else{
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!await navigator.serviceWorker.getRegistration())return say(T('تنبيهات الجهاز غير متاحة هنا','Device notifications unavailable'))
  if(await Notification.requestPermission()!=='granted')return say(T('الإذن غير متاح','Permission unavailable'))
  if(!u.preview&&'PushManager' in window){
   const {key}=await api('pushKey',{})
   const reg=await navigator.serviceWorker.ready
   const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
   await api('pushOn',{sub:sub.toJSON()})
   localStorage.setItem(k,'push')
  }else localStorage.setItem(k,'1')
 }
 }catch(err){say(err.message);return}
 document.querySelectorAll('[data-alert-pref]').forEach(btn=>btn.closest('.panel11').outerHTML=alertOption15())
})
async function pulse15(){
 if(!d?.trips||busy15||!u||u.renew||u.application||!navigator.onLine||document.hidden&&!localStorage.getItem(alertKey15()))return
 busy15=true
 try{
  const v=await api('pulse',{})
  if($('ops15')&&v.control){
   const c=v.control
   $('kpis10').innerHTML=stats([[T('جارية','Active'),c.moving],[T('بدون عرض بعد ١٠ د','Waiting 10 min'),c.stalled],[T('سائقون في وردية','On shift'),c.drivers],[T('بلاغات مفتوحة','Open tickets'),v.tickets]])

   const active=v.tasks.filter(t=>t.state<5)
   const late=t=>t.state===1&&!+t.bids&&v.ts-Math.max(+t.updated,+t.scheduled)>600000
   $('ops15').innerHTML=link('/support?urgent=1',T('بلاغات عاجلة','Urgent reports')+' · '+c.urgent,'btn small')+'<b>'+T('آخر ١٠٠ تحديث • دعم مفتوح ','Latest 100 updates • open tickets ')+v.tickets+'</b>'+active.sort((a,b)=>Number(late(b))-Number(late(a))||a.scheduled-b.scheduled).map(t=>'<a class="'+(late(t)?'late15':'')+'" href="/orders#trip-'+E(t.id)+'"><bdi>#'+E(t.id.slice(0,7))+'</bdi> '+E(services[t.kind])+' · '+E(states[t.state])+'<small>'+fmt(t.scheduled)+(late(t)?T(' · متأخر',' · overdue'):'')+'</small></a>').join('')
   $('watch10').textContent=new Date().toLocaleTimeString()
  }
  if(prior15){
   const last=new Map(prior15.tasks.map(t=>[t.id,t]))
   const change=v.tasks.some(t=>!last.has(t.id)||last.get(t.id).state!==t.state||last.get(t.id).bids!==t.bids||last.get(t.id).updated!==t.updated)
   const msg=v.joins>prior15.joins?T('طلب انضمام جديد في الحسابات','New application'):v.chat&&v.chat!==prior15.chat?T('تحديث في المحادثة','Chat update'):v.tickets!==prior15.tickets?T('تحديث في الدعم','Support update'):v.invites>prior15.invites?T('دعوة تشغيل جديدة','New dispatch invitation'):change?T('تحديث للطلبات أو العروض','Orders or offers updated'):''
   if(msg){
    const bell=document.querySelector('.noticeBtn');if(bell){bell.classList.add('hasNotice');bell.dataset.count='•'}
    if(!document.hidden)say(msg)
    if(localStorage.getItem(alertKey15())==='1'&&window.Notification?.permission==='granted'){
     const reg=await navigator.serviceWorker.getRegistration()
     reg?.showNotification('Meshwaar',{body:msg,tag:'meshwaar-activity',icon:'/icon192.png'}).catch(()=>{})
    }
   }
  }
  prior15=v
 }catch{if($('watch10'))$('watch10').textContent=T('تعذر التحديث','Refresh failed')}
 finally{busy15=false}
}
setInterval(pulse15,9000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse15()})

function access16(){
 return '<details class=panel11><summary>'+T('صلاحيات مساعدي الإدارة','Assistant permissions')+'</summary>'+link('/desk',T('رابط دخول المساعد','Assistant sign-in'))+'<p>'+T('أنشئ حساب مساعد من نوع الحساب، ثم حدد صلاحياته هنا. اختار كل إذن بشكل مستقل. الصلاحيات المالية وتفويض المساعدين للمالك فقط.','Create an assistant first, then assign permissions. Only the owner manages payments and staff access.')+'</p>'+d.users.filter(x=>x.role==='assistant').map(x=>{
 const rights=d.assistants[x.id]||{}
 const staffOptions={support:T('الدعم والرد','Support'),operations:T('متابعة التشغيل فقط','View operations'),approve:T('قبول طلب وإصدار حساب','Approve applications'),reject:T('رفض وحذف طلب','Reject applications'),photos:T('صور طلبات الانضمام','Application photos'),create:T('إنشاء حساب مستقل','Create accounts')}
 const people=d.users.filter(z=>['customer','captain','merchant'].includes(z.role))
 const check=(key,label,id,on)=>'<label class=choice><input type=checkbox name="'+key+'" value="'+E(id)+'" '+(on?'checked':'')+'>'+E(label)+'</label>'
 return form('access','<h3>'+E(x.name)+'</h3><input type=hidden name=person value="'+E(x.id)+'">'+Object.entries(staffOptions).map(([k,v])=>check(k,v,'on',rights[k])).join('')+['photoIds'].map(k=>'<details><summary>'+ (T('الصورة الشخصية والبطاقة لأشخاص محددين','Selected profile and ID photos'))+' · '+(rights[k]?.length||0)+'</summary>'+people.map(z=>check(k,z.name+' · '+(z.email||z.login),z.id,rights[k]?.includes(z.id))).join('')+'</details>').join(''),T('حفظ الصلاحيات','Save permissions'))

 }).join('')+'</details>'
}
function desk16(w){
 return '<section class=stack><div class=focus11><h2>'+T('مكتب المساعد','Assistant desk')+'</h2>'+E(u.name)+' · '+(Object.values(w.rights).some(v=>v===true||Array.isArray(v)&&v.length)?T('الصلاحيات المفعلة فقط','Assigned permissions only'):T('بانتظار تفعيل الصلاحيات من المالك','Waiting for owner permissions'))+'</div>'+
 staff25(w)+(w.rights.support?wrap7(T('تذاكر مفتوحة','Open tickets')+' · '+w.tickets.length,w.tickets.map(x=>'<article class=panel11><p data-original>'+E(x.body)+'</p>'+form('answer',field('answer',T('الرد','Reply'),'','text','required minlength=2 maxlength=500'),T('إرسال','Send'),x.id)+'</article>').join('')):'')+
 (w.rights.operations?wrap7(T('التشغيل','Operations'),w.jobs.map(x=>'<p>'+E(services[x.kind])+' · '+E(states[x.state])+' · '+fmt(x.scheduled)+'</p>').join('')):'')+'</section>'
}
function brief16(){
 const n=d.trips.filter(j=>j.state===1&&!j.offers.length&&d.serverTime-Math.max(j.updated,j.scheduled)>600000).length
 return '<section class=panel11><h2>'+T('مساعد الإدارة • أولويات اليوم','Admin assistant • Priorities')+'</h2>'+[[urgentCount(),'/support?urgent=1',T('بلاغ عاجل','Urgent')],[n,'/dispatch',T('طلبات متأخرة','Overdue')],[d.requests.length,'/users',T('طلبات انضمام','Join requests')]].map(([v,path,t])=>link(path,t+' · '+v,'btn small')).join(' ')+link('/payments',T('مراجعة الدفعات','Review payments'),'btn small')+'</section>'
 function urgentCount(){return d.tickets.filter(urgent).length}
}
function payments16(){
 if(u.preview)return empty(T('الدفع غير متاح في التجربة','Payments are disabled in demo mode'))
 const admin=role==='admin',rows=d.payments.rows,paid=r=>r.lines.filter(x=>x.status==='paid').reduce((s,x)=>s+x.amount,0)
 const pending=r=>r.lines.some(x=>x.status==='pending')
 rows.sort((a,b)=>Number(pending(b))-Number(pending(a)))
 const show=r=>{
 const balance=r.due-paid(r)
 const ask=r.payment!=='cash'&&!admin&&balance>0&&!pending(r)
 return '<article class="panel11 bill16" id="bill-'+E(r.id)+'"><div class=row>'+link('/orders#trip-'+r.id,'#'+E(r.id.slice(0,8)))+'<b>'+E(services[r.kind])+'</b><small>'+fmt(r.updated)+'</small></div><p>'+T('الإجمالي','Total')+' '+moneyText(r.due/100)+' · '+T('المتبقي حسب الدفتر','Ledger balance')+' <b>'+moneyText(balance/100)+'</b></p>'+
 (r.payment==='credit'?'<p>'+T('رصيد مشوار','Meshwaar credit')+(balance>0&&!r.lines.length?T(' · الرصيد لم يكفِ، لم يخصم شيء. ادفع يدويًا.',' · Insufficient credit. Nothing deducted. Pay manually.'):'')+'</p>':'')+
 (r.payment==='cash'?'<p>'+T('كاش للكابتن · التأكيد بعد الاستلام','Cash to driver · confirmed on receipt')+'</p>':'')+
 (r.payment==='vodafone'?'<p>'+T('فودافون كاش • رقم الاستلام المسجّل للطلب','Vodafone Cash • Order recipient')+' <bdi>'+E(r.walletNumber||'')+'</bdi></p>':'')+
 (ask?'<details class=pay27><summary>'+(r.payment==='vodafone'?T('تسجيل تحويل فودافون كاش','Record Vodafone Cash transfer'):T('الدفع عبر InstaPay • كامل أو جزء','InstaPay • Full or partial'))+'</summary><p>'+T('لو دفعت للسائق أو المتجر ما تدفعش تاني. راجع المستلم والمبلغ في التطبيق. اكتب رقم العملية بعد التحويل للمراجعة.','Do not pay again if you paid directly. Check recipient and amount in your app. Submit your transfer reference for review.')+'</p>'+(r.payment==='vodafone'?'':'<bdi>moustafafathalla_@instapay</bdi> <a class="btn primary" target="_blank" rel="noopener noreferrer" href="https://ipn.eg/S/moustafafathalla_/instapay/1Boao2">'+T('فتح InstaPay','Open InstaPay')+'</a>')+form('claim','<input type=hidden name=trip value="'+r.id+'">'+field('amount',T('المبلغ المحوّل بالجنيه','Transferred EGP'),'','number','required min=0.01 step=0.01 max="'+balance/100+'"',balance/100)+field('reference',T('رقم العملية فقط بدون رمز سري','Transaction reference only, no PIN'),'','text','required minlength=6 maxlength=64'),T('إرسال للمراجعة','Submit for review'))+'</details>':'')+
 r.lines.map(x=>'<section class=pay15><b>'+moneyText(x.amount/100)+'</b> · <bdi>'+E(x.reference)+'</bdi> · '+fmt(x.ts)+'<p>'+({pending:T('قيد المراجعة','Pending review'),paid:T('تم الاعتماد','Approved'),rejected:T('مرفوض','Rejected')})[x.status]+' '+E(x.reason||'')+'</p>'+
 (x.status==='paid'?'<small>'+T('إيصال','Receipt')+' '+E(x.id)+' · '+fmt(x.reviewed)+'</small><button type=button class=small data-print16>'+T('طباعة / PDF','Print / PDF')+'</button>':'')+
 (admin&&x.status==='pending'?form('verify','<input type=hidden name=trip value="'+r.id+'"><input type=hidden name=line value="'+x.id+'">'+select('decision',T('القرار','Decision'),[['','—'],['approve',T('اعتماد','Approve')],['reject',T('رفض','Reject')]])+'<label class=choice><input name=checked type=checkbox>'+T('طابقت التحويل في حساب الاستلام','Confirmed in receiving account')+'</label>'+field('reason',T('سبب الرفض عند الرفض','Reason if rejected')),T('حفظ القرار','Save decision')):'')+'</section>').join('')+'</article>'
 }
 const clients=admin?d.users.filter(x=>x.role==='customer'&&x.active&&!x.application):[]
 const grant=admin&&clients.length?'<details class=panel11><summary>'+T('منح رصيد ترويجي','Grant promotional credit')+'</summary>'+form('grantCredit',select('person',T('العميل','Customer'),[['','—'],...clients.map(x=>[x.id,x.name+' · '+x.login])])+num('amount',T('الرصيد بالجنيه','Credit EGP'),10,5000)+field('reference',T('مرجع فريد مثل GIFT-1001','Unique ID e.g. GIFT-1001'),'','text','required pattern="[A-Za-z0-9_\\-]{6,40}"')+'<label class=choice><input type=checkbox required name=checked>'+T('رصيد داخلي تتحمله المنصة ولا يُسحب نقدًا','Platform-funded noncash credit')+'</label>',T('منح الرصيد','Grant credit'))+'</details>':''
 const log='<details class=panel11><summary>'+T('حركة الرصيد','Credit history')+' · '+d.journal.length+'</summary>'+d.journal.map(x=>'<p>'+fmt(x.ts)+' · '+(admin?E(d.users.find(y=>y.id===x.uid)?.login||'')+' · ':'')+E(x.ref)+' · <bdi>'+moneyText(x.delta/100)+'</bdi> · '+T('الرصيد ','Balance ')+moneyText(x.balance/100)+(x.trip?' '+link('/orders#trip-'+x.trip,'#'+x.trip.slice(0,8)):'')+'</p>').join('')+'</details>'
 const top='<section class="deep stack"><h2>'+(admin?T('مراجعة التحصيل','Collection review'):T('رصيد مشوار · ','Meshwaar credit · ')+moneyText(d.credit/100))+'</h2><p>'+T('متبقي على الطلبات المكتملة، يشمل المعلّق للمراجعة','Outstanding on completed orders, including pending')+'</p><strong>'+moneyText(rows.reduce((n,r)=>n+r.due-paid(r),0)/100)+'</strong></section>'
 const config=admin?'<details class=panel11><summary>'+T('فودافون كاش • إعداد الاستلام','Vodafone Cash • Receiving wallet')+'</summary><p>'+E(d.vodafoneNumber||T('غير مفعّل','Disabled'))+'</p>'+form('vodafoneConfig',field('number',T('رقم المحفظة','Wallet number'),'','tel','maxlength=11')+field('confirmNumber',T('أكد الرقم','Repeat number'),'','tel','maxlength=11')+'<label class=choice><input type=checkbox name=disable>'+T('إيقاف للطلبات الجديدة','Disable new orders')+'</label>',T('حفظ','Save'))+'</details>':''
 return top+config+grant+log+stats([[T('عمليات معلقة','Pending'),rows.filter(pending).length],[T('معتمد','Approved'),moneyText(rows.reduce((s,r)=>s+paid(r),0)/100)]])+'<p>'+T('للخدمات المكتملة فقط. الاعتماد يدوي. الكاش يثبته الكابتن.','Completed orders only. Manual verification. Drivers confirm cash.')+'</p><div class=stack>'+(rows.map(show).join('')||T('لا توجد طلبات مكتملة','No completed orders'))+'</div>'
}
document.addEventListener('click',e=>{
 if(!e.target.matches('[data-print16]'))return
 const el=e.target.closest('.pay15'),sheet=document.createElement('section')
 sheet.id='sheet16';sheet.innerHTML='<h1>مشوار | Meshwaar</h1><b>'+E(el.closest('article').id)+'</b>'+el.innerHTML
 document.body.append(sheet);document.body.classList.add('printing16');try{window.print()}finally{sheet.remove();document.body.classList.remove('printing16')}
})
function audit16(){
 const result=backtest(d.trips,d.serverTime)
 const show=(x,unit)=>x.n?x.mae.toFixed(2)+' '+unit+' · n='+x.n:T('بيانات غير كافية','Insufficient history')
 return '<details class=panel11><summary>'+T('اختبار دقة التوقعات','Forecast accuracy')+'</summary><p>'+T('متوسط الخطأ المطلق على السجل المعروض، باستخدام السجلات الأقدم فقط. لا يشمل حسابات التجربة.','Mean absolute error on displayed records using only earlier history. Demo excluded.')+'</p>'+stats([[T('الأجرة','Fare'),show(result.price,T('ج','EGP'))],[T('طلب المنطقة يوميًا','Area demand'),show(result.demand,T('طلب','orders'))]])+'</details>'
}
function gps16(){
 return '<details class=panel11><summary>'+T('اختبار GPS على جهازك','GPS field check')+'</summary><p>'+T('خمس قراءات على الجهاز فقط. لا تُرسل إحداثيات. ابدأ وأنت متوقف في مكان آمن.','Five on-device readings. No coordinates sent. Start while safely parked.')+'</p><button type=button class=small id=probe16>'+T('بدء الاختبار','Start test')+'</button><output role=status id=read16></output></details>'
}
document.addEventListener('click',async e=>{
 if(e.target.id!=='probe16')return
 const btn=e.target,out=$('read16'),samples=[]
 btn.disabled=true
 try{
 for(let i=0;i<5&&btn.isConnected;i++){
 const {coords:c}=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{enableHighAccuracy:true,maximumAge:0,timeout:10000}))
 samples.push(c)
 out.textContent=' '+samples.length+'/5 · ±'+Math.ceil(c.accuracy)+' m'
 if(i<4)await new Promise(ok=>setTimeout(ok,2000))
 }
 if(btn.isConnected)out.textContent+=' · '+T('أكبر انحراف عن البداية ','Max displacement ')+Math.ceil(Math.max(...samples.map(c=>km([samples[0].latitude,samples[0].longitude],[c.latitude,c.longitude])*1000)))+' m'
 }catch{out.textContent=T('تعذر قراءة الموقع. راجع الإذن والإشارة.','Location unavailable. Check permission and signal.')}
 finally{btn.disabled=false}
})

import {predict21} from './demand21.js'
function prediction21(rows,now){
 if(role!=='admin')return ''
 const m=predict21(rows,now)
 return '<details><summary>'+T('تقدير طلب بكرة من سجل الحجوزات','Learned demand forecast')+'</summary><p>'+(m?T('توقع أقرب أيام مشابهة','Nearest days estimate')+' · '+m.value+'<br>'+T('متوسط الخطأ في آخر ٧ أيام','7-day mean absolute error')+' · '+m.error+' '+T('طلب، مقابل تكرار الأسبوع السابق','orders vs weekly baseline')+' '+m.baseline:T('محتاجين سجل ٣٦ يوم سابق على الأقل و٣٠ حجز.','Requires 36 days of history and 30 bookings.'))+'</p></details>'
}
function joinFields(){
 return '<div class="join21 stack"><label>'+T('صورتك الشخصية • اختياري','Profile photo • optional')+'<input id=joinImage type=file accept="image/jpeg,image/png,image/webp"></label><img hidden id=joinPreview alt=""><small>'+T('حتى ٨ ميجا. الصورة للمراجعة وبتتنقل لحسابك بعد القبول. صورة السائق بتظهر للعميل أثناء الرحلة. متبعتش بطاقة هنا.','Up to 8 MB. Reviewed privately then saved to your profile. Driver photos appear during trips. No IDs here.')+'</small>'+field('phone',T('الموبايل • اختياري','Mobile • optional'),'','tel','maxlength=11')+'<label class=showpass><input type=checkbox name=emailNotice>'+T('ابعت لي إشعار القبول بالبريد','Email me on approval')+'</label><label class=showpass><input type=checkbox name=whatsapp>'+T('موافق على إشعار القبول على واتساب','Notify me on WhatsApp')+'</label><small>'+T('الإشعارات حسب توافر الخدمة. طلبك هيوصل للإدارة بمجرد الإرسال.','Notifications depend on availability. Submission goes directly to review.')+'</small></div>'
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='joinImage')return
 const input=e.target,file=input.files[0],img=$('joinPreview')
 img.hidden=true
 if(file)try{const src=await resizePhoto(file,'avatar');if(input.files[0]===file){img.src=src;img.hidden=false}}catch(err){input.value='';say(err.message)}
})
function joinCard(x){
 return '<article class="row join21">'+(x.hasImage?act('joinPhoto',T('عرض الصورة','Photo'),x.id):'')+'<div class=stack><b>'+E(x.name)+' · '+shortRole(x.role)+'</b><bdi>'+E(x.email)+'</bdi><bdi>'+E(x.phone||'')+'</bdi><small>'+new Date(x.created).toLocaleString('ar-EG',{timeZone:'Africa/Cairo'})+(x.emailNotice?' · Email':'')+(x.whatsapp?' · WhatsApp':'')+'</small></div>'+(x.revision?'<p>'+T('بانتظار التعديل','Awaiting changes')+' · '+E(x.revision.note)+'</p>':(x.updated?tag(T('تم التعديل','Updated')):'')+act('approveJoin',T('مراجعة وإنشاء','Review and create'),x.id,'primary small push'))+act('requestNote',x.revision?T('تجديد رابط التعديل','Reissue link'):T('طلب تعديل','Request changes'),x.id)+act('dismissJoin',T('رفض وحذف','Decline and delete'),x.id,'small danger')+'</article>'
}
function integrations21(){
 return '<details class=panel11><summary>n8n · '+(d.eventsEnabled?T('المفتاح مفعّل','Key enabled'):T('غير مفعّل','Off'))+'</summary><p>'+T('المفتاح يسمح بقراءة عناوين إشعارات القبول وتأكيد إرسالها. فعّله بعد تجهيز قنوات الإرسال.','The key reads notification recipients and acknowledges delivery. Configure providers first.')+'</p>'+act('eventsKey',T('إنشاء مفتاح جديد','Rotate key'))+(d.eventsEnabled?act('eventsKey',T('إيقاف ومسح الانتظار','Disable and clear queue'),'off','danger small'):'')+'</details>'
}

function mountLogin24(){
 const host=$('signin24')
 const fixed=page==='admin'?'admin':page==='desk'?'assistant':choice?.[1]||({customer:'customer',store:'merchant',shifts:'captain',address:'customer'})[page]||''
 const options=[['customer',T('عميل','Customer')],['captain',T('سائق','Driver')],['merchant',T('تاجر','Merchant')],['assistant',T('مساعد','Assistant')]]
 if(verifiedOwner||fixed==='admin')options.push(['admin',T('الإدارة','Admin')])
 const title=T('اسم المستخدم أو الإيميل','Username or email')
 function first(selected){
  host.innerHTML='<form class="stack login24" autocomplete=off><label>'+T('تسجيل الدخول بصفة','Sign in as')+'<select name=accountType required '+(fixed?'disabled':'')+'><option value="">'+T('اختار نوع حسابك','Choose an account type')+'</option>'+options.map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')+'</select></label><div class=stack id=identity24></div></form>'
  const f=host.firstElementChild,select=f.elements.accountType
  select.value=selected
  function show(){
   $('identity24').innerHTML=select.value?'<label>'+title+'<input name=login required maxlength=254 dir=auto spellcheck=false autocapitalize=none autocomplete=off data-1p-ignore data-lpignore=true></label><button class=primary type=submit>'+T('متابعة','Continue')+'</button>':''
   const el=f.elements.login
   if(!el)return
   el.value=''
   el.oninput=()=>el.setCustomValidity('')
  }
  show()
  select.onchange=()=>{show();f.elements.login?.focus()}
  f.onsubmit=async e=>{
   e.preventDefault()
   const el=f.elements.login
   if(!el)return
   if(!el.value.trim()){el.setCustomValidity(T('اكتب اسم المستخدم أو الإيميل','Enter your username or email'));el.reportValidity();return}
   const id=el.value.trim(),accountType=select.value,button=f.querySelector('button')
   if(button.disabled)return
   button.disabled=true
   try{
    const result=await api('identity',{login:id,accountType})
    if(result.ownerRecovery&&verifiedOwner&&page==='admin'&&el.isConnected&&id===el.value.trim()){
     host.innerHTML='<h2>'+T('نسيت كلمة السر؟','Forgot password?')+'</h2><p>'+T('تغيير كلمة السر ينهي جلسات الإدارة السابقة.','Reset signs out other admin sessions.')+'</p>'+form('recover','<input type=hidden name=command value="reset password">'+pass('password','الكلمة الجديدة',true)+pass('confirm','تأكيد كلمة المرور',true),T('حفظ كلمة المرور','Save password'))+link('/admin',T('رجوع','Back'),'link')
     host.querySelector('[name=password]').focus()
     return
    }
    if(result.accepted&&el.isConnected&&id===el.value.trim()&&accountType===select.value)second(accountType,id)
   }catch(err){if(el.isConnected&&id===el.value.trim()){el.setCustomValidity(translate(err.message));el.reportValidity()}}
   finally{button.disabled=false}
  }
 }
 function second(type,identity){
  host.innerHTML=form('login','<span>'+E(options.find(x=>x[0]===type)[1])+'</span><label>'+title+'<input name=login readonly autocomplete=off dir=auto></label><label>'+T('كلمة المرور','Password')+'<input name=password required type=password dir=auto maxlength=128 autocomplete=off></label><button type=button id=saved24 class=link><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="12" r="4"/><path d="M10 12H22M20 12v5M16 12v3"/></svg> '+T('استخدام كلمة مرور محفوظة','Use saved password')+'</button><label class=showpass><input type=checkbox data-show>'+T('إظهار كلمة المرور','Show password')+'</label>',T('تسجيل الدخول','Sign in'))+'<button type=button class=link id=back24>'+T('تغيير اسم المستخدم','Change username')+'</button>'
  const f=host.firstElementChild,p=f.elements.password
  p.setAttribute('data-1p-ignore','');p.setAttribute('data-lpignore','true')
  f.dataset.identity=identity;f.dataset.role=type;f.autocomplete='off'
  f.elements.login.value=identity;p.value=''
  $('back24').onclick=()=>{if(!loading){p.value='';first(type);host.querySelector('[name=login]').focus()}}
  $('saved24').onclick=async()=>{
   const err=f.querySelector('.error')
   err.hidden=true;p.type='password';f.querySelector('[data-show]').checked=false
   try{
    if(!window.PasswordCredential||!navigator.credentials?.get)throw Error()
    const cred=await navigator.credentials.get({password:true,mediation:'required'})
    if(!f.isConnected||!cred)return
    if(cred.id.trim().toLowerCase()!==identity.toLowerCase()){
     p.value='';err.hidden=false;err.textContent=T('الحساب المحفوظ مختلف. اختار نفس الاسم أو الإيميل.','Choose the same saved username or email.');return
    }
    p.value=cred.password;p.focus()
   }catch{
    p.focus();err.hidden=false;err.textContent=T('استخدم مدير كلمات السر في متصفحك لنفس الحساب، أو اكتب كلمة السر.','Use your browser password manager for this account or type the password.')
   }
  }
  p.autocomplete='new-password'
  p.addEventListener('input',()=>{if(p.matches(':autofill'))p.value=''})
 }
 first(fixed)
}

function staff25({rights:r,requests=[],people=[]}){
 const join=requests.map(x=>'<article class="panel11 stack"><b>'+E(x.name)+' · '+shortRole(x.role)+'</b><bdi>'+E(x.email||'')+'</bdi><div class=row>'+(x.hasImage?act('joinPhoto',T('عرض الصورة','View photo'),x.id):'')+(r.approve&&!x.waiting?act('staffApprove',T('قبول وإنشاء حساب','Approve'),x.id,'primary small'):'')+(r.reject?act('dismissJoin',T('رفض وحذف','Reject'),x.id,'danger small'):'')+'</div></article>').join('')
 const accounts=people.map(x=>'<details class=panel11><summary>'+E(x.name)+' · '+shortRole(x.role)+' · '+E(x.id.slice(-6))+'</summary>'+(r.photoIds?.includes(x.id)?['avatar','id','idBack'].map((slot,i)=>act('staffImage',[T('الشخصية','Avatar'),T('وجه البطاقة','ID front'),T('ظهر البطاقة','ID back')][i],x.id,'small',slot)).join(''):'')+'</details>').join('')
 return join+accounts+(r.create?'<details class=panel11><summary>'+T('إنشاء حساب جديد','New account')+'</summary>'+form('invite',field('name',T('الاسم','Name'),'','text','required minlength=2')+emailField()+'<select name=role>'+['customer','merchant','captain'].map(k=>'<option value="'+k+'">'+shortRole(k)+'</option>').join('')+'</select>',T('إصدار كلمة جديدة','Issue new password'))+'</details>':'')
}

function fare27(b){return (b.pricing==='person'?b.unitFare+' × '+b.seats+' = ':'')+b.fare+T(' ج',' EGP')}
async function edit27(){
 const [id,code]=location.hash.slice(6).split('.'),key='join/'+id
 try{
  const r=await api('readRevision',{key,code})
  $('app').innerHTML='<section class="authBody application"><h1>'+T('عدّل طلبك','Update application')+'</h1><p class=tip>'+E(r.note)+'</p><p>'+shortRole(r.role)+' · '+T('البريد ونوع الحساب ثابتين.','Email and role are fixed.')+'</p>'+form('apply',nameField+joinFields()+(r.hasImage?'<label class=choice><input type=checkbox name=clearImage>'+T('حذف الصورة السابقة، أو اتركها بدون تغيير','Remove previous photo, otherwise keep it')+'</label>':''),T('إعادة الإرسال للمراجعة','Resubmit'))+'</section>'
  const f=document.querySelector('[data-op=apply]');f.dataset.code=code;f.dataset.key=key
  for(const k of ['name','phone'])f.elements[k].value=r[k]
  for(const k of ['whatsapp','emailNotice'])f.elements[k].checked=!!r[k]
 }catch(e){$('app').innerHTML='<section class=application>'+E(e.message)+'</section>'}
}

async function googleOwner29(){
 const box=$('app')
 const target='https://meshwaar-six.vercel.app/admin'
 if(location.origin!==new URL(target).origin)return box.innerHTML=link(target,T('دخول الإدارة بحساب Google','Sign in with Google'),'btn primary')
 box.innerHTML='<section class="application stack"><h1>'+T('دخول الإدارة','Admin sign-in')+'</h1><p>'+T('اختار حساب Google الخاص بالإدارة. هتكتب كلمة مرور مشوار بعد التحقق.','Choose the owner Google account, then enter your Meshwaar password.')+'</p><div id=google29></div><p role=status id=gStatus></p>'+link('/',T('الرئيسية','Home'),'link')+'</section>'
 const fail=()=>{$('gStatus').textContent=T('تعذّر التحقق. راجع الحساب وأعد المحاولة.','Unable to verify. Check your account and retry.');$('google29').innerHTML=link('/admin',T('حاول تاني','Retry'))}
 try{
  const {client,nonce}=await api('googleStart',{})
  await new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=resolve;s.onerror=reject;document.head.append(s)
  })
  const id=window.google.accounts.id
  id.initialize({client_id:client,nonce,auto_select:false,ux_mode:'popup',callback:async({credential})=>{
   try{await api('googleFinish',{nonce,credential});location.replace('/admin')}catch{fail()}
  }})
  id.renderButton($('google29'),{type:'standard',theme:'outline',size:'large',text:'signin_with',locale:english?'en':'ar'})
 }catch{fail()}
}
