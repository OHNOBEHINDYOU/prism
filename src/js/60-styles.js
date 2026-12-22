/* ---------- buffers and style pipelines ---------- */
const BUF={};
function wireCtx(x){
  const lw=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'lineWidth');
  x.fill=function(){ this.strokeStyle=this.fillStyle; this.lineWidth=1.3*U; this.stroke(); };
  x.fillRect=function(a,b,c,d){ this.strokeStyle=this.fillStyle; this.lineWidth=1.3*U; this.strokeRect(a,b,c,d); };
  if(lw&&lw.set) Object.defineProperty(x,'lineWidth',{configurable:true,get(){ return lw.get.call(this); },set(v){ lw.set.call(this,Math.min(v,1.7*U)); }});
}
function buf(name,w,h,opt){
  w=Math.max(1,Math.round(w)); h=Math.max(1,Math.round(h));
  let b=BUF[name];
  if(!b){
    const c=document.createElement('canvas');
    b=BUF[name]={c:c,x:c.getContext('2d',opt&&opt.read?{willReadFrequently:true}:undefined),fresh:true,key:''};
    if(opt&&opt.wire) wireCtx(b.x);
  }
  if(b.c.width!==w||b.c.height!==h){ b.c.width=w; b.c.height=h; b.fresh=true; b.key=''; }
  return b;
}
function renderTo(B,u,fn,t,wire){
  const o=[g,W,H,U,BGC,BGH];
  g=B.x; W=B.c.width; H=B.c.height; U=u; BGC='0,0,0'; BGH='#000'; WIRE=!!wire;
  if(clearReq||B.fresh){ fade(1); B.fresh=false; }
  try{ fn(t); }catch(e){ oops(e); }
  g.globalCompositeOperation='source-over'; g.shadowBlur=0; g.globalAlpha=1;
  g=o[0]; W=o[1]; H=o[2]; U=o[3]; BGC=o[4]; BGH=o[5]; WIRE=false;
}
function bloomFrom(src,alpha){
  const s=buf('bloom',W/7,H/7);
  s.x.globalCompositeOperation='copy'; s.x.drawImage(src,0,0,s.c.width,s.c.height);
  G.globalCompositeOperation='lighter'; G.globalAlpha=alpha; G.drawImage(s.c,0,0,W,H);
  G.globalAlpha=1; G.globalCompositeOperation='source-over';
}
function circ(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,TAU); }
function rrect(c,x,y,w,h,r){
  c.beginPath();
  if(c.roundRect){ c.roundRect(x,y,w,h,r); return; }
  c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
const LABEL='"Michroma",ui-sans-serif,sans-serif', READ='"Share Tech Mono",ui-monospace,Menlo,monospace';

/* vector arcade: outlines only, with bloom */
function vectorPost(t,fn){
  const B=buf('vec',W,H,{wire:true}); renderTo(B,U,fn,t,true);
  G.globalCompositeOperation='copy'; G.drawImage(B.c,0,0); G.globalCompositeOperation='source-over';
  bloomFrom(B.c,0.9);
}

/* 90s console: low resolution, ordered dither, reduced colour depth */
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function consolePost(t,fn){
  const cell=Math.max(2,Math.round(Math.min(W,H)/170)), lw=Math.ceil(W/cell), lh=Math.ceil(H/cell);
  const L=buf('lo',lw,lh,{read:true}); renderTo(L,0.75,fn,t);
  const id=L.x.getImageData(0,0,lw,lh), d=id.data;
  for(let y=0;y<lh;y++){
    for(let x=0;x<lw;x++){
      const o=(y*lw+x)*4, th=(BAYER[(y&3)*4+(x&3)]-7.5)*4;
      for(let c=0;c<3;c++){ let v=d[o+c]+th; v=v<0?0:v>255?255:v; d[o+c]=(v>>5)*36.43; }
      d[o+3]=255;
    }
  }
  const Q=buf('loq',lw,lh); Q.x.putImageData(id,0,0);
  G.imageSmoothingEnabled=false; G.globalCompositeOperation='copy';
  G.drawImage(Q.c,0,0,lw*cell,lh*cell);
  G.imageSmoothingEnabled=true; G.globalCompositeOperation='source-over';
}

/* LED matrix: one dot per cell */
function ledPost(t,fn){
  const cs=Math.max(6*U,Math.round(Math.min(W,H)/41));
  let cols=Math.floor(W/cs); if(cols%2===0) cols--; cols=Math.max(5,cols);
  const rows=Math.max(4,Math.floor(H/cs)), ox=(W-cols*cs)/2, oy=(H-rows*cs)/2;
  const B=buf('led',cols*3,rows*3); barsN=(cols-1)/2; renderTo(B,1.5,fn,t); barsN=0;
  const D=buf('ledd',cols,rows,{read:true});
  D.x.globalCompositeOperation='copy'; D.x.drawImage(B.c,0,0,cols,rows);
  const d=D.x.getImageData(0,0,cols,rows).data;
  const bg=buf('ledbg',W,H), key=cols+','+rows+','+W+','+H;
  if(bg.key!==key){
    bg.key=key; const x=bg.x; x.fillStyle='#060303'; x.fillRect(0,0,W,H); x.fillStyle='#1f1614';
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){ circ(x,ox+(c+0.5)*cs,oy+(r+0.5)*cs,cs*0.36); x.fill(); }
  }
  G.globalCompositeOperation='copy'; G.drawImage(bg.c,0,0); G.globalCompositeOperation='source-over';
  const rad=cs*0.39;
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
    const o=(r*cols+c)*4, R=d[o], Gn=d[o+1], Bl=d[o+2], m=Math.max(R,Gn,Bl);
    if(m<20) continue;
    const k=255/m*Math.min(1,Math.pow(m/255,0.55)*1.15);
    G.fillStyle='rgb('+(R*k|0)+','+(Gn*k|0)+','+(Bl*k|0)+')';
    circ(G,ox+(c+0.5)*cs,oy+(r+0.5)*cs,rad); G.fill();
  }
  G.globalCompositeOperation='lighter'; G.globalAlpha=0.55; G.drawImage(D.c,ox,oy,cols*cs,rows*cs);
  G.globalAlpha=1; G.globalCompositeOperation='source-over';
}

