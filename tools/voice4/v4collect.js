const {chromium}=require('playwright');const fs=require('fs');
const pages={"abetka/b2":"abetka2","blog/b1":"blog1","blog/b2":"blog2","chess/b1":"chess1","chess/b2":"chess2","chess/b3":"chess3","chess/b4":"chess4","chess/b5":"chess5","chess/b6":"chess6","abetka/b1":"abetka1"};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();await ctx.route(/unpkg\.com|fonts/,r=>r.fulfill({body:''}));
await ctx.route(/\/(abetka|blog|chess)\/b\d\/$/,async r=>{const res=await r.fetch();let h=await res.text();const i=h.lastIndexOf('}\n</script>');
 h=h.slice(0,i)+';window.__X={M:typeof M!=="undefined"?M:null,ST:typeof ST!=="undefined"?ST:null,EX:[typeof GOALQ!=="undefined"?GOALQ:null,typeof WHY!=="undefined"?WHY:null,typeof FB!=="undefined"?FB:null,typeof RULE!=="undefined"?RULE:null,typeof TXT!=="undefined"?TXT:null]};'+h.slice(i);r.fulfill({response:res,body:h})});
const out={};
for(const [p,key] of Object.entries(pages)){const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('ERR',p,e.message));await pg.goto('http://localhost:8767/'+p+'/');await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const X=window.__X;if(!X||!X.M)return null;const res=new Set();const cy=/[а-яіїєґ]/i;const seen=new Set();
 const add=v=>{if(typeof v==="string"&&cy.test(v))res.add(v)};
 const call=f=>{try{return f()}catch(e){return null}};
 function walk(o,d){if(d>9||o==null||typeof o!=="object"||seen.has(o))return;seen.add(o);
  if(Array.isArray(o)){o.forEach(x=>walk(x,d+1));return}
  for(const k of ["q","why","say","a"]){add(o[k])}
  if(o.txt!=null)add(typeof o.txt==="function"?call(o.txt):o.txt);
  if(typeof o.line==="function"&&o.q)add(o.q+" "+call(o.line));
  if(o.k==="say"&&typeof o.line==="function")add(call(o.line));
  for(const k in o){if(typeof o[k]==="object")walk(o[k],d+1)}}
 walk(X.M,0);
 const deep=o=>{if(!o)return;if(typeof o==="string")add(o);else if(typeof o==="object")Object.values(o).forEach(deep)};(X.EX||[]).forEach(deep);
 return [...res]});
out[key]=r;console.log(p,r&&r.length);await pg.close()}
fs.writeFileSync('/home/claude/work/v4_static.json',JSON.stringify(out,null,1));await b.close()})();
