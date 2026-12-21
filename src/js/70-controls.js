/* ---------- controls ---------- */
/* a small drawing for each display mode, so the grid can be read at a glance */
const ICON={x:'M12 4a8 8 0 100 16 8 8 0 000-16',
  Scope:'M2 12c2-8 4-8 6 0s4 8 6 0 4-8 6 0',Bars:'M4 20V10M8 20V5M12 20v-8M16 20V8M20 20v-5',
  Radial:'M12 9a3 3 0 100 6 3 3 0 000-6M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  Mirror:'M4 9v6M8 6v12M12 3v18M16 7v10M20 10v4',Blob:'M2 12c4-9 8-3 10-6s6 0 10 6c-4 9-8 3-10 6s-6 0-10-6z',
  Particles:'M5 6h.01M12 4h.01M19 7h.01M8 12h.01M16 11h.01M4 18h.01M12 19h.01M20 17h.01M12 12h.01',
  Kaleidoscope:'M12 2l8.7 5v10L12 22l-8.7-5V7zM12 2v20M3.3 7l17.4 10M20.7 7L3.3 17',Tunnel:'M3 3h18v18H3zM7 7h10v10H7zM10.5 10.5h3v3h-3z',
  Ribbons:'M2 8c5-4 7 4 10 0s7-4 10 0M2 12c5-4 7 4 10 0s7-4 10 0M2 16c5-4 7 4 10 0s7-4 10 0',
  Orbs:'M3 10a4 4 0 108 0 4 4 0 10-8 0M14.5 7.5a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0M12 17a3 3 0 106 0 3 3 0 10-6 0',
  Terrain:'M2 18l5-8 4 5 4-9 7 12zM2 21h20','X-Y':'M12 12c-3-5-8-5-8 0s5 5 8 0 8-5 8 0-5 5-8 0z',
  Dots:'M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01',
  Lobes:'M2 12c3-8 7-8 10 0 3-8 7-8 10 0-3 8-7 8-10 0-3 8-7 8-10 0z',Spikes:'M3 11v2M6 8v8M9 10v4M12 4v16M15 9v6M18 6v12M21 11v2',
  Area:'M2 20v-6l5-5 4 4 5-8 6 7v8z',Contours:'M12 3c5 0 9 3 9 8s-3 10-9 10-9-4-9-9 4-9 9-9zM12 8c2 0 4 1 4 4s-2 4-4 4-4-1-4-4 2-4 4-4z',
  'Disc 3D':'M2 9c0-2 4.5-4 10-4s10 2 10 4-4.5 4-10 4S2 11 2 9zM2 9v6c0 2 4.5 4 10 4s10-2 10-4V9',
  Meters:'M3 17a9 9 0 0118 0M12 17l5-7',Analyser:'M4 20v-4M4 13v-1M9 20v-9M9 8V7M14 20v-6M14 11v-1M19 20V8',
  Grooves:'M12 3a9 9 0 100 18 9 9 0 000-18M12 8a4 4 0 100 8 4 4 0 000-8M12 11.5v1',Polygons:'M12 2l9 6.5-3.5 11h-11L3 8.5z',
  Wireframe:'M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12L3 7',Poster:'M4 3h16v18H4zM12 9a3 3 0 100 6 3 3 0 000-6'};
function buildModes(){
  const box=$('modes'); box.textContent='';
  MODES.forEach((m,i)=>{ const b=document.createElement('button'); b.type='button'; b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(ICON[m[0]]||ICON.x)+'"/></svg>'; b.appendChild(document.createTextNode(m[0])); b.onclick=()=>pickMode(i); box.appendChild(b); });
}
Object.keys(PALS).forEach(k=>{
  const b=document.createElement('button'); b.type='button'; b.dataset.k=k;
  const sw=document.createElement('span'); sw.className='sw';
  sw.style.background='linear-gradient(90deg,'+(PALS[k]||['#f33','#fd0','#3e6','#3cf','#a5f']).join(',')+')';
  b.append(sw,k); b.onclick=()=>setPal(k); $('pals').appendChild(b);
});

