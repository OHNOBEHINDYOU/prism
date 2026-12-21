/* ---------- visual modes ---------- */
/* Every mode shows the three layers of the sound separately: the low layer (kick, bass), the middle (snare, voices,
   melody) and the high layer (hats, cymbals). `kick`, `snare` and `hat` jump to 1 on a hit and fade; `bass`, `mid`
   and `treb` follow how full each layer is. KA, SA and HA add up the hits, for motion that lurches on a hit and coasts between. */
let KA=0, SA=0, HA=0;
const shocks=[];                                  /* rings thrown out by kicks, shared by a few modes */
function lift(v,f){ const k=f<0.25?1+0.7*kick:f<0.7?1+0.5*snare:1+0.7*hat; v*=k; return v>1?1:v; }   /* a band's level, pushed up by a hit in its own layer */
function shockRings(cx,cy,maxR,c){
  if(kickOn&&shocks.length<6) shocks.push({r:0.05,a:1});
  for(let i=shocks.length-1;i>=0;i--){
    const s=shocks[i]; s.r+=0.035+0.02*level; s.a*=0.93;
    if(s.r>1||s.a<0.03){ shocks.splice(i,1); continue; }
    g.beginPath(); g.arc(cx,cy,s.r*maxR,0,TAU); g.strokeStyle=col(c,s.a); g.lineWidth=(1+7*s.a)*U; g.stroke();
  }
}
const peaks=[];
function mBars(){
  fade(0.36);
  const n=barsN||Math.max(24,Math.min(84,Math.floor(W/(9*U)))), b=bands(n);
  const gap=2*U, bw=(W-gap*(n+1))/n, base=H*(0.6+0.035*kick), top=H*0.56;      /* the floor drops on each kick */
  for(let i=0;i<n;i++){
    const v=lift(b[i],i/n), h=v*top+2*U, x=gap+i*(bw+gap);
    g.fillStyle=col(i/n*0.85,1); g.fillRect(x,base-h,bw,h);
    if(v>0.7){ g.fillStyle='rgba(255,255,255,'+((v-0.7)*2.6).toFixed(2)+')'; g.fillRect(x,base-h,bw,Math.min(h,top*0.12)); }   /* loud bars burn white at the tip */
    g.fillStyle=col(i/n*0.85,0.22); g.fillRect(x,base+3*U,bw,h*0.5);
    peaks[i]=Math.max(v,(peaks[i]||0)-0.014);
    g.fillStyle='rgba(255,255,255,.85)'; g.fillRect(x,base-peaks[i]*top-6*U,bw,2*U);
  }
  g.fillStyle=col(0,0.35+0.65*kick); g.fillRect(0,base+U,W,(1+5*kick)*U);
}
function mRadial(t){
  fade(0.28);
  const n=96, b=bands(n), m=Math.min(W,H), R=m*(0.11+bass*0.05+kick*0.08), L=m*0.455-R, cx=W/2, cy=H/2, rot=t*0.00015+SA*0.5-Math.PI/2;   /* each snare jolts the wheel round */
  g.lineCap='round'; g.lineWidth=Math.max(1.5*U,TAU*R/(n*2)*0.6);
  for(let k=0;k<n*2;k++){
    const i=k<n?k:2*n-1-k, a=rot+(k+0.5)/(2*n)*TAU, v=lift(b[i],i/n), len=v*L+2*U, c=Math.cos(a), s=Math.sin(a);
    g.strokeStyle=col(i/n,1);
    g.beginPath(); g.moveTo(cx+c*R,cy+s*R); g.lineTo(cx+c*(R+len),cy+s*(R+len)); g.stroke();
    if(i>n*0.7&&v>0.35){ g.fillStyle='rgba(255,255,255,'+Math.min(1,v+hat*0.5).toFixed(2)+')'; g.beginPath(); g.arc(cx+c*(R+len+3*U),cy+s*(R+len+3*U),1.4*U,0,TAU); g.fill(); }   /* the highs spark at the rim */
  }
  g.lineCap='butt';
  g.beginPath(); g.arc(cx,cy,R*0.72,0,TAU); g.fillStyle=col(0,0.15+0.6*kick); g.fill();      /* the hub fills on the kick */
  const step=Math.floor(wave.length/180);
  g.beginPath();
  for(let k=0;k<=180;k++){
    const v=Math.tanh((wave[(k%180)*step]-128)/128*gain), r=R*0.78+v*R*0.2, a=k/180*TAU;
    const x=cx+Math.cos(a)*r, y=cy+Math.sin(a)*r; k?g.lineTo(x,y):g.moveTo(x,y);
  }
  g.closePath(); g.strokeStyle=col(0.5+bass*0.3,0.95); g.lineWidth=(2+3*kick)*U; g.stroke();
}
function mRibbons(t){
  fade(0.2);
  g.globalCompositeOperation='lighter';
  const N=220, LAY=[0,1,2,1,0], lv=live?[bass,mid,treb]:[0.6,0.6,0.6], hit=[kick,snare,hat], on=live?act:1;
  for(let L=0;L<5;L++){
    /* outer ribbons follow the bass, the next pair the voices and melody, the centre one the highs */
    const bi=LAY[L], w=bandsLive?waveB[bi]:wave, span=bandsLive?[1400,800,360][bi]:wave.length, step=span/N;
    const amp=bandsLive?H*(0.09+0.05*(2-Math.abs(L-2)))*(0.25+0.75*lv[bi]+0.3*hit[bi])/Math.max(pkB[bi],0.012)*on*Math.min(2,userGain):H*(0.14+L*0.07)*gain;
    const y0=H*(0.5+(L-2)*0.11)+Math.sin(t*0.0006+L*1.3)*H*0.02, flip=L>2?-1:1, lim=H*0.2;
    g.beginPath();
    for(let i=0;i<=N;i++){
      const v=(w[Math.min(w.length-1,Math.floor(i*step))]-128)/128, env=Math.sin(i/N*Math.PI);
      let d=v*amp*env*flip; if(d>lim) d=lim; else if(d<-lim) d=-lim;
      const x=i/N*W, y=y0+d; i?g.lineTo(x,y):g.moveTo(x,y);
    }
    g.strokeStyle=col(bi*0.3+L*0.04,0.9); g.lineWidth=(bi===0?3.4:bi===1?2.4:1.6)*U; g.stroke();
  }
  g.globalCompositeOperation='source-over';
}
const parts=[];
function respawn(p){ p.a=Math.random()*TAU; p.r=Math.random()*0.06; p.s=0.002+Math.random()*0.006; p.b=Math.random(); p.z=0.5+Math.random()*1.5; }
function mParticles(){
  fade(0.22);
  const b=bands(32), m=Math.hypot(W,H)/2, dim=W<320?0.3:1;      /* coarse screens add up to white far sooner */
  while(parts.length<420){ const p={}; respawn(p); p.r=Math.random(); parts.push(p); }
  shockRings(W/2,H/2,m,0.05);
  g.globalCompositeOperation='lighter';
  const swirl=0.05*snare*(Math.floor(SA*4)%2?1:-1);          /* snares whip the cloud round, alternating direction */
  for(const p of parts){
    const e=b[(p.b*32)|0], hi=p.b>0.66, lo=p.b<0.3;
    p.r+=p.s*(0.2+level*2+e*2+kick*(lo?11:6));                 /* a kick throws everything outwards, the low particles hardest */
    p.a+=0.002*(p.b-0.5)*(1+mid*5)+swirl*(0.4+p.r);
    if(p.r>1.1){ respawn(p); continue; }
    const x=W/2+Math.cos(p.a)*p.r*m, y=H/2+Math.sin(p.a)*p.r*m, size=(0.7+e*5*p.z)*U*(0.4+p.r*1.6)*(hi?1+2.2*hat:1);
    g.fillStyle=hi&&hat>0.5?'rgba(255,255,255,'+(hat*dim).toFixed(2)+')':col(p.b,(0.25+e*0.75)*dim);
    g.beginPath(); g.arc(x,y,size,0,TAU); g.fill();
  }
  g.globalCompositeOperation='source-over';
}
const SIDES=[4,3,6,48,5,8]; let sideIdx=0;
const rings=[]; let ringClock=0;
function mTunnel(t){
  fade(0.34);
  ringClock+=0.6+level*3;
  const spawn=thick=>rings.push({z:0.015,sides:SIDES[sideIdx],rot:t*0.0004+SA*0.6,hue:rings.length*0.03+t*0.00008,k:thick});
  if(kickOn&&rings.length<60){ spawn(1); ringClock=0; }                /* every kick fires a heavy ring down the tunnel */
  else if(ringClock>9){ ringClock=0; spawn(0); }
  const m=Math.hypot(W,H)*0.62;
  g.lineJoin='round';
  for(let i=rings.length-1;i>=0;i--){
    const r=rings[i];
    r.z*=1.025+level*0.05+kick*0.1;
    if(r.z>1.25){ rings.splice(i,1); continue; }
    poly(W/2,H/2,r.z*m,r.sides,r.rot+r.z*1.4+snare*0.25);
    g.strokeStyle=r.k?'rgba(255,255,255,'+Math.min(1,r.z*6).toFixed(2)+')':col(r.hue,Math.min(1,r.z*5)); g.lineWidth=(1+r.z*9+bass*7+r.k*r.z*16)*U; g.stroke();
  }
  if(hat>0.1){ g.strokeStyle=col(0.7,hat); g.lineWidth=U; for(let k=1;k<=3;k++){ poly(W/2,H/2,m*(0.05+0.035*k+0.02*hat),SIDES[sideIdx],t*0.001*k+HA); g.stroke(); } }   /* hats glitter at the far end */
}
/* a true kaleidoscope: one wedge of a moving, sound-driven pattern, mirrored around the centre */
const KSEG=[12,8,16,10,6];
function mKaleido(t){
  fade(1);
  const R=Math.hypot(W,H)/2+2, T=Math.max(16,Math.min(Math.ceil(R),1000)), K=buf('kal',T,T), x=K.x;
  const b=bands(12), pb=pbeat(t), segs=KSEG[(pb>>4)%KSEG.length], ang=TAU/segs, wire=WIRE, sc=T/400;
  /* the pattern inside the wedge */
  x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='source-over';
  x.fillStyle='rgba(0,0,0,0.4)'; x.fillRect(0,0,T,T);
  x.globalCompositeOperation=MONO?'source-over':'lighter';
  x.lineWidth=2*sc; x.lineJoin='round';
  const paint=c=>{ if(wire){ x.strokeStyle=c; x.stroke(); } else { x.fillStyle=c; x.fill(); } };
  const drift=t*0.00012+KA*0.12;
  for(let i=0;i<5;i++){                       /* sliding diagonal bands, widening with the bass and lurching on the kick */
    const w=T*(0.02+0.2*b[i*2]+0.08*kick), off=((i/5+drift*(1+i*0.3))%1)*T*1.6-T*0.3;
    x.beginPath(); x.moveTo(off,0); x.lineTo(off+w,0); x.lineTo(off+w-T*0.5,T); x.lineTo(off-T*0.5,T); x.closePath();
    paint(col(i/5+pb*0.07,0.5));
  }
  for(let i=0;i<9;i++){                       /* drifting discs and shards, swelling with the middle layer */
    const e=b[(i+3)%12], px=T*(0.5+0.45*Math.sin(t*0.00031*(1+i*0.17)+i*1.7+SA*0.5)), py=T*(0.3+0.28*Math.sin(t*0.00023*(1+i*0.11)+i*2.9));
    const r=T*(0.012+0.13*e+0.06*snare);
    x.beginPath();
    if(i%3===0) x.arc(px,py,r,0,TAU);
    else{ const sd=i%3===1?3:4, ro=t*0.0006*(i%2?1:-1)+i+SA; for(let k=0;k<sd;k++){ const a=ro+k/sd*TAU; k?x.lineTo(px+Math.cos(a)*r*1.3,py+Math.sin(a)*r*1.3):x.moveTo(px+Math.cos(a)*r*1.3,py+Math.sin(a)*r*1.3); } x.closePath(); }
    paint(col(i/9+0.3+pb*0.07,0.75));
  }
  for(let i=0;i<10;i++){                      /* confetti thrown by the hats, reshuffled on every beat */
    const h=Math.abs(Math.sin((pb*7+i)*12.9898)*43758.5453)%1, h2=Math.abs(Math.sin((pb*13+i)*78.233)*12543.1)%1;
    const r=T*(0.006+0.035*hat);
    x.beginPath(); x.arc(T*h,T*0.7*h2,r,0,TAU); paint('rgba(255,255,255,'+(0.2+0.8*hat).toFixed(2)+')');
  }
  x.globalCompositeOperation='source-over';
  /* mirror the wedge around the centre; the whole pattern turns a notch on each snare and swells on the kick */
  const rot=t*0.00008+SA*0.3, Z=R*(1+0.12*kick);
  for(let i=0;i<segs;i++){
    g.save(); g.translate(W/2,H/2); g.rotate(rot+(i%2?i+1:i)*ang); if(i%2) g.scale(1,-1);
    g.beginPath(); g.moveTo(0,0); g.lineTo(R,0); g.arc(0,0,R,0,ang+0.012); g.closePath(); g.clip();
    g.drawImage(K.c,0,0,T,T,0,0,Z,Z);
    g.restore();
  }
}
const rows=[]; let rowTick=0;
function mTerrain(t){
  fade(1);
  const n=48, MAX=36, m=Math.min(W,H);
  if(++rowTick%2===0||kickOn){ const r=Float32Array.from(bands(n)); for(let i=0;i<n;i++) r[i]=lift(r[i],i/n); rows.unshift(r); if(rows.length>MAX) rows.pop(); }
  /* a sun on the horizon that swells with the bass and flares on the kick */
  { const sr=m*(0.09+0.05*bass+0.07*kick), sy=H*0.22;
    g.beginPath(); g.arc(W/2,sy,sr*1.5,0,TAU); g.fillStyle=col(0.05,0.12+0.3*kick); g.fill();
    g.beginPath(); g.arc(W/2,sy,sr,0,TAU); g.fillStyle=col(0.05,0.9); g.fill(); }
  g.lineJoin='round';
  for(let j=rows.length-1;j>=0;j--){
    const row=rows[j], p=1-j/MAX, y=H*0.26+p*H*0.66, w=W*(0.42+0.58*p), x0=(W-w)/2, amp=H*(0.03+0.3*p);
    g.beginPath(); g.moveTo(x0,y);
    for(let i=0;i<n;i++){
      const k=Math.min(n-1,Math.floor(Math.abs(i-(n-1)/2)*2));
      g.lineTo(x0+(i+0.5)/n*w,y-row[k]*amp);
    }
    g.lineTo(x0+w,y); g.closePath();
    g.fillStyle=BGH; g.fill();
    g.strokeStyle=j===0&&kick>0.3?'rgba(255,255,255,'+kick.toFixed(2)+')':col(j/MAX*0.7,0.25+0.75*p); g.lineWidth=(1+p*1.6+(j===0?3*kick:0))*U; g.stroke();
  }
}
function mOrbs(t){
  fade(0.18);
  const b=bands(8), m=Math.min(W,H), sx=W>H?1.6:1, sy=H>W?1.6:1, hit=[kick,kick,kick,snare,snare,snare,hat,hat];
  g.globalCompositeOperation='lighter';
  for(let i=0;i<8;i++){                         /* three low orbs, three middle, two high: each group leaps on its own hits */
    const a=t*0.0003*(1+i*0.13)+i*0.785+SA*0.25, d=m*(0.14+0.12*Math.sin(t*0.0005+i*2))*(1+0.55*hit[i]);
    const x=W/2+Math.cos(a)*d*sx, y=H/2+Math.sin(a*1.3)*d*sy, r=m*(0.03+b[i]*0.2+hit[i]*0.1);
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,hit[i]>0.6?'rgba(255,255,255,.9)':col(i/8,0.7)); gr.addColorStop(0.35,col(i/8,0.6)); gr.addColorStop(1,col(i/8,0));
    g.fillStyle=WIRE?col(i/8,0.9):gr; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill();
  }
  g.globalCompositeOperation='source-over';
  const R=m*(0.09+bass*0.07+kick*0.06);
  g.beginPath();
  for(let k=0;k<=120;k++){
    const a=k/120*TAU; let r=R;
    for(let h=0;h<6;h++) r+=R*0.3*b[h+1]*Math.sin(a*(h+2)+t*0.001*(h%2?1:-1));
    const x=W/2+Math.cos(a)*r, y=H/2+Math.sin(a)*r; k?g.lineTo(x,y):g.moveTo(x,y);
  }
  g.closePath(); g.strokeStyle=col(level,0.95); g.lineWidth=(2.5+4*kick)*U; g.stroke();
}
/* ---------- shared helpers for the newer display modes ---------- */
const SX=new Float32Array(1100), SY=new Float32Array(1100);
function smoothLine(n){
  g.moveTo(SX[0],SY[0]);
  for(let i=1;i<n-1;i++) g.quadraticCurveTo(SX[i],SY[i],(SX[i]+SX[i+1])/2,(SY[i]+SY[i+1])/2);
  g.lineTo(SX[n-1],SY[n-1]);
}
function hGrad(a0,a1,alpha){ const gr=g.createLinearGradient(0,0,W,0); for(let k=0;k<=6;k++) gr.addColorStop(k/6,col(a0+(a1-a0)*k/6,alpha)); return gr; }
let smoothTrace=false;
try{ smoothTrace=localStorage.getItem('prism-smooth')==='1'; }catch(e){}

