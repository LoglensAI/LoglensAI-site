'use strict';
function version(value){const v=String(value||'').replace(/^v/,'');return /^\d+\.\d+\.\d+(?:[a-z0-9.+-]{1,30})?$/i.test(v)?v:null;}
async function get(url){
 const r=await fetch(url,{headers:{Accept:'application/json','User-Agent':'LogLens website'},signal:AbortSignal.timeout(6500)});
 if(!r.ok)throw new Error('upstream');return r.json();
}
module.exports=async(req,res)=>{
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 const [g,p]=await Promise.allSettled([get('https://api.github.com/repos/LoglensAI/LogLens-AI/releases/latest'),get('https://pypi.org/pypi/loglensai/json')]);
 const github=g.status==='fulfilled'&&!g.value.draft&&!g.value.prerelease?version(g.value.tag_name):null;
 const pypi=p.status==='fulfilled'?version(p.value.info?.version):null;
 res.setHeader?.('Cache-Control',github&&pypi?'public, max-age=60, s-maxage=300':'no-store');
 return res.status(200).json({github,pypi,verifiedTarget:github==='1.0.0'&&pypi==='1.0.0'});
};
