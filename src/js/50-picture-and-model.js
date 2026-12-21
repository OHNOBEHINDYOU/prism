/* ---------- picture modes: your own image, bent by the music ---------- */
const PG=40;
let pic=null, picSpin=0, picMorph=0;
function setPicture(src,w,h){
  const S=512, c=document.createElement('canvas'); c.width=c.height=S;
  const x=c.getContext('2d'), sq=Math.min(w,h);
  x.fillStyle='#000'; x.fillRect(0,0,S,S); x.drawImage(src,(w-sq)/2,(h-sq)/2,sq,sq,0,0,S,S);
  const tint=['#ff0000','#00ff00','#0000ff'].map(cl=>{
    const k=document.createElement('canvas'); k.width=k.height=S; const kx=k.getContext('2d');
    kx.drawImage(c,0,0); kx.globalCompositeOperation='multiply'; kx.fillStyle=cl; kx.fillRect(0,0,S,S); return k;
  });
  const sm=document.createElement('canvas'); sm.width=sm.height=PG;
  const sx=sm.getContext('2d',{willReadFrequently:true}); sx.drawImage(c,0,0,PG,PG);
  const d=sx.getImageData(0,0,PG,PG).data, cols=[], lum=new Float32Array(PG*PG);
  for(let i=0;i<PG*PG;i++){ cols[i]='rgb('+d[i*4]+','+d[i*4+1]+','+d[i*4+2]+')'; lum[i]=(d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11)/255; }
  pic={c:c,tint:tint,cols:cols,lum:lum};
}
function defaultPicture(){
  /* a stand-in until you choose your own: bright rings and a starburst */
  const S=512, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d');
  const bg=x.createLinearGradient(0,0,S,S); bg.addColorStop(0,'#1b0b3a'); bg.addColorStop(1,'#03203a'); x.fillStyle=bg; x.fillRect(0,0,S,S);
  const hues=['#ff2bd6','#ffb000','#00f5ff','#7b2ff7','#39ff88','#ff5e3a'];
  for(let i=0;i<18;i++){ x.fillStyle=hues[i%6]; x.beginPath(); x.moveTo(S/2,S/2); x.arc(S/2,S/2,S*0.72,i/18*TAU,(i+0.5)/18*TAU); x.closePath(); x.globalAlpha=0.5; x.fill(); }
  x.globalAlpha=1;
  for(let k=6;k>=1;k--){ x.fillStyle=hues[k%6]; x.beginPath(); x.arc(S/2,S/2,S*0.06*k,0,TAU); x.fill(); x.strokeStyle='#05050b'; x.lineWidth=5; x.stroke(); }
  x.fillStyle='#fff'; x.beginPath(); x.arc(S/2,S/2,S*0.03,0,TAU); x.fill();
  setPicture(c,S,S);
}
function mPic2D(t){
  if(!pic) defaultPicture();
  fade(0.5);
  const S=512, m=Math.min(W,H)*0.86*(1+beat*0.05+bass*0.04), x0=W/2-m/2, y0=H/2-m/2, fx=(pbeat(t)>>3)%4, b=bands(24), sp=beat*m*0.035+level*m*0.008;
  const pass=(src,dx)=>{
    if(fx<2){                                   /* slices that slide with the waveform, across or down */
      const n=48, sl=S/n, dl=m/n;
      for(let i=0;i<n;i++){
        const off=(wave[(i*21)%wave.length]-128)/128*m*0.09*Math.min(2.5,gain)*(0.3+level);
        if(fx===0) g.drawImage(src,0,i*sl,S,sl,x0+dx+off,y0+i*dl,m,dl+1); else g.drawImage(src,i*sl,0,sl,S,x0+dx+i*dl,y0+off,dl+1,m);
      }
    }else if(fx===2){                           /* tiles that swell and shrink with their band */
      const n=8, sl=S/n, dl=m/n;
      for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=0.5+0.7*b[(i*3+j*5)%24]; g.drawImage(src,i*sl,j*sl,sl,sl,x0+dx+(i+0.5)*dl-dl*k/2,y0+(j+0.5)*dl-dl*k/2,dl*k,dl*k); }
    }else{                                      /* rings that twist against each other */
      for(let k=6;k>=0;k--){
        g.save(); g.beginPath(); g.arc(W/2+dx,H/2,m/2*(k+1)/7,0,TAU); g.clip();
        g.translate(W/2+dx,H/2); g.rotate((k%2?1:-1)*(b[k*3]*1.3+beat*0.3)); g.drawImage(src,-m/2,-m/2,m,m); g.restore();
      }
    }
  };
  if(sp>1.5*U&&!MONO){                          /* on a hit the red, green and blue separate */
    g.globalCompositeOperation='lighter'; pass(pic.tint[0],-sp); pass(pic.tint[1],0); pass(pic.tint[2],sp); g.globalCompositeOperation='source-over';
  }else pass(pic.c,0);
}
/* ---------- model 3D: a real 3D model (.glb), drawn with WebGL and bent by the music ---------- */
const M4={
  mul(a,b){ const o=new Float32Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; },
  id(){ return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); },
  trs(t,q,s){
    const x=q[0],y=q[1],z=q[2],w=q[3];
    return new Float32Array([(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0, 2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0, 2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0, t[0],t[1],t[2],1]);
  },
  persp(fov,near,far){ const f=1/Math.tan(fov/2); return new Float32Array([f,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]); },
  view(ry,rx,dist){
    const cy=Math.cos(ry), sy=Math.sin(ry), cx=Math.cos(rx), sx=Math.sin(rx);
    return new Float32Array([cy,sx*sy,-cx*sy,0, 0,cx,sx,0, sy,-sx*cy,cx*cy,0, 0,0,-dist,1]);
  }
};
/* reads a .glb file into plain arrays grouped by material, baked into one pose and scaled to fit the screen */
async function readGLB(buf){
  const dv=new DataView(buf);
  if(buf.byteLength<20||dv.getUint32(0,true)!==0x46546C67) throw new Error('notglb');
  let off=12, json=null, binOff=-1;
  while(off+8<=buf.byteLength){
    const len=dv.getUint32(off,true), type=dv.getUint32(off+4,true);
    if(type===0x4E4F534A) json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,off+8,len)));
    else if(type===0x004E4942&&binOff<0) binOff=off+8;
    off+=8+len+((4-len%4)%4);
  }
  if(!json||!json.meshes) throw new Error('empty');
  const need=(json.extensionsRequired||[]).join(' ');
  if(/draco|meshopt/i.test(need)) throw new Error('packed');
  const CT={5120:[Int8Array,1,127],5121:[Uint8Array,1,255],5122:[Int16Array,2,32767],5123:[Uint16Array,2,65535],5125:[Uint32Array,4,1],5126:[Float32Array,4,1]};
  const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const acc=(i,keepInt)=>{
    const a=json.accessors[i], ct=CT[a.componentType], nc=NC[a.type]||1, out=keepInt?new Uint32Array(a.count*nc):new Float32Array(a.count*nc);
    if(a.bufferView===undefined||!ct) return out;
    const bv=json.bufferViews[a.bufferView]; if((bv.buffer||0)!==0||binOff<0) throw new Error('split');
    const base=binOff+(bv.byteOffset||0)+(a.byteOffset||0), stride=bv.byteStride||ct[1]*nc, norm=a.normalized&&!keepInt?1/ct[2]:0;
    const get=ct[0]===Float32Array?'getFloat32':ct[0]===Uint32Array?'getUint32':ct[0]===Uint16Array?'getUint16':ct[0]===Int16Array?'getInt16':ct[0]===Uint8Array?'getUint8':'getInt8';
    for(let k=0;k<a.count;k++) for(let c=0;c<nc;c++){ const v=dv[get](base+k*stride+c*ct[1],true); out[k*nc+c]=norm?Math.max(-1,v*norm):v; }
    return out;
  };
  const groups=new Map(); let tris=0;
  const grp=m=>{ if(!groups.has(m)) groups.set(m,{P:[],N:[],U:[],I:[],n:0}); return groups.get(m); };
  const walk=(ni,parent,depth)=>{
    const nd=json.nodes[ni]; if(!nd||depth>64) return;
    const local=nd.matrix?new Float32Array(nd.matrix):M4.trs(nd.translation||[0,0,0],nd.rotation||[0,0,0,1],nd.scale||[1,1,1]), w=M4.mul(parent,local);
    if(nd.mesh!==undefined&&json.meshes[nd.mesh]) for(const pr of json.meshes[nd.mesh].primitives||[]){
      if((pr.mode!==undefined&&pr.mode!==4)||!pr.attributes||pr.attributes.POSITION===undefined) continue;
      if(pr.extensions&&pr.extensions.KHR_draco_mesh_compression) throw new Error('packed');
      const p=acc(pr.attributes.POSITION), n=p.length/3, nr=pr.attributes.NORMAL!==undefined?acc(pr.attributes.NORMAL):null, uv=pr.attributes.TEXCOORD_0!==undefined?acc(pr.attributes.TEXCOORD_0):null;
      let ix=pr.indices!==undefined?acc(pr.indices,true):null; if(!ix){ ix=new Uint32Array(n); for(let k=0;k<n;k++) ix[k]=k; }
      const P=new Float32Array(n*3), N=new Float32Array(n*3), U=new Float32Array(n*2);
      for(let k=0;k<n;k++){
        const x=p[k*3], y=p[k*3+1], z=p[k*3+2];
        P[k*3]=w[0]*x+w[4]*y+w[8]*z+w[12]; P[k*3+1]=w[1]*x+w[5]*y+w[9]*z+w[13]; P[k*3+2]=w[2]*x+w[6]*y+w[10]*z+w[14];
        if(nr){ const a=nr[k*3], b=nr[k*3+1], c=nr[k*3+2]; N[k*3]=w[0]*a+w[4]*b+w[8]*c; N[k*3+1]=w[1]*a+w[5]*b+w[9]*c; N[k*3+2]=w[2]*a+w[6]*b+w[10]*c; }
        if(uv){ U[k*2]=uv[k*2]; U[k*2+1]=uv[k*2+1]; }
      }
      if(!nr) for(let k=0;k+2<ix.length;k+=3){      /* no normals in the file: work them out from the faces */
        const a=ix[k]*3, b=ix[k+1]*3, c=ix[k+2]*3, ux=P[b]-P[a], uy=P[b+1]-P[a+1], uz=P[b+2]-P[a+2], vx=P[c]-P[a], vy=P[c+1]-P[a+1], vz=P[c+2]-P[a+2];
        const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
        for(const q of [a,b,c]){ N[q]+=nx; N[q+1]+=ny; N[q+2]+=nz; }
      }
      const G=grp(pr.material===undefined?-1:pr.material), base=G.n;
      if(base){ for(let k=0;k<ix.length;k++) ix[k]+=base; }
      G.P.push(P); G.N.push(N); G.U.push(U); G.I.push(ix); G.n+=n; tris+=ix.length/3;
      if(tris>3000000) throw new Error('big');
    }
    for(const c of nd.children||[]) walk(c,w,depth+1);
  };
  const sc=json.scenes&&json.scenes[json.scene||0], roots=sc&&sc.nodes?sc.nodes:(json.nodes||[]).map((_,i)=>i).filter(i=>!(json.nodes||[]).some(n=>(n.children||[]).indexOf(i)>=0));
  for(const r of roots) walk(r,M4.id(),0);
  if(!tris) throw new Error('empty');
  const join=(parts,T)=>{ let len=0; for(const q of parts) len+=q.length; const o=new T(len); let at=0; for(const q of parts){ o.set(q,at); at+=q.length; } return o; };
  let lo=[1e30,1e30,1e30], hi=[-1e30,-1e30,-1e30];
  const out=[];
  for(const [mi,G] of groups){
    const P=join(G.P,Float32Array), N=join(G.N,Float32Array);
    for(let k=0;k<P.length;k+=3) for(let c=0;c<3;c++){ const v=P[k+c]; if(v<lo[c]) lo[c]=v; if(v>hi[c]) hi[c]=v; }
    for(let k=0;k<N.length;k+=3){ const l=Math.hypot(N[k],N[k+1],N[k+2])||1; N[k]/=l; N[k+1]/=l; N[k+2]/=l; }
    const mt=(json.materials||[])[mi]||{}, pbr=mt.pbrMetallicRoughness||{}, sg=(mt.extensions||{}).KHR_materials_pbrSpecularGlossiness||{};
    const ti=pbr.baseColorTexture||sg.diffuseTexture, tx=ti&&(json.textures||[])[ti.index], im=tx&&tx.source!==undefined?(json.images||[])[tx.source]:null;
    let blob=null;
    if(im&&im.bufferView!==undefined&&binOff>=0){ const bv=json.bufferViews[im.bufferView]; blob=new Blob([new Uint8Array(buf,binOff+(bv.byteOffset||0),bv.byteLength)],{type:im.mimeType||'image/png'}); }
    else if(im&&im.uri&&im.uri.indexOf('data:')===0){ try{ blob=await (await fetch(im.uri)).blob(); }catch(e){} }
    let img=null;
    if(blob){ try{ img=await new Promise((ok,no)=>{ const u=URL.createObjectURL(blob), el=new Image(); el.onload=()=>{ URL.revokeObjectURL(u); ok(el); }; el.onerror=()=>{ URL.revokeObjectURL(u); no(); }; el.src=u; }); }catch(e){ img=null; } }
    out.push({P:P,N:N,U:join(G.U,Float32Array),I:join(G.I,Uint32Array),n:G.n,col:pbr.baseColorFactor||sg.diffuseFactor||[1,1,1,1],img:img,cut:mt.alphaMode==='MASK'||mt.alphaMode==='BLEND'});
  }
  const ctr=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2]; let far=1e-9;
  for(const G of out) for(let q=0;q<G.P.length;q+=3){ const d=Math.hypot(G.P[q]-ctr[0],G.P[q+1]-ctr[1],G.P[q+2]-ctr[2]); if(d>far) far=d; }
  const k=0.75/far;
  for(const G of out) for(let q=0;q<G.P.length;q+=3){ G.P[q]=(G.P[q]-ctr[0])*k; G.P[q+1]=(G.P[q+1]-ctr[1])*k; G.P[q+2]=(G.P[q+2]-ctr[2])*k; }
  return {groups:out,tris:tris};
}
/* the stand-in until you choose your own: a knotted tube with a band of colour running along it */
function builtInModel(){
  const SU=220, SV=20, n=(SU+1)*(SV+1), P=new Float32Array(n*3), N=new Float32Array(n*3), U=new Float32Array(n*2), I=new Uint32Array(SU*SV*6);
  const curve=u=>{ const a=u*TAU, r=0.52+0.2*Math.cos(3*a); return [r*Math.cos(2*a),0.26*Math.sin(3*a),r*Math.sin(2*a)]; };
  let q=0;
  for(let i=0;i<=SU;i++){
    const u=i/SU, c=curve(u), d=curve(u+0.001), T=[d[0]-c[0],d[1]-c[1],d[2]-c[2]], tl=Math.hypot(T[0],T[1],T[2]); T[0]/=tl; T[1]/=tl; T[2]/=tl;
    let B=[T[1]*c[2]-T[2]*c[1],T[2]*c[0]-T[0]*c[2],T[0]*c[1]-T[1]*c[0]]; const bl=Math.hypot(B[0],B[1],B[2])||1; B=[B[0]/bl,B[1]/bl,B[2]/bl];
    const Nn=[B[1]*T[2]-B[2]*T[1],B[2]*T[0]-B[0]*T[2],B[0]*T[1]-B[1]*T[0]];
    for(let j=0;j<=SV;j++,q++){
      const a=j/SV*TAU, ca=Math.cos(a), sa=Math.sin(a), nx=Nn[0]*ca+B[0]*sa, ny=Nn[1]*ca+B[1]*sa, nz=Nn[2]*ca+B[2]*sa;
      P[q*3]=c[0]+nx*0.13; P[q*3+1]=c[1]+ny*0.13; P[q*3+2]=c[2]+nz*0.13; N[q*3]=nx; N[q*3+1]=ny; N[q*3+2]=nz; U[q*2]=u; U[q*2+1]=j/SV;
    }
  }
  q=0;
  for(let i=0;i<SU;i++) for(let j=0;j<SV;j++){ const a=i*(SV+1)+j, b=a+SV+1; I[q++]=a; I[q++]=b; I[q++]=a+1; I[q++]=a+1; I[q++]=b; I[q++]=b+1; }
  const c=document.createElement('canvas'); c.width=256; c.height=4; const x=c.getContext('2d'), gr=x.createLinearGradient(0,0,256,0);
  ['#ff2bd6','#ffb000','#39ff88','#00f5ff','#7b2ff7','#ff2bd6'].forEach((h,k)=>gr.addColorStop(k/5,h)); x.fillStyle=gr; x.fillRect(0,0,256,4);
  return {groups:[{P:P,N:N,U:U,I:I,n:n,col:[1,1,1,1],img:c,cut:false}],tris:I.length/3};
}
/* ready-made models kept with the page: name on the list, and how far the view tilts down on to each */
const MDL_SETS={turntable:['Turntable',0.8],amplifier:['Amplifier',0.35],oscilloscope:['Oscilloscope',0.3],playstation:['PlayStation',0.7],speaker:['Speaker',0.2],headphones:['Headphones',0.15],system:['Whole system',0.25]};
const MDL={pick:'',tilt:0.25,busy:'',hasOwn:false,data:null,own:false,gl:null,cv:null,prog:null,loc:null,gpu:null,dead:false,tried:false,spin:0,fx:[1,0,0,0],pts:null,err:''};
function mdlGL(){
  if(MDL.gl||MDL.dead) return MDL.gl;
  try{
    const c=document.createElement('canvas'); c.width=c.height=1024;
    const o={alpha:true,antialias:true,premultipliedAlpha:true,depth:true}, gl=c.getContext('webgl2',o)||c.getContext('webgl',o);
    if(!gl) throw new Error('nogl');
    const two=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;
    if(!two&&!gl.getExtension('OES_element_index_uint')) throw new Error('nogl');
    const sh=(type,src)=>{ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)||'shader'); return s; };
    const vs=`attribute vec3 aP; attribute vec3 aN; attribute vec2 aU;
uniform mat4 uMV; uniform mat4 uPr; uniform float uT; uniform float uBass; uniform float uBeat; uniform float uMid; uniform float uTreb; uniform float uSn; uniform float uHat; uniform vec4 uFx;
varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main(){
  vec3 p=aP; vec3 n=aN; vec3 rd=normalize(aP+vec3(0.0001));
  float rip=sin(p.y*9.0-uT*4.0)*0.5+0.5;
  p+=rd*(0.55+0.45*uFx.x)*(0.14*uBass*rip+0.06*uBeat);
  float a=(0.5+0.5*uFx.y)*p.y*1.9*sin(uT*0.9)*uMid;
  float c=cos(a); float s=sin(a); mat2 r=mat2(c,-s,s,c); p.xz=r*p.xz; n.xz=r*n.xz;
  float band=floor(p.y*7.0+uT*0.7); float h=fract(sin(band*91.7)*43758.5);
  p.x+=(0.4+0.6*uFx.z)*(h-0.5)*0.36*uSn;
  float nz=fract(sin(dot(floor(aP*13.0),vec3(12.9,78.2,37.7)))*43758.5);
  p+=rd*(0.4+0.6*uFx.w)*nz*(0.11*uTreb+0.14*uHat);
  p*=1.0+0.05*uBeat;
  vec4 mv=uMV*vec4(p,1.0); vP=mv.xyz; vN=mat3(uMV[0].xyz,uMV[1].xyz,uMV[2].xyz)*n; vU=aU; gl_Position=uPr*mv;
}`;
    const fs=`precision mediump float;
uniform sampler2D uTex; uniform vec4 uCol; uniform float uHasTex; uniform float uMode; uniform float uPulse; uniform float uCut; uniform vec3 uRim;
varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main(){
  vec4 base=uCol; if(uHasTex>0.5) base*=texture2D(uTex,vU);
  if(uCut>0.5&&base.a<0.35) discard;
  vec3 n=normalize(vN); vec3 v=normalize(-vP); if(dot(n,v)<0.0) n=-n;
  vec3 l=normalize(vec3(0.4,0.7,0.6));
  float d=max(dot(n,l),0.0); float sp=pow(max(dot(n,normalize(l+v)),0.0),32.0); float rim=pow(1.0-max(dot(n,v),0.0),2.5);
  vec3 c=base.rgb*(0.4+0.75*d)+vec3(sp*0.25)+uRim*rim*(0.3+0.9*uPulse);
  if(uMode>1.5) gl_FragColor=vec4(uRim*(rim*1.5+0.1),1.0);
  else if(uMode>0.5){ float L=clamp(dot(c,vec3(0.3,0.59,0.11)),0.0,1.0); gl_FragColor=vec4(L,L,L,L); }
  else gl_FragColor=vec4(min(c,vec3(1.0)),1.0);
}`;
    const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));
    gl.bindAttribLocation(pr,0,'aP'); gl.bindAttribLocation(pr,1,'aN'); gl.bindAttribLocation(pr,2,'aU'); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error('link');
    const loc={}; ['uMV','uPr','uT','uBass','uBeat','uMid','uTreb','uFx','uTex','uCol','uHasTex','uMode','uCut','uRim','uPulse','uSn','uHat'].forEach(k=>loc[k]=gl.getUniformLocation(pr,k));
    c.addEventListener('webglcontextlost',e=>{ e.preventDefault(); MDL.gpu=null; MDL.gl=null; },false);
    MDL.gl=gl; MDL.cv=c; MDL.prog=pr; MDL.loc=loc; MDL.two=two;
  }catch(e){ MDL.dead=true; MDL.gl=null; if(TEST) window.__prismModelGL=String(e&&e.message||e); }
  return MDL.gl;
}
function mdlUpload(){
  const gl=MDL.gl, d=MDL.data; if(!gl||!d) return;
  if(MDL.gpu) for(const G of MDL.gpu){ gl.deleteBuffer(G.p); gl.deleteBuffer(G.n); gl.deleteBuffer(G.u); gl.deleteBuffer(G.i); if(G.tex) gl.deleteTexture(G.tex); }
  const mk=(target,arr)=>{ const b=gl.createBuffer(); gl.bindBuffer(target,b); gl.bufferData(target,arr,gl.STATIC_DRAW); return b; };
  MDL.gpu=d.groups.map(G=>{
    let tex=null;
    if(G.img){
      let src=G.img; const w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, lim=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
      const pot=v=>Math.min(lim,Math.pow(2,Math.round(Math.log2(Math.max(1,v)))));
      if(w>lim||h>lim||!MDL.two){ const k=document.createElement('canvas'); k.width=pot(w); k.height=pot(h); k.getContext('2d').drawImage(src,0,0,k.width,k.height); src=k; }
      tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      try{ gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); }
      catch(e){ gl.deleteTexture(tex); tex=null; }
    }
    return {p:mk(gl.ARRAY_BUFFER,G.P),n:mk(gl.ARRAY_BUFFER,G.N),u:mk(gl.ARRAY_BUFFER,G.U),i:mk(gl.ELEMENT_ARRAY_BUFFER,G.I),count:G.I.length,tex:tex,col:G.col,cut:G.cut};
  });
}
function mdlSet(data,own){
  MDL.data=data; MDL.own=own; MDL.gpu=null;
  /* a thin sample of points, used to draw the model on devices without WebGL */
  let total=0; for(const G of data.groups) total+=G.n; const step=Math.max(1,Math.ceil(total/2600)), pts=[];
  for(const G of data.groups) for(let k=0;k<G.n;k+=step) pts.push(G.P[k*3],G.P[k*3+1],G.P[k*3+2]);
  MDL.pts=new Float32Array(pts);
  if(TEST) window.__prismModel={pick:MDL.pick,own:own,tris:data.tris,groups:data.groups.length,textured:data.groups.filter(G=>G.img).length};
}
const MDLDB={
  open(){ return new Promise((ok,no)=>{ try{ const r=indexedDB.open('prism',1); r.onupgradeneeded=()=>r.result.createObjectStore('files'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }catch(e){ no(e); } }); },
  async put(v){ try{ const db=await this.open(); await new Promise((ok,no)=>{ const tx=db.transaction('files','readwrite'); v===null?tx.objectStore('files').delete('model'):tx.objectStore('files').put(v,'model'); tx.oncomplete=ok; tx.onerror=no; tx.onabort=no; }); db.close(); return true; }catch(e){ return false; } },
  async get(){ try{ const db=await this.open(); const v=await new Promise((ok,no)=>{ const r=db.transaction('files').objectStore('files').get('model'); r.onsuccess=()=>ok(r.result||null); r.onerror=no; }); db.close(); return v; }catch(e){ return null; } }
};
const MDL_ERR={notglb:'That is not a .glb file. From a download page, choose the GLB version.',packed:'That model is compressed in a way Prism cannot read. Try another GLB version of it.',split:'That model keeps its data in separate files. Choose a single .glb file instead.',big:'That model is too detailed for Prism. Try a simpler one.',empty:'No 3D shape was found in that file.'};
async function mdlLoad(buf,keep){
  try{
    const data=await readGLB(buf); MDL.busy=''; mdlSet(data,true); MDL.hasOwn=true; mdlPick('own'); say('');
    if(keep){ const saved=buf.byteLength<=80e6&&await MDLDB.put(buf); if(!saved) say('Model loaded. It is too large to keep, so choose it again after closing the page.'); }
  }catch(e){
    MDL.err=String(e&&e.message||e); if(TEST) window.__prismModelErr=MDL.err;
    if(keep) say(MDL_ERR[MDL.err]||'That model could not be read. A .glb file works best.');
  }
  if(typeof modeUi==='function') modeUi();
}
function mdlPick(name){ MDL.pick=name; if(window.__prismModel) window.__prismModel.pick=name; MDL.tilt=MDL_SETS[name]?MDL_SETS[name][1]:0.25; try{ localStorage.setItem('prism-model',name); }catch(e){} if(typeof modeUi==='function') modeUi(); wake(); }
async function mdlPreset(name,quiet){
  if(!MDL_SETS[name]||MDL.busy===name) return;
  MDL.busy=name; if(!quiet) say('Loading the '+MDL_SETS[name][0].toLowerCase()+'...');
  try{
    const r=await fetch('models/'+name+'.glb'); if(!r.ok) throw new Error('missing');
    const data=await readGLB(await r.arrayBuffer());
    if(MDL.busy!==name) return;                  /* another model was chosen meanwhile */
    mdlSet(data,false); mdlPick(name); if(!quiet) say('');
  }catch(e){
    if(MDL.busy!==name) return;
    if(!MDL.data||MDL.pick!=='knot'&&!MDL.pick){ mdlSet(builtInModel(),false); mdlPick('knot'); }
    if(!quiet) say('That model could not be loaded. It needs the hosted page and, the first time, a connection.');
  }
  if(MDL.busy===name) MDL.busy='';
  if(typeof modeUi==='function') modeUi();
}
function mModel(t){
  if(!MDL.data) mdlSet(builtInModel(),false);
  if(!MDL.tried){
    /* first use: bring back whichever model was showing last time */
    MDL.tried=true; let want='turntable'; try{ want=localStorage.getItem('prism-model')||want; }catch(e){}
    MDLDB.get().then(v=>{
      MDL.hasOwn=!!(v&&v.byteLength);
      if(MDL.pick) return;                       /* something was chosen while this was being looked up */
      if(want==='own'&&MDL.hasOwn) mdlLoad(v,false); else if(MDL_SETS[want]) mdlPreset(want,true); else mdlPick('knot');
      if(typeof modeUi==='function') modeUi();
    });
  }
  fade(0.55);
  const m=Math.min(W,H), cx=W/2, cy=H/2, target=(pbeat(t)>>3)%4;
  for(let k=0;k<4;k++) MDL.fx[k]+=((k===target?1:0)-MDL.fx[k])*0.06;     /* the way it bends changes every eight beats */
  MDL.spin+=(0.004+level*0.02+kick*0.03)*(live?act:0);
  const rx=MDL.tilt+0.15*Math.sin(t*0.0003), gl=mdlGL();
  if(gl){
    if(!MDL.gpu) mdlUpload();
    const L=MDL.loc, rim=colRGB(0.55);
    gl.viewport(0,0,MDL.cv.width,MDL.cv.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(MDL.prog);
    gl.uniformMatrix4fv(L.uMV,false,M4.view(MDL.spin,rx,3.5)); gl.uniformMatrix4fv(L.uPr,false,M4.persp(0.66,0.1,20));
    gl.uniform1f(L.uT,(t*0.001)%1000); gl.uniform1f(L.uBass,Math.min(1.5,bass)); gl.uniform1f(L.uBeat,kick); gl.uniform1f(L.uPulse,beat); gl.uniform1f(L.uSn,snare); gl.uniform1f(L.uHat,hat); gl.uniform1f(L.uMid,Math.min(1.5,mid)); gl.uniform1f(L.uTreb,Math.min(1.5,treb));
    gl.uniform4fv(L.uFx,MDL.fx); gl.uniform1f(L.uMode,MONO?1:WIRE?2:0); gl.uniform3fv(L.uRim,rim); gl.uniform1i(L.uTex,0);
    for(let pass=0;pass<2;pass++){ if(pass){ gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2,-2); }
    for(const G of MDL.gpu||[]){
      if(!!G.cut!==!!pass) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER,G.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,G.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,G.u); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,2,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.i);
      gl.uniform4fv(L.uCol,G.col); gl.uniform1f(L.uHasTex,G.tex?1:0); gl.uniform1f(L.uCut,G.cut?1:0);
      if(G.tex){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,G.tex); }
      gl.drawElements(gl.TRIANGLES,G.count,gl.UNSIGNED_INT,0);
    } }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high';
    g.drawImage(MDL.cv,cx-m/2,cy-m/2,m,m);
  }else{
    /* no WebGL on this device: show the model as a cloud of points instead */
    const P=MDL.pts, cyw=Math.cos(MDL.spin), syw=Math.sin(MDL.spin), cxw=Math.cos(rx), sxw=Math.sin(rx), k=1+0.1*bass+0.06*beat, sz=Math.max(1.5,m*0.006);
    for(let q=0;q<P.length;q+=3){
      const x=P[q]*k, y=P[q+1]*k, z=P[q+2]*k, x2=x*cyw+z*syw, z2=-x*syw+z*cyw, y2=y*cxw-z2*sxw, z3=y*sxw+z2*cxw, f=3.5/(3.5-z3)*0.8;
      g.fillStyle=col(0.3+z3*0.3,0.9); g.fillRect(cx+x2*m*0.5*f-sz/2,cy-y2*m*0.5*f-sz/2,sz,sz);
    }
  }
}
const GENERIC=[['Scope',mScope],['Bars',mBars],['Radial',mRadial],['Mirror',mMirror],['Blob',mBlob],['Ferrofluid',mFerro],['Particles',mParticles],['Kaleidoscope',mKaleido],['Tunnel',mTunnel],['Ribbons',mRibbons],['Orbs',mOrbs],['Terrain',mTerrain],['X-Y',mXY],['Dots',mDots],['Lobes',mLobes],['Spikes',mSpikes],['Area',mArea],['Contours',mContours],['Disc 3D',mDisc],['Picture 2D',mPic2D],['Model 3D',mModel]];
let MODES=GENERIC.slice();

