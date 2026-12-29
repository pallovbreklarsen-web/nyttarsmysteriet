'use strict';
/* Agent-design: rører ikke spillogikken, bare pynter skjermene */
(()=>{
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e};
const sc=document.getElementById('scene'), lg=document.getElementById('lag'), topp=document.getElementById('topp');

/* egne ikoner */
const ik=p=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={
 nett:ik('<path d="M8 8h32v32H8zM8 19h32M8 29h32M19 8v32M29 8v32"/>'),
 qr:ik('<path d="M7 7h13v13H7zM28 7h13v13H28zM7 28h13v13H7zM28 28h5v5h-5zM36 36h5v5h-5zM36 28h5M28 41v-3"/>'),
 stj:ik('<path d="M24 6l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z"/>'),
 laser:ik('<circle cx="10" cy="38" r="4"/><path d="M13 35l13-13 8 8 8-18M22 14l12 16"/>'),
 laas:ik('<rect x="10" y="22" width="28" height="20" rx="3"/><path d="M16 22v-7a8 8 0 0116 0v7M24 29v6"/>'),
 kart:ik('<path d="M6 11l12-4 12 4 12-4v30l-12 4-12-4-12 4zM18 7v30M30 11v30"/>'),
 atom:ik('<circle cx="24" cy="24" r="3"/><ellipse cx="24" cy="24" rx="19" ry="8"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(120 24 24)"/>'),
 radio:ik('<circle cx="24" cy="20" r="3"/><path d="M17 27a10 10 0 010-14M31 13a10 10 0 010 14M11 33a18 18 0 010-26M37 7a18 18 0 010 26M24 23l-8 19M24 23l8 19"/>'),
 saks:ik('<circle cx="12" cy="13" r="5"/><circle cx="12" cy="35" r="5"/><path d="M16 16l26 18M16 32l26-18"/>'),
 hjerne:ik('<path d="M24 10c-4-6-14-3-13 4-6 2-7 10-2 13-2 7 6 12 11 9 1 4 4 4 4 0zM24 10c4-6 14-3 13 4 6 2 7 10 2 13 2 7-6 12-11 9-1 4-4 4-4 0z"/>'),
 rakett:ik('<path d="M24 5c8 6 9 18 6 29H18c-3-11-2-23 6-29zM18 26l-7 8v6l8-6M30 26l7 8v6l-8-6M20 39l4 6 4-6"/><circle cx="24" cy="18" r="4"/>')};
/* [ikon, kodenavn] per post */
const O=[null,['nett','CYBERLÅS'],['qr','KALDT SPOR'],['stj','AGENT SIENNA'],['laser','SATELLITT'],['laas','HVELVET'],['qr','BOKSEN'],['stj','AGENT SIENNA'],['kart','KARTET'],['qr','UTEPOST'],['atom','REAKTOREN'],['radio','SIGNALET'],['laas','REDD BIP'],['qr','DYRKEHAGEN'],['saks','BOMBEN'],['hjerne','HJERNELÅS'],['qr','NØKKELKORT'],['rakett','NEDSTENGING']];

/* lyd */
const lyd=(f,t,type,v,d)=>{try{pip(f,t,type,v,d)}catch(e){}};
document.addEventListener('pointerdown',e=>{if(e.target.closest('button'))lyd(1800,.035,'sine',.06)});

/* levende bakgrunn */
const c=el('canvas');c.id='bg';document.body.prepend(c);const x=c.getContext('2d');let W,H,fare=false;
const mal=()=>{W=c.width=innerWidth;H=c.height=innerHeight};addEventListener('resize',mal);mal();
const P=[...Array(45)].map(()=>({x:Math.random(),y:Math.random(),v:.0004+Math.random()*.0016,t:Math.random()<.5?'0':'1'}));
let sist=0;
(function tegnBg(t){requestAnimationFrame(tegnBg);if(t-sist<50)return;sist=t;
  const f=fare?'255,60,70':'60,220,255';x.clearRect(0,0,W,H);x.lineWidth=1;
  x.strokeStyle=`rgba(${f},.07)`;x.beginPath();for(let i=(t/90)%34;i<H;i+=34){x.moveTo(0,i);x.lineTo(W,i)}for(let i=0;i<W;i+=34){x.moveTo(i,0);x.lineTo(i,H)}x.stroke();
  const cx=W/2,cy=H*.62,R=Math.max(W,H)*.5,a=t/1400;
  for(let i=1;i<5;i++){x.beginPath();x.arc(cx,cy,R*i/4,0,7);x.stroke()}
  for(let i=0;i<24;i++){x.strokeStyle=`rgba(${f},${.16*(1-i/24)})`;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a-i*.03)*R,cy+Math.sin(a-i*.03)*R);x.stroke()}
  x.font='12px AgentMono,monospace';x.fillStyle=`rgba(${f},.3)`;P.forEach(p=>{p.y=(p.y+p.v*3)%1;x.fillText(p.t,p.x*W,p.y*H)});
})(0);

