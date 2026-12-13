
{
/* ===================================================================
   NEUE SPIELE HINZUFÜGEN:
   Ein Objekt in die Liste GAMES (weiter unten) einfügen:
   {id:'eindeutig', title:'Name', sub:'Kurzbeschreibung', icon:'🎯', color:'#hex',
    dark:true (bei hellen Farben), neu:true (zeigt "NEU"), ft:false (wenn "auf Anhieb" keinen Sinn ergibt),
    total:()=>Anzahl (optional, sonst Einstellung), say:'Anleitung zum Vorlesen',
    start(el, A){ ... } }
   In start(): A.task('Aufgabe') -> A.answer(gegeben, richtig) -> A.solved() bzw. A.step(nächsteRunde)
   Die Auswertung (Versuche, Fehler, Zeit) passiert dann automatisch.
   =================================================================== */
const VERSION='Version 1.6 · Dezember 2026 · alte iPads';
/* KLASSENLISTEN – fest hinterlegt. Bilder: 1a im Ordner „bilder“, 1b in „bilder/1b“, 1c in „bilder/1c“ (01.png, 02.png …) */
const KL=(k,idp,dir,names)=>names.map((name,i)=>{const nr=String(i+1).padStart(2,'0');return{id:idp+nr,name,img:dir+nr+'.png',k}});
const KLASSEN={
  '1a':KL('1a','c','bilder/',['Meerschweinchen','Leopard','Luchs','Libelle','Maulwurf','Faultier','Salamander','Lemur','Nasenbär','Kobra','Dachs','Giraffe','Nashorn','Leguan','Dromedar','Löwe','Maus','Lama','Herr Reisner']),
  '1b':KL('1b','1b-','bilder/1b/',['Löwe','Jacke','Note','Dino','Ente','Mond','Pirat','Jo-Jo','Ameise','Ampel','Delfin','Vogel','Apfel','Pokal','Herr Omerovic']),
  '1c':KL('1c','1c-','bilder/1c/',['Schlange','Hund','Papagei','Schaf','Wolf','Bär','Tiger','Pferd','Hase','Löwe','Marienkäfer','Pinguin','Schmetterling','Katze','Gepard','Kugelfisch','Marco'])
};
const KNAMES=Object.keys(KLASSEN),KFARBE={'1a':'#ff4f7b','1b':'#4fb3e8','1c':'#21b89a'};
const SDEF=()=>({n:10,zero:false,sound:true,voice:true});
/* ===== ONLINE-SPEICHER =====
   Hier die Web-App-Adresse des Google-Skripts eintragen (siehe ANLEITUNG). Beispiel:
   const SERVER='https://script.google.com/macros/s/AKfy.../exec';                       */
const SERVER='https://script.google.com/macros/s/AKfycbx4SVzfDGVD6eyaBd53Bu0iGjoEuaHg_gGdkvFjJsMCY0P7dgYD3AaFfheur68uWqUZ/exec';
const defaults=()=>({children:[],sessions:[],best:{},settings:SDEF()});
let D=defaults(),TP=null,NET=null,KK=null,CFGS={};
/* Verbindung: zuerst fetch; ältere Safari-Versionen blockieren Googles Weiterleitung – dann Ausweichweg über <script> (JSONP) */
let JSONP=!window.fetch,LASTERR='';
function jsonp(payload){return new Promise((res,rej)=>{
  if(payload.action==='log'&&payload.session){const s=Object.assign({},payload.session);s.log=(s.log||[]).slice();while(s.log.length&&encodeURIComponent(JSON.stringify(s)).length>6000)s.log.shift();payload=Object.assign({},payload,{session:s})}
  const cb='vz'+uid(),el=document.createElement('script');let done=false;
  const clean=()=>{done=true;clearTimeout(tm);try{delete window[cb]}catch(e){window[cb]=undefined}if(el.parentNode)el.parentNode.removeChild(el)};
  const tm=setTimeout(()=>{if(!done){clean();rej(new Error('Zeitüberschreitung'))}},25000);
  window[cb]=j=>{if(!done){clean();res(j)}};
  el.onerror=()=>{if(!done){clean();rej(new Error('Skript-Laden fehlgeschlagen'))}};
  el.src=SERVER+(SERVER.indexOf('?')<0?'?':'&')+'cb='+cb+'&p='+encodeURIComponent(JSON.stringify(payload));
  document.head.appendChild(el)})}
async function api(action,data={}){if(!SERVER)throw new Error('noserver');const payload=Object.assign({action},data);let j=null;
  if(!JSONP){try{const r=await fetch(SERVER,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),redirect:'follow'});j=await r.json()}
    catch(e){LASTERR=String(e&&e.message||e);if(navigator.onLine===false)throw new Error('net');JSONP=true}}
  if(!j){try{j=await jsonp(payload)}catch(e){LASTERR=e.message;throw new Error('net')}}
  if(!j||!j.ok)throw new Error(j&&j.error||'Fehler');LASTERR='';return j}
function setNet(ok){NET=ok;const e=document.getElementById('net');if(!e)return;e.className='net '+(SERVER?(ok?'on':'off'):'off');
  e.lastChild.textContent=!SERVER?'Online-Speicher noch nicht eingerichtet – Ergebnisse werden nicht gespeichert':ok?'Online verbunden – Ergebnisse werden gespeichert'+(JSONP?' ·':''):'Keine Verbindung – Ergebnisse werden gesendet, sobald das Internet wieder da ist'+(LASTERR?' ('+LASTERR+')':'')}
function applyCfg(j){if(j.settingsBy)CFGS=j.settingsBy;else if(j.settings&&!j.role)KNAMES.forEach(k=>CFGS[k]=j.settings);if(j.best)D.best=j.best;if(KK&&!TP)D.settings=Object.assign(SDEF(),CFGS[KK]||{})}
async function loadConfig(){try{applyCfg(await api('config'));setNet(true)}catch(e){setNet(false);if(SERVER)setTimeout(loadConfig,20000)}}
/* Spielrunden werden sofort online gesendet; nur bis zum erfolgreichen Senden im Arbeitsspeicher gehalten */
const Q=new Map();let flushing=false;
function queue(s){Q.set(s.id,JSON.stringify(s));flush()}
async function flush(){if(flushing||!Q.size||!SERVER)return;flushing=true;
  try{for(const[id,body]of[...Q]){await api('log',{session:JSON.parse(body)});if(Q.get(id)===body)Q.delete(id)}setNet(true)}catch(e){setNet(false)}flushing=false}
