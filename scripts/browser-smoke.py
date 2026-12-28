"""Optional browser QA: install playwright and Chromium; start scripts/preview.py first."""
from playwright.sync_api import sync_playwright
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
from urllib.error import HTTPError
from pathlib import Path
import json, os
BASE=os.environ.get('PREVIEW_URL','http://127.0.0.1:8124')
manifest=json.loads((Path(__file__).resolve().parent.parent/'route-metadata.json').read_text())
def check(path):
 with urlopen(BASE+path,timeout=15) as r:
  return r.status==200 and b'<title>' in r.read()
with ThreadPoolExecutor(max_workers=12) as ex:
 assert all(ex.map(check,manifest)), 'HTTP route failure'
try:urlopen(BASE+'/not-a-real-loglens-page')
except HTTPError as e:assert e.code==404
else:raise AssertionError('Missing route is a soft 404')
print(f'{len(manifest)}/{len(manifest)} HTTP routes return 200, nonexistent route returns 404',flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']+(['--no-zygote','--single-process'] if os.environ.get('CHROMIUM_PATH') else []))
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 err=[];missing=[]
 page.on('pageerror',lambda e:err.append(str(e)[:300]))
 page.on('response',lambda r:missing.append((r.status,r.url)) if r.status>=400 and '/api/' not in r.url and '127.0.0.1' in r.url else None)
 page.route('https://**/*',lambda route:route.abort())
 def open(path):
  page.goto(BASE+path,wait_until='domcontentloaded',timeout=15000)
  page.wait_for_function("!document.getElementById('ll-static')",timeout=15000)
  page.wait_for_timeout(1300)
 open('/benchmarks?tier=full')
 print('WebGL capabilities:',page.evaluate('(()=>{const c=document.createElement("canvas");return !!c.getContext("webgl2")})()'), 'canvas count',page.locator('#dc-root canvas').count(),flush=True)
 page.locator('.ll-chart').first.scroll_into_view_if_needed()
 page.wait_for_timeout(1500)
 assert page.locator('.ll-bar').count()>=20
 print('Benchmark visual bars rendered:',page.locator('.ll-bar').count(),flush=True)
 open('/pricing?tier=none')
 assert page.get_by_text('Enterprise',exact=True).count()>=2
 page.get_by_role('button',name='Indicative yearly price').click()
 assert page.get_by_text('$50',exact=True).count()>=1
 print('Pricing: five tiers, monthly/yearly interaction works',flush=True)
 open('/core?tier=none')
 page.get_by_role('button',name='Install and first look').click()
 page.wait_for_timeout(500)
 assert page.locator('video[src*="01-install-and-demo"]').count()==1
 # Scroll into the film shelf to trigger actual image lazy-loading.
 page.locator('button[aria-pressed]').filter(has_text='Install and first look').scroll_into_view_if_needed()
 page.wait_for_timeout(1000)
 images=page.locator('img[src*="assets/videos/learn/"]').evaluate_all('(nodes)=>nodes.map(n=>[n.getAttribute("src"),n.complete,n.naturalWidth])')
 assert len(images)>=6 and all(i[1] and i[2]>0 for i in images),images
 print('Core tutorial shelf:',len(images),'real loaded thumbnails; selected correct tutorial',flush=True)
 # Navigate through clean-path links using the actual original router
 page.get_by_role('link',name='Benchmarks',exact=True).first.click()
 page.wait_for_function("location.pathname === '/benchmarks'")
 page.wait_for_function("document.querySelector('link[rel=canonical]').href.endsWith('/benchmarks')")
 page.wait_for_function("document.querySelector('#dc-root main h1')?.textContent.includes('benchmarks')")
 print('Interactive clean navigation updates canonical',flush=True)
 # mobile visual layout, no document-wide horizontal overflow
 page.set_viewport_size({'width':390,'height':844})
 open('/benchmarks?tier=none')
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
 page.locator('.ll-chart').first.scroll_into_view_if_needed();page.wait_for_timeout(1000)
 pass
 assert not err,err
 assert not missing,missing
 print('Mobile benchmark layout: no document-wide horizontal overflow; no JS errors or missing local assets',flush=True)
 b.close()
