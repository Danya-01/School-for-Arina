
/* ---------- розширення для блоків 4–6: особливі ходи, дебют, вилки, ендшпіль, партії ---------- */
const VALP={p:1,n:3,b:3,r:5,q:9,k:100};
Object.assign(GOALQ,{
 promo:"Доведи пішака до кінця дошки — він стане ферзем! Обирай клітинку, де нового ферзя не з’їдять.",
 castle:"Зроби рокіровку: натисни короля, а потім клітинку через одну від нього.",
 ep:"Суперник щойно стрибнув пішаком через клітинку. З’їж його на проході!",
 center:"Займи центр пішаком!",
 develop:"Виведи коня або слона на гарну безпечну клітинку.",
 stopmate:"Обережно! Суперник погрожує поставити мат. Захистись!",
 fork:"Знайди вилку: один хід — і ти нападаєш одразу на дві фігури!",
 line:"Знайди найкращий хід! Суперник відповість, і в тебе буде ще один хід.",
 line_m:"Мат у два ходи! Зроби перший хід, суперник відповість, а тоді постав мат."});
Object.assign(WHY,{promo:"Ура! Пішак став ферзем!",castle:"Рокіровка! Король сховався, а тура вийшла в гру.",ep:"Взяття на проході! Ти знаєш секретне правило.",
 center:"Так! Пішак у центрі — сильний пішак.",develop:"Чудово! Фігура вийшла в гру.",stopmate:"Захистилась! Мату не буде.",fork:"Вилка! Суперник не врятує обидві фігури.",
 line:"Задачу розв’язано!",line_m:"Мат! Задачу розв’язано!"});
Object.assign(FB,{
 promo:"Шукай клітинку, де нового ферзя не з’їдять.",
 castle:"Для рокіровки натисни короля і клітинку через одну від нього.",
 ep:"Натисни свого пішака, а потім клітинку одразу за пішаком суперника.",
 stale:"Ой, це пат! Шаху немає, а ходити нікуди. Пат — це нічия. Спробуй інакше!",
 center:"Постав пішака в самий центр дошки.",
 develop:"Виводь коня або слона з крайнього рядка, і так, щоб його не з’їли. Коня краще не ставити на край.",
 stopmate:"Після цього ходу суперник поставить мат. Захисти слабку клітинку!",
 fork:"Шукай хід, після якого твоя фігура нападає на дві фігури одразу.",
 line:"Не той хід. Подумай ще!",
 wait:"Суперник думає…"});
const goalKey=it=>it.goal==="line"?(it.mate?"line_m":"line"):it.goal;
const goalQ=it=>GOALQ[goalKey(it)];
const FENRE=/^[1-8pnbrqkPNBRQK\/]+ [wb] [KQkq-]+ (-|[a-h][36]) \d+ \d+$/;
const START="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/* ---------- бот-суперник ---------- */
function attackedAfter(g,sq){/* чи може сторона, що ходить, побити клітинку sq */return g.moves({verbose:true}).some(x=>x.to===sq)}
/* король, що тікає (для задач «мат турами / ферзем»): забирає незахищену фігуру, інакше біжить до центру */
function botKing(g){const ms=g.moves({verbose:true});if(!ms.length)return null;
 for(const m of ms)if(m.captured){const h=new Chess(g.fen());h.move(m);if(!attackedAfter(h,m.to))return m}
 const cd=sq=>{const f=FILES.indexOf(sq[0]),r=+sq[1]-1;return Math.max(Math.abs(f-3.5),Math.abs(r-3.5))};
 let best=null,bs=1e9;for(const m of ms){const s=cd(m.to)*3-Math.random();if(s<bs){bs=s;best=m}}return best}
/* легкий суперник для першої партії: часто помиляється, але забирає те, що «погано лежить» */
function botGame(g){const ms=g.moves({verbose:true});if(!ms.length)return null;const R=Math.random;
 if(R()<.5)for(const m of ms){const h=new Chess(g.fen());h.move(m);if(h.in_checkmate())return m}
 if(R()<.7){let best=null,bg=0;for(const m of ms)if(m.captured){const h=new Chess(g.fen());h.move(m);const gain=VALP[m.captured]-(attackedAfter(h,m.to)?VALP[m.piece]:0);if(gain>bg){bg=gain;best=m}}if(best)return best}
 if(R()<.6){const safe=ms.filter(m=>{const h=new Chess(g.fen());h.move(m);return !attackedAfter(h,m.to)});if(safe.length)return safe[Math.floor(R()*safe.length)]}
 return ms[Math.floor(R()*ms.length)]}