setInterval(flush,15000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(G&&G.sess.attempts&&!G.sess.done)Q.set(G.sess.id,JSON.stringify(G.sess));
  if(SERVER&&navigator.sendBeacon)Q.forEach(b=>navigator.sendBeacon(SERVER,new Blob([JSON.stringify({action:'log',session:JSON.parse(b)})],{type:'text/plain'})))}else flush()});

const $=s=>document.querySelector(s);
const avImg=c=>`<img src="${esc(c.img)}" alt="">`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const POOL=()=>D.settings.zero?[0,1,2,3,4,5,6,7,8,9,10]:[1,2,3,4,5,6,7,8,9];
const PAIRS=()=>{const p=[[1,9],[2,8],[3,7],[4,6],[5,5]];if(D.settings.zero)p.push([0,10]);return p};
function deck(){let d=[],last=null;return()=>{if(!d.length){d=shuffle(POOL());if(d[0]===last)d.push(d.shift())}last=d.shift();return last}}
const HP='M50 90C22 70 4 52 4 31 4 16 16 5 29 5c9 0 16 5 21 13 5-8 12-13 21-13 13 0 25 11 25 26 0 21-18 39-46 59z';
const heart=(v,c='#ff4f7b',cls='')=>`<svg class="hs ${cls}" viewBox="0 0 100 94" aria-label="${v}"><path d="${HP}" fill="${c}"/><path d="M20 24c4-8 13-10 19-5" stroke="#fff" stroke-opacity=".55" stroke-width="6" fill="none" stroke-linecap="round"/><text x="50" y="52" text-anchor="middle" dominant-baseline="middle" class="hn">${v}</text></svg>`;
const STAR='<path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.5l7.1-.6z"/>';
const BUBC=['#ff4f7b','#4fb3e8','#21b89a','#8c6cf0','#ff8a3d','#e0a800','#d9468f'];

function show(id){if(id!=='done')document.querySelectorAll('.conf').forEach(e=>e.remove());document.querySelectorAll('.screen').forEach(e=>e.classList.toggle('on',e.id===id));window.scrollTo(0,0)}
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3200)}
function ask(text,yes='OK'){return new Promise(r=>{$('#askText').textContent=text;$('#askYes').textContent=yes;const m=$('#askModal');m.classList.add('on');const done=v=>{m.classList.remove('on');r(v)};$('#askYes').onclick=()=>done(true);$('#askNo').onclick=()=>done(false)})}

/* Ton & Sprache */
let AC=null;
function tone(f,t0,d,type='sine',vol=.18){const t=AC.currentTime+t0,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.05)}
function sfx(k){if(!D.settings.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  if(k==='ok'){tone(660,0,.15,'triangle');tone(880,.1,.28,'triangle')}
  else if(k==='no'){tone(230,0,.2,'square',.06);tone(180,.12,.25,'square',.06)}
  else if(k==='tap')tone(540,0,.07,'sine',.1);
  else if(k==='win')[523,659,784,1047].forEach((f,i)=>tone(f,i*.13,.32,'triangle'))}catch(e){}}
function say(t,force){if((!D.settings.voice&&!force)||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=.9;const v=speechSynthesis.getVoices().find(v=>/^de/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}

/* Spiel-Steuerung und Aufzeichnung */
let CH=null,G=null;
const A={
  task(label){if(G)G.cur={label,t0:Date.now(),tries:0}},
  answer(given,ok,label){if(!G)return ok;const c=G.cur||(G.cur={label:label||'',t0:Date.now(),tries:0});c.tries++;const s=G.sess;s.attempts++;if(!ok)s.errors++;
    s.log.push({task:label||c.label,given:String(given),ok:!!ok,ms:Date.now()-c.t0,at:Date.now()});s.end=Date.now();
    if(s.attempts%5===0)queue(s);sfx(ok?'ok':'no');return ok},
  solved(first){if(!G||G.sess.done)return;const s=G.sess;s.solved++;if(first===undefined?(G.cur&&G.cur.tries===1):first)s.first++;s.end=Date.now();prog();if(s.solved>=s.total)finish()},
  step(fn,first){A.solved(first);if(G&&!G.sess.done)fn()},
  later(fn,ms){const g=G;if(!g)return;const id=setTimeout(()=>{if(G===g)fn()},ms);g.timers.push(id);return id}
};
function startGame(def){stopGame();const total=def.total?def.total():D.settings.n;
  G={def,timers:[],raf:0,cur:null,saved:false,sess:{id:uid(),child:CH.id,name:CH.name,klasse:KK,game:def.id,title:def.title,start:Date.now(),end:Date.now(),total,solved:0,first:0,attempts:0,errors:0,done:false,ft:def.ft!==false,log:[]}};
  $('#gTitle').textContent=def.title;$('#gInstr').textContent=def.say;$('#game').style.setProperty('--c',def.color);$('#gbar').classList.toggle('dk',!!def.dark);
  prog();show('game');const el=$('#gArea');el.innerHTML='';el.className='garea g-'+def.id;def.start(el,A);say(def.say)}
function stopGame(){if(!G)return;if(G.sess.attempts&&!G.sess.done)queue(G.sess);G.timers.forEach(clearTimeout);cancelAnimationFrame(G.raf);G=null;try{speechSynthesis.cancel()}catch(e){}}
function prog(){const s=G.sess;$('#gProg').innerHTML=Array.from({length:s.total},(_,i)=>`<svg viewBox="0 0 100 94" class="${i<s.solved?'on':''}"><path d="${HP}"/></svg>`).join('')}
function finish(){const s=G.sess,def=G.def;s.done=true;s.end=Date.now();const st=s.errors<=1?3:s.errors<=4?2:1;const k=CH.id+'|'+def.id;D.best[k]=Math.max(D.best[k]||0,st);s.stars=st;queue(s);A.later(()=>{stopGame();showDone(def,s,st)},900)}
function showDone(def,s,st){$('#dStars').innerHTML=[1,2,3].map(i=>`<svg viewBox="0 0 24 24" class="${i<=st?'on':''}">${STAR}</svg>`).join('');
  const t=['','Gut gemacht','Toll gemacht','Super gemacht'][st]+', '+CH.name+'!';$('#dTitle').textContent=t;
  $('#dText').textContent=`${s.total} Aufgaben geschafft`+(s.errors?` · ${s.errors}× daneben getippt`:' · ganz ohne Fehler!');
  $('#again').onclick=()=>startGame(def);show('done');sfx('win');say(t);confetti()}
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<34;i++){const e=document.createElement('div');e.className='conf';e.innerHTML=`<svg viewBox="0 0 100 94"><path d="${HP}" fill="${BUBC[i%BUBC.length]}"/></svg>`;e.style.left=rnd(100)+'vw';e.style.animationDuration=(2.2+Math.random()*1.8)+'s';e.style.animationDelay=(Math.random()*.8)+'s';document.body.appendChild(e);setTimeout(()=>e.remove(),5000)}}

