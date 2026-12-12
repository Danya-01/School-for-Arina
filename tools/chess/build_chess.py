"""Збирає шахові блоки 2–6 зі сторінки блоку 1 (спільний дизайн, синхронізація, голос, звіт)."""
import json,os
SITE='/home/claude/site/'
W='/home/claude/work/'
def R(s,o,n,cnt=1):
    c=s.count(o); assert c==cnt,(c,o[:90]); return s.replace(o,n)
DATA=json.load(open(W+'chess_data_all.json'))
common=open(W+'c23common.js',encoding='utf-8').read().replace('/*__DATA__*/null',json.dumps(DATA,ensure_ascii=False).replace('<','\\u003c'))
ext=open(W+'c456ext.js',encoding='utf-8').read()
PREP='''
/* підготовка кроків */
M.forEach(m=>m.steps.forEach(s=>{
 if(s.k==="card"&&s.fen)s.demo={pc:fenPc(s.fen)};
 if(s.k==="tap"&&s.att!=null){const a=DATA.att[s.att];s.q=a.q;s.pc=fenPc(a.fen);s.ok=a.ok.map(sqI);s.all=true;s.why="Так! Зіркове око все бачить!"}
 else if(s.k==="tap"){s.pc=fenPc(s.fen);s.ok=s.ok.map(sqI);s.all=s.ok.length>1;s.why=s.why||"Так! Саме ця фігура дає шах."}
 if(s.k==="pick"&&s.show!=null)s.demo={pc:fenPc((typeof s.show==="string"?DATA.sh[s.show]:DATA.show[s.show]).fen)};
}));
const BADGE=i=>({w:M[i].w,p:M[i].p});
'''
SETNAME0='const SETNAME={cap:"Забери безкоштовне",rescue:"Врятуй фігуру",exam2:"Іспит",lich_hang:"Lichess",check1:"Втеча від шаху",mate1:"Мат в 1 хід",lich_m1a:"Lichess, мат в 1",lich_m1b:"Lichess, мат в 1"};\nconst WHY={capfree:"Так! Забрала безкоштовно — її ніхто не захищав!",sol:"Так! Забрала те, що суперник залишив без захисту!",rescue:"Врятовано! Тут фігура в безпеці.",mate:"Мат! 🏁 Чудово!",king:"Король утік! Він у безпеці.",block:"Закрилася! Король у безпеці.",capture:"З’їла нападника! Король у безпеці.",any:"Король у безпеці!"};\n'

