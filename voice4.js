/* Голос №4 (HolosTTS, Speaker_26) для «Маленької школи для Аріни».
   Усі фрази занять озвучені заздалегідь на домашньому сервері й лежать тут як
   один аудіофайл на сторінку (audio/v4/<сторінка>.mp3) + карта фраз (.json).
   Текст ділиться на речення; якщо всі речення є в карті — граємо записаний голос,
   інакше сторінка бере запасний варіант (голос пристрою).
   Список озвучених фраз будує скрипт збору; нові фрази дозаписуються ним же. */
(function(){
const V={ok:false,done:false,map:null,buf:null,ac:null,playing:[],pending:null,want:new Map(),miss:new Map()};
const norm=s=>String(s).replace(/<[^>]+>/g," ").toLowerCase().replace(/ё/g,"е").replace(/[’ʼ`‘]/g,"'")
  .replace(/[^a-zа-яіїєґ0-9' ]+/gi," ").replace(/\s+/g," ").trim();
const clean=s=>String(s).replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
/* речення: розбиваємо після . ! ? … (як і сервер озвучки) */
function parts(text){const out=[];for(const p of clean(text).split(/(?<=[.!?…])\s+/)){const k=norm(p);if(k)out.push([k,p])}return out}
V.norm=norm;V.parts=parts;
V.init=function(ac,base){V.ac=ac;V.ready=(async()=>{try{
  const [j,a]=await Promise.all([fetch(base+".json").then(r=>{if(!r.ok)throw 0;return r.json()}),fetch(base+".mp3").then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})]);
  if(!ac)throw 0;V.buf=await new Promise((ok,no)=>{const p=ac.decodeAudioData(a,ok,no);if(p&&p.then)p.then(ok,no)});V.map=j;V.ok=true}catch(e){V.ok=false}
  finally{V.done=true;const p=V.pending;V.pending=null;if(p&&Date.now()-p.t0<6000){if(!V.play(p.items,p.o)&&p.o.fb)p.o.fb()}
  try{window.dispatchEvent(new Event("v4ready"))}catch(e){}}})();return V.ready};
V.stop=function(){V.pending=null;V.playing.forEach(s=>{try{s.stop()}catch(e){}});V.playing=[]};
/* items: рядок (фраза) або масив окремих ключів (букви/склади) з паузою gap */
V.play=function(items,o){o=o||{};const list=Array.isArray(items)?items:[items];
  const segs=[];list.forEach((t,i)=>{for(const [k,p] of parts(t)){segs.push({k,gap:i<list.length-1?(o.gap??.35):.22});if(!V.want.has(k))V.want.set(k,{t:p,slow:!!o.slow})}});
  if(!segs.length)return true;
  if(!V.done){V.pending={items,o,t0:Date.now()};return true}
  if(!V.ok)return false;
  const miss=segs.filter(s=>!V.map[s.k]);if(miss.length){miss.forEach(s=>V.miss.set(s.k,V.want.get(s.k)));try{console.debug("v4 miss: "+miss.map(s=>s.k).join(" | "))}catch(e){}return false}
  V.stop();try{const ac=V.ac;ac.resume();let t=ac.currentTime+.05;
    segs.forEach((s,i)=>{const [off,d]=V.map[s.k];const src=ac.createBufferSource();src.buffer=V.buf;src.connect(ac.destination);src.start(t,off,d);V.playing.push(src);t+=d+(i<segs.length-1?segs[i].gap:0)});
    return true}catch(e){return false}};
window.V4=V;
})();
