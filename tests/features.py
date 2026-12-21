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
    # 4 folds
    for f in ['bFoldSet','bFoldHelp','bFoldFav','bFoldShow','bFoldSp']:
        q(f"document.getElementById('{f}').click()"); chk(q(f"!document.getElementById(document.getElementById('{f}').getAttribute('aria-controls')).hidden"),f+' did not open')
    chk(q("!!document.getElementById('sens').offsetParent&&!!document.getElementById('beatSens').offsetParent&&!!document.getElementById('bPip').offsetParent"),'settings contents hidden')
    chk(not q("[...document.querySelectorAll('.panel button')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).length"),'clipped label')
    # 5 ferrofluid on the graphics card, and the page under its security policy
    pg.goto('http://localhost:8765/#test'); pg.reload(); pg.wait_for_timeout(900)
    q("document.querySelector('#styles button[data-k=\"modern\"]').click()"); q("[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='Ferrofluid').click()"); q("document.getElementById('bDemo').click()"); pg.wait_for_timeout(2500)
    pg.screenshot(path='/tmp/ui.png')
    q("document.getElementById('disc').click()"); pg.wait_for_timeout(1200); q("document.body.classList.add('quiet')"); pg.wait_for_timeout(600); pg.screenshot(path='/tmp/ferro-rb.png'); q("document.body.classList.remove('quiet')"); q("document.getElementById('disc').click()")
    # print speed
    q("document.querySelector('#styles button[data-k=\"print\"]').click()")
    for m in ['Poster','Kaleidoscope','Bars']:
        q(f"[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='{m}').click()"); pg.wait_for_timeout(600)
        print('print',m,'fps',q("new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;performance.now()-t0>3000?r(Math.round(n/3)):requestAnimationFrame(f)};f()})"))
    # hidden-tab clock is the worker
    chk(not any('ScriptProcessor' in c for c in cons),'ScriptProcessor warning still shown')
    bad=[c for c in cons if 'Content Security' in c or 'Refused' in c]; chk(not bad,'policy blocked something: '+str(bad[:3]))
    chk(not errs,'page errors '+str(errs[:3])); chk(not q("window.__prismErr||''"),'runtime '+str(q("window.__prismErr||''"))[:200])
    print('other console:',[c[:110] for c in cons if 'Content Security' not in c][:5])
    b.close()
print('FAILS',len(fails)); [print(' -',f) for f in fails]