# ---------- відмальовка нових видів кроків ----------
NEWR=r'''else if(s.k==="move"){const L=DATA.tasks[s.set],it=L[ms.i],last=ms.i+1>=L.length;
 const cur=ms.solved&&ms.after?ms.after:(ms.gf||it.fen),g=new Chess(cur),side=new Chess(it.fen).turn(),flip=side==="b",pc=fenPc(cur);
 const waiting=!ms.solved&&g.turn()!==side;
 const dots=ms.sel>=0&&!ms.solved&&!waiting?g.moves({square:sqN(ms.sel),verbose:true}).map(m=>sqI(m.to)):[];
 const lm=ms.last.length===2?ms.last:it.pre?[sqI(it.pre.slice(0,2)),sqI(it.pre.slice(2,4))]:[];
 const fbk=ms.fb.startsWith("illegal:")?FB.illegal+RULE[ms.fb.slice(8)]:(FB[ms.fb]||"");
 const nl=it.goal==="line"?(it.line.length+1)/2:0;
 body=bub(esc(goalQ(it)+(it.pre&&!ms.gf&&!ms.solved?" "+TXT.pre:"")))+
 `<p class="cinfo"><span>Задача ${ms.i+1} з ${L.length}</span><span>Ти граєш ${side==="w"?"⚪ білими":"⚫ чорними"}</span>${nl?`<span>Хід ${Math.min(ms.li+1,nl)} з ${nl}</span>`:""}${it.id?`<span>Lichess</span>`:""}</p>`+
 board({pc,dots,sel:ms.sel,last:lm,mark:it.goal==="rescue"&&!ms.solved?[sqI(it.piece)]:[],good:ms.solved?[ms.last[1]]:[],click:!ms.solved&&!waiting,flip})+
 `<div class="msg">${ms.solved?`<span class="ok">${esc(WHY[goalKey(it)])}</span>`:waiting?`<span style="color:var(--soft)">${esc(TXT.think)}</span>`:fbk?`<span class="no">${esc(fbk)}</span>`:ms.sel<0?`<span style="color:var(--soft)">Натисни свою фігуру, потім клітинку.</span>`:""}</div>`+
 (ms.solved?`<div class="row c">${last?`<button class="btn main big" id="nx">Далі ▶</button>`:`<button class="btn main big" id="ni">Наступна задача ▶</button>`}</div>`:"")}
else if(s.k==="play"||s.k==="game"){const isPlay=s.k==="play",P=isPlay?DATA.play[s.play]:null,cur=ms.gf||(isPlay?P.fen:START),g=new Chess(cur),over=!!ms.res;
 const RES=isPlay?TXT.play:s.vs==="dad"?TXT.dad:TXT.bot,opp=s.vs==="dad"?"Тато":"Котик-бот";
 const canMove=!over&&(isPlay||s.vs==="bot"?g.turn()==="w":true);
 const dots=ms.sel>=0&&canMove?g.moves({square:sqN(ms.sel),verbose:true}).map(m=>sqI(m.to)):[];
 const n=isPlay?ms.gh.length:Math.floor((ms.gh.length+(s.vs==="dad"?1:0))/(s.vs==="dad"?2:1));
 body=bub(esc(s.q))+
 (isPlay?`<p class="cinfo"><span>Хід ${ms.gh.length} з ${P.max}</span><span>Ти граєш ⚪ білими</span></p>`:
  `<div class="turn">${over?esc(RES[ms.res]):(g.in_check()?"⚠️ "+TXT.check+" ":"")+(g.turn()==="w"?"Хід: ⚪ Аріна (білі)":"Хід: ⚫ "+opp+" (чорні)")}</div>`)+
 board({pc:fenPc(cur),dots,sel:ms.sel,last:ms.last,click:canMove,good:isPlay&&hintMv&&!over?[sqI(hintMv.from),sqI(hintMv.to)]:[]})+
 `<div class="msg">${over&&isPlay?`<span class="${ms.res==="win"?"ok":"no"}">${esc(RES[ms.res])}</span>`:!over&&g.turn()==="b"&&(isPlay||s.vs==="bot")?`<span style="color:var(--soft)">${esc(TXT.think)}</span>`:ms.fb.startsWith("illegal:")?`<span class="no">${esc(FB.illegal+RULE[ms.fb.slice(8)])}</span>`:isPlay&&g.in_check()?`<span class="ok">${esc(TXT.check)}</span>`:""}</div>`+
 `<div class="row c">${isPlay&&!over&&g.turn()==="w"?`<button class="btn" id="gHint">💡 Підказка</button>`:""}${ms.gh.length&&!(over&&(ms.res==="win"||ms.res==="w"))?`<button class="btn" id="gUndo">↩ Повернути хід</button>`:""}${ms.gh.length?`<button class="btn" id="gNew">🔄 ${isPlay?"Почати знову":"Нова партія"}</button>`:""}${!over&&g.turn()==="b"&&(isPlay||s.vs==="bot")&&!botTimer?`<button class="btn" id="gBot">▶ Хід суперника</button>`:""}${(isPlay?ms.res==="win":over||(s.vs==="dad"&&ms.gh.length>=20))?`<button class="btn main big" id="nx">Далі ▶</button>`:""}</div>`}
view.innerHTML=`<div class="card">${head}'''

