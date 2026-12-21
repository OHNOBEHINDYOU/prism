from playwright.sync_api import sync_playwright
fails=[]
def chk(c,m):
    if not c: fails.append(m)
A=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    cx=b.new_context(viewport={'width':1440,'height':900}); pg=cx.new_page(); errs=[]; cons=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:cons.append(m.text) if m.type in('error','warning') else None)
    # 1 no debug hooks on the plain address
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(900); q=pg.evaluate
    chk(q("Object.keys(window).filter(k=>k.indexOf('__prism')===0).length")==0,'debug hooks exposed')
    # 2 look is remembered
    q("document.querySelector('#styles button[data-k=\"vector\"]').click()"); q("[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='Tunnel').click()")
    q("document.getElementById('bCombine').click()"); q("[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='Bars').click()"); q("document.querySelector('#pals button[data-k=\"Neon\"]').click()")
    pg.reload(); pg.wait_for_timeout(900)
    lit=q("[...document.querySelectorAll('#modes button[aria-pressed=true]')].map(b=>b.textContent)")
    chk(q("document.body.dataset.style")=='vector','style not restored'); chk(sorted(lit)==['Bars','Tunnel'],'modes not restored '+str(lit)); chk(q("document.querySelector('#pals button[aria-pressed=true]').dataset.k")=='Neon','colour not restored')
    chk(q("document.getElementById('bCombine').getAttribute('aria-pressed')")=='true','combine not restored')
    # 3 combine unavailable on a signature mode, with a reason
    q("document.getElementById('bCombine').click()"); q("document.querySelector('#styles button[data-k=\"vinyl\"]').click()")
    chk(q("document.getElementById('bCombine').disabled") and 'cannot be combined' in q("document.getElementById('bCombine').title"),'combine not disabled on Grooves')
    q("[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='Bars').click()"); chk(not q("document.getElementById('bCombine').disabled"),'combine stuck disabled')
    # 4 panels: one at a time, Esc and a press on the picture close them
    pg.keyboard.press('Escape')
    for t in ['source','style','mode','colour','looks','set','help']:
        q(f"document.querySelector('.tab[data-tray={t}]').click()"); chk(q("[...document.querySelectorAll('.tray:not([hidden])')].map(e=>e.id).join()")=='tray-'+t,t+' panel did not open alone')
        chk(not q("[...document.querySelectorAll('#dock button')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).length"),t+' clipped label')
        r=q("(()=>{const r=document.querySelector('.tray:not([hidden])').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,innerWidth,innerHeight]})()"); chk(r[0]>=0 and r[1]>=0 and r[2]<=r[4] and r[3]<=r[5],t+' panel off screen '+str(r))
    pg.keyboard.press('Escape'); chk(not q("document.querySelector('.tray:not([hidden])')"),'Esc')
    q("document.querySelector('.tab[data-tray=mode]').click()"); pg.mouse.click(300,200); chk(not q("document.querySelector('.tray:not([hidden])')") and not q("document.body.classList.contains('quiet')"),'picture press should only close the panel')
    chk(q("document.getElementById('tvStyle').textContent")=='Vinyl' and q("document.getElementById('tvMode').textContent")=='Bars','tab values '+q("document.getElementById('tvStyle').textContent+'/'+document.getElementById('tvMode').textContent"))
    # 5 removed modes are gone, and an old saved look that used one does not break the page
    names=q("[...document.querySelectorAll('#modes button')].map(b=>b.textContent)"); chk(not [n for n in names if n in('Ferrofluid','Picture 2D','Model 3D')],'removed modes still listed'); chk(len(names)==19,'mode count '+str(len(names)))
    q("localStorage.setItem('prism-look',JSON.stringify({s:'modern',m:'Ferrofluid',p:'Neon',x:['Model 3D']}));localStorage.setItem('prism-favs',JSON.stringify([{s:'modern',m:'Ferrofluid',p:'Mono'},{s:'modern',m:'Bars',p:'Neon',x:['Picture 2D']}]))")
    pg.goto('http://localhost:8765/#test'); pg.reload(); pg.wait_for_timeout(900)
    chk(q("document.body.dataset.style")=='modern' and q("document.querySelectorAll('#modes button[aria-pressed=true]').length")==1,'old look not handled'); chk(q("document.querySelectorAll('#favs button').length")<=3,'old favourite kept')
    q("document.getElementById('bDemo').click()"); pg.wait_for_timeout(1500)
    # lock, then hold the picture to unlock
    q("document.getElementById('bLock').click()"); pg.wait_for_timeout(400); chk(q("getComputedStyle(document.getElementById('dock')).display")=='none','lock did not hide the bar')
    pg.mouse.move(500,300); pg.mouse.down(); pg.wait_for_timeout(2400); pg.mouse.up(); pg.wait_for_timeout(400); chk(q("getComputedStyle(document.getElementById('dock')).display")!='none','unlock failed')
    q("document.querySelector('#styles button[data-k=\"print\"]').click()")
    for m in ['Poster','Kaleidoscope']:
        q(f"[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='{m}').click()"); pg.wait_for_timeout(600)
        print('print',m,'fps',q("new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;performance.now()-t0>3000?r(Math.round(n/3)):requestAnimationFrame(f)};f()})"))
    # hidden-tab clock is the worker
    chk(not any('ScriptProcessor' in c for c in cons),'ScriptProcessor warning still shown')
    bad=[c for c in cons if 'Content Security' in c or 'Refused' in c]; chk(not bad,'policy blocked something: '+str(bad[:3]))
    chk(not errs,'page errors '+str(errs[:3])); chk(not q("window.__prismErr||''"),'runtime '+str(q("window.__prismErr||''"))[:200])
    print('other console:',[c[:110] for c in cons if 'Content Security' not in c][:5])
    b.close()
print('FAILS',len(fails)); [print(' -',f) for f in fails]
