'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const {watchReviews}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('review-client.js')).toString('base64'));
 const rows=Array.from({length:11},(_,i)=>({id:String(i+1)}));let data=rows,fail=false,polls=[],events=[],calls=[],stop;
 const original={fetch:global.fetch,document:global.document,setInterval:global.setInterval,clearInterval:global.clearInterval};
 global.document={hidden:false,addEventListener(){},removeEventListener(){}};
 global.setInterval=fn=>{polls.push(fn);return 1;};global.clearInterval=()=>{};
 global.fetch=async url=>{const n=Number(new URL(url,'https://local.invalid').searchParams.get('page'));calls.push(n);return{ok:!fail,json:async()=>({reviews:data.slice(n*5,n*5+5),hasMore:data.length>(n+1)*5})};};
 const ready=async condition=>{for(let i=0;i<100;i++){if(condition())return;await new Promise(r=>setImmediate(r));}throw Error('No pagination result');};
 const last=()=>events.at(-1);
 try{
  stop=watchReviews((r,more,page)=>events.push({ids:r.map(x=>x.id),more,page}),error=>events.push({error}));
  await ready(()=>last()?.page===0);assert.deepEqual(last().ids,['1','2','3','4','5']);assert(last().more);
  stop.next();await ready(()=>last().page===1);assert.deepEqual(last().ids,['6','7','8','9','10']);
  stop.next();await ready(()=>last().page===2);assert.deepEqual(last().ids,['11']);assert(!last().more);
  let len=calls.length;stop.next();await new Promise(r=>setImmediate(r));assert.equal(calls.length,len);
  stop.previous();await ready(()=>last().page===1);assert.deepEqual(last().ids,['6','7','8','9','10']);
  fail=true;stop.refresh();await ready(()=>Boolean(last().error));fail=false;stop.refresh();await ready(()=>last().page===1);
  data=[];polls[0]();await ready(()=>last().page===0&&last().ids.length===0);assert(!last().more);
  stop.stop();len=calls.length;polls[0]();assert.equal(calls.length,len);
  console.log('PASS client: automatic first page, five reviews per page, next/previous, final page, retry, withdrawal and shutdown');
 }finally{stop?.stop();Object.assign(global,original);}
})().catch(e=>{console.error(e);process.exitCode=1;});
