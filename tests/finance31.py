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
 for w in [940,390,320]:
  g.set_viewport_size(dict(width=w,height=950));g.goto('https://test.local/')
  g.evaluate("""async ()=>{document.documentElement.dataset.theme=innerWidth==320?'night':'light';document.body.innerHTML=(await import('/finance.js')).finance({trips:[]});document.body.style.padding='14px';report();document.querySelector('#rates').style.display='none'}""")
  el=g.locator('.sim31')
  el.screenshot(path='/tmp/fin%d.png'%w)
  assert el.evaluate('e=>e.scrollWidth<=e.clientWidth')
  assert '٦٠٠' in el.inner_text() and '٢٠٠' in el.inner_text()
  for qty,expected in [(2000,'تعادل'),(2340,'ربح'),(0,'خسارة')]:
   g.evaluate('qty=>{rates.elements[4].value=qty;report()}',qty)
   assert expected in g.locator('.hero31 strong').inner_text()
  g.evaluate('rates.elements[0].value=0;report()')
  assert not g.locator('progress').count()
  print(w,'ok')