/* toppfelt */
const hud=el('div','hud','<span><i></i>HEMMELIG NETTVERK</span><span id="hvem"></span>');topp.prepend(hud);
const etik=el('div','etik','TID TIL OPPSKYTING');document.getElementById('klokke').before(etik);
document.querySelector('#bane span').innerHTML=I.rakett;

/* effekter */
function blits(cls,html,ms){const e=el('div','fx '+cls,html);document.body.appendChild(e);setTimeout(()=>e.remove(),ms)}
function gnister(){for(let i=0;i<36;i++){const s=el('i','gnist');const a=Math.random()*7,r=80+Math.random()*200;s.style.setProperty('--x',Math.cos(a)*r+'px');s.style.setProperty('--y',Math.sin(a)*r+'px');s.style.background=['#3ef','#7f7','#fd5','#f4a'][i%4];document.body.appendChild(s);setTimeout(()=>s.remove(),1100)}}

let forrige=null;
/* hacker-lasting mellom stegene */
document.head.appendChild(el('style','',`.hacker{position:fixed;inset:0;z-index:35;background:#000;color:#33ff66;font:14px/1.55 ui-monospace,Menlo,monospace;padding:calc(env(safe-area-inset-top) + 24px) 18px;overflow:hidden;text-shadow:0 0 6px #33ff6699}
.hacker pre{margin:0;white-space:pre-wrap;font:inherit}.hacker .last{margin-top:14px;font-size:16px}.hacker .ok{margin-top:18px;font-size:26px;text-align:center;border:2px solid #33ff66;padding:10px}
.hacker:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 2px,#0006 2px 4px);pointer-events:none}`));
function hacker(post){
  document.querySelectorAll('.hacker').forEach(e=>e.remove());
  const h=el('div','hacker','<pre></pre><div class="last"></div>');document.body.appendChild(h);
  const hex=()=>[...Array(5)].map(()=>(Math.random()*65536|0).toString(16).padStart(4,'0').toUpperCase()).join(' ');
  const velg=a=>a[(post+Math.random()*a.length|0)%a.length];
  const linjer=['root@agent:~$ ./hack_null.sh',velg(['> KOBLER TIL PROFESSORENS SERVER …','> SPORER RAKETTENS SIGNAL …','> BRYTER INN I KONTROLLROMMET …']),hex(),hex(),
    velg(['> OMGÅR BRANNMUR ....... OK','> LURER VAKTHUNDEN ..... OK','> KNEKKER PASSORD ...... OK']),hex(),velg(['> PROFESSOREN MERKER INGENTING','> SLETTER SPORENE ETTER OSS','> KOPIERER HEMMELIGE FILER']),hex(),`> LASTER NED OPPDRAG ${String(post).padStart(2,'0')} …`];
  const pre=h.firstChild,last=h.lastChild;let n=0;
  const k=setInterval(()=>{
    if(n<linjer.length){pre.textContent+=linjer[n]+'\n';lyd(500+Math.random()*900,.03,'square',.04)}
    n++;const p=Math.min(100,Math.round(n/14*100));last.textContent=`[${'█'.repeat(p/5|0)}${'░'.repeat(20-(p/5|0))}] ${p}%`;
    if(n===14){clearInterval(k);h.appendChild(el('div','ok','TILGANG ÅPNET'));[660,990].forEach((f,i)=>lyd(f,.12,'square',.08,i*.1));setTimeout(()=>h.remove(),600)}
  },150);
}

