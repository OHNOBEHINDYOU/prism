/* ---------- colour ---------- */
const PALS={
  Custom:['#ff2bd6','#ff9fea','#b81e9a','#ffc4f2'],
  Spectrum:null,
  Neon:['#00f5ff','#7b2ff7','#ff2bd6','#ffe600'],
  Sunset:['#ff5e3a','#ff2a68','#ffb347','#8e2de2'],
  Ocean:['#00c6ff','#0052ff','#00ffc8','#b4f8ff'],
  Aurora:['#00ff87','#60efff','#b967ff','#0061ff'],
  Phosphor:['#39ff88','#b6ffcf','#00d060','#8dffb0'],
  Amber:['#ffb000','#ffd98a','#ff7a00','#ffe9b8'],
  Ember:['#ff1e00','#ff7b00','#ffd000','#fff3b0'],
  Candy:['#ff9ff3','#feca57','#48dbfb','#ff6b6b'],
  Mono:['#ffffff','#8d8fa3','#e9e9f2','#5d5f73'],
  Vapour:['#ff71ce','#01cdfe','#b967ff','#05ffa1'],
  Ice:['#e8fbff','#7fdcff','#2f9bff','#bff3ff'],
  Ruby:['#ff1744','#ff6b81','#c4002b','#ffb3c0'],
  Cobalt:['#2979ff','#82b1ff','#0039cb','#c5dcff'],
  Violet:['#a855f7','#d8b4fe','#6d28d9','#f0abfc'],
  Rose:['#ff4f9a','#ffa3c7','#d81b72','#ffd6e6'],
  Gold:['#ffd700','#fff1a8','#c99700','#ffe66d'],
  Lime:['#b6ff00','#e4ff8a','#6fdc00','#f4ffc2'],
  Teal:['#00e5c8','#8ffff0','#009e8c','#c9fff7'],
  Forest:['#2ecc71','#a3d977','#0b7a4b','#d9f99d'],
  Fire:['#ff3d00','#ffea00','#ff9100','#00b0ff'],
  Dusk:['#3a1c71','#d76d77','#ffaf7b','#6a82fb'],
  Pastel:['#ffd1dc','#c1f0e0','#cdd9ff','#fff2b8'],
  Riso:['#ff48b0','#0078bf','#ffe800','#00a95c']
};
let stops=null, palName='Neon', drift=0;
function setPal(name){
  palName=name;
  const p=PALS[name];
  stops=p?p.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]):null;
  document.querySelectorAll('#pals button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===name)));
  $('cwRow').hidden=name!=='Custom';
  if(typeof refreshFavs==='function'&&document.body.dataset.style) refreshFavs();
  if(typeof saveLook==='function'&&document.body.dataset.style){ saveLook(); refreshTabs(); }
}
function col(t,a){
  if(a===undefined) a=1;
  if(MONO) return 'rgba(255,255,255,'+a+')';
  t=((t+drift)%1+1)%1;
  if(!stops) return 'hsla('+(t*360|0)+',95%,60%,'+a+')';
  const x=t*stops.length, i=Math.floor(x), f=x-i, A=stops[i%stops.length], B=stops[(i+1)%stops.length];
  return 'rgba('+(A[0]+(B[0]-A[0])*f|0)+','+(A[1]+(B[1]-A[1])*f|0)+','+(A[2]+(B[2]-A[2])*f|0)+','+a+')';
}
function colRGB(t){
  if(MONO) return [1,1,1];
  t=((t+drift)%1+1)%1;
  if(!stops){ const f=n=>{ const k=(n+t*12)%12; return 0.6-0.38*Math.max(-1,Math.min(k-3,9-k,1)); }; return [f(0),f(8),f(4)]; }
  const x=t*stops.length, i=Math.floor(x), fr=x-i, A=stops[i%stops.length], B=stops[(i+1)%stops.length];
  return [(A[0]+(B[0]-A[0])*fr)/255,(A[1]+(B[1]-A[1])*fr)/255,(A[2]+(B[2]-A[2])*fr)/255];
}
const FR=CanvasRenderingContext2D.prototype.fillRect, FILL=CanvasRenderingContext2D.prototype.fill;
let BGC='3,10,6', BGH='rgb(3,10,6)', MONO=false, WIRE=false, barsN=0;
let skipFade=false, combine=false; const extra=[];      /* extra: the other display modes drawn underneath the chosen one */
function fade(a){ if(skipFade) return; g.globalCompositeOperation='source-over'; g.fillStyle='rgba('+BGC+','+a+')'; FR.call(g,0,0,W,H); }
function poly(x,y,r,sides,rot){
  g.beginPath();
  for(let k=0;k<sides;k++){ const a=rot+k/sides*TAU; const px=x+Math.cos(a)*r, py=y+Math.sin(a)*r; k?g.lineTo(px,py):g.moveTo(px,py); }
  g.closePath();
}

