// Шахи, блоки 2–6: повне проходження на двох пристроях (A — планшет Аріни, C — тато) з MQTT-заглушкою
const {chromium}=require('playwright');const fs=require('fs');const {Chess}=require('/tmp/cj/package/chess.js');
const mock=fs.readFileSync('/home/claude/work/mockbase.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const F="abcdefgh",I=n=>(8-(+n[1]))*8+F.indexOf(n[0]);const S='/home/claude/work/';
function solveOld(it){for(const m of new Chess(it.fen).moves({verbose:true})){const h=new Chess(it.fen);const mv=h.move(m);const recap=h.moves({verbose:true}).some(x=>x.to===m.to);let ok=false;
 switch(it.goal){case"capfree":ok=!!mv.captured&&!recap;break;case"rescue":ok=m.from===it.piece&&!recap;break;case"mate":ok=h.in_checkmate();break;case"king":ok=mv.piece==="k";break;case"block":ok=mv.piece!=="k"&&!mv.captured;break;case"capture":ok=!!mv.captured;break;case"any":ok=true;break;case"sol":ok=m.from+m.to===it.sol.slice(0,4);break}
 if(ok)return m.from+m.to}return null}
const mateIn1=fen=>{for(const m of new Chess(fen).moves({verbose:true})){const h=new Chess(fen);h.move(m);if(h.in_checkmate())return m.from+m.to}return null};
const blks=(process.argv[2]||"2,3,4,5,6").split(",").map(Number);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1024,height:1366}});await ctx.route(/unpkg\.com|fonts/,r=>r.fulfill({body:''}));await ctx.addInitScript(mock);
await ctx.route(/\/chess\/b\d\/$/,async r=>{const res=await r.fetch();let h=await res.text();const i=h.lastIndexOf('}\n</script>');h=h.slice(0,i)+';window.__ev=s=>eval(s);'+h.slice(i);r.fulfill({response:res,body:h})});
const errs=[],spoken=[];const a=await ctx.newPage(),c=await ctx.newPage();
for(const p of[a,c]){p.on('pageerror',e=>errs.push(p.url()+' '+e.message));p.on('dialog',d=>d.accept('56'));p.on('console',m=>{if(m.text().startsWith('v4 miss'))spoken.push(m.text())})}
await a.goto('http://localhost:8767/chess/');await c.goto('http://localhost:8767/chess/');await a.waitForTimeout(600);
console.log('list',await a.$$eval('[data-lock]',e=>e.map(x=>x.dataset.go+':'+x.className.includes('locked'))),'skills',await a.$$eval('#skills li',e=>e.length));
await a.screenshot({path:S+'c6list.png',fullPage:true});
const ev=(p,s)=>p.evaluate(s=>window.__ev(s),s);
const click=async(p,uci)=>{await p.click(`.sq[data-sq="${I(uci.slice(0,2))}"]`);await p.click(`.sq[data-sq="${I(uci.slice(2,4))}"]`)};
const rnd=fen=>{const ms=new Chess(fen).moves({verbose:true});const m=ms[Math.floor(Math.random()*ms.length)];return m.from+m.to};
let shots=0;
for(const blk of blks){
 await a.goto(`http://localhost:8767/chess/b${blk}/`);await c.goto(`http://localhost:8767/chess/b${blk}/`);await c.waitForTimeout(400);
 await a.click('#goBtn');await c.click('#goBtn');
 const nM=await ev(c,"M.length");
 for(let m=0;m<nM;m++){await c.click(`.mis[data-m="${m}"]`);await c.waitForTimeout(150);let guard=0,wrongDone=false;
  while(guard++<200){
   if(await c.$('.win'))break;
   if(await c.$('#ni')){await c.click('#ni');continue}
   const s=await ev(c,"(()=>{const s=M[ST.v].steps[ST.ms.st];return {k:s.k,set:s.set,play:s.play,vs:s.vs}})()");
   const ms=await ev(c,"JSON.parse(JSON.stringify(ST.ms))");
   if(s.k==="move"){const it=await ev(c,`DATA.tasks["${s.set}"][ST.ms.i]`);
    if(ms.solved){await c.click('#nx').catch(()=>{});continue}
    const cur=ms.gf||it.fen;
    if(new Chess(cur).turn()!==new Chess(it.fen).turn()){await c.waitForTimeout(1100);continue}
    if(!wrongDone&&it.ok&&it.goal!=="mate"){/* одна неправильна спроба — перевірка підказки */const all=new Chess(cur).moves({verbose:true}).map(x=>x.from+x.to).filter(x=>!it.ok.includes(x));
     if(all.length){wrongDone=true;await click(c,all[0]);const fb=await c.textContent('.msg');if(!fb.trim())console.log('NO FEEDBACK',blk,m,it.goal);if(shots<3&&blk>=4){await c.screenshot({path:S+`c${blk}fb${shots}.png`});shots++}continue}}
    const mv=it.goal==="line"?it.line[ms.li*2]:it.ok&&it.goal!=="mate"?it.ok[0]:it.goal==="mate"?mateIn1(cur):solveOld(it);
    if(!mv){console.log('NO SOLUTION',blk,m,it);break}
    await click(c,mv);await c.waitForTimeout(60);continue}
   if(s.k==="play"){const P=await ev(c,`DATA.play["${s.play}"]`);
    if(ms.res==="win"){await c.click('#nx');continue}
    if(!ms.gh.length){/* два ходи проти бота, повернення ходу */for(let k=0;k<2;k++){const f=await ev(c,"ST.ms.gf")||P.fen;await click(c,rnd(f));await c.waitForTimeout(1100)}
     const before=await ev(c,"ST.ms.gh.length");await c.click('#gUndo');const after=await ev(c,"ST.ms.gh.length");console.log('play',s.play,'moves',before,'undo->',after,'bot replied',(await ev(c,"new Chess(ST.ms.gf||'"+P.fen+"').turn()")));
     if(s.play==="queen"){await ev(c,`(ST.ms.gf="k7/8/1K6/8/8/8/8/2Q5 w - - 0 1",ST.ms.gh.push("${P.fen}"),commit())`);await click(c,"c1c7");console.log('stalemate res',await ev(c,"ST.ms.res"),'|',(await c.textContent('.msg')).trim());await c.click('#gNew')}
     const mf=s.play==="rooks"?"6k1/R7/8/8/8/8/8/1R5K w - - 0 1":"7k/8/6K1/8/8/8/8/3Q4 w - - 0 1";await ev(c,`(ST.ms.gf="${mf}",ST.ms.gh.push("${P.fen}"),commit())`);await click(c,mateIn1(mf));console.log('play win',await ev(c,"ST.ms.res"));
     if(blk===6&&shots<6){await c.screenshot({path:S+`c6play${shots}.png`});shots++}continue}
    console.log('play stuck',ms);break}
   if(s.k==="game"){if(ms.res){await (s.vs==="bot"?a:c).click('#nx');await c.waitForTimeout(300);continue}
    if(s.vs==="bot"){for(let k=0;k<3;k++){const f=await ev(a,"ST.ms.gf")||new Chess().fen();await click(a,rnd(f));await a.waitForTimeout(1200)}
     console.log('bot game plies',await ev(a,"ST.ms.gh.length"),'turn',await ev(a,"new Chess(ST.ms.gf).turn()"),'C sees same',(await ev(a,"ST.ms.gf"))===(await ev(c,"ST.ms.gf")));
     await a.click('#gUndo');console.log('undo turn',await ev(a,"new Chess(ST.ms.gf).turn()"),'gh',await ev(a,"ST.ms.gh.length"));
     const sm="r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";await ev(a,`(ST.ms.gf="${sm}",commit())`);await click(a,"h5f7");await a.waitForTimeout(300);console.log('bot game res',await ev(a,"ST.ms.res"),await a.textContent('.turn'));
     if(shots<8){await a.screenshot({path:S+`c6game${shots}.png`});shots++}continue}
    /* партія з татом: білі — Аріна (A), чорні — тато (C) */
    for(let k=0;k<20;k++){const p=k%2?c:a;await p.waitForTimeout(150);const f=await ev(p,"ST.ms.gf")||new Chess().fen();if(await ev(p,"ST.ms.res"))break;if(new Chess(f).turn()!==(k%2?"b":"w")){console.log('turn mismatch',k);break}await click(p,rnd(f))}
    await c.waitForTimeout(300);console.log('dad game plies',await ev(c,"ST.ms.gh.length"),'sync',(await ev(a,"ST.ms.gf"))===(await ev(c,"ST.ms.gf")),'res',await ev(c,"ST.ms.res"));
    await c.screenshot({path:S+'c6dad.png'});await c.click('#nx');continue}
   if(await c.$('.chk button')){const n=(await c.$$('.chk button')).length;for(let k=0;k<n;k++)await c.click(`.chk button[data-i="${k}"]`);await c.click('#nx');continue}
   if(await c.$('.opts .opt')){const n=(await c.$$('.opts .opt')).length;for(let k=0;k<n;k++){if(await c.$('#nx'))break;await c.click(`.opts .opt[data-i="${k}"]`)}if(await c.$('#nx'))await c.click('#nx');continue}
   if(await c.$('.diploma')){await c.screenshot({path:S+'c6diploma.png'});}
   if(await c.$('#nx')){await c.click('#nx');continue}
   console.log('stuck',blk,m,s);break}
  if(!(await c.$('#toMap'))){console.log('NOWIN',blk,m);break}await c.click('#toMap');}
 await a.waitForTimeout(300);console.log('block',blk,'A stars',await a.textContent('#sStars'),'done',await a.textContent('#sDone'),'C',await c.textContent('#sDone'));
 if(blk>=4){await c.screenshot({path:S+`c${blk}map.png`})}
}
await a.goto('http://localhost:8767/chess/');await a.waitForTimeout(500);console.log('list after',await a.$$eval('[data-lock]',e=>e.map(x=>x.dataset.go+':'+x.className.includes('locked')+'|'+x.querySelector('.prog').textContent)),'skills on',await a.$$eval('#skills li.on',e=>e.length));
await a.screenshot({path:S+'c6list2.png',fullPage:true});
await a.goto(`http://localhost:8767/chess/b${blks[blks.length-1]}/`);await a.click('.ll-btn');console.log((await a.inputValue('.ll-box textarea')).slice(0,1800));
console.log('voice misses',[...new Set(spoken)].slice(0,30));console.log('errors',errs);await b.close()})();