NEWW=r'''if(s.k==="move"){const L=DATA.tasks[s.set],it=L[ms.i],label=SETNAME[s.set]+", задача "+(ms.i+1),side=new Chess(it.fen).turn();
 const ni=$("ni");if(ni)ni.onclick=()=>{const st=ms.st,i=ms.i+1;ST.ms=freshMS();ST.ms.st=st;ST.ms.i=i;commit();talk(goalQ(L[i]))};
 const g0=new Chess(ms.gf||it.fen);
 if(!ms.solved&&it.goal==="line"&&g0.turn()!==side&&!lineTimer)lineTimer=setTimeout(()=>{lineTimer=null;if(ST.ms!==ms||ms.solved)return;const g=new Chess(ms.gf||it.fen);if(g.turn()===side)return;
  const r=it.line[ms.li*2+1];if(!r)return;const mv=g.move({from:r.slice(0,2),to:r.slice(2,4),promotion:it.promo[ms.li*2+1]||"q"});if(!mv)return;ms.gf=g.fen();ms.li++;ms.last=[sqI(mv.from),sqI(mv.to)];commit();talk(TXT.your)},900);
 if(!ms.solved&&g0.turn()===side)view.querySelectorAll(".sq").forEach(b=>b.onclick=()=>{const i=+b.dataset.sq,name=sqN(i),g=new Chess(ms.gf||it.fen),p=g.get(name);
  if(p&&p.color===side){ms.sel=ms.sel===i?-1:i;ms.fb="";commit();return}
  if(ms.sel<0){if(p){ms.fb="own";commit()}return}
  const from=sqN(ms.sel),pt=g.get(from).type.toUpperCase(),mv=g.move({from,to:name,promotion:"q"});
  if(!mv){ms.fb="illegal:"+pt;ms.tried=true;LG("err",label,"хід не за правилами ("+PNAME[pt]+")");commit();talk(FB.illegal+RULE[pt]);return}
  const uci=mv.from+mv.to,recap=g.moves({verbose:true}).some(x=>x.to===name);let ok=false,fb="";
  if(it.goal==="line"){const fin=ms.li*2>=it.line.length-1;ok=uci===it.line[ms.li*2]||(fin&&it.mate&&g.in_checkmate());fb="line";
   if(ok&&!fin){ms.gf=g.fen();ms.last=[ms.sel,i];ms.sel=-1;ms.fb="";LG("note",label,"перший хід знайдено");commit();return}}
  else if(Array.isArray(it.ok)&&it.goal!=="mate"){ok=it.ok.includes(uci);fb=it.goal}
  else switch(it.goal){case"capfree":ok=!!mv.captured&&!recap;fb=mv.captured?"capdef":"capnone";break;
   case"rescue":ok=from===it.piece&&!recap;fb=from!==it.piece?"rescwrong":"rescstill";break;
   case"mate":ok=g.in_checkmate();fb=g.in_check()?"matecheck":"matenone";break;
   case"king":ok=mv.piece==="k";fb="king";break;
   case"block":ok=mv.piece!=="k"&&!mv.captured;fb="block";break;
   case"capture":ok=!!mv.captured;fb="capture";break;
   case"any":ok=true;break;
   case"sol":ok=uci===it.sol.slice(0,4);fb="sol";break}
  if(!ok&&g.in_stalemate())fb="stale";
  if(ok){ms.solved=true;ms.after=g.fen();ms.last=[ms.sel,i];ms.sel=-1;ms.fb="";LG("ok",label,ms.tried?"після помилки":"");if(!ms.tried)star();burst();praise(WHY[goalKey(it)])}
  else{ms.fb=fb;ms.tried=true;ms.sel=-1;LG("err",label,FB[fb]?FB[fb].split(/[.!—]/)[0]:"не той хід");talk(FB[fb]||"")}
  commit()})}
if(s.k==="play"||s.k==="game"){const isPlay=s.k==="play",P=isPlay?DATA.play[s.play]:null,start=isPlay?P.fen:START,vsBot=isPlay||s.vs==="bot";
 const label=isPlay?M[ST.v].t:s.vs==="dad"?"партія з татом":"партія з Котиком-ботом",RES=isPlay?TXT.play:s.vs==="dad"?TXT.dad:TXT.bot;
 const finish=r=>{ms.res=isPlay?(r==="w"?"win":r==="stale"?"stale":"lost"):r;const won=ms.res==="win"||ms.res==="w";
  LG(won?"ok":"note",label,won?"перемога":RES[ms.res]);if(won){if(!ms.tried)star();star();burst();praise(RES[ms.res])}else talk(RES[ms.res])};
 const doBot=()=>{botTimer=null;botDue=false;if(ST.ms!==ms||ms.res)return;const g=new Chess(ms.gf||start);if(g.turn()!=="b")return;const m=(isPlay?botKing:botGame)(g);if(!m)return;g.move(m);
  ms.gf=g.fen();ms.last=[sqI(m.from),sqI(m.to)];if(isPlay&&m.captured){ms.res="lost";LG("err",label,"фігуру з’їли");talk(RES.lost)}else{const r=gameOver(g);if(r)finish(r);else if(g.in_check())talk(TXT.check)}commit()};
 const g0=new Chess(ms.gf||start);
 if(vsBot&&!ms.res&&g0.turn()==="b"&&botDue&&!botTimer)botTimer=setTimeout(doBot,800);
 const gb=$("gBot");if(gb)gb.onclick=()=>doBot();
 const gh=$("gHint");if(gh)gh.onclick=()=>{hintMv=hintFor(ms.gf||start);ms.tried=true;LG("note",label,"підказка");render();talk(TXT.hint)};
 const nw=$("gNew");if(nw)nw.onclick=()=>{hintMv=null;ms.gf="";ms.gh=[];ms.res="";ms.sel=-1;ms.last=[];ms.fb="";ms.tried=true;LG("note",label,"почали знову");commit()};
 const un=$("gUndo");if(un)un.onclick=()=>{hintMv=null;const h=ms.gh.pop();if(h){ms.gf=h;ms.res="";ms.sel=-1;ms.last=[];ms.fb="";ms.tried=true;botDue=false;if(botTimer){clearTimeout(botTimer);botTimer=null}LG("note",label,"повернули хід")}commit()};
 if(!ms.res&&(!vsBot||g0.turn()==="w"))view.querySelectorAll(".sq").forEach(b=>b.onclick=()=>{const i=+b.dataset.sq,name=sqN(i),g=new Chess(ms.gf||start),p=g.get(name);
  if(p&&p.color===g.turn()){ms.sel=ms.sel===i?-1:i;ms.fb="";commit();return}
  if(ms.sel<0)return;
  const from=sqN(ms.sel),pt=g.get(from).type.toUpperCase(),before=g.fen(),mv=g.move({from,to:name,promotion:"q"});
  if(!mv){ms.fb="illegal:"+pt;ms.sel=-1;LG("err",label,"хід не за правилами ("+PNAME[pt]+")");commit();talk(FB.illegal+RULE[pt]);return}
  hintMv=null;ms.gh.push(before);if(ms.gh.length>300)ms.gh.shift();ms.gf=g.fen();ms.last=[ms.sel,i];ms.sel=-1;ms.fb="";
  const r=gameOver(g);if(r)finish(r);else if(isPlay&&ms.gh.length>=P.max){ms.res="limit";LG("err",label,"закінчились ходи");talk(RES.limit)}else if(vsBot)botDue=true;else if(g.in_check())talk(TXT.check);
  commit()})}
if(s.k==="tap")'''