/* ================= DIE SPIELE ================= */
const GAMES=[
{id:'partner',title:'Herzpartner',sub:'Finde die verliebte Zahl',icon:'💞',color:'#ff4f7b',say:'Finde die verliebte Zahl! Zusammen ergeben sie 10.',
 start(el,A){const next=deck();
  const round=()=>{const n=next(),p=10-n;A.task(`${n} + ? = 10`);const o=new Set([p]);while(o.size<4)o.add(rnd(11));
   el.innerHTML=`<div class="eq">${heart(n)}<b class="op">+</b><div class="slot">${heart('?','#ffd3de','q')}</div><b class="op">=</b><div class="ten">10</div></div><div class="opts">${shuffle([...o]).map(v=>`<button class="opt" data-v="${v}">${v}</button>`).join('')}</div>`;
   el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const v=+b.dataset.v;
    if(A.answer(v,v===p)){b.classList.add('right');el.querySelectorAll('.opt').forEach(x=>x.disabled=true);el.querySelector('.slot').innerHTML=heart(v,'#4fb3e8','pop');el.querySelector('.eq').classList.add('love');A.later(()=>A.step(round),1100)}
    else{b.classList.add('wrong');b.disabled=true}})};
  round()}},
{id:'feld',title:'Zehnerfeld',sub:'Wie viele fehlen bis 10?',icon:'🔴',color:'#ff8a3d',say:'Wie viele Punkte fehlen bis 10?',
 start(el,A){const next=deck();
  const round=()=>{const n=next(),p=10-n;A.task(`${n} Punkte: ? fehlen`);
   el.innerHTML=`<div class="frame">${Array.from({length:10},(_,i)=>`<span class="cell"><i class="${i<n?'dot':''}"></i></span>`).join('')}</div><div class="pad">${[0,1,2,3,4,5,6,7,8,9,10].map(v=>`<button class="key" data-v="${v}">${v}</button>`).join('')}</div>`;
   el.querySelectorAll('.key').forEach(b=>b.onclick=()=>{const v=+b.dataset.v;
    if(A.answer(v,v===p)){b.classList.add('right');el.querySelectorAll('.key').forEach(x=>x.disabled=true);el.querySelectorAll('.cell i:not(.dot)').forEach((c,i)=>{c.className='add';c.style.animationDelay=i*.09+'s'});A.later(()=>A.step(round),900+p*90)}
    else{b.classList.add('wrong');b.disabled=true}})};
  round()}},
{id:'memory',title:'Herz-Memory',sub:'Finde die Pärchen',icon:'🃏',color:'#8c6cf0',ft:false,total:()=>PAIRS().length,say:'Dreh zwei Karten um. Findest du zwei verliebte Zahlen?',
 start(el,A){const cards=shuffle(PAIRS().flat());A.task('Memory-Paar');
  el.innerHTML=`<div class="mem m${cards.length}">${cards.map(v=>`<button class="card" data-v="${v}"><span class="in"><span class="back"><svg viewBox="0 0 100 94"><path d="${HP}"/></svg></span><span class="front">${v}</span></span></button>`).join('')}</div>`;
  let open=[],lock=false;
  el.querySelectorAll('.card').forEach(c=>c.onclick=()=>{if(lock||c.classList.contains('up'))return;sfx('tap');c.classList.add('up');open.push(c);
   if(open.length<2)return;lock=true;const[a,b]=open,va=+a.dataset.v,vb=+b.dataset.v,ok=va+vb===10;
   A.later(()=>{A.answer(`${va} + ${vb}`,ok,'Memory-Paar');
    if(ok){a.classList.add('match');b.classList.add('match');open=[];lock=false;A.solved();A.task('Memory-Paar')}
    else A.later(()=>{a.classList.remove('up');b.classList.remove('up');open=[];lock=false},1000)},450)})}},
{id:'party',title:'Pärchen-Party',sub:'Tippe zwei Zahlen, die 10 ergeben',icon:'🎈',color:'#21b89a',say:'Tippe zwei Zahlen an, die zusammen 10 ergeben.',
 start(el,A){
  const board=()=>{const nums=shuffle(shuffle(PAIRS()).slice(0,5).flat());A.task('Pärchen gesucht');let sel=null,left=nums.length;
   el.innerHTML=`<div class="party">${nums.map((v,i)=>`<button class="bub" style="--h:${BUBC[i%BUBC.length]};--r:${rnd(14)-7}deg;--d:${(i%5)*.3}s" data-v="${v}">${v}</button>`).join('')}</div>`;
   el.querySelectorAll('.bub').forEach(b=>b.onclick=()=>{if(b.classList.contains('gone'))return;
    if(!sel){sel=b;b.classList.add('sel');sfx('tap');return}
    if(sel===b){b.classList.remove('sel');sel=null;return}
    const s0=sel,a=+s0.dataset.v,c=+b.dataset.v;sel=null;s0.classList.remove('sel');
    if(A.answer(`${a} + ${c}`,a+c===10,'Pärchen gesucht')){s0.classList.add('gone');b.classList.add('gone');left-=2;A.solved();A.task('Pärchen gesucht');if(G&&!G.sess.done&&!left)A.later(board,700)}
    else[s0,b].forEach(x=>{x.classList.add('shake');A.later(()=>x.classList.remove('shake'),480)})})};
  board()}},
{id:'check',title:'Stimmt das?',sub:'Verliebt oder nicht?',icon:'👍',color:'#4fb3e8',ft:true,say:'Sind die zwei Zahlen verliebt? Ergeben sie zusammen 10?',
 start(el,A){const next=deck();
  const round=()=>{const a=next(),yes=Math.random()<.5;let b=10-a;if(!yes){const o=[-2,-1,1,2].map(d=>b+d).filter(x=>x>=0&&x<=10);b=o[rnd(o.length)]}
   A.task(`${a} + ${b}`);
   el.innerHTML=`<div class="eq">${heart(a)}<b class="op">+</b>${heart(b,'#4fb3e8')}</div><p class="fb">&nbsp;</p><div class="yn"><button data-v="1">${heart('','#ff4f7b')}<span>Ja, verliebt!</span></button><button data-v="0"><svg class="hs" viewBox="0 0 100 94"><path d="${HP}" fill="#c3bbcf"/><path d="M52 16 42 40l14 12-10 26" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round"/></svg><span>Nein</span></button></div>`;
   el.querySelectorAll('.yn button').forEach(btn=>btn.onclick=()=>{const said=btn.dataset.v==='1',ok=said===(a+b===10);A.answer(said?'verliebt':'nicht verliebt',ok);
    el.querySelectorAll('.yn button').forEach(x=>x.disabled=true);btn.classList.add(ok?'right':'shake');
    const fb=el.querySelector('.fb');fb.textContent=`${a} + ${b} = ${a+b}`+(a+b===10?' – verliebt!':' – nicht verliebt');fb.className='fb '+(ok?'ok':'no');
    A.later(()=>A.step(round,ok),ok?1300:2400)})};
  round()}},
{id:'raetsel',title:'Rechenrätsel',sub:'Welche Zahl fehlt?',icon:'✏️',color:'#ffc93c',dark:true,say:'Welche Zahl fehlt? Zusammen ergeben sie 10.',
 start(el,A){const next=deck();
  const round=()=>{const a=next(),p=10-a,f=rnd(3),bx='<span class="box">?</span>';
   const eq=[`<span>${a}</span><span>+</span>${bx}<span>=</span><span>10</span>`,`${bx}<span>+</span><span>${a}</span><span>=</span><span>10</span>`,`<span>10</span><span>=</span><span>${a}</span><span>+</span>${bx}`][f];
   A.task([`${a} + ? = 10`,`? + ${a} = 10`,`10 = ${a} + ?`][f]);
   el.innerHTML=`<div class="sum">${eq}</div><div class="pad">${[0,1,2,3,4,5,6,7,8,9,10].map(v=>`<button class="key" data-v="${v}">${v}</button>`).join('')}</div>`;
   el.querySelectorAll('.key').forEach(b=>b.onclick=()=>{const v=+b.dataset.v;
    if(A.answer(v,v===p)){b.classList.add('right');el.querySelectorAll('.key').forEach(x=>x.disabled=true);const x=el.querySelector('.box');x.textContent=v;x.classList.add('ok');A.later(()=>A.step(round),1000)}
    else{b.classList.add('wrong');b.disabled=true}})};
  round()}},
{id:'regen',title:'Herzregen',sub:'Fang die Partner-Herzen',icon:'🌧️',color:'#d9468f',neu:true,say:'Fang nur die Herzen mit der verliebten Zahl!',
 start(el,A){
  el.innerHTML=`<div class="rain"><div class="tgt"><span>Fang die Partner von</span><span class="tg"></span></div><div class="sky"></div></div>`;
  const sky=el.querySelector('.sky'),tg=el.querySelector('.tg'),next=deck(),g=G;let target=0,since=0,drops=[],last=performance.now(),acc=0;
  const setT=()=>{target=next();tg.innerHTML=heart(target);A.task(`Partner von ${target}`);const old=drops;drops=[];old.forEach(d=>{d.hit=true;d.el.classList.add('fade')});A.later(()=>old.forEach(d=>d.el.remove()),300)};
  const spawn=()=>{const p=10-target,good=since>=2||Math.random()<.38;let v=p;if(!good){const o=POOL().filter(x=>x!==p);v=o[rnd(o.length)]}since=good?0:since+1;
   const b=document.createElement('button');b.className='drop';b.innerHTML=heart(v,BUBC[rnd(BUBC.length)]);b.style.left=(10+rnd(Math.max(1,sky.clientWidth-140)))+'px';
   const d={el:b,v,y:-130,sp:(sky.clientHeight+130)/(6.5+Math.random()*1.5)};b.style.transform=`translateY(${d.y}px)`;drops.push(d);sky.appendChild(b);
   b.addEventListener(window.PointerEvent?'pointerdown':'touchstart',e=>{e.preventDefault();if(d.hit||!G)return;d.hit=true;drops=drops.filter(x=>x!==d);const ok=v===10-target;A.answer(v,ok);
    b.classList.add(ok?'caught':'bad');A.later(()=>b.remove(),450);if(ok)A.step(setT)})};
  const loop=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;acc+=dt;if(acc>1.2){acc=0;spawn()}const H=sky.clientHeight;
   drops=drops.filter(d=>{d.y+=d.sp*dt;d.el.style.transform=`translateY(${d.y}px)`;if(d.y>H+10){d.el.remove();return false}return true});
   if(G===g)g.raf=requestAnimationFrame(loop)};
  setT();spawn();g.raf=requestAnimationFrame(loop)}}
];

