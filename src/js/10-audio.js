/* ---------- audio ---------- */
const FFT=2048;
let ac=null, an=null, outGain=null, srcNode=null, stream=null, elSrc=null, sr=44100;
let freq=new Uint8Array(FFT/2), wave=new Uint8Array(FFT).fill(128);
let live=false, kind='idle', gain=1;
let micGain=null, micSens=1, micAuto=true;
let anF=null, anB=null; const freqF=new Uint8Array(FFT/2), waveB=[0,1,2].map(()=>new Uint8Array(FFT).fill(128)), pkB=[0.05,0.05,0.05];
let inp=null, anL=null, anR=null, rmsL=0, rmsR=0, stereo=false, stAmt=0, frameNo=0, liveSince=0;
const waveL=new Uint8Array(1024).fill(128), waveR=new Uint8Array(1024).fill(128);
const audio=new Audio(); audio.preload='auto';
let playlist=[], trackIdx=0;

function say(m){ $('msg').textContent=m||''; if(m){ showUI.force=true; showUI(); showUI.force=false; } else showUI(); }
function setNow(m){ $('now').textContent=m; }
let beatSens=1, bpm=0; const beatTimes=[];
/* tempo: find the beat length that the gaps between detected hits fit best, counting whole beats most, then halves, then quarters */
function estBpm(){
  const n=beatTimes.length; if(n<6) return 0;
  let best=0, bs=0;
  for(let c=70;c<=180;c++){
    const p=60000/c; let sc=0;
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){
      const d=beatTimes[j]-beatTimes[i]; if(d>p*8.5) break;
      for(let k=0;k<3;k++){
        const q=p/(1<<k), r=d%q, e=Math.min(r,q-r), tol=Math.min(22,q*0.13);
        if(e<tol*1.6){ sc+=(k===0?1:k===1?0.55:0.25)*Math.exp(-(e/tol)*(e/tol)); break; }
      }
    }
    if(c<85||c>165) sc*=0.93;
    if(sc>bs){ bs=sc; best=c; }
  }
  return best;
}
function mark(){
  const map={file:'bFile',mic:'bMic',tab:'bTab',demo:'bDemo'};
  for(const k in map) $(map[k]).setAttribute('aria-pressed', String(kind===k));
  $('transport').hidden = kind!=='file';
  $('micGrp').hidden = kind!=='mic';
  $('demoGrp').hidden = kind!=='demo';
  liveSince=performance.now();
  spin();
}
function spin(){ wake(); }
function ensureCtx(){
  if(!ac){
    const AC=window.AudioContext||window.webkitAudioContext;
    ac=new AC(); sr=ac.sampleRate;
    an=ac.createAnalyser(); an.fftSize=FFT; an.smoothingTimeConstant=0.6; an.minDecibels=-95; an.maxDecibels=-8;
    outGain=ac.createGain(); an.connect(outGain); outGain.connect(ac.destination);
    inp=ac.createGain(); inp.channelCount=2; inp.channelCountMode='explicit'; inp.connect(an);
    try{
      anF=ac.createAnalyser(); anF.fftSize=FFT; anF.smoothingTimeConstant=0; anF.minDecibels=-95; anF.maxDecibels=-8; inp.connect(anF);
      const chain=(specs)=>{ let node=inp; for(const [type,hz] of specs){ const f=ac.createBiquadFilter(); f.type=type; f.frequency.value=hz; f.Q.value=0.707; node.connect(f); node=f; } const a=ac.createAnalyser(); a.fftSize=FFT; node.connect(a); return a; };
      anB=[chain([['lowpass',170],['lowpass',170]]),chain([['highpass',260],['lowpass',2600]]),chain([['highpass',4000],['highpass',4000]])];
    }catch(e){ anF=null; anB=null; }
    try{
      const sp2=ac.createChannelSplitter(2); inp.connect(sp2);
      anL=ac.createAnalyser(); anR=ac.createAnalyser(); anL.fftSize=anR.fftSize=1024;
      sp2.connect(anL,0); sp2.connect(anR,1);
    }catch(e){ anL=anR=null; }
    /* audio-driven clock: keeps frames coming when the page is in the background (mini player) */
    try{
      clockNode=new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},33)'],{type:'text/javascript'})));
      clockNode.onmessage=()=>{ if(document.hidden) tick(performance.now()); };
    }catch(e){
      try{                                   /* older browsers: the audio engine itself keeps time */
        clockNode=ac.createScriptProcessor(1024,1,1);
        const z=ac.createGain(); z.gain.value=0;
        an.connect(clockNode); clockNode.connect(z); z.connect(ac.destination);
        clockNode.onaudioprocess=()=>{ if(document.hidden) tick(performance.now()); };
      }catch(e2){}
    }
  }
  if(ac.state!=='running') ac.resume().catch(()=>{});
  primePip(); keepAwake();
}
let clockNode=null, wl=null;
async function keepAwake(){
  try{
    if(navigator.wakeLock&&!wl){ wl=await navigator.wakeLock.request('screen'); wl.addEventListener('release',()=>{wl=null;}); }
  }catch(e){}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) return;
  if(ac&&ac.state!=='running') ac.resume().catch(()=>{});
  if(live||fs) keepAwake();
});