SANITIZE=r'''ms.i=Math.max(0,int(m.i,9));ms.solved=m.solved===true;ms.after=typeof m.after==="string"&&FENRE.test(m.after)?m.after:"";ms.fb=typeof m.fb==="string"&&/^(illegal:[KQRBNP]|capdef|capnone|rescwrong|rescstill|matecheck|matenone|king|block|capture|sol|own|promo|castle|ep|stale|center|develop|stopmate|fork|line|capfree)?$/.test(m.fb)?m.fb:"";
ms.gf=typeof m.gf==="string"&&FENRE.test(m.gf)?m.gf:"";ms.li=Math.max(0,int(m.li,9));ms.gh=Array.isArray(m.gh)?m.gh.filter(x=>typeof x==="string"&&FENRE.test(x)).slice(-300):[];ms.res=["win","stale","lost","limit","w","b","draw"].includes(m.res)?m.res:"";
{const stp2=ST.v>=0?M[ST.v].steps[ms.st]:null;if(stp2&&stp2.k==="move"&&ms.i>=DATA.tasks[stp2.set].length)ms.i=0}
ms.pb=typeof m.pb==="string"'''

TIPS='''<details class="card dad"><summary>Для тата: як Аріна може займатися сама</summary>
<ul class="tips">
<li><b>Самостійно.</b> Блок зроблено так, щоб Аріна могла проходити його без вас: кожне завдання пояснює саме себе, а на помилку сайт відповідає правилом — і вимовляє його вголос.</li>
<li><b>Голос.</b> Усі завдання, підказки й похвала звучать записаним голосом, однаково на будь-якому пристрої. Кнопка 🔊 біля завдання повторює його.</li>
<li><b>Звіт уроку.</b> Після самостійного заняття натисніть «📋 Звіт уроку» на її або своєму пристрої й надішліть мені — я подивлюсь, що вийшло, а що варто повторити.</li>
<li><b>Повернутися можна завжди.</b> Пройдені місії залишаються на мапі: їх можна пройти ще раз для повторення.</li>
</ul>
<p class="src">Методика — за мотивами відкритого проєкту <a href="https://github.com/artemiimillier/gambitik" target="_blank" rel="noopener">«Гамбитик»</a>. Задачі з відкритої бази <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noopener">Lichess</a> (CC0). Правила ходів — бібліотека chess.js (BSD-2).</p>'''

