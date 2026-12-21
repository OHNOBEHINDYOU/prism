/* ---------- analysis ---------- */
let bass=0, mid=0, treb=0, level=0, beat=0, beatCount=0, lastBeat=0;
let secAt=-1e9, secDir=0;                   /* when the song last made a big change, and whether it rose or fell */
let kick=0, snare=0, hat=0, kickOn=false, snareOn=false, hatOn=false;      /* the three layers' hits: a fading level and a one-frame flag each */
let userGain=1, pk=0.3, silentSince=0, act=0, sounding=false, noiseFloor=0.2, lastAn=0, dirty=performance.now()+700, bandsLive=false;
const clamp=v=>v<0?0:v>1?1:v;
function wake(n){ dirty=Math.max(dirty,performance.now()+(n||30)*17); }
if(TEST) window.__prismDbg=()=>({beats:beatCount,bass:bass,mid:mid,treb:treb,level:level,kick:kick,snare:snare,hat:hat,act:act,sounding:sounding,bpm:bpm,gain:gain,secAt:secAt,secDir:secDir,qual:qual,noGlow:noGlow,raw:DET.raw,top:DET.top,floor:noiseFloor,bandsLive:bandsLive});
/*DETECT-START*/
/* Listens for hits in three layers of the sound - low (kick, bass), middle (snare, voice, guitar) and high (hats, cymbals) -
   and measures how full each layer is. A hit is a sudden rise in a layer compared with how that layer has been behaving over
   the last second and a half, so it keeps working whether the song is loud, quiet, dense or sparse. Each layer's fullness is
   scaled to that layer's own recent range, so a quiet layer still moves through its whole range. */