/* ---------- mini player (Picture in Picture) ---------- */
const pv=$('pip'); let pipPrimed=false;
const pc=document.createElement('canvas'); pc.width=PW; pc.height=PH; pc.id='pipfeed'; pc.setAttribute('aria-hidden','true');
const pcx=pc.getContext('2d'); pcx.fillStyle='#000'; pcx.fillRect(0,0,PW,PH); $('screen').appendChild(pc);
function primePip(){
  if(!cv.captureStream) return;
  try{
    if(!pipPrimed){ pv.srcObject=pc.captureStream(30); pipPrimed=true; }
    if(pv.paused){ const p=pv.play(); if(p&&p.catch) p.catch(()=>{}); }
  }catch(e){}
}
function wkPip(){ try{ return !!(pv.webkitSupportsPresentationMode&&pv.webkitSupportsPresentationMode('picture-in-picture')); }catch(e){ return false; } }
function pipState(on){
  if(pipOn===on) return;
  pipOn=on; $('bPip').setAttribute('aria-pressed',String(on));
  document.body.classList.toggle('pipfix',on); resize();
}
function pipInfo(extra){
  let wk='none';
  try{ if(pv.webkitSupportsPresentationMode) wk=String(pv.webkitSupportsPresentationMode('picture-in-picture')); }catch(e){ wk='error'; }
  return 'capture='+(cv.captureStream?'yes':'no')+', webkit='+wk+', standard='+(pv.requestPictureInPicture?(document.pictureInPictureEnabled?'yes':'disabled'):'no')
    +', ready='+pv.readyState+', size='+pv.videoWidth+'x'+pv.videoHeight+', paused='+pv.paused+(extra?', error='+extra:'');
}
function togglePip(){
  if(pipOn){
    try{ if(document.pictureInPictureElement) document.exitPictureInPicture(); else if(pv.webkitSetPresentationMode) pv.webkitSetPresentationMode('inline'); }catch(e){}
    pipState(false); return;
  }
  if(!cv.captureStream) return say('Mini player is not available here. Details: '+pipInfo());
  primePip();
  let errTxt='';
  /* ask both ways inside the tap: whichever the browser supports will open the window */
  if(pv.requestPictureInPicture){
    try{ const pr=pv.requestPictureInPicture(); if(pr&&pr.catch) pr.catch(e=>{ errTxt=String(e&&e.name||e); }); }catch(e){ errTxt=String(e&&e.name||e); }
  }
  try{ if(wkPip()) pv.webkitSetPresentationMode('picture-in-picture'); }catch(e){ if(!errTxt) errTxt=String(e&&e.name||e); }
  say('');
  setTimeout(()=>{ if(!pipOn) say('Mini player could not open. Details: '+pipInfo(errTxt)); },1500);
}
pv.addEventListener('webkitpresentationmodechanged',()=>pipState(pv.webkitPresentationMode==='picture-in-picture'));
pv.addEventListener('enterpictureinpicture',()=>pipState(true));
pv.addEventListener('leavepictureinpicture',()=>pipState(false));
pv.addEventListener('pause',()=>{ if(pipOn) primePip(); });
/* another app taking over the audio can suspend the context and pause the mini player: keep trying to bring both back */
function recover(){
  if(!live) return;
  try{ if(ac&&ac.state!=='running') ac.resume().catch(()=>{}); }catch(e){}
  if(pipOn&&pv.paused) primePip();
}
setInterval(recover,1500);
try{ if(navigator.audioSession) navigator.audioSession.addEventListener('statechange',()=>{ if(navigator.audioSession.state==='active') recover(); }); }catch(e){}
function disconnect(){
  stopDemo();
  if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
  if(srcNode){ try{srcNode.disconnect();}catch(e){} srcNode=null; }
  if(micGain){ try{micGain.disconnect();}catch(e){} micGain=null; }
  decStop(); sessionType('auto');
  audio.pause();
  live=false; kind='idle';
}
function goIdle(text){ disconnect(); mark(); setNow(text||'Choose Files, Mic or Tab audio to begin, or press Demo to try it'); }