/* fluorescent display: wide segments, cyan with a red top zone */
const VC='#6ff7e0', VCD='rgba(111,247,224,.08)', VR='#ff5a3c', VRD='rgba(255,90,60,.11)';
function vfdPost(t,fn){
  const cols=W>H?41:21, cw=W/cols, ch=cw*0.34, rows=Math.max(8,Math.floor(H/ch)), oy=(H-rows*ch)/2, redRows=Math.round(rows*0.18);
  const B=buf('vfd',cols*6,cols*6*H/W); barsN=(cols-1)/2; renderTo(B,3,fn,t); barsN=0;
  const D=buf('vfdd',cols,rows,{read:true});
  D.x.globalCompositeOperation='copy'; D.x.drawImage(B.c,0,0,cols,rows);
  const d=D.x.getImageData(0,0,cols,rows).data;
  const bg=buf('vfdbg',W,H), key=cols+','+rows+','+W+','+H;
  if(bg.key!==key){
    bg.key=key; const x=bg.x; x.fillStyle='#020807'; x.fillRect(0,0,W,H);
    for(let r=0;r<rows;r++){ x.fillStyle=r<redRows?VRD:VCD; for(let c=0;c<cols;c++) x.fillRect(c*cw+cw*0.1,oy+r*ch+ch*0.2,cw*0.8,ch*0.6); }
  }
  G.globalCompositeOperation='copy'; G.drawImage(bg.c,0,0); G.globalCompositeOperation='source-over';
  for(let r=0;r<rows;r++){
    G.fillStyle=r<redRows?VR:VC;
    for(let c=0;c<cols;c++){
      const o=(r*cols+c)*4, m=Math.max(d[o],d[o+1],d[o+2]);
      if(m<22) continue;
      G.globalAlpha=Math.min(1,Math.pow(m/255,0.6)*1.2);
      FR.call(G,c*cw+cw*0.1,oy+r*ch+ch*0.2,cw*0.8,ch*0.6);
    }
  }
  G.globalAlpha=1;
  bloomFrom(cv,0.55);
}
const vfdPk=[];
function mVfd(t){
  g.globalCompositeOperation='source-over'; g.fillStyle='#020807'; FR.call(g,0,0,W,H);
  const pad=Math.max(W*0.06,12*U), top=H*0.19, bot=H*0.75, nb=W>H?20:12, b=bands(nb);
  const ns=Math.max(10,Math.min(26,Math.floor((bot-top)/(10*U)))), bw=(W-2*pad)/nb, sh=(bot-top)/ns, redFrom=ns-Math.max(2,Math.round(ns*0.2));
  const fz=Math.max(10*U,Math.min(W,H)*0.036);
  g.textBaseline='middle'; g.fillStyle=VC;
  g.font=fz+'px '+READ; g.textAlign='left'; g.fillText('SPECTRUM ANALYSER',pad,H*0.065);
  const sec=Math.max(0,Math.floor(kind==='file'?trackTime():live?(t-liveSince)/1000:0));
  g.font=(fz*1.5)+'px '+READ; g.textAlign='right';
  g.fillText(String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'),W-pad,H*0.07);
  g.font=(fz*0.74)+'px '+READ; g.textAlign='left';
  g.fillStyle=live&&stereo?VC:'rgba(111,247,224,.2)'; g.fillText('STEREO',pad,H*0.125);
  g.fillStyle=live&&!stereo?VC:'rgba(111,247,224,.2)'; g.fillText('MONO',pad+fz*3.6,H*0.125);
  for(let i=0;i<nb;i++){
    const lit=Math.round(b[i]*ns); vfdPk[i]=Math.max(lit,(vfdPk[i]||0)-0.15);
    const pk=Math.round(vfdPk[i]), x=pad+i*bw+bw*0.12;
    for(let s=0;s<ns;s++){
      const red=s>=redFrom, on=s<lit||(pk>0&&s===pk-1);
      g.fillStyle=on?(red?VR:VC):(red?VRD:VCD);
      FR.call(g,x,bot-(s+1)*sh+sh*0.22,bw*0.76,sh*0.56);
    }
  }
  const lf=Math.min(bw*0.42,fz*0.8), lo=Math.log(35), hi=Math.log(Math.min(15000,sr/2));
  g.fillStyle=VC; g.textAlign='center'; g.font=lf+'px '+READ;
  for(let i=0;i<nb;i+=(bw<lf*3?2:1)){
    const f=Math.exp(lo+(hi-lo)*(i+0.5)/nb);
    g.fillText(f>=1000?(f/1000).toFixed(f>=10000?0:1).replace('.0','')+'k':String(Math.round(f/10)*10),pad+(i+0.5)*bw,bot+fz*0.9);
  }
  const ly=H*0.9, n2=28, lw2=(W-2*pad)/n2, litL=Math.round(level*n2);
  g.textAlign='left'; g.font=(fz*0.74)+'px '+READ; g.fillStyle=VC; g.fillText('LEVEL',pad,ly-fz*0.8);
  g.textAlign='right'; g.fillText('PEAK',W-pad,ly-fz*0.8);
  for(let s=0;s<n2;s++){
    const red=s>=n2-5, on=s<litL;
    g.fillStyle=on?(red?VR:VC):(red?VRD:VCD);
    FR.call(g,pad+s*lw2+lw2*0.12,ly,lw2*0.76,fz*0.75);
  }
  bloomFrom(cv,0.6);
}

/* ink styles: the mode is drawn as a white-on-black mask, then printed as ink on a light ground */
function inkPass(src,ink,dx,dy,amp,tile,sc,q){
  q=q||1;                                    /* q below 1 prints this layer on a smaller sheet and enlarges it: far cheaper, and soft ink hides it */
  const GW=W, GH=H; if(q!==1){ W=Math.max(2,Math.round(GW*q)); H=Math.max(2,Math.round(GH*q)); dx*=q; dy*=q; }
  const T=buf('ink'+q,W,H), x=T.x;
  x.setTransform(1,0,0,1,0,0);
  x.globalCompositeOperation='source-over'; x.fillStyle='#000'; x.fillRect(0,0,W,H);
  x.globalCompositeOperation='lighter';
  if(sc&&sc!==1) x.setTransform(sc,0,0,sc,W/2*(1-sc)+dx,H/2*(1-sc)+dy); else x.setTransform(1,0,0,1,dx,dy);
  for(let k=0;k<amp;k++) x.drawImage(src,0,0,W,H);
  x.setTransform(1,0,0,1,0,0);
  x.globalCompositeOperation='difference'; x.fillStyle='#fff'; x.fillRect(0,0,W,H);
  x.globalCompositeOperation='screen';
  if(tile){ x.fillStyle=x.createPattern(tile,'repeat'); x.fillRect(0,0,W,H); }
  x.fillStyle=ink; x.fillRect(0,0,W,H);
  W=GW; H=GH;
  G.globalCompositeOperation='multiply'; G.drawImage(T.c,0,0,W,H); G.globalCompositeOperation='source-over';
}
/* a beat counter that keeps ticking on a timer when no beats are being detected */
let pseudoBeats=0, lastPseudo=0;
const pbeat=t=>beatCount+pseudoBeats;
let htTile=null, grainTile=null;
function htMake(pat,amt,q){
  if(!htTile) htTile=document.createElement('canvas');
  const s=Math.max(4,Math.round((pat===2?9:5.5)*U*(q||1))); htTile.width=htTile.height=s;
  const x=htTile.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,s,s); x.fillStyle=x.strokeStyle='#000';
  if(pat===1){
    x.lineWidth=s*(0.2+0.4*amt); x.lineCap='square';
    for(let k=-1;k<=1;k++){ x.beginPath(); x.moveTo(k*s-1,s+1); x.lineTo((k+1)*s+1,-1); x.stroke(); }
  }else{ circ(x,s/2,s/2,s*(0.2+0.3*amt)); x.fill(); }
  return htTile;
}
function makeGrain(){
  grainTile=document.createElement('canvas'); grainTile.width=grainTile.height=128;
  const x=grainTile.getContext('2d'), id=x.createImageData(128,128);
  for(let i=0;i<id.data.length;i+=4){ const v=226+Math.random()*29; id.data[i]=v; id.data[i+1]=v-2; id.data[i+2]=v-6; id.data[i+3]=255; }
  x.putImageData(id,0,0);
}
const RISO=[[255,72,176],[0,120,191],[255,232,0],[0,169,92],[255,108,47],[118,91,167]];
function inks(n){
  const s=stops||RISO, L=s.length;
  const f=c=>(c[0]*0.3+c[1]*0.59+c[2]*0.11)>215?'rgb(34,34,34)':'rgb('+c[0]+','+c[1]+','+c[2]+')';
  return [f(s[n%L]),f(s[(n+1)%L])];
}
let prBeat=-1;
function printPost(t,fn){
  if(!grainTile) makeGrain();
  const pb=pbeat(t);
  const B=buf('pr',W,H); renderTo(B,U,fn,t);
  const E=buf('pre',W,H);
  /* each beat "prints" a halftone ghost of that moment under the live layer */
  if(E.fresh||pb!==prBeat){ prBeat=pb; E.x.globalCompositeOperation='copy'; E.x.drawImage(B.c,0,0); E.fresh=false; }
  G.globalCompositeOperation='source-over'; G.fillStyle='#f1ead9'; FR.call(G,0,0,W,H);
  const k=inks(pb>>1), o=(3+14*beat)*U, a=pb*2.399;
  inkPass(E.c,k[1],Math.cos(a)*o,Math.sin(a)*o,2,htMake((pb>>3)%3,Math.min(1,bass+beat*0.4),0.6),1+0.06*beat,0.6);
  inkPass(B.c,k[0],0,0,3,null,1);
  G.globalCompositeOperation='multiply'; G.fillStyle=G.createPattern(grainTile,'repeat'); FR.call(G,0,0,W,H);
  G.globalCompositeOperation='source-over';
}
/* poster: bold cut-paper compositions that swap every four beats */
function mPoster(t){
  fade(0.6);
  const pb=pbeat(t), comp=(pb>>2)%5, b=bands(16), m=Math.min(W,H), cx=W/2, cy=H/2, punch=1+beat*0.08;
  g.fillStyle=col(0,1); g.strokeStyle=col(0,1); g.lineJoin='miter';
  if(comp===0){
    const r=m*(0.15+bass*0.1)*punch, rot=pb*0.26+t*0.0002, w=TAU/16*0.32;
    circ(g,cx,cy,r); g.fill();
    for(let i=0;i<16;i++){
      const a=rot+i/16*TAU, r0=r*1.18, r1=r0+m*0.1+m*0.36*b[i];
      g.beginPath(); g.moveTo(cx+Math.cos(a-w)*r0,cy+Math.sin(a-w)*r0); g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);
      g.lineTo(cx+Math.cos(a+w)*r0,cy+Math.sin(a+w)*r0); g.closePath(); g.fill();
    }
  }else if(comp===1){
    const nx=W>H?8:5, cell=W/nx, ny=Math.max(3,Math.round(H/cell)), ch=H/ny;
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
      circ(g,(i+0.5)*cell,(j+0.5)*ch,Math.min(cell,ch)*0.46*(0.08+0.92*b[(i*3+j*5+pb)%16])*punch); g.fill();
    }
  }else if(comp===2){
    const n=9, bh=H/n;
    for(let i=0;i<n;i++){ const w=W*(0.04+0.86*b[(i*2+pb)%16]); FR.call(g,(i+pb)%2?W-w:0,i*bh+bh*0.24,w,bh*0.52); }
  }else if(comp===3){
    for(let i=5;i>=1;i--){
      g.lineWidth=m*0.03*(0.5+1.2*b[i*3])*punch;
      poly(cx,cy,m*0.085*i*punch,3+((pb+i)%4),t*0.0003*(i%2?1:-1)+pb*0.4); g.stroke();
    }
  }else{
    const rows=5, rh=H/rows, n=W>H?10:6;
    for(let r=0;r<rows;r++){
      const y0=r*rh+rh*0.85;
      g.beginPath(); g.moveTo(0,y0);
      for(let i=0;i<=n*2;i++) g.lineTo(i/(n*2)*W,y0-(i%2?rh*(0.06+0.74*b[(i+r*3+pb)%16]):0));
      g.lineTo(W,y0); g.closePath(); g.fill();
    }
  }
}
function meterPost(t,fn){
  const B=buf('mi',W,H); renderTo(B,U,fn,t);
  const gr=G.createRadialGradient(W/2,H*0.62,Math.min(W,H)*0.05,W/2,H*0.5,Math.max(W,H)*0.75);
  gr.addColorStop(0,'#fff6d8'); gr.addColorStop(0.55,'#f4d993'); gr.addColorStop(1,'#cf9c45');
  G.globalCompositeOperation='source-over'; G.fillStyle=gr; FR.call(G,0,0,W,H);
  inkPass(B.c,'#2b1a0a',0,0,2,null);
}