function mScope(){
  fade(0.34);
  const trace=(w,n,cy,amp,lim,c,lw)=>{
    let st=0; for(let i=1;i<w.length-n;i++){ if(w[i-1]<128&&w[i]>=128){ st=i; break; } }
    const y=v=>{ const d=(v-128)/128*amp; return cy-(d>lim?lim:d<-lim?-lim:d); };
    g.beginPath();
    if(smoothTrace){
      /* average neighbouring samples and join them with curves for a soft, flowing line */
      const P=110, sp=n/P;
      for(let i=0;i<P;i++){ const a=Math.floor(i*sp); let v=0, q=0; for(let k=a;k<a+sp+4&&k<n;k++){ v+=w[st+k]; q++; } SX[i]=i/(P-1)*W; SY[i]=y(v/q); }
      smoothLine(P);
    }else{
      for(let i=0;i<n;i++){ const x=i/(n-1)*W; i?g.lineTo(x,y(w[st+i])):g.moveTo(x,y(w[st+i])); }
    }
    g.lineJoin='round'; g.lineCap='round'; g.shadowColor=col(c,1); g.shadowBlur=noGlow?0:14*U;
    g.strokeStyle=col(c,1); g.lineWidth=lw*U; g.stroke(); g.shadowBlur=0; g.lineCap='butt';
  };
  if(bandsLive){
    /* the sound split into its layers: highs on top, voices and melody in the middle, bass underneath */
    const lv=live?[bass,mid,treb]:[0.6,0.6,0.6], on=live?act:1, N=[1024,640,300];
    const ht=[kick,snare,hat];
    for(let b=2;b>=0;b--) trace(waveB[b],N[b],H*(0.78-b*0.28),H*0.2*(0.2+0.8*lv[b]+0.5*ht[b])/Math.max(pkB[b],0.012)*on*Math.min(2,userGain),H*0.14,b*0.33,(b?2:2.6)*(1+1.2*ht[b]));
  }else trace(wave,wave.length>>1,H/2,H*0.42*gain,H*0.48,0,2.2);
}
function mXY(){
  fade(0.22);
  const m=Math.min(W,H)*0.46, d=24, lim=v=>Math.tanh((v-128)/128*gain);      /* loud passages curve in towards the edge instead of leaving the screen */
  const px=i=>lim(stereo?waveL[i]:wave[i]), py=i=>lim(stereo?waveR[i]:wave[i+d]);
  g.beginPath();
  if(smoothTrace){
    const P=200, st=5;
    for(let i=0;i<P;i++){ let x=0, y=0; for(let k=0;k<st;k++){ x+=px(i*st+k); y+=py(i*st+k); } SX[i]=W/2+x/st*m; SY[i]=H/2-y/st*m; }
    smoothLine(P);
  }else if(stereo){
    for(let i=0;i<1024;i++){ const x=W/2+px(i)*m, y=H/2-py(i)*m; i?g.lineTo(x,y):g.moveTo(x,y); }
  }else{
    for(let i=0;i<wave.length-d;i+=2){ const x=W/2+px(i)*m, y=H/2-py(i)*m; i?g.lineTo(x,y):g.moveTo(x,y); }
  }
  g.lineJoin='round'; g.lineCap='round'; g.shadowColor=col(0.1,1); g.shadowBlur=noGlow?0:12*U;
  g.strokeStyle=kick>0.75?'rgba(255,255,255,.95)':col(0.1+SA*0.02,0.9); g.lineWidth=(smoothTrace?2:1.6)*U*(1+1.5*kick); g.stroke(); g.shadowBlur=0;
  g.fillStyle=col(0.1,0.9); g.beginPath(); g.arc(W/2+px(0)*m,H/2-py(0)*m,1.4*U,0,TAU); g.fill();
  g.lineCap='butt';
}

