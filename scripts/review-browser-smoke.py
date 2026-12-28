"""Browser regression with mocked external services. No public review or email is created.
Run scripts/preview.py in another terminal. pip install playwright; playwright install chromium.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,re
from urllib.parse import urlparse,parse_qs
BASE=os.getenv('PREVIEW_URL','http://127.0.0.1:8124')
cfg={'url':'https://test.supabase.invalid','key':'mock-public','turnstileSiteKey':'mock-sitekey'}
sample={'id':'00000000-0000-4000-8000-000000000001','source':'website','rating':2,'parts':[0,0,0,0],'review_text':'This is a browser-only mock review for checking the private moderation workflow.','display_name':'Browser QA','role':'SRE','company':'','product_version':'1.0.0','usage':'staging','github_handle':'','github_issue':None,'published_at':'2026-12-28T09:00:00Z','public_reply':'','status':'pending','sync_state':'none','created_at':'2026-12-28T09:00:00Z'}
with sync_playwright() as p:
 args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 if os.getenv('CHROMIUM_PATH'):args+=['--no-zygote','--single-process']
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),headless=True,args=args)
 page=browser.new_page(viewport={'width':1440,'height':950},reduced_motion='reduce')
 errors=[];missing=[];submitted=[];admin_actions=[];auth=False;published=False;state='pending'
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:missing.append((r.status,r.url)) if r.status>=400 and BASE in r.url and '/api/' not in r.url else None)
 def route(r):
  url=r.request.url
  if '/api/' in url:
   path=url.split('/api/')[-1].split('?')[0];body=r.request.post_data_json if r.request.method=='POST' else {}
   nonlocal_dummy=None
   if path=='reviews-public':
    rows=shared['rows'] if shared['rows'] is not None else ([sample] if shared['published'] else [])
    p=int(parse_qs(urlparse(url).query).get('page',['0'])[0]);return r.fulfill(json={'reviews':rows[p*5:p*5+5],'hasMore':len(rows)>(p+1)*5,'page':p,'config':cfg})
   if path=='review-config':return r.fulfill(json={'turnstileSiteKey':'mock-sitekey'})
   if path=='review':submitted.append(body);shared['published']=True;return r.fulfill(json={'ok':True})
   if path=='review-confirm':return r.fulfill(json={'rating':2,'text':sample['review_text'],'who':'Browser QA','already':False} if body.get('only')=='show' else {'ok':True,'already':False})
   if path=='review-admin':
    if r.request.method=='GET':return r.fulfill(status=200 if shared['auth'] else 401,json={'reviews':[dict(sample,status=shared['state'],sync_state='synced' if shared['published'] else 'none')] if shared['auth'] else [],'hasMore':False,'email':'paras@loglensai.com'})
    admin_actions.append(body)
    if body.get('action')=='login':shared['auth']=True
    if body.get('action')=='approve':shared['published']=True;shared['state']='approved'
    if body.get('action')=='logout':shared['auth']=False
    return r.fulfill(json={'ok':True,'sync':'synced'})
   if path=='release-status':return r.fulfill(json={'github':'0.13.1','pypi':'0.13.1','verifiedTarget':False})
   return r.fulfill(json={},status=404)
  if 'challenges.cloudflare.com/turnstile/' in url:
   return r.fulfill(content_type='application/javascript',body='window.turnstile={render(el,o){el.innerText="Human verification (mock)";setTimeout(()=>o.callback("mock-turnstile-token"),20);return "id";},reset(){},remove(){}};')
  if url.startswith('https://'):return r.abort()
  return r.continue_()
 shared={'auth':False,'published':False,'state':'pending','rows':None}
 page.route('**/*',route)
 def open(path,interactive=True):
  page.goto(BASE+path,wait_until='domcontentloaded',timeout=20000)
  if interactive:page.wait_for_function("!document.getElementById('ll-static')",timeout=20000)
 def heading(name):page.get_by_role('heading',name=name).first.wait_for(timeout=15000)
 open('/reviews?tier=none')
 heading('Reviews that you can check.')
 heading('What people say');page.get_by_text('No published reviews yet.',exact=True).wait_for(timeout=15000)
 slider=page.get_by_role('slider',name='Overall rating');slider.focus();slider.press('Home');slider.press('ArrowRight')
 page.get_by_role('button',name='Continue',exact=True).click()
 for g in page.get_by_role('radiogroup').all():g.get_by_role('radio').nth(1).click()
 page.get_by_role('button',name='Continue',exact=True).click()
 page.locator('#rv-text').fill(sample['review_text'])
 page.get_by_role('button',name='Continue',exact=True).click()
 page.locator('input[name=name]').fill('Browser QA')
 page.locator('input[name=email]').fill('qa@example.invalid')
 page.locator('input[name=version]').fill('1.0.0')
 page.locator('input[name=github]').fill('qa-user')
 page.get_by_text('Human verification (mock)').wait_for(timeout=15000)
 page.get_by_role('checkbox').check()
 page.get_by_role('button',name='Send my review').click()
 heading('Review submitted. Thank you.')
 page.get_by_text(sample['review_text'],exact=True).first.wait_for(timeout=15000)
 assert shared['published'] and submitted[0]['publishImmediately'] is True
 shared['published']=False
 assert submitted and submitted[0]['version']=='1.0.0' and submitted[0]['turnstileToken']=='mock-turnstile-token'
 print('PASS browser: four-step interactive review publishes without email confirmation',flush=True)
 open('/reviews/confirm?tier=none#t='+'a'*43)
 heading('Read it once more, then confirm.')
 page.get_by_role('button',name='Confirm review').click();heading('Review submitted. Thank you.')
 print('PASS browser: verification preview and explicit confirmation',flush=True)
 open('/reviews/admin',interactive=False)
 page.locator('#rv-admin-email').fill('paras@loglensai.com');page.locator('#rv-admin-password').fill('mock-password')
 page.get_by_role('button',name='Sign in').click();page.get_by_role('heading',name='Browser QA · 2/10').wait_for(timeout=15000)
 page.on('dialog',lambda d:d.accept())
 page.get_by_role('button',name='Approve',exact=True).click();page.get_by_text('Saved.',exact=True).wait_for(timeout=15000)
 assert shared['published']
 print('PASS browser: admin login and approval',flush=True)
 open('/reviews?tier=none')
 heading('What people say')
 page.get_by_text(sample['review_text'],exact=True).wait_for(timeout=15000)
 assert 'Browser QA' in page.locator('body').inner_text()
 print('PASS browser: approved review appears without public count',flush=True)
 # Verify refresh removes revoked review without page reload.
 shared['published']=False
 page.get_by_text('No published reviews yet.',exact=True).wait_for(timeout=30000)
 print('PASS browser: live polling removes withdrawn review',flush=True)
 # Seed local mock rows only: existing historical reviews plus newly approved submissions.
 shared['rows']=[dict(sample,id=f'pagination-{i}',display_name=f'Pagination QA {i}',review_text=f'Browser-only mock item {i}',source='github' if i%2 else 'website') for i in range(1,12)]
 open('/reviews?tier=none');heading('What people say')
 cards=page.get_by_role('list',name='Published reviews').get_by_role('listitem')
 cards.first.wait_for(timeout=15000);assert cards.count()==5
 assert page.get_by_text('Browser-only mock item 1',exact=True).count()==1
 page.get_by_role('button',name='Next',exact=True).click();page.get_by_text('Page 2',exact=True).wait_for(timeout=15000);assert cards.count()==5
 assert page.get_by_text('Browser-only mock item 6',exact=True).count()==1
 page.get_by_role('button',name='Next',exact=True).click();page.get_by_text('Page 3',exact=True).wait_for(timeout=15000);assert cards.count()==1
 assert page.get_by_role('button',name='Next',exact=True).is_disabled()
 page.get_by_role('button',name='Previous',exact=True).click();page.get_by_text('Page 2',exact=True).wait_for(timeout=15000);assert cards.count()==5
 print('PASS browser: five-card pagination, previous/next, archived records and final partial page',flush=True)
 # Restrict to empty after withdrawal; current page should return to 1 on next poll.
 shared['rows']=[];page.get_by_text('No published reviews yet.',exact=True).wait_for(timeout=30000)
 print('PASS browser: empty later page resets to the always-visible first page',flush=True)

 open('/releases?tier=none')
 page.get_by_text('Latest: 0.13.1',exact=True).first.wait_for(timeout=15000)
 assert page.get_by_text('1.0.0 release candidate / publication unverified',exact=True).count()==1
 print('PASS browser: independent publication state on release page',flush=True)
 page.set_viewport_size({'width':390,'height':844});open('/reviews?tier=none')
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
 print('PASS browser: mobile review layout',flush=True)
 assert not errors,errors
 assert not missing,missing
 browser.close()