let botTimer=null,botDue=false,lineTimer=null;
function gameOver(g){if(g.in_checkmate())return g.turn()==="w"?"b":"w";if(g.in_stalemate())return "stale";if(g.insufficient_material()||g.in_draw())return "draw";return ""}

/* тексти, які звучать голосом (усі мають запис голосом №4) */
const TXT={pre:"Суперник щойно походив — його хід у синій рамці.",think:"Суперник думає…",
 play:{win:"Мат! Ти перемогла!",stale:FB.stale,lost:"Ой, король суперника з’їв твою фігуру. Почни знову і бережи фігури!",limit:"Ходи закінчились. Спробуй ще раз — тепер швидше!"},
 bot:{w:"Перемога! Ти обіграла Котика-бота!",b:"Котик-бот переміг. Нічого страшного — зіграй ще раз!",stale:"Пат — нічия!",draw:"Нічия!"},
 dad:{w:"Перемога! Ти обіграла тата!",b:"Цього разу переміг тато. Зіграйте ще!",stale:"Пат — нічия!",draw:"Нічия!"},
 check:"Шах!",your:"Твій хід!",hint:"Зелені клітинки — підказка: яку фігуру й куди походити."};
/* підказка для мату турами/ферзем: мат, якщо є; інакше хід, що найбільше стискає короля і не віддає фігуру й не робить пат */
let hintMv=null;
/* клітинки, які б’ють білі (ферзь, тури, слони, кінь, король, пішаки) */
function wAttacks(fl){const A=new Set(),on=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
 fl.forEach((p,i)=>{if(!p||p.color!=="w")return;const r=Math.floor(i/8),c=i%8;
  const ray=dirs=>dirs.forEach(([dr,dc])=>{let rr=r+dr,cc=c+dc;while(on(rr,cc)){A.add(rr*8+cc);const q=fl[rr*8+cc];if(q&&!(q.type==="k"&&q.color==="b"))break;rr+=dr;cc+=dc}});
  const step=dirs=>dirs.forEach(([dr,dc])=>{if(on(r+dr,c+dc))A.add((r+dr)*8+c+dc)});
  if(p.type==="r"||p.type==="q")ray([[1,0],[-1,0],[0,1],[0,-1]]);if(p.type==="b"||p.type==="q")ray([[1,1],[1,-1],[-1,1],[-1,-1]]);
  if(p.type==="k")step([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]);if(p.type==="n")step([[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]);
  if(p.type==="p")step([[-1,-1],[-1,1]])});return A}
/* скільки клітинок може обійти чорний король, не стаючи під удар */
function boxSize(fl){const A=wAttacks(fl),k=fl.findIndex(p=>p&&p.type==="k"&&p.color==="b"),seen=new Set([k]),q=[k];
 while(q.length){const i=q.pop(),r=Math.floor(i/8),c=i%8;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc,j=rr*8+cc;if((dr||dc)&&rr>=0&&rr<8&&cc>=0&&cc<8&&!seen.has(j)&&!A.has(j)&&!(fl[j]&&fl[j].color==="w")){seen.add(j);q.push(j)}}}return seen.size}
function evalPos(h){/* хід білих: менше — краще для білих */
 if(h.in_checkmate())return -1e6;if(h.in_stalemate()||h.insufficient_material())return 1e6;
 const fl=h.board().flat(),bk=fl.findIndex(p=>p&&p.type==="k"&&p.color==="b"),wk=fl.findIndex(p=>p&&p.type==="k"&&p.color==="w");
 const kd=Math.max(Math.abs(bk%8-wk%8),Math.abs(Math.floor(bk/8)-Math.floor(wk/8)));const r=Math.floor(bk/8),c=bk%8,edge=Math.min(r,7-r,c,7-c);return edge*40+boxSize(fl)*3+kd*2}
function mateIn2(fen){const g=new Chess(fen);for(const m of g.moves({verbose:true})){const h=new Chess(fen);h.move(m);if(h.in_checkmate())return m;if(h.in_stalemate())continue;
  let all=true;for(const r of h.moves({verbose:true})){const x=new Chess(h.fen());x.move(r);if(!x.moves({verbose:true}).some(w=>{const y=new Chess(x.fen());y.move(w);return y.in_checkmate()})){all=false;break}}if(all)return m}return null}
