"""Offline integrity gate: Python stdlib, no deployment or external requests."""
import json,re,hashlib,base64,subprocess
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from pathlib import Path
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parent.parent
manifest=json.loads((ROOT/'route-metadata.json').read_text())
sitemap=[urlsplit(e.text).path for e in ET.parse(ROOT/'sitemap.xml').findall('.//{*}loc')]
assert len(sitemap)==len(set(sitemap))
assert set(sitemap)=={p for p,d in manifest.items() if not d['noindex']}
assert len(sitemap)>=423
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.static=0;self.depth=0;self.h1=0;self.desc=[];self.canon=[];self.robots=[];self.title=0;self.refs=[];self.og=[];self.assets=[];self.bad=[];self.main=0;self.ld=[];self.in_ld=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id')=='ll-static':self.static=1
  if tag=='x-dc':self.static=0
  if tag=='title':self.title+=1
  if tag=='meta' and a.get('name')=='description' and self.static==0:self.desc.append(a.get('content'))
  if tag=='meta' and a.get('name')=='robots' and self.static==0:self.robots.append(a.get('content'))
  if tag=='link' and a.get('rel')=='canonical' and self.static==0:self.canon.append(a.get('href'))
  if tag=='meta' and a.get('property')=='og:image':self.og.append(a.get('content'))
  if tag=='h1' and self.static:self.h1+=1
  if tag=='main' and self.static:self.main+=1
  if tag=='a' and self.static:self.refs.append(a.get('href',''))
  if tag in ('img','video','source','script','link') and (self.static or tag in ('script','link')) and not any('{{' in v for k,v in attrs if v):
   v=a.get('src') or a.get('poster') or (a.get('href') if a.get('rel') in ('stylesheet','icon') else None)
   if v:self.assets.append(v)
   if a.get('poster'):self.assets.append(a['poster'])
  if tag=='script' and a.get('id')=='ll-route-jsonld':self.in_ld=True
 def handle_endtag(self,tag):
  if tag=='script':self.in_ld=False
 def handle_data(self,data):
  if self.in_ld:self.ld.append(data)
def local_exists(url):
 if not url or url.startswith(('#','mailto:','tel:','javascript:')):return True
 p=urlsplit(url)
 if p.netloc and p.netloc!='loglensai.com':return True
 path=unquote(p.path)
 if not path.startswith('/'):return True
 if path in manifest or path in ['/legal','/open-source','/videos','/community/review']:return True
 return (ROOT/path.lstrip('/')).is_file()
fail=[]; assets=set();internal_links=0; descriptions={}
for route,md in manifest.items():
 f=ROOT/('index.html' if route=='/' else route.lstrip('/')+'.html')
 if not f.is_file():fail.append(('missing-file',route));continue
 parser=Page();parser.feed(f.read_text())
 # raw custom template helmet is literally hidden source, not real head. Verify only static head section via parser of split.
 head=Page();head.feed(f.read_text().split('</head>',1)[0]+'</head>')
 for label,cond in [('h1',parser.h1==1),('main',parser.main==1),('title',head.title==1),('meta',len(head.desc)==1 and bool(head.desc[0])),('canonical',head.canon==[md['canonical']]),('robots',len(head.robots)==1 and ('noindex' in head.robots[0])==md['noindex']),('og',len(head.og)==1 and local_exists(head.og[0]))]:
  if not cond:fail.append((label,route))
 try:json.loads(''.join(head.ld))
 except Exception:fail.append(('jsonld',route))
 for u in parser.refs:
  if not local_exists(u):fail.append(('broken-link',route,u))
  elif u.startswith('/'):internal_links+=1
 assets.update(u for u in parser.assets if u.startswith('/'))
 if route in sitemap:
  desc=head.desc[0];descriptions.setdefault(desc,[]).append(route)
for u in assets:
 if not local_exists(u):fail.append(('missing-asset',u))
for f in (ROOT/'assets/videos/learn').glob('*.mp4'):
 if not f.with_suffix('.jpg').is_file() or f.with_suffix('.jpg').stat().st_size<500:fail.append(('missing-poster',f.name))
assert len(list((ROOT/'assets/videos/learn').glob('*.mp4')))==58
assert len(list((ROOT/'assets/videos/learn').glob('*.jpg')))==58
for file,want in [('react.js','DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z'),('react-dom.js','gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1')]:
 assert base64.b64encode(hashlib.sha384((ROOT/'vendor'/file).read_bytes()).digest()).decode()==want
# Parse all original component logic bodies in Node without executing user interactions.
logic=[]
for f in ROOT.glob('*.dc.html'):
 for m in re.finditer(r'<script\b[^>]*data-dc-script[^>]*>(.*?)</script>',f.read_text(),re.S):
  logic.append({'file':f.name,'src':m[1]})
r=subprocess.run(['node','-e','const x=JSON.parse(require("fs").readFileSync(0,"utf8"));for(const i of x){try{new Function(i.src)}catch(e){console.error(i.file,e.message);process.exitCode=1}}console.log(x.length+" component logic bodies parse")'],input=json.dumps(logic),text=True,capture_output=True)
print(r.stdout.strip())
if r.returncode:fail.append(('component-script-syntax',r.stderr))
for f in [*ROOT.glob('*.js'),*ROOT.glob('api/*.js'),*ROOT.glob('server/*.js'),*ROOT.glob('scripts/*.cjs'),*ROOT.glob('scripts/*.mjs')]:
 r=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
 if r.returncode:fail.append(('javascript-syntax',f.name,r.stderr[:500]))
if fail:
 print('FAIL',len(fail),json.dumps(fail[:40],ensure_ascii=False,indent=2));raise SystemExit(1)
print(f'PASS: {len(manifest)} generated routes; {len(sitemap)} indexable; {internal_links} internal link occurrences; {len(assets)} local asset URLs; 58 matching video/poster pairs; both local React integrity hashes; JavaScript syntax checks.')
dupes=[v for v in descriptions.values() if len(v)>1]
print('Description duplicates:',len(dupes),'groups',dupes[:5])