/* ================= Start & Menü ================= */
let duoI=0;setInterval(()=>{const P=[[3,7],[4,6],[2,8],[1,9],[5,5]];duoI=(duoI+1)%P.length;$('#nL').textContent=P[duoI][0];$('#nR').textContent=P[duoI][1]},2600);
function renderKl(){$('#klBtns').innerHTML=KNAMES.map(k=>`<button data-k="${k}" style="--c:${KFARBE[k]}" class="${k===KK?'on':''}">${k}</button>`).join('')}
function resetPick(){CH=null;$('#pickAv').textContent='?';$('#goBtn').disabled=true;const n=KK?KLASSEN[KK].length:0;
  $('#pickName').textContent=!KK?'Zuerst die Klasse wählen':n?'Wer bist du? Tippe hier!':'Für diese Klasse sind noch keine Kinder eingetragen';$('#pickBtn').disabled=!n}
function chooseKl(k){KK=k;D.children=KLASSEN[k];D.settings=Object.assign(SDEF(),CFGS[k]||{});renderKl();resetPick()}
$('#klBtns').onclick=e=>{const b=e.target.closest('button');if(!b)return;sfx('tap');chooseKl(b.dataset.k);say('Klasse '+b.dataset.k)};
renderKl();resetPick();
function renderPick(){$('#pickGrid').innerHTML=D.children.map(c=>`<button data-id="${esc(c.id)}"><span class="av">${avImg(c)}</span><span>${esc(c.name)}</span></button>`).join('')}
$('#pickBtn').onclick=()=>{renderPick();$('#pickModal').classList.add('on')};
$('#pickGrid').onclick=e=>{const b=e.target.closest('button');if(!b)return;CH=D.children.find(c=>c.id===b.dataset.id);$('#pickAv').innerHTML=avImg(CH);$('#pickName').textContent=CH.name;$('#goBtn').disabled=false;$('#pickModal').classList.remove('on');sfx('tap');say('Hallo '+CH.name+'!')};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('.modal').classList.remove('on'));
$('#goBtn').onclick=()=>{if(CH){renderMenu();show('menu')}};
$('#switchBtn').onclick=()=>{resetPick();show('start')};
function renderMenu(){$('#meAv').innerHTML=avImg(CH);$('#meHi').textContent='Hallo, '+CH.name+'!';
  const tot=GAMES.reduce((s,g)=>s+(D.best[CH.id+'|'+g.id]||0),0);$('#meStars').textContent=`Klasse ${KK} · ★ ${tot} von ${GAMES.length*3} Sternen`;
  $('#tiles').innerHTML=GAMES.map((g,i)=>{const b=D.best[CH.id+'|'+g.id]||0;return `<button class="tile ${g.dark?'dk':''}" style="--c:${g.color}" data-i="${i}">${g.neu?'<span class="neu">NEU</span>':''}<span class="ic">${g.icon}</span><h3>${g.title}</h3><p>${g.sub}</p><span class="st">${[1,2,3].map(k=>`<svg viewBox="0 0 24 24" class="${k<=b?'on':''}">${STAR}</svg>`).join('')}</span></button>`}).join('')}