/* mirror: blocky bars that grow both ways from a centre line, bass in the middle */
function mMirror(){
  fade(0.34);
  const n=barsN||Math.max(20,Math.min(64,Math.floor(W/(12*U)))), nb=32, b=bands(nb), gap=2*U, bw=(W-gap*(n+1))/n, cy=H/2, seg=Math.max(3*U,bw*0.9);
  g.fillStyle=col(0.5,0.5+0.5*kick); g.fillRect(0,cy-U*(0.5+2*kick),W,U*(1+4*kick));
  for(let i=0;i<n;i++){
    const d=Math.abs(i-(n-1)/2)/((n-1)/2), v=lift(b[Math.min(nb-1,Math.floor(d*nb*0.9))],d)*(1-d*0.2);
    const x=gap+i*(bw+gap), k=Math.max(1,Math.round(v*H*0.46/seg));
    g.fillStyle=col(i/n*0.9,1);
    for(let s=0;s<k;s++){
      if(s===k-1&&v>0.55) g.fillStyle='rgba(255,255,255,.95)';       /* the outermost block of a loud bar is white */
      g.fillRect(x,cy-(s+1)*seg+U*0.5,bw,seg-U); g.fillRect(x,cy+s*seg+U*0.5,bw,seg-U);
    }
  }
}
/* blob: three soft mirrored shapes laid over each other - the widest is the bass, then the middle layer, then the highs */
function mBlob(t){
  fade(0.3);
  const nb=24, b=bands(nb), n=26, cy=H/2, hit=[kick,snare,hat], lv=[bass,mid,treb];
  for(let L=0;L<3;L++){
    const sc=[1,0.74,0.5][L], ph=t*0.0006*(L+1)+[KA,SA,HA][L]*0.8, boost=0.35+0.65*lv[L]+0.55*hit[L];
    for(let i=0;i<n;i++){
      const u=i/(n-1), d=Math.abs(u-0.5)*2, v=b[L*8+Math.min(7,Math.floor(d*8))];
      let y=(0.012+(0.25+0.75*v)*boost*(1-d*d)*0.5*sc*(0.72+0.28*Math.sin(u*9+ph)))*H; if(y>H*0.47) y=H*0.47;
      SX[i]=u*W; SY[i]=y;
    }
    g.beginPath(); g.moveTo(SX[0],cy-SY[0]);
    for(let i=1;i<n-1;i++) g.quadraticCurveTo(SX[i],cy-SY[i],(SX[i]+SX[i+1])/2,cy-(SY[i]+SY[i+1])/2);
    g.lineTo(SX[n-1],cy-SY[n-1]); g.lineTo(SX[n-1],cy+SY[n-1]);
    for(let i=n-2;i>0;i--) g.quadraticCurveTo(SX[i],cy+SY[i],(SX[i]+SX[i-1])/2,cy+(SY[i]+SY[i-1])/2);
    g.lineTo(SX[0],cy+SY[0]); g.closePath();
    g.fillStyle=col(0.82+L*0.09,0.5+0.4*hit[L]); g.fill(); if(hit[L]>0.5){ g.strokeStyle='rgba(255,255,255,'+(hit[L]*0.9).toFixed(2)+')'; g.lineWidth=(1+3*hit[L])*U; g.stroke(); }
  }
}
/* area: three jagged charts. The bass rises at the back, the middle layer in front of it, and the highs hang from the top */
function mArea(){
  fade(0.42);
  const nb=24, b=bands(nb), pts=20;
  const layer=(lo,hi,sc,base,dir,c,a,hit)=>{
    g.beginPath(); g.moveTo(0,base);
    for(let i=0;i<pts;i++){ const f=lo+(hi-lo)*i/(pts-1), k=Math.floor(f), v=b[k]+(b[Math.min(nb-1,k+1)]-b[k])*(f-k); g.lineTo(i/(pts-1)*W,base-dir*H*Math.min(0.62,0.04+v*sc*(1+0.6*hit))); }
    g.lineTo(W,base); g.closePath();
    g.fillStyle=col(c,Math.min(0.95,a+0.4*hit)); g.fill(); g.strokeStyle=hit>0.7?'rgba(255,255,255,.95)':col(c,1); g.lineWidth=(1.5+2.5*hit)*U; g.lineJoin='round'; g.stroke();
  };
  layer(0,7,0.44,H,1,0.55,0.4,kick); layer(16,23,0.24,0,-1,0.92,0.5,hat); layer(8,15,0.34,H,1,0.2,0.62,snare);
}
/* lobes: nested fine lines that swell into five almond shapes, running from the bass on the left to the highs on the right */
function mLobes(){
  fade(0.32);
  const lobes=5, b=bands(lobes*2), K=7, n=110, cy=H/2, hit=[kick,kick,snare,snare,hat];
  g.lineWidth=Math.max(1,U*(1+1.5*kick)); g.strokeStyle=hGrad(0,0.9,0.9);
  for(let k=-K;k<=K;k++){
    if(!k) continue;
    for(let i=0;i<n;i++){
      const u=i/(n-1), lb=Math.min(lobes-1,Math.floor(u*lobes)), env=Math.abs(Math.sin(u*lobes*Math.PI));
      let a=(0.03+b[lb*2])*(1+0.7*hit[lb])*0.46; if(a>0.47) a=0.47;
      SX[i]=u*W; SY[i]=cy+env*env*a*H*(k/K);
    }
    g.beginPath(); smoothLine(n); g.stroke();
  }
  g.beginPath(); g.moveTo(0,cy); g.lineTo(W,cy); g.stroke();
}
/* dots: a waveform built from columns of dots that shrink towards its edge */
function mDots(){
  fade(0.44);
  const cols=barsN?barsN*2+1:Math.max(18,Math.min(50,Math.floor(W/(15*U)))), cw=W/cols, nb=24, b=bands(nb), cy=H/2, maxR=Math.floor(H*0.47/cw);
  for(let i=0;i<cols;i++){
    const d=Math.abs(i-(cols-1)/2)/((cols-1)/2), v=lift(b[Math.min(nb-1,Math.floor(d*nb*0.9))],d)*(1-d*0.2), hh=Math.max(1,Math.round(v*maxR)), x=(i+0.5)*cw;
    for(let r=0;r<hh;r++){
      const rad=cw*0.46*(1-r/hh*0.72)*(r===0?1+0.25*kick:1), y1=cy-(r+0.5)*cw, y2=cy+(r+0.5)*cw;
      g.fillStyle=r===hh-1&&v>0.5?'rgba(255,255,255,.95)':col(0.06+i/cols*0.5,1);
      g.beginPath(); g.arc(x,y1,rad,0,TAU); g.moveTo(x+rad,y2); g.arc(x,y2,rad,0,TAU); g.fill();
    }
  }
}
/* spikes: three interleaved sets of needles - thick ones for the bass, medium for the middle layer, fine ones for the highs */
function mSpikes(){
  fade(0.34);
  const n=Math.max(36,Math.min(111,Math.floor(W/(6*U)))), cy=H/2, lv=[bass,mid,treb], hit=[kick,snare,hat];
  g.lineCap='round';
  for(let L=0;L<3;L++){
    const w=bandsLive?waveB[L]:wave, span=bandsLive?[1400,900,420][L]:wave.length-4, step=Math.max(1,Math.floor(span/n));
    const amp=bandsLive?(0.2+0.8*(live?lv[L]:0.6)+0.45*hit[L])/Math.max(pkB[L],0.012)*(live?act:1):gain*1.4;
    g.lineWidth=Math.max(1,[2.6,1.7,1][L]*U*(1+0.6*hit[L])); g.strokeStyle=hit[L]>0.7?'rgba(255,255,255,.95)':col(L*0.33,1); g.beginPath();
    for(let i=L;i<n;i+=3){
      let pk=0; for(let k=0;k<step;k+=2){ const v=Math.abs(w[i*step+k]-128); if(v>pk) pk=v; }
      const h=Math.min(H*0.47,pk/128*amp*H*0.58+U*2), x=(i+0.5)/n*W;
      g.moveTo(x,cy-h); g.lineTo(x,cy+h);
    }
    g.stroke();
  }
  g.lineCap='butt';
}
/* contours: rings like a map of a hill. The inner rings swell with the bass, the middle ones buckle with the melody, the outer ones bristle with the highs */
function mContours(t){
  fade(0.27);
  const b=bands(8), m=Math.min(W,H), K=9, n=120, rmax=m*0.47, rot=SA*0.35;
  g.lineJoin='round';
  for(let k=1;k<=K;k++){
    const z=k/K, r0=m*0.04*k*(1+bass*0.22+kick*0.3*(1-z*0.6)), wob=(z+0.3)*(0.1+0.16*(z<0.4?kick:snare));
    g.beginPath();
    for(let i=0;i<=n;i++){
      const a=i/n*TAU; let r=r0;
      for(let h=0;h<5;h++) r+=r0*wob*b[h+1]*Math.sin((a+rot)*(h+3)+t*0.0007*(h%2?1:-1)+k*0.25);
      if(z>0.6) r+=r0*0.07*(treb*0.5+hat)*Math.sin(a*28+k+HA*6);
      if(r>rmax) r=rmax;
      const x=W/2+Math.cos(a)*r, y=H/2+Math.sin(a)*r; i?g.lineTo(x,y):g.moveTo(x,y);
    }
    g.closePath(); g.lineWidth=(1.6+(z<0.4?3.5*kick:0))*U; g.strokeStyle=z<0.4&&kick>0.7?'rgba(255,255,255,.95)':col(0.1+z*0.5,0.95); g.stroke();
  }
}
/* disc 3D: a tilted wheel of spokes. Each spoke holds a moment of the spectrum, so the sound travels round the wheel */
const discHist=[], discOrder=[]; let discHead=0;
function mDisc(t){
  fade(0.7);
  const S=96, NB=22, b=bands(NB), row0=new Float32Array(NB);
  for(let j=0;j<NB;j++) row0[j]=lift(b[j],j/NB);
  discHist[discHead]=row0; discHead=(discHead+1)%S;
  const cx=W/2, cy=H*0.58, m=Math.min(W*0.9,H*1.24), R1=m*0.49*(1+0.06*kick), R0=R1*0.17, tilt=0.42, hgt=Math.max(0,Math.min(H*0.34,m*0.34,cy-tilt*R1-H*0.04)), rot=t*0.00012+SA*0.12;
  for(let s=0;s<S;s++) discOrder[s]=s;
  discOrder.length=S; discOrder.sort((p,q)=>Math.sin(rot+p/S*TAU)-Math.sin(rot+q/S*TAU));
  g.lineJoin='round';
  for(const s of discOrder){
    const row=discHist[(discHead-1-s+S*2)%S], a=rot+s/S*TAU, ca=Math.cos(a), sa=Math.sin(a)*tilt;
    g.beginPath(); g.moveTo(cx+ca*R0,cy+sa*R0);
    for(let j=0;j<NB;j++){ const r=R0+(R1-R0)*j/(NB-1); g.lineTo(cx+ca*r,cy+sa*r-(row?row[j]:0)*hgt*(0.4+0.6*j/NB)); }
    g.lineTo(cx+ca*R1,cy+sa*R1); g.closePath();
    g.fillStyle=BGH; g.fill(); g.lineWidth=Math.max(1,(s<3?2.6:1.2)*U); g.strokeStyle=s<3?'rgba(255,255,255,.95)':col(s/S,1); g.stroke();      /* the newest moments lead in white */
  }
}

