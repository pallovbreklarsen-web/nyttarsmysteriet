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
  if(L.mester&&ref){panel();klokk();return}
  if(G.film&&G.film.n!==L.film){L.film=G.film.n;lagre();film(G.film.fil,G.film.tekst)}
  /* neste oppgave starter først når videoen er lukket */
  if(filmPaa){klokk();return}
  if(G.post!==vist){vist=G.post;tegn()}else if(oppdater)oppdater();
  meldinger();hintvis();klokk();
}
async function kobleTil(kode){
  if(!window.firebase)throw new Error('ingen nett');
  if(!firebase.apps.length)firebase.initializeApp(FB);
  await firebase.auth().signInAnonymously();
  const r=firebase.database().ref('spill/'+kode);
  const forste=await r.once('value');
  ref=r;L.kode=kode;G=Object.assign(tom(),forste.val()||{});L.film=G.film?G.film.n:0;L.hint=Math.max(0,...Object.keys(G.meld||{}).map(Number));lagre();
  r.on('value',s=>{G=Object.assign(tom(),s.val()||{});bruk()},()=>alert('Mistet tilgangen til spillet.'));
  r.child('agenter/'+L.meg).set(L.mester?null:L.agent||null);
}

let rydd=[];
const hvert=(f,ms)=>{const i=setInterval(f,ms);rydd.push(()=>clearInterval(i))};
const vent=(f,ms)=>{const i=setTimeout(f,ms);rydd.push(()=>clearTimeout(i))};

/* de fire agentene */
const NAVN=['','Sofia','Josefine','Filippa','Albert'], FARGE=['','#ff5a6a','#4ade80','#60a5fa','#facc15'];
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
const feil=()=>{pip(150,.35,'sawtooth',.2);navigator.vibrate&&navigator.vibrate(200);scene.classList.remove('riste');void scene.offsetWidth;scene.classList.add('riste');setTimeout(()=>scene.classList.remove('riste'),600)};
function snakk(t,spill){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='nb-NO';u.pitch=spill?1.15:t.startsWith('Psst')||t.startsWith('Fort')?1.6:.4;u.rate=.92;speechSynthesis.speak(u)}catch(e){}}

/* byggeklosser */
function vis(html){scene.innerHTML=html;window.scrollTo(0,0)}
function knapp(sel,f){const e=$(sel);if(e)e.onclick=f}
const prof=t=>{const bip=t.startsWith('BIP: ');return `<div class="prof"><b>${bip?'🤖':'🧑‍🔬'}</b><div><b style="font-size:15px;color:#d9f">${bip?'Roboten Bip':'Professor Null'}:</b><br>${t.replace('BIP: ','')}</div></div>`};
function hintKnapp(){} /* barna kan ikke be om hint – spillmesteren sender dem */
function neste(fra=vist,film){if(G.post===fra)sett(Object.assign({post:fra+1,d:null},film&&{film}))}
let ferdigVist=-1;
function ferdig(tittel,innhold,tekst='Videre',film){if(ferdigVist===vist)return;ferdigVist=vist;const fra=vist;jippi();rydd.forEach(f=>f());rydd=[];oppdater=null;vis(`<h1>${tittel}</h1>${innhold}<button id="v">${tekst}</button>`);knapp('#v',()=>neste(fra,film))}
/* felles skrivefelt: alle ser det de andre skriver */
function felter(sel,sjekk){
  const F=[...scene.querySelectorAll(sel)];
  F.forEach((e,i)=>{e.oninput=()=>{if(e.maxLength===1)e.value=e.value.slice(-1);e.value=e.value.toUpperCase();if(e.maxLength===1&&e.value&&F[i+1])F[i+1].focus();del_('i'+i,e.value)};
    e.onkeydown=ev=>{if(ev.key==='Backspace'&&!e.value&&F[i-1])F[i-1].focus()}});
  oppdater=()=>{F.forEach((e,i)=>{const v=d('i'+i,'');if(e.value!==v)e.value=v});sjekk&&sjekk(F)};oppdater();
  return F;
}

