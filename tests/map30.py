from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 g=b.new_page();g.set_default_timeout(2000)
 g.on('pageerror',lambda e:print(str(e)[:100]))
 def handle(r):
  path=r.request.url.split('?')[0].split('/',3)[-1]
  f=pathlib.Path('web')/path
  if not path:return r.fulfill(content_type='text/html',body=open('web/index.html').read().split('<script type="module"')[0]+'<form data-op=new><label><input name=from></label></form>')
  if f.is_file():return r.fulfill(path=str(f))
  r.abort()
 g.route('**/*',handle)
 for w in [390,320,1050]:
  g.set_viewport_size(dict(width=w,height=844));g.goto('https://test.local/')
  g.evaluate("""async ()=>{document.documentElement.dataset.theme=innerWidth==320?'night':'light';(await import('/pins.js')).bindPins(a=>a,h=>{let d=document.querySelector('dialog');d.innerHTML='<button id=close>إغلاق</button>'+h;d.showModal()})}""")
  g.click('.map9');g.wait_for_timeout(300);g.screenshot(path='/tmp/m%d.png'%w)
  g.fill('#find9','30.29700,30.97600');g.wait_for_selector('#reset9')
  g.screenshot(path='/tmp/pin%d.png'%w);print(w,g.eval_on_selector('dialog','e=>e.scrollWidth-e.clientWidth'))
  assert g.eval_on_selector('#use9','e=>e.offsetTop')>g.eval_on_selector('#map9','e=>e.offsetTop+e.offsetHeight')
  g.click('#reset9');g.fill('#street9','شارع النيل');g.click('#use9');assert g.input_value('[name=from]')=='شارع النيل'
