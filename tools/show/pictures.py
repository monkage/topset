"""Draws the forty ranks, alone and as full scenes, and the forty badges the app shows on ordinary screens, from tools/show/art.js."""
import asyncio, base64, glob, io, os
from PIL import Image
from playwright.async_api import async_playwright
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..'); OUT = os.path.join(R, 'assets', 'rank')
async def main():
    os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + '/*')]; total = 0; art = open(os.path.join(H, 'art.js')).read()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        g = await b.new_page(viewport={'width': 700, 'height': 700}); f = base64.b64encode(open(glob.glob(os.path.join(R, 'node_modules/@expo-google-fonts/sofia-sans-extra-condensed/**/*_800ExtraBold.ttf'), recursive=True)[0], 'rb').read()).decode()
        await g.set_content('<style>@font-face{font-family:X;src:url(data:font/ttf;base64,' + f + ')}*{margin:0}svg{display:block;overflow:visible}</style><b style="font:9px X;position:absolute;top:690px">0</b><body style="background:transparent"><div id="x" style="overflow:hidden"></div></body>'); await g.add_script_tag(content=art); await g.evaluate('document.fonts.ready')
        async def shot(name, js, w, h, q=84):
            nonlocal total
            await g.evaluate("([j,w,h])=>{const x=document.getElementById('x');x.style.width=w+'px';x.style.height=h+'px';x.innerHTML=eval(j);const s=x.firstElementChild;s.setAttribute('width',w);s.setAttribute('height',h)}", [js, w, h])
            png = await g.screenshot(omit_background=True, clip={'x': 0, 'y': 0, 'width': w, 'height': h}); f = os.path.join(OUT, name + '.webp'); Image.open(io.BytesIO(png)).save(f, quality=q, method=6, alpha_quality=88); total += os.path.getsize(f)
        for i in range(8):
            for l in range(1, 6):
                n = i * 5 + l - 1; svg = lambda k: f"""'<svg viewBox="-20 -22 420 442">'+{k}+'</svg>'"""
                await shot(f'form{n}', svg(f"inner({i},{l},'',0)"), 480, 505)
                if await g.evaluate(f"/e-fl|e-pu/.test(inner({i},{l},'',1))&&!!only({i},{l})"): await shot(f'aura{n}', svg(f'only({i},{l})'), 285, 300, 78)
                await shot(f'scene{n}', f"""scene({i},{l}).replace("0 0 380 420","-50 0 480 420")""", 640, 560, 80)
                await shot(f'badge{n}', f'emblem({i},{l}).replace("-150 -150 300 300","-164 -180 328 328")', 330, 330)
            await shot(f'head{i}', f'chip({i},190).replace("border-radius:26%","")', 190, 190)
        await b.close()
    L = ['// Made by tools/show/pictures.py. Do not edit by hand.', 'type P = Record<number, number>;']
    for k in ('form', 'aura', 'scene', 'badge', 'head'):
        ns = [n for n in range(40) if os.path.exists(os.path.join(OUT, f'{k}{n}.webp'))]
        L.append(f'export const {k.upper()}: P = {{ ' + ', '.join(f"{n}: require('../../assets/rank/{k}{n}.webp')" for n in ns) + ' };')
    open(os.path.join(R, 'src', 'form', 'pictures.ts'), 'w').write('\n'.join(L) + '\n'); print(total // 1024, 'KB')
asyncio.run(main())