$('#tiles').onclick=e=>{const t=e.target.closest('.tile');if(t)startGame(GAMES[+t.dataset.i])};
$('#ver').textContent=VERSION;
$('#gHome').onclick=()=>{stopGame();renderMenu();show('menu')};
$('#gSay').onclick=()=>{if(G)say(G.def.say,true)};
$('#toMenu').onclick=()=>{renderMenu();show('menu')};

/* ================= Geheimer Zugang: Titel 2 Sekunden gedrückt halten ================= */
let lp;const ttl=$('#title');
['pointerdown','touchstart','mousedown'].forEach(ev=>ttl.addEventListener(ev,()=>{clearTimeout(lp);lp=setTimeout(openPin,2000)}));
['pointerup','pointerleave','pointercancel','touchend','touchcancel','mouseup','mouseleave'].forEach(ev=>ttl.addEventListener(ev,()=>clearTimeout(lp)));
ttl.addEventListener('contextmenu',e=>e.preventDefault());
let pin='';
$('#ppad').innerHTML=[1,2,3,4,5,6,7,8,9,'✕',0,'⌫'].map(k=>`<button data-k="${k}">${k}</button>`).join('');
function openPin(){pin='';dots();$('#pinModal').classList.add('on')}
function dots(){document.querySelectorAll('#pdots i').forEach((d,i)=>d.classList.toggle('f',i<pin.length))}
$('#ppad').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;
  if(k==='✕'){$('#pinModal').classList.remove('on');return}
  if(k==='⌫'){pin=pin.slice(0,-1);dots();return}
  if(pin.length<4)pin+=k;dots();
  if(pin.length===4){const p=pin;pin='x';
    api('data',{pin:p}).then(j=>{TP=p;applyT(j);setNet(true);$('#pinModal').classList.remove('on');TT='ov';TK=null;renderT();show('teacher')})
    .catch(err=>{const m=err.message;if(m==='noserver')toast('Der Online-Speicher ist noch nicht eingerichtet (siehe Anleitung).');else if(m==='gesperrt')toast('Zu viele falsche Versuche – bitte 10 Minuten warten.');else if(m!=='pin')toast('Keine Verbindung zum Online-Speicher.');
      const d=$('#pdots');d.classList.add('shake');setTimeout(()=>{d.classList.remove('shake');pin='';dots()},450)})}};

/* ================= Lehrerbereich ================= */
let TF={from:null,to:null},TT='ov',TK=null,TROLE=null,TCL='1a',TPINS={};
function applyT(j){TROLE=j.role||'admin';TCL=KLASSEN[j.klasse]?j.klasse:'1a';D.children=KLASSEN[TCL];D.settings=Object.assign(SDEF(),j.settings||{});D.sessions=j.sessions||[];if(j.best)D.best=j.best;TPINS=j.pins||{};TS=new Date();
  const sel=$('#tKl');sel.hidden=TROLE!=='admin';sel.value=TCL;$('#tTitle').textContent=TROLE==='admin'?'Lehrerbereich · Gesamt':'Lehrerbereich · Klasse '+TCL}
const inRange=s=>!(TF.from&&s.start<TF.from)&&!(TF.to&&s.start>TF.to);
function agg(list){const r={n:list.length,done:0,tasks:0,att:0,err:0,first:0,ftTasks:0,time:0,last:0};
  list.forEach(s=>{if(s.done)r.done++;r.tasks+=s.solved;r.att+=s.attempts;r.err+=s.errors;if(s.ft!==false){r.first+=s.first;r.ftTasks+=s.solved}r.time+=Math.max(0,s.end-s.start);r.last=Math.max(r.last,s.end)});return r}
const pctN=(a,b)=>b?Math.round(a/b*100):0;
const pct=(a,b)=>b?pctN(a,b)+' %':'–';
function dur(ms){const s=Math.round(ms/1000);if(s<60)return s+' s';const m=Math.floor(s/60);if(m<60)return m+' min '+String(s%60).padStart(2,'0')+' s';return Math.floor(m/60)+' h '+(m%60)+' min'}
const fD=t=>new Date(t).toLocaleDateString('de-AT',{day:'2-digit',month:'2-digit',year:'numeric'});
const fT=t=>new Date(t).toLocaleTimeString('de-AT',{hour:'2-digit',minute:'2-digit'});
const gName=s=>(GAMES.find(g=>g.id===s.game)||{}).title||s.title;
const kpi=(v,l)=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
const rq=(e,a)=>{const q=pctN(e,a);return `<div class="rq"><div class="bar"><i style="width:${q}%"></i></div><span>${a?q+' %':'–'}</span></div>`};

function setRange(days){if(!days)TF={from:null,to:null};else{const f=new Date();f.setHours(0,0,0,0);f.setDate(f.getDate()-(days-1));TF={from:+f,to:null}}
  $('#fFrom').value=TF.from?toISO(TF.from):'';$('#fTo').value='';document.querySelectorAll('#tFilter .chip').forEach(c=>c.classList.toggle('on',+c.dataset.r===days));renderT()}