/* ---------- track tags: title, artist and cover art from MP3, M4A and FLAC files ---------- */
function txt(bytes,enc){ try{ return new TextDecoder(enc).decode(bytes).split('\0')[0].trim(); }catch(e){ return ''; } }
const fourcc=(dv,o)=>String.fromCharCode(dv.getUint8(o),dv.getUint8(o+1),dv.getUint8(o+2),dv.getUint8(o+3));
function id3txt(b){
  if(b.length<2) return '';
  const e=b[0];
  if(e===1) return txt(b.subarray(1),b[1]===0xFE&&b[2]===0xFF?'utf-16be':'utf-16le');
  return txt(b.subarray(1),e===2?'utf-16be':e===3?'utf-8':'iso-8859-1');
}
function id3pic(b,v22){
  const enc=b[0]; let p=1, mime;
  if(v22){ mime=String.fromCharCode(b[1],b[2],b[3])==='PNG'?'image/png':'image/jpeg'; p=4; }
  else{ let e=p; while(e<b.length&&b[e]) e++; mime=String.fromCharCode.apply(null,b.subarray(p,e))||'image/jpeg'; p=e+1; }
  p++;
  if(enc===1||enc===2){ while(p+1<b.length&&(b[p]||b[p+1])) p+=2; p+=2; } else { while(p<b.length&&b[p]) p++; p++; }
  if(p>=b.length) return null;
  if(mime.indexOf('/')<0) mime='image/'+mime.toLowerCase();
  return new Blob([b.subarray(p)],{type:mime});
}
async function id3(f,h){
  const ver=h[3], out={}, ss=(d,o)=>(d[o]&127)<<21|(d[o+1]&127)<<14|(d[o+2]&127)<<7|(d[o+3]&127), be=(d,o)=>((d[o]<<24)|(d[o+1]<<16)|(d[o+2]<<8)|d[o+3])>>>0;
  if(ver<2||ver>4) return out;
  let d=new Uint8Array(await f.slice(10,10+Math.min(ss(h,6),12e6)).arrayBuffer());
  if((h[5]&0x80)&&ver<4){ const o=new Uint8Array(d.length); let n=0; for(let i=0;i<d.length;i++){ o[n++]=d[i]; if(d[i]===0xFF&&d[i+1]===0) i++; } d=o.subarray(0,n); }
  let p=0;
  if((h[5]&0x40)&&ver>2) p=ver===4?ss(d,0):be(d,0)+4;
  const idLen=ver===2?3:4, hdr=ver===2?6:10;
  while(p+hdr<=d.length){
    const id=String.fromCharCode.apply(null,d.subarray(p,p+idLen));
    if(!/^[A-Z0-9]+$/.test(id)) break;
    const sz=ver===2?(d[p+3]<<16|d[p+4]<<8|d[p+5]):ver===4?ss(d,p+4):be(d,p+4);
    if(sz<=0||p+hdr+sz>d.length+1) break;
    const body=d.subarray(p+hdr,p+hdr+sz); p+=hdr+sz;
    if(id==='TIT2'||id==='TT2') out.title=id3txt(body);
    else if(id==='TPE1'||id==='TP1') out.artist=id3txt(body);
    else if((id==='APIC'||id==='PIC')&&!out.pic) out.pic=id3pic(body,ver===2);
  }
  return out;
}
async function flacTags(f){
  const out={}; let pos=4;
  for(let n=0;n<40;n++){
    const h=new Uint8Array(await f.slice(pos,pos+4).arrayBuffer()); if(h.length<4) break;
    const last=h[0]&0x80, type=h[0]&0x7f, len=h[1]<<16|h[2]<<8|h[3];
    if(type===4||type===6){
      const b=new Uint8Array(await f.slice(pos+4,pos+4+Math.min(len,12e6)).arrayBuffer()), dv=new DataView(b.buffer);
      if(type===4){
        let p=4+dv.getUint32(0,true); const cnt=dv.getUint32(p,true); p+=4;
        for(let i=0;i<cnt&&p+4<=b.length;i++){
          const l=dv.getUint32(p,true); p+=4; const s=txt(b.subarray(p,p+l),'utf-8'); p+=l;
          const eq=s.indexOf('='), k=s.slice(0,eq).toUpperCase(), v=s.slice(eq+1);
          if(k==='TITLE') out.title=v; else if(k==='ARTIST') out.artist=v;
        }
      }else if(!out.pic){
        let p=4; const ml=dv.getUint32(p); p+=4; const mime=txt(b.subarray(p,p+ml),'utf-8'); p+=ml;
        const dl=dv.getUint32(p); p+=4+dl+16; const pl=dv.getUint32(p); p+=4;
        out.pic=new Blob([b.subarray(p,p+pl)],{type:mime||'image/jpeg'});
      }
    }
    pos+=4+len; if(last) break;
  }
  return out;
}
async function mp4Tags(f){
  const out={}; let pos=0, moov=null;
  for(let n=0;n<200&&pos<f.size;n++){
    const h=new DataView(await f.slice(pos,pos+16).arrayBuffer()); if(h.byteLength<8) break;
    let size=h.getUint32(0), hd=8; const type=fourcc(h,4);
    if(size===1&&h.byteLength>=16){ size=h.getUint32(8)*4294967296+h.getUint32(12); hd=16; }
    if(size===0) size=f.size-pos;
    if(size<8) break;
    if(type==='moov'){ moov=new Uint8Array(await f.slice(pos+hd,pos+Math.min(size,16e6)).arrayBuffer()); break; }
    pos+=size;
  }
  if(!moov) return out;
  const dv=new DataView(moov.buffer,moov.byteOffset,moov.byteLength);
  const find=(s,e,name)=>{ let p=s; while(p+8<=e){ const sz=dv.getUint32(p); if(sz<8) break; if(fourcc(dv,p+4)===name) return [p+8,Math.min(e,p+sz)]; p+=sz; } return null; };
  let r=find(0,moov.length,'udta'); if(!r) return out;
  r=find(r[0],r[1],'meta'); if(!r) return out;
  r=find(r[0]+4,r[1],'ilst'); if(!r) return out;
  let p=r[0];
  while(p+8<=r[1]){
    const sz=dv.getUint32(p), t=fourcc(dv,p+4); if(sz<8) break;
    const d=find(p+8,Math.min(r[1],p+sz),'data');
    if(d&&d[1]-d[0]>8){
      const body=moov.subarray(d[0]+8,d[1]);
      if(t==='©nam') out.title=txt(body,'utf-8');
      else if(t==='©ART') out.artist=txt(body,'utf-8');
      else if(t==='covr'&&!out.pic) out.pic=new Blob([body],{type:dv.getUint32(d[0])===14?'image/png':'image/jpeg'});
    }
    p+=sz;
  }
  return out;
}
async function readTags(f){
  const h=new Uint8Array(await f.slice(0,12).arrayBuffer());
  if(h.length<12) return {};
  if(h[0]===0x49&&h[1]===0x44&&h[2]===0x33) return id3(f,h);
  if(h[0]===0x66&&h[1]===0x4C&&h[2]===0x61&&h[3]===0x43) return flacTags(f);
  if(h[4]===0x66&&h[5]===0x74&&h[6]===0x79&&h[7]===0x70) return mp4Tags(f);
  return {};
}
function showTrack(){
  const item=playlist[trackIdx]; if(!item) return;
  const m=item.meta||{}, name=m.title?(m.title+(m.artist?' - '+m.artist:'')):item.name;
  setNow(name+(playlist.length>1?'  ('+(trackIdx+1)+' of '+playlist.length+')':''));
  try{
    if('mediaSession' in navigator&&window.MediaMetadata)
      navigator.mediaSession.metadata=new MediaMetadata({title:m.title||item.name,artist:m.artist||'',album:'Prism',artwork:item.art?[{src:item.art}]:[]});
  }catch(e){}
}
function loadTags(item){
  readTags(item.file).then(m=>{
    item.meta=m||{};
    if(m&&m.pic){ item.art=URL.createObjectURL(m.pic); const im=new Image(); im.onload=()=>{ item.img=im; }; im.src=item.art; }
    if(kind==='file'&&playlist[trackIdx]===item) showTrack();
  }).catch(()=>{});
}
try{
  if('mediaSession' in navigator){
    const ms=navigator.mediaSession, on=(a,fn)=>{ try{ ms.setActionHandler(a,fn); }catch(e){} };
    on('play',()=>{ if(kind==='file'&&trackPaused()) $('bPlay').click(); });
    on('pause',()=>{ if(kind==='file'&&!trackPaused()) $('bPlay').click(); });
    on('nexttrack',()=>{ if(kind==='file') playTrack(trackIdx+1); });
    on('previoustrack',()=>{ if(kind==='file') playTrack(trackIdx-1); });
  }
}catch(e){}

