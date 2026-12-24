// Packs the web export into index.html + app.js for the browser preview.
import fs from 'node:fs'; import path from 'node:path';
const D = 'dist', OUT = 'preview';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const dir = `${D}/_expo/static/js/web`; let js = fs.readFileSync(`${dir}/${fs.readdirSync(dir).find((f) => f.endsWith('.js'))}`, 'utf8');
const mime = { '.png': 'image/png', '.ttf': 'font/ttf', '.webp': 'image/webp' }; let n = 0;
js = js.replace(/"\/(assets\/[^"]+\.(png|ttf|webp))"/g, (_, p) => { n++; return JSON.stringify(`data:${mime[path.extname(p)]};base64,${fs.readFileSync(`${D}/${p}`).toString('base64')}`); });
fs.writeFileSync(`${OUT}/app.js`, js);
fs.writeFileSync(`${OUT}/index.html`, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Topset workout app</title>
<meta name="claude:search" content="Topset, a strength workout tracker app preview. It suggests the next weight from your last sets, logs reps with a rest timer, shows a body map of the muscles each workout covers, and has drawings and form cues for 94 exercises. Blue and yellow workout days, large condensed numbers.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{color-scheme:light dark}
html,body{height:100%;margin:0}body{overflow:hidden;background:#0b49f5;font:600 18px/1.4 system-ui,sans-serif}
#root{display:flex;height:100%;flex:1}#wait{position:fixed;inset:0;display:grid;place-content:center;color:#fff;text-align:center}
button:focus-visible,[role]:focus-visible,input:focus-visible{outline:3px solid #7fa0ff;outline-offset:2px}input{outline:none}
@media(min-width:700px){body{background:#d5d8dd}#root{max-width:430px;max-height:932px;margin:auto;top:0;bottom:0;left:0;right:0;position:absolute;border-radius:32px;overflow:hidden}}
</style></head><body><div id="wait">Loading Topset</div><div id="root"></div>
<script>new MutationObserver((_,o)=>{if(document.getElementById('root').childElementCount){document.getElementById('wait').remove();o.disconnect()}}).observe(document.getElementById('root'),{childList:true})</script>
<script src="app.js"></script></body></html>`);
console.log(n, 'files inlined', (fs.statSync(`${OUT}/app.js`).size / 1e6).toFixed(1), 'MB');
