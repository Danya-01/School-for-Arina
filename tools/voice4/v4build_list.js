const fs=require('fs');const vm=require('vm');
const ctx={window:{},console,fetch:()=>{},Event:function(){},Map,Set};vm.createContext(ctx);vm.runInContext(fs.readFileSync('/home/claude/site/voice4.js','utf8'),ctx);
const V=ctx.window.V4;
const st=JSON.parse(fs.readFileSync('v4_static.json','utf8'));const ab2=JSON.parse(fs.readFileSync('v4_ab2keys.json','utf8'));
const old=JSON.parse(fs.readFileSync('/home/claude/work/v4_abetka1_keys.json','utf8'));
const PRAISE=["Молодець, Аріно!","Чудово, Аріно!","Розумниця!","Супер!"];
const COMMON=[...PRAISE,"Привіт, Аріно! Обирай місію на мапі.","Усі картки розкладено!","Місію виконано!","Історія склалася!","Перемога!"];
const NAMES=["Пушок","Зефірка","Ґудзик","Мурчик","Бублик","Кнопка","Ягідка","Хмаринка","Макс","Ліза","Сонечко","Шоколадка"];
const TRAITS=["любить пригоди","любить жартувати","трохи соромиться","любить поспати","любить солодке","любить танцювати"];
const extra={abetka1:[],abetka2:ab2.map(k=>({t:k,slow:1})),
 blog1:["Привіт, друзі!","Всім привіт!","Привіт-привіт!","Мене звати Аріна.",...["мої іграшки-сквіші","котиків","павучків","мої ігри","мої іграшки"].map(f=>`Сьогодні я покажу ${f}!`)],
 blog2:["Увесь фільм знято!","Сцену знято!","Наступного разу вийде ще краще!","Це мої герої!",...NAMES.map(n=>n+" готовий до зйомки!"),...NAMES.flatMap(n=>TRAITS.map(t=>`Це ${n} — ${t}.`))],
 chess1:[],chess2:[],chess3:[],chess4:[],chess5:[],chess6:[]};
const out={};const all=new Map();
for(const page of ["abetka1","abetka2","blog1","blog2","chess1","chess2","chess3","chess4","chess5","chess6"]){
 const items=[];
 if(page==="abetka1")old.forEach(k=>items.push({t:k,slow:1}));
 (st[page]||[]).forEach(t=>items.push({t}));COMMON.forEach(t=>items.push({t}));extra[page].forEach(x=>items.push(typeof x==="string"?{t:x}:x));
 const keys=new Map();
 for(const it of items){const txt=it.slow?String(it.t).replace(/-/g,""):it.t;for(const [k,p] of V.parts(txt)){if(!keys.has(k))keys.set(k,1);const id=k;if(!all.has(id))all.set(id,{k,t:p,slow:!!it.slow})}}
 out[page]=[...keys.keys()];console.log(page,out[page].length)}
fs.writeFileSync('v4_pages.json',JSON.stringify(out));fs.writeFileSync('v4_all.json',JSON.stringify([...all.values()],null,0));console.log('unique',all.size);