const MIME={mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',aac:'audio/aac',wav:'audio/wav',flac:'audio/flac',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',aif:'audio/aiff',aiff:'audio/aiff',caf:'audio/x-caf'};
const extOf=n=>(String(n).split('.').pop()||'').toLowerCase();
const isAudioFile=f=>(f.type||'').startsWith('audio/')||!!MIME[extOf(f.name)];
function sessionType(v){ try{ if(navigator.audioSession) navigator.audioSession.type=v; }catch(e){} }
/* a first tap unlocks the audio element, so a track chosen afterwards can start without another tap */
let unlocked=false, silentSrc='';
function unlockAudio(){
  if(unlocked||kind==='file') return;
  try{
    if(!silentSrc){
      const n=800, ab=new ArrayBuffer(44+n), dv=new DataView(ab), w=(o,t)=>{ for(let i=0;i<t.length;i++) dv.setUint8(o+i,t.charCodeAt(i)); };
      w(0,'RIFF'); dv.setUint32(4,36+n,true); w(8,'WAVEfmt '); dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,1,true);
      dv.setUint32(24,8000,true); dv.setUint32(28,8000,true); dv.setUint16(32,1,true); dv.setUint16(34,8,true); w(36,'data'); dv.setUint32(40,n,true);
      for(let i=0;i<n;i++) dv.setUint8(44+i,128);
      silentSrc=URL.createObjectURL(new Blob([ab],{type:'audio/wav'}));
    }
    audio.src=silentSrc;
    const pr=audio.play();
    if(pr&&pr.then) pr.then(()=>{ unlocked=true; if(kind!=='file') audio.pause(); }).catch(()=>{});
  }catch(e){}
}
function useFiles(files){
  files=[...files].filter(isAudioFile);
  if(!files.length) return say('No audio files were chosen. MP3, M4A, AAC, WAV and FLAC files work.');
  try{ ensureCtx(); }catch(e){ return say('This browser cannot start audio.'); }
  disconnect();
  playlist.forEach(p=>{ URL.revokeObjectURL(p.url); if(p.art) URL.revokeObjectURL(p.art); });
  playlist=files.map(f=>{
    const ty=f.type||MIME[extOf(f.name)]||'', blob=f.type||!ty?f:new Blob([f],{type:ty});
    return {name:String(f.name).replace(/\.[^.]+$/,''),url:URL.createObjectURL(blob),file:f,tried:false};
  });
  playlist.forEach(loadTags);
  if(!elSrc){ elSrc=ac.createMediaElementSource(audio); elSrc.connect(inp); }
  sessionType('playback');
  outGain.gain.value=1; kind='file'; live=true; mark(); say('');
  playTrack(0);
}
/* fallback player: decodes the whole file and plays it straight through the audio graph */
let dec=null;
function decStop(){
  if(!dec) return;
  const n=dec.src; dec.playing=false; dec.src=null; dec=null;
  if(n){ n.onended=null; try{n.stop();}catch(e){} try{n.disconnect();}catch(e){} }
}
function decPlay(){
  if(!dec||dec.playing) return;
  const d=dec, n=ac.createBufferSource(); n.buffer=d.buf; n.connect(inp);
  n.onended=()=>{ if(dec===d&&d.src===n&&d.playing){ decStop(); playTrack(trackIdx+1); } };
  d.src=n; d.startedAt=ac.currentTime; n.start(0,Math.min(d.offset,Math.max(0,d.buf.duration-0.05))); d.playing=true;
  $('bPlay').textContent='Pause'; spin();
}
function decPause(){
  if(!dec||!dec.playing) return;
  const n=dec.src; dec.offset+=ac.currentTime-dec.startedAt; dec.playing=false; dec.src=null;
  if(n){ n.onended=null; try{n.stop();}catch(e){} try{n.disconnect();}catch(e){} }
  $('bPlay').textContent='Play'; spin();
}
async function decodeFallback(){
  const item=playlist[trackIdx];
  const fail=()=>say('That file could not be played. MP3, M4A, AAC, WAV and FLAC files work; protected Apple Music or Spotify downloads do not.');
  if(!item||item.bad) return fail();
  try{
    audio.pause();
    const ab=await item.file.arrayBuffer();
    const buf=await new Promise((res,rej)=>{ const pr=ac.decodeAudioData(ab,res,rej); if(pr&&pr.catch) pr.catch(rej); });
    if(kind!=='file'||playlist[trackIdx]!==item) return;
    dec={buf:buf,src:null,offset:0,startedAt:0,playing:false}; if($('msg').textContent.indexOf('That file')===0) say(''); decPlay();
  }catch(e){ item.bad=true; if(kind==='file'&&playlist[trackIdx]===item) fail(); }
}
const trackTime=()=>dec?dec.offset+(dec.playing?ac.currentTime-dec.startedAt:0):audio.currentTime;
const trackDur=()=>dec?dec.buf.duration:audio.duration;
const trackPaused=()=>dec?!dec.playing:audio.paused;
function playTrack(i){
  if(!playlist.length) return;
  decStop();
  trackIdx=(i+playlist.length)%playlist.length;
  const item=playlist[trackIdx];
  showTrack();
  audio.src=item.url;
  const pr=audio.play();
  if(pr&&pr.catch) pr.catch(e=>{
    if(kind!=='file'||playlist[trackIdx]!==item) return;
    if(e&&e.name==='NotAllowedError'){ $('bPlay').textContent='Play'; say('Tap Play to start the track.'); }
  });
}
audio.addEventListener('ended',()=>{ if(kind==='file'&&!dec) playTrack(trackIdx+1); });
audio.addEventListener('play',()=>{ if(kind==='file'){ $('bPlay').textContent='Pause'; if($('msg').textContent.indexOf('Tap Play')===0) say(''); } spin(); });
audio.addEventListener('pause',()=>{ if(kind==='file'&&!dec) $('bPlay').textContent='Play'; spin(); });
audio.addEventListener('error',()=>{ if(kind==='file'&&!dec&&audio.src&&audio.src!==silentSrc) decodeFallback(); });

