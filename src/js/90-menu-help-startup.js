/* ---------- collapsible menu ---------- */
let folds={};
try{ const fo=JSON.parse(localStorage.getItem('prism-folds')||'{}'); if(fo&&typeof fo==='object') folds=fo; }catch(e){}
try{ if(!('beat' in folds)&&localStorage.getItem('prism-fold')==='1') folds.beat=true; }catch(e){}
function setFold(btn,open){
  btn.setAttribute('aria-expanded',String(open));
  const body=$(btn.getAttribute('aria-controls')); if(body) body.hidden=!open;
}
document.querySelectorAll('.fold').forEach(btn=>{
  const k=btn.dataset.fold;
  if(k in folds) setFold(btn,!!folds[k]);
  btn.onclick=()=>{
    const open=btn.getAttribute('aria-expanded')!=='true';
    setFold(btn,open); folds[k]=open;
    try{ localStorage.setItem('prism-folds',JSON.stringify(folds)); }catch(e){}
  };
});

/* ---------- hold a key for five seconds to read what it does ---------- */
const HELP={
  bFile:'Opens your files so you can pick music saved on this device. The visuals then follow that music.',
  bMic:'Listens through the microphone, or a connected line-in, and draws whatever it hears.',
  bTab:'On a computer, shares the sound from another browser tab so the visuals follow it.',
  bDemo:'Plays a built-in beat so you can try the visuals without any music. Press again to stop.',
  bDemoPrev:'Switches to the previous built-in beat.',
  bDemoNext:'Switches to the next built-in beat.',
  bPrev:'Goes back to the previous track you chose.',
  bPlay:'Pauses the track, or starts it again.',
  bNext:'Skips to the next track you chose.',
  bMicAuto:'Turns quiet sound up automatically so the visuals stay lively. Switch it off to set the level yourself with the slider.',
  bFavAdd:'Saves the screen style, display mode and colour you are looking at, so you can come back to it with one tap.',
  bFavDel:'Removes the look you are on from your favourites.',
  bFoldFav:'Shows or hides your saved favourite looks.',
  bFoldSet:'Shows or hides the settings: gain, beat sensitivity, how auto change behaves, the mini player, clip recording, the grid and key clicks.',
  bFoldHelp:'Shows or hides a short guide and the keyboard shortcuts.',
  bAutoEvery:'Sets how often Auto switches to a new look. Each press moves to the next choice. The last choice waits for the big moments in the song, such as a drop or a breakdown.',
  bFoldShow:'Opens the ready-made shows. Each is a run of looks that suit each other. Press one and Auto steps through it; press it again to stop.',
  bAutoFrom:'Chooses whether Auto picks from every look or only from your favourites.',
  bAuto:'When lit, the look changes by itself as the music plays. How often, and what it picks from, is under Settings.',
  bGrid:'Shows or hides the measuring grid on the Retro screen.',
  bPip:'Pops the visuals out into a small floating window that stays on top of other apps.',
  bFull:'Hides all the controls so the visuals fill the screen. Tap the screen to bring them back.',
  bLock:'Freezes the current look and hides the controls. Taps are ignored until you hold the screen for two seconds.',
  bRec:'Records up to 15 seconds of the visuals as a video you can save or share.',
  bRecDel:'Throws away the clip you just recorded.',
  bSmooth:'Switches the Scope and X-Y traces between the raw, jagged signal and a soft, flowing line.',
  bPic:'Lets you choose a picture from this device. The Picture modes then bend and reshape it in time with the music.',
  bPicReset:'Goes back to the built-in picture.',
  bCombine:'Lets you layer up to three display modes on the screen at once. While it is on, each display mode key adds or removes a layer instead of replacing the picture.',
  bSp:'Links Prism to your Spotify account so it can show the track that is playing, put its cover on the record and move the tonearm with the song. It cannot hear Spotify, so keep the microphone on.',
  bMdl:'Lets you choose a 3D model from this device. It must be a single .glb file. The model then spins, swells and twists in time with the music.',
  bMdlReset:'Goes back to the built-in 3D shape.',
  bClicks:'Turns the clicking sounds of the keys and sliders on or off.'
};
let tipTimer=null, tipFor=null, tipShown=null;
function tipHide(){ clearTimeout(tipTimer); tipTimer=null; tipFor=null; $('tip').hidden=true; }
/* with a mouse, resting the pointer on a control explains it */
Object.keys(HELP).forEach(id=>{ const el=$(id); if(el) el.title=HELP[id]; });
[['bFull','F'],['bAuto',''],['bPlay','Space']].forEach(([id,k])=>{ const el=$(id); if(el&&k&&el.title) el.title+=' Shortcut: '+k+'.'; });
$('styles').title='Shortcut: S for the next style.'; $('modes').title='Shortcut: left and right arrows.'; $('pals').title='Shortcut: up and down arrows, or C.';
$('screen').title='';
function tipShow(btn){
  const tip=$('tip'), r=btn.getBoundingClientRect();
  tip.textContent=HELP[btn.id]; tip.hidden=false; tipShown=btn; clearTimeout(hideTimer);
  const tw=tip.offsetWidth, th=tip.offsetHeight, vw=document.documentElement.clientWidth;
  /* sit well above the key so a finger resting on it does not cover the words */
  let top=r.top-th-34; if(top<8) top=Math.min(8,r.bottom+34);
  tip.style.left=Math.max(8,Math.min(vw-tw-8,r.left+r.width/2-tw/2))+'px';
  tip.style.top=Math.max(8,top)+'px';
}
document.addEventListener('pointerdown',e=>{
  const btn=e.target&&e.target.closest?e.target.closest('button'):null;
  tipHide(); tipShown=null;
  if(!btn||!HELP[btn.id]) return;
  tipFor=btn; tipTimer=setTimeout(()=>{ if(tipFor===btn) tipShow(btn); },5000);
},true);
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,()=>{ const was=!$('tip').hidden; tipHide(); if(was) showUI(); },true));
document.addEventListener('pointermove',e=>{
  if(!tipFor) return;
  const r=tipFor.getBoundingClientRect();
  if(e.clientX<r.left-12||e.clientX>r.right+12||e.clientY<r.top-12||e.clientY>r.bottom+12){ const was=!$('tip').hidden; tipHide(); if(was) showUI(); }
},true);
/* letting go after reading the pop-up must not also press the key */
document.addEventListener('click',e=>{
  if(tipShown&&e.target&&e.target.closest&&e.target.closest('button')===tipShown){ e.stopImmediatePropagation(); e.preventDefault(); }
  tipShown=null;
},true);
document.addEventListener('contextmenu',e=>{ if(e.target&&e.target.closest&&e.target.closest('button')) e.preventDefault(); });

