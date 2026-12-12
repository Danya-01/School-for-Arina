const pw=require('playwright');const fs=require('fs');const F='/home/claude/work/v4_miss.log';
const orig=pw.chromium.launch.bind(pw.chromium);
const hookPage=p=>{p.on('console',m=>{const t=m.text();if(t.startsWith('v4 miss: '))fs.appendFileSync(F,p.url()+'\t'+t.slice(9)+'\n')});p.on('pageerror',e=>fs.appendFileSync(F,'PAGEERROR '+p.url()+' '+e.message+'\n'))};
pw.chromium.launch=async(...a)=>{const b=await orig(...a);const nc=b.newContext.bind(b);b.newContext=async(...x)=>{const c=await nc(...x);c.on('page',hookPage);return c};
 const np=b.newPage.bind(b);b.newPage=async(...x)=>{const p=await np(...x);hookPage(p);return p};return b};
