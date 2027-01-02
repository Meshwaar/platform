from playwright.sync_api import sync_playwright
import uuid
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 t.on('pageerror',lambda e:print('ERROR',e))
 url='http://127.0.0.1:4416'
 t.set_default_timeout(4500)
 def api(t,k,**kw):
  r=t.request.post(url+'/api/'+k,data=kw,headers={'origin':url})
  assert r.ok,(k,r.status,r.text()[:90])
  return r.json()
 pw=uuid.uuid4().hex
 api(t,'setup',password=pw)
 def go(t,path,selector):
  t.goto(url+path);t.wait_for_selector(selector);assert t.evaluate('document.documentElement.scrollWidth<=innerWidth+3'),path
 for role in ['customer','merchant','captain','assistant']:
  api(t,'invite',role=role,email=role+'@example.test',name='تجربة',password=pw)
  g=b.new_page(viewport={'width':365,'height':800})
  g.set_default_timeout(4000)
  g.on('pageerror',lambda e:print('ERROR',e))
  go(g,'/','a[href="/login"]')
  g.click('a[href="/login"]')
  g.select_option('#signin24 select',role)
  assert not g.locator('[name=login]').input_value() and g.locator('[name=login]').get_attribute('placeholder') is None
  assert not g.locator('[name=password]').count()
  for ix in range(2):
   g.fill('[name=login]',role+'@example.test')
   g.click('#signin24 [type=submit]')
   g.wait_for_selector('#saved24')
   if not ix:
    g.click('#back24')
    assert g.input_value('[name=login]')==''
  g.fill('[name=password]',pw)
  g.click('#signin24 [type=submit]')
  g.wait_for_url(lambda u: "/login" not in u)
  print(role,g.url)
