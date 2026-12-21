/* ---------- Spotify link: shows what is playing on your Spotify account. It cannot hear the music, so a sound source is still needed ---------- */
const SPOT={id:'',tok:'',ref:'',exp:0,title:'',img:null,imgUrl:'',dur:0,prog:0,at:0,playing:false,timer:null,shown:'',prev:''};
try{ const s0=JSON.parse(localStorage.getItem('prism-spotify')||'{}'); SPOT.id=String(s0.id||''); SPOT.tok=String(s0.tok||''); SPOT.ref=String(s0.ref||''); SPOT.exp=+s0.exp||0; }catch(e){}
const spotSave=()=>{ try{ localStorage.setItem('prism-spotify',JSON.stringify({id:SPOT.id,tok:SPOT.tok,ref:SPOT.ref,exp:SPOT.exp})); }catch(e){} };
const spotRedirect=()=>location.origin+location.pathname;
function spotOn(){ return !!SPOT.title&&(kind==='mic'||kind==='tab'); }
function spotFrac(){
  if(!spotOn()||!SPOT.playing||!SPOT.dur) return null;
  return Math.max(0,Math.min(1,(SPOT.prog+(performance.now()-SPOT.at))/SPOT.dur));
}
function spotUi(text){
  const on=!!(SPOT.tok||SPOT.ref);
  $('bSp').textContent=on?'Disconnect':'Connect'; $('bSp').setAttribute('aria-pressed',String(on)); $('spId').disabled=on;
  if($('spId').value!==SPOT.id&&document.activeElement!==$('spId')) $('spId').value=SPOT.id;
  $('spMsg').textContent=text!==undefined?text:(on?(SPOT.title?'Now playing: '+SPOT.title:'Connected. Nothing is playing on Spotify at the moment.'):'In your Spotify developer app, set the redirect address to '+spotRedirect()+' then paste its Client ID above and press Connect.');
}
function spotShow(){
  /* the readout and record label follow Spotify while the microphone or tab audio is the source */
  const cur=$('now').textContent;
  if(spotOn()){ if(cur!==SPOT.title){ if(cur!==SPOT.shown) SPOT.prev=cur; setNow(SPOT.title); SPOT.shown=SPOT.title; } }
  else{ if(SPOT.shown&&cur===SPOT.shown&&SPOT.prev) setNow(SPOT.prev); SPOT.shown=''; }
}
function spotOff(text){
  SPOT.tok=''; SPOT.ref=''; SPOT.exp=0; SPOT.title=''; SPOT.img=null; SPOT.imgUrl=''; SPOT.playing=false; spotSave();
  clearTimeout(SPOT.timer); SPOT.timer=null; spotShow(); spotUi(text);
}
async function spotToken(body){
  body.client_id=SPOT.id;
  const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body).toString()});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.access_token) throw new Error(j.error_description||j.error||('HTTP '+r.status));
  SPOT.tok=j.access_token; if(j.refresh_token) SPOT.ref=j.refresh_token; SPOT.exp=Date.now()+((+j.expires_in||3600)-60)*1000; spotSave();
}
async function spotPoll(){
  clearTimeout(SPOT.timer); SPOT.timer=null;
  if(!SPOT.tok&&!SPOT.ref) return;
  let next=5000;
  try{
    if(document.hidden) next=8000;
    else{
      if(!SPOT.tok||Date.now()>SPOT.exp){ if(!SPOT.ref) throw new Error('expired'); await spotToken({grant_type:'refresh_token',refresh_token:SPOT.ref}); }
      const r=await fetch('https://api.spotify.com/v1/me/player/currently-playing?additional_types=episode',{headers:{Authorization:'Bearer '+SPOT.tok}});
      if(r.status===401){ SPOT.tok=''; SPOT.exp=0; if(!SPOT.ref) throw new Error('expired'); next=300; }
      else if(r.status===429){ next=Math.min(120,Math.max(5,+r.headers.get('Retry-After')||10))*1000; }
      else if(r.status===403){ spotUi('Spotify refused the request. The account that owns the developer app needs Premium, and your account must be added to the app under User Management.'); next=30000; }
      else if(r.status===204||r.status===202){ SPOT.title=''; SPOT.playing=false; SPOT.img=null; SPOT.imgUrl=''; spotUi(); }
      else if(r.ok){
        const j=await r.json(), it=j&&j.item;
        if(it){
          const who=(it.artists||[]).map(a=>a.name).filter(Boolean).join(', ')||(it.show&&it.show.name)||'';
          SPOT.title=(it.name||'Unknown')+(who?' - '+who:''); SPOT.dur=+it.duration_ms||0; SPOT.prog=+j.progress_ms||0; SPOT.at=performance.now(); SPOT.playing=!!j.is_playing;
          const ims=(it.album&&it.album.images)||it.images||[], pic=ims.length?(ims.find(i=>i.width&&i.width<=640)||ims[0]).url:'';
          if(pic!==SPOT.imgUrl){
            SPOT.imgUrl=pic; SPOT.img=null;
            if(pic){ const im=new Image(); im.crossOrigin='anonymous'; im.onload=()=>{ if(SPOT.imgUrl===pic) SPOT.img=im; }; im.src=pic; }   /* loaded with permission to draw, so the screen can still be recorded */
          }
        }else{ SPOT.title=''; SPOT.playing=false; }
        spotUi();
      }
    }
  }catch(e){
    const m=String(e&&e.message||e);
    if(m==='expired'||/invalid_grant|revoked|invalid_client/i.test(m)) return spotOff('Spotify needs connecting again. Press Connect.');
    next=15000;
  }
  spotShow();
  SPOT.timer=setTimeout(spotPoll,next);
}
async function spotConnect(){
  const id=$('spId').value.trim();
  if(!/^[0-9a-zA-Z]{20,64}$/.test(id)) return spotUi('That does not look like a Client ID. It is a 32-character code on your app page at developer.spotify.com.');
  if(framed) return spotUi('Spotify can only be linked from the hosted page, not from this preview.');
  if(!(window.crypto&&crypto.subtle)) return spotUi('This browser cannot make the secure sign-in request.');
  SPOT.id=id; spotSave();
  const rnd=n=>{ const a=new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a,b=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b%62]).join(''); };
  const ver=rnd(64), state=rnd(16), dig=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)));
  const chal=btoa(String.fromCharCode.apply(null,dig)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  try{ localStorage.setItem('prism-spotify-pkce',JSON.stringify({v:ver,s:state})); }catch(e){ return spotUi('This browser is blocking storage, which the sign-in needs.'); }
  location.assign('https://accounts.spotify.com/authorize?'+new URLSearchParams({response_type:'code',client_id:id,scope:'user-read-currently-playing user-read-playback-state',code_challenge_method:'S256',code_challenge:chal,redirect_uri:spotRedirect(),state:state}).toString());
}
$('bSp').onclick=()=>{ (SPOT.tok||SPOT.ref)?spotOff():spotConnect(); };
$('spId').addEventListener('keydown',e=>e.stopPropagation());
(async()=>{
  /* coming back from the Spotify sign-in page */
  const q=new URLSearchParams(location.search), code=q.get('code'), err=q.get('error'), state=q.get('state');
  let pk=null; try{ pk=JSON.parse(localStorage.getItem('prism-spotify-pkce')||'null'); }catch(e){}
  if((code||err)&&pk&&state===pk.s){
    try{ localStorage.removeItem('prism-spotify-pkce'); history.replaceState(null,'',location.pathname+location.hash); }catch(e){}
    setTimeout(()=>setFold($('bFoldSp'),true),0);
    if(err){ spotUi(err==='access_denied'?'Spotify sign-in was cancelled.':'Spotify sign-in failed: '+err); return; }
    try{ await spotToken({grant_type:'authorization_code',code:code,redirect_uri:spotRedirect(),code_verifier:pk.v}); spotUi('Connected.'); }
    catch(e){ spotOff('Spotify sign-in failed: '+String(e&&e.message||e)); return; }
  }else spotUi();
  spotPoll();
})();
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&(SPOT.tok||SPOT.ref)) spotPoll(); });

$('bCombine').onclick=()=>{
  combine=!combine; $('bCombine').setAttribute('aria-pressed',String(combine));
  setMode(mode); say(combine?'Combine is on: choose up to three display modes. Press a lit one to take it away.':'');
};