/* ---------- custom colour: a wheel for the hue and strength, a fader for brightness, and a choice of scheme ---------- */
let cust={h:310,s:0.85,v:1,k:'one'};
try{ const c0=JSON.parse(localStorage.getItem('prism-custom')||'null'); if(c0&&isFinite(c0.h)&&isFinite(c0.s)&&isFinite(c0.v)) cust={h:((+c0.h%360)+360)%360,s:Math.max(0,Math.min(1,+c0.s)),v:Math.max(0.3,Math.min(1,+c0.v)),k:['one','two','three','near'].indexOf(c0.k)<0?'one':c0.k}; }catch(e){}
function hsvHex(h,s,v){
  h=((h%360)+360)%360; s=Math.max(0,Math.min(1,s)); v=Math.max(0,Math.min(1,v));
  const c=v*s, x=c*(1-Math.abs(h/60%2-1)), m=v-c, i=Math.floor(h/60)%6;
  const rgb=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][i];
  return '#'+rgb.map(q=>('0'+Math.round((q+m)*255).toString(16)).slice(-2)).join('');
}
function customPal(){
  const c=(dh,ds,dv)=>hsvHex(cust.h+dh,cust.s*ds,cust.v*dv);
  if(cust.k==='two') return [c(0,1,1),c(180,1,1),c(0,0.5,1.1),c(180,0.55,1.1)];
  if(cust.k==='three') return [c(0,1,1),c(120,1,1),c(240,1,1),c(0,0.5,1.1)];
  if(cust.k==='near') return [c(-30,1,1),c(0,1,1),c(30,1,1),c(60,1,1)];
  return [c(0,1,1),c(0,0.45,1.15),c(0,1,0.72),c(0,0.65,1.1)];
}
function drawWheel(){
  const c=$('cw'), x=c.getContext('2d'), S=c.width, r=S/2-3, n=120;
  x.clearRect(0,0,S,S);
  for(let i=0;i<n;i++){
    const gr=x.createRadialGradient(S/2,S/2,0,S/2,S/2,r); gr.addColorStop(0,hsvHex(0,0,cust.v)); gr.addColorStop(1,hsvHex(i/n*360,1,cust.v));
    x.fillStyle=gr; x.beginPath(); x.moveTo(S/2,S/2); x.arc(S/2,S/2,r,(i-0.6)/n*TAU,(i+0.6)/n*TAU); x.closePath(); x.fill();
  }
  const a=cust.h/360*TAU, px=S/2+Math.cos(a)*cust.s*r, py=S/2+Math.sin(a)*cust.s*r;
  x.lineWidth=5; x.strokeStyle='#000'; x.beginPath(); x.arc(px,py,10,0,TAU); x.stroke();
  x.lineWidth=2.5; x.strokeStyle='#fff'; x.beginPath(); x.arc(px,py,10,0,TAU); x.stroke();
}
function applyCustom(save){
  PALS.Custom=customPal();
  const sw=document.querySelector('#pals button[data-k="Custom"] .sw'); if(sw) sw.style.background='linear-gradient(90deg,'+PALS.Custom.join(',')+')';
  document.querySelectorAll('#cwSch button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===cust.k)));
  $('cwV').value=cust.v; drawWheel();
  if(palName==='Custom') setPal('Custom');
  if(save){ try{ localStorage.setItem('prism-custom',JSON.stringify(cust)); }catch(e){} }
}
{
  const c=$('cw'); let down=false;
  const pick=e=>{
    const b=c.getBoundingClientRect(), dx=e.clientX-(b.left+b.width/2), dy=e.clientY-(b.top+b.height/2);
    cust.h=(Math.atan2(dy,dx)/TAU*360+360)%360; cust.s=Math.min(1,Math.hypot(dx,dy)/(b.width/2-2)); applyCustom(true);
  };
  c.addEventListener('pointerdown',e=>{ down=true; try{ c.setPointerCapture(e.pointerId); }catch(err){} pick(e); e.preventDefault(); });
  c.addEventListener('pointermove',e=>{ if(down) pick(e); });
  const up=()=>{ down=false; }; c.addEventListener('pointerup',up); c.addEventListener('pointercancel',up);
  c.addEventListener('keydown',e=>{
    const k=e.key; if(k.indexOf('Arrow')!==0) return;
    if(k==='ArrowLeft') cust.h=(cust.h+354)%360; else if(k==='ArrowRight') cust.h=(cust.h+6)%360; else if(k==='ArrowUp') cust.s=Math.min(1,cust.s+0.05); else cust.s=Math.max(0,cust.s-0.05);
    applyCustom(true); e.preventDefault(); e.stopPropagation();
  });
  $('cwV').addEventListener('input',e=>{ cust.v=+e.target.value; applyCustom(true); });
  document.querySelectorAll('#cwSch button').forEach(b=>{ b.onclick=()=>{ cust.k=b.dataset.k; applyCustom(true); }; });
  applyCustom(false);
}
/* a scroll bar under each row of keys, shown on computers when the row is wider than the panel */
document.querySelectorAll('.keys.scroll').forEach(el=>{
  const bar=document.createElement('div'), th=document.createElement('i'); bar.className='sbar'; bar.setAttribute('aria-hidden','true'); bar.appendChild(th); el.after(bar);
  const sync=()=>{
    const sw=el.scrollWidth, cw=el.clientWidth, on=sw>cw+2&&cw>0; bar.classList.toggle('on',on); if(!on) return;
    const bw=bar.clientWidth||cw, tw=Math.max(24,bw*cw/sw); th.style.width=tw+'px'; th.style.left=(bw-tw)*el.scrollLeft/(sw-cw)+'px';
  };
  el.addEventListener('scroll',sync,{passive:true}); addEventListener('resize',sync);
  new MutationObserver(sync).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  if(typeof ResizeObserver==='function') new ResizeObserver(sync).observe(el);
  let grab=null;
  const to=e=>{ const r=bar.getBoundingClientRect(), tw=th.offsetWidth; el.scrollLeft=(e.clientX-r.left-grab)/(r.width-tw||1)*(el.scrollWidth-el.clientWidth); };
  bar.addEventListener('pointerdown',e=>{
    const tr=th.getBoundingClientRect(); grab=e.target===th?e.clientX-tr.left:tr.width/2;
    try{ bar.setPointerCapture(e.pointerId); }catch(err){} bar.classList.add('drag'); to(e); e.preventDefault();
  });
  bar.addEventListener('pointermove',e=>{ if(grab!==null) to(e); });
  const end=()=>{ grab=null; bar.classList.remove('drag'); }; bar.addEventListener('pointerup',end); bar.addEventListener('pointercancel',end);
  sync(); setTimeout(sync,400);
});
/* on a computer the mouse wheel moves along a row of keys */
document.querySelectorAll('.keys.scroll').forEach(el=>el.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaY)<=Math.abs(e.deltaX)||el.scrollWidth<=el.clientWidth) return;
  const max=el.scrollWidth-el.clientWidth; if((e.deltaY<0&&el.scrollLeft<=0)||(e.deltaY>0&&el.scrollLeft>=max-1)) return;
  el.scrollLeft+=e.deltaY; e.preventDefault();
},{passive:false}));
$('bFile').onclick=()=>{ try{ ensureCtx(); }catch(e){} unlockAudio(); $('file').click(); };
$('file').onchange=e=>{ const fl=[...e.target.files]; e.target.value=''; if(fl.length) useFiles(fl); };
$('bMic').onclick=useMic;
$('bTab').onclick=useTab;
$('bDemo').onclick=()=>{ kind==='demo'?goIdle():startDemo(); };
$('bDemoPrev').onclick=()=>setDemo(demoIdx-1);
$('bDemoNext').onclick=()=>setDemo(demoIdx+1);
$('bPlay').onclick=()=>{ ensureCtx(); if(dec){ dec.playing?decPause():decPlay(); return; } audio.paused?audio.play().catch(()=>{}):audio.pause(); };
$('bPrev').onclick=()=>playTrack(trackIdx-1);
$('bNext').onclick=()=>playTrack(trackIdx+1);
function setGain(v){ $('sens').value=Math.min(3,Math.max(0.4,v)); userGain=+$('sens').value; }
$('sens').oninput=e=>setGain(+e.target.value);
setGain(1);
$('bGrid').onclick=e=>{ const off=document.body.classList.toggle('nogrid'); e.currentTarget.setAttribute('aria-pressed',String(!off)); };
$('bPip').onclick=togglePip;
function setMicSens(v){
  $('micSens').value=Math.min(3,Math.max(-2,v)); v=+$('micSens').value; micSens=Math.pow(2,v);
  if(micGain&&ac) micGain.gain.setTargetAtTime(micSens,ac.currentTime,0.03);
  try{ localStorage.setItem('prism-mic',String(v)); }catch(e){}
}
$('micSens').oninput=e=>setMicSens(+e.target.value);
$('bMicAuto').onclick=e=>{ micAuto=!micAuto; pk=0.3; e.currentTarget.setAttribute('aria-pressed',String(micAuto)); };
try{ const mv=parseFloat(localStorage.getItem('prism-mic')); if(isFinite(mv)) setMicSens(mv); }catch(e){}
$('bAuto').onclick=e=>{ auto=!auto; e.currentTarget.setAttribute('aria-pressed',String(auto)); lastSwitch=performance.now(); try{ localStorage.setItem('prism-auto',auto?'1':'0'); }catch(err){} if(!auto&&showIdx>=0){ showIdx=-1; showUiKeys(); } };
$('bAuto').setAttribute('aria-pressed',String(auto));
let fs=false, locked=false, holdTimer=null, hintTimer=null, unlockedAt=0;
function hint(m){
  const h=$('hint'); h.textContent=m; h.classList.add('on');
  clearTimeout(hintTimer); hintTimer=setTimeout(()=>h.classList.remove('on'),3500);
}
function enterFs(){
  fs=true; clearTimeout(hideTimer); document.body.classList.add('quiet');
  const el=document.documentElement;
  try{ if(el.requestFullscreen&&!document.fullscreenElement){ const p=el.requestFullscreen(); if(p&&p.catch) p.catch(()=>{}); } }catch(e){}
  keepAwake();
}
function exitFs(){
  if(rec) recStop();
  fs=false;
  try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){}
  showUI.force=true; showUI(); showUI.force=false;      /* leaving full screen or unlocking always brings the bar back */
}
function unlock(){ locked=false; unlockedAt=performance.now(); lastSwitch=unlockedAt; exitFs(); }
$('bFull').onclick=()=>{ enterFs(); hint('Click the picture to bring the controls back'); };
$('bLock').onclick=()=>{ locked=true; enterFs(); hint('Locked - hold the picture for 2 seconds to unlock'); };
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&fs&&!locked) exitFs(); });
const scr=$('screen');
scr.addEventListener('pointerdown',()=>{ if(locked){ hint('Keep holding to unlock'); clearTimeout(holdTimer); holdTimer=setTimeout(unlock,2000); } });
['pointerup','pointercancel','pointerleave'].forEach(ev=>scr.addEventListener(ev,()=>clearTimeout(holdTimer)));
scr.addEventListener('contextmenu',e=>e.preventDefault());
if(!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia)||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) $('bTab').hidden=true;
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{ e.preventDefault(); const f=[...e.dataTransfer.files]; if(f.length) useFiles(f); });

