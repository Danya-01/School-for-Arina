const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();await ctx.route(/unpkg\.com|fonts/,r=>r.fulfill({body:''}));
await ctx.route(/\/(abetka|blog|chess)\/b\d\/$/,async r=>{const res=await r.fetch();let h=await res.text();const i=h.lastIndexOf('}\n</script>');
 h=h.slice(0,i)+';window.__ev=s=>eval(s);'+h.slice(i);r.fulfill({response:res,body:h})});
for(const p of ["abetka/b2","blog/b1","blog/b2","chess/b1","chess/b2","chess/b3","chess/b4","chess/b5","chess/b6"]){const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('ERR',p,e.message));
await pg.goto('http://localhost:8767/'+p+'/');await pg.evaluate(()=>V4.ready);
const r=await pg.evaluate(async()=>{const M=__ev("M");let n=0;const sl=ms=>new Promise(r=>setTimeout(r,ms));
 for(let v=0;v<M.length;v++)for(let st=0;st<M[v].steps.length;st++){__ev(`ST.v=${v};ST.ms=freshMS();ST.ms.st=${st};enterStep(true)`);n++;await sl(280);const s=M[v].steps[st];if(s.why)__ev("praise")(s.why);
  if(p0=s.items)for(const it of (Array.isArray(s.items)?s.items:[]))if(it&&it.why)__ev("praise")(it.why)}
 return {n,want:V4.want.size,miss:[...V4.miss.keys()]}});
console.log(p,JSON.stringify(r));await pg.close()}
await b.close()})();
