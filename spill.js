'use strict';
const $=(s,e=document)=>e.querySelector(s), scene=$('#scene'), lag=$('#lag');
const FB={apiKey:"AIzaSyCjZllv2f5MrlsaH1BInGm53J36YaQEsDY",authDomain:"nyttarsmysteriet.firebaseapp.com",databaseURL:"https://nyttarsmysteriet-default-rtdb.europe-west1.firebasedatabase.app",projectId:"nyttarsmysteriet",appId:"1:791541696221:web:40a759e13fa62115737d34"};
const LAS1='7314', LAS2='2958';
const KEY='nm2';
const tom=()=>({post:0,slutt:0,stoppet:0,d:{}});
let G=tom(), L={meg:Math.random().toString(36).slice(2,9),agent:0,kode:'',sett:0,film:0,G:null};
try{Object.assign(L,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const lagre=()=>{try{L.G=G;localStorage.setItem(KEY,JSON.stringify(L))}catch(e){}};
let ref=null, oppdater=null, vist=-1, klar=false;

/* felles tilstand: Firebase når vi har spillkode, ellers bare denne telefonen */
function sett(endring){
  if(ref)return ref.update(endring).catch(()=>alert('Får ikke lagret. Sjekk nettet.'));
  for(const [sti,v] of Object.entries(endring)){const d=sti.split('/');let o=G;while(d.length>1){const k=d.shift();o=o[k]=o[k]||{}}if(v===null)delete o[d[0]];else o[d[0]]=v}
  bruk();
}
const d=(k,std)=>(G.d&&G.d[k]!==undefined)?G.d[k]:std;
const del_=(k,v)=>sett({['d/'+k]:v});
function bruk(){
  lagre();if(!klar)return;
  if(G.post!==vist){vist=G.post;tegn()}else if(oppdater)oppdater();
  if(G.film&&G.film.n!==L.film){L.film=G.film.n;lagre();film(G.film.fil,G.film.tekst)}
  meldinger();klokk();
}
async function kobleTil(kode){
  if(!window.firebase)throw new Error('ingen nett');
  if(!firebase.apps.length)firebase.initializeApp(FB);
  await firebase.auth().signInAnonymously();
  const r=firebase.database().ref('spill/'+kode);
  const forste=await r.once('value');
  ref=r;L.kode=kode;G=Object.assign(tom(),forste.val()||{});L.film=G.film?G.film.n:0;lagre();
  r.on('value',s=>{G=Object.assign(tom(),s.val()||{});bruk()},()=>alert('Mistet tilgangen til spillet.'));
  if(L.agent)r.child('agenter/'+L.meg).set(L.agent);
}

let rydd=[];
const hvert=(f,ms)=>{const i=setInterval(f,ms);rydd.push(()=>clearInterval(i))};
const vent=(f,ms)=>{const i=setTimeout(f,ms);rydd.push(()=>clearTimeout(i))};

/* de fire agentene */
const NAVN=['','Sofia','Josefine','Filipa','Albert'], FARGE=['','#ff5a6a','#4ade80','#60a5fa','#facc15'];
/* min rolle: enten meg selv, eller en agent som ikke er koblet til */
const minTur=n=>L.agent===n||!Object.values(G.agenter||{}).includes(n);
const navn=n=>`<b style="color:${FARGE[n]}">${NAVN[n]}</b>`;

/* lyd */
let AC;
function pip(f=600,t=.15,type='square',v=.12,d=0){
  AC=AC||new (window.AudioContext||window.webkitAudioContext)(); AC.resume();
  const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+d;
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);
  o.connect(g).connect(AC.destination);o.start(n);o.stop(n+t);
}
const jippi=()=>[523,659,784,1047].forEach((f,i)=>pip(f,.2,'triangle',.2,i*.12));
const feil=()=>{pip(150,.35,'sawtooth',.2);navigator.vibrate&&navigator.vibrate(200);scene.classList.remove('riste');void scene.offsetWidth;scene.classList.add('riste')};
function snakk(t,spill){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='nb-NO';u.pitch=spill?1.15:t.startsWith('Psst')||t.startsWith('Fort')?1.6:.4;u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

/* byggeklosser */
function vis(html){scene.innerHTML=html;window.scrollTo(0,0)}
function knapp(sel,f){const e=$(sel);if(e)e.onclick=f}
const prof=t=>{const bip=t.startsWith('BIP: ');return `<div class="prof"><b>${bip?'🤖':'🧑‍🔬'}</b><div><b style="font-size:15px;color:#d9f">${bip?'Roboten Bip':'Professor Null'}:</b><br>${t.replace('BIP: ','')}</div></div>`};
function hintKnapp(h){scene.insertAdjacentHTML('beforeend','<button class="sek" id="hint">💡 Hint</button><div id="hinttekst"></div>');let n=0;knapp('#hint',()=>{if(n<h.length)$('#hinttekst').insertAdjacentHTML('beforeend',`<div class="boks">${h[n++]}</div>`)})}
function neste(fra=vist){if(G.post===fra)sett({post:fra+1,d:null})}
let ferdigVist=-1;
function ferdig(tittel,innhold,tekst='Videre'){if(ferdigVist===vist)return;ferdigVist=vist;const fra=vist;jippi();rydd.forEach(f=>f());rydd=[];oppdater=null;vis(`<h1>${tittel}</h1>${innhold}<button id="v">${tekst}</button>`);knapp('#v',()=>neste(fra))}
/* felles skrivefelt: alle ser det de andre skriver */
function felter(sel,sjekk){
  const F=[...scene.querySelectorAll(sel)];
  F.forEach((e,i)=>{e.oninput=()=>{if(e.maxLength===1)e.value=e.value.slice(-1);e.value=e.value.toUpperCase();if(e.maxLength===1&&e.value&&F[i+1])F[i+1].focus();del_('i'+i,e.value)};
    e.onkeydown=ev=>{if(ev.key==='Backspace'&&!e.value&&F[i-1])F[i-1].focus()}});
  oppdater=()=>{F.forEach((e,i)=>{const v=d('i'+i,'');if(e.value!==v)e.value=v});sjekk&&sjekk(F)};oppdater();
  return F;
}

/* video med reserve hvis filen ikke finnes */
function film(fil,tekst,etter){
  lag.hidden=false;
  lag.innerHTML=`<video src="video/${fil}" playsinline controls autoplay></video><button id="ferdig">Fortsett</button>`;
  const slutt=()=>{speechSynthesis&&speechSynthesis.cancel();lag.hidden=true;lag.innerHTML='';etter&&etter()};
  $('video',lag).onerror=()=>{lag.innerHTML=prof(tekst)+'<button id="hor" class="sek">🔊 Hør meldingen</button><button id="ferdig">Fortsett</button>';knapp('#hor',()=>snakk(tekst.replace('BIP: ',''))) ;knapp('#ferdig',slutt);snakk(tekst.replace('BIP: ',''))};
  knapp('#ferdig',slutt);
}

/* QR */
function skann(kode,etter){
  lag.hidden=false;
  lag.innerHTML='<h2>Sikt på QR-lappen</h2><video playsinline muted></video><p class="liten">Virker ikke kameraet? Skriv reservekoden på lappen:</p><div><input id="res" size="8" autocomplete="off"><button id="ok" class="sek">OK</button></div><button id="av" class="sek">Avbryt</button>';
  const v=$('video',lag),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  let strom,aktiv=true,sist=0;
  const lukk=()=>{aktiv=false;strom&&strom.getTracks().forEach(t=>t.stop());lag.hidden=true;lag.innerHTML=''};
  const funnet=()=>{lukk();jippi();etter()};
  const galt=()=>{pip(150,.3,'sawtooth');$('h2',lag).textContent='Feil lapp! Let videre.'};
  knapp('#av',lukk);
  knapp('#ok',()=>$('#res').value.trim().toUpperCase()===kode.ord?funnet():galt());
  function les(t){
    if(!aktiv)return;
    if(t-sist>150&&v.videoWidth){sist=t;c.width=480;c.height=480*v.videoHeight/v.videoWidth;x.drawImage(v,0,0,c.width,c.height);
      const q=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
      if(q){if(q.data===kode.id)return funnet();if(q.data.startsWith('NM-'))galt()}}
    requestAnimationFrame(les);
  }
  navigator.mediaDevices&&navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(s=>{if(!aktiv){s.getTracks().forEach(t=>t.stop());return}strom=s;v.srcObject=s;v.play();requestAnimationFrame(les)}).catch(()=>{$('h2',lag).textContent='Kameraet er ikke tilgjengelig'});
}
const LAPP={A:{id:'NM-A',ord:'ISBIT'},B:{id:'NM-B',ord:'KOMET'},C:{id:'NM-C',ord:'UGLE'},D:{id:'NM-D',ord:'TROLL'},E:{id:'NM-E',ord:'DRAGE'}};
function lappPost(tittel,tekst,lapp,melding,hint){
  return ()=>{vis(`<h2>${tittel}</h2><div class="boks">${tekst}</div><button id="s">📷 Skann QR-lapp</button>`);
    knapp('#s',()=>skann(LAPP[lapp],()=>{if(G.post===vist)sett({post:vist+1,d:null,film:{n:Date.now(),fil:`lapp${lapp}.mp4`,tekst:melding}})}));hintKnapp(hint)}
}

/* 3-åringen */
function liten(spm,valg,riktig){
  return ()=>{vis(`<h1>⭐ Minsteagentens oppdrag ⭐</h1><h2>${spm}</h2><button id="les" class="sek">🔊 Les opp</button><div>${valg.map((v,i)=>`<button class="stor" data-i="${i}">${v[0]}<div style="font-size:15px">${v[1]}</div></button>`).join('')}</div>`);
    snakk(spm,1);knapp('#les',()=>snakk(spm,1));
    scene.querySelectorAll('.stor').forEach(b=>b.onclick=()=>{if(+b.dataset.i===riktig){snakk('Kjempebra!',1);ferdig('🎉 Kjempebra! 🎉','<p style="font-size:70px">🏅</p>')}else{feil();b.style.opacity=.3}})}
}

/* kryssord: de gule rutene danner ordet */
function kryssord(){
  const R=[['RAKETT',2,'Den skytes opp klokka 21'],['BJØRN',1,'Stort dyr som sover hele vinteren'],['SNØMANN',2,'Olaf er en …'],['PLUTO',1,'Liten dvergplanet som en gang var planet'],['ELEFANT',0,'Dyret med snabel'],['SPION',0,'Hemmelig agent'],['VULKAN',3,'Fjell som spruter lava'],['PANDA',1,'Svart-hvit bjørn som spiser bambus'],['KOMPASS',3,'Viser vei mot nord']];
  const HINT=[["Den er lang og spiss","Den har ild bak","Den kan reise veldig høyt opp","Professoren har en i kveld"],["Et dyr med pels","Det er stort og sterkt","Det liker honning","Det sover hele vinteren"],["Den er hvit","Den har ofte skjerf","Nesen kan være en gulrot","Den smelter i sola"],["Den er langt, langt borte i verdensrommet","Den er iskald","Den er liten og rund","Mikke Mus har en hund med samme navn"],["Et grått dyr","Det er kjempestort","Det har store ører","Nesen er veldig lang"],["Et menneske","Liker ikke å bli sett","Finner ut hemmeligheter","Dere er litt sånn i kveld"],["Ser ut som et fjell","Den har et stort hull på toppen","Det kan komme røyk ut av den","Den er glovarm inni"],["Et dyr fra Kina","Det er svart og hvitt","Det spiser bambus","Det ligner en bamse"],["Den er liten og rund","Den har en nål som snurrer","Turfolk har den i sekken","Den viser hvor nord er"]];
  const m=Math.max(...R.map(r=>r[1]));
  vis(`<h2>🧩 Hackerens kryssord</h2><p>Professoren har låst systemet. De gule rutene viser hvor neste spor er.</p><div style="overflow-x:auto">${R.map((r,i)=>`<div class="rad" data-i="${i}"><small>${i+1}</small>${'<span></span>'.repeat(m-r[1])}${[...r[0]].map((b,j)=>`<input maxlength="1" autocomplete="off" autocorrect="off" autocapitalize="characters" class="${j===r[1]?'n':''}">`).join('')}</div>`).join('')}</div><div class="boks"><b>📵 Du har bare et lite hint til hvert ord. Les hintene høyt for hverandre!</b>${R.map((r,i)=>`<div style="margin-top:8px"><b>${i+1}.</b> ${[1,2,3,4].filter(minTur).map(n=>HINT[i][(n-1-i%4+4)%4]).join(' · ')}</div>`).join('')}</div>`);
  felter('.rad input',()=>{let ok=true;scene.querySelectorAll('.rad').forEach(r=>{const o=R[r.dataset.i][0],inn=[...r.querySelectorAll('input')],riktig=inn.map(x=>x.value).join('')===o;inn.forEach(x=>x.style.color=riktig?'#7f7':'#fff');ok=ok&&riktig});
    if(ok){document.activeElement.blur();ferdig('Kryssordet er løst!','<div class="kode" style="font-size:34px;letter-spacing:4px">KJØLESKAP</div><p>Løp dit! Det ligger en hemmelig lapp der.</p>')}});
  hintKnapp(['Gul rute i ord 1 er en K.','Det gule ordet er en ting på kjøkkenet som holder maten kald.']);
}

/* laser og speil */
function laser(){
  const N=6, speil={'0,3':'\\','3,3':'/','3,1':'/','5,1':'\\','5,4':'/','2,4':'/','1,1':'/','4,2':'\\','1,5':'/'};
  const std={};Object.keys(speil).forEach((k,i)=>std[k]=i%3===2?speil[k]:(speil[k]==='/'?'\\':'/'));
  const eier={'0,3':1,'3,3':2,'5,1':3,'5,4':4,'3,1':1,'2,4':2,'1,1':3,'4,2':4,'1,5':1};
  const snudd=k=>d('s'+k.replace(',','_'),std[k]);let naa={};
  vis(`<h2>🔦 Laserlabyrinten</h2><p>Trykk på speilene for å snu dem. Laseren må treffe satellitten 🛰️ til høyre.</p><p>Du kan bare snu speil med <b>din farge</b>: ${[1,2,3,4].map(navn).join(' · ')}</p><div style="display:flex;align-items:flex-start;gap:4px"><div style="width:26px;padding-top:12px">🔴</div><div class="nett" style="grid-template-columns:repeat(6,1fr);flex:1;margin:0">${[...Array(36)].map((_,i)=>{const k=`${i/6|0},${i%6}`;return k in speil?`<button class="speil" data-k="${k}"></button>`:`<div data-k="${k}"></div>`}).join('')}</div><div id="sat" style="width:26px;align-self:flex-start"></div></div>`);
  const celle=k=>$(`[data-k="${k}"]`);
  setTimeout(()=>{const s=$('#sat');s.textContent='🛰️';s.style.marginTop=(celle('2,0').offsetTop-celle('0,0').offsetTop+10)+'px'});
  let vunnet=false;
  function spor(){
    Object.keys(speil).forEach(k=>naa[k]=snudd(k));
    scene.querySelectorAll('[data-k]').forEach(e=>{e.classList.remove('lys');e.textContent=naa[e.dataset.k]||''});
    let r=0,c=0,dr=0,dc=1,n=0;
    while(r>=0&&r<N&&c>=0&&c<N&&n++<60){const k=`${r},${c}`;celle(k).classList.add('lys');const s=naa[k];
      if(s==='/')[dr,dc]=[-dc,-dr];else if(s)[dr,dc]=[dc,dr];r+=dr;c+=dc}
    if(!vunnet&&r===2&&c===6){vunnet=true;vent(()=>ferdig('Satellitten er truffet!','<p>Husk denne bokstaven. Skriv den gjerne ned!</p><div class="bokstav">R</div>'),900)}
  }
  scene.querySelectorAll('.speil').forEach(b=>{b.style.boxShadow=`inset 0 0 0 3px ${FARGE[eier[b.dataset.k]]}`;b.onclick=()=>{const k=b.dataset.k;if(!minTur(eier[k]))return feil();pip(900,.05);del_('s'+k.replace(',','_'),snudd(k)==='/'?'\\':'/')}});
  oppdater=spor;spor();hintKnapp(['Følg den røde strålen og snu det første speilet den treffer feil.','Strålen skal gå: bort, ned, venstre, ned, høyre, opp og ut til høyre.']);
}

/* kodeknekker */
function kodelas(tittel,svar,innhold,etter,hint){
  vis(`<h2>${tittel}</h2>${innhold}<div><input id="k" inputmode="numeric" maxlength="${svar.length}" size="${svar.length+1}" autocomplete="off"><button id="ok">Test</button></div>`);
  felter('#k',F=>{if(d('ok'))etter()});knapp('#ok',()=>$('#k').value===svar?del_('ok',1):feil());hintKnapp(hint);
}
function knekker(){
  const rad=(g,t)=>`<div style="display:flex;gap:10px;align-items:center;margin:6px 0"><b style="font:800 24px ui-monospace,Menlo,monospace;letter-spacing:4px">${g}</b><span style="font-size:14px">${t}</span></div>`;
  kodelas('🔐 Kodeknekkeren',LAS1,`<p>Finn den 4-sifrede koden til <b>hengelås 1</b>. Alle fire sifre er forskjellige.</p><div class="boks">${rad('1234','1 riktig på rett plass, 2 riktige på feil plass')}${rad('5678','1 riktig på feil plass')}${rad('4071','3 riktige, alle på feil plass')}${rad('3765','2 riktige, begge på feil plass')}${rad('7290','1 riktig på rett plass')}${rad('1943','3 riktige, alle på feil plass')}${rad('6437','3 riktige, alle på feil plass')}</div>`,
    ()=>ferdig('Koden stemmer!',`<div class="kode">${LAS1}</div><p>Åpne <b>hengelås 1</b>. Inni ligger det en ny lapp.</p>`,'Vi har lappen'),
    ['Se på 5678 og 7290: hvilke sifre kan du stryke eller være sikker på?','Koden begynner med 7.','Koden er 73 _ _.']);
}

/* puslespill */
function puslespill(){
  const b=document.createElement('canvas');b.width=600;b.height=800;const x=b.getContext('2d');
  x.fillStyle='#0a3d62';x.fillRect(0,0,600,800);x.strokeStyle='#ffffff30';for(let i=0;i<=800;i+=40){x.beginPath();x.moveTo(i,0);x.lineTo(i,800);x.moveTo(0,i);x.lineTo(600,i);x.stroke()}
  x.textAlign='center';x.fillStyle='#fff';x.font='bold 46px sans-serif';x.fillText('HEMMELIG KART',300,70);
  x.font='190px sans-serif';x.fillText('🚀',160,320);x.font='130px sans-serif';x.fillText('🏠',450,270);x.fillText('📮',300,520);
  x.strokeStyle='#ff4040';x.lineWidth=12;x.setLineDash([24,18]);x.beginPath();x.moveTo(440,290);x.bezierCurveTo(560,420,450,500,380,480);x.stroke();x.setLineDash([]);
  x.fillStyle='#ffd166';x.font='bold 64px sans-serif';x.fillText('GÅ UT!',300,650);x.fillText('LET VED',300,720);x.fillText('POSTKASSEN',300,785);
  const START=[3,5,0,1,2,4], rekke=n=>d('r'+n,START), lost=n=>rekke(n).every((v,i)=>v===i);
  const del=n=>[((n-1)%2)*300,((n-1)/2|0)*400];
  let valgt=null;
  vis(`<h2>🗺️ Det sprengte kartet</h2><p>Kartet er delt i fire. <b>Hver agent pusler sin del.</b> Først når alle er ferdige, ser dere hele kartet.</p><p id="hvem"></p><div id="puslespill" style="grid-template-columns:1fr 1fr;max-width:300px;margin:10px auto"></div><h2>Lagets kart</h2><div id="lagkart" style="display:grid;grid-template-columns:1fr 1fr;gap:3px;max-width:240px;margin:auto"></div>`);
  const brikke=(n,v)=>{const c=document.createElement('canvas'),[x0,y0]=del(n);c.width=150;c.height=133;c.getContext('2d').drawImage(b,x0+(v%2)*150,y0+(v/2|0)*400/3,150,400/3,0,0,150,133);return c};
  let fullfort=false;
  function tegnB(){
    const n=[L.agent,1,2,3,4].find(a=>minTur(a)&&!lost(a)),p=$('#puslespill'),k=$('#lagkart');p.innerHTML='';k.innerHTML='';
    $('#hvem').innerHTML=n?`Du pusler delen til ${navn(n)}. Trykk på to brikker for å bytte.`:'✅ Din del er ferdig! Hjelp de andre.';
    if(n)rekke(n).forEach((v,i)=>{const c=brikke(n,v);if(valgt===i)c.className='valgt';c.onclick=()=>{pip(700,.05);if(valgt===null){valgt=i;tegnB()}else{const r=rekke(n).slice();[r[i],r[valgt]]=[r[valgt],r[i]];valgt=null;del_('r'+n,r)}};p.appendChild(c)});
    [1,2,3,4].forEach(a=>{const e=document.createElement(lost(a)?'canvas':'div');if(lost(a)){const [x0,y0]=del(a);e.width=300;e.height=400;e.getContext('2d').drawImage(b,x0,y0,300,400,0,0,300,400);e.style.width='100%'}else{e.innerHTML=`🔒<br>${navn(a)}`;e.style.cssText='aspect-ratio:3/4;background:#10223e;display:flex;flex-direction:column;justify-content:center'}k.appendChild(e)});
    if(!fullfort&&[1,2,3,4].every(lost)){fullfort=true;vent(()=>ferdig('Kartet er satt sammen!',`<img src="${b.toDataURL()}" style="width:100%;border-radius:12px"><p>Ta på sko og lommelykt. Ta med en voksen!</p>`,'Vi går ut'),900)}
  }
  oppdater=tegnB;tegnB();hintKnapp(['Se etter hvor linjene i kartet fortsetter fra brikke til brikke.','Nederst står det hvor dere skal. Halvparten av ordene er hos en annen agent!']);
}

/* reaktor: husk rekkefølgen */
function reaktor(){
  const F=[['#b8293a',330],['#1f8a4c',440],['#2456c9',550],['#a98a0c',660]];let lytt=false,spilt='';
  vis(`<h2>☢️ Kjøl ned reaktoren</h2><p>Gjenta lys og lyd i samme rekkefølge. Hver agent har <b>sin egen knapp</b>. Klar 4 runder sammen!</p><div id="st" class="liten">Trykk start</div><div class="simon">${F.map((f,i)=>`<button data-i="${i}" style="background:${f[0]};color:#fff;font-size:14px">${NAVN[i+1]}${minTur(i+1)?'<br>(deg)':''}</button>`).join('')}</div><button id="go">Start</button>`);
  const B=[...scene.querySelectorAll('.simon button')];
  const lys=(i,ms=350)=>{B[i].classList.add('paa');pip(F[i][1],ms/1000,'sine',.25);vent(()=>B[i].classList.remove('paa'),ms)};
  const ny=(runde,forsok)=>sett({'d/q':{runde,forsok,serie:[...Array(runde+2)].map(()=>Math.random()*4|0),pos:0}});
  oppdater=()=>{const q=d('q');if(!q)return;$('#go').hidden=true;
    if(q.runde>4){lytt=false;return vent(()=>ferdig('Reaktoren er kjølt ned!','<p>Neste bokstav:</p><div class="bokstav">E</div>'),500)}
    const id=q.runde+'-'+q.forsok;
    if(id!==spilt){spilt=id;lytt=false;$('#st').textContent=`Runde ${q.runde} av 4 – se og lytt`;q.serie.forEach((s,i)=>vent(()=>lys(s),900+i*600));vent(()=>{lytt=true;$('#st').textContent='Deres tur!'},900+q.serie.length*600)}};
  knapp('#go',()=>ny(1,0));
  B.forEach((b,i)=>b.onclick=()=>{const q=d('q');if(!lytt||!q)return;if(!minTur(i+1))return;lys(i,200);if(i!==q.serie[q.pos]){lytt=false;feil();ny(q.runde,q.forsok+1)}else if(q.pos+1===q.serie.length){lytt=false;$('#st').textContent='Riktig!';jippi();q.runde===4?del_('q/runde',5):ny(q.runde+1,0)}else del_('q/pos',q.pos+1)});
  oppdater();hintKnapp(['Hver agent husker når sin farge kommer. Tell høyt sammen mens lysene spilles.']);
}

/* morse */
function morse(){
  const M={A:'.-',B:'-...',D:'-..',E:'.',G:'--.',I:'..',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',R:'.-.',S:'...',T:'-',U:'..-'};
  vis(`<h2>📡 Signal fra en hemmelig agent</h2><p>Et kodeord på tre bokstaver sendes med lys og lyd. Kort blink = prikk, langt blink = strek. Skriv inn kodeordet.</p><div id="blink"></div><button id="spill">▶️ Spill signalet</button><div><input id="o" maxlength="3" size="4" autocomplete="off"><button id="ok">Svar</button></div><div class="boks" style="columns:3;font-family:ui-monospace,Menlo,monospace">${Object.entries(M).map(([b,k])=>`${b} ${k.replace(/\./g,'•').replace(/-/g,'▬')}`).join('<br>')}</div>`);
  let opptatt=false;
  knapp('#spill',()=>{if(opptatt)return;opptatt=true;let t=300;for(const b of 'SOS'){for(const s of M[b]){const d=s==='.'?200:650;vent(()=>{$('#blink').classList.add('paa');pip(700,d/1000,'sine',.2);vent(()=>$('#blink').classList.remove('paa'),d)},t);t+=d+300}t+=1100}vent(()=>opptatt=false,t)});
  felter('#o',()=>{if(d('ok'))ferdig('Signalet er tydet!','<p>Neste ledetråd: Gå ut i <b>Dyrkehagen</b> og finn den hemmelige lappen!</p>','Vi går ut')});knapp('#ok',()=>$('#o').value.trim()==='SOS'?del_('ok',1):feil());
  hintKnapp(['Det er tre bokstaver, med en pause mellom hver.','Korte blink er prikker, lange er streker. Første og siste bokstav er like.','Det er nødsignalet alle agenter kjenner.']);
}

/* bombeledninger */
function ledninger(){
  const L_=[['RØD','#d33'],['BLÅ','#36d'],['GRØNN','#2a5'],['GUL','#db2'],['HVIT','#ddd'],['SVART','#111']], orden=['GRØNN','HVIT','BLÅ'];
  vis(`<h2>✂️ Bombeledningene</h2><p>Kutt <b>tre</b> ledninger i riktig rekkefølge. Kutter dere feil, starter alarmen på nytt.</p><p>📩 Ledetrådene er sendt som hemmelige meldinger til agentene. Les dem høyt for hverandre!</p><div id="l"></div>`);
  const tegnL=()=>{const n=d('n',0);$('#l').innerHTML=L_.map(l=>`<button class="ledning ${orden.slice(0,n).includes(l[0])?'kuttet':''}" data-f="${l[0]}" style="background:${l[1]};color:${l[0]==='HVIT'||l[0]==='GUL'?'#000':'#fff'}">${l[0]}</button>`).join('');
    scene.querySelectorAll('.ledning').forEach(b=>b.onclick=()=>{if(b.classList.contains('kuttet'))return;if(b.dataset.f===orden[n]){pip(1200,.08);del_('n',n+1)}else{feil();pip(900,.6,'sawtooth',.2);del_('n',0)}});
    if(n===3)vent(()=>ferdig('Bomben er uskadeliggjort!','<p>Neste bokstav:</p><div class="bokstav">F</div>'),600)};
  oppdater=tegnL;tegnL();hintKnapp(['Sjekk meldingene, og se professorens siste video en gang til.','Rekkefølgen er grønn, hvit, …']);
}

/* hjernenøtter */
function notter(){
  const Q=[['Tenk på et tall. Gang det med 6, legg til 8 og del på 4. Da får du 5. Hvilket tall var det?','2','Regn baklengs: start med 5, og gjør det motsatte.'],['Du har 4 epler, får 8 til og spiser 3. Hvor mange epler har du igjen?','9','Tell på fingrene, ett steg om gangen.'],['En hund har 4 bein. Hvor mange hunder har 20 bein til sammen?','5','Tell 4 og 4 og 4 til du kommer til 20.'],['En snegle klatrer opp en 10 meter høy vegg. Den klatrer 3 meter hver dag og sklir 2 meter ned hver natt. Hvilken dag når den toppen?','8','Den siste dagen sklir den ikke ned igjen.']];
  vis(`<h2>🧠 Professorens hjernenøtter</h2><p>Hver agent har <b>sin egen nøtt</b>. Hvert svar er ett siffer i koden til <b>hengelås 2</b>.</p>${Q.map((q,i)=>`<div class="boks" data-n="${i+1}">${navn(i+1)}<br>${minTur(i+1)?`${q[0]}<br><input inputmode="numeric" maxlength="1" size="2"> <button class="sek">Lås inn</button>`:'🔒 Nøtten ligger på sin egen telefon'}<div class="st"></div></div>`).join('')}`);
  scene.querySelectorAll('.boks[data-n]').forEach((e,i)=>{const k=$('button',e);if(k)k.onclick=()=>$('input',e).value===Q[i][1]?del_('t'+(i+1),Q[i][1]):feil()});
  let fullfort=false;
  oppdater=()=>{scene.querySelectorAll('.boks[data-n]').forEach(e=>{const v=d('t'+e.dataset.n);$('.st',e).innerHTML=v?`<div class="kode" style="font-size:30px">${v}</div>`:''});
    if(!fullfort&&[1,2,3,4].every(n=>d('t'+n))){fullfort=true;vent(()=>ferdig('Laget knakk koden!',`<div class="kode">${LAS2}</div><p>Åpne <b>hengelås 2</b>. Inni ligger nøkkelkortet.</p>`,'Vi har nøkkelkortet'),1500)}};
  oppdater();hintKnapp(Q.map((q,i)=>`${NAVN[i+1]}: ${q[2]}`));
}

/* finale */
function finale(){
  vis(`<h2>🚀 Stopp raketten!</h2><p>Sett sammen de fire bokstavene dere har funnet. Ordet er professorens verste fiende.</p><div><input id="o" maxlength="4" size="6" autocomplete="off"><button id="ok">Lås opp</button></div>`);
  felter('#o',()=>{if(d('ok'))storKnapp()});
  knapp('#ok',()=>$('#o').value.trim()==='FRED'?del_('ok',1):feil());
  hintKnapp(['Tre bokstaver fikk dere av oppgavene: R, E og F. Den siste fikk dere av Bip. Se videoene igjen i innboksen.','Det motsatte av krig.']);
}
function storKnapp(){
  const antall=Math.max(1,Math.min(4,Object.keys(G.agenter||{}).length));
  jippi();vis(`<h1>STOPPKNAPPEN</h1><p>Alle agenter må holde inne knappen <b>samtidig</b> i 3 sekunder – hver på sin telefon, eller flere fingre på samme.</p><button id="knappen">0 / 4</button><div id="st"></div><button class="sek" id="to">Virker ikke? Hold alene her</button>`);
  const k=$('#knappen');let t=null,krav=4,mine=0;
  const meld=n=>{if(n!==mine){mine=n;del_('h'+L.meg,n||null)}};
  oppdater=()=>{const n=Math.min(krav,Object.entries(G.d||{}).filter(e=>e[0][0]==='h').reduce((a,e)=>a+e[1],0));k.textContent=`${n} / ${krav}`;
    if(n>=krav&&!t){$('#st').textContent='HOLD …';[0,1,2].forEach(i=>pip(500+i*200,.3,'sine',.2,i));t=setTimeout(seier,3000);rydd.push(()=>clearTimeout(t))}else if(n<krav&&t){clearTimeout(t);t=null;$('#st').textContent=''}};
  const sjekk=e=>{e.preventDefault();meld([...e.touches].filter(x=>x.target===k).length)};
  ['touchstart','touchend','touchcancel'].forEach(n=>k.addEventListener(n,sjekk,{passive:false}));
  knapp('#to',()=>{krav=1;oppdater()});oppdater();
}
function seier(){const fra=vist;if(G.post===fra)sett({post:POSTER.length-1,d:null,stoppet:Math.max(0,G.slutt-Date.now()),film:{n:Date.now(),fil:'seier.mp4',tekst:'Neeei! Dere stoppet raketten! Alle planene mine er ødelagt. Jeg kommer tilbake …'}})}
function vunnet(){
  const t=G.stoppet||0;
  vis(`<h1>🎆 VERDEN ER REDDET! 🎆</h1><p style="font-size:60px">🏆🦸‍♀️🦸🎇</p><p>Raketten ble stoppet med <b>${Math.floor(t/60000)} min ${Math.floor(t/1000)%60} sek</b> igjen.</p><h2>Godt nytt år, agenter!</h2>`);
  jippi();hvert(()=>{const s=document.createElement('div');s.textContent=['🎆','🎇','✨','🎉'][Math.random()*4|0];s.style.cssText=`position:fixed;left:${Math.random()*90}%;top:${Math.random()*80}%;font-size:${30+Math.random()*50}px;transition:all 1s;pointer-events:none`;document.body.appendChild(s);setTimeout(()=>{s.style.opacity=0;s.style.transform='scale(2)'},50);setTimeout(()=>s.remove(),1100)},300);
}

/* start */
const INTRO='God kveld, små mennesker. Jeg er professor Null. Klokka 21 skyter jeg opp atomraketten min, og da er verden min! Stoppkoden har jeg gjemt så godt at dere aldri finner den. Ha ha ha!';
function start(){
  const alt=L.agent&&(ref||L.kode==='-');
  if(!alt){
    vis(`<h1>Nyttårsmysteriet</h1><img src="icon-192.png" width="110" style="border-radius:24px"><div class="boks">1. Skriv samme <b>spillkode</b> på alle telefonene (minst 6 tegn).<br><input id="kode" maxlength="20" autocomplete="off" value="${L.kode==='-'?'':L.kode}" style="width:100%"><br>2. Hvem er du?<br>${[1,2,3,4].map(i=>`<button class="sek ag" data-a="${i}">${NAVN[i]}</button>`).join('')}</div><button id="koble">Koble til</button><button class="sek" id="alene">Bare én telefon</button><div id="st"></div>`);
    const merk=()=>scene.querySelectorAll('.ag').forEach(b=>b.style.background=+b.dataset.a===L.agent?'#f5c84c':'');
    scene.querySelectorAll('.ag').forEach(b=>b.onclick=()=>{L.agent=+b.dataset.a;lagre();merk()});merk();
    knapp('#alene',()=>{L.agent=L.agent||1;L.kode='-';G.agenter={[L.meg]:L.agent};lagre();tegn()});
    knapp('#koble',async()=>{const k=$('#kode').value.trim().toLowerCase().replace(/[^a-z0-9æøå]/g,'');
      if(k.length<6)return $('#st').textContent='Spillkoden må ha minst 6 tegn.';if(!L.agent)return $('#st').textContent='Trykk på navnet ditt.';
      $('#st').textContent='Kobler til …';try{await kobleTil(k);vist=-1;bruk()}catch(e){$('#st').textContent='Fikk ikke koblet til ('+(e.code||e.message)+').'}});
    return;
  }
  const lagt=[...new Set(Object.values(G.agenter||{}))].sort().map(n=>NAVN[n]).join(', ');
  vis(`<h1>Nyttårsmysteriet</h1><p style="font-size:60px">🚀</p><div class="boks">En ond professor vil ta over verden. Dere er de eneste agentene som kan stoppe raketten før den skytes opp.</div><p>Du er agent ${navn(L.agent)}.<br>Tilkoblet: ${lagt}</p><button id="s">▶️ Start oppdraget</button><p class="liten">Start når alle er koblet til. Hold inne klokka i 2 sekunder for voksenmeny.</p>`);
  oppdater=()=>{if(G.post===0)start()};
  knapp('#s',()=>{pip(440,.1);const n=new Date(),k21=new Date(n);k21.setHours(21,0,0,0);
    const slutt=(n.getMonth()===11&&n.getDate()===31&&n.getHours()>=19&&k21-n>0)?+k21:Date.now()+3600000;sett({slutt,post:1,d:null,film:{n:Date.now(),fil:'intro.mp4',tekst:INTRO}})});
}
/* hemmelige meldinger: [fra post, agent, tekst] */
const SMS=[
  [2,1,'HUSK til senere: Den første ledningen har samme farge som gresset om sommeren.'],
  [5,2,'Jeg har hacket professoren: Koden til hengelås 1 begynner med 7. Ikke si det til professoren!'],
  [9,3,'HUSK til senere: Følg godt med når professoren skryter. Han røper alltid for mye.'],
  [11,4,'Signalet du skal lytte etter har tre bokstaver. Den første og den siste er like.'],
  [13,3,'Den svarte ledningen er også en felle. Ikke rør den!'],
  [13,2,'Den blå ledningen kuttes etter den hvite.'],
  [13,4,'Den siste ledningen har samme farge som himmelen på en solskinnsdag.']];
function mine(){const tatt=Object.values(G.agenter||{});return SMS.filter(m=>G.post>=m[0]&&(m[1]===L.agent||(!tatt.includes(m[1])&&L.agent===Math.min(...tatt,L.agent))))}
/* videoer som kan ses igjen: [fra post, fil, navn, tekst] */
const FILMER=[[1,'intro.mp4','Professorens trussel',INTRO],[3,'lappA.mp4','Ved kjøleskapet','Så dere klarte kryssordet? Flaks! Men laseren min klarer dere aldri.'],[7,'lappB.mp4','Hemmelig melding fra Bip',"BIP: Psst! Jeg er Bip, roboten hans. Jeg vil hjelpe dere. Husk bokstaven D, som i drage!"],[10,'lappC.mp4','Ved postkassen','Brr, kaldt ute? Snart blir det varmt, når raketten min tar av! Skynd dere inn til reaktoren.'],[13,'lappD.mp4','Professoren skryter',"Ingen klarer bomben min! De røde og gule ledningene er bare feller. Ha ha!"],[16,'lappE.mp4','Bip i kontrollrommet',"BIP: Fort! Stoppordet er det motsatte av krig. Og alle må holde knappen samtidig!"]];
function meldinger(){
  const m=mine(),b=$('#innboks');b.hidden=!G.post;b.textContent=`📩 ${m.length}`;
  if(m.length<L.sett){L.sett=m.length;lagre()}
  if(m.length>L.sett){const ny=m.length-L.sett;L.sett=m.length;lagre();[0,.18].forEach(t=>pip(1400,.12,'sine',.25,t));navigator.vibrate&&navigator.vibrate(300);
    const e=document.createElement('button');e.id='varsel';e.textContent=`📩 Ny hemmelig melding til deg${ny>1?` (${ny})`:''} – trykk`;e.onclick=()=>{e.remove();innboks()};$('#varsel')&&$('#varsel').remove();document.body.appendChild(e)}
}
function innboks(){const e=$('#innlag');e.hidden=false;e.innerHTML=`<h2>Videoer</h2>${FILMER.map((f,i)=>G.post>=f[0]?`<button class="sek se" data-i="${i}">🎬 ${f[2]}</button>`:'').join('')}<h2>Meldinger til ${NAVN[L.agent]}</h2>${mine().map(m=>`<div class="boks">💬 ${m[2]}</div>`).join('')}<button id="lukkinn">Lukk</button>`;knapp('#lukkinn',()=>e.hidden=true);e.querySelectorAll('.se').forEach(k=>k.onclick=()=>{const f=FILMER[k.dataset.i];e.hidden=true;film(f[1],f[3])})}

const POSTER=[start,kryssord,
  lappPost('🧊 Kjøleskapet','Finn den hemmelige lappen ved kjøleskapet og skann den.','A','Så dere klarte kryssordet? Flaks! Men laseren min klarer dere aldri.',['Se godt på siden og inni døra.']),
  liten('Hva heter søsteren til Elsa?',[['👧','Anna'],['🧜‍♀️','Ariel'],['👸','Askepott']],0),
  laser,knekker,
  lappPost('📦 Lappen i boksen','Skann lappen som lå bak hengelås 1.','B','BIP: Psst! Jeg er Bip, roboten hans. Jeg vil hjelpe dere. Husk bokstaven D, som i drage!',['Den ligger inni boksen.']),
  liten('Hvilket dyr er Peppa?',[['🐷','Gris'],['🐶','Hund'],['🐰','Kanin']],0),
  puslespill,
  lappPost('📮 Ved postkassen','Finn lappen ved postkassen og skann den.','C','Brr, kaldt ute? Snart blir det varmt, når raketten min tar av! Skynd dere inn til reaktoren.',['Se under og bak postkassen. Bruk lommelykt.']),
  reaktor,morse,
  lappPost('🥕 Dyrkehagen','Finn lappen i Dyrkehagen og skann den.','D','Ingen klarer bomben min! De røde og gule ledningene er bare feller. Ha ha!',['Se godt rundt bedene. Bruk lommelykt.']),
  ledninger,notter,
  lappPost('💳 Nøkkelkortet','Skann nøkkelkortet fra hengelås 2 for å komme inn i kontrollrommet.','E','BIP: Fort! Stoppordet er det motsatte av krig. Og alle må holde knappen samtidig!',['Det ligger bak hengelås 2.']),
  finale,vunnet];
function tegn(){rydd.forEach(f=>f());rydd=[];oppdater=null;ferdigVist=-1;vist=G.post;$('#topp').hidden=G.post===0;(POSTER[G.post]||start)();meldinger();klokk()}
function klokk(){
  if(!G.post)return;const slutt_=G.post===POSTER.length-1, r=slutt_?(G.stoppet||0):Math.max(0,G.slutt-Date.now());
  const m=Math.floor(r/60000),s=Math.floor(r/1000)%60;$('#klokke').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  const p=Math.max(0,Math.min(100,100-r/36000));$('#bane i').style.width=p+'%';$('#bane span').style.left=`calc(${p}% - 9px)`;
  if(!slutt_){if(r===0){sett({slutt:Date.now()+300000});alert('Reservestrømmen slo inn! Agentene får 5 minutter til. Skynd dere!')}else if(r<=10000||(r<=300000&&s%30===0))pip(1000,.1)}
}
setInterval(klokk,1000);
/* voksenmeny */
let hold;const kl=$('#klokke');
kl.addEventListener('pointerdown',()=>hold=setTimeout(()=>{lag.hidden=false;lag.innerHTML='<h2>Voksenmeny</h2><button id="a">Hopp over posten</button><button id="b">+5 minutter</button><button id="c">Start helt på nytt</button><button class="sek" id="d">Lukk</button>';const l=()=>{lag.hidden=true;lag.innerHTML=''};knapp('#a',()=>{l();if(G.post<POSTER.length-1)sett({post:G.post+1,d:null,stoppet:Math.max(0,G.slutt-Date.now())})});knapp('#b',()=>{sett({slutt:G.slutt+300000});l()});knapp('#c',()=>{l();if(confirm('Starte spillet på nytt for alle?'))sett({post:0,slutt:0,stoppet:0,d:null,film:null})});knapp('#d',l)},2000));
['pointerup','pointerleave','pointercancel'].forEach(n=>kl.addEventListener(n,()=>clearTimeout(hold)));
$('#innboks').onclick=innboks;
(async()=>{
  if(L.G)G=Object.assign(tom(),L.G);
  if(L.kode&&L.kode!=='-'){try{await kobleTil(L.kode)}catch(e){L.kode='';G=tom()}}
  klar=true;bruk();if(vist<0){tegn()}
})();
addEventListener('pointerdown',()=>{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()});
