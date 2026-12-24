"""Draws the forty forms and forty badges the app shows on ordinary screens, from tools/show/art.js."""
import asyncio, glob, io, os
from PIL import Image
from playwright.async_api import async_playwright
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..'); OUT = os.path.join(R, 'assets', 'rank')
async def main():
    os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + '/*')]; total = 0; art = open(os.path.join(H, 'art.js')).read()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        g = await b.new_page(viewport={'width': 700, 'height': 700}); await g.set_content('<style>*{margin:0}svg{display:block;overflow:visible}</style><body style="background:transparent"><div id="x" style="overflow:hidden"></div></body>'); await g.add_script_tag(content=art)
        async def shot(name, js, w, h, q=84):
            nonlocal total
            await g.evaluate("([j,w,h])=>{const x=document.getElementById('x');x.style.width=w+'px';x.style.height=h+'px';x.innerHTML=eval(j);const s=x.firstElementChild;s.setAttribute('width',w);s.setAttribute('height',h)}", [js, w, h])
            png = await g.screenshot(omit_background=True, clip={'x': 0, 'y': 0, 'width': w, 'height': h}); f = os.path.join(OUT, name + '.webp'); Image.open(io.BytesIO(png)).save(f, quality=q, method=6, alpha_quality=88); total += os.path.getsize(f)
        svg = lambda s: "'<svg viewBox=\"0 0 380 420\">'+" + s + "+'</svg>'"
        for i in range(8):
            for l in range(1, 6):
                n = i * 5 + l - 1
                await shot(f'form{n}', svg(f'inner({i},{l},undefined,0)'), 494, 546)
                if l > 3: await shot(f'aura{n}', svg(f'aura(T[{i}],{l},{i})'), 285, 315, 78)
                await shot(f'badge{n}', f'emblem({i},{l}).replace("-150 -150 300 300","-164 -180 328 328")', 330, 330)
        await b.close()
    L = ['// Made by tools/show/pictures.py. Do not edit by hand.', 'type P = Record<number, number>;']
    for k in ('form', 'aura', 'badge'):
        ns = [n for n in range(40) if os.path.exists(os.path.join(OUT, f'{k}{n}.webp'))]
        L.append(f'export const {k.upper()}: P = {{ ' + ', '.join(f"{n}: require('../../assets/rank/{k}{n}.webp')" for n in ns) + ' };')
    open(os.path.join(R, 'src', 'form', 'pictures.ts'), 'w').write('\n'.join(L) + '\n'); print(total // 1024, 'KB')
asyncio.run(main())
