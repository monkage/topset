// Story pictures of a workout, 1080 x 1920. Drawn as one SVG, shown as it is, and turned into a JPEG for sharing.
const pen=document.createElement('canvas').getContext('2d'),wide=(t,z,f)=>{pen.font=`${z}px ${f}`;return pen.measureText(t).width},snug=(t,z,max,f='X')=>Math.min(z,z*max/Math.max(1,wide(t,z,f)));
const tx=(x,y,z,t,{f='X',c='#fff',a='start',o=0,m=0}={})=>{const s=m?snug(t,z,m,f):z;return `<text x="${x}" y="${y}" font-family="${f},sans-serif" font-size="${s.toFixed(1)}" fill="${c}" text-anchor="${a}" ${f==='X'?'letter-spacing="-.01em"':''} ${o?`stroke="#14151A" stroke-width="${o}" stroke-linejoin="round" paint-order="stroke"`:''}>${esc(t)}</text>`};
const pill=(x,y,t,bg,c,z=42,end)=>{const w=wide(t,z,'B')+z*1.3;return `<rect x="${end?x-w:x}" y="${y}" width="${w}" height="${z*1.75}" rx="${z*.55}" fill="${bg}"/>${tx((end?x-w:x)+z*.65,y+z*1.24,z,t,{f:'B',c})}`};
const sun=(c,x,y,n=16)=>Array.from({length:n},(_,i)=>{const p=a=>`${(x+Math.cos(a)*2600).toFixed(0)} ${(y+Math.sin(a)*2600).toFixed(0)}`;return `<path d="M${x} ${y}L${p(i*2*Math.PI/n)}L${p((i+.5)*2*Math.PI/n)}z" fill="${c}"/>`}).join('');
const guts=s=>s.slice(s.indexOf('>')+1,s.lastIndexOf('</svg>'));
const three=(q,y,c,o=0,xs=[60,300,690])=>[[q.sets,q.sets===1?'set':'sets'],[Number(q.lb).toLocaleString('en-CA'),`${q.unit||'lb'} lifted`],[q.min,q.min===1?'minute':'minutes']].map(([a,b],i)=>tx(xs[i],y,150,String(a),{c,o,m:i===1?350:330})+tx(xs[i]+4,y+56,42,b,{f:'B',c,o:o?10:0})).join('');
const foot2=(c,y=1846)=>tx(60,y,82,'Topset',{c})+tx(1020,y-8,40,'monkage.github.io/topset',{f:'B',c,a:'end'});
const CARD={
 rank(q){const f=Math.floor(q.step/5),l=q.step%5+1,t=T[f],ink=t.sky===t.bg?t.ink:'#fff',o=ink==='#fff'?20:0;
  return `<svg x="0" y="446" width="1080" height="1194" viewBox="0 0 380 420" overflow="visible">${guts(scene(f,l))}</svg>`+(q.tag?pill(60,120,q.tag,'#fff','#14151A'):'')+tx(56,q.tag?396:330,240,q.name,{c:ink,o,m:968})+tx(62,q.tag?486:420,50,`${q.sets} ${q.sets===1?'set':'sets'}, ${Number(q.lb).toLocaleString('en-CA')} ${q.unit||'lb'}, ${q.min} min`,{f:'B',c:ink,o:o?12:0,m:950})
  +`<rect y="1600" width="1080" height="320" fill="${t.bg}"/><rect y="1593" width="1080" height="14" fill="#14151A"/><svg x="26" y="1572" width="260" height="260" viewBox="-150 -150 300 300" overflow="visible">${guts(emblem(f,l))}</svg>`+tx(300,1738,124,`${t.n} ${l}`,{c:t.ink,m:740})+foot2(t.ink,1864)},
 muscles(q){const f=q.field,b=(p,x,v)=>`<svg x="${x}" y="520" width="520" height="1040" viewBox="${v}">${p.map(([d,c])=>`<path d="${d}" fill="${c}"/>`).join('')}</svg>`;
  return `<rect width="1080" height="1920" fill="${f.bg}"/>`+(q.tag?pill(60,120,q.tag,f.ink,f.bg):tx(62,170,50,q.date,{f:'B',c:f.ink}))+tx(56,q.tag?396:360,240,q.name,{c:f.ink,m:968})+tx(62,q.tag?474:438,50,q.worked,{f:'B',c:f.ink,m:950})+b(q.front,30,'0 0 724 1448')+b(q.back,530,'724 0 724 1448')+three(q,1690,f.ink)+foot2(f.ink,1858)},
 best(q){const f=q.field,b=q.best||{n:q.name,a:String(q.sets),u:'sets'},r=Math.floor(q.step/5);
  return `<rect width="1080" height="1920" fill="${f.bg}"/>${sun(f.body,540,1240)}<rect y="1640" width="1080" height="280" fill="#14151A"/><rect y="1634" width="1080" height="12" fill="#fff"/><svg x="150" y="838" width="780" height="862" viewBox="0 0 380 420" overflow="visible">${inner(r,q.step%5+1,'win')}</svg><rect y="1664" width="1080" height="256" fill="#14151A"/>`
  +(b.fresh?pill(60,120,'New best','#fff','#14151A'):q.tag?pill(60,120,q.tag,'#fff','#14151A'):tx(62,170,50,q.date,{f:'B',c:f.ink}))+(()=>{const z=snug(b.a,470,b.u?700:960);return tx(50,250+z*.74+30,z,b.a,{c:f.ink})+tx(66+wide(b.a,z,'X'),250+z*.74+30,z*.42,b.u,{c:f.ink})+tx(62,250+z*.74+130,74,b.n,{f:'B',c:f.ink,m:950})})()+foot2('#fff',1846)},
 photo(q){const f=Math.floor(q.step/5),l=q.step%5+1;
  return (window.PHOTO?`<image href="${window.PHOTO}" width="1080" height="1920" preserveAspectRatio="xMidYMid slice"/>`:`<rect width="1080" height="1920" fill="#3A3D43"/>`)+`<defs><linearGradient id="dim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".2" stop-color="#000" stop-opacity="0"/><stop offset=".52" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".82"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#dim)"/>`
  +(q.tag?pill(60,1214,q.tag,'#FFC400','#14151A'):'')+tx(56,1484,220,q.name,{m:740})+three(q,1660,'#fff')+`<svg x="790" y="1240" width="250" height="250" viewBox="-150 -150 300 300" overflow="visible">${guts(emblem(f,l))}</svg>`+foot2('#fff',1846)},
};
const cardSvg=q=>`<svg xmlns="http://www.w3.org/2000/svg" class="sil" viewBox="0 0 1080 1920" width="1080" height="1920">${CARD[q.style](q)}</svg>`;
let CSS_F=null;const fonts=()=>CSS_F??=[...document.styleSheets].flatMap(s=>[...s.cssRules]).filter(r=>r instanceof CSSFontFaceRule).map(r=>r.cssText).join('');
const load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('picture'));i.src=u});
// A photo is made story sized once, on the phone. It is never sent anywhere.
async function setPhoto(u){const i=await load(u),c=document.createElement('canvas');c.width=1080;c.height=1920;const k=Math.max(1080/i.width,1920/i.height),x=c.getContext('2d');x.fillStyle='#14151A';x.fillRect(0,0,1080,1920);x.drawImage(i,(1080-i.width*k)/2,(1920-i.height*k)/2,i.width*k,i.height*k);window.PHOTO=c.toDataURL('image/jpeg',.9)}
let turn=0;
async function card(q){const me=++turn;try{if(q.photo)await setPhoto(q.photo)}catch(e){tell({t:'badphoto'});return}
 if(me!==turn)return;const s=cardSvg(q);$('app').innerHTML=s.replace('width="1080" height="1920">','style="width:100%;height:100%;display:block">');
 try{const u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('>',`><style>${fonts()}</style>`)),i=await load(u),c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.drawImage(i,0,0,1080,1920);
  // Safari draws the letters only once they have been used, so it gets a second go.
  await wait(/Safari/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent)?350:30);if(me!==turn)return;x.drawImage(i,0,0,1080,1920);tell({t:'shot',n:q.n,jpg:c.toDataURL('image/jpeg',.92).split(',')[1]})}catch(e){tell({t:'noshot',m:String(e)})}}
async function cards(){document.body.style.background='transparent';await document.fonts.ready;await Promise.all(['40px X','40px B'].map(f=>document.fonts.load(f,'A1')));window.card=card;window.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.card)card(d.card)}catch(x){}};tell({t:'up'})}