let hideTimer=null; const WIDE=matchMedia('(min-width:900px)');
function showUI(){
  if(locked||fs) return;
  if(WIDE.matches&&document.body.classList.contains('quiet')&&!showUI.force) return;
  document.body.classList.remove('quiet');
  clearTimeout(hideTimer);
  if(WIDE.matches) return;                       /* beside the screen there is no need to hide them, and hiding would resize the picture */
  hideTimer=setTimeout(()=>{ if(live && !$('msg').textContent) document.body.classList.add('quiet'); },8000);
}
['pointermove','pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,showUI,{passive:true}));
scr.addEventListener('click',()=>{
  if(locked||performance.now()-unlockedAt<700) return;
  if(fs) return exitFs();
  if(live){ clearTimeout(hideTimer); document.body.classList.toggle('quiet'); }
});
/* on a computer, moving the mouse must not bring hidden controls back: only a click on the screen or H does */

addEventListener('keydown',e=>{
  if(locked||e.target.tagName==='INPUT') return;
  if(e.key==='ArrowRight') setMode(mode+1);
  else if(e.key==='ArrowLeft') setMode(mode-1);
  else if(e.key==='c'||e.key==='C'){ const ks=Object.keys(PALS); setPal(ks[(ks.indexOf(palName)+1)%ks.length]); }
  else if(e.key==='f'||e.key==='F') (fs?exitFs():$('bFull').click());
  else if((e.key==='h'||e.key==='H')&&!fs){ clearTimeout(hideTimer); document.body.classList.toggle('quiet'); }
  else if(e.key==='s'||e.key==='S'){ const ks=Object.keys(STYLES); setStyle(ks[(ks.indexOf(style)+1)%ks.length]); }
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){ if(e.target.tagName==='SELECT'||e.target.type==='range') return; const ks=Object.keys(PALS), d=e.key==='ArrowUp'?-1:1; setPal(ks[(ks.indexOf(palName)+d+ks.length)%ks.length]); e.preventDefault(); }
  else if(e.key===' '&&kind==='file'&&e.target.tagName!=='BUTTON'){ e.preventDefault(); $('bPlay').click(); }
});

