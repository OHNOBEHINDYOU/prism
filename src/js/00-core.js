(()=>{
const $=id=>document.getElementById(id);
const TEST=location.hash==='#test';      /* the page's own checks open it with #test; nothing below is exposed otherwise */
const oops=e=>{ if(TEST) window.__prismErr=String(e&&e.stack||e); else if(window.console) console.error(e); };
const TAU=Math.PI*2;
const cv=$('c'), G=cv.getContext('2d');
let g=G;
let W=1,H=1,U=1,clearReq=true,rec=null,pipOn=false;
const PW=800, PH=600;
let qual=1, qSlow=0, qFast=0, qCeil=1, qPrev=0, noGlow=false;      /* qual: share of full sharpness in use */
function resize(){
  /* cap the pixel count so large or high-density screens stay smooth */
  const cw=cv.clientWidth||1, chh=cv.clientHeight||1;
  let u=Math.min(window.devicePixelRatio||1,2);
  while(u>1 && cw*u*chh*u>3.6e6) u-=0.25;
  u*=qual;
  let w=Math.max(1,Math.floor(cw*u)), h=Math.max(1,Math.floor(chh*u));
  /* while the mini player is open the picture is drawn at one fixed size, so the floating window never changes shape */
  if(pipOn){ w=PW; h=PH; u=1.5; }
  if(w===cv.width&&h===cv.height&&u===U) return;
  if(rec) recStop();
  U=u; W=cv.width=w; H=cv.height=h; clearReq=true;
}
addEventListener('resize',resize); resize();
if(window.ResizeObserver) new ResizeObserver(resize).observe(cv);