/* video med reserve hvis filen ikke finnes */
let filmPaa=false, stoppSkann=()=>{};
function film(fil,tekst,etter){
  try{speechSynthesis.cancel()}catch(e){}
  stoppSkann();filmPaa=true;$('#varsel')&&$('#varsel').remove();
  if(G.post!==vist){rydd.forEach(f=>f());rydd=[];oppdater=null}
  lag.hidden=false;
  lag.innerHTML=`<video src="video/${fil}" playsinline controls autoplay></video><button id="ferdig">Fortsett</button>`;
  const slutt=()=>{speechSynthesis&&speechSynthesis.cancel();lag.hidden=true;lag.innerHTML='';filmPaa=false;etter&&etter();bruk()};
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
  knapp('#av',lukk);stoppSkann=()=>{if(aktiv)lukk()};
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
  return ()=>{vis(`<h1>⭐ Siennas oppdrag ⭐</h1><h2>${spm}</h2><button id="les" class="sek">🔊 Les opp</button><div>${valg.map((v,i)=>`<button class="stor" data-i="${i}">${v[0]}<div style="font-size:15px">${v[1]}</div></button>`).join('')}</div>`);
    /* leses bare opp når noen trykker, så den aldri går oppå en video på en annen telefon */
    knapp('#les',()=>snakk(spm,1));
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
  vis(`<h2>📡 Signal fra en hemmelig agent</h2><p>Et kodeord på tre bokstaver sendes med lys og lyd. Kort blink = prikk, langt blink = strek. Skriv inn kodeordet.</p><div id="blink"></div><button id="spill">▶️ Spill signalet</button><div><input id="o" maxlength="3" size="4" autocomplete="off"><button id="ok">Svar</button></div><div class="boks" style="columns:3;font-family:ui-monospace,Menlo,monospace">${Object.entries(M).map(([b,k])=>`${b} ${k.split('').map(t=>t==='.'?'•':'▬').join(' ')}`).join('<br>')}</div>`);
  let opptatt=false;
  knapp('#spill',()=>{if(opptatt)return;opptatt=true;let t=300;for(const b of 'SOS'){for(const s of M[b]){const d=s==='.'?200:650;vent(()=>{$('#blink').classList.add('paa');pip(700,d/1000,'sine',.2);vent(()=>$('#blink').classList.remove('paa'),d)},t);t+=d+300}t+=1100}vent(()=>opptatt=false,t)});
  felter('#o',()=>{if(d('ok'))ferdig('Signalet er tydet!','<p>Det var et nødrop fra <b>Bip</b>! Noe har skjedd med ham.</p>','Se hva som har skjedd',{n:Date.now(),fil:'bipfanget.mp4',tekst:'Trodde dere Bip skulle få hjelpe dere? Ha ha! Jeg har tatt batteriet hans og låst det i safen. Uten strøm sier han ingenting!'})});knapp('#ok',()=>$('#o').value.trim()==='SOS'?del_('ok',1):feil());
  hintKnapp(['Det er tre bokstaver, med en pause mellom hver.','Korte blink er prikker, lange er streker. Første og siste bokstav er like.','Det er nødsignalet alle agenter kjenner.']);
}

/* Bips batteri, tegnet likt som i filmen */
function batteri(){
  const lyn=(d,t)=>`<path d="${d}" fill="none" stroke="#dffcff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><animate attributeName="opacity" values="1;0;.8;0;1" dur="${t}s" repeatCount="indefinite"/></path>`;
  return `<svg viewBox="0 0 160 200" style="height:92%;max-height:240px;filter:drop-shadow(0 0 14px #39d5ff) drop-shadow(0 0 30px #1b9dff88)" role="img" aria-label="Bips batteri">
  <defs><linearGradient id="bk" x1="0" x2="1"><stop offset="0" stop-color="#0b8fd6"/><stop offset=".3" stop-color="#7df3ff"/><stop offset=".6" stop-color="#35d2ff"/><stop offset="1" stop-color="#0a74c2"/></linearGradient>
  <linearGradient id="bl" x1="0" x2="1"><stop offset="0" stop-color="#0d2f8f"/><stop offset=".35" stop-color="#4d8dff"/><stop offset="1" stop-color="#0a2470"/></linearGradient></defs>
  <rect x="66" y="10" width="28" height="16" rx="4" fill="#cfd8e3"/>
  <rect x="42" y="22" width="76" height="32" rx="12" fill="url(#bl)"/><rect x="45" y="44" width="70" height="116" fill="url(#bk)"/><rect x="42" y="152" width="76" height="32" rx="12" fill="url(#bl)"/>
  <rect x="53" y="50" width="7" height="102" rx="3" fill="#fff" opacity=".45"/>
  <path d="M88 62 L62 108 H78 L70 146 L100 94 H83 Z" fill="#fff"/>
  ${lyn('M45 92 L26 84 L34 70 L14 60',.5)}${lyn('M115 80 L136 90 L126 104 L148 116 L130 128 L115 122',.7)}${lyn('M45 130 L28 138 L36 150 L20 162',.9)}
  ${[[22,36],[138,48],[12,110],[146,150],[30,184],[126,188]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3" fill="#aef6ff"><animate attributeName="opacity" values="1;.1;1" dur="${.8+i*.2}s" repeatCount="indefinite"/></circle>`).join('')}</svg>`;
}

/* safen med Bips batteri */
function safe(){
  const HINT=['Det første tallet er halvparten av det andre.','Det andre tallet er like mange bein som en edderkopp har.','Det tredje tallet er halvparten av det første.','Det siste tallet får du når du legger sammen det første og det tredje.'];
  const fra=vist;let apnet=false;
  vis(`<style>.skap{position:relative;max-width:360px;margin:12px auto;perspective:900px;background:radial-gradient(circle,#0b2b45,#05080f 70%);border-radius:10px}
  .skap .inni{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:90px;text-shadow:0 0 30px #3ee6ff}
  .dor{position:relative;display:flex;gap:10px;align-items:stretch;padding:22px 10px;border-radius:10px;background:linear-gradient(160deg,#4d6072,#2c3a48 55%,#35475a);border:3px solid #1b2530;box-shadow:inset 0 0 0 2px #6f8598,inset 0 0 40px #0006;transform-origin:left center;transition:transform 1.8s ease-in-out;backface-visibility:hidden}
  .dor:before,.dor:after{content:'';position:absolute;right:8px;width:8px;height:8px;border-radius:50%;background:#9fb0bf;box-shadow:inset 0 -2px 2px #0008}.dor:before{top:7px}.dor:after{bottom:7px}
  .skap.opp .dor{transform:rotateY(-105deg);pointer-events:none}
  .panel{display:flex;gap:10px;width:100%;background:#1d242c;border:2px solid #0d1218;border-radius:8px;padding:9px;box-shadow:0 3px 0 #0007,inset 0 1px 0 #ffffff22}
  .crt{flex:1;min-width:0;background:radial-gradient(circle at 50% 40%,#0d3a20,#02140a 80%);border:4px solid #0a0f0c;border-radius:8px;padding:8px;text-align:left;font:10px/1.5 ui-monospace,Menlo,monospace;color:#5dff8f;text-shadow:0 0 5px #33ff66aa;position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between}
  .crt:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 2px,#0005 2px 3px);pointer-events:none}
  .crt .disp{font:700 30px ui-monospace,Menlo,monospace;letter-spacing:6px;text-align:center;border:1px solid #33ff6688;border-radius:4px;padding:6px 0;margin:6px 0;white-space:nowrap}
  .taster{width:128px;flex:none}.taster button{margin:0;padding:0;width:100%;min-width:0;clip-path:none;border:0;border-radius:4px;color:#06210f;font:800 19px ui-monospace,Menlo,monospace;background:linear-gradient(#a6ff8a,#4fd83f);box-shadow:0 3px 0 #1d6b1d,0 0 8px #5dff5d66}
  .taster button:active{transform:translateY(2px);box-shadow:0 1px 0 #1d6b1d}
  #open{height:38px;margin-bottom:9px;font-size:16px;letter-spacing:3px}
  .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.taster .pad button{height:36px}
  .taster .pad button.null{grid-column:1/-1;background:linear-gradient(#ffb067,#d9622b);box-shadow:0 3px 0 #7a2f10}</style>
  <h2>⚡ Redd Bip!</h2><p>Professoren har låst Bips batteri i safen. Hver agent kjenner <b>ett hint</b>. Les det høyt! Tast ett tall hver.</p><div class="boks">${[1,2,3,4].map(n=>minTur(n)?`${navn(n)}: ${HINT[n-1]}`:`<span style="opacity:.55">🔒 ${navn(n)} vet noe mer</span>`).join('<br><br>')}</div>
  <p class="tur"></p><div class="skap"><div class="inni">${batteri()}</div><div class="dor"><div class="panel">
    <div class="crt"><div>PROF. NULL SAFE v3.1<br>&gt; SIKKERHETSLÅS AKTIV<br>&gt; INNHOLD: BATTERI<br>&gt; TAST KODE:</div><div class="disp" aria-live="polite"></div><div class="logg">&gt; VENTER …</div></div>
    <div class="taster"><button id="open">OPEN</button><div class="pad">${[1,2,3,4,5,6,7,8,9].map(k=>`<button data-k="${k}">${k}</button>`).join('')}<button class="null" data-k="0">0</button></div></div>
  </div></div></div><div class="etter"></div>`);
  scene.querySelectorAll('.pad button').forEach(b=>b.onclick=()=>{const s=d('dig','');if(d('ok')||s.length>=4)return;if(!minTur(s.length+1))return feil();pip(600+b.dataset.k*60,.08);del_('dig',s+b.dataset.k)});
  knapp('#open',()=>{const s=d('dig','');if(d('ok'))return;if(s.length<4)return feil();if(s==='4826')del_('ok',1);else{feil();del_('dig','')}});
  oppdater=()=>{const s=d('dig',''),ok=d('ok'),n=s.length+1;
    $('.disp').textContent=ok?'OPEN':s.padEnd(4,'–');
    $('.logg').textContent=ok?'> TILGANG ÅPNET':s.length?`> ${s.length} AV 4 TALL`:'> VENTER …';
    $('.tur').innerHTML=ok?'✅ Safen går opp!':n>4?'Trykk på <b>OPEN</b>':`Tall ${n}: ${navn(n)} sin tur${L.agent===n?' – <b>det er deg!</b>':''}`;
    scene.querySelectorAll('.pad button').forEach(b=>b.style.opacity=!ok&&n<=4&&minTur(n)?1:.35);
    if(ok&&!apnet){apnet=true;jippi();vent(()=>$('.skap').classList.add('opp'),900);
      vent(()=>{$('.etter').innerHTML='<button id="v">Gi batteriet til Bip</button>';knapp('#v',()=>neste(fra,{n:Date.now(),fil:'bipreddet.mp4',tekst:'BIP: Takk, agenter! Nå har jeg strøm igjen. Skynd dere ut i Dyrkehagen og finn den hemmelige lappen!'}))},3000)}};
  oppdater();
  hintKnapp(['Start med edderkoppen.','En edderkopp har 8 bein.','Halvparten av 8 er det første tallet.']);
}

/* bombeledninger */
function ledninger(){
  const L_=[['RØD','#d33'],['BLÅ','#36d'],['GRØNN','#2a5'],['GUL','#db2'],['HVIT','#ddd'],['SVART','#111']], orden=['GRØNN','HVIT','BLÅ'];
  vis(`<h2>✂️ Bombeledningene</h2><p>Trykk på ledningen for å klippe den ✂️. Kutt <b>tre</b> ledninger i riktig rekkefølge. Kutter dere feil, starter alarmen på nytt.</p><p>📩 Ledetrådene er sendt som hemmelige meldinger til agentene. Les dem høyt for hverandre!</p><div id="l"></div>`);
  const tegnL=()=>{const n=d('n',0);const kutt=orden.slice(0,n);
    const kurve=(i)=>{const y=150+i*44,a=i%2?30:-30;return `M62 ${y} C 140 ${y+a}, 220 ${y-a}, 298 ${y}`};
    const ledn=L_.map((l,i)=>{const p=kurve(i),y=150+i*44,k=kutt.includes(l[0]),strek=k?'stroke-dasharray="43 14 43"':'';
      return `<g class="ledning ${k?'kuttet':''}" data-f="${l[0]}" role="button" aria-label="${l[0]} ledning" style="cursor:pointer;opacity:${k?.75:1}">
      <path d="${p}" fill="none" stroke="transparent" stroke-width="36"/>
      <path d="${p}" pathLength="100" ${strek} fill="none" stroke="#000a" stroke-width="17" transform="translate(0 5)"/>
      <path d="${p}" pathLength="100" ${strek} fill="none" stroke="${l[0]==='SVART'?'#8a94a6':'#0006'}" stroke-width="15"/>
      <path d="${p}" pathLength="100" ${strek} fill="none" stroke="${l[1]}" stroke-width="12"/>
      <path d="${p}" pathLength="100" ${strek} fill="none" stroke="#fff6" stroke-width="3" transform="translate(0 -3)"/>
      ${k?`<path d="${p}" pathLength="100" stroke-dasharray="0 40 3 14 3 40" fill="none" stroke="#e08a3c" stroke-width="6"/><text x="180" y="${y+8}" text-anchor="middle" font-size="22">⚡</text>`:''}
      <circle cx="62" cy="${y}" r="9" fill="#c9ced8" stroke="#333" stroke-width="3"/><circle cx="298" cy="${y}" r="9" fill="#c9ced8" stroke="#333" stroke-width="3"/>
      <text x="28" y="${y+4}" text-anchor="middle" font-size="10" font-weight="700" fill="#e8ecf4" style="font-family:ui-monospace,Menlo,monospace">${l[0]}</text></g>`}).join('');
    $('#l').innerHTML=`<svg viewBox="0 0 360 420" style="width:100%;max-width:420px;display:block;margin:auto" aria-label="Bombe med seks ledninger">
      <defs><linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6475"/><stop offset="1" stop-color="#252b37"/></linearGradient>
      <linearGradient id="dy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b5e"/><stop offset=".5" stop-color="#c62f26"/><stop offset="1" stop-color="#6d120d"/></linearGradient></defs>
      ${[0,1,2].map(r=>`<rect x="34" y="${8+r*24}" width="292" height="22" rx="11" fill="url(#dy)"/>`).join('')}
      <rect x="78" y="4" width="16" height="78" fill="#14161c"/><rect x="266" y="4" width="16" height="78" fill="#14161c"/>
      <rect x="6" y="82" width="348" height="332" rx="16" fill="url(#mt)" stroke="#8a94a6" stroke-width="3"/>
      <rect x="54" y="126" width="252" height="272" rx="8" fill="#0b0f18"/>
      ${[[20,96],[340,96],[20,400],[340,400]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#aab2c0"/><path d="M${x-4} ${y}h8" stroke="#333" stroke-width="2"/>`).join('')}
      <rect x="120" y="88" width="120" height="32" rx="5" fill="#120000" stroke="#ff3b30"/><text id="btid" x="180" y="112" text-anchor="middle" font-size="24" font-weight="700" fill="#ff3b30" style="font-family:ui-monospace,Menlo,monospace">${$('#klokke').textContent}</text>
      <circle cx="90" cy="104" r="8" fill="${n===3?'#3f6':'#ff3b30'}">${n===3?'':'<animate attributeName="opacity" values="1;.15;1" dur="1s" repeatCount="indefinite"/>'}</circle>
      <text x="290" y="110" text-anchor="middle" font-size="22">☢️</text>${ledn}</svg>`;
    scene.querySelectorAll('.ledning').forEach(b=>b.onclick=()=>{if(b.classList.contains('kuttet'))return;if(b.dataset.f===orden[n]){pip(1200,.08);pip(200,.12,'sawtooth',.15,.05);del_('n',n+1)}else{feil();pip(900,.6,'sawtooth',.2);del_('n',0)}});
    if(n===3)vent(()=>ferdig('Bomben er uskadeliggjort!','<p>Neste bokstav:</p><div class="bokstav">F</div>'),600)};
  oppdater=tegnL;tegnL();hvert(()=>{const t=$('#btid');if(t)t.textContent=$('#klokke').textContent},500);hintKnapp(['Sjekk meldingene, og se professorens siste video en gang til.','Rekkefølgen er grønn, hvit, …']);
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
  const t=G.stoppet||0,igjen=`${String(Math.floor(t/60000)).padStart(2,'0')}:${String(Math.floor(t/1000)%60).padStart(2,'0')}`;
  vis(`<style>.rapport{font-family:ui-monospace,Menlo,monospace;text-align:left;max-width:420px;margin:auto}
  .rapport .kort{border:1px solid #33ff6699;background:#02140a;border-radius:6px;padding:12px 14px;margin:12px 0;box-shadow:0 0 18px #33ff6633;color:#c9ffd9}
  .rapport .rad2{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed #33ff6644}.rapport .rad2:last-child{border:0}
  .rapport b.g{color:#33ff66}.stempelF{display:block;width:max-content;margin:14px auto;padding:8px 16px;border:4px double #facc15;color:#facc15;font:800 22px ui-monospace,Menlo,monospace;letter-spacing:3px;transform:rotate(-6deg);animation:stemple .5s 1.4s both}
  @keyframes stemple{from{opacity:0;transform:scale(3) rotate(-6deg)}to{opacity:1;transform:scale(1) rotate(-6deg)}}
  .emblem{display:block;margin:4px auto;width:150px;filter:drop-shadow(0 0 16px #3ee6ffaa)}.gnist2{position:fixed;width:5px;height:5px;border-radius:50%;pointer-events:none;z-index:5;transition:transform 1.1s cubic-bezier(.1,.7,.3,1),opacity 1.1s}</style>
  <div class="rapport">
  <svg class="emblem" viewBox="0 0 120 130" aria-hidden="true"><path d="M60 4 L112 22 V62 C112 96 90 116 60 127 C30 116 8 96 8 62 V22 Z" fill="#0b1b33" stroke="#3ee6ff" stroke-width="4"/><path d="M60 14 L102 29 V62 C102 90 85 106 60 116 C35 106 18 90 18 62 V29 Z" fill="none" stroke="#facc15" stroke-width="1.5"/><path d="M60 36 l7.6 16.4 18 2 -13.4 12.2 3.8 17.8 -16 -9 -16 9 3.8 -17.8 -13.4 -12.2 18 -2z" fill="#facc15"/><text x="60" y="102" text-anchor="middle" font-size="11" letter-spacing="3" fill="#3ee6ff" font-family="monospace">ELITE</text></svg>
  <h1 style="text-align:center">VERDEN ER REDDET</h1>
  <span class="stempelF">OPPDRAG FULLFØRT</span>
  <div class="kort"><b class="g">&gt; SLUTTRAPPORT · TOPPHEMMELIG</b>
    <div class="rad2"><span>Atomraketten</span><b class="g">STANSET</b></div>
    <div class="rad2"><span>Professor Null</span><b class="g">AVSLØRT</b></div>
    <div class="rad2"><span>Roboten Bip</span><b class="g">REDDET</b></div>
    <div class="rad2"><span>Tid igjen på klokka</span><b class="g">${igjen}</b></div></div>
  <div class="kort"><b class="g">&gt; AGENTER FORFREMMET</b>${[1,2,3,4].map(n=>`<div class="rad2"><span>Agent ${navn(n)}</span><b>★ TOPPAGENT</b></div>`).join('')}
    <div class="rad2"><span>Agent Sienna</span><b>★ ÆRESMEDALJE</b></div></div>
  <p style="text-align:center">Hovedkvarteret takker.<br><b style="font-size:20px">Godt nytt år, agenter.</b></p></div>`);
  jippi();hvert(()=>{const x=10+Math.random()*80,y=8+Math.random()*55,f=['#3ee6ff','#33ff66','#facc15','#ff5a6a'][Math.random()*4|0];
    for(let i=0;i<22;i++){const g=document.createElement('i');g.className='gnist2';g.style.cssText=`left:${x}%;top:${y}%;background:${f};box-shadow:0 0 8px ${f}`;document.body.appendChild(g);
      const a=i/22*7,r=50+Math.random()*60;setTimeout(()=>{g.style.transform=`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+30}px)`;g.style.opacity=0},40);setTimeout(()=>g.remove(),1200)}},650);
}

/* start */
const INTRO='God kveld, små mennesker. Jeg er professor Null. Klokka 21 skyter jeg opp atomraketten min, og da er verden min! Stoppkoden har jeg gjemt så godt at dere aldri finner den. Ha ha ha!';
const AAPNER=+new Date('2026-12-31T20:00:00+01:00');
function venteside(){
  const hjemme=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  vis(`<h1>Atomraketten</h1><img src="rakett-192.png" width="110" style="border-radius:24px"><p>Oppdraget åpner kl. 20.00</p><div id="ned" style="font-family:Orbitron,monospace;font-size:52px;color:#4ade80;margin:8px 0 16px"></div><div class="boks"><b>Gjør deg klar, agent:</b><br>${hjemme?'✅ Appen ligger på Hjem-skjermen.':'📲 Trykk <b>Del</b>-knappen i Safari og velg <b>Legg til på Hjem-skjerm</b>. Åpne så appen derfra.'}<br>🔋 Lad telefonen.<br>🔊 Skru opp lyden.<br>🪪 Ha agentkortet klart.</div><p><button class="sek" id="voksen" style="font-size:12px;opacity:.6">Voksen: åpne nå</button></p>`);
  const tikk=()=>{const r=Math.ceil((AAPNER-Date.now())/1000);if(r<=0){tegn();return}const e=$('#ned');if(e)e.textContent=[r/3600,r%3600/60,r%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':')};
  hvert(tikk,500);tikk();
  knapp('#voksen',()=>{if(prompt('PIN for spillmester')!=='2027')return;L.tidlig=true;lagre();tegn()});
}
function start(){
  if(!L.tidlig&&!L.mester&&Date.now()<AAPNER){venteside();return}
  const alt=L.agent&&(ref||L.kode==='-');
  if(!alt){
    vis(`<h1>Atomraketten</h1><img src="rakett-192.png" width="110" style="border-radius:24px"><div class="boks">1. Skriv samme <b>oppdragskode</b> på alle telefonene (minst 6 tegn).<br><input id="kode" maxlength="20" autocomplete="off" value="${L.kode==='-'?'':L.kode}" style="width:100%"><br>2. Hvem er du?<br>${[1,2,3,4].map(i=>`<button class="sek ag" data-a="${i}">${NAVN[i]}</button>`).join('')}</div><button id="koble">Koble til</button><button class="sek" id="alene">Bare én telefon</button><div id="st"></div><p><button class="sek" id="mester" style="font-size:12px;opacity:.6">🎛 Spillmester</button></p>`);
    knapp('#mester',async()=>{const k=$('#kode').value.trim().toLowerCase().replace(/[^a-z0-9æøå]/g,'');
      if(k.length<6)return $('#st').textContent='Skriv oppdragskoden først (minst 6 tegn).';if(prompt('PIN for spillmester')!=='2027')return $('#st').textContent='Feil PIN.';
      L.mester=true;L.agent=0;$('#st').textContent='Kobler til …';try{await kobleTil(k);vist=-1;bruk()}catch(e){L.mester=false;$('#st').textContent='Fikk ikke koblet til.'}});
    const merk=()=>scene.querySelectorAll('.ag').forEach(b=>b.style.background=+b.dataset.a===L.agent?'#f5c84c':'');
    scene.querySelectorAll('.ag').forEach(b=>b.onclick=()=>{L.agent=+b.dataset.a;lagre();merk()});merk();
    knapp('#alene',()=>{L.agent=L.agent||1;L.kode='-';G.agenter={[L.meg]:L.agent};lagre();tegn()});
    knapp('#koble',async()=>{const k=$('#kode').value.trim().toLowerCase().replace(/[^a-z0-9æøå]/g,'');
      if(k.length<6)return $('#st').textContent='Oppdragskoden må ha minst 6 tegn.';if(!L.agent)return $('#st').textContent='Trykk på navnet ditt.';
      $('#st').textContent='Kobler til …';try{await kobleTil(k);vist=-1;bruk()}catch(e){$('#st').textContent='Fikk ikke koblet til ('+(e.code||e.message)+').'}});
    return;
  }
  const lagt=[...new Set(Object.values(G.agenter||{}))].sort().map(n=>NAVN[n]).join(', ');
  vis(`<h1>Atomraketten</h1><p style="font-size:60px">🚀</p><div class="boks">En ond professor vil ta over verden. Dere er de eneste agentene som kan stoppe raketten før den skytes opp.</div><p>Du er agent ${navn(L.agent)}.<br>Tilkoblet: ${lagt}</p><button id="s">▶️ Start oppdraget</button><p class="liten">Start når alle er koblet til.</p><button class="sek" id="bytt">Bytt spiller</button>`);
  knapp('#bytt',byttSpiller);
  oppdater=()=>{if(G.post===0)start()};
  knapp('#s',()=>{pip(440,.1);const n=new Date(),k21=new Date(n);k21.setHours(21,0,0,0);
    const slutt=(n.getMonth()===11&&n.getDate()===31&&n.getHours()>=19&&k21-n>0)?+k21:Date.now()+3600000;sett({slutt,post:1,d:null,film:{n:Date.now(),fil:'intro.mp4',tekst:INTRO}})});
}
/* hemmelige meldinger: [fra post, agent, tekst] */
const SMS=[
  [2,1,'Husk: Grønt gress kommer først.'],
  [2,2,'Husk: En uke med dager går foran alt.'],
  [4,3,'Husk: Når professoren skryter, røper han feller.'],
  [6,4,'Husk: Et skip i nød roper med tre bokstaver.'],
  [8,2,'Husk: Hvit snø før blå himmel.'],
  [9,3,'Husk: Svart natt er en felle.'],
  [10,1,'Husk: Hvite duer er professorens verste fiende.'],
  [10,4,'Husk: Den blå himmelen kommer aller sist.']];
function mine(){const tatt=Object.values(G.agenter||{});return SMS.filter(m=>G.post>=m[0]&&(m[1]===L.agent||(!tatt.includes(m[1])&&L.agent===Math.min(...tatt,L.agent))))}
/* videoer som kan ses igjen: [fra post, fil, navn, tekst] */
const FILMER=[[1,'intro.mp4','Professorens trussel',INTRO],[3,'lappA.mp4','Ved kjøleskapet','Så dere klarte kryssordet? Flaks! Men laseren min klarer dere aldri.'],[7,'lappB.mp4','Hemmelig melding fra Bip',"BIP: Psst! Jeg er Bip, roboten hans. Jeg vil hjelpe dere. Husk bokstaven D, som i drage!"],[10,'lappC.mp4','Ved postkassen','Brr, kaldt ute? Snart blir det varmt, når raketten min tar av! Skynd dere inn til reaktoren.'],[12,'bipfanget.mp4','Bips batteri','Trodde dere Bip skulle få hjelpe dere? Ha ha! Jeg har tatt batteriet hans og låst det i safen. Uten strøm sier han ingenting!'],[13,'bipreddet.mp4','Bip er reddet','BIP: Takk, agenter! Nå har jeg strøm igjen. Skynd dere ut i Dyrkehagen og finn den hemmelige lappen!'],[14,'lappD.mp4','Professoren skryter',"Ingen klarer bomben min! De røde og gule ledningene er bare feller. Ha ha!"],[17,'lappE.mp4','Bip i kontrollrommet',"BIP: Fort! Stoppordet er det motsatte av krig. Og alle må holde knappen samtidig!"]];
function meldinger(){
  const m=mine(),b=$('#innboks');b.hidden=!G.post;b.textContent=`📩 ${m.length}`;
  if(m.length<L.sett){L.sett=m.length;lagre()}
  if(m.length>L.sett){const ny=m.length-L.sett;L.sett=m.length;lagre();[0,.18].forEach(t=>pip(1400,.12,'sine',.25,t));navigator.vibrate&&navigator.vibrate(300);
    const e=document.createElement('button');e.id='varsel';e.textContent=`📩 Ny hemmelig melding til deg${ny>1?` (${ny})`:''} – trykk`;e.onclick=()=>{e.remove();innboks()};$('#varsel')&&$('#varsel').remove();document.body.appendChild(e)}
}
function innboks(){const e=$('#innlag');e.hidden=false;e.innerHTML=`<h2>Videoer</h2>${FILMER.map((f,i)=>G.post>=f[0]?`<button class="sek se" data-i="${i}">🎬 ${f[2]}</button>`:'').join('')}${mineHint().map(h=>`<div class="boks">💡 ${esc(h.t)}</div>`).join('')}<h2>Meldinger til ${NAVN[L.agent]}</h2>${mine().map(m=>`<div class="boks">💬 ${m[2]}</div>`).join('')}<button id="lukkinn">Lukk</button>`;knapp('#lukkinn',()=>e.hidden=true);e.querySelectorAll('.se').forEach(k=>k.onclick=()=>{const f=FILMER[k.dataset.i];e.hidden=true;film(f[1],f[3])})}

const POSTER=[start,kryssord,
  lappPost('🧊 Kjøleskapet','Finn den hemmelige lappen ved kjøleskapet og skann den.','A','Så dere klarte kryssordet? Flaks! Men laseren min klarer dere aldri.',['Se godt på siden og inni døra.']),
  liten('Hva heter søsteren til Elsa?',[['👧','Anna'],['🧜‍♀️','Ariel'],['👸','Askepott']],0),
  laser,knekker,
  lappPost('📦 Lappen i boksen','Skann lappen som lå bak hengelås 1.','B','BIP: Psst! Jeg er Bip, roboten hans. Jeg vil hjelpe dere. Husk bokstaven D, som i drage!',['Den ligger inni boksen.']),
  liten('Hvilket dyr er Peppa?',[['🐷','Gris'],['🐶','Hund'],['🐰','Kanin']],0),
  puslespill,
  lappPost('📮 Ved postkassen','Finn lappen ved postkassen og skann den.','C','Brr, kaldt ute? Snart blir det varmt, når raketten min tar av! Skynd dere inn til reaktoren.',['Se under og bak postkassen. Bruk lommelykt.']),
  reaktor,morse,safe,
  lappPost('🥕 Dyrkehagen','Finn lappen i Dyrkehagen og skann den.','D','Ingen klarer bomben min! De røde og gule ledningene er bare feller. Ha ha!',['Se godt rundt bedene. Bruk lommelykt.']),
  ledninger,notter,
  lappPost('💳 Nøkkelkortet','Skann nøkkelkortet fra hengelås 2 for å komme inn i kontrollrommet.','E','BIP: Fort! Stoppordet er det motsatte av krig. Og alle må holde knappen samtidig!',['Det ligger bak hengelås 2.']),
  finale,vunnet];
function tegn(){if(L.mester&&ref){panel();klokk();return}rydd.forEach(f=>f());rydd=[];oppdater=null;ferdigVist=-1;vist=G.post;$('#topp').hidden=G.post===0;(POSTER[G.post]||start)();meldinger();klokk()}
function klokk(){
  if(!G.post)return;const slutt_=G.post===POSTER.length-1, r=slutt_?(G.stoppet||0):Math.max(0,G.slutt-Date.now());
  const m=Math.floor(r/60000),s=Math.floor(r/1000)%60;$('#klokke').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  const p=Math.max(0,Math.min(100,100-r/36000));$('#bane i').style.width=p+'%';$('#bane span').style.left=`calc(${p}% - 9px)`;
  if(!slutt_){if(r===0){sett({slutt:Date.now()+300000});alert('Reservestrømmen slo inn! Agentene får 5 minutter til. Skynd dere!')}else if(r<=10000||(r<=300000&&s%30===0))pip(1000,.1)}
}
setInterval(klokk,1000);
/* hint fra spillmesteren */
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mineHint=()=>Object.values(G.meld||{}).filter(h=>!h.til||h.til===L.agent);
function hintvis(){
  const gml=$('#hintvindu');if(gml&&+gml.dataset.post!==G.post)gml.remove();
  const ny=Object.entries(G.meld||{}).filter(([n,h])=>+n>(L.hint||0)&&(!h.til||h.til===L.agent));
  if(!ny.length)return;L.hint=Math.max(...ny.map(([n])=>+n));lagre();
  const [,h]=ny[ny.length-1];if(h.post!==G.post)return;
  $('#hintvindu')&&$('#hintvindu').remove();
  const e=document.createElement('div');e.id='hintvindu';e.dataset.post=G.post;
  e.style.cssText='position:fixed;inset:0;z-index:40;background:#000c;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center';
  e.innerHTML=`<div class="boks" style="background:#10223e;border:2px solid #facc15;font-size:20px;max-width:340px"><div style="font-size:54px">💡</div><b style="color:#facc15">HINT FRA HOVEDKVARTERET</b><p>${esc(h.t)}</p><button>Forstått</button></div>`;
  $('button',e).onclick=()=>e.remove();document.body.appendChild(e);[880,1175,1568].forEach((f,i)=>pip(f,.18,'triangle',.25,i*.14));navigator.vibrate&&navigator.vibrate(300);
}

/* spillmesterens skjerm: [tittel, fasit, hintforslag] per post */
const MESTER=[
 ['Venter på start','Trykk «Start oppdraget» på en av barnas telefoner.',[]],
 ['Kryssord','RAKETT, BJØRN, SNØMANN, PLUTO, ELEFANT, SPION, VULKAN, PANDA, KOMPASS. Gult ord: KJØLESKAP.',['Har alle lest hintene sine høyt?','Det gule ordet står ovenfra og ned.','Det gule ordet holder maten kald.']],
 ['Lapp ved kjøleskapet','Skann lapp A (reservekode ISBIT).',['Se godt på siden og inni døra.']],
 ['Sienna: Elsa','Anna',['Navnet hennes begynner på A.']],
 ['Laserspeil','Strålen: bort, ned, venstre, ned, høyre, opp og ut til høyre.',['Følg strålen fra start, ett speil om gangen.','Snakk sammen: hvem har speilet der strålen går feil?']],
 ['Kodeknekkeren (hengelås 1)','7314',['Start med linjene som utelukker tall.','Har dere lest alle hemmelige meldinger?','Koden begynner med 7.']],
 ['Lapp i boksen','Skann lapp B (KOMET).',['Den ligger inni boksen.']],
 ['Sienna: Peppa','Gris',['Hun sier nøff.']],
 ['Puslespill','Hver agent pusler sin del. Kartet: ut til postkassen.',['Se etter linjer som fortsetter til neste brikke.','Les hele kartet sammen når det er ferdig.']],
 ['Lapp ved postkassen','Skann lapp C (UGLE).',['Se under og bak postkassen.']],
 ['Reaktoren','Gjenta lys og lyd, fire runder. Hver har sin knapp.',['Husk når din farge kommer.','Tell høyt sammen mens lysene spilles.']],
 ['Morsesignalet','SOS',['Tre bokstaver med en pause mellom.','Første og siste bokstav er like.','Det er et nødsignal.']],
 ['Safen','4826 (Sofia, Josefine, Filippa, Albert)',['Hvilket hint kan løses helt alene?','Start med edderkoppen.','Tall nummer to er 8.']],
 ['Lapp i Dyrkehagen','Skann lapp D (TROLL).',['Se godt rundt bedene.']],
 ['Bombeledningene','GRØNN, så HVIT, så BLÅ.',['Les alle de gamle meldingene høyt, og se professorens siste video igjen.','Rød, gul og svart er feller.','Start med grønn.']],
 ['Hjernenøttene (hengelås 2)','Sofia 2, Josefine 9, Filippa 5, Albert 8. Kode 2958.',['Les oppgaven sakte en gang til.','Sofia: regn baklengs.','Albert: den siste dagen sklir sneglen ikke ned.']],
 ['Nøkkelkortet','Skann lapp E (DRAGE).',['Det ligger bak hengelås 2.']],
 ['Finalen','FRED, så holder alle knappen samtidig.',['Dere har samlet bokstaver underveis. Husker dere dem?','Bokstavene er R, E, F og D.','Det motsatte av krig.']],
 ['Ferdig','Raketten er stoppet.',[]]];
function status(){
  const p=G.post,t=[...Array(70)].map((_,i)=>d('i'+i));
  if(p===1){let k=0;return ['RAKETT','BJØRN','SNØMANN','PLUTO','ELEFANT','SPION','VULKAN','PANDA','KOMPASS'].map((w,n)=>{const v=[...w].map(()=>t[k++]||'_').join('');return `${n+1}. ${esc(v)} ${v===w?'✅':''}`}).join('<br>')}
  if(p===8)return [1,2,3,4].map(n=>`${NAVN[n]}: ${(d('r'+n)||[]).length&&d('r'+n).every((v,i)=>v===i)?'✅':'…'}`).join('<br>');
  if(p===10)return d('q')?`Runde ${d('q').runde} av 4`:'Ikke startet';
  if(p===12)return `Display: ${esc(d('dig','')||'–')}`;
  if(p===14)return `${d('n',0)} av 3 ledninger kuttet`;
  if(p===15)return [1,2,3,4].map(n=>`${NAVN[n]}: ${d('t'+n)?'✅':'…'}`).join('<br>');
  const v=t.filter(Boolean).join('');return v?`Skrevet: ${esc(v)}`:'–';
}
function panel(){
  const p=G.post,m=MESTER[p]||MESTER[0];$('#topp').hidden=!p;$('#innboks').hidden=true;
  if(!$('#mpanel')||+$('#mpanel').dataset.post!==p){
    const tekst=$('#mtekst')?$('#mtekst').value:'',til=$('#mtil')?$('#mtil').value:'0';
    vis(`<div id="mpanel" data-post="${p}"><h2>🎛 Spillmester</h2><p>Post ${p} av ${MESTER.length-2}: <b>${m[0]}</b></p><div class="boks"><b>Fasit:</b> ${m[1]}</div><div class="boks"><b>Status:</b><div id="mstatus"></div></div><div class="liten" id="mhvem"></div>
    <h2>Gi hint</h2><p>Til: <select id="mtil" style="font-size:18px;padding:6px"><option value="0">Alle</option>${[1,2,3,4].map(n=>`<option value="${n}">${NAVN[n]}</option>`).join('')}</select></p>${m[2].map((h,i)=>`<button class="sek forslag" data-i="${i}" style="display:block;width:100%;text-align:left">💡 ${h}</button>`).join('')}<p><input id="mtekst" placeholder="Skriv eget hint" style="width:100%"><button id="msend">Gi hint</button></p><div id="mlogg"></div>
    <h2>Styring</h2><button class="sek" id="mhopp">Hopp over posten</button><button class="sek" id="mtid">+5 minutter</button><button class="sek" id="mny">Start helt på nytt</button><button class="sek" id="mut">Logg ut</button></div>`);
    $('#mtekst').value=tekst;$('#mtil').value=til;
    const send=t=>{if(!G.post||!t.trim())return;sett({['meld/'+Date.now()]:{til:+$('#mtil').value,t:t.trim(),post:G.post}})};
    scene.querySelectorAll('.forslag').forEach(b=>b.onclick=()=>send(m[2][+b.dataset.i]));
    knapp('#msend',()=>{send($('#mtekst').value);$('#mtekst').value=''});
    knapp('#mhopp',()=>{if(G.post&&G.post<POSTER.length-1&&confirm('Hoppe over denne posten?'))sett({post:G.post+1,d:null,stoppet:Math.max(0,G.slutt-Date.now())})});
    knapp('#mtid',()=>{if(G.post)sett({slutt:G.slutt+300000})});
    knapp('#mny',()=>{if(confirm('Starte spillet på nytt for alle?'))sett({post:0,slutt:0,stoppet:0,d:null,film:null,meld:null})});
    knapp('#mut',()=>{L.mester=false;L.kode='';L.G=null;G=tom();lagre();location.reload()});
  }
  $('#mstatus').innerHTML=status();
  $('#mhvem').textContent='Tilkoblet: '+([...new Set(Object.values(G.agenter||{}))].sort().map(n=>NAVN[n]).join(', ')||'ingen');
  $('#mlogg').innerHTML=Object.values(G.meld||{}).reverse().map(h=>`<div class="liten">Sendt til ${h.til?NAVN[h.til]:'alle'}: ${esc(h.t)}</div>`).join('');
}

/* logg ut denne telefonen så den kan velge ny spiller eller bli spillmester */
async function byttSpiller(){
  try{if(ref)await ref.child('agenter/'+L.meg).set(null)}catch(e){}
  ref=null;L.agent=0;L.mester=false;G=tom();lagre();location.reload();
}
/* voksenmeny */
let hold;const kl=$('#klokke');
kl.addEventListener('pointerdown',()=>hold=setTimeout(()=>{lag.hidden=false;lag.innerHTML='<h2>Voksenmeny</h2><button id="a">Hopp over posten</button><button id="b">+5 minutter</button><button id="c">Start helt på nytt</button><button id="e">Bytt spiller</button><button class="sek" id="d">Lukk</button>';const l=()=>{lag.hidden=true;lag.innerHTML=''};knapp('#a',()=>{l();if(G.post<POSTER.length-1)sett({post:G.post+1,d:null,stoppet:Math.max(0,G.slutt-Date.now())})});knapp('#b',()=>{sett({slutt:G.slutt+300000});l()});knapp('#c',()=>{l();if(confirm('Starte spillet på nytt for alle?'))sett({post:0,slutt:0,stoppet:0,d:null,film:null,meld:null})});knapp('#e',byttSpiller);knapp('#d',l)},2000));
['pointerup','pointerleave','pointercancel'].forEach(n=>kl.addEventListener(n,()=>clearTimeout(hold)));
$('#innboks').onclick=innboks;
(async()=>{
  if(L.G)G=Object.assign(tom(),L.G);
  if(L.kode&&L.kode!=='-'&&(L.agent||L.mester)){try{await kobleTil(L.kode)}catch(e){L.kode='';G=tom()}}
  klar=true;bruk();if(vist<0){tegn()}
})();
addEventListener('pointerdown',()=>{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()});
