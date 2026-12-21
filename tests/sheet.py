from playwright.sync_api import sync_playwright
from PIL import Image
import sys
style=sys.argv[1] if len(sys.argv)>1 else 'modern'; pal=sys.argv[2] if len(sys.argv)>2 else 'Neon'; only=sys.argv[3].split(',') if len(sys.argv)>3 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_context(viewport={'width':900,'height':620}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8765/#test'); pg.wait_for_timeout(800); q=pg.evaluate
    with pg.expect_file_chooser() as fc: pg.evaluate("document.getElementById('bFile').click()")
    fc.value.set_files((sys.argv[4] if len(sys.argv)>4 else 'song.mp3')); pg.wait_for_timeout(2500)
    q(f"document.querySelector('#styles button[data-k=\"{style}\"]').click()"); q(f"(document.querySelector('#pals button[data-k=\"{pal}\"]')||{{click(){{}}}}).click()"); q("document.body.classList.add('quiet')"); pg.wait_for_timeout(500)
    names=[m for m in q("[...document.querySelectorAll('#modes button')].map(b=>b.textContent)") if not only or m in only]; ims=[]
    for m in names:
        q(f"[...document.querySelectorAll('#modes button')].find(b=>b.textContent==='{m}').click()"); pg.wait_for_timeout(1500)
        # catch a kick: wait for the kick level to be high, then shoot
        q("new Promise(r=>{const t0=performance.now();const f=()=>{(__prismDbg().kick>0.8||performance.now()-t0>2500)?r(1):requestAnimationFrame(f)};f()})")
        pg.screenshot(path='/tmp/m.png'); ims.append(Image.open('/tmp/m.png').resize((300,207)).copy())
        e=q("window.__prismErr||''")
        if e: print(m,'ERR',e[:200]); q("window.__prismErr=''")
    cols=6; sh=Image.new('RGB',(300*cols,207*((len(ims)+cols-1)//cols)))
    for i,im in enumerate(ims): sh.paste(im,((i%cols)*300,(i//cols)*207))
    sh.save('/tmp/sheet.png'); print(names, errs); b.close()