const RAW={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
const BLOCKED=' is not available in this view. It needs this page opened directly in a browser from an https address, or the downloaded file opened on a computer.';
let micDevId=''; try{ micDevId=localStorage.getItem('prism-micdev')||''; }catch(e){}
async function listInputs(){
  try{
    const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'), sel=$('micDev');
    sel.textContent=''; sel.add(new Option('Default input',''));
    ds.forEach((d,i)=>{ if(d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications') sel.add(new Option(d.label||('Input '+(i+1)),d.deviceId)); });
    sel.value=[...sel.options].some(o=>o.value===micDevId)?micDevId:'';
  }catch(e){}
}
async function useMic(){
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)) return say('The microphone'+BLOCKED);
  try{
    ensureCtx();
    say('Waiting for permission to use the microphone. Answer the prompt from your browser.');
    const want=id=>{ const c=Object.assign({channelCount:{ideal:2}},RAW); if(id) c.deviceId={exact:id}; return {audio:c}; };
    let s;
    try{ s=await navigator.mediaDevices.getUserMedia(want(micDevId)); }
    catch(e){
      if(!micDevId||!e||(e.name!=='OverconstrainedError'&&e.name!=='NotFoundError')) throw e;
      micDevId=''; s=await navigator.mediaDevices.getUserMedia(want(''));
    }
    disconnect(); stream=s;
    srcNode=ac.createMediaStreamSource(s);
    micGain=ac.createGain(); micGain.gain.value=micSens; srcNode.connect(micGain); micGain.connect(inp);
    outGain.gain.value=0; kind='mic'; live=true; mark(); say('');
    pk=0.3; silentSince=0;
    const mt=s.getAudioTracks()[0];
    const LISTEN=micDevId&&mt&&mt.label?'Listening to '+mt.label:'Listening through the microphone - play music out loud';
    setNow(LISTEN);
    if(mt){
      mt.addEventListener('mute',()=>{ if(stream===s) setNow('Microphone paused by another app - it resumes when that app stops playing'); });
      mt.addEventListener('unmute',()=>{ if(stream===s){ setNow(LISTEN); recover(); } });
      mt.addEventListener('ended',()=>{ if(stream===s) goIdle('The microphone was stopped by this device - tap Mic to start again'); });
    }
    listInputs();
  }catch(e){ say('The microphone'+BLOCKED); }
}
async function useTab(){
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia)) return say('Tab audio'+BLOCKED);
  try{
    ensureCtx();
    say('Choose the tab to share in the prompt from your browser, and switch on its audio.');
    const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:RAW});
    if(!s.getAudioTracks().length){
      s.getTracks().forEach(t=>t.stop());
      return say('No sound was shared. Choose the browser tab playing your music and switch on "Also share tab audio".');
    }
    disconnect(); stream=s;
    srcNode=ac.createMediaStreamSource(new MediaStream(s.getAudioTracks())); srcNode.connect(inp);
    s.getAudioTracks()[0].addEventListener('ended',()=>{ if(kind==='tab') goIdle('Sharing stopped'); });
    outGain.gain.value=0; kind='tab'; live=true; mark(); say('');
    setNow('Visualising shared tab audio');
  }catch(e){
    if(e&&e.name==='NotAllowedError'&&window.top===window) say('Sharing was cancelled.');
    else say('Tab audio'+BLOCKED);
  }
}

