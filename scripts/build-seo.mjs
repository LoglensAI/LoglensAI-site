/**
 * Build static, indexable documents from the same data modules as the interactive DC site.
 * No remote requests or browser required. Node >=22. Generated HTML is included in distribution.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import * as D from '../docs-data.js';
import * as L from '../learn-data.js';
import * as A from '../lessons.js';
import * as ER from '../errors-data.js';
import * as LEG from '../legal-data.js';
import * as FILM from '../videos-data.js';
import * as GH from '../github.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(name)=>fs.readFileSync(path.join(root,name),'utf8');
const write=(name,value)=>{const dest=path.join(root,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,value);};
const origin='https://loglensai.com';
const content=JSON.parse(read('release-content.json'));
const e=(x)=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=(x)=>String(x||'').replace(/^#\//,'/');
const link=(url,title)=>'<a href="'+e(href(url))+'">'+e(title)+'</a>';
const p=(x)=>x?'<p>'+e(x)+'</p>':'';
const h=(x)=>'<h2>'+e(x)+'</h2>';
const pre=(x)=>x?'<pre><code>'+e(Array.isArray(x)?x.join('\n'):x)+'</code></pre>':'';
const ul=(items)=>items?.length?'<ul>'+items.map(i=>'<li>'+e(i)+'</li>').join('')+'</ul>':'';
const links=(items)=>items?.length?'<ul>'+items.map(([u,t])=>'<li>'+link(u,t)+'</li>').join('')+'</ul>':'';
const paras=(x)=>Array.isArray(x)?x.map(p).join(''):p(x);
const nav=[['/','Home'],['/core','Core'],['/apex','Apex'],['/benchmarks','Benchmarks'],['/pricing','Pricing'],['/docs','Docs'],['/learn','Learn'],['/releases','Releases'],['/reviews','Reviews'],['/community','Community']];
const footer=[['/how-it-works','How it works'],['/compare','Compare'],['/academy','Academy'],['/errors','Error reference'],['/audit','Cost audit'],['/about','About'],['/legal/privacy','Privacy'],['/legal/terms','Terms'],['/legal/licence','Licence'],['https://github.com/LoglensAI/LogLens-AI','GitHub']];
const docLinks=Object.entries(D.PAGES).map(([k,v])=>['/docs/'+k,v.title]);
const cmdLinks=eng=>D.COMMANDS.filter(c=>c.engine===eng).map(c=>[href(c.href),c.id]);
const pathLinks=D.PATHS.map(t=>['/docs/academy/'+t.slug,t.title]);
const map=new Map();
const add=(route,title,desc,body,opts={})=>{if(map.has(route))throw Error('Duplicate route '+route);map.set(route,{route,title,desc,body,...opts});};
const article=(title,desc,body)=>'<article class="ll-section"><h1>'+e(title)+'</h1>'+p(desc)+body+'</article>';
const getLiteral=(filename,name)=>{
  const src=read(filename);let start=src.indexOf('const '+name+' = ');if(start<0)throw Error(name);
  let end=src.indexOf('\nclass Component',start);
  // isolate const declaration before the first line ending ]; or };. Source files under our control.
  let aa=src.indexOf('\n];',start),bb=src.indexOf('\n};',start);
  end=[aa,bb,end].filter(x=>x>=0).sort((a,b)=>a-b)[0];
  return vm.runInNewContext(src.slice(start,end+3)+';'+name,{},{timeout:1000});
};
const features=content.features.map(([name,status,desc])=>'<article class="ll-feature"><p class="ll-kicker">'+e(status)+'</p><h3>'+e(name)+'</h3>'+p(desc)+'</article>').join('');
const featureGrid='<div class="ll-feature-grid">'+features+'</div>';
const reviewForm='<form id="ll-fallback-review" style="display:grid;gap:12px;max-width:650px"><label>Rating (1–10) <select name="rating" required>'+Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('')+'</select></label><label>Name or nickname <input name="name" maxlength="80" required></label><label>Role (optional) <input name="role" maxlength="80"></label><label>Company (optional) <input name="company" maxlength="80"></label><label>Email (not published) <input name="email" type="email" required maxlength="200"></label><label>Version <input name="version" maxlength="64" required></label><label>GitHub username (optional) <input name="github" maxlength="39"></label><label>Usage (optional) <select name="usage"><option value="not-specified">Prefer not to say</option><option value="evaluation">Evaluation</option><option value="development">Development</option><option value="staging">Staging</option><option value="production">Production</option></select></label><label>Review (40–1500 characters)<textarea name="text" required minlength="40" maxlength="1500" rows="5"></textarea></label><label style="position:absolute;left:-9999px" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><label><input type="checkbox" name="consent" required> I agree to publish my chosen name and review after I verify my email. I will not include private data.</label><div id="ll-fallback-captcha"></div><button type="submit" class="ll-cta">Send confirmation email</button><p id="ll-review-status" role="status"></p></form>';
const confirmForm='<div id="ll-fallback-confirm"><p id="ll-confirm-status" role="status">Reading your confirmation link…</p><blockquote id="ll-confirm-preview" hidden></blockquote><button type="button" id="ll-confirm-publish" class="ll-cta" hidden>Confirm review</button><p id="ll-confirm-link"></p></div>';
const coreDesc='Self-hosted deterministic log anomaly detection, incident grouping, live monitoring, alert delivery, local data protection, CLI and Python SDK.';
const safety=p('Core includes basic watchdog and heartbeat, reliable alert delivery and local security. For critical production systems, verify detector health independently, test alert recovery and replay, and calibrate on representative logs. No product guarantees detection of every failure.');
const bLink=p('See '+ 'the measured accuracy, sustained capacity and historical native Go results:')+link('/benchmarks','Benchmark report');
const coreBody=h('Get started')+pre('pip install loglensai\nloglens version\nloglens demo\nloglens analyze app.log')+p('The documentation targets version 1.0.0; use the install instructions after the release is published.')+h('What Core does')+ul(['Deterministic anomaly detection and incident grouping','Template mining, rare patterns, volume spikes and drops','Heartbeat, basic watchdog, reliable alert delivery','Single-node log search, live watch and local data protection','Python SDK, Docker, Grafana and supported alert integrations'])+safety+bLink+links([['/docs/install','Installation'],['/docs/quickstart','Quickstart'],['/docs/cli','CLI reference'],['/learn','Tutorials'],['/pricing','Compare with Apex'],['/films/walkthrough','Overview film transcript']]);
add('/','LogLens AI — self-hosted log anomaly detection','Find and investigate incidents locally with deterministic log intelligence. Explore free Core, the Apex roadmap, benchmarks and 58 tutorials.',article('Logs in. Incidents out.',coreDesc,coreBody+h('Apex Premium')+p('Native Go engine, encrypted log store, governed AI, investigation, automation with approval, and enterprise reliability roadmap. Built milestones and proposed capabilities are labelled.')+links([['/apex','Explore Apex'],['/films/overview','Overview film transcript'],['/reviews','Read or write a review']])),{kind:'SoftwareApplication'});
add('/core','LogLens AI Core — free self-hosted log intelligence',coreDesc,article('LogLens AI Core',coreDesc,coreBody),{kind:'SoftwareApplication'});
add('/apex','LogLens AI Apex — self-hosted enterprise log intelligence','Native Go engine, encrypted dedicated store, multi-signal incidents, governed agentic RAG, human-approved remediation and enterprise reliability roadmap.',article('LogLens AI Apex', 'Customer-owned infrastructure. Built capabilities and proposed additions are identified separately.',featureGrid+p('Licence policy: detection never stops; expired premium features become read-only with read and export access retained.')+bLink+links([['/pricing','Proposed Premium tiers'],['/docs/apex','Native Go command reference']])));
add('/benchmarks','LogLens AI benchmarks — Core accuracy and Apex Go engine','Measured Core accuracy, throughput and capacity; historical lensd template grouping comparisons and clearly marked native Go performance targets.',read('benchmark-content.html'));
const planGrid='<div class="ll-feature-grid">'+content.plans.map(x=>'<article class="ll-feature"><h3>'+e(x.name)+'</h3><p class="ll-kicker">'+e(x.m===null?'By quotation':x.m===0?'Free':'Indicative $'+x.m+'/month')+'</p>'+p(x.who)+p(x.plus)+ul(x.items.map(i=>i.startsWith('~')?'Planned: '+i.slice(1):i))+link(x.href,x.cta)+'</article>').join('')+'</div>';
const matrix='<div class="ll-table-wrap"><table class="ll-table"><thead><tr>'+['Feature','Core','Solo','Team','Business','Enterprise','Status'].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+content.rows.map(r=>r.length===1?'<tr><th colspan="7">'+e(r[0])+'</th></tr>':'<tr><th scope="row">'+e(r[0])+'</th>'+r.slice(1).map(v=>'<td>'+e(v===1?'Included':v===0?'—':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
add('/pricing','LogLens AI pricing — Core, Solo, Team, Business, Enterprise','Free Core and proposed flat self-hosted Apex software tiers, feature entitlements and customer-size limits.',article('Free to detect. Paid to go further.','Proposed plans and indicative prices, not an offer. No per-GB software subscription charge; infrastructure and optional provider costs remain yours.',planGrid+h('Proposed feature comparison')+matrix+h('Frequently asked questions')+content.faq.map(([q,a])=>'<details><summary>'+e(q)+'</summary>'+p(a)+'</details>').join('')+p('Core is subject to its current source-available licence; releases through 0.13.1 retain MIT.')));
add('/how-it-works','How LogLens AI works — deterministic detection architecture','Learn how LogLens ingests, parses, groups, detects and correlates logs while keeping the critical detection path LLM-free.',article('How LogLens AI works','A deterministic log intelligence pipeline runs on your own infrastructure.',D.STAGES.map(x=>h(x.name)+p(x.what)+p('Input: '+x.dataIn+' · Output: '+x.dataOut)).join('')+safety+links([['/docs/pipeline','Pipeline documentation'],['/benchmarks','Benchmark methodology']])));
add('/docs','LogLens AI documentation — 1.0.0 CLI, SDK and operations','Installation, Python SDK, CLI reference, detection, storage, alerting, security, benchmark methodology and native Go preview.',article('LogLens AI documentation','Version 1.0.0 release documentation. Install the published version and verify with loglens version.',links(docLinks)+h('References')+links([['/docs/cli','Core CLI — every command and flag'],['/docs/apex','Apex lensd preview'],['/docs/pipeline','Detection pipeline'],['/docs/demos','Recorded examples'],['/docs/academy','Guided learning paths'],['/benchmarks','Performance and accuracy report']])+safety));
for(const [key,v] of Object.entries(D.PAGES)){
 let b=v.blocks.map(x=>h(x.h)+paras(x.p)+ul(x.li)+pre(x.code)).join('');
 if(key==='benchmarks')b+=links([['/benchmarks','Full 3D analytical benchmark report'],['https://github.com/LoglensAI/loglens-bench/blob/main/results/SCOREBOARD.md','Historical Go scoreboard']]);
 
 if(key==='security')b+=link('/apex','Apex roadmap');
 add('/docs/'+key,v.title+' — LogLens AI documentation',v.desc,article(v.title,v.desc,b+links([['/docs','Documentation home'],['/docs/cli','Command reference']])),{kind:'TechArticle'});
}
for(const eng of ['loglens','lensd']){
 let title=eng==='loglens'?'Core loglens CLI reference':'Apex lensd CLI reference (preview)';
 add(eng==='loglens'?'/docs/cli':'/docs/apex',title+' — LogLens AI',eng==='loglens'?'All Core commands with flags and examples.':'Preview native Go commands; not an Apex general availability claim.',article(title,eng==='loglens'?'Command reference from the 1.0.0 documentation data.':'Native Go commands are preview; validate availability against the installed binary.',links(cmdLinks(eng))+link('/docs','Documentation home')));
}
for(const c of D.COMMANDS){
 const title=c.id+' — LogLens AI command reference';
 const f=c.flags.map(k=>D.FLAGS[k]).filter(Boolean);
 const flag='<div class="ll-table-wrap"><table class="ll-table"><thead><tr><th>Flag</th><th>Value</th><th>Description</th></tr></thead><tbody>'+f.map(x=>'<tr><th scope="row">'+e(x.name)+'</th><td>'+e(x.value)+'</td><td>'+e(x.desc)+'</td></tr>').join('')+'</tbody></table></div>';
 let b=(c.engine==='lensd'?p('Preview command: validate availability and semantics in the installed native engine.'):p('Core command reference for the 1.0.0 release documentation.'))+paras(c.body)+h('Usage')+pre(c.id+(c.arg?' '+c.arg:''))+h('Options')+(f.length?flag:p('No additional options documented.'))+h('Examples')+pre(c.examples)+links(c.videos.map(v=>['/learn/'+v.slug,v.title]))+links([[c.engine==='lensd'?'/docs/apex':'/docs/cli','Back to command reference'],['/docs','All documentation']]);
 add(href(c.href),title,'CLI reference: '+c.summary+' Options and examples for '+c.id+'.',article(c.id,c.summary,b),{kind:'TechArticle'});
}
add('/docs/pipeline','LogLens AI detection pipeline — documentation','Architecture from sources to detection, grouping, evidence, storage and delivery.',article('Detection pipeline','Follow data through the engine.',D.STAGES.map(x=>h(x.name)+p(x.what)+p('Input: '+x.dataIn+' · Output: '+x.dataOut)).join('')+link('/how-it-works','How LogLens AI works')));
add('/docs/demos','LogLens AI command demos — recorded CLI output','Real command recordings, examples and tutorials for the 1.0.0 documentation.',article('CLI demos','Read recorded commands and outputs in the command reference or open the interactive tutorials.',links(L.LESSONS.map(v=>['/learn/'+v.slug,v.title]))+link('/docs/cli','CLI reference')));
add('/docs/academy','LogLens AI Docs Academy — guided learning paths','Guided practical lessons for setup, detection, alerting, security, benchmarking and incident investigation.',article('Docs Academy','Choose a guided learning path.',links(pathLinks)));
for(const t of D.PATHS){
 add('/docs/academy/'+t.slug,t.title+' — LogLens AI Docs Academy',t.blurb,article(t.title,t.blurb,links(t.lessons.map(l=>[href(l.href),l.title]))+link('/docs/academy','All paths')));
 for(const l of t.lessons) add(href(l.href),l.title+' — '+t.title+' | LogLens AI',l.objective,article(l.title,l.objective,h('Commands')+pre(l.commands)+h('Expected result')+p(l.expected)+h('Learning outcomes')+ul(l.outcomes)+p(l.note)+link('/docs/academy/'+t.slug,t.title)),{kind:'TechArticle'});
}
add('/learn','Learn LogLens AI — 58 video tutorials','Watch LogLens CLI, agent, live detection, incidents, security and Python SDK videos, with command transcripts.',article('Learn LogLens AI','58 tutorials with actual video frames and step-by-step commands.',L.CATS.map(cat=>h(cat)+'<div class="ll-feature-grid">'+L.LESSONS.filter(v=>v.cat===cat).map(v=>'<article class="ll-feature"><a href="/learn/'+e(v.slug)+'"><img loading="lazy" width="640" height="360" src="/assets/videos/learn/'+e(v.id)+'.jpg" alt="" style="width:100%;height:auto;border-radius:10px"><h3>'+e(v.title)+'</h3></a>'+p(v.about)+'</article>').join('')+'</div>').join('')));
for(const v of L.LESSONS){
 const poster='/assets/videos/learn/'+v.id+'.jpg', vid='/assets/videos/learn/'+v.id+'.mp4';
 add('/learn/'+v.slug,v.title+' — LogLens AI video tutorial','Video tutorial: '+v.about+' Watch '+v.title+' and follow the recorded steps.',article(v.title,v.about,'<video controls playsinline preload="none" width="960" poster="'+poster+'" aria-label="'+e(v.title)+'"><source src="'+vid+'" type="video/mp4"></video>'+h('Step by step')+v.steps.map((s,i)=>h(s.title||'Step '+(i+1))+p(s.say)+pre(s.cmd)+pre(s.o)).join('')+links([['/learn','All video tutorials'],['/docs/cli','Command reference']])),{kind:'TechArticle',poster,video:{name:v.title,description:v.about,thumbnailUrl:origin+poster,contentUrl:origin+vid,uploadDate:'2026-12-24',duration:'PT'+v.secs+'S'}});
}
write('film-availability.js','export const FILMS = '+JSON.stringify(Object.fromEntries(Object.entries(FILM.VIDEOS).map(([k,v])=>[k,fs.existsSync(path.join(root,v.src))])))+';\n');
for(const [key,v] of Object.entries(FILM.VIDEOS)){
 const file='/'+v.src, present=fs.existsSync(path.join(root,v.src));
 add('/films/'+key,v.title+' — LogLens AI',v.desc,article(v.title,v.desc,(present?'<video controls playsinline preload="none" poster="/'+e(v.poster)+'"><source src="'+e(file)+'" type="video/mp4"></video>':'<img width="960" src="/'+e(v.poster)+'" alt="'+e(v.title)+'"><p>The film file is not included in this deployment. The transcript is available below.</p>')+h('Transcript')+v.cues.map(c=>p(c[2])).join('')+link('/learn','Watch the 58 available tutorials')),{staticOnly:true});
}
add('/errors','LogLens AI error reference — practical explanations and fixes','Common errors with meaning, causes, investigation steps and corrective commands.',article('Log error explainers','Find explanations and diagnostic steps by system.',ER.CATS.map(cat=>h(cat)+links(ER.ERRORS.filter(x=>x.cat===cat).map(x=>['/errors/'+x.slug,x.title]))).join('')));
for(const x of ER.ERRORS){
 const commands=xs=>xs.map(y=>p(y[0])+pre(y[1])).join('');
 add('/errors/'+x.slug,x.title+' — explanation and fixes | LogLens AI',x.means,article(x.title,x.means,p('Severity: '+x.sev+' · '+x.cat)+pre(x.line)+h('Likely causes')+ul(x.causes)+h('How to investigate')+commands(x.checks)+h('Possible fixes')+p('Validate the diagnosis and use approved change procedures before executing corrective commands.')+commands(x.fixes)+h('Investigate with LogLens')+p(x.ll?.[0])+pre(x.ll?.[1])+link('/errors','All error explainers')),{kind:'TechArticle'});
}
add('/academy','LogLens AI Academy — observability and log analysis','Learn log intelligence, anomaly detection and observability fundamentals.',article('LogLens AI Academy','Read the available full lessons.',links(A.CATALOGUE.filter(c=>A.LESSONS[c.slug]).map(c=>['/academy/'+c.slug,c.title]))+link('/docs/academy','Hands-on Docs Academy')));
for(const [slug,x] of Object.entries(A.LESSONS)){
 const title=A.CATALOGUE.find(c=>c.slug===slug)?.title||slug.replace(/-/g,' ');
 add('/academy/'+slug,title+' — LogLens AI Academy',x.description,article(title,x.lede,h('Key takeaways')+ul(x.takeaways)+x.sections.map(s=>h(s.h)+paras(s.ps)+ul(s.li)+pre(s.code)).join('')+link('/academy','Academy catalogue')),{kind:'TechArticle'});
}
for(const x of LEG.DOCS) add('/legal/'+x.slug,x.title+' — LogLens AI',x.lede,article(x.title,x.lede,p('Updated: '+LEG.UPDATED)+x.blocks.map(b=>h(b.h)+paras(b.p)+ul(b.li)).join('')+links((x.links||[]).map(([t,u])=>[u,t]))+links(LEG.DOCS.map(d=>['/legal/'+d.slug,d.title]))));
const V=getLiteral('page-compare-vendor.dc.html','V');
add('/compare','Compare LogLens AI with observability platforms','Compare self-hosted detection and planned vendor-forwarding intelligence with Datadog, Splunk, Loki, Elastic, Prometheus and CloudWatch.',article('Compare LogLens AI','Core complements existing observability tools. Apex egress and savings audit are planned capabilities; benchmark and estimate savings on your own workloads.',links(Object.entries(V).map(([slug,v])=>['/compare/'+slug,v.name]))+link('/benchmarks','Measured benchmarks')));
for(const [slug,v] of Object.entries(V)) add('/compare/'+slug,'LogLens AI and '+v.name+' — self-hosted log intelligence comparison','Compare '+v.name+' with Core detection and planned Apex forwarding and investigation capabilities.',article('LogLens AI and '+v.name,'Core complements existing observability systems. Apex forwarding and savings audit are planned; no guaranteed volume reduction.',h('Where the vendor fits')+p(v.where)+h('Self-hosted detection')+p(v.alone)+h('Proposed Apex integration')+p('Apex is designed to retain a locally searchable record and send selected logs according to policy, with auditable forwarding. Validate compatibility and actual costs in your environment.')+link('/compare','All comparisons')));
const releases=getLiteral('page-releases.dc.html','RELEASES');
add('/releases','LogLens AI release notes — 1.0.0 and previous versions','Release notes, capabilities and upgrade guidance for LogLens AI.',article('Release notes','Core 1.0.0 release notes and prior published versions. The interactive page checks GitHub and PyPI publication independently. Verify the artifact before upgrading.',releases.map(r=>h(r.v+' · '+r.date)+p(r.sum)+ul(r.items)).join('')+h('Website and community update')+p('Moderated email-verified reviews, optional GitHub profile, updated Apex plans, benchmarking and crawlable documentation.')+link('/reviews','Review LogLens AI')+link('/benchmarks','Release benchmark evidence')+link('https://github.com/LoglensAI/LogLens-AI/releases','GitHub releases')+link('https://pypi.org/project/loglensai/','PyPI package')));
add('/about','About LogLens AI — self-hosted log intelligence','LogLens AI is built by Paras Rajput for teams that need deterministic local log intelligence.',article('About LogLens AI','Customer-controlled log intelligence, free Core and a self-hosted enterprise Apex roadmap.',h('Founder')+p('Paras Rajput, founder and forward deployed engineer.')+link('/about/paras-rajput','About Paras Rajput')+link('/core','Core')+link('/apex','Apex')));
add('/about/paras-rajput','Paras Rajput — Founder of LogLens AI','Meet the founder of LogLens AI, with experience in infrastructure, DevOps and applied AI.',article('Paras Rajput','Founder of LogLens AI. Infrastructure, DevOps and AI engineering.','<img src="/assets/paras-rajput.jpg" width="240" alt="Paras Rajput" style="border-radius:18px">'+links([['https://github.com/ParasRajput810','GitHub'],['https://www.linkedin.com/in/paras-rajput-a4295823b','LinkedIn'],['/about','About LogLens AI']])));
const publicReview='https://github.com/LoglensAI/LogLens-AI/issues/51';
add('/reviews','LogLens AI reviews — public, verifiable customer feedback','Read moderated customer reviews or write a review using email verification, with an optional GitHub profile.',article('Reviews that you can check.','Email-confirmed and GitHub reviews are listed after moderation, including negative reviews. GitHub is optional for reviewers.',p('Reviewers confirm their email and submit for moderation. Only approved names, reviews and optional public details appear; email is not published. Do not include private data.')+links([[publicReview,'Read the public review page on GitHub'],['https://github.com/LoglensAI/LogLens-AI/issues/new?template=review.yml','Write a review using GitHub'],['/legal/privacy','Privacy policy']])+'<section aria-labelledby="ll-fallback-review-heading"><h2 id="ll-fallback-review-heading">What people say</h2><p id="ll-fallback-wall-status" role="status">Loading reviews…</p><div id="ll-fallback-wall" class="rv-review-list" aria-label="Published reviews"></div><nav id="ll-fallback-pagination" aria-label="Review pages" hidden><button id="ll-fallback-prev" class="ll-cta" type="button" disabled>Previous</button> <span id="ll-fallback-page" aria-live="polite">Page 1</span> <button id="ll-fallback-next" class="ll-cta" type="button" disabled>Next</button></nav><button id="ll-fallback-retry" type="button" class="ll-cta" hidden>Retry loading reviews</button></section>'+reviewForm));
add('/reviews/confirm','Confirm your LogLens AI review','Private review confirmation. Open your email link to preview and confirm.',article('Confirm your review','Open the email verification link. Confirm the preview to submit for moderation; nothing is public until approved.',confirmForm+link('/reviews','Back to reviews')),{noindex:true});
const adminBody='<div class="rv-admin"><p id="rv-admin-status" role="status" aria-live="polite"></p><form id="rv-admin-login"><label>Administrator email<input id="rv-admin-email" type="email" autocomplete="username" required></label><label>Password<input id="rv-admin-password" type="password" autocomplete="current-password" required></label><button class="rv-btn" type="submit">Sign in</button></form><section id="rv-admin-panel" hidden><div class="rv-actions"><label>Review status<select id="rv-admin-filter"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="test">Private tests</option></select></label><button id="rv-admin-refresh" class="rv-btn secondary">Refresh</button><button id="rv-admin-import" class="rv-btn secondary">Import / reconcile GitHub</button><button id="rv-admin-logout" class="rv-btn secondary">Sign out</button></div><div id="rv-admin-list" class="rv-review-list"></div><div class="rv-actions"><button id="rv-admin-prev" class="rv-btn secondary" hidden>Previous</button><button id="rv-admin-next" class="rv-btn secondary" hidden>Next</button></div></section></div>';
add('/reviews/admin','Review management — LogLens AI','Private administration for review moderation.',article('Review management','Authorized LogLens AI administrators only.',adminBody),{noindex:true,staticOnly:true});
add('/community','LogLens AI community — feedback, reviews and contributions','Share feedback, report problems, suggest features and request Apex access.',article('Community','Use the public project to help improve LogLens AI.',links([['/reviews','Read or write a review'],['/community/issue','Report a problem'],['/community/suggestion','Suggest a feature'],['/community/contribution','Contribute'],['/community/premium','Request Apex access']])));
for(const k of ['issue','suggestion','contribution','premium']){
 const f=GH.FORMS[k];
 add('/community/'+k,f.title+' — LogLens AI community',f.lede,article(f.title,f.lede,h('Information requested')+ul(f.fields.map(x=>x.label))+links([['https://github.com/LoglensAI/LogLens-AI/issues/new?template='+f.template,'Open GitHub form'],['/community','Community']])));
}
for(const [slug,label] of [['solo','Solo'],['team','Team'],['business','Business'],['enterprise','Enterprise'],['platform-licence','Platform licence'],['setup-and-training','Setup and training']]){
 add('/community/premium/'+slug,'Request '+label+' access — LogLens AI Apex','Request information about the proposed '+label+' plan.',article('Request '+label+' access','No payment is collected; limits, prices and entitlements are proposed.',link('/community/premium','Request premium access')+' · '+link('/pricing','Compare plans')),{noindex:true});
}
add('/audit','Free log-cost audit — LogLens AI','Request an observability cost review with customer-specific measurements; do not upload sensitive raw logs.',article('Free log-cost audit','Estimate savings using actual workload volumes and forwarding policy. A proposed Apex capability is bill reduction and a verifiable forwarding audit.',p('The interactive website contains the private audit form. Avoid submitting secrets or sensitive log data.')+link('/compare','Compare platforms')));
// Route inventory. A missing route must fail the build, never silently generate a homepage.
const requested=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const missing=requested.filter(x=>!map.has(x));if(missing.length)throw Error('Unimplemented sitemap routes: '+missing.join(', '));
const shell=read('LogLens AI.dc.html');
const body=shell.slice(shell.indexOf('<body>')+6,shell.lastIndexOf('</body>'));
const safeJson=(x)=>JSON.stringify(x).replace(/</g,'\\u003c');
const manifest={};
for(const [route,item] of map){
 const canonical=origin+route,title=item.title,desc=item.desc.slice(0,300);
 const og=item.poster?origin+item.poster:origin+'/og/home.png';
 const breadcrumbs=[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'}];
 if(route!=='/'){let parts=route.split('/').filter(Boolean);if(parts.length>1&&map.has('/'+parts[0]))breadcrumbs.push({'@type':'ListItem',position:2,name:map.get('/'+parts[0]).title.split(' — ')[0],item:origin+'/'+parts[0]});breadcrumbs.push({'@type':'ListItem',position:breadcrumbs.length+1,name:title.split(' — ')[0],item:canonical});}
 const org={'@type':'Organization','@id':origin+'/#org',name:'LogLens AI',url:origin+'/',logo:origin+'/assets/logo-ring-256.png',sameAs:['https://github.com/LoglensAI/LogLens-AI','https://pypi.org/project/loglensai/','https://hub.docker.com/r/loglensai/loglens']};
 const page={'@type':item.kind||'WebPage','@id':canonical+'#page',name:title,description:desc,url:canonical,publisher:{'@id':origin+'/#org'}};
 if(item.kind==='TechArticle')page.headline=title;
 if(item.kind==='SoftwareApplication'){page.applicationCategory='DeveloperApplication';page.operatingSystem='Linux, Windows, macOS';page.offers={'@type':'Offer',price:'0',priceCurrency:'USD'};}
 const ld={'@context':'https://schema.org','@graph':[org,page,{'@type':'BreadcrumbList',itemListElement:breadcrumbs}]};
 if(item.video)ld['@graph'].push({'@type':'VideoObject',...item.video});
 const staticNav='<header class="ll-static-nav"><a href="/"><img src="/assets/logo-ring-64.png" alt=""> LogLens AI</a>'+nav.slice(1).map(([u,t])=>link(u,t)).join('')+'</header>';
 const head='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><title>'+e(title)+'</title><meta name="description" content="'+e(desc)+'"><meta name="robots" content="'+(item.noindex?'noindex, nofollow':'index, follow, max-image-preview:large')+'"><link rel="canonical" href="'+e(canonical)+'"><link rel="icon" href="/assets/logo-ring-64.png"><link rel="stylesheet" href="/release.css"><meta property="og:type" content="website"><meta property="og:site_name" content="LogLens AI"><meta property="og:title" content="'+e(title)+'"><meta property="og:description" content="'+e(desc)+'"><meta property="og:url" content="'+e(canonical)+'"><meta property="og:image" content="'+e(og)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+e(title)+'"><meta name="twitter:description" content="'+e(desc)+'"><meta name="twitter:image" content="'+e(og)+'"><script type="application/ld+json" id="ll-route-jsonld">'+safeJson(ld)+'</script>'+(!item.staticOnly?'<script src="/support.js" defer></script><script src="/seo-enhance.js" defer></script>':'')+(route==='/reviews'||route==='/reviews/confirm'?'<script src="/review-fallback.js" defer></script>':route==='/reviews/admin'?'<script src="/review-admin.js" defer></script>':'');
 const staticBody='<div id="ll-static" class="ll-static">'+staticNav+'<main id="ll-static-main">'+item.body+'</main><footer>'+footer.map(([u,t])=>link(u,t)).join('')+'</footer></div>';
 const file=route==='/'?'index.html':route.slice(1)+'.html';
 write(file,'<!DOCTYPE html><html lang="en" data-ll-prerender><head>'+head+'</head><body style="margin:0">'+staticBody+(!item.staticOnly?body:'')+'</body></html>\n');
 manifest[route]={title,desc,canonical,og,noindex:!!item.noindex,ld};
}
write('route-metadata.json',JSON.stringify(manifest));
const indexed=[...map.values()].filter(x=>!x.noindex);
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexed.map(x=>'  <url><loc>'+e(origin+x.route)+'</loc></url>').join('\n')+'\n</urlset>\n');
write('404.html','<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — LogLens AI</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/release.css"></head><body style="margin:0"><main class="ll-static"><section class="ll-section"><h1>Page not found</h1><p>This address does not exist.</p><a href="/">Go home</a> · <a href="/docs">Documentation</a></section></main></body></html>');
console.log('Generated',map.size,'routes;',indexed.length,'indexable sitemap URLs; no catch-all soft 404.');