CSS='''.sq.mark{box-shadow:inset 0 0 0 5px #ffb400}
.diploma{margin:14px auto 4px;max-width:440px;text-align:center;background:linear-gradient(160deg,#fff8e1,#ffe9f4);border:6px double #e3a72f;border-radius:22px;padding:18px 16px;color:#4a2a6b}
.diploma .dt{font:900 30px Rubik,sans-serif;color:#c27c0e}.diploma .dn{font:900 40px Rubik,sans-serif;margin:6px 0 0}.diploma .dd{font-weight:800;font-size:20px;color:#8f6bff}
.diploma p{font-weight:700;margin:10px 0 6px}.diploma .ds{font-size:30px;letter-spacing:6px}
.sq.last{'''

BLOCKS=[(2,'c2content.js','Зіркове око','Аріно, сьогодні в тебе з’явиться зіркове око: ти побачиш усі удари й забереш те, що погано лежить!','[[MUR,"♚"],[GUD,"👀"],[ZEF,"🎯"],[SON,"🏆"]]'),
 (3,'c3content.js','Шах і мат','Аріно, сьогодні ти навчишся ставити шах і мат — як справжня шахістка!','[[MUR,"♚"],[GUD,"👀"],[ZEF,"🎯"],[SON,"🏆"]]'),
 (4,'c4content.js','Особливі ходи','Аріно, сьогодні ти дізнаєшся секретні правила шахів: як пішак стає ферзем і як король ховається!','[[MUR,"👑"],[GUD,"🏰"],[LIZ,"🥷"],[SON,"🤝"]]'),
 (5,'c5content.js','Як почати партію','Аріно, сьогодні ти навчишся правильно починати партію і робити вилку!','[[MUR,"🌟"],[GUD,"🎯"],[LIZ,"🛡️"],[SON,"🍴"]]'),
 (6,'c6content.js','Перша справжня партія','Аріно, це фінал шахової школи: мат турами й ферзем, ціла партія — і диплом шахістки!','[[GUD,"🪜"],[ZEF,"👸"],[LIZ,"🤖"],[SON,"🏆"]]')]