/* --- підказки: ті самі прийоми, що пояснюються дитині --- */
function mvTry(fen,from,to){const h=new Chess(fen);const m=h.move({from:sqN(from),to:sqN(to),promotion:"q"});if(!m||h.in_stalemate())return null;
 if(h.moves({verbose:true}).some(x=>x.captured))return null;return m}
/* драбинка двома турами: одна тура тримає рядок, друга шахує на рядку короля */
function hintRooks(fen){const fl=new Chess(fen).board().flat(),bk=fl.findIndex(p=>p&&p.type==="k"&&p.color==="b");
 const R=fl.map((p,i)=>p&&p.type==="r"&&p.color==="w"?i:-1).filter(i=>i>=0);if(R.length!==2)return null;
 const r=Math.floor(bk/8),c=bk%8,d=r<=3?1:-1,cut=r+d,far=c<=3?7:0,row=i=>Math.floor(i/8),col=i=>i%8;
 const A=R.find(i=>row(i)===cut),B=R.find(i=>i!==A);
 if(A!=null){
  if(Math.abs(col(A)-c)<=1){const to=cut*8+(col(B)===far&&row(B)===cut?7-far:far);return mvTry(fen,A,to)}
  if(Math.abs(col(B)-c)>=2){const m=mvTry(fen,B,r*8+col(B));if(m)return m}
  const f2=col(A)===far?7-far:far;return mvTry(fen,B,row(B)*8+f2)}
 for(const x of R)if(Math.abs(col(x)-c)>=2){const m=mvTry(fen,x,cut*8+col(x));if(m)return m}
 const x=R[0];return mvTry(fen,x,row(x)*8+far)}
/* ферзь: стає «ходом коня» від короля і заганяє його на край; потім підходить свій король */
function hintQueen(fen){const g=new Chess(fen),fl=g.board().flat(),bk=fl.findIndex(p=>p&&p.type==="k"&&p.color==="b"),q=fl.findIndex(p=>p&&p.type==="q"&&p.color==="w"),wk=fl.findIndex(p=>p&&p.type==="k"&&p.color==="w");
 if(q<0)return null;const r=Math.floor(bk/8),c=bk%8,edge=Math.min(r,7-r,c,7-c),dist=(a,b)=>Math.max(Math.abs(a%8-b%8),Math.abs(Math.floor(a/8)-Math.floor(b/8)));
 const box=h=>boxSize(h.board().flat());
 if(edge>0||box(g)>6){let best=null,bs=1e9;
  for(const m of g.moves({verbose:true}).filter(x=>x.piece==="q")){const t=sqI(m.to),kn=Math.abs(t%8-c)*Math.abs(Math.floor(t/8)-r)===2;if(!kn)continue;const mm=mvTry(fen,q,t);if(!mm)continue;
   const h=new Chess(fen);h.move(mm);const sc=box(h)+Math.random()*.1;if(sc<bs){bs=sc;best=mm}}if(best)return best}
 let best=null,bs=1e9;for(const m of g.moves({verbose:true}).filter(x=>x.piece==="k")){const t=sqI(m.to),mm=mvTry(fen,wk,t);if(!mm)continue;const h=new Chess(fen);h.move(mm);if(!h.moves().length)continue;
  const sc=dist(t,bk)*10+box(h)+Math.random()*.1;if(sc<bs){bs=sc;best=mm}}return best}
function hintFor(fen){const g=new Chess(fen),ms=g.moves({verbose:true});
 for(const m of ms){const h=new Chess(fen);h.move(m);if(h.in_checkmate())return m}
 const fl=g.board().flat(),hasQ=fl.some(p=>p&&p.type==="q"&&p.color==="w"),nR=fl.filter(p=>p&&p.type==="r"&&p.color==="w").length;
 const sp=hasQ?hintQueen(fen):nR===2?hintRooks(fen):null;if(sp)return sp;
 const m2=mateIn2(fen);if(m2)return m2;let best=null,bs=1e9;
 for(const m of ms){const h=new Chess(fen);h.move(m);if(h.in_stalemate())continue;let worst=-1e9;
  for(const r of h.moves({verbose:true})){if(r.captured){worst=1e7;break}const x=new Chess(h.fen());x.move(r);const e=evalPos(x);if(e>worst)worst=e}
  worst+=Math.random();if(worst<bs){bs=worst;best=m}}return best||ms[0]}