/* ferrofluid: black magnetic fluid behind a lit porthole. Sixteen drops of different sizes are pulled
   towards a wandering magnet by the bass, thrown apart on each beat, and melt into one another where
   they touch. Every pixel is lit as a rounded, glossy surface so the mass reads as solid. */
const FB=[], FBX=new Float32Array(16), FBY=new Float32Array(16), FBR=new Float32Array(16);
let ferroC=null, ferroX=null, ferroI=null, ferroN=0, ferroT=0, ferroBeat=-1, ferroRainbow=false, ferroF=null;
function ferroStep(t){
  if(!FB.length){
    const rs=[0.26,0.22,0.19,0.165,0.105,0.095,0.085,0.076,0.068,0.06,0.054,0.05,0.045,0.041,0.038,0.035];
    rs.forEach((r,i)=>{ const a=i*2.4, d=i<4?0.06*i:0.35+0.03*i; FB.push({x:Math.cos(a)*d,y:Math.sin(a)*d,vx:0,vy:0,r:r,core:i<4,ha:a,hr:0.42+((i*37)%12)/12*0.4}); });
  }
  const k=Math.max(0.3,Math.min(2.5,(t-ferroT)/16.7)); ferroT=t;
  /* two magnets: the main one wanders, the second swings out from it as the music gets louder, stretching the mass until it splits */
  const ax=0.16*Math.sin(t*0.0005), ay=-0.04+0.14*Math.cos(t*0.00037), sw=t*0.0009, sd=0.05+0.75*mid+0.15*kick;      /* voices and melody stretch the mass */
  const bx=ax+Math.cos(sw)*sd, by=ay+Math.sin(sw)*sd*0.8;
  for(let i=0;i<FB.length;i++){
    const p=FB[i];
    if(p.core){
      const mx=i<2?ax:bx, my=i<2?ay:by, dx=mx-p.x, dy=my-p.y, pull=0.005+0.012*bass;
      p.vx+=dx*pull*k; p.vy+=dy*pull*k;
      if(kickOn){ const a=Math.random()*TAU, push=0.03*(0.4+kick); p.vx+=Math.cos(a)*push; p.vy+=Math.sin(a)*push; }       /* the kick jolts the main mass */
    }else{
      /* drops drift round their own resting places, are drawn into the mass by the bass and flung back out on the beat */
      const ha=p.ha+t*0.00012*(i%2?1:-1), hx=Math.cos(ha)*p.hr, hy=Math.sin(ha)*p.hr, dx=ax-p.x, dy=ay-p.y, d=Math.hypot(dx,dy)||1e-3, pull=0.011*bass*bass;
      p.vx+=((hx-p.x)*0.0022+dx*pull-dy/d*0.0008*mid+(Math.random()-0.5)*(0.004*treb+0.014*hat))*k;      /* the highs make the drops shiver */
      p.vy+=((hy-p.y)*0.0022+dy*pull+dx/d*0.0008*mid+(Math.random()-0.5)*(0.004*treb+0.014*hat))*k;
      if(snareOn||(kickOn&&i%3===0)){ const a=Math.atan2(-dy,-dx)+(Math.random()-0.5)*1.8, push=(0.035+Math.random()*0.055)*(0.4+(snareOn?snare:kick)); p.vx+=Math.cos(a)*push; p.vy+=Math.sin(a)*push; }   /* the snare flings the drops outwards */
    }
  }
  for(let i=0;i<FB.length;i++) for(let j=i+1;j<FB.length;j++){   /* keep drops from collapsing into a single point */
    const a=FB[i], b=FB[j], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)||1e-3, md=(a.r+b.r)*(a.core&&b.core?0.8:0.95);
    if(d<md){ const f=(md-d)*0.02*k/d; a.vx-=dx*f; a.vy-=dy*f; b.vx+=dx*f; b.vy+=dy*f; }
  }
  const damp=Math.pow(0.93,k);
  for(let i=0;i<FB.length;i++){
    const p=FB[i]; p.vx*=damp; p.vy*=damp; p.x+=p.vx*k; p.y+=p.vy*k;
    const d=Math.hypot(p.x,p.y), lim=0.93-p.r;
    if(d>lim){ const nx=p.x/d, ny=p.y/d, vn=p.vx*nx+p.vy*ny; p.x=nx*lim; p.y=ny*lim; if(vn>0){ p.vx-=1.6*vn*nx; p.vy-=1.6*vn*ny; } }
    const r=p.r*1.5*(1+(p.core?0.22*bass+0.3*kick:0.12*treb+0.45*hat));   /* reach of this drop's pull on the surface */
    FBX[i]=p.x; FBY[i]=p.y; FBR[i]=r*r;
  }
}
/* the older way of drawing the fluid, used only where the graphics card cannot be reached */
function ferroCPU(t){
  const m=Math.min(W,H), cx=W/2, cy=H/2, R=m*0.46, N=Math.max(96,Math.min(200,Math.round(R*2/3))), nb=FB.length;
  if(N!==ferroN){ ferroN=N; ferroC=document.createElement('canvas'); ferroC.width=ferroC.height=N; ferroX=ferroC.getContext('2d'); ferroI=ferroX.createImageData(N,N); ferroF=new Float32Array(N*N); }
  const d=ferroI.data, F=ferroF, white=MONO, rb=ferroRainbow&&!MONO, hue0=t*0.00022+beatCount*0.07, glow=0.5+0.5*Math.min(1,bass*0.8+beat*0.6); let o=0;
  for(let j=0;j<N;j++){
    const y=(j+0.5)/N*2-1;
    for(let i=0;i<N;i++,o+=4){
      const x=(i+0.5)/N*2-1;
      if(x*x+y*y>1.03){ d[o+3]=0; F[o>>2]=0; continue; }
      let f=0, gx=0, gy=0;
      for(let q=0;q<nb;q++){ const dx=x-FBX[q], dy=y-FBY[q], r2=FBR[q], d2=dx*dx+dy*dy; if(d2>=r2) continue; const u=1-d2/r2; f+=u*u; const w2=u/r2; gx+=dx*w2; gy+=dy*w2; }
      F[o>>2]=f;
      if(f<0.2){ d[o+3]=0; continue; }
      d[o+3]=255;                                 /* painted a little past the edge; the outline below does the cutting */
      if(white){ d[o]=d[o+1]=d[o+2]=255; continue; }
      /* surface normal: outward across the surface, tipping upright towards the middle of the mass */
      const s=f<0.3?1:Math.exp((0.3-f)*1.45), nz=Math.sqrt(1-s*s), gl=Math.sqrt(gx*gx+gy*gy)||1, nx=gx/gl*s, ny=gy/gl*s;
      const d1=-0.45*nx-0.6*ny+0.66*nz, d2=0.5*nx+0.6*ny+0.62*nz, e=1-nz;
      let v=7+(d1>0?d1*d1*d1*70:0)+e*e*e*150;
      if(d1>0.86){ const h=(d1-0.86)/0.14; v+=h*h*255; }
      if(d2>0.93){ const h=(d2-0.93)/0.07; v+=h*h*105; }
      if(rb){
        /* hidden rainbow version: bands of colour flow across the surface and brighten on the beat */
        const hh=(hue0+(x+y)*0.42+f*0.16+nx*0.12)*TAU, lit=(0.3+0.7*nz)*glow+e*e*0.5, sp=v>90?v-90:0;
        const r=(127+127*Math.cos(hh))*lit+sp, gg=(127+127*Math.cos(hh-2.094))*lit+sp, bb=(127+127*Math.cos(hh-4.189))*lit+sp;
        d[o]=r>255?255:r; d[o+1]=gg>255?255:gg; d[o+2]=bb>255?255:bb; continue;
      }
      if(v>255) v=255;
      d[o]=v*0.95; d[o+1]=v*0.97; d[o+2]=v>251?255:v+4;
    }
  }
  ferroX.putImageData(ferroI,0,0);
  /* the outline of the fluid, traced between the sample points so the edge stays sharp and smooth at any screen size */
  const cs=R*2/N, x0=cx-R+cs/2, y0=cy-R+cs/2, T=0.3;
  const outline=(ox,oy)=>{
    g.beginPath();
    for(let j=0;j<N-1;j++){
      const r0=j*N, r1=r0+N, ya=y0+oy+j*cs, yb=ya+cs; let run=-1;
      for(let i=0;i<N-1;i++){
        const a=F[r0+i], b=F[r0+i+1], c=F[r1+i+1], e=F[r1+i], n=(a>=T)+(b>=T)+(c>=T)+(e>=T);
        if(n===4){ if(run<0) run=i; continue; }
        if(run>=0){ g.rect(x0+ox+run*cs,ya,(i-run)*cs,cs); run=-1; }
        if(!n) continue;
        const xa=x0+ox+i*cs, xb=xa+cs; let first=true;
        const pt=(px,py)=>{ first?g.moveTo(px,py):g.lineTo(px,py); first=false; };
        if(a>=T) pt(xa,ya); if((a>=T)!==(b>=T)) pt(xa+cs*(T-a)/(b-a),ya);
        if(b>=T) pt(xb,ya); if((b>=T)!==(c>=T)) pt(xb,ya+cs*(T-b)/(c-b));
        if(c>=T) pt(xb,yb); if((c>=T)!==(e>=T)) pt(xb-cs*(T-c)/(e-c),yb);
        if(e>=T) pt(xa,yb); if((e>=T)!==(a>=T)) pt(xa,yb-cs*(T-e)/(a-e));
        g.closePath();
      }
      if(run>=0) g.rect(x0+ox+run*cs,ya,(N-1-run)*cs,cs);
    }
  };
  g.save();
  g.beginPath(); g.arc(cx,cy,R,0,TAU);
  if(rb&&!WIRE){                                 /* rainbow version: a dark window so the colours glow */
    const gr=g.createRadialGradient(cx,cy,R*0.1,cx,cy,R);
    gr.addColorStop(0,'hsla('+((hue0*360+180)%360|0)+',80%,'+(10+14*glow|0)+'%,1)'); gr.addColorStop(1,'rgba(4,4,10,1)');
    g.fillStyle=gr; g.fill();
  }else if(!MONO&&!WIRE){                        /* the lit window behind the fluid, tinted by the trace colour */
    g.fillStyle=col(0.55,1); g.fill();
    const gr=g.createRadialGradient(cx,cy-R*0.12,R*0.05,cx,cy,R);
    gr.addColorStop(0,'rgba(255,255,255,'+Math.min(1,0.84+0.16*level+0.1*beat).toFixed(3)+')'); gr.addColorStop(0.65,'rgba(255,255,255,.62)'); gr.addColorStop(1,'rgba(255,255,255,.1)');
    g.fillStyle=gr; g.fill();
  }
  g.clip();
  if(!MONO&&!WIRE&&!rb){ outline(R*0.035,R*0.05); g.fillStyle='rgba(0,0,0,.2)'; FILL.call(g); }   /* soft shadow on the glass */
  outline(0,0); g.clip();
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high';
  g.drawImage(ferroC,cx-R,cy-R,R*2,R*2);
  g.restore();
  g.beginPath(); g.arc(cx,cy,R,0,TAU); g.strokeStyle=rb?'hsl('+((hue0*360)%360|0)+',95%,60%)':col(0.55,0.9); g.lineWidth=(rb?2+3*glow:2)*U; g.stroke();
}