function setStyle(name,preset){
  if(!STYLES[name]) name='retro';
  const cur=MODES[mode]&&MODES[mode][0], st=STYLES[name];
  style=name; document.body.dataset.style=name;
  BGC=st.bg; BGH='rgb('+st.bg+')'; MONO=!!st.mono;
  for(const k in BUF){ BUF[k].c.width=BUF[k].c.height=1; BUF[k].fresh=true; BUF[k].key=''; }
  MODES=(st.sig?[st.sig]:[]).concat(GENERIC); buildModes();
  $('bGrid').hidden=name!=='retro'; $('palGrp').hidden=!!st.noPal;
  document.querySelectorAll('#styles button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===name)));
  if(preset&&st.pal) setPal(st.pal);
  setMode(Math.max(0,MODES.findIndex(m=>m[0]===(preset?st.mode:cur))));
  try{ localStorage.setItem('prism-style',name); }catch(e){}
}
Object.keys(STYLES).forEach(k=>{
  const b=document.createElement('button'); b.type='button'; b.dataset.k=k; b.textContent=STYLES[k].name;
  b.onclick=()=>setStyle(k,true); $('styles').appendChild(b);
});
setPal('Phosphor'); mark();
let savedStyle='retro';
try{ savedStyle=localStorage.getItem('prism-style')||'retro'; }catch(e){}
setStyle(savedStyle,true);
renderFavs(); autoLabels(); recLabel();
/* put back the look that was on screen last time: style, display mode, layers and colour */
try{ const L=JSON.parse(localStorage.getItem('prism-look')||'null'); if(L&&STYLES[L.s]&&typeof L.m==='string'){ applyFav(L); if(L.c&&!combine){ combine=true; $('bCombine').setAttribute('aria-pressed','true'); } } }catch(e){}
lookReady=true; modeUi();
/* typefaces: use the copies that ship with the page; fall back to the web copies only if they are missing */
function webFonts(){
  if(document.getElementById('webfonts')) return;
  const l=document.createElement('link'); l.id='webfonts'; l.rel='stylesheet';
  l.href='https://fonts.googleapis.com/css2?family=Michroma&family=Share+Tech+Mono&display=swap'; document.head.appendChild(l);
}
try{
  if(document.fonts&&document.fonts.load) Promise.all([document.fonts.load('12px "Michroma"'),document.fonts.load('12px "Share Tech Mono"')]).then(r=>{ if(!r[0].length||!r[1].length) webFonts(); }).catch(webFonts);
  else webFonts();
}catch(e){ webFonts(); }
/* offline support, on the hosted page only */
try{ if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&/(github\.io|^localhost)$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(()=>{}); }catch(e){}
requestAnimationFrame(frame);
})();