/* ---------- favourites ---------- */
let favs=[], favPos=-1;
try{ const fv=JSON.parse(localStorage.getItem('prism-favs')||'[]'); if(Array.isArray(fv)) favs=fv.filter(f=>f&&STYLES[f.s]&&typeof f.m==='string'&&['Ferrofluid','Picture 2D','Picture 3D','Model 3D','Lyrics'].indexOf(f.m)<0).slice(0,12); favs.forEach(f=>{ if(Array.isArray(f.x)) f.x=f.x.filter(n=>['Ferrofluid','Picture 2D','Picture 3D','Model 3D','Lyrics'].indexOf(n)<0); }); }catch(e){}
const curLook=()=>{ const o={s:style,m:MODES[mode]?MODES[mode][0]:'',p:palName}; if(extra.length) o.x=extra.slice(); return o; };
const sameLook=(a,b)=>a.s===b.s&&a.m===b.m&&(a.x||[]).join('|')===(b.x||[]).join('|')&&(!!STYLES[a.s].noPal||a.p===b.p);
function saveFavs(){ try{ localStorage.setItem('prism-favs',JSON.stringify(favs)); }catch(e){} }
function applyFav(f){
  if(!f||!STYLES[f.s]) return;
  setStyle(f.s,false);
  if(Object.prototype.hasOwnProperty.call(PALS,f.p)) setPal(f.p);
  const i=MODES.findIndex(m=>m[0]===f.m), xs=Array.isArray(f.x)?f.x.filter(n=>typeof n==='string').slice(0,2):[];
  extra.length=0; combine=xs.length>0||combine; xs.forEach(n=>extra.push(n)); $('bCombine').setAttribute('aria-pressed',String(combine));
  setMode(i<0?0:i);
}
function refreshFavs(){
  const c=curLook(); let act=-1;
  document.querySelectorAll('#favs button[data-f]').forEach(b=>{ const i=+b.dataset.f, on=!!favs[i]&&sameLook(favs[i],c); if(on) act=i; b.setAttribute('aria-pressed',String(on)); });
  $('bFavDel').hidden=act<0; $('bFavAdd').hidden=act>=0;
}
function renderFavs(){
  document.querySelectorAll('#favs button[data-f]').forEach(b=>b.remove());
  favs.forEach((f,i)=>{
    const b=document.createElement('button'); b.type='button'; b.dataset.f=i; b.textContent=STYLES[f.s].name+' / '+f.m;
    b.onclick=()=>{ favPos=i; applyFav(f); }; $('favs').appendChild(b);
  });
  refreshFavs();
}
$('bFavAdd').onclick=()=>{
  if(favs.length>=12) return say('Twelve favourites is the limit. Remove one first.');
  favs.push(curLook()); saveFavs(); renderFavs(); say('');
};
$('bFavDel').onclick=()=>{
  const c=curLook(); favs=favs.filter(f=>!sameLook(f,c)); saveFavs(); renderFavs();
  if(favs.length<2&&autoFavs){ autoFavs=false; autoLabels(); saveSet(); }
};