/* VU meters */
const vu=[0,0];
const VUT=[[-20,'20'],[-10,'10'],[-7,'7'],[-5,'5'],[-3,'3'],[-2,''],[-1,''],[0,'0'],[1,''],[2,''],[3,'3']];
const dbFrac=db=>(Math.pow(10,db/20)-0.1)/1.3125;
function drawMeter(x,y,w,h,val,label){
  const r=Math.min(w,h)*0.05, p=Math.min(w,h)*0.045, fx=x+p, fy=y+p, fw=w-2*p, fh=h-2*p;
  g.shadowColor='rgba(0,0,0,.6)'; g.shadowBlur=noGlow?0:14*U; g.shadowOffsetY=4*U;
  g.fillStyle='#08080a'; rrect(g,x,y,w,h,r); g.fill();
  g.shadowBlur=0; g.shadowOffsetY=0;
  const gr=g.createRadialGradient(fx+fw/2,fy+fh*1.05,fh*0.08,fx+fw/2,fy+fh*0.9,Math.max(fw,fh)*0.9);
  gr.addColorStop(0,'#fff8dc'); gr.addColorStop(0.5,'#f7dfa0'); gr.addColorStop(1,'#d7a64c');
  g.fillStyle=gr; rrect(g,fx,fy,fw,fh,r*0.6); g.fill();
  g.save(); rrect(g,fx,fy,fw,fh,r*0.6); g.clip();
  const cx=fx+fw/2, cy=fy+fh*1.04, R=Math.min(fw*0.54,fh*0.78), A=0.8, ang=f=>-Math.PI/2+(f*2-1)*A, F0=dbFrac(0);
  g.lineCap='butt';
  g.strokeStyle='#1d1408'; g.lineWidth=R*0.012; g.beginPath(); g.arc(cx,cy,R,ang(0),ang(F0)); g.stroke();
  g.strokeStyle='#c22a1b'; g.lineWidth=R*0.05; g.beginPath(); g.arc(cx,cy,R*0.981,ang(F0),ang(1)); g.stroke();
  g.textAlign='center'; g.textBaseline='middle'; g.font=(R*0.085)+'px '+LABEL;
  for(const tk of VUT){
    const a=ang(dbFrac(tk[0])), c=Math.cos(a), s=Math.sin(a), red=tk[0]>0, big=tk[1]!=='';
    g.strokeStyle=g.fillStyle=red?'#c22a1b':'#1d1408'; g.lineWidth=R*(big?0.014:0.008);
    g.beginPath(); g.moveTo(cx+c*R,cy+s*R); g.lineTo(cx+c*R*(big?1.08:1.045),cy+s*R*(big?1.08:1.045)); g.stroke();
    if(big) g.fillText(tk[1],cx+c*R*1.18,cy+s*R*1.18);
  }
  g.fillStyle='#1d1408'; g.fillText('-',cx+Math.cos(ang(0))*R*1.3,cy+Math.sin(ang(0))*R*1.24);
  g.fillStyle='#c22a1b'; g.fillText('+',cx+Math.cos(ang(1))*R*1.3,cy+Math.sin(ang(1))*R*1.24);
  g.fillStyle='#1d1408'; g.font=(R*0.17)+'px '+LABEL; g.fillText('VU',cx,cy-R*0.56);
  g.font=(R*0.062)+'px '+LABEL; g.fillText(label,cx,cy-R*0.4);
  const f=Math.max(0,Math.min(1.05,(val/0.22-0.1)/1.3125)), a=ang(f), c=Math.cos(a), s=Math.sin(a);
  g.shadowColor='rgba(60,30,0,.35)'; g.shadowBlur=noGlow?0:5*U; g.shadowOffsetX=3*U; g.shadowOffsetY=2*U;
  g.strokeStyle='#15100a'; g.lineWidth=Math.max(1.5*U,R*0.011); g.lineCap='round';
  g.beginPath(); g.moveTo(cx+c*R*0.1,cy+s*R*0.1); g.lineTo(cx+c*R*1.04,cy+s*R*1.04); g.stroke();
  g.shadowBlur=0; g.shadowOffsetX=0; g.shadowOffsetY=0;
  g.restore();
  g.fillStyle='#08080a'; FR.call(g,fx,fy+fh*0.84,fw,fh*0.16+1);
  const on=val>0.22, lx=fx+fw*0.9, ly=fy+fh*0.92, lr=Math.max(3*U,fh*0.03);
  if(on){ g.shadowColor='#ff3b2a'; g.shadowBlur=noGlow?0:12*U; }
  g.fillStyle=on?'#ff4a35':'#4a1511'; circ(g,lx,ly,lr); g.fill(); g.shadowBlur=0;
  g.fillStyle='#8d9194'; g.font=(fh*0.05)+'px '+LABEL; g.textAlign='right'; g.fillText('PEAK',lx-lr*2,ly);
  g.textAlign='left'; g.fillText(label,fx+fw*0.06,ly);
  g.textAlign='center';
}
function mVU(){
  const lg=g.createLinearGradient(0,0,0,H); lg.addColorStop(0,'#26282a'); lg.addColorStop(1,'#131415');
  g.globalCompositeOperation='source-over'; g.fillStyle=lg; FR.call(g,0,0,W,H);
  const tg=stereo?[rmsL*gain,rmsR*gain]:[bass*0.3,(mid*0.6+treb*0.4)*0.3];
  for(let i=0;i<2;i++) vu[i]+=(tg[i]-vu[i])*(tg[i]>vu[i]?0.22:0.09);
  const pad=Math.min(W,H)*0.06, port=H>W*1.05;
  let mw,mh;
  if(port){ mw=W-2*pad; mh=Math.min((H-3*pad)/2,mw*0.68); mw=Math.min(mw,mh/0.5);
    const x=(W-mw)/2; drawMeter(x,H/2-pad/2-mh,mw,mh,vu[0],stereo?'LEFT':'LOW'); drawMeter(x,H/2+pad/2,mw,mh,vu[1],stereo?'RIGHT':'HIGH'); }
  else{ mw=(W-3*pad)/2; mh=Math.min(H-2*pad,mw*0.68); mw=Math.min(mw,mh/0.5);
    const y=(H-mh)/2; drawMeter(W/2-pad/2-mw,y,mw,mh,vu[0],stereo?'LEFT':'LOW'); drawMeter(W/2+pad/2,y,mw,mh,vu[1],stereo?'RIGHT':'HIGH'); }
}

