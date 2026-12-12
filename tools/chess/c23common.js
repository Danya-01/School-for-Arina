/* ---------- шахи: спільне для блоків 2 і 3 ----------
   Методика — за мотивами відкритого проєкту «Гамбитик»; задачі — з відкритої бази Lichess (CC0).
   Правила ходів перевіряє chess.js (BSD-2, vendor/chess-0.10.3.js). */
const MAX=["hero",["#7b5cff","#ff6fa8"]],MUR=["cat","#ffb36b"],GUD=["spider","#8f6bff"],ZEF=["squish","#ff9ec4"],LIZ=["hero",["#2fb3a3","#ffcf3f"]],SON=["spider","#ff7fb0"];
const FILES="abcdefgh";
const sqI=n=>(8-(+n[1]))*8+FILES.indexOf(n[0]);
const sqN=i=>FILES[i%8]+(8-Math.floor(i/8));
const GLYPH={K:"♚",Q:"♛",R:"♜",B:"♝",N:"♞",P:"♟"};
const PNAME={K:"король",Q:"ферзь",R:"тура",B:"слон",N:"кінь",P:"пішак"};
const RULE={R:"Тура ходить тільки прямо.",B:"Слон ходить тільки навскіс.",Q:"Ферзь ходить прямо й навскіс.",K:"Король ходить на одну клітинку і не може ставати під удар.",N:"Кінь стрибає буквою «Г».",P:"Пішак ходить прямо, а їсть навскіс."};
const DATA=/*__DATA__*/null;
function fenPc(fen){const o={};const rows=String(fen).split(" ")[0].split("/");rows.forEach((row,r)=>{let c=0;for(const ch of row){if(/\d/.test(ch))c+=+ch;else{o[r*8+c]=(ch===ch.toUpperCase()?"w":"b")+ch.toUpperCase();c++}}});return o}
function board(o){o=o||{};const pc=o.pc||{},dots=new Set(o.dots||[]),good=new Set(o.good||[]),bad=new Set(o.bad||[]),mark=new Set(o.mark||[]);
 let h=`<div class="board${o.click?" live":""}" role="grid" aria-label="Шахова дошка">`;
 for(let j=0;j<64;j++){const i=o.flip?63-j:j,r=Math.floor(i/8),c=i%8,light=(r+c)%2===0,p=pc[i],dr=Math.floor(j/8),dc=j%8;
  const cls=["sq",light?"l":"d",o.sel===i?"sel":"",good.has(i)?"good":"",bad.has(i)?"bad":"",mark.has(i)?"mark":"",o.last&&o.last.includes(i)?"last":""].join(" ");
  h+=`<button class="${cls}" data-sq="${i}" aria-label="${FILES[c]}${8-r}${p?" "+(p[0]==="w"?"білий":"чорний")+" "+PNAME[p[1]]:""}">`+
   (dc===0?`<span class="cr">${8-r}</span>`:"")+(dr===7?`<span class="cf">${FILES[c]}</span>`:"")+
   (p?`<span class="pc ${p[0]}">${GLYPH[p[1]]}︎</span>`:"")+(dots.has(i)?`<span class="dot"></span>`:"")+`</button>`}
 return h+`</div>`}
const FB={
 illegal:"Так ця фігура не ходить. ",
 capdef:"Ой! Цю фігуру захищають — твою фігуру з’їдять у відповідь. Пошукай незахищену!",
 capnone:"Шукай, кого можна забрати безкоштовно.",
 rescwrong:"Рятуй саме ту фігуру, на яку напали — вона в жовтій рамці.",
 rescstill:"Там її теж з’їдять. Пошукай безпечну клітинку!",
 matecheck:"Це шах, але ще не мат — король може втекти. Спробуй інакше!",
 matenone:"Шукай хід, після якого королю нікуди тікати.",
 king:"Тут треба втекти саме королем.",
 block:"Закрийся іншою фігурою — стань між королем і нападником.",
 capture:"З’їж фігуру, яка дає шах!",
 sol:"Подумай ще: яку фігуру суперник залишив без захисту?",
 own:"Зараз хід іншого кольору — ходи своїми фігурами."};
const GOALQ={capfree:"Забери фігуру, яку ніхто не захищає!",rescue:"На твою фігуру напали! Відведи її в безпечне місце.",mate:"Постав мат в один хід!",king:"Шах! Втечи королем.",block:"Шах! Закрийся іншою фігурою.",capture:"Шах! З’їж того, хто нападає.",any:"Шах! Врятуй короля будь-яким способом.",sol:"Суперник помилився. Забери фігуру!"};