const SEC_TH=0.06;
const DET={prev:null,hist:[0,1,2,3].map(()=>new Float32Array(90)),hn:0,last:[-1e9,-1e9,-1e9,-1e9],lastBeat:-1e9,lo:[0,0,0],hi:[0.3,0.3,0.3],pk:[60,60,60],mx:[0,0,0,0],on:[0,0,0,0],lv:[0,0,0],raw:0,top:0,beat:0,tp:0,fast:0,slow:0,lastSec:-1e9,sec:0};
function detect(F,t,sr,sens){
  const n=F.length, nyq=sr/2, bin=hz=>Math.max(1,Math.min(n-1,Math.round(hz/nyq*n)));
  const E=[bin(32),bin(150),bin(2500),bin(12000)], L=[bin(30),bin(200),bin(2500),bin(12000)], D=DET;
  if(!D.prev||D.prev.length!==n){ D.prev=new Uint8Array(n); D.prev.set(F); }
  const fl=[0,0,0,0]; let tot=0;
  for(let b=0;b<3;b++){
    /* only rises that end up near the top of what this layer has been doing count, so hiss and faint sounds are ignored */
    let s=0, top=0; const base=D.pk[b]-75;
    for(let k=E[b];k<E[b+1];k++){ const v=F[k], d=v-D.prev[k]; if(v>top) top=v; if(d>0&&v>base) s+=d*Math.min(1,(v-base)/50); }
    fl[b]=s/((E[b+1]-E[b])*255); D.pk[b]=top>D.pk[b]?top:D.pk[b]-(D.pk[b]-top)*0.002;
  }
  fl[3]=fl[0]*0.45+fl[1]*0.35+fl[2]*0.2;
  let top=0;
  for(let b=0;b<3;b++){ let s=0; for(let k=L[b];k<L[b+1];k++){ s+=F[k]; if(F[k]>top) top=F[k]; } const v=s/((L[b+1]-L[b])*255); D.lv[b]=v; tot+=v; }
  /* big changes in the song - a drop, a build arriving, a breakdown - show as the last half second standing well clear of the last several seconds */
  { const e=0.55*D.lv[0]+0.45*tot/3, dt=Math.min(100,Math.max(5,t-D.tp)); D.tp=t; D.sec=0;
    D.fast+=(e-D.fast)*(1-Math.exp(-dt/500)); D.slow+=(e-D.slow)*(1-Math.exp(-dt/6000));
    const df=D.fast-D.slow;
    if(Math.abs(df)>SEC_TH/sens&&t-D.lastSec>5000&&D.hn>120){ D.sec=df>0?1:-1; D.lastSec=t; D.slow=D.fast; } }
  D.raw=tot/3; D.top=top/255;        /* top: the strongest single pitch, which is what tells sound from silence even for one clear note */ D.prev.set(F);
  const REL=0.25, N=Math.min(D.hn,90), K=[1.5,1.7,1.7,1.6], GAP=[170,130,85,230], FLOOR=[0.014,0.01,0.01,0.012];
  D.beat=0;
  for(let b=0;b<4;b++){
    let m=0, q=0; const H=D.hist[b];
    for(let i=0;i<N;i++){ m+=H[i]; q+=H[i]*H[i]; }
    m=N?m/N:0; const sd=N?Math.sqrt(Math.max(0,q/N-m*m)):0, thr=m+K[b]/sens*sd+FLOOR[b]/sens;
    D.on[b]=0;
    D.mx[b]=Math.max(fl[b],D.mx[b]*0.988);          /* a hit must also be a fair size next to the biggest recent ones */
    if(N>12&&fl[b]>thr&&fl[b]>D.mx[b]*REL&&t-D.last[b]>GAP[b]&&D.top>0.22){ D.on[b]=Math.min(1,0.4+0.6*(fl[b]-thr)/(2.5*sd+0.02)); D.last[b]=t; }
    H[D.hn%90]=fl[b];
  }
  D.hn++;
  /* the main beat follows the kick; where there are no low hits it falls back to the middle layer or the whole sound */
  if(t-D.lastBeat>200){
    if(D.on[0]){ D.beat=D.on[0]; D.lastBeat=t; }
    else if(t-D.last[0]>1500){
      const o=Math.max(D.on[3],D.on[1]);
      if(o){ D.beat=o; D.lastBeat=t; }
      else if(D.on[2]&&t-D.last[1]>1500&&t-D.lastBeat>330){ D.beat=D.on[2]*0.8; D.lastBeat=t; }     /* a passage with only light percussion follows that instead */
    }
  }
  /* each layer scaled to its own recent quietest and loudest */
  for(let b=0;b<3;b++){
    const v=D.lv[b];
    D.hi[b]+=(v-D.hi[b])*(v>D.hi[b]?0.5:0.0012); D.lo[b]+=(v-D.lo[b])*(v<D.lo[b]?0.2:0.0012);
    const lo=Math.max(D.lo[b],D.hi[b]-0.45), r=Math.max(0.1,D.hi[b]-lo), x=(v-lo)/r;
    D.lv[b]=D.top<0.2?0:Math.pow(x<0?0:x>1?1:x,1.4);
  }
  return D;
}
/*DETECT-END*/
/* the still picture shown before any sound source is chosen */
function pose(){
  const t=12345;
  for(let i=0;i<freq.length;i++){
    const a=0.5*Math.exp(-i/160)*(0.6+0.4*Math.sin(t*0.002+i*0.05)), b=0.3*Math.pow(Math.sin(t*0.0011+i*0.035),2)*Math.exp(-i/420);
    freq[i]=255*clamp(a+b);
  }
  for(let i=0;i<wave.length;i++){
    wave[i]=128+34*Math.sin(i*0.012+t*0.003)*Math.sin(t*0.0007)+12*Math.sin(i*0.05-t*0.004);
    waveB[0][i]=128+70*Math.sin(i*0.006+1); waveB[1][i]=128+55*Math.sin(i*0.021)*Math.sin(i*0.0031+0.6); waveB[2][i]=128+40*Math.sin(i*0.11)*Math.sin(i*0.004+2);
  }
  for(let i=0;i<1024;i++){ waveL[i]=wave[i]; waveR[i]=128+34*Math.sin(i*0.018+t*0.0021)*Math.sin(t*0.0007+1)+10*Math.sin(i*0.04+t*0.003); }
  pkB[0]=pkB[1]=pkB[2]=0.55;
}
function analyse(t){
  const dt=Math.min(100,Math.max(1,t-lastAn)), k=dt/16.7; lastAn=t;
  kickOn=snareOn=hatOn=false;
  if(live&&an){
    an.getByteFrequencyData(freq); an.getByteTimeDomainData(wave);
    if(anF) anF.getByteFrequencyData(freqF); else freqF.set(freq);
    bandsLive=!!anB;
    if(anB) for(let b=0;b<3;b++){
      anB[b].getByteTimeDomainData(waveB[b]);
      let m=0; const w=waveB[b]; for(let i=0;i<w.length;i+=4){ const v=w[i]>128?w[i]-128:128-w[i]; if(v>m) m=v; }
      m/=128; pkB[b]=m>pkB[b]?m:Math.max(0.012,pkB[b]*Math.pow(0.9975,k));       /* each layer's own loudest recent swing */
    }
    if(anL){ anL.getByteTimeDomainData(waveL); anR.getByteTimeDomainData(waveR); } else for(let i=0;i<1024;i++) waveL[i]=waveR[i]=wave[i];
  }else{ pose(); bandsLive=true; }
  let sl=0, sq=0, sd=0, wm=0;
  for(let i=0;i<1024;i+=2){ const a=waveL[i]-128, b=waveR[i]-128; sl+=a*a; sq+=b*b; sd+=Math.abs(a-b); }
  rmsL=Math.sqrt(sl/512)/128; rmsR=Math.sqrt(sq/512)/128;
  stAmt+=((sd/512>1?1:0)-stAmt)*0.06; stereo=stAmt>0.5; frameNo++;
  if(!live){                                   /* nothing chosen yet: hold a still preview */
    bass=0.45; mid=0.35; treb=0.25; level=0.4; beat=kick=snare=hat=0; gain=userGain; sounding=false; act=0; silentSince=0; return;
  }
  /* the trace is scaled to the loudest recent swing, so quiet and loud sources both fill the screen */
  for(let i=0;i<wave.length;i+=4){ const v=wave[i]>128?wave[i]-128:128-wave[i]; if(v>wm) wm=v; }
  wm/=128; pk=wm>pk?wm:Math.max(0.05,pk*Math.pow(0.9985,k));
  gain=userGain*(kind==='mic'&&!micAuto?1:Math.min(7,Math.max(0.7,0.62/pk)));
  const D=detect(freqF,t,sr,beatSens);
  /* is there really sound? A microphone always hears some room noise, so for it the sound must stand clear of the quietest level heard */
  noiseFloor+=(D.top-noiseFloor)*(D.top<noiseFloor?0.05:0.0001)*k; if(noiseFloor>0.5) noiseFloor=0.5;
  sounding=D.top>0.22&&(kind!=='mic'||D.top>noiseFloor+0.07);
  act+=((sounding?1:0)-act)*(sounding?0.3:0.045)*k; if(act<0.004) act=0;
  if(kind==='mic'&&!sounding){ if(!silentSince) silentSince=t; } else silentSince=0;
  const lv=sounding?D.lv:[0,0,0], ease=(cur,to)=>cur+(to-cur)*Math.min(1,(to>cur?0.7:0.2)*k);    /* quick to rise, a little slower to fall */
  bass=ease(bass,clamp(lv[0]*userGain)); mid=ease(mid,clamp(lv[1]*userGain)); treb=ease(treb,clamp(lv[2]*userGain));
  level=clamp(bass*0.45+mid*0.35+treb*0.2);
  const fall=Math.pow(0.88,k);
  beat*=fall; kick*=fall; snare*=Math.pow(0.85,k); hat*=Math.pow(0.78,k);
  if(TEST&&window.__prismForce){ bass=mid=treb=level=1; kick=snare=hat=beat=1; sounding=true; act=1; gain=Math.max(gain,userGain*4); for(let b=0;b<3;b++) pkB[b]=Math.min(pkB[b],0.05); }
  if(sounding&&t-lastBeat>2500&&t-lastPseudo>900){ pseudoBeats++; lastPseudo=t; }      /* music with no clear hits still moves things along slowly */
  if(sounding&&D.sec){ secAt=t; secDir=D.sec; }
  if(sounding){
    if(D.on[0]){ kick=Math.max(kick,D.on[0]); kickOn=true; }
    if(D.on[1]){ snare=Math.max(snare,D.on[1]); snareOn=true; }
    if(D.on[2]){ hat=Math.max(hat,D.on[2]); hatOn=true; }
    if(D.beat){
      beat=0.6+0.4*D.beat; lastBeat=t; beatCount++;
      beatTimes.push(t); if(beatTimes.length>16) beatTimes.shift();
      bpm=estBpm();
      if(beatCount%8===0) sideIdx=(sideIdx+1)%SIDES.length;
    }
  }
}
const bandBuf={}, bandAvg={}, bandLo={}, bandHi={}, bandAt={};
function bands(n){
  const out=bandBuf[n]||(bandBuf[n]=new Float32Array(n)), av=bandAvg[n]||(bandAvg[n]=new Float32Array(n));
  const lo_=bandLo[n]||(bandLo[n]=new Float32Array(n)), hi_=bandHi[n]||(bandHi[n]=new Float32Array(n).fill(0.3));
  if(bandAt[n]===frameNo) return out;          /* already worked out this frame */
  if(TEST&&window.__prismForce){ bandAt[n]=frameNo; return out.fill(1); }
  bandAt[n]=frameNo;
  const nyq=sr/2, bins=freq.length, lo=Math.log(35), hi=Math.log(Math.min(15000,nyq));
  for(let i=0;i<n;i++){
    const f0=Math.exp(lo+(hi-lo)*i/n), f1=Math.exp(lo+(hi-lo)*(i+1)/n);
    const a=Math.floor(f0/nyq*bins), b=Math.max(a+1,Math.ceil(f1/nyq*bins));
    let s=0; for(let q=a;q<b&&q<bins;q++) if(freq[q]>s) s=freq[q];
    const v=s/255;
    if(!live){ out[i]=clamp(0.62*Math.pow(clamp(v*(0.65+0.75*i/n)),1.6)); continue; }
    hi_[i]+=(v-hi_[i])*(v>hi_[i]?0.5:0.0015); lo_[i]+=(v-lo_[i])*(v<lo_[i]?0.2:0.0015);
    const base=Math.max(lo_[i],hi_[i]-0.4), x=clamp((v-base)/Math.max(0.1,hi_[i]-base));
    /* steady sound is held back and sudden rises are pushed up, so hits stand out from the bed */
    av[i]+=(x-av[i])*0.06;
    out[i]=sounding?clamp((0.5*Math.pow(x,2.1)+1.9*Math.max(0,x-av[i]))*userGain):out[i]*0.8;
  }
  return out;
}