/* vinyl: a detailed deck seen from above - brushed plinth, strobe platter, a record whose grooves ripple out from the stylus, and a linear-tracking arm that cues, tracks and shivers with the music */
const ARM={D:Math.hypot(1.3,0.62),L:Math.hypot(1.3,0.62)*1.045,rest:1.2};   /* pivot-to-spindle and pivot-to-stylus distances, in platter radii */
function armPhiFor(r){ return Math.acos(Math.max(-1,Math.min(1,(ARM.D*ARM.D+ARM.L*ARM.L-r*r)/(2*ARM.D*ARM.L)))); }
function deck(){
  const panel=H>W*1.15?Math.min(H*0.07,W*0.13):0, R=Math.min(W*0.385,(H-panel)*0.455);
  const cx=2.72*R<=W?(W-2.72*R)/2+1.07*R:W*0.035+1.07*R, cy=(H-panel)/2;
  return {cx:cx,cy:cy,R:R,Rr:R*0.92,panel:panel,rot:performance.now()/1800*TAU,px:cx+1.3*R,py:cy-0.62*R};
}
function deckStatic(d){
  const B=buf('deck',W,H), key=[W,H,Math.round(d.R),Math.round(d.panel)].join();
  if(B.key===key) return B;
  B.key=key;
  const x=B.x, cx=d.cx, cy=d.cy, R=d.R;
  /* brushed aluminium */
  const lg=x.createLinearGradient(0,0,W,H); lg.addColorStop(0,'#e9ebec'); lg.addColorStop(0.5,'#c9cdcf'); lg.addColorStop(1,'#aeb3b6');
  x.fillStyle=lg; x.fillRect(0,0,W,H);
  let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let y=0;y<H;y+=Math.max(1,U)){ x.fillStyle='rgba('+(rnd()>0.5?'255,255,255':'0,0,0')+','+(0.02+rnd()*0.055)+')'; x.fillRect(0,y,W,Math.max(1,U)); }
  const hl=x.createRadialGradient(W*0.2,H*0.12,0,W*0.2,H*0.12,Math.max(W,H)*0.8); hl.addColorStop(0,'rgba(255,255,255,.28)'); hl.addColorStop(1,'rgba(0,0,0,.22)');
  x.fillStyle=hl; x.fillRect(0,0,W,H);
  /* bevelled edge */
  x.strokeStyle='rgba(255,255,255,.7)'; x.lineWidth=2*U; x.strokeRect(3*U,3*U,W-6*U,H-6*U);
  x.strokeStyle='rgba(0,0,0,.35)'; x.lineWidth=U; x.strokeRect(6*U,6*U,W-12*U,H-12*U);
  /* engraved lettering */
  x.textBaseline='middle'; x.textAlign='left';
  const top=cy-R*1.08, fz=Math.max(7*U,Math.min(R*0.085,top*0.3));
  if(top>fz*2.4){
    x.font=fz+'px '+LABEL; x.fillStyle='rgba(255,255,255,.6)'; x.fillText('P R I S M',14*U+U,top*0.42+U);
    x.fillStyle='#34383b'; x.fillText('P R I S M',14*U,top*0.42);
    x.font=(fz*0.34)+'px '+LABEL; x.fillStyle='#4a4f52'; x.fillText('DIRECT DRIVE TURNTABLE SYSTEM  -  33 RPM',14*U,top*0.42+fz*0.95);
  }
  /* platter well */
  x.shadowColor='rgba(0,0,0,.55)'; x.shadowBlur=22*U; x.shadowOffsetY=6*U;
  x.fillStyle='#0d0e0f'; circ(x,cx,cy,R*1.07); x.fill();
  x.shadowBlur=0; x.shadowOffsetY=0;
  x.strokeStyle='rgba(255,255,255,.55)'; x.lineWidth=1.5*U; circ(x,cx,cy,R*1.075); x.stroke();
  const pg=x.createRadialGradient(cx,cy,R*0.9,cx,cy,R*1.06); pg.addColorStop(0,'#2a2c2e'); pg.addColorStop(0.55,'#5d6164'); pg.addColorStop(1,'#1b1c1e');
  x.fillStyle=pg; circ(x,cx,cy,R*1.05); x.fill();
  /* tonearm base plate and arm rest, beside the platter */
  x.shadowColor='rgba(0,0,0,.45)'; x.shadowBlur=10*U; x.shadowOffsetY=4*U;
  const bg=x.createRadialGradient(d.px-R*0.05,d.py-R*0.05,0,d.px,d.py,R*0.2); bg.addColorStop(0,'#3a3c3f'); bg.addColorStop(1,'#141516');
  x.fillStyle=bg; circ(x,d.px,d.py,R*0.19); x.fill();
  x.shadowBlur=0; x.shadowOffsetY=0;
  x.strokeStyle='rgba(255,255,255,.2)'; x.lineWidth=U; circ(x,d.px,d.py,R*0.185); x.stroke();
  x.strokeStyle='rgba(0,0,0,.5)'; circ(x,d.px,d.py,R*0.13); x.stroke();
  const rth=Math.atan2(cy-d.py,cx-d.px)-armPhiFor(ARM.rest), rx=d.px+Math.cos(rth)*ARM.L*R*0.5, ry=d.py+Math.sin(rth)*ARM.L*R*0.5;
  x.save(); x.translate(rx,ry); x.rotate(rth);
  x.fillStyle='#1b1c1e'; rrect(x,-R*0.035,-R*0.06,R*0.07,R*0.12,R*0.015); x.fill();
  x.fillStyle='#2f3134'; rrect(x,-R*0.035,-R*0.028,R*0.07,R*0.056,R*0.01); x.fill();
  x.restore();
  /* level strip along the bottom edge */
  if(d.panel){
    const py=H-d.panel, ph=d.panel;
    const sg=x.createLinearGradient(0,py,0,H); sg.addColorStop(0,'#1d1f21'); sg.addColorStop(1,'#111213');
    x.fillStyle=sg; x.fillRect(0,py,W,ph);
    x.fillStyle='rgba(255,255,255,.35)'; x.fillRect(0,py,W,U);
    x.textAlign='left'; x.textBaseline='middle'; x.fillStyle='#8d9194'; x.font=Math.max(5*U,ph*0.24)+'px '+LABEL;
    x.fillText('LEVEL',W*0.05,py+ph*0.52);
  }
  return B;
}
/* the record surface: fine grooves, track gaps and the shiny edge. Drawn once per size. */
function recordStatic(Rr){
  const S=Math.ceil(Rr*2)+4, B=buf('rec',S,S), key=String(S);
  if(B.key===key) return B;
  B.key=key;
  const x=B.x, c=S/2;
  x.clearRect(0,0,S,S);
  const rg=x.createRadialGradient(c,c,Rr*0.3,c,c,Rr); rg.addColorStop(0,'#141415'); rg.addColorStop(0.6,'#0a0a0b'); rg.addColorStop(1,'#151517');
  x.fillStyle=rg; circ(x,c,c,Rr); x.fill();
  x.lineWidth=Math.max(0.6,U*0.6);
  for(let r=Rr*0.385;r<Rr*0.965;r+=Math.max(1.6,U*1.7)){ x.strokeStyle='rgba(255,255,255,'+(0.035+0.035*Math.abs(Math.sin(r*0.37)))+')'; circ(x,c,c,r); x.stroke(); }
  [0.52,0.66,0.81].forEach(f=>{ x.strokeStyle='#050506'; x.lineWidth=Rr*0.012; circ(x,c,c,Rr*f); x.stroke(); });
  x.strokeStyle='rgba(255,255,255,.16)'; x.lineWidth=U; circ(x,c,c,Rr*0.992); x.stroke();
  x.strokeStyle='rgba(255,255,255,.08)'; circ(x,c,c,Rr*0.375); x.stroke();
  return B;
}
function drawPlinth(d){
  G.globalCompositeOperation='copy'; G.drawImage(deckStatic(d).c,0,0); G.globalCompositeOperation='source-over';
  const cx=d.cx, cy=d.cy, R=d.R;
  /* strobe dots on the platter rim */
  for(let row=0;row<2;row++){
    const n=row?96:72, rr=R*(row?1.035:1.015);
    G.fillStyle=row?'#8f9396':'#c4c8ca';
    for(let i=0;i<n;i++){ const a=d.rot+i/n*TAU; FR.call(G,cx+Math.cos(a)*rr-U,cy+Math.sin(a)*rr-U,2*U,2*U); }
  }
  /* rubber mat under the record */
  G.fillStyle='#141516'; circ(G,cx,cy,R*0.985); G.fill();
}
let armPos=0.95, armLift=1, armPhi=armPhiFor(ARM.rest), armT=0, armClock=0;
function drawRecordTop(d){
  const cx=d.cx, cy=d.cy, Rr=d.Rr, R=d.R;
  /* light catching the grooves: two opposite soft wedges that stay still while the record turns */
  if(G.createConicGradient){
    const cg=G.createConicGradient(-0.75,cx,cy);
    [[0,0],[0.03,0.07],[0.06,0.2],[0.09,0.07],[0.12,0],[0.5,0],[0.53,0.07],[0.56,0.2],[0.59,0.07],[0.62,0],[1,0]].forEach(s=>cg.addColorStop(s[0],'rgba(255,255,255,'+s[1]+')'));
    G.fillStyle=cg; circ(G,cx,cy,Rr*0.99); G.fill();
  }
  /* label */
  const lr=Rr*0.34, lc=stops?stops[0]:[217,82,43], lc2=stops?stops[2%stops.length]:[40,40,44];
  const cover=kind==='file'&&playlist[trackIdx]?playlist[trackIdx].img:(spotOn()&&SPOT.img?SPOT.img:null);
  G.save(); G.translate(cx,cy); G.rotate(d.rot);
  if(cover&&cover.width&&cover.height){
    const sq=Math.min(cover.width,cover.height);
    G.save(); circ(G,0,0,lr); G.clip();
    G.drawImage(cover,(cover.width-sq)/2,(cover.height-sq)/2,sq,sq,-lr,-lr,lr*2,lr*2);
    G.restore();
  }else{
    G.fillStyle='rgb('+lc[0]+','+lc[1]+','+lc[2]+')'; circ(G,0,0,lr); G.fill();
    G.fillStyle='rgba('+lc2[0]+','+lc2[1]+','+lc2[2]+',.55)'; G.beginPath(); G.arc(0,0,lr,Math.PI*0.08,Math.PI*0.92); G.closePath(); G.fill();
    G.strokeStyle='rgba(0,0,0,.4)'; G.lineWidth=U; circ(G,0,0,lr*0.93); G.stroke(); circ(G,0,0,lr*0.6); G.stroke();
    G.fillStyle='rgba(0,0,0,.82)'; G.textAlign='center'; G.textBaseline='middle';
    G.font=(lr*0.25)+'px '+LABEL; G.fillText('PRISM',0,-lr*0.42);
    G.font=(lr*0.085)+'px '+LABEL; G.fillText('STEREO  -  33 RPM',0,-lr*0.16);
    G.fillStyle='rgba(255,255,255,.85)'; G.fillText('SIDE A',0,lr*0.5);
  }
  G.strokeStyle='rgba(0,0,0,.55)'; G.lineWidth=2*U; circ(G,0,0,lr); G.stroke();
  G.restore();
  const sp=G.createRadialGradient(cx-Rr*0.01,cy-Rr*0.01,0,cx,cy,Rr*0.04); sp.addColorStop(0,'#ffffff'); sp.addColorStop(1,'#8d9194');
  G.fillStyle=sp; circ(G,cx,cy,Rr*0.036); G.fill();

  /* S-shaped tonearm on a pivot beside the platter. It starts at the outer groove, takes five minutes to reach the run-out,
     then lifts, returns to the start and carries on. It parks on its rest when nothing is playing. */
  const now=performance.now(), dt=Math.min(0.1,Math.max(0,(now-(armClock||now))/1000)); armClock=now;
  const sf=spotFrac(), playing=sf!==null||(live&&!(kind==='file'&&trackPaused()));
  if(playing) armT+=dt; else armT=0;
  const CYC=300, RET=4, ph=sf!==null?sf*CYC:armT%(CYC+RET), returning=playing&&ph>CYC;   /* with Spotify linked the arm follows the real position in the track */
  const rStart=0.95*0.92, rEnd=0.40*0.92;
  const phiT=armPhiFor(!playing?ARM.rest:returning?rStart:rStart+(rEnd-rStart)*(ph/CYC));
  armPhi+=(phiT-armPhi)*0.055;
  armLift+=(((playing&&!returning&&Math.abs(phiT-armPhi)<0.012)?0:1)-armLift)*0.07;
  armPos=Math.sqrt(Math.max(0,ARM.D*ARM.D+ARM.L*ARM.L-2*ARM.D*ARM.L*Math.cos(armPhi)))/0.92;
  const px=d.px, py=d.py, Lp=ARM.L*R, th=Math.atan2(cy-py,cx-px)-armPhi;
  /* a slow, slight rise and fall as the record turns, shown only as a small change in the shadow */
  const ride=(0.5+0.5*Math.sin(d.rot))*(1-armLift), so=(2.2+1.3*ride+4*armLift)*U;
  const shadow=on=>{ G.shadowColor=on?'rgba(0,0,0,.36)':'transparent'; G.shadowBlur=on?(4+5*armLift)*U:0; G.shadowOffsetX=on?so*0.45:0; G.shadowOffsetY=on?so:0; };
  G.save(); G.translate(px,py); G.rotate(th); G.lineCap='round'; G.lineJoin='round';
  /* counterweight and its stub, behind the pivot */
  shadow(true);
  let cg2=G.createLinearGradient(0,-R*0.04,0,R*0.04); cg2.addColorStop(0,'#8f9396'); cg2.addColorStop(0.45,'#f2f3f3'); cg2.addColorStop(1,'#73777a');
  G.fillStyle=cg2; rrect(G,-R*0.44,-R*0.032,R*0.14,R*0.064,R*0.012); G.fill();
  cg2=G.createLinearGradient(0,-R*0.085,0,R*0.085); cg2.addColorStop(0,'#7d8184'); cg2.addColorStop(0.4,'#eceeee'); cg2.addColorStop(1,'#5f6366');
  G.fillStyle=cg2; rrect(G,-R*0.35,-R*0.085,R*0.2,R*0.17,R*0.02); G.fill();
  shadow(false);
  G.fillStyle='#1f2123'; FR.call(G,-R*0.175,-R*0.085,R*0.028,R*0.17);
  G.fillStyle='rgba(255,255,255,.55)'; for(let i=0;i<7;i++) FR.call(G,-R*0.171,-R*0.075+i*R*0.024,R*0.02,Math.max(1,U*0.8));
  /* the tube: straight from the pivot, then the S-bend out and back to the headshell collar */
  const tube=()=>{ G.beginPath(); G.moveTo(-R*0.15,0); G.lineTo(Lp*0.52,0); G.bezierCurveTo(Lp*0.64,0,Lp*0.64,-Lp*0.075,Lp*0.76,-Lp*0.075); G.lineTo(Lp*0.8,-Lp*0.075); };
  shadow(true); tube(); G.strokeStyle='#5c6063'; G.lineWidth=R*0.04; G.stroke(); shadow(false);
  tube(); G.strokeStyle='#c9cdcf'; G.lineWidth=R*0.029; G.stroke();
  tube(); G.strokeStyle='rgba(255,255,255,.95)'; G.lineWidth=R*0.009; G.stroke();
  /* pivot housing */
  shadow(true);
  let pg2=G.createRadialGradient(-R*0.02,-R*0.02,0,0,0,R*0.09); pg2.addColorStop(0,'#ffffff'); pg2.addColorStop(1,'#9a9ea1');
  G.fillStyle=pg2; circ(G,0,0,R*0.085); G.fill(); shadow(false);
  G.strokeStyle='rgba(0,0,0,.3)'; G.lineWidth=U; circ(G,0,0,R*0.085); G.stroke();
  G.fillStyle='#f6f7f7'; circ(G,0,0,R*0.05); G.fill();
  G.strokeStyle='rgba(0,0,0,.2)'; circ(G,0,0,R*0.05); G.stroke();
  /* collar, headshell, cartridge and finger lift */
  const hx=Lp*0.8, hy=-Lp*0.075, ha=Math.atan2(Lp*0.075,Lp*0.2), hl=Math.hypot(Lp*0.2,Lp*0.075);
  G.translate(hx,hy); G.rotate(ha);
  G.fillStyle='#d9dcde'; rrect(G,-R*0.035,-R*0.026,R*0.06,R*0.052,R*0.01); G.fill();
  G.strokeStyle='#1b1c1e'; G.lineWidth=R*0.013; G.beginPath(); G.moveTo(hl+R*0.01,-R*0.045); G.quadraticCurveTo(hl+R*0.03,-R*0.1,hl+R*0.015,-R*0.15); G.stroke();
  shadow(true); G.fillStyle='#26282a'; rrect(G,R*0.02,-R*0.05,hl+R*0.035,R*0.1,R*0.012); G.fill(); shadow(false);
  G.strokeStyle='rgba(255,255,255,.14)'; G.lineWidth=U; rrect(G,R*0.02+U,-R*0.05+U,hl+R*0.035-2*U,R*0.1-2*U,R*0.01); G.stroke();
  G.fillStyle='#8d9194'; circ(G,hl*0.45,-R*0.026,R*0.009); G.fill(); circ(G,hl*0.45,R*0.026,R*0.009); G.fill();
  G.restore();
  G.shadowColor='transparent'; G.shadowBlur=0; G.shadowOffsetX=0; G.shadowOffsetY=0;

  /* level ladder along the bottom edge */
  if(d.panel){
    const y0=H-d.panel, ph2=d.panel, n=28, x0l=W*0.2, wl=W*0.75, sw=wl/n, lit=Math.round(level*n);
    for(let i=0;i<n;i++){
      const red=i>=n-5; G.fillStyle=i<lit?(red?'#ff5a3c':'#7dffa0'):(red?'#3a1410':'#16301f');
      FR.call(G,x0l+i*sw+sw*0.15,y0+ph2*0.32,sw*0.7,ph2*0.36);
    }
  }
}
const grooveHist=[]; let grooveTick=0;
function mGrooves(){
  const d=deck(); drawPlinth(d);
  const cx=d.cx, cy=d.cy, Rr=d.Rr, P=96;
  const rec=recordStatic(Rr); G.drawImage(rec.c,cx-rec.c.width/2,cy-rec.c.height/2);
  /* take a snapshot of the sound for each new ripple */
  if(++grooveTick%2===0){
    const row=new Float32Array(P+1), step=Math.floor(wave.length/2/P); let e=0;
    for(let i=0;i<P;i++){ const v=(wave[i*step]-128)/128*Math.sin(Math.PI*i/(P-1)); row[i]=v; e+=v*v; }
    row[P]=Math.min(1,Math.sqrt(e/P)*4*gain+beat*0.5);
    grooveHist.unshift(row); if(grooveHist.length>30) grooveHist.pop();
  }
  /* ripples spread from the groove the stylus is in: outward over the music already played, and faintly inward */
  const rp=Rr*Math.max(0.42,Math.min(0.95,armPos)), dr=Rr*0.027, b=bands(40);
  G.save(); circ(G,cx,cy,Rr*0.97); G.clip();
  G.globalCompositeOperation='lighter'; G.lineJoin='round';
  for(let k=grooveHist.length-1;k>=0;k--){
    const row=grooveHist[k], age=k/30, en=row[P];
    for(const dir of [1,-1]){
      const r0=rp+dir*k*dr; if(r0>Rr*0.97||r0<Rr*0.37||(dir<0&&k===0)) continue;
      const amp=Rr*0.07*Math.min(2.2,gain)*(1-age*0.45);
      G.beginPath();
      for(let i=0;i<=P;i++){ const j=i%P, a=d.rot+j/P*TAU, r=r0+row[j]*amp; i?G.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r):G.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r); }
      G.strokeStyle=col(age*0.75,Math.min(1,(0.4+0.8*en)*(1-age*0.6))); G.lineWidth=(1.2+2.6*(1-age)*(0.5+en))*U; G.stroke();
    }
  }
  /* a ring of frequency spokes around the label makes each hit easy to see */
  const lr=Rr*0.34;
  G.lineCap='round'; G.lineWidth=Math.max(1.5*U,TAU*lr/40*0.42);
  for(let i=0;i<40;i++){
    const a=d.rot+i/40*TAU, len=Rr*(0.008+0.11*b[i]); G.strokeStyle=col(i/40,0.9);
    G.beginPath(); G.moveTo(cx+Math.cos(a)*lr*1.07,cy+Math.sin(a)*lr*1.07); G.lineTo(cx+Math.cos(a)*(lr*1.07+len),cy+Math.sin(a)*(lr*1.07+len)); G.stroke();
  }
  G.lineCap='butt'; G.globalCompositeOperation='source-over'; G.restore();
  drawRecordTop(d);
}
/* display modes that are drawn left to right. On the record they are bent into a ring instead: left to right runs round the
   record (mirrored, so there is no seam), and bottom to top runs from the label out to the rim, like a cut groove. */
