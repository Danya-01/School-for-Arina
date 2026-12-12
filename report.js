/* Звіт уроку: записує, як ішло заняття (без відео й голосу), і складає текстовий звіт для аналізу.
   Сторінки викликають LL.ev(сторінка, місія/гра, подія, що, деталь). Події з обох пристроїв
   об’єднуються через той самий сервер «Разом». */
(function(){
const KEY=((new URLSearchParams(location.search).get("k")||"").replace(/[^a-z0-9-]/gi,"").slice(0,32))||"arina-k7q3m9x2";
const TOPIC="abetka-pryhoda/"+KEY+"/lessonlog",ME=Math.random().toString(36).slice(2,10),SK="lesson-log";
const PAGES={abetka1:"Абетка · Блок 1",abetka2:"Абетка · Блок 2",blog1:"Школа блогера · Блок 1",blog2:"Школа блогера · Блок 2",chess1:"Шахи · Блок 1",chess2:"Шахи · Блок 2",chess3:"Шахи · Блок 3",chess4:"Шахи · Блок 4",chess5:"Шахи · Блок 5",chess6:"Шахи · Блок 6"};
const KINDS=["start","done","ok","err","again","hint","help","note"];
let LOG=[];try{LOG=JSON.parse(localStorage.getItem(SK)||"[]");if(!Array.isArray(LOG))LOG=[]}catch(e){LOG=[]}
const str=v=>typeof v==="string"?v.replace(/[<>&"'`]/g,"").slice(0,80):"";
function save(){/* злити з тим, що записали інші вкладки на цьому ж пристрої */
try{const cur=JSON.parse(localStorage.getItem(SK)||"[]");if(Array.isArray(cur)){const ids=new Set(LOG.map(e=>e.id));for(const e of cur){const c=clean(e);if(c&&!ids.has(c.id)){LOG.push(c);ids.add(c.id)}}LOG.sort((a,b)=>a.ts-b.ts)}}catch(e){}
LOG=LOG.slice(-3000);try{localStorage.setItem(SK,JSON.stringify(LOG))}catch(e){}}
function clean(e){if(!e||typeof e!=="object")return null;if(!PAGES[e.pg]||!KINDS.includes(e.k))return null;const ts=+e.ts;if(!(ts>1.7e12&&ts<4e12))return null;
return{id:str(e.id)||Math.random().toString(36).slice(2,10),ts,pg:e.pg,m:str(e.m),k:e.k,w:str(e.w),x:str(e.x)}}
function add(e){if(!e||LOG.some(x=>x.id===e.id))return;LOG.push(e);LOG.sort((a,b)=>a.ts-b.ts);save()}
let mq=null,online=false;
function ev(pg,m,k,w,x){const e=clean({id:Math.random().toString(36).slice(2,10),ts:Date.now(),pg,m,k,w:w==null?"":String(w),x:x==null?"":String(x)});if(!e)return;add(e);
 if(mq&&online)try{mq.publish(TOPIC,JSON.stringify(Object.assign({from:ME},e)),{qos:0,retain:false})}catch(err){}}
function connect(i){if(!window.mqtt)return;const B=["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"];
 try{mq=mqtt.connect(B[i%2],{clientId:"log-"+ME,clean:true,keepalive:30,reconnectPeriod:4000,connectTimeout:8000})}catch(e){return}
 let ever=false;mq.on("connect",()=>{ever=true;online=true;mq.subscribe(TOPIC)});mq.on("close",()=>{online=false});mq.on("error",()=>{});
 mq.on("message",(t,buf)=>{let d;try{d=JSON.parse(new TextDecoder().decode(buf))}catch(e){return}if(!d||d.from===ME)return;add(clean(d))});
 setTimeout(()=>{if(!ever){try{mq.end(true)}catch(e){}connect(i+1)}},9000)}

/* ---------- складання звіту ---------- */
const GAP=90*60*1000;
let CUT=0;try{CUT=+localStorage.getItem("lesson-cut")||0}catch(e){}
function session(){const L=LOG.filter(e=>e.ts>CUT);if(!L.length)return[];let i=L.length-1;while(i>0&&L[i].ts-L[i-1].ts<GAP)i--;return L.slice(i)}
const hm=ts=>{const d=new Date(ts);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
const mins=ms=>Math.max(1,Math.round(ms/60000));
function report(){const S=session();if(!S.length)return"Поки що немає записів уроку. Звіт з’явиться, коли Аріна почне займатися.";
 const d=new Date(S[0].ts);const date=d.toLocaleDateString("uk-UA",{day:"numeric",month:"long",year:"numeric"});
 let out=`ЗВІТ УРОКУ · ${date}, ${hm(S[0].ts)}–${hm(S[S.length-1].ts)} (~${mins(S[S.length-1].ts-S[0].ts)} хв)\n`;
 const order=[];const groups={};
 for(const e of S){const g=e.pg+"|"+e.m;if(!groups[g]){groups[g]=[];order.push(g)}groups[g].push(e)}
 let lastPg="";
 for(const g of order){const E=groups[g],[pg,m]=g.split("|");
  if(pg!==lastPg){out+=`\n■ ${PAGES[pg]}\n`;lastPg=pg}
  const ok=E.filter(e=>e.k==="ok"),first=ok.filter(e=>!/після|спроб|підказ/.test(e.x)).length,err=E.filter(e=>e.k==="err"),again=E.filter(e=>e.k==="again"),hint=E.filter(e=>e.k==="hint"),help=E.filter(e=>e.k==="help"),done=E.some(e=>e.k==="done"),notes=E.filter(e=>e.k==="note");
  out+=`• ${m||"—"} — ~${mins(E[E.length-1].ts-E[0].ts)} хв${done?", завершено ✓":""}\n`;
  if(ok.length)out+=`   виконано: ${ok.length}, з першої спроби: ${first} (${Math.round(first/ok.length*100)}%)\n`;
  if(help.length)out+=`   з допомогою: ${help.length} — ${[...new Set(help.map(e=>e.w))].join(", ")}\n`;
  if(err.length){const u=[];const seen=new Set();for(const e of err){const s=e.x?`«${e.w}» → ${e.x}`:`«${e.w}»`;if(!seen.has(s)){seen.add(s);u.push(s)}}out+=`   помилки (${err.length}): ${u.slice(0,14).join("; ")}${u.length>14?"; …":""}\n`}
  if(again.length)out+=`   «Ще раз» (тато): ${again.map(e=>e.w).join(", ")}\n`;
  if(hint.length)out+=`   підказка по складах: ${[...new Set(hint.map(e=>e.w))].join(", ")}\n`;
  if(notes.length)out+=`   ${notes.map(e=>e.w+(e.x?": "+e.x:"")).join("; ")}\n`}
 return out.trim()}

/* ---------- кнопка й вікно звіту ---------- */
function ui(){const css=`.ll-btn{position:fixed;right:14px;bottom:14px;z-index:30;padding:10px 14px;border-radius:999px;border:0;background:#fff;color:#4a2a6b;font:800 14px Nunito,system-ui,sans-serif;box-shadow:0 4px 14px rgba(60,20,90,.18);cursor:pointer;opacity:.85}
.ll-back{position:fixed;inset:0;z-index:40;background:rgba(43,35,64,.45);display:grid;place-items:center;padding:16px}
.ll-back[hidden]{display:none}
.ll-box{background:#fff;border-radius:24px;max-width:720px;width:100%;max-height:90vh;display:flex;flex-direction:column;gap:10px;padding:18px;color:#2b2340;font:16px/1.45 Nunito,system-ui,sans-serif}
.ll-box h3{margin:0;font:800 22px Rubik,sans-serif;color:#4a2a6b}
.ll-box p{margin:0;color:#7a6f93;font-weight:700;font-size:14px}
.ll-box textarea{flex:1;min-height:320px;width:100%;border:2px solid #f0e4f7;border-radius:14px;padding:12px;font:14px/1.45 ui-monospace,Menlo,monospace;color:#2b2340;resize:vertical}
.ll-row{display:flex;flex-wrap:wrap;gap:8px}
.ll-row button{min-height:46px;padding:8px 16px;border-radius:14px;border:0;font:800 16px Nunito,sans-serif;cursor:pointer;background:#efe6ff;color:#2b2340}
.ll-row .p{background:#3f6fe0;color:#fff}`;
 const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
 const b=document.createElement("button");b.className="ll-btn";b.textContent="📋 Звіт уроку";b.setAttribute("aria-label","Звіт уроку для тата");document.body.appendChild(b);
 const bk=document.createElement("div");bk.className="ll-back";bk.hidden=true;bk.innerHTML=`<div class="ll-box" role="dialog" aria-label="Звіт уроку"><h3>📋 Звіт уроку</h3><p>Для тата: скопіюйте звіт і надішліть Claude в чат, щоб отримати рекомендації до наступних блоків. Додайте кілька слів про настрій Аріни.</p><textarea readonly></textarea><div class="ll-row"><button class="p" data-a="copy">Скопіювати звіт</button><button data-a="new">Почати новий урок</button><button data-a="close">Закрити</button></div></div>`;
 document.body.appendChild(bk);const ta=bk.querySelector("textarea");
 b.onclick=()=>{save();ta.value=report();bk.hidden=false};
 bk.onclick=e=>{if(e.target===bk)bk.hidden=true};
 bk.querySelectorAll("button").forEach(x=>x.onclick=async()=>{const a=x.dataset.a;
  if(a==="close")bk.hidden=true;
  if(a==="copy"){let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){}if(!ok){ta.select();try{ok=document.execCommand("copy")}catch(e){}}x.textContent=ok?"✓ Скопійовано":"Виділіть текст і скопіюйте";setTimeout(()=>x.textContent="Скопіювати звіт",2500)}
  if(a==="new"){CUT=Date.now();try{localStorage.setItem("lesson-cut",String(CUT))}catch(e){}ta.value="Новий урок почнеться з наступної дії."}})}
window.LL={ev,report};
if(document.readyState==="loading")addEventListener("DOMContentLoaded",ui);else ui();
connect(0);
})();