for blk,content,title,splash,crew in BLOCKS:
    s=open(SITE+'chess/b1/index.html',encoding='utf-8').read()
    s=R(s,'<title>Шахи · Блок 1</title>',f'<title>Шахи · Блок {blk}</title>')
    s=R(s,'<span class="sign">Блок 1 · «Знайомство з шахами»</span>',f'<span class="sign">Блок {blk} · «{title}»</span>')
    s=R(s,'<h1 style="color:var(--sunInk)">Шахове королівство</h1>',f'<h1 style="color:var(--sunInk)">{title}</h1>')
    s=R(s,'Аріно, сьогодні ти дізнаєшся, як ходять шахові фігури, і зіграєш першу гру з татом!',splash)
    s=R(s,'<script src="https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js"></script>','<script src="https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js"></script>\n<script src="../../vendor/chess-0.10.3.js"></script>')
    a=s.index('/* ---------- зміст шахів, блок 1'); b=s.index('function lvStart(')
    s=s[:a]+common+'\n'+SETNAME0+ext+'\n'+open(W+content,encoding='utf-8').read()+PREP+'\n'+s[b:]
    s=R(s,'lvok:false,pb:"",turn:"w",hist:[],win:"",last:[]});','lvok:false,pb:"",turn:"w",hist:[],win:"",last:[],i:0,solved:false,after:"",fb:"",gf:"",li:0,gh:[],res:""});')
    s=s.replace('"chess1-state"',f'"chess{blk}-state"').replace('"chess1-seq"',f'"chess{blk}-seq"')
    s=R(s,'T="abetka-pryhoda/"+KEY+"/chess1/"',f'T="abetka-pryhoda/"+KEY+"/chess{blk}/"')
    s=R(s,'clientId:"chess1-"+ME',f'clientId:"chess{blk}-"+ME')
    s=R(s,'PAGE="chess1"',f'PAGE="chess{blk}"')
    s=R(s,'LL.ev("chess1",',f'LL.ev("chess{blk}",')
    s=R(s,'V4.init(AC,"../../audio/v4/chess1")',f'V4.init(AC,"../../audio/v4/chess{blk}")')
    s=R(s,'.sq.last{',CSS)
    s=R(s,'body=bub(esc(s.q))+`<div class="opts">${s.o.map((o,i)=>{','body=bub(esc(s.q))+(s.demo?board(s.demo):"")+`<div class="opts">${s.o.map((o,i)=>{')
    s=R(s,'view.innerHTML=`<div class="card">${head}<div class="stage">',NEWR+'<div class="stage">')
    s=R(s,'if(s.k==="tap"){const solved=()=>',NEWW.replace('if(s.k==="tap")','if(s.k==="tap"){const solved=()=>'),1)
    s=R(s,'ms.pb=typeof m.pb==="string"',SANITIZE)
    # голос: що звучить на початку кроку і за кнопкою 🔊
    s=R(s,'if(speakIt&&!ST.ms.fin){const t=s.k==="card"?s.txt:s.k==="say"?s.q+" "+s.line():s.q||"";',
          'if(speakIt&&!ST.ms.fin){const t=s.say||(s.k==="card"?s.txt:s.k==="say"?s.q+" "+s.line():s.k==="move"?goalQ(DATA.tasks[s.set][ST.ms.i||0]):s.q||"");')
    s=R(s,'const h=$("hear");if(h)h.onclick=()=>talk(s.k==="card"?s.txt:s.k==="say"?s.q+" "+s.line():s.q);',
          'const h=$("hear");if(h)h.onclick=()=>talk(s.say||(s.k==="move"?goalQ(DATA.tasks[s.set][ms.i]):s.k==="card"?s.txt:s.q));')
    # список умінь (диплом)
    s=R(s,'<button class="btn good big" id="nx">Моє перше відео готове! ⭐</button>','<button class="btn good big" id="nx">${esc(s.btn||"Готово! ⭐")}</button>')
    s=R(s,'Можна відмічати вдома, коли знімаєш.</p>','${esc(s.note||"")}</p>')
    # мапа блоку
    a=s.index('view.innerHTML=`<div class="card" style="margin-bottom:18px"><h2>Блок 1 · «Знайомство з шахами»</h2>'); b=s.index('<div class="map">',a)
    s=s[:a]+'view.innerHTML=`<div class="card" style="margin-bottom:18px"><h2>${BTITLE}</h2><p style="margin:0;font-weight:700;color:var(--soft)">${BINTRO}</p></div>\n'+s[b:]
    s=R(s,'${ST.score.w+ST.score.b?`<p class="cinfo"><span>Пішаковий бій · ⚪ Аріна ${ST.score.w} : ${ST.score.b} ⚫ Тато</span></p>`:""}','')
    a=s.index('<details class="card dad"><summary>Для тата: як провести перший шаховий урок на відстані</summary>'); b=s.index('</details>`;',a)
    s=s[:a]+TIPS+s[b:]
    s=R(s,'[[MUR,"♚"],[GUD,"♜"],[ZEF,"♞"],[SON,"♟"]]',crew)
    os.makedirs(SITE+f'chess/b{blk}',exist_ok=True)
    open(SITE+f'chess/b{blk}/index.html','w',encoding='utf-8').write(s)
    print('built',blk,len(s))