const RING={Scope:1,Bars:1,Mirror:1,Blob:1,Ribbons:1,Terrain:1,Dots:1,Lobes:1,Spikes:1,Area:1};
function discPost(t,fn){
  const d=deck(), nm=MODES[mode]?MODES[mode][0]:'';
  drawPlinth(d);
  G.save(); circ(G,d.cx,d.cy,d.Rr); G.clip();
  if(RING[nm]){
    const r0=d.Rr*0.35, r1=d.Rr*0.985, bh=Math.max(8,Math.ceil(r1-r0)), bw=Math.max(64,Math.min(1400,Math.ceil(Math.PI*d.Rr*0.8)));
    const B=buf('ring',bw,bh); renderTo(B,U,fn,t);
    G.fillStyle='#000'; FR.call(G,d.cx-d.Rr,d.cy-d.Rr,d.Rr*2,d.Rr*2);
    const N=Math.max(120,Math.min(420,Math.round(d.Rr*1.3))), sw=Math.max(1,bw*2/N), wo=TAU*r1/N+1.2, spin=d.rot*0.12;
    for(let i=0;i<N;i++){
      const u=i/N, xu=u<0.5?u*2:(1-u)*2;
      G.save(); G.translate(d.cx,d.cy); G.rotate(u*TAU+spin);
      G.drawImage(B.c,xu*(bw-sw),0,sw,bh,-wo/2,-r1,wo,r1-r0); G.restore();
    }
  }else{
    const S=Math.ceil(d.Rr*2), B=buf('disc',S,S); renderTo(B,U,fn,t);
    G.drawImage(B.c,d.cx-d.Rr,d.cy-d.Rr);
  }
  G.strokeStyle='rgba(0,0,0,.3)'; G.lineWidth=U;
  for(let r=d.Rr*0.38;r<d.Rr;r+=4*U){ circ(G,d.cx,d.cy,r); G.stroke(); }
  G.strokeStyle='rgba(255,255,255,.16)'; circ(G,d.cx,d.cy,d.Rr*0.992); G.stroke();
  G.restore();
  drawRecordTop(d);
}