/* ---------- shows: ready-made runs of looks that sit well together. Auto steps through the chosen one ---------- */
const SHOWS=[
  {n:'Hi-fi night',l:[{s:'retro',m:'Scope',p:'Phosphor'},{s:'vfd',m:'Analyser'},{s:'retro',m:'Bars',p:'Amber'},{s:'meter',m:'Meters'},{s:'vinyl',m:'Grooves',p:'Sunset'},{s:'led',m:'Bars',p:'Ember'},{s:'retro',m:'X-Y',p:'Phosphor'}]},
  {n:'Neon club',l:[{s:'modern',m:'Tunnel',p:'Neon'},{s:'modern',m:'Bars',p:'Vapour',x:['Radial']},{s:'vector',m:'Wireframe',p:'Neon'},{s:'modern',m:'Kaleidoscope',p:'Vapour'},{s:'modern',m:'Mirror',p:'Neon',x:['Particles']},{s:'console',m:'Polygons',p:'Spectrum'},{s:'modern',m:'Disc 3D',p:'Spectrum'}]},
  {n:'Liquid',l:[{s:'modern',m:'Blob',p:'Ocean',x:['Orbs']},{s:'modern',m:'Contours',p:'Teal'},{s:'modern',m:'Ribbons',p:'Ice'},{s:'modern',m:'Blob',p:'Aurora',x:['Contours']}]},
  {n:'Geometry',l:[{s:'vector',m:'Wireframe',p:'Neon'},{s:'modern',m:'Lobes',p:'Spectrum',x:['Contours']},{s:'console',m:'Polygons',p:'Spectrum'},{s:'modern',m:'Disc 3D',p:'Spectrum'},{s:'modern',m:'Spikes',p:'Cobalt',x:['Radial']},{s:'modern',m:'Model 3D',p:'Neon'},{s:'vector',m:'Kaleidoscope',p:'Vapour'}]},
  {n:'Sunset',l:[{s:'vinyl',m:'Grooves',p:'Sunset'},{s:'modern',m:'Ribbons',p:'Sunset'},{s:'modern',m:'Mirror',p:'Dusk',x:['Blob']},{s:'modern',m:'Terrain',p:'Sunset'},{s:'retro',m:'Scope',p:'Amber'},{s:'modern',m:'Area',p:'Fire'}]},
  {n:'Print shop',l:[{s:'print',m:'Poster',p:'Riso'},{s:'print',m:'Dots',p:'Riso'},{s:'print',m:'Mirror',p:'Riso'},{s:'print',m:'Contours',p:'Riso'},{s:'print',m:'Spikes',p:'Riso',x:['Blob']},{s:'print',m:'Radial',p:'Riso'}]},
  {n:'Big layers',l:[{s:'modern',m:'Particles',p:'Neon',x:['Bars','Radial']},{s:'modern',m:'Lobes',p:'Candy',x:['Blob','Dots']},{s:'modern',m:'Scope',p:'Aurora',x:['Ribbons']},{s:'modern',m:'Spikes',p:'Rose',x:['Mirror']},{s:'led',m:'Radial',p:'Ember',x:['Bars']},{s:'modern',m:'Disc 3D',p:'Vapour',x:['Contours']}]}
];
let showIdx=-1, showPos=0;
function showUiKeys(){ document.querySelectorAll('#shows button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===showIdx))); }
function startShow(i){
  if(i===showIdx){ showIdx=-1; showUiKeys(); say('Show stopped.'); return; }
  showIdx=i; showPos=0; showUiKeys(); applyFav(SHOWS[i].l[0]);
  if(!auto) $('bAuto').click();                 /* a show needs Auto to move it along */
  lastSwitch=performance.now(); lastSwitchBeat=beatCount;
  say('Show: '+SHOWS[i].n+'. It moves on at the pace set under Beat and auto change. Press it again to stop.');
}
SHOWS.forEach((sh,i)=>{ const b=document.createElement('button'); b.type='button'; b.textContent=sh.n; b.setAttribute('aria-pressed','false'); b.onclick=()=>startShow(i); $('shows').appendChild(b); });
if(TEST){ window.__prismShows=SHOWS; window.__prismStep=()=>autoNext(); }

/* ---------- beat sensitivity, tempo and auto-change settings ---------- */
const AUTO_OPTS=[['8 beats',8,0],['16 beats',16,0],['32 beats',32,0],['20 seconds',0,20],['60 seconds',0,60],['drops',-1,0]];
let autoIdx=2, autoFavs=false, lastSwitchBeat=0, palTurn2=0;
function saveSet(){ try{ localStorage.setItem('prism-set',JSON.stringify({a:autoIdx,f:autoFavs,b:+$('beatSens').value})); }catch(e){} }
function autoLabels(){
  $('bAutoEvery').textContent=AUTO_OPTS[autoIdx][1]<0?'On drops and rises':'Every '+AUTO_OPTS[autoIdx][0];
  $('bAutoFrom').textContent=autoFavs?'From favourites':'From everything';
  $('bAutoFrom').setAttribute('aria-pressed',String(autoFavs));
}
function setBeatSens(v){ $('beatSens').value=Math.min(1,Math.max(-1,v)); beatSens=Math.pow(2,+$('beatSens').value); }
$('beatSens').oninput=e=>{ setBeatSens(+e.target.value); saveSet(); };
$('bAutoEvery').onclick=()=>{ autoIdx=(autoIdx+1)%AUTO_OPTS.length; autoLabels(); saveSet(); lastSwitch=performance.now(); lastSwitchBeat=beatCount; };
$('bAutoFrom').onclick=()=>{
  if(!autoFavs&&favs.length<2) return say('Save at least two favourites first, then Auto can cycle through them.');
  autoFavs=!autoFavs; autoLabels(); saveSet(); say('');
};
function autoNext(){
  if(showIdx>=0){ const L=SHOWS[showIdx].l; showPos=(showPos+1)%L.length; applyFav(L[showPos]); }
  else if(autoFavs&&favs.length>1){ favPos=(favPos+1)%favs.length; applyFav(favs[favPos]); }
  else{
    setMode(mode+1);
    if(++palTurn2%2===0&&!STYLES[style].noPal){ const ks=Object.keys(PALS); setPal(ks[(ks.indexOf(palName)+1)%ks.length]); }
  }
  lastSwitch=performance.now(); lastSwitchBeat=beatCount;
}
function autoDue(t){
  const o=AUTO_OPTS[autoIdx], el=t-lastSwitch;
  if(o[1]<0) return (secAt>lastSwitch&&el>4000)||el>90000;      /* on the song's big changes; a song with none still moves on after a minute and a half */
  return o[1]?((beatCount-lastSwitchBeat>=o[1]&&el>4000)||el>45000):el>o[2]*1000;
}
try{
  const st0=JSON.parse(localStorage.getItem('prism-set')||'{}');
  if(st0.a>=0&&st0.a<AUTO_OPTS.length) autoIdx=st0.a|0;
  autoFavs=!!st0.f&&favs.length>1;
  if(isFinite(st0.b)) setBeatSens(+st0.b);
}catch(e){}

/* ---------- input picker ---------- */
$('micDev').onchange=e=>{ micDevId=e.target.value; try{ localStorage.setItem('prism-micdev',micDevId); }catch(err){} useMic(); };
try{ if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange',()=>{ if(kind==='mic') listInputs(); }); }catch(e){}

/* ---------- record a clip ---------- */
let recChunks=[], recBlob=null, recTimer=null, recLeft=0, recDest=null, framed=false;
try{ framed=window.top!==window.self; }catch(e){ framed=true; }
function recLabel(){
  $('bRec').textContent=rec?'Stop '+recLeft:recBlob?'Save clip':'Record clip';
  $('bRec').setAttribute('aria-pressed',String(!!rec));
  $('bRecDel').hidden=!recBlob||!!rec;
}
function recMime(){
  const c=['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  return c.find(m=>{ try{ return MediaRecorder.isTypeSupported(m); }catch(e){ return false; } })||'';
}
function recStop(){
  clearInterval(recTimer);
  if(recDest){ try{ inp.disconnect(recDest); }catch(e){} recDest=null; }
  if(rec&&rec.state!=='inactive'){ try{ rec.stop(); }catch(e){ rec=null; recLabel(); } }
}
function recStart(){
  if(!window.MediaRecorder||!cv.captureStream) return say('Recording clips is not supported in this browser.');
  if(framed) return say('Clips cannot be saved from this view. Open the hosted page in Safari or Chrome to record.');
  recBlob=null; enterFs(); hint('Recording 15 seconds - tap the screen to stop early');
  setTimeout(()=>{
    try{
      const cs=cv.captureStream(30), mime=recMime();
      if(ac&&live&&inp){ try{ recDest=ac.createMediaStreamDestination(); inp.connect(recDest); recDest.stream.getAudioTracks().forEach(tr=>cs.addTrack(tr)); }catch(e){ recDest=null; } }
      const r=new MediaRecorder(cs,mime?{mimeType:mime,videoBitsPerSecond:6e6}:undefined);
      recChunks=[];
      r.ondataavailable=e=>{ if(e.data&&e.data.size) recChunks.push(e.data); };
      r.onstop=()=>{
        const type=(r.mimeType||mime||'video/webm').split(';')[0];
        recBlob=recChunks.length?new Blob(recChunks,{type:type}):null; recChunks=[];
        if(rec===r) rec=null;
        const wasFs=fs&&!locked;
        recLabel();
        if(wasFs) exitFs();
        say(recBlob?'Clip ready - press Save clip.':'The clip came out empty. Try again.');
      };
      r.onerror=()=>{ recStop(); };
      rec=r; r.start();
      recLeft=15; recLabel();
      recTimer=setInterval(()=>{ recLeft--; recLabel(); if(recLeft<=0) recStop(); },1000);
    }catch(e){ rec=null; recLabel(); if(fs&&!locked) exitFs(); say('Recording could not start in this browser.'); }
  },400);
}
function recSave(){
  if(!recBlob) return;
  const ext=recBlob.type.indexOf('mp4')>=0?'mp4':'webm';
  let file=null; try{ file=new File([recBlob],'prism-clip.'+ext,{type:recBlob.type}); }catch(e){}
  const done=()=>{ recBlob=null; recLabel(); say(''); };
  const dl=()=>{
    try{ const a=document.createElement('a'); a.href=URL.createObjectURL(recBlob); a.download='prism-clip.'+ext; document.body.appendChild(a); a.click(); a.remove(); done(); }
    catch(e){ say('Saving is blocked in this view. Use the hosted page in Safari.'); }
  };
  try{
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
      navigator.share({files:[file]}).then(done).catch(e=>{ if(!e||e.name!=='AbortError') dl(); });
      return;
    }
  }catch(e){}
  dl();
}
$('bRec').onclick=()=>{ if(rec) recStop(); else if(recBlob) recSave(); else recStart(); };
$('bRecDel').onclick=()=>{ recBlob=null; recLabel(); say(''); };

/* ---------- key and fader clicks ---------- */
let uiAc=null, uiNoise=null, clicksOn=true, uiDown=null;
try{ clicksOn=localStorage.getItem('prism-clicks')!=='0'; }catch(e){}
function uiCtx(){
  const c=ac||uiAc||(uiAc=new (window.AudioContext||window.webkitAudioContext)());
  if(c.state!=='running'){ const pr=c.resume(); if(pr&&pr.catch) pr.catch(()=>{}); }
  return c;
}
/* each sound is a short burst of filtered noise (the contact) with, for a key going down, a low thud (the body) */
const UI_SND={down:[2500,0.55,0.02,165,0.5],up:[3900,0.3,0.012,0,0],tick:[5400,0.2,0.007,0,0]};
function uiClick(name,tune){
  if(!clicksOn) return;
  try{
    const c=uiCtx(), t=c.currentTime+0.001, P=UI_SND[name];
    if(!uiNoise||uiNoise.sampleRate!==c.sampleRate){
      uiNoise=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*0.06)),c.sampleRate);
      const d=uiNoise.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    const n=c.createBufferSource(), f=c.createBiquadFilter(), v=c.createGain();
    n.buffer=uiNoise; f.type='bandpass'; f.frequency.value=P[0]*(tune||1); f.Q.value=1.4;
    v.gain.setValueAtTime(P[1]*0.6,t); v.gain.exponentialRampToValueAtTime(0.0001,t+P[2]);
    n.connect(f); f.connect(v); v.connect(c.destination); n.start(t); n.stop(t+P[2]+0.02);
    if(P[3]){
      const o=c.createOscillator(), g2=c.createGain();
      o.type='sine'; o.frequency.setValueAtTime(P[3],t); o.frequency.exponentialRampToValueAtTime(P[3]*0.5,t+0.04);
      g2.gain.setValueAtTime(P[4]*0.6,t); g2.gain.exponentialRampToValueAtTime(0.0001,t+0.045);
      o.connect(g2); g2.connect(c.destination); o.start(t); o.stop(t+0.06);
    }
  }catch(e){}
}
document.addEventListener('pointerdown',e=>{ const b=e.target&&e.target.closest?e.target.closest('button'):null; uiDown=b; if(b) uiClick('down'); },true);
document.addEventListener('pointerup',()=>{ if(uiDown){ uiDown=null; uiClick('up'); } },true);
document.addEventListener('pointercancel',()=>{ uiDown=null; },true);
/* keys pressed from a keyboard click too */
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.tagName==='BUTTON'&&!e.repeat) uiClick('down'); },true);
/* faders tick each time they drop into the next stop, a little higher in pitch towards the top */
document.querySelectorAll('.fader').forEach(el=>{
  let last=el.value;
  el.addEventListener('input',()=>{ if(el.value!==last){ last=el.value; uiClick('tick',0.85+0.4*(el.value-el.min)/(el.max-el.min)); } });
});
$('micDev').addEventListener('change',()=>uiClick('tick'));
$('bClicks').setAttribute('aria-pressed',String(clicksOn));
$('bClicks').onclick=e=>{
  clicksOn=!clicksOn; e.currentTarget.setAttribute('aria-pressed',String(clicksOn));
  try{ localStorage.setItem('prism-clicks',clicksOn?'1':'0'); }catch(err){}
};

/* ---------- options that belong to particular display modes ---------- */
function modeUi(){
  const nm=MODES[mode]?MODES[mode][0]:'', tr=nm==='Scope'||nm==='X-Y';
  $('optGrp').hidden=!tr;
  $('bSmooth').setAttribute('aria-pressed',String(smoothTrace));
  const solo=!!(MODES[mode]&&MODES[mode][2]), bc=$('bCombine');      /* modes that fill the screen their own way cannot be layered */
  bc.disabled=solo; bc.title=solo?nm+' fills the screen its own way, so it cannot be combined. Choose another display mode to layer.':HELP.bCombine;
}
