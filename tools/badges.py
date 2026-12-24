"""Turns the drawings from tools/badges.ts into webp files."""
import asyncio, io, json, os
from PIL import Image
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'rank')
async def main():
    os.makedirs(OUT, exist_ok=True); jobs = json.load(open('/tmp/badges/jobs.json')); total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        g = await b.new_page(viewport={'width': 560, 'height': 560})
        for j in jobs:
            await g.set_content(f'<body style="margin:0;background:transparent">{j["svg"]}</body>')
            png = await g.screenshot(omit_background=True, clip={'x': 0, 'y': 0, 'width': j['size'], 'height': j['size']})
            path = os.path.join(OUT, j['name'] + '.webp'); Image.open(io.BytesIO(png)).save(path, quality=88, method=6, alpha_quality=90); total += os.path.getsize(path)
        await b.close()
    print(len(jobs), 'files', total // 1024, 'KB')
asyncio.run(main())
