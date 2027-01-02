from playwright.sync_api import sync_playwright
import uuid
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 g=b.new_page(viewport={'width':390,'height':844})
 g.set_default_timeout(4500)
 url='http://127.0.0.1:4416'
 errors=[]
 g.on('pageerror',lambda e:errors.append(str(e)))
 assert g.request.post(url+'/api/setup',data=dict(password=uuid.uuid4().hex),headers={'origin':url}).ok
 g.goto(url+'/readiness')
 g.get_by_text('متابعة القرارات').first.wait_for()
 g.goto(url+'/dispatch')
 g.wait_for_selector('.tip32')
 assert 'توزيع' in g.inner_text('.tip32')
 g.goto(url+'/finance')
 g.click('.sim31 .tip32 summary')
 assert g.locator('.stress32').count()==7
 for width in [320,390,1200]:
  g.set_viewport_size(dict(width=width,height=900))
  assert g.eval_on_selector('.sim31','e=>e.scrollWidth<=e.clientWidth+1')
 g.fill('#rates label:nth-child(5) input','2000')
 assert 'تعادل' in g.inner_text('.hero31 strong')
 assert not errors,errors
 print('Dispatch + seven states + break-even passed')