const toISO=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
document.querySelectorAll('#tFilter .chip').forEach(c=>c.onclick=()=>setRange(+c.dataset.r));
$('#fFrom').onchange=$('#fTo').onchange=()=>{const f=$('#fFrom').value,t=$('#fTo').value;TF={from:f?+new Date(f+'T00:00:00'):null,to:t?+new Date(t+'T23:59:59'):null};document.querySelectorAll('#tFilter .chip').forEach(c=>c.classList.remove('on'));renderT()};
function rangeText(){if(!TF.from&&!TF.to)return'Zeitraum: alle Daten';return'Zeitraum: '+(TF.from?fD(TF.from):'Beginn')+' bis '+(TF.to?fD(TF.to):'heute')}

document.querySelectorAll('.ttabs button').forEach(b=>b.onclick=()=>{TT=b.dataset.tab;renderT()});
$('#tClose').onclick=()=>{TP=null;TROLE=null;D.sessions=[];KK=null;D.children=[];renderKl();resetPick();show('start')};
let TS=null;
async function reloadT(msg=true){try{applyT(await api('data',{pin:TP,klasse:TCL}));renderT();if(msg)toast('Daten aktualisiert')}catch(e){toast('Aktualisieren fehlgeschlagen – Internet prüfen.')}}
$('#tKl').onchange=e=>{TCL=e.target.value;TK=null;$('#tMain').innerHTML='<p class="muted">Lade Klasse '+TCL+' …</p>';reloadT(false)};
$('#tReload').onclick=reloadT;
function renderT(){document.querySelectorAll('.ttabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===TT));$('#tFilter').style.display=TT==='set'?'none':'';
  $('#tMain').innerHTML=TT==='ov'?tOv():TT==='kid'?tKid():tSet()}

function tOv(){const ss=D.sessions.filter(inRange),T=agg(ss);
  const rows=D.children.map(c=>({c,r:agg(ss.filter(s=>s.child===c.id))}));
  return `<div class="kpis">${kpi(new Set(ss.map(s=>s.child)).size+' / '+D.children.length,'Kinder aktiv')}${kpi(T.n,'Spiele gestartet')}${kpi(T.tasks,'Aufgaben gelöst')}${kpi(T.att,'Versuche')}${kpi(T.err,'Fehlversuche')}${kpi(pct(T.err,T.att),'Fehlerquote')}${kpi(dur(T.time),'Lernzeit gesamt')}</div>
  <div class="tactions"><button class="tbtn" data-act="pdfclass">Klassen-PDF herunterladen</button><button class="tbtn alt" data-act="reload">Daten aktualisieren</button><span class="hint" style="margin:0">Stand: ${TS?fT(TS)+' Uhr':'–'} · Daten aus dem Online-Speicher</span></div>
  <div class="card2"><h3>Klasse ${TCL} – alle Kinder</h3>${D.children.length?'':'<p class="muted">Für diese Klasse sind noch keine Kinder eingetragen.</p>'}<p class="hint">Tippe auf ein Kind für die Einzelauswertung. ${esc(rangeText())}</p><div class="scroll"><table><thead><tr><th>Kind</th><th class="n">Spiele</th><th class="n">Aufgaben</th><th class="n">Versuche</th><th class="n">Fehler</th><th>Fehlerquote</th><th class="n">Auf Anhieb richtig</th><th class="n">Lernzeit</th><th class="n">Zuletzt aktiv</th></tr></thead><tbody>
  ${rows.map(({c,r})=>`<tr class="click" data-act="kid" data-id="${esc(c.id)}"><td><span class="tav">${avImg(c)}</span>${esc(c.name)}</td>${r.n?`<td class="n">${r.n}</td><td class="n">${r.tasks}</td><td class="n">${r.att}</td><td class="n">${r.err}</td><td>${rq(r.err,r.att)}</td><td class="n">${pct(r.first,r.ftTasks)}</td><td class="n">${dur(r.time)}</td><td class="n">${fD(r.last)} ${fT(r.last)}</td>`:'<td colspan="8" class="muted">noch nicht gespielt</td>'}</tr>`).join('')}
  </tbody></table></div></div>`}

function kidData(id){const ss=D.sessions.filter(s=>s.child===id&&inRange(s)).sort((a,b)=>b.start-a.start);
  const games=GAMES.map(g=>({g,r:agg(ss.filter(s=>s.game===g.id))})).filter(x=>x.r.n);
  const e={};ss.forEach(s=>s.log.forEach(l=>{if(!l.ok){const k=l.task+'  →  '+l.given;e[k]=(e[k]||0)+1}}));
  return{ss,T:agg(ss),games,errs:Object.entries(e).sort((a,b)=>b[1]-a[1]).slice(0,10)}}
function tKid(){if(!D.children.some(c=>c.id===TK))TK=D.children[0]&&D.children[0].id;const c=D.children.find(c=>c.id===TK);if(!c)return'<p>Keine Kinder angelegt.</p>';
  const{ss,T,games,errs}=kidData(c.id);
  return `<div class="kidhead"><select id="kidSel" aria-label="Kind wählen">${D.children.map(k=>`<option value="${esc(k.id)}" ${k.id===c.id?'selected':''}>${esc(k.name)}</option>`).join('')}</select><button class="tbtn" data-act="pdfkid">PDF für ${esc(c.name)} herunterladen</button></div>
  <div class="kpis">${kpi(T.n,'Spiele gestartet')}${kpi(T.done,'Spiele beendet')}${kpi(T.tasks,'Aufgaben gelöst')}${kpi(T.att,'Versuche')}${kpi(T.err,'Fehlversuche')}${kpi(pct(T.err,T.att),'Fehlerquote')}${kpi(pct(T.first,T.ftTasks),'auf Anhieb richtig')}${kpi(dur(T.time),'Lernzeit')}</div>
  ${ss.length?`<div class="card2"><h3>Nach Spielen</h3><div class="scroll"><table><thead><tr><th>Spiel</th><th class="n">Gespielt</th><th class="n">Aufgaben</th><th class="n">Versuche</th><th class="n">Fehler</th><th>Fehlerquote</th><th class="n">Lernzeit</th><th class="n">Beste Sterne</th></tr></thead><tbody>
  ${games.map(({g,r})=>`<tr><td>${g.icon} ${g.title}</td><td class="n">${r.n}</td><td class="n">${r.tasks}</td><td class="n">${r.att}</td><td class="n">${r.err}</td><td>${rq(r.err,r.att)}</td><td class="n">${dur(r.time)}</td><td class="n">${'★'.repeat(D.best[c.id+'|'+g.id]||0)||'–'}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card2"><h3>Alle Spielrunden</h3><p class="hint">Tippe auf eine Zeile, um jede einzelne Antwort mit Bedenkzeit zu sehen.</p><div class="scroll"><table><thead><tr><th>Datum</th><th>Uhrzeit</th><th>Spiel</th><th class="n">Dauer</th><th class="n">Aufgaben</th><th class="n">Versuche</th><th class="n">Fehler</th><th class="n">Auf Anhieb</th><th>Status</th></tr></thead><tbody>
  ${ss.map(s=>`<tr class="click" data-act="log"><td>${fD(s.start)}</td><td>${fT(s.start)}</td><td>${esc(gName(s))}</td><td class="n">${dur(s.end-s.start)}</td><td class="n">${s.solved} / ${s.total}</td><td class="n">${s.attempts}</td><td class="n">${s.errors}</td><td class="n">${s.ft===false?'–':s.first}</td><td><span class="status ${s.done?'':'ab'}">${s.done?'fertig':'abgebrochen'}</span></td></tr><tr hidden><td colspan="9"><div class="log">${s.log.map(l=>`<span class="${l.ok?'':'x'}">${esc(l.task)} → ${esc(l.given)} ${l.ok?'✓':'✗'} · ${(l.ms/1000).toFixed(1).replace('.',',')} s</span>`).join('')}</div></td></tr>`).join('')}</tbody></table></div></div>
  <div class="card2"><h3>Häufigste Fehler</h3>${errs.length?`<table><thead><tr><th>Aufgabe → falsche Antwort</th><th class="n">Anzahl</th></tr></thead><tbody>${errs.map(([k,v])=>`<tr><td>${esc(k)}</td><td class="n">${v}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Keine Fehler – toll!</p>'}</div>`
  :'<div class="card2"><p class="muted">In diesem Zeitraum hat '+esc(c.name)+' noch nicht gespielt.</p></div>'}`}

function tSet(){const st=D.settings;
  return `<div class="card2"><h3>Spiel-Einstellungen für Klasse ${TCL}</h3><div class="form">
  <label>Aufgaben pro Spiel <select data-set="n"><option value="5" ${st.n==5?'selected':''}>5</option><option value="10" ${st.n==10?'selected':''}>10</option></select></label>
  <label class="chk"><input type="checkbox" data-set="zero" ${st.zero?'checked':''}> 0 und 10 als verliebtes Paar einbeziehen</label>
  <label class="chk"><input type="checkbox" data-set="sound" ${st.sound?'checked':''}> Töne bei richtig / falsch</label>
  <label class="chk"><input type="checkbox" data-set="voice" ${st.voice?'checked':''}> Aufgaben automatisch vorlesen</label></div></div>
  <div class="card2"><h3>Klassenliste ${TCL} (${D.children.length})</h3><p class="hint">Die Namen und Bilder sind fest in der App hinterlegt. Änderungen bitte über Claude einspielen lassen.</p><div class="klist">${D.children.map(c=>`<span>${avImg(c)}${esc(c.name)}</span>`).join('')}</div></div>
  ${pinCard()}
  <div class="card2"><h3>Daten</h3><p class="hint">Alle Ergebnisse werden ausschließlich online in deiner Google-Tabelle (Blatt „Spielrunden“) gespeichert – nicht auf den iPads. Klasse ${TCL}: ${D.sessions.length} Spielrunden. Die Einstellungen gelten für alle iPads dieser Klasse.</p>
  <div class="tactions"><button class="tbtn alt" data-act="reload">Daten aktualisieren</button><button class="tbtn danger" data-act="wipe">Alle Ergebnisse der Klasse ${TCL} löschen</button></div></div>
  <p class="hint">${VERSION}</p>`}

const pinIn=id=>`<input id="${id}" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 Ziffern" style="width:130px">`;
function pinCard(){const hint='<p class="hint" style="margin-top:10px">Zugang: Auf dem Startbildschirm den Titel „Die verliebten Zahlen“ 2 Sekunden gedrückt halten. Jede PIN muss anders sein.</p>';
  if(TROLE!=='admin')return `<div class="card2"><h3>Deine PIN (Klasse ${TCL})</h3><div class="form"><label>Neue PIN ${pinIn('pin_own')}</label><button class="tbtn" data-act="savepin" data-for="own">PIN speichern</button></div>${hint}</div>`;
  return `<div class="card2"><h3>Zugänge</h3><div class="form">
  <label><b style="min-width:150px">Gesamtzugang (du)</b> ${pinIn('pin_admin')} <button class="tbtn" data-act="savepin" data-for="admin">Speichern</button></label>
  ${KNAMES.map(k=>`<label><b style="min-width:150px">Klasse ${k}</b> ${pinIn('pin_'+k)} <button class="tbtn" data-act="savepin" data-for="${k}">Speichern</button> <span class="status ${TPINS[k]?'':'ab'}">${TPINS[k]?'PIN vergeben':'noch keine PIN'}</span></label>`).join('')}
  </div><p class="hint" style="margin-top:10px">Gib jeder Klassenlehrerin bzw. jedem Klassenlehrer die PIN der eigenen Klasse. Mit dieser PIN sieht man nur die eigene Klasse und kann die eigene PIN ändern.</p>${hint}</div>`}
$('#tMain').addEventListener('change',e=>{const t=e.target;
  if(t.id==='kidSel'){TK=t.value;renderT();return}
  const k=t.dataset.set;if(!k)return;D.settings[k]=t.type==='checkbox'?t.checked:+t.value;
  api('save',{pin:TP,klasse:TCL,settings:{[k]:D.settings[k]}}).then(()=>toast('Gespeichert – gilt für alle iPads der Klasse '+TCL)).catch(()=>toast('Speichern fehlgeschlagen – Internet prüfen.'))});
$('#tMain').addEventListener('click',async e=>{const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;
  if(a==='kid'){TK=t.dataset.id;TT='kid';renderT();window.scrollTo(0,0)}
  else if(a==='log'){const n=t.nextElementSibling;n.hidden=!n.hidden}
  else if(a==='pdfclass'){if(!D.children.length){toast('Für diese Klasse sind noch keine Kinder eingetragen.');return}makePDF(D.children.map(c=>c.id),'Klassenauswertung-'+TCL)}
  else if(a==='pdfkid'){const c=D.children.find(c=>c.id===TK);makePDF([TK],'Auswertung-'+c.name)}
  else if(a==='reload')reloadT();
  else if(a==='savepin'){const w=t.dataset.for,inp=$('#pin_'+w),p=inp.value.trim();if(!/^\d{4}$/.test(p)){toast('Die PIN muss genau 4 Ziffern haben.');return}
    try{await api('save',{pin:TP,newPin:p,pinFor:w==='own'?TCL:w});if(w==='own'||w==='admin')TP=p;else TPINS[w]=true;inp.value='';renderT();toast(w==='own'||w==='admin'?'Deine neue PIN ist gespeichert':'PIN für Klasse '+w+' gespeichert')}
    catch(e){toast(e.message==='pinvergeben'?'Diese PIN ist schon vergeben – bitte eine andere wählen.':'Speichern fehlgeschlagen – Internet prüfen.')}}
  else if(a==='wipe'){if(await ask('Wirklich ALLE Ergebnisse der Klasse '+TCL+' im Online-Speicher löschen? Das kann nicht rückgängig gemacht werden.','Ja, löschen')){try{await api('wipe',{pin:TP,klasse:TCL});D.sessions=[];D.best={};renderT();toast('Alle Ergebnisse gelöscht')}catch(e){toast('Löschen fehlgeschlagen – Internet prüfen.')}}}
});

const stamp=()=>toISO(Date.now());

/* PDF (jsPDF) */
const P=s=>String(s).replace(/→/g,'->').replace(/[–—]/g,'-').replace(/[^\x20-\x7E\xA0-\xFF]/g,'').replace(/\s+/g,' ').trim();
function makePDF(ids,fname){const J=window.jspdf;if(!J||!J.jsPDF){toast('PDF-Funktion nicht geladen – bitte Internetverbindung prüfen und Seite neu laden.');return}
  const doc=new J.jsPDF({unit:'mm',format:'a4'}),W=210,rose=[255,79,123],ink=[43,35,64];let first=true;
  const head=t=>{if(!first)doc.addPage();first=false;doc.setFillColor(...rose);doc.rect(0,0,W,24,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(17);doc.text(P(t),14,15);
    doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Die verliebten Zahlen',W-14,11,{align:'right'});doc.text(P(rangeText()),W-14,17,{align:'right'});doc.setTextColor(...ink);return 34};
  const tbl=(y,head,body,opt={})=>{doc.autoTable(Object.assign({startY:y,head:[head],body,theme:'striped',styles:{font:'helvetica',fontSize:9,cellPadding:2,textColor:ink},headStyles:{fillColor:ink,textColor:255},margin:{left:14,right:14}},opt));return doc.lastAutoTable.finalY+8};
  const h3=(y,t)=>{if(y>262){doc.addPage();y=20}doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text(P(t),14,y);doc.setFont('helvetica','normal');return y+3};
  if(ids.length>1){let y=head('Klassenübersicht '+TCL);const ss=D.sessions.filter(inRange);
    y=tbl(y,['Kind','Spiele','Aufgaben','Versuche','Fehler','Fehlerquote','Auf Anhieb','Lernzeit','Zuletzt'],D.children.map(c=>{const r=agg(ss.filter(s=>s.child===c.id));return r.n?[P(c.name),r.n,r.tasks,r.att,r.err,pct(r.err,r.att),pct(r.first,r.ftTasks),dur(r.time),fD(r.last)]:[P(c.name),{content:'noch nicht gespielt',colSpan:8,styles:{textColor:[140,130,160],halign:'left'}}]}),{columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'},7:{halign:'right'}}})}
  const kids=ids.map(id=>D.children.find(c=>c.id===id)).filter(Boolean);
  kids.forEach(c=>{const{ss,T,games,errs}=kidData(c.id);if(ids.length>1&&!ss.length)return;let y=head('Auswertung: '+c.name+' ('+TCL+')');
    y=tbl(y,['Spiele','Beendet','Aufgaben','Versuche','Fehlversuche','Fehlerquote','Auf Anhieb','Lernzeit'],[[T.n,T.done,T.tasks,T.att,T.err,pct(T.err,T.att),pct(T.first,T.ftTasks),dur(T.time)]],{theme:'grid',headStyles:{fillColor:rose,textColor:255}});
    if(!ss.length){doc.setFontSize(11);doc.text('Im gewählten Zeitraum noch nicht gespielt.',14,y);return}
    y=h3(y,'Nach Spielen');y=tbl(y,['Spiel','Gespielt','Aufgaben','Versuche','Fehler','Fehlerquote','Lernzeit','Sterne'],games.map(({g,r})=>[g.title,r.n,r.tasks,r.att,r.err,pct(r.err,r.att),dur(r.time),(D.best[c.id+'|'+g.id]||0)+' / 3']));
    y=h3(y,'Alle Spielrunden');y=tbl(y,['Datum','Uhrzeit','Spiel','Dauer','Aufgaben','Versuche','Fehler','Auf Anhieb','Status'],ss.map(s=>[fD(s.start),fT(s.start),P(gName(s)),dur(s.end-s.start),s.solved+' / '+s.total,s.attempts,s.errors,s.ft===false?'-':s.first,s.done?'fertig':'abgebrochen']));
    if(errs.length){y=h3(y,'Häufigste Fehler');tbl(y,['Aufgabe -> falsche Antwort','Anzahl'],errs.map(([k,v])=>[P(k),v]),{columnStyles:{1:{halign:'right',cellWidth:24}}})}});
  if(first){head('Auswertung');doc.text('Keine Daten vorhanden.',14,34)}
  const n=doc.getNumberOfPages(),now=new Date();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(140,130,160);doc.text(`Erstellt am ${fD(now)} um ${fT(now)} Uhr`,14,290);doc.text(`Seite ${i} von ${n}`,W-14,290,{align:'right'})}
  doc.save(P(fname).replace(/[^\wÄÖÜäöüß-]+/g,'-')+'-'+stamp()+'.pdf');toast('PDF wird erstellt …')}

if('speechSynthesis'in window)try{speechSynthesis.getVoices()}catch(e){}
setNet(false);if(SERVER){$('#net').lastChild.textContent='Verbinde mit dem Online-Speicher …';loadConfig()}
}