/* the fluid drawn on the graphics card: every pixel of the window is worked out there, so it is sharp at any size.
   On a kick the main mass swells and throws out a crown of spikes, as real ferrofluid does near a magnet. */
const FGL={gl:null,cv:null,prog:null,loc:null,dead:false,buf:new Float32Array(48)};
let ferroSpike=0, ferroSpin=0;
function ferroGL(){
  if(FGL.gl||FGL.dead) return FGL.gl;
  try{
    const c=document.createElement('canvas'); c.width=c.height=512;
    const gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});
    if(!gl) throw new Error('nogl');
    const sh=(type,src)=>{ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)||'shader'); return s; };
    const vs='attribute vec2 aP; varying vec2 vP; void main(){ vP=vec2(aP.x,-aP.y); gl_Position=vec4(aP,0.0,1.0); }';
    const fs=`precision highp float;
varying vec2 vP;
uniform vec3 uB[16]; uniform float uSpike; uniform float uSpin; uniform float uPx; uniform float uMode; uniform vec3 uTint; uniform float uLit; uniform float uHue; uniform float uGlow;
float field(vec2 p){
  float f=0.0;
  for(int i=0;i<16;i++){
    vec2 d=p-uB[i].xy; float r2=uB[i].z;
    if(i<4){ float a=atan(d.y,d.x); float sp=pow(abs(cos(a*(5.0+float(i))+uSpin*(mod(float(i),2.0)*2.0-1.0)+float(i)*1.3)),5.0); float k=1.0+uSpike*sp; r2*=k*k; }
    float u=1.0-dot(d,d)/r2; if(u>0.0) f+=u*u;
  }
  return f;
}
void main(){
  vec2 p=vP; float rr=dot(p,p);
  if(rr>1.0){ gl_FragColor=vec4(0.0); return; }
  float f=field(p); float e=0.006;
  vec2 gd=vec2(field(p+vec2(e,0.0))-field(p-vec2(e,0.0)),field(p+vec2(0.0,e))-field(p-vec2(0.0,e)))/(2.0*e);
  float gl2=length(gd)+0.0001;
  float cover=clamp((f-0.3)/(gl2*uPx)+0.5,0.0,1.0);
  if(uMode>1.5){ gl_FragColor=vec4(cover); return; }                 /* single-ink and outline styles: a flat white shape */
  vec3 bg;
  if(uMode>0.5){ float r=sqrt(rr); vec3 hc=0.5+0.5*cos(6.2832*(uHue+0.5)+vec3(0.0,-2.094,-4.189)); bg=mix(hc*(0.12+0.16*uGlow),vec3(0.016,0.016,0.04),r); }
  else{ float r=sqrt(rr); float a=r<0.65?mix(uLit,0.62,r/0.65):mix(0.62,0.1,(r-0.65)/0.35); bg=mix(uTint,vec3(1.0),a);
        float sh=clamp((field(p-vec2(0.035,0.05))-0.3)*8.0,0.0,1.0); bg*=1.0-0.22*sh; }
  vec2 n2=-gd/gl2; float s=f<0.3?1.0:exp((0.3-f)*1.45); float nz=sqrt(max(0.0,1.0-s*s)); vec2 n=n2*s;
  float d1=-0.45*n.x-0.6*n.y+0.66*nz; float d2=0.5*n.x+0.6*n.y+0.62*nz; float ed=1.0-nz;
  float v=7.0+(d1>0.0?d1*d1*d1*70.0:0.0)+ed*ed*ed*150.0;
  if(d1>0.86){ float h=(d1-0.86)/0.14; v+=h*h*255.0; }
  if(d2>0.93){ float h=(d2-0.93)/0.07; v+=h*h*105.0; }
  v=min(v,255.0)/255.0;
  vec3 c=vec3(v*0.95,v*0.97,v+0.016);
  if(uMode>0.5){ vec3 hc=0.5+0.5*cos(6.2832*(uHue+(p.x+p.y)*0.42+f*0.16+n.x*0.12)+vec3(0.0,-2.094,-4.189)); float lit=(0.3+0.7*nz)*uGlow+ed*ed*0.5; c=min(hc*lit+vec3(max(0.0,v-0.35)),vec3(1.0)); }
  gl_FragColor=vec4(mix(bg,c,cover),1.0);
}`;
    const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs)); gl.bindAttribLocation(pr,0,'aP'); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error('link');
    const loc={}; ['uB','uSpike','uSpin','uPx','uMode','uTint','uLit','uHue','uGlow'].forEach(k=>loc[k]=gl.getUniformLocation(pr,k));
    const vb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    c.addEventListener('webglcontextlost',e=>{ e.preventDefault(); FGL.gl=null; FGL.dead=true; },false);
    FGL.gl=gl; FGL.cv=c; FGL.prog=pr; FGL.loc=loc; FGL.vb=vb;
  }catch(e){ FGL.dead=true; FGL.gl=null; }
  return FGL.gl;
}
function mFerro(t){
  fade(0.55);
  ferroStep(t);
  ferroSpike+=((0.05+0.12*bass+0.75*kick)-ferroSpike)*(kick>ferroSpike?0.6:0.14);      /* the crown leaps out on a kick and sinks back */
  ferroSpin+=0.004+0.05*snare+0.01*mid;
  const gl=ferroGL();
  if(!gl) return ferroCPU(t);
  const m=Math.min(W,H), cx=W/2, cy=H/2, R=m*0.46, S=Math.max(128,Math.min(1024,Math.round(R*2))), L=FGL.loc, rb=ferroRainbow&&!MONO;
  if(FGL.cv.width!==S){ FGL.cv.width=FGL.cv.height=S; }
  for(let i=0;i<16;i++){ FGL.buf[i*3]=FBX[i]; FGL.buf[i*3+1]=FBY[i]; FGL.buf[i*3+2]=FBR[i]; }
  gl.viewport(0,0,S,S); gl.disable(gl.BLEND); gl.useProgram(FGL.prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,FGL.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.uniform3fv(L.uB,FGL.buf); gl.uniform1f(L.uSpike,ferroSpike); gl.uniform1f(L.uSpin,ferroSpin); gl.uniform1f(L.uPx,2.4/S);
  gl.uniform1f(L.uMode,MONO||WIRE?2:rb?1:0); gl.uniform3fv(L.uTint,colRGB(0.55)); gl.uniform1f(L.uLit,Math.min(1,0.8+0.2*level+0.15*kick));
  gl.uniform1f(L.uHue,(t*0.00022+beatCount*0.07)%1); gl.uniform1f(L.uGlow,0.5+0.5*Math.min(1,bass*0.8+kick*0.6));
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  g.save(); g.beginPath(); g.arc(cx,cy,R,0,TAU); g.clip();
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high'; g.drawImage(FGL.cv,cx-R,cy-R,R*2,R*2); g.restore();
  g.beginPath(); g.arc(cx,cy,R,0,TAU); g.strokeStyle=rb?'hsl('+(((t*0.00022+beatCount*0.07)*360)%360|0)+',95%,60%)':col(0.55,0.9); g.lineWidth=(2+4*kick)*U; g.stroke();
}