/* a spinning solid over a grid floor: filled for the console style, wireframe for vector */
const ICO_V=(()=>{ const p=(1+Math.sqrt(5))/2, n=Math.hypot(1,p);
  return [[-1,p,0],[1,p,0],[-1,-p,0],[1,-p,0],[0,-1,p],[0,1,p],[0,-1,-p],[0,1,-p],[p,0,-1],[p,0,1],[-p,0,-1],[-p,0,1]].map(v=>v.map(c=>c/n)); })();
const ICO_F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const STARS=Array.from({length:46},(_,i)=>[(Math.sin(i*12.9898)*43758.5453)%1,(Math.sin(i*78.233)*12543.123)%1].map(Math.abs));
let floorZ=0, solX=0, solY=0, solDir=1, solBC=-1;
const shock=[];
const SOLIDS=(()=>{ const q=1/Math.sqrt(3);
  return [
    {v:ICO_V,f:ICO_F},
    {v:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],f:[[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]},
    {v:[0,1,2,3,4,5,6,7].map(i=>[(i&4?1:-1)*q,(i&2?1:-1)*q,(i&1?1:-1)*q]),f:[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]},
    {v:[[q,q,q],[q,-q,-q],[-q,q,-q],[-q,-q,q]],f:[[0,1,2],[0,3,1],[0,2,3],[1,3,2]]}
  ]; })();
