from playwright.sync_api import sync_playwright
import hashlib
fails=[]
def chk(c,m):
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    for label,kw in [('desktop',dict(viewport={'width':1440,'height':900})),('narrow',dict(viewport={'width':1000,'height':700})),('phone',dict(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True))]:
        pg=b.new_context(**kw).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://localhost:8765/#test'); pg.wait_for_timeout(900); q=pg.evaluate
        cut=q("[...document.querySelectorAll('#dock button')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim())"); chk(not cut,label+' clipped '+str(cut))
        chk(q("document.documentElement.scrollWidth<=innerWidth"),label+' page scrolls sideways')
        if label!='phone':
            chk(not q("[...document.querySelectorAll('.keys')].some(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+2)"),label+' a row still scrolls')
            chk(len(q("document.getElementById('bFull').title"))>20,label+' no hover text')
        chk(q("document.getElementById('bAuto').getAttribute('aria-pressed')")=='false',label+' auto on at start'); q("document.getElementById('bDemo').click()"); pg.wait_for_timeout(1800)
        chk(q("__prismDbg().act")>0.9,label+' demo not heard')
        # controls stay visible on a computer, hide on a phone
        pg.wait_for_timeout(9000); quiet=q("document.body.classList.contains('quiet')"); chk(quiet==(label=='phone'),label+' auto-hide state '+str(quiet))
        if label=='desktop':
            w0=q("document.getElementById('c').width"); pg.keyboard.press('h'); pg.wait_for_timeout(300); chk(q("document.body.classList.contains('quiet')"),'H did not hide'); pg.mouse.move(300,300); pg.mouse.move(500,400); pg.wait_for_timeout(300); chk(q("document.body.classList.contains('quiet')"),'mouse move brought controls back')
            pg.keyboard.press('h'); pg.wait_for_timeout(300); chk(not q("document.body.classList.contains('quiet')"),'H did not show')
            pg.keyboard.press('Escape'); chk(not q("document.querySelector('.tray:not([hidden])')"),'Esc did not close the panel')
            s0=q("document.body.dataset.style"); pg.keyboard.press('s'); chk(q("document.body.dataset.style")!=s0,'S key'); p0=q("document.querySelector('#pals button[aria-pressed=true]').dataset.k"); pg.keyboard.press('ArrowDown'); chk(q("document.querySelector('#pals button[aria-pressed=true]').dataset.k")!=p0,'down key')
            m0=q("document.querySelector('#modes button[aria-pressed=true]').textContent"); pg.keyboard.press('ArrowRight'); chk(q("document.querySelector('#modes button[aria-pressed=true]').textContent")!=m0,'right key')
            pg.mouse.click(400,400); pg.wait_for_timeout(300); chk(q("document.body.classList.contains('quiet')"),'click screen did not hide'); pg.mouse.click(400,400); pg.wait_for_timeout(300); chk(not q("document.body.classList.contains('quiet')"),'click screen did not show')
        q("document.body.classList.remove('quiet')")
        for st in q("[...document.querySelectorAll('#styles button')].map(b=>b.dataset.k)"):
            q(f"document.querySelector('#styles button[data-k=\"{st}\"]').click()")
            for i in range(q("document.querySelectorAll('#modes button').length")):
                q(f"document.querySelectorAll('#modes button')[{i}].click()"); pg.wait_for_timeout(170 if label=='desktop' else 90)
                e=q("window.__prismErr||''")
                if e: chk(False,f'{label} {st} mode {i}: {e[:160]}'); q("window.__prismErr=''")
        # combine, shows, pause stillness
        q("document.querySelector('#styles button[data-k=\"modern\"]').click()"); q("document.querySelectorAll('#modes button')[0].click()"); q("document.getElementById('bCombine').click()")
        for m in ['Bars','Radial','Tunnel']: q(f"[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='{m}').click()")
        pg.wait_for_timeout(600); chk(len(q("[...document.querySelectorAll('#modes button[aria-pressed=true]')].map(b=>b.textContent)"))==3,label+' combine'); q("document.getElementById('bCombine').click()")
        q("document.querySelectorAll('#shows button')[1].click()"); pg.wait_for_timeout(500); q("document.querySelectorAll('#shows button')[1].click()")
        d=q("__prismDbg()"); print(label,'quality',round(d['qual'],2),'glow off',d['noGlow'],'canvas',q("document.getElementById('c').width"))
        q("document.getElementById('bDemo').click()"); pg.wait_for_timeout(3500); a=hashlib.md5(pg.screenshot()).hexdigest(); pg.wait_for_timeout(700); chk(a==hashlib.md5(pg.screenshot()).hexdigest(),label+' moving after stop')
        chk(not q("window.__prismErr||''"),label+' runtime error '+str(q("window.__prismErr||''"))[:200]); chk(not errs,label+' page errors '+str(errs[:2]))
    b.close()
print('FAILS',len(fails)); [print(' -',f) for f in fails[:15]]