/* demo synth so the visuals can be tried without any music */
let demoTimer=null, demoNext=0, demoStep=0, demoBus=null, noiseBuf=null, demoIdx=0;
const hz=m=>440*Math.pow(2,(m-69)/12);
const N=null;
/* k kick, s snare, h closed hat, o open hat: 16 steps each, x = hit. bass and lead: semitones above the bar's root, or null. */
const BEATS=[
  {name:'House',bpm:118,k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',o:'',hv:0.22,sv:0.16,
   roots:[45,45,41,43],bass:[0,N,0,N,0,N,0,N,0,N,0,N,0,N,0,N],bt:'sawtooth',bv:0.2,bd:1.3,
   lead:[0,7,12,14,19,14,12,7,0,7,12,14,19,14,12,7],lt:'triangle',lv:0.15,pad:[0,7,14]},
  {name:'Disco',bpm:124,k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',o:'..x...x...x...x.',hv:0.14,sv:0.3,
   roots:[45,45,48,43],bass:[0,N,12,N,0,N,12,N,0,N,12,N,0,N,12,12],bt:'sawtooth',bv:0.22,bd:1.1,
   lead:[N,N,N,7,N,N,12,N,N,N,N,7,N,N,16,N],lt:'square',lv:0.07,pad:N},
  {name:'Hip hop',bpm:90,k:'x.....x...x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx',o:'',hv:0.16,sv:0.36,swing:0.2,
   roots:[38,38,36,41],bass:[0,N,N,N,N,N,0,N,N,N,3,N,N,N,N,N],bt:'sine',bv:0.5,bd:3,
   lead:[N,N,12,N,N,N,N,10,N,N,N,N,7,N,N,N],lt:'triangle',lv:0.16,pad:[0,7,10]},
  {name:'Breakbeat',bpm:135,k:'x..x......x.....',s:'....x..x.x..x...',h:'x.x.x.x.x.x.x.x.',o:'',hv:0.17,sv:0.32,
   roots:[40,40,43,38],bass:[0,N,N,0,N,N,N,N,N,N,0,N,N,3,N,5],bt:'sawtooth',bv:0.24,bd:1.4,
   lead:[12,N,N,N,N,N,15,N,N,N,N,N,10,N,N,N],lt:'square',lv:0.07,pad:N},
  {name:'Drum and bass',bpm:172,k:'x.........x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',o:'',hv:0.15,sv:0.36,
   roots:[33,33,36,31],bass:[0,N,N,N,N,N,N,N,0,N,N,0,N,N,N,N],bt:'sawtooth',bv:0.3,bd:5,
   lead:[N,N,N,N,N,N,19,N,N,N,N,N,N,N,17,N],lt:'triangle',lv:0.16,pad:[0,7,15]},
  {name:'Techno',bpm:132,k:'x...x...x...x...',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx',o:'..x...x...x...x.',hv:0.09,sv:0.14,
   roots:[36,36,36,39],bass:[N,0,0,0,N,0,0,0,N,0,0,0,N,0,0,0],bt:'sawtooth',bv:0.2,bd:0.8,
   lead:[N,N,N,N,N,N,N,N,N,N,N,15,N,N,N,N],lt:'square',lv:0.08,pad:N},
  {name:'Slow burn',bpm:70,k:'x...........x...',s:'........x.......',h:'x...x...x...x...',o:'',hv:0.12,sv:0.3,
   roots:[41,36,43,38],bass:[0,N,N,N,N,N,N,N,N,N,N,N,0,N,N,N],bt:'sine',bv:0.45,bd:6,
   lead:[0,N,7,N,12,N,7,N,14,N,7,N,12,N,7,N],lt:'triangle',lv:0.16,pad:[0,7,14,16]}
];
function tone(type,f,t,dur,vol,fEnd){
  const o=ac.createOscillator(), v=ac.createGain();
  o.type=type; o.frequency.setValueAtTime(f,t);
  if(fEnd) o.frequency.exponentialRampToValueAtTime(fEnd,t+dur);
  v.gain.setValueAtTime(0.0001,t);
  v.gain.exponentialRampToValueAtTime(vol,t+0.01);
  v.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(v); v.connect(demoBus); o.start(t); o.stop(t+dur+0.05);
}
function noise(t,dur,vol,type,fq){
  if(!noiseBuf){
    noiseBuf=ac.createBuffer(1,sr*0.4,sr);
    const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  }
  const s=ac.createBufferSource(), f=ac.createBiquadFilter(), v=ac.createGain();
  s.buffer=noiseBuf; f.type=type; f.frequency.value=fq;
  v.gain.setValueAtTime(vol,t); v.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f); f.connect(v); v.connect(demoBus); s.start(t); s.stop(t+dur+0.02);
}
function schedule(){
  if(!demoBus) return;
  const B=BEATS[demoIdx], s16=60/B.bpm/4;
  if(demoNext<ac.currentTime) demoNext=ac.currentTime+0.05;
  while(demoNext<ac.currentTime+0.2){
    const st=demoStep%16, root=B.roots[Math.floor(demoStep/16)%B.roots.length], t=demoNext+(st%2&&B.swing?B.swing*s16:0);
    if(B.k[st]==='x') tone('sine',150,t,0.3,0.9,40);
    if(B.s[st]==='x'){ noise(t,0.16,B.sv,'bandpass',1900); tone('triangle',200,t,0.1,B.sv*0.7,120); }
    if(B.h[st]==='x') noise(t,0.05,B.hv,'highpass',6000);
    if(B.o&&B.o[st]==='x') noise(t,0.2,B.hv*1.2,'highpass',5000);
    if(B.bass[st]!==N) tone(B.bt,hz(root+B.bass[st]),t,s16*B.bd,B.bv);
    if(B.lead[st]!==N) tone(B.lt,hz(root+24+B.lead[st]),t,Math.max(0.2,s16*1.6),B.lv);
    if(st===0&&B.pad) B.pad.forEach(n=>tone('sine',hz(root+12+n),t,s16*15,0.06));
    demoNext+=s16; demoStep++;
  }
}
function demoName(){ const B=BEATS[demoIdx]; setNow('Demo beat '+(demoIdx+1)+' of '+BEATS.length+' - '+B.name+', '+B.bpm+' BPM'); }
function setDemo(i){
  demoIdx=(i+BEATS.length)%BEATS.length;
  try{ localStorage.setItem('prism-demo',String(demoIdx)); }catch(e){}
  if(kind==='demo'){ demoStep=0; demoNext=ac.currentTime+0.08; beatTimes.length=0; bpm=0; demoName(); }
}
function startDemo(){
  try{ ensureCtx(); }catch(e){ return say('This browser cannot start audio.'); }
  disconnect();
  demoBus=ac.createGain(); demoBus.gain.value=0.5; demoBus.connect(inp); sessionType('playback');
  outGain.gain.value=1; kind='demo'; live=true; mark(); say('');
  demoNext=ac.currentTime+0.06; demoStep=0;
  demoTimer=setInterval(schedule,40);
  demoName();
}
function stopDemo(){
  if(demoTimer){ clearInterval(demoTimer); demoTimer=null; }
  if(demoBus){ const b=demoBus; demoBus=null; try{ b.gain.setTargetAtTime(0,ac.currentTime,0.03); }catch(e){} setTimeout(()=>{try{b.disconnect();}catch(e){}},500); }
}
try{ const dv0=parseInt(localStorage.getItem('prism-demo'),10); if(dv0>=0&&dv0<BEATS.length) demoIdx=dv0; }catch(e){}