function mSolid(t){
  fade(0.5);
  const cx=W/2, cy=H*0.42, m=Math.min(W,H), hz=H*0.66;
  if(beatCount!==solBC){
    solBC=beatCount; shock.push({r:0.1,h:beatCount*0.17}); if(shock.length>6) shock.shift();
    if(beatCount%16===0) solDir=-solDir;
  }
  const sol=SOLIDS[(beatCount>>3)%SOLIDS.length], hue=beatCount*0.13;
  solX+=(0.005+level*0.03+beat*0.06)*solDir; solY+=(0.008+level*0.04+beat*0.09)*solDir;
  for(let i=0;i<STARS.length;i++){ const z=U*(1+(i%3===0?treb*3:0)+beat*1.5); g.fillStyle=col(i/46+hue,0.7); FR.call(g,STARS[i][0]*W,STARS[i][1]*hz*0.95,z,z); }
  floorZ=(floorZ+0.004+level*0.03)%1;
  g.lineWidth=U;
  for(let i=0;i<9;i++){ const z=(i+floorZ)/9, y=hz+(H-hz)*z*z; g.strokeStyle=col(0.55+hue,0.15+0.7*z); g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
  g.strokeStyle=col(0.55+hue,0.4+beat*0.5);
  for(let i=-9;i<=9;i++){ g.beginPath(); g.moveTo(cx+i*m*0.05,hz); g.lineTo(cx+i*m*0.5,H); g.stroke(); }
  for(const r of shock){
    r.r+=0.012+level*0.02; const al=Math.max(0,1-r.r/0.85);
    if(al<=0) continue;
    poly(cx,cy,r.r*m,6,solY); g.strokeStyle=col(r.h,al); g.lineWidth=(1+3*al)*U; g.stroke();
  }
  const b=bands(12), s=m*(0.17+bass*0.06+beat*0.04);
  const ca=Math.cos(solX), sa=Math.sin(solX), cb=Math.cos(solY), sb=Math.sin(solY);
  const P=sol.v.map((v,i)=>{
    const k=1+b[i%12]*0.6, x=v[0]*k, y=v[1]*k, z=v[2]*k, y2=y*ca-z*sa, z2=y*sa+z*ca, x2=x*cb+z2*sb, z3=-x*sb+z2*cb, f=3/(3+z3);
    return [cx+x2*s*f,cy+y2*s*f,z3,x2,y2];
  });
  const nf=sol.f.length;
  const faces=sol.f.map((f,i)=>({f:f,i:i,z:f.reduce((a,k)=>a+P[k][2],0)/f.length})).sort((p,q)=>q.z-p.z);
  g.lineJoin='round';
  for(const F of faces){
    const A=P[F.f[0]], B=P[F.f[1]], C=P[F.f[2]];
    g.beginPath(); F.f.forEach((k,j)=>{ j?g.lineTo(P[k][0],P[k][1]):g.moveTo(P[k][0],P[k][1]); }); g.closePath();
    if(WIRE){ g.strokeStyle=col(F.i/nf+hue,1); g.lineWidth=1.5*U; g.stroke(); continue; }
    const ux=B[3]-A[3], uy=B[4]-A[4], uz=B[2]-A[2], vx=C[3]-A[3], vy=C[4]-A[4], vz=C[2]-A[2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, nl=Math.hypot(nx,ny,nz)||1;
    const shade=0.25+0.75*Math.abs((nx*-0.4+ny*-0.6+nz*-0.7)/nl);
    g.fillStyle=col(F.i/nf+hue,1); g.fill();
    g.fillStyle='rgba(0,0,0,'+(1-shade).toFixed(3)+')'; g.fill();
  }
}

const STYLES={
  retro:  {name:'Retro',  bg:'3,10,6',      pal:'Phosphor', mode:'Scope'},
  modern: {name:'Modern', bg:'5,5,11',      pal:'Neon',     mode:'Radial'},
  vinyl:  {name:'Vinyl',  bg:'201,204,205', pal:'Sunset',   mode:'Grooves', sig:['Grooves',mGrooves,true], post:discPost, light:true},
  led:    {name:'LED',    bg:'6,3,3',       pal:'Ember',    mode:'Bars',                 post:ledPost},
  vector: {name:'Vector', bg:'0,0,0',       pal:'Neon',     mode:'Wireframe',sig:['Wireframe',mSolid,false], post:vectorPost, beatHue:0.09},
  console:{name:'Console',bg:'0,0,0',       pal:'Spectrum', mode:'Polygons',sig:['Polygons',mSolid,false], post:consolePost, beatHue:0.11},
  print:  {name:'Print',  bg:'241,234,217', pal:'Riso',     mode:'Poster',  sig:['Poster',mPoster,false], post:printPost, mono:true, light:true},
  vfd:    {name:'Fluoro', bg:'2,8,7',       mode:'Analyser',sig:['Analyser',mVfd,true],  post:vfdPost,    noPal:true},
  meter:  {name:'Meters', bg:'20,21,22',    mode:'Meters',  sig:['Meters',mVU,true],     post:meterPost,  mono:true, noPal:true, light:true}
};
let style='retro', hueBC=0;

let lookReady=false;      /* set once the saved look has been put back, so start-up does not overwrite it */
function saveLook(){ if(!lookReady) return; try{ const o=curLook(); o.c=combine?1:0; localStorage.setItem('prism-look',JSON.stringify(o)); }catch(e){} }
let mode=0, auto=false, lastSwitch=0, palTurn=0;      /* auto: off until switched on; the choice is remembered */
try{ auto=localStorage.getItem('prism-auto')==='1'; }catch(e){}
function setMode(i){
  mode=(i+MODES.length)%MODES.length; lastSwitch=performance.now(); clearReq=true;
  fade(1);
  /* layers that no longer make sense are dropped: the chosen mode itself, ones this screen style lacks, and any when the chosen mode fills the screen its own way */
  const keep=extra.filter(n=>combine&&!MODES[mode][2]&&n!==MODES[mode][0]&&MODES.some(m=>m[0]===n&&!m[2])); extra.length=0; keep.slice(-2).forEach(n=>extra.push(n));
  document.querySelectorAll('#modes button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===mode||extra.indexOf(MODES[k][0])>=0)));
  lastSwitchBeat=beatCount; refreshFavs(); modeUi(); saveLook(); refreshTabs();
}
/* choosing a display mode: normally it replaces the current one; with Combine on, up to three are layered */
function pickMode(i){
  if(!combine||MODES[i][2]||MODES[mode][2]){ extra.length=0; setMode(i); return; }
  const nm=MODES[i][0], at=extra.indexOf(nm);
  if(i===mode){ if(extra.length){ const top=extra.pop(); setMode(MODES.findIndex(m=>m[0]===top)); } return; }      /* pressing a lit key takes that layer away */
  if(at>=0){ extra.splice(at,1); setMode(mode); return; }
  extra.push(MODES[mode][0]); setMode(i);
}
function layered(t){
  const fns=extra.map(n=>MODES.find(m=>m[0]===n)).filter(Boolean).map(m=>m[1]); fns.push(MODES[mode][1]);
  for(let k=0;k<fns.length;k++){
    skipFade=k>0;                               /* only the bottom layer clears the screen, so the others are not wiped */
    try{ fns[k](t); }finally{ skipFade=false; }
    g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.shadowBlur=0; g.lineCap='butt'; g.lineJoin='miter';
  }
}
let lastTick=0;
function tick(t){
  if(t-lastTick<(document.hidden?28:6)) return;
  /* if frames keep arriving late, first drop the soft glow, then draw at a lower sharpness; recover when there is room to spare */
  { const dt=t-qPrev; qPrev=t;
    if(act>0.5&&!document.hidden&&!rec&&!pipOn&&dt<250){
      if(dt>24){ qSlow++; qFast=0; } else if(dt<18.5){ qFast++; if(qSlow>0) qSlow-=0.5; }
      if(qSlow>50){ qSlow=0; if(!noGlow) noGlow=true; else if(qual>0.5){ qual=Math.max(0.5,qual-0.15); qCeil=qual; resize(); } }
      else if(qFast>900){ qFast=0; if(qual<1&&qual+0.15<=qCeil+0.001){ qual=Math.min(1,qual+0.15); resize(); } else if(qual<qCeil-0.01||qCeil<1){ qCeil=Math.min(1,qCeil+0.15); } else if(noGlow&&qual>=1) noGlow=false; }
    } }
  lastTick=t;
  analyse(t);
  if(live){ KA+=kick*0.06; SA+=snare*0.06; HA+=hat*0.06; }
  { const run=live&&act>0.05&&!(kind==='file'&&trackPaused()); if(document.body.classList.contains('live')!==run) document.body.classList.toggle('live',run); }
  if(clearReq) wake(12);
  if(act===0&&t>dirty&&!(silentSince&&t-silentSince>4000&&t-silentSince<4400)) return;     /* silence: leave the last picture exactly as it is */
  drift=(drift+(0.0003+beat*0.0015)*(live?act:0))%1;
  if(beatCount!==hueBC){ hueBC=beatCount; const hs=STYLES[style].beatHue; if(hs) drift=(drift+hs)%1; }
  const st=STYLES[style], md=MODES[mode];
  if(clearReq){ G.globalCompositeOperation='source-over'; G.fillStyle='rgb('+st.bg+')'; FR.call(G,0,0,W,H); }
  const draw=extra.length&&!md[2]?layered:md[1];
  try{ if(md[2]||!st.post) draw(t); else st.post(t,draw); }catch(e){ oops(e); }
  clearReq=false;
  G.globalCompositeOperation='source-over'; G.globalAlpha=1; G.shadowBlur=0;
  if(pipPrimed&&(pipOn||frameNo%6===0)) pcx.drawImage(cv,0,0,PW,PH);
  if(silentSince && t-silentSince>4000){
    G.fillStyle=st.light?'#111':'rgba(242,241,247,.8)';
    g.font=(14*U)+'px ui-monospace,Menlo,monospace'; g.textAlign='center';
    g.fillText('NO SOUND REACHING THE MICROPHONE',W/2,H*0.5);
  }
  if(auto && !locked && live && autoDue(t)) autoNext();
  if(frameNo%20===0){ const bt=live&&bpm&&t-lastBeat<3500?bpm+' BPM':'', el=$('bpm'); if(el.textContent!==bt){ el.textContent=''; if(bt){ const n=document.createElement('b'); n.textContent=String(bpm); el.appendChild(n); el.appendChild(document.createTextNode(' BPM')); } } }
}
function frame(t){ tick(t); requestAnimationFrame(frame); }
['click','input','change','keydown','pointerup','visibilitychange'].forEach(ev=>document.addEventListener(ev,()=>wake(),true));
addEventListener('resize',()=>wake()); addEventListener('load',()=>wake(60));
setInterval(()=>{ if(document.hidden) tick(performance.now()); },33);

