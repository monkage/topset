import { mkdirSync, writeFileSync } from 'node:fs';
import { DOCS, LIST_FIRST, toMarkdown } from '../src/data/legal';
import { sourcesPage } from '../src/data/sources';
writeFileSync('SOURCES.md', sourcesPage());
for (const d of ['privacy', 'terms'] as const) writeFileSync(DOCS[d].file, toMarkdown(d));
// The same pages on the website, because Google wants the policy next to the home page.
const safe = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/https:\/\/[^\s,)]+[^\s,.)]/g, (u) => `<a href="${u}">${u}</a>`);
for (const d of ['privacy', 'terms'] as const) {
  const q = DOCS[d], body = q.body.map((b) => { const p = (b.p ?? []).map((x) => `<p>${safe(x)}</p>`).join(''), li = b.li ? `<ul>${b.li.map((x) => `<li>${safe(x)}</li>`).join('')}</ul>` : ''; return `${b.h ? `<h2>${safe(b.h)}</h2>` : ''}${b.h && LIST_FIRST.has(b.h) ? li + p : p + li}`; }).join('\n');
  mkdirSync(`site/${d}`, { recursive: true });
  writeFileSync(`site/${d}/index.html`, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Topset: ${q.title}</title><link rel="icon" href="../icon-180.png"><meta name="theme-color" content="#0B49F5"><style>
@font-face{font-family:X;src:url(../fonts/x.woff2);font-display:swap}@font-face{font-family:S;font-weight:400;src:url(../fonts/r.woff2);font-display:swap}@font-face{font-family:S;font-weight:800;src:url(../fonts/b.woff2);font-display:swap}
*{box-sizing:border-box}body{margin:0;font:18px/1.55 S,system-ui,sans-serif;color:#14151A;-webkit-text-size-adjust:100%}.in{width:min(700px,100% - 40px);margin-inline:auto}header{background:#0B49F5;color:#fff;padding:max(20px,env(safe-area-inset-top)) 0 34px}header a{color:#fff;font-weight:800;display:inline-flex;align-items:center;gap:10px;min-height:48px;text-decoration:none}header img{width:40px;height:40px;border-radius:11px}h1{font:400 clamp(56px,13vw,92px)/.95 X,Impact,sans-serif;margin:18px 0 6px}h2{font-size:22px;font-weight:800;line-height:1.25;margin:36px 0 0}p{margin:10px 0 0}ul{margin:10px 0 0;padding-left:22px}li{margin-top:8px}a{overflow-wrap:anywhere;color:#0B49F5}main{padding:24px 0 72px}:focus-visible{outline:3px solid currentColor;outline-offset:3px}
</style></head><body><header><div class="in"><a href="../"><img src="../icon-180.png" alt="">Topset</a><h1>${q.title}</h1><div>Last changed ${q.date}</div></div></header><main class="in">
${body}
</main></body></html>
`);
}