function pynt(){
  if(filmPaa)return;
  const post=G.post;
  document.body.classList.toggle('start',!post);
  document.getElementById('hvem').textContent=L.mester?'SPILLMESTER':L.agent?'AGENT '+NAVN[L.agent].toUpperCase():'';
  if(post!==forrige){
    if(forrige!==null&&post&&!L.mester)hacker(post);
    forrige=post;sc.classList.remove('inn');void sc.offsetWidth;sc.classList.add('inn');
  }
  const o=O[post];
  if(o&&!sc.querySelector('.banner,#v')){
    const b=el('div','banner',`<div class="ikon">${I[o[0]]}</div><div><small>OPPDRAG ${String(post).padStart(2,'0')} AV ${O.length-1}</small><b>${o[1]}</b></div><em>${post>13?'KRITISK':post>6?'HØY':'MIDDELS'}<br><small>TRUSSEL</small></em>`);
    const s=el('div','steg',O.slice(1).map((_,i)=>`<i class="${i+1<post?'ok':i+1===post?'na':''}"></i>`).join(''));
    sc.prepend(b,s);
  }
  if(!post){
    const img=sc.querySelector(':scope>img');
    if(img){const m=el('div','merke',`<div class="ring"></div><div class="ring r2"></div>`);img.replaceWith(m);m.appendChild(img);
      m.after(el('div','stempel-liten','TOPPHEMMELIG'))}
  }
  const v=sc.querySelector(':scope>#v');
  if(v&&!sc.querySelector('.godkjent')){sc.prepend(el('div','godkjent','TILGANG<br>GODKJENT'));gnister();}
}
new MutationObserver(pynt).observe(sc,{childList:true});
new MutationObserver(m=>{if(sc.classList.contains('riste')&&m.some(x=>!/\briste\b/.test(x.oldValue||'')))blits('nektet','<b>TILGANG NEKTET</b>',800)}).observe(sc,{attributes:true,attributeFilter:['class'],attributeOldValue:true});

/* bilder av professoren og Bip i meldingene, ramme rundt video */
function portrett(){
  document.querySelectorAll('.prof>b').forEach(b=>{if(b.querySelector('img'))return;b.innerHTML=`<img src="${b.textContent.includes('🤖')?'bip.jpg':'prof.jpg'}" alt="">`});
  const v=lg.querySelector('video');if(v&&!lg.querySelector('.sending'))v.before(el('div','sending','<i></i> AVLYTTET SENDING'));
}
new MutationObserver(portrett).observe(lg,{childList:true,subtree:true});

/* siste fem minutter: rødt */
setInterval(()=>{fare=G.post>0&&G.post<18&&G.slutt-Date.now()<300000;document.body.classList.toggle('fare',fare)},1000);

/* professoren hacker seg inn av og til */
const hån=['Jeg ser dere, små agenter …','Tikk, takk. Raketten min er snart klar!','Er det alt dere har? Ha ha ha!','Dere løser dette aldri i tide!','Bip! Slutt å hjelpe dem!'];let n=0;
setInterval(()=>{if(!G.post||G.post>=17||!lg.hidden||document.hidden)return;[900,200,700,150].forEach((f,i)=>lyd(f,.1,'square',.1,i*.09));
  blits('hack',`<img src="prof.jpg" alt=""><div><small>SIGNALET ER HACKET</small>${hån[n++%hån.length]}</div>`,4500)},240000);

/* oppstart */
if(!G.post){
  const b=el('div','boot','<pre></pre>');document.body.appendChild(b);
  const T=['> KOBLER TIL HEMMELIG NETTVERK …','> KRYPTERING: AKTIV','> SKANNER FOR SPIONER … 0','> TRUSSEL OPPDAGET: PROF. NULL','> VELKOMMEN, AGENT'].join('\n');let i=0;
  const k=setInterval(()=>{b.firstChild.textContent=T.slice(0,i+=3);if(i>T.length+30){clearInterval(k);b.remove()}},30);
  b.onclick=()=>{clearInterval(k);b.remove()};
}
pynt();portrett();
})();
