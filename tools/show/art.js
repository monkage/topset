// Bumper's eight forms. Everything is drawn on a 380 x 420 stage, feet at y 384.
const K='#14151A',W='#FFFFFF',S='#DDE2EA',SD='#8E96A3';
const ln=(d,c,w=9,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const ci=(x,y,r,c,m='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${m}/>`;
const el=(x,y,a,b,c,m='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" ${m}/>`;
const pa=(d,c,m='')=>`<path d="${d}" fill="${c}" ${m}/>`;
const g=(cls,at,s)=>`<g class="${cls}" style="transform-origin:${at[0]}px ${at[1]}px">${s}</g>`;
const T=[
 {n:'Couch Escapee',b:'NPC',bg:'#FF9A2E',ray:'#FFB04F',c:'#7BE3B5',d:'#3FB98A',h:'#C4F7DF',aura:['#FFE46B','#FFF6C4'],ink:'#5A2A00'},
 {n:'Noodle Arms',b:'Awakened',bg:'#22BDFB',ray:'#4FD0FF',c:'#FF8A3D',d:'#D95F12',h:'#FFC49A',aura:['#FFF04D','#FFFFFF'],ink:'#00364F'},
 {n:'Newbie Gains',b:'Main Character',bg:'#FFD21F',ray:'#FFE165',c:'#2A6BFF',d:'#0C3FC4',h:'#8FB4FF',aura:['#21C8FF','#D3F6FF'],ink:'#4A3600'},
 {n:'Gym Rat',b:'Rival',bg:'#8FE02A',ray:'#ABF04F',c:'#8D7BFF',d:'#5B45DB',h:'#CFC6FF',aura:['#B14DFF','#EBCBFF'],ink:'#1F4200'},
 {n:'Absolute Unit',b:'Beast Mode',bg:'#14CFE8',ray:'#4DE2F5',c:'#FF3B34',d:'#BE1410',h:'#FF9A94',aura:['#FF7A1F','#FFE03D'],ink:'#003E47'},
 {n:'Certified Chad',b:'Final Form',bg:'#FF3F86',ray:'#FF6BA2',c:'#FFC814',d:'#D99200',h:'#FFEB99',aura:['#FFF04D','#FFFFFF'],ink:'#FFFFFF'},
 {n:'Greek Statue',b:'Mythic',bg:'#2D63FF',ray:'#5685FF',c:'#FBF7EE',d:'#CFC4AF',h:'#FFFFFF',aura:['#6FE6FF','#FFFFFF'],ink:'#FFFFFF'},
 {n:'Titan',b:'Limit Breaker',bg:'#7B22FF',ray:'#9A4DFF',c:'#FFD83A',d:'#F09A00',h:'#FFF6B8',aura:['#FF4FD8','#FFE94D'],ink:'#FFFFFF'},
];
// ---- the plate face, centred on 0,0 with radius 77
const EYES={
 sleepy:t=>[-27,27].map(x=>`<rect x="${x-11}" y="-46" width="22" height="30" rx="11" fill="${W}"/>${ci(x+2,-24,7,K)}`+pa(`M${x-13} -48h26v18h-26z`,t.c)+ln(`M${x-12} -30h24`,t.d,5)).join(''),
 open:t=>g('blink',[0,-36],[-27,27].map(x=>`<rect x="${x-11}" y="-54" width="22" height="33" rx="11" fill="${W}"/>${ci(x+(x<0?2:-2),-35,7.500,K)}${ci(x+(x<0?4.500:.5),-38,2.300,W)}`).join('')),
 mean:t=>g('blink',[0,-36],[-27,27].map((x,i)=>{const s=i?1:-1;return `<rect x="${x-12}" y="-54" width="24" height="31" rx="12" fill="${W}"/>${ci(x-s*3,-35,7.500,K)}`+pa(`M${x-14} ${s<0?-57:-45}L${x+14} ${s<0?-45:-57}V-62h-28z`,t.c)+ln(`M${x-15} ${s<0?-56:-44}L${x+15} ${s<0?-44:-56}`,K,7)}).join('')),
 shades:()=>pa('M-54 -51h108v6q-3 23 -25 23q-17 0 -21 -18h-16q-4 18 -21 18q-22 0 -25 -23z',K)+pa('M-42 -45h13l-9 14q-4 -6 -4 -14zM17 -45h13l-9 14q-4 -6 -4 -14z',W,'opacity=".6"'),
 marble:t=>[-27,27].map((x,i)=>{const s=i?1:-1;return el(x,-36,13,10,'#E6DDCB')+ln(`M${x-15} ${s<0?-53:-45}L${x+15} ${s<0?-45:-53}`,t.d,7)+ln(`M${x-12} -36q12 -12 24 0`,t.d,4)}).join(''),
 sad:t=>[-27,27].map((x,i)=>{const s=i?1:-1;return `<rect x="${x-11}" y="-54" width="22" height="33" rx="11" fill="${W}"/>${ci(x,-31,7.500,K)}${ci(x+2.500,-34,2.300,W)}`+pa(`M${x-13} ${s<0?-44:-56}L${x+13} ${s<0?-56:-44}V-62h-26z`,t.c)+ln(`M${x-14} ${s<0?-43:-57}L${x+14} ${s<0?-57:-43}`,K,6)}).join('')+g('tear',[-34,-18],pa('M-34 -20q9 12 0 19q-9 -7 0 -19z','#5BD0FF',`stroke="#1C7FC4" stroke-width="2"`)),
 hurt:()=>ln('M-40 -48l22 12l-22 12M40 -48l-22 12l22 12',K,9),
 glow:()=>g('puls',[0,-36],[-27,27].map((x,i)=>{const s=i?1:-1;return pa(`M${x-15} ${s<0?-48:-36}L${x+15} ${s<0?-36:-48}L${x+12} -25q-12 6 -24 0z`,W)+pa(`M${x-9} ${s<0?-42:-34}L${x+9} ${s<0?-34:-42}L${x+7} -29q-7 3 -14 0z`,'#8CF4FF')}).join('')),
};
const MOUTH={frown:ln('M-14 14q14 -15 28 0',K,7),ouch:el(0,7,12,15,K),big:pa('M-21 -3h42a21 23 0 01-42 0z',K,`stroke="${K}" stroke-width="3" stroke-linejoin="round"`)+pa('M-15 -1h30v5h-30z',W)+pa('M-12 14a13 9 0 0124 0a20 20 0 01-24 0z','#FF6A5E'),
 meh:ln('M-9 11q9 -6 18 0',K,6),tiny:ln('M-10 6q10 9 20 0',K,6),
 smile:pa('M-18 2h36a18 18 0 01-36 0z',K,`stroke="${K}" stroke-width="3" stroke-linejoin="round"`)+pa('M-10 16a11 9 0 0120 0a18 18 0 01-20 0z','#FF6A5E'),
 grin:pa('M-19 1q19 5 38 -4q-2 23 -20 23q-15 0 -18 -19z',W,`stroke="${K}" stroke-width="4.500" stroke-linejoin="round"`)+ln('M-17 10q18 4 34 -3',K,3),
 grit:`<rect x="-19" y="-3" width="38" height="21" rx="8" fill="${W}" stroke="${K}" stroke-width="4.500"/>`+ln('M-19 7.500h38M-6.500 -3v21M6.500 -3v21',K,3),
 smirk:ln('M-12 8q14 6 24 -7',K,6.500),marble:ln('M-12 9q12 5 24 0',SD,6),
};
const face=(t,e,m,o={})=>ci(6,3,77,t.d)+ci(0,0,77,t.c)+`<circle r="62" fill="none" stroke="${t.d}" stroke-width="5"/>`+ln('M-61 -33a69 69 0 0128 -28',t.h,7)+EYES[e](t)+ci(2,9,26,o.hub?o.hub[1]:SD)+ci(0,7,26,o.hub?o.hub[0]:S)+(MOUTH[m]||'')+(o.top||'');
const at=(x,y,k,s,r=0)=>`<g transform="translate(${x} ${y}) scale(${k}) rotate(${r})">${s}</g>`;
// ---- a muscled arm: shoulder, elbow, fist
const arm=(t,s,e,h,k,peak=1)=>{const mx=(s[0]+e[0])/2,my=(s[1]+e[1])/2,a=Math.atan2(e[1]-s[1],e[0]-s[0])*57.3;
 return ln(`M${s}L${e}`,t.d,36*k)+ln(`M${e}L${h}`,t.d,29*k)+ln(`M${s}L${e}`,t.c,30*k)+ln(`M${e}L${h}`,t.c,23*k)
 +g('flex',[mx,my],`<g transform="translate(${mx} ${my}) rotate(${a})">${peak?el(0,-12*k*peak,27*k,22*k,t.d)+el(0,-10.500*k*peak,24.500*k,20*k,t.c)+ln(`M${-13*k} ${-22*k*peak}q${8*k} ${-7*k*peak} ${17*k} ${-4*k*peak}`,t.h,5*k)+ln(`M${-15*k} ${3*k*peak}q${15*k} ${9*k*peak} ${30*k} 0`,t.d,4*k):''}</g>`)
 +ci(h[0],h[1],16*k,t.d)+ci(h[0],h[1]-1,13.500*k,t.c)+ln(`M${h[0]-6*k} ${h[1]-3*k}h${12*k}M${h[0]-6*k} ${h[1]+3*k}h${12*k}`,t.d,2.600*k)};
// ---- the full physique, used from form five on
const torso=(t,o)=>{const w=o.w,wa=o.wa,X=190,y0=196,y1=292;
 const leg=s=>{const x=X+s*wa*.52,f=X+s*(wa*.52+13);return ln(`M${x} ${y1+8}L${f} ${y1+44}L${f+s*2} 374`,t.d,o.leg+7)+ln(`M${x} ${y1+8}L${f} ${y1+44}`,t.c,o.leg)+ln(`M${f} ${y1+44}L${f+s*2} 372`,t.c,o.leg*.74)+ln(`M${f-s*5} ${y1+24}q${s*10} 12 ${s*4} 24`,t.d,4)+ln(`M${f+s*7} ${y1+18}q${s*5} 12 0 24`,t.h,4)};
 const shoe=s=>{const f=X+s*(wa*.52+15);return pa(`M${f-17} 390a4 4 0 01-4-4c0-12 9-18 21-18s21 6 21 18a4 4 0 01-4 4z`,o.shoe||W,`stroke="${K}" stroke-width="3"`)};
 const body=`M${X-w} ${y0+6}Q${X-w-6} ${y0-20} ${X-34} ${y0-28}L${X} ${y0-34}L${X+34} ${y0-28}Q${X+w+6} ${y0-20} ${X+w} ${y0+6}Q${X+w-2} ${y0+48} ${X+wa} ${y1}L${X+wa-2} ${y1+18}H${X-wa+2}L${X-wa} ${y1}Q${X-w+2} ${y0+48} ${X-w} ${y0+6}z`;
 const pec=s=>pa(`M${X+s*3} ${y0-8}Q${X+s*w*.55} ${y0-20} ${X+s*(w-12)} ${y0-2}Q${X+s*(w-8)} ${y0+30} ${X+s*w*.5} ${y0+36}Q${X+s*10} ${y0+37} ${X+s*3} ${y0+24}z`,t.c,`stroke="${t.d}" stroke-width="4.500" stroke-linejoin="round"`)+ln(`M${X+s*16} ${y0-2}q${s*16} -7 ${s*30} -2`,t.h,5);
 let abs='';if(o.abs)for(let r=0;r<3;r++)for(const s of[-1,1])abs+=`<rect x="${X+(s<0?-23:2)}" y="${y0+43+r*18}" width="21" height="15.500" rx="6.500" fill="${t.c}" stroke="${t.d}" stroke-width="3.500"/>`+(r?'':ln(`M${X+(s<0?-18:7)} ${y0+47}h9`,t.h,3));
 const obl=o.abs?[-1,1].map(s=>[0,1,2].map(r=>ln(`M${X+s*(wa+14-r*6)} ${y0+46+r*13}l${-s*12} 6`,t.d,3.500)).join('')).join(''):'';
 return leg(-1)+leg(1)+shoe(-1)+shoe(1)+pa(body,t.d,`stroke="${t.d}" stroke-width="7" stroke-linejoin="round"`)+pa(body,t.c)+pec(-1)+pec(1)+abs+obl+(o.extra||'')};
const shorts=(c,d,wa)=>pa(`M${190-wa} 288h${wa*2}l9 46h-${wa+2}l-7 -20l-7 20h-${wa+2}z`,c,`stroke="${d}" stroke-width="4" stroke-linejoin="round"`)+ln(`M${190-wa+3} 294h${wa*2-6}`,d,5);
const delt=(t,x,y,r)=>ci(x+2,y+2,r+3,t.d)+ci(x,y,r,t.c)+ln(`M${x-r*.55} ${y-r*.45}q${r*.4} ${-r*.4} ${r*.9} ${-r*.2}`,t.h,5);
const legsThin=(ink,shoe,w=9)=>ln('M172 330v46M208 330v46',ink,w)+[172,208].map(x=>pa(`M${x-18} 390a4 4 0 01-4-4c0-10 8-16 21-16s21 6 21 16a4 4 0 01-4 4z`,shoe,`stroke="${K}" stroke-width="3"`)).join('');
const laurel=(y,k,c='#FFC814',d='#C98A00')=>{let o='';for(const s of[-1,1])for(let i=0;i<6;i++){const a=(-90+s*(16+i*17))*Math.PI/180,r=80*k,x=190+Math.cos(a)*r,yy=y+Math.sin(a)*r;o+=`<ellipse cx="${x}" cy="${yy}" rx="${13*k}" ry="${6.500*k}" fill="${c}" stroke="${d}" stroke-width="2.500" transform="rotate(${-90+s*(16+i*17)+s*58} ${x} ${yy})"/>`}return o+ci(190,y-81*k,6*k,'#FF3B34',`stroke="${d}" stroke-width="2.500"`)};
const bolt=(x,y,k,r,c='#8CF4FF',d='#00A6D6')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${pa('M6 -44L-20 6H-3L-10 44L20 -10H3L14 -44z',c,`stroke="${d}" stroke-width="4" stroke-linejoin="round"`)}</g>`;
// What is new shows up in its own group, so it can fly in when you level up.
const it=(l,n,at0,svg)=>l>=n?`<g class="it i${n}" style="transform-origin:${at0[0]}px ${at0[1]}px">${svg}</g>`:'';
const O=`stroke="${K}" stroke-width="3.500" stroke-linejoin="round"`;
const star=(x,y,r,c=W)=>pa(`M${x} ${y-r}q${r*.15} ${r*.85} ${r} ${r}q${-r*.85} ${r*.15} ${-r} ${r}q${-r*.15} ${-r*.85} ${-r} ${-r}q${r*.85} ${-r*.15} ${r} ${-r}z`,c);
const bottle=(x,y,r,c)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-13" y="-26" width="26" height="54" rx="7" fill="${W}" ${O}/><rect x="-13" y="2" width="26" height="26" rx="7" fill="${c}" ${O}/><rect x="-15" y="-38" width="30" height="15" rx="4" fill="${c}" ${O}/><rect x="-5" y="-47" width="12" height="11" rx="3" fill="${K}"/></g>`;
const mini=(x,y,r=0,k=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><rect x="-20" y="-4" width="40" height="8" fill="${SD}"/><rect x="-28" y="-14" width="13" height="28" rx="4" fill="#FF3B78" ${O}/><rect x="15" y="-14" width="13" height="28" rx="4" fill="#FF3B78" ${O}/></g>`;
const pl=(x,h,c)=>`<rect x="${x-8}" y="${118-h/2}" width="16" height="${h}" rx="5" fill="${c}" ${O}/>`;
const F=[
 (t,l,E,M)=>g(l<4?'slump':'bob',[190,384],legsThin(K,l>2?W:'#FF6FA5',8)+(l>2?it(l,3,[190,380],ln('M160 382h22M196 382h22','#2A6BFF',5)):'')+at(190,246,1.04,face(t,E||(l<3?'sleepy':'open'),M||(l<3?'meh':l<5?'tiny':'smile')),l<4?-4:0)
   +it(l,4,[190,190],pa('M112 216A84 84 0 01268 216Q190 182 112 216z','#2A6BFF',O))
   +ln('M112 262Q78 296 92 336',K,8)+ci(92,338,8.500,K)+(l>3?ln('M270 258Q318 250 306 200',K,8)+ci(306,196,10,K):ln('M270 258q34 18 14 52',K,8)+ci(284,310,8.500,K))
   +(l<2?`<g transform="translate(92 344) rotate(-14)"><path d="M-22 -8h44l-5 46h-34z" fill="#FF3B34" ${O}/><path d="M-20 8h40l-1.500 13h-37z" fill="#FFE14D"/><circle cx="-10" cy="-10" r="8" fill="#FFD36B" ${O}/><circle cx="7" cy="-12" r="9" fill="#FFD36B" ${O}/></g>`:it(l,2,[92,340],bottle(92,336,-10,'#22BDFB'))))
   +(l<3&&!M?g('float',[0,0],ln('M286 156h16l-16 17h16',t.ink,5.500))+(l<2?g('float b',[0,0],ln('M308 122h21l-21 22h21',t.ink,6.500)):''):''),
 (t,l,E,M)=>g('bob',[190,384],legsThin(K,W,9)+at(190,236,1.04,face(t,E||'open',M||(l>3?'grin':'smile')))+pa('M112 206A84 84 0 01268 206Q190 172 112 206z','#FF3B78',O)
   +[1,-1].map(s=>{const X=x=>190+s*(x-190);return g('wave'+(s<0?' b':''),[X(112),250],ln(`M${X(112)} 250Q${X(62)} 250 ${X(64)} 200Q${X(66)} 176 ${X(84)} 170`,K,l>3?11:8.500)+it(l,4,[X(80),240],ci(X(80),238,l>4?19:14,K))+it(l,2,[X(68),194],ln(`M${X(59)} 192l${s*17} -4`,'#FF3B78',13))+it(l,3,[X(86),164],mini(X(90),160,s*-14,.95))+ci(X(86),168,10,K))}).join('')),
 (t,l,E,M)=>g('bob',[190,384],legsThin(t.d,W,17)+legsThin(t.c,W,11)+g('press',[0,0],ln(`M${l>3?24:44} 118H${l>3?356:336}`,SD,9)+pl(82,62,'#FF3B34')+pl(298,62,'#FF3B34')+it(l,2,[190,118],pl(66,76,'#0B8A49')+pl(314,76,'#0B8A49'))+it(l,4,[190,118],pl(50,88,'#FF8A3D')+pl(330,88,'#FF8A3D'))+it(l,5,[190,118],pl(34,98,'#B14DFF')+pl(346,98,'#B14DFF'))
   +arm(t,[126,266],[92,226],[112,120],.72)+arm(t,[254,266],[288,226],[268,120],.72,-1)+it(l,3,[190,120],[112,268].map(x=>`<rect x="${x-14}" y="106" width="28" height="27" rx="9" fill="${K}"/>`+ln(`M${x-7} 113h14M${x-7} 121h14`,W,3)).join('')+[[92,88,8],[134,84,6],[250,84,7],[290,90,8]].map(([x,y,q])=>ci(x,y,q,W,'opacity=".85"')).join('')))+at(190,250,.98,face(t,E||'open',M||(l>3?'grit':'grin')))),
 (t,l,E,M)=>g('bob',[190,384],ln('M240 330Q330 356 322 292Q316 258 344 250','#FF9CC0',9)+legsThin(t.d,W,21)+legsThin(t.c,W,15)
   +[-1,1].map(s=>ci(190+s*62,166,33,t.d)+ci(190+s*62,165,29,t.c)+ci(190+s*62,168,18,'#FF9CC0')).join('')
   +it(l,2,[72,170],bottle(72,166,-8,'#14151A'))+arm(t,[122,278],[66,268],[72,196],.92)+arm(t,[258,278],[314,268],[308,196],.92,-1)+at(190,240,1,face(t,E||'mean',M||'grin',{top:ln('M34 14l34 -7M34 22h36M-34 14l-34 -7M-34 22h-36',K,3.500)}))
   +it(l,3,[190,300],ln('M128 288Q190 356 252 288',K,14)+ln('M128 288Q190 356 252 288','#FFC814',8,'stroke-dasharray="3 11"')+pa('M176 316h28l8 12l-22 24l-22 -24z','#FFC814',O))
   +`<g transform="translate(190 166)"><path d="M-50 10Q0 -46 50 10z" fill="#FF3B78" ${O}/><path d="M-52 10q-34 -2 -40 14q26 6 54 -8z" fill="#D41C58" ${O}/></g>`),
 (t,l,E,M)=>(l>4?it(l,5,[190,388],ln('M100 392l-28 8l-14 -7M280 392l30 9l16 -8M150 396l-8 14M236 396l10 14',K,5)):'')+g('breath',[190,384],torso(t,{w:86,wa:56,leg:38,shoe:W,extra:shorts('#23262F',K,56)+`<rect x="130" y="272" width="120" height="25" rx="7" fill="#8A4A1E" ${O}/><rect x="172" y="267" width="36" height="35" rx="6" fill="#FFC814" ${O}/>`+ln('M190 275v19',K,5)})
   +arm(t,[104,206],[62,250],[112,286],1.12,1)+arm(t,[276,206],[318,250],[268,286],1.12,-1)+it(l,2,[190,280],[[96,276,38],[284,276,-38]].map(([x,y,a])=>`<rect x="${x-13}" y="${y-13}" width="26" height="26" rx="5" fill="${W}" ${O} transform="rotate(${a} ${x} ${y})"/>`).join(''))+delt(t,104,198,34)+delt(t,276,198,34)
   +it(l,3,[190,210],ln('M118 184Q190 268 262 184',K,17)+ln('M118 184Q190 268 262 184',S,11,'stroke-dasharray="6 14"')+`<path d="M190 226l-15 11l7 31h16l7 -31z" fill="${SD}" ${O}/>`)
   +it(l,4,[190,160],ln('M84 186l8 9l-5 9l10 8M294 184l-8 9l5 9l-9 8',t.d,4.500))+at(190,132,.74,face(t,E||'mean',M||'grit')))+(l>3?it(l,4,[190,60],[[-1,122],[1,258]].map(([s,x])=>g('puff',[x,96],ci(x+s*10,96,13,W)+ci(x+s*28,86,17,W)+ci(x+s*46,98,11,W))).join('')):''),
 (t,l,E,M)=>g('breath',[190,384],torso(t,{w:88,wa:44,leg:36,abs:1,shoe:W,extra:shorts('#14151A','#14151A',44)+it(l,2,[190,190],ln('M154 176Q190 246 226 176',K,11)+ln('M154 176Q190 246 226 176',W,6)+`<path d="M176 206h28l6 11l-20 21l-20 -21z" fill="#8CF4FF" ${O}/>`)})
   +arm(t,[102,200],[44,196],[58,118],1.14,1)+arm(t,[278,200],[336,196],[322,118],1.14,-1)+delt(t,102,194,33)+delt(t,278,194,33)
   +it(l,3,[322,130],`<g transform="translate(326 92) rotate(12)"><rect x="-19" y="-31" width="38" height="62" rx="8" fill="${K}" stroke="${W}" stroke-width="3.500"/><circle cx="-8" cy="-19" r="5" fill="#8CF4FF"/><circle cx="6" cy="-19" r="3" fill="${W}"/></g>`)
   +pa('M146 128h88l-7 46q-37 24 -74 0z',t.c,`stroke="${t.d}" stroke-width="5" stroke-linejoin="round"`)+at(190,118,.74,face(t,E||'shades',M||'smirk'))+pa('M134 92Q132 50 176 52Q196 36 222 50Q252 54 248 94Q222 72 190 74Q158 74 134 92z','#7A3B12',O)
   +it(l,5,[190,50],pa('M146 60l-10 -42l28 18l26 -30l26 30l28 -18l-10 42z','#FFE14D',O)+ci(190,46,6,'#FF3B78',O)+ci(163,49,4,'#22BDFB')+ci(217,49,4,'#22BDFB')))+g('glint',[262,116],star(262,116,17)),
 (t,l,E,M)=>`<path d="M104 378h172l14 34h-200z" fill="${l>4?'#FFC814':'#E6DDCB'}" stroke="${l>4?'#C98A00':'#B5A88E'}" stroke-width="4" stroke-linejoin="round"/><path d="M96 372h188v14h-188z" fill="${W}" stroke="#B5A88E" stroke-width="4" stroke-linejoin="round"/><g transform="translate(0 -17)">`+torso(t,{w:90,wa:44,leg:37,abs:1,shoe:l>4?'#FFC814':'#E6DDCB',extra:pa('M142 286h96l14 58q-60 20 -124 0z',W,'stroke="#CFC4AF" stroke-width="4" stroke-linejoin="round"')+ln('M160 296l-6 46M182 296l-2 52M206 296l4 50M226 296l10 42','#CFC4AF',4)+it(l,3,[170,240],pa('M104 190Q190 236 246 284L232 298Q168 256 98 214z','#FFC814','stroke="#C98A00" stroke-width="4" stroke-linejoin="round"')+ln('M136 284h108','#FFC814',11))})
   +arm(t,[100,198],[42,204],[50,124],1.16,1)+(l>4?arm(t,[280,198],[336,150],[330,72],1.1,-1):arm(t,[280,198],[338,204],[330,124],1.16,-1))+delt(t,102,194,34)+delt(t,278,194,34)+it(l,5,[330,58],g('spin',[330,58],ci(330,58,35,'#C98A00')+ci(329,57,32,'#FFC814')+`<circle cx="329" cy="57" r="24" fill="none" stroke="#C98A00" stroke-width="4"/>`+ci(329,57,9,W,'stroke="#C98A00" stroke-width="3"')+ln('M329 38v6M329 70v6','#C98A00',5)))
   +at(190,126,.74,face(t,E||'marble',M||'marble',{hub:l>1?['#FFC814','#C98A00']:['#E6DDCB','#B5A88E']}))+it(l,2,[190,110],laurel(126,.74))+(l<4?ln('M124 232l12 12l-4 12M246 250l-8 11','#B5A88E',3.500):it(l,4,[190,240],ln('M124 226l12 14l-5 14l12 11l-3 12M250 240l-10 13l8 9l-6 12M168 92l8 12l-5 8M296 190l-10 9l6 9','#FFC814',4.500)))+'</g>',
 (t,l,E,M)=>`<g transform="translate(15 34) scale(.92)">`+g('hover',[190,384],
   it(l,5,[190,196],`<g class="orb" style="transform-origin:190px 196px"><circle cx="190" cy="196" r="150" fill="none" stroke="${K}" stroke-width="25"/><circle cx="190" cy="196" r="150" fill="none" stroke="#FFC814" stroke-width="17"/><circle cx="190" cy="196" r="150" fill="none" stroke="#FFF6B8" stroke-width="4"/>${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+.2,x=190+Math.cos(a)*150,y=196+Math.sin(a)*150;return ci(x,y,20,K)+ci(x,y,16,i%2?'#00C2FF':'#FF2E63')+ci(x,y,6,W)}).join('')}</g>`)
   +it(l,2,[190,190],pa('M108 176Q46 268 66 392Q98 352 126 382Q148 346 190 372Q232 346 254 382Q282 352 314 392Q334 268 272 176z','#FF2E63',`${O} class="cape" style="transform-origin:190px 180px"`)+ln('M92 250q-14 60 -10 104M288 250q14 60 10 104','#C4123F',6))
   +'<g transform="translate(0 -14)">'+torso(t,{w:98,wa:43,leg:40,abs:1,shoe:l>2?'#00C2FF':W,extra:pa('M142 286h96l13 52q-61 20 -122 0z',W,O)+ln('M164 298l-5 40M190 298v46M216 298l5 40','#FFE07A',5)+ln('M137 285h106',K,18)+ln('M137 285h106','#00C2FF',11)+ci(190,285,14,'#FFE94D',O)+pa('M194 275l-10 11h6l-4 10l10 -12h-6z',K)})
   +arm(t,[96,196],[40,170],[48,88],1.27,1)+arm(t,[284,196],[342,206],[300,268],1.25,-1)
   +it(l,3,[190,190],`<g transform="rotate(6 46 118)"><rect x="24" y="106" width="42" height="42" rx="9" fill="#00C2FF" ${O}/>`+ln('M31 119h28M31 134h28',W,5)+`</g><g transform="rotate(-54 322 240)"><rect x="301" y="218" width="42" height="42" rx="9" fill="#00C2FF" ${O}/>`+ln('M308 231h28M308 246h28',W,5)+'</g>')
   +delt(t,96,190,38)+delt(t,284,190,38)
   +it(l,3,[190,186],[-1,1].map(q=>{const X=v=>190+q*v;return pa(`M${X(52)} 198Q${X(54)} 140 ${X(98)} 142Q${X(146)} 146 ${X(146)} 204Q${X(100)} 178 ${X(52)} 198z`,W,O)+pa(`M${X(62)} 180Q${X(68)} 152 ${X(98)} 154Q${X(130)} 158 ${X(134)} 186Q${X(98)} 166 ${X(62)} 180z`,'#00C2FF')+pa(`M${X(86)} 146L${X(108)} 108L${X(120)} 150z`,'#FFE94D',O)}).join(''))
   +(l>1?it(l,2,[190,186],ln('M120 178Q190 218 260 178',K,16)+ln('M120 178Q190 218 260 178','#FFE94D',9)+ci(190,199,12,'#00C2FF',O)):'')
   +it(l,5,[190,90],Array.from({length:9},(_,i)=>{const a=(-90+(i-4)*21)*Math.PI/180,L=i%2?104:128,x=190+Math.cos(a)*L,y=112+Math.sin(a)*L,p=a+Math.PI/2;return pa(`M${(190+Math.cos(a)*54+Math.cos(p)*11).toFixed(1)} ${(112+Math.sin(a)*54+Math.sin(p)*11).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${(190+Math.cos(a)*54-Math.cos(p)*11).toFixed(1)} ${(112+Math.sin(a)*54-Math.sin(p)*11).toFixed(1)}z`,i%2?W:'#FFE94D',O)}).join(''))
   +pa('M130 104Q108 78 128 66Q108 40 140 44Q136 14 166 30Q178 -2 200 28Q226 8 232 38Q264 34 254 62Q276 76 252 104Q222 60 190 62Q160 60 130 104z',W,`${O} class="hair" style="transform-origin:190px 90px"`)+at(190,116,.76,face(t,E||'glow',M||'grin',{hub:[W,'#FFE07A']}))+laurel(116,.76,l>2?'#FFE94D':W,'#D98200')
   +(l<2?[[92,182,-20],[148,232,10],[268,300,14],[150,352,0],[222,132,30]].map(([x,y,q])=>`<path transform="translate(${x} ${y}) rotate(${q})" d="M-15 -9L-2 -14L15 -6L11 9L-7 13z" fill="#FBF7EE" stroke="#B5A88E" stroke-width="3" stroke-linejoin="round"/>`).join('')+g('rise r1',[330,320],pa('M322 316l14 -6l8 12l-12 8z','#FBF7EE','stroke="#B5A88E" stroke-width="3"'))+g('rise r2',[60,330],pa('M52 326l16 -4l6 12l-16 6z','#FBF7EE','stroke="#B5A88E" stroke-width="3"')):'')
   +it(l,4,[48,60],g('puls',[48,58],`<g transform="translate(47 52) rotate(16) scale(1.55)">${pa('M6 -44L-20 6H-3L-10 44L20 -10H3L14 -44z','#8CF4FF',O)}${pa('M4 -30L-9 1H2L-3 22L10 -4H0L7 -30z',W)}</g>`))
   +it(l,5,[318,270],g('puls',[312,262],`<g transform="translate(318 266) rotate(-62) scale(1.05)">${pa('M6 -44L-20 6H-3L-10 44L20 -10H3L14 -44z','#FFE94D',O)}</g>`))
   +(l>4?[[40,372,17,0],[346,360,14,1],[92,400,11,2],[300,404,12,3]].map(([x,y,q,k])=>g('float'+(k%2?' b':''),[x,y],pa(P(rp(6,q,k*20).map(([u,v],n)=>[u*(n%2?1:.8)+x,v+y])),'#5B2BB8',O))).join(''):'')+'</g>')+'</g>',
];
// ---- aura: more of it with every level
const flame=(rx,ry,cy,n,up,seed)=>{const P=[],f=x=>x.toFixed(1);for(let i=0;i<=n;i++){const a=(118+i*304/n)*Math.PI/180;P.push([190+Math.cos(a)*rx,cy+Math.sin(a)*ry,a])}
 let d=`M${f(P[0][0])} ${f(P[0][1])}`;for(let i=0;i<n;i++){const [x0,y0]=P[i],[x1,y1]=P[i+1],m=(P[i][2]+P[i+1][2])/2,hi=Math.max(0,-Math.sin(m)),h=up*(.42+.58*hi)*(.72+.14*((i*3+seed)%5)),mx=190+Math.cos(m)*rx,my=cy+Math.sin(m)*ry,tx=mx+Math.cos(m)*(14+12*(1-hi)),ty=my-h+(1-hi)*8;
  d+=`C${f(x0+Math.cos(m)*20)} ${f(y0-h*.12)} ${f(tx-Math.cos(m)*2)} ${f(ty+h*.45)} ${f(tx)} ${f(ty)}C${f(tx+Math.cos(m)*3)} ${f(ty+h*.5)} ${f(x1+Math.cos(m)*12)} ${f(y1-h*.02)} ${f(x1)} ${f(y1)}`}return d+`Q190 ${f(cy+ry*1.1)} ${f(P[0][0])} ${f(P[0][1])}z`};
const aura=(t,l,i=0)=>{if(l<4)return '';if(l===4)l=3;const big=i>3,k=[0,0,.9,1,1.07,1.13][l],[a,b]=t.aura,cy=big?238:250,rx=(big?142:118)*k,ry=(big?150:134)*k,at0=[190,390],n=l<3?11:l<5?13:15,up=[0,0,52,74,92,108][l];
 let o=g('flick',at0,pa(flame(rx,ry,cy,n,up,1),a,l>2?`stroke="${K}" stroke-opacity=".14" stroke-width="4"`:''));if(l>4)o=g('flick f2',at0,pa(flame(rx*1.08,ry*1.05,cy,17,up*1.12,3),i===7?'#8CF4FF':W))+o;
 o+=g('flick f3',at0,pa(flame(rx*.84,ry*.86,cy+8,n-2,up*.72,2),b));if(l>=4)o+=g('flick f1',at0,pa(flame(rx*.7,ry*.72,cy+16,n-4,up*.5,4),W,'opacity=".75"'));return o};
const extras=(t,l)=>{let o='';const [a,b]=t.aura;if(l>=3)for(let i=0;i<(l-2)*3;i++){const x=34+((i*97)%312),y=70+((i*61)%270);o+=g(`rise r${i%4}`,[x,y],i%3?`<rect x="${x-4}" y="${y-4}" width="8" height="8" rx="1.500" fill="${i%2?b:W}" transform="rotate(45 ${x} ${y})"/>`:pa(`M${x} ${y-9}q1.500 8 9 9q-7.500 1 -9 9q-1.500 -8 -9 -9q7.500 -1 9 -9z`,W))}
 if(l>=5&&t!==T[7])o+=[[40,150,-18],[342,170,16]].map(([x,y,r],i)=>g(`zap z${i}`,[x,y],bolt(x,y,.72,r,b,K))).join('');
 if(l>=5&&t!==T[7])o+=[[58,300,12],[326,318,-20]].map(([x,y,r],i)=>g(`zap z${i%2}`,[x,y],bolt(x,y,.56,r,W,K))).join('');return o};
const ring=(t,l)=>l<5||t===T[7]?'':`<g class="orb" style="transform-origin:190px 226px"><circle cx="190" cy="226" r="${l>4?182:176}" fill="none" stroke="${W}" stroke-width="${l>4?6:3}" stroke-dasharray="${l>4?'34 14':'5 13'}" opacity=".9"/>${l>4?[0,90,180,270].map(a=>{const r=a*Math.PI/180;return ci(190+Math.cos(r)*182,226+Math.sin(r)*182,13,K)+ci(190+Math.cos(r)*182,226+Math.sin(r)*182,10,t.c)+ci(190+Math.cos(r)*182,226+Math.sin(r)*182,3.500,K)}).join(''):''}</g>`;
const rays=t=>`<g class="sun" style="transform-origin:190px 230px">${Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180,b=(i*30+15)*Math.PI/180;return `<path d="M190 230L${190+Math.cos(a)*420} ${230+Math.sin(a)*420}L${190+Math.cos(b)*420} ${230+Math.sin(b)*420}z" fill="${t.ray}"/>`}).join('')}</g>`;
const inner=(i,l,m,au=1)=>{const t=T[i];return (au&&m!=='lose'?`<g class="aura">${aura(t,l,i)}</g>`:'')+el(190,391,96,9,'#000','opacity=".16"')+F[i](t,l,...(MOODS[m]||[]))+(m==='lose'?'':extras(t,l))};
const MOODS={win:['shades','big'],lose:['sad','frown'],hurt:['hurt','ouch'],mad:['mean','grit']};
const scene=(i,l,bg=1,m)=>`<svg viewBox="0 0 380 420" class="scene" aria-hidden="true">${bg?`<rect width="380" height="420" fill="${T[i].bg}"/>${rays(T[i])}`:''}${ring(T[i],l)}${inner(i,l,m)}</svg>`;
// Small badge: just the head, on its colour, with level pips.
const HEAD=[['sleepy','meh'],['open','smile'],['open','grin'],['mean','grin'],['mean','grit'],['shades','smirk'],['marble','marble'],['glow','grin']];
const chip=(i,l=0,s=64)=>{const t=T[i],o=i===6?{hub:['#FFC814','#C98A00']}:i===7?{hub:[W,'#FFE07A']}:{};let top='';
 if(i===1)top=pa('M-72 -28A78 78 0 0172 -28Q0 -62 -72 -28z','#FF3B78');if(i===3)top=[-1,1].map(q=>'').join('')+pa('M-52 -66Q0 -118 52 -66z','#FF3B78',`stroke="${K}" stroke-width="4"`);if(i===5)top=pa('M-74 -34Q-80 -92 -18 -88Q8 -108 42 -90Q84 -84 76 -30Q42 -62 0 -60Q-42 -58 -74 -34z','#7A3B12',`stroke="${K}" stroke-width="4"`);
 const lau=i>5?`<g transform="translate(-190 0)">${laurel(0,1,i>6?W:'#FFC814',i>6?'#F09A00':'#C98A00')}</g>`:'';
 const pips=l?Array.from({length:5},(_,p)=>{const x=(p-2)*30;return `<path transform="translate(${x} 98) rotate(45)" d="M-10 -10h20v20h-20z" fill="${p<l?'#FFE14D':'rgba(0,0,0,.28)'}" stroke="${K}" stroke-width="4"/>`}).join(''):'';
 return `<svg viewBox="-130 -130 260 260" width="${s}" height="${s}" style="border-radius:27%;display:block;flex:none" aria-hidden="true"><rect x="-130" y="-130" width="260" height="260" fill="${t.bg}"/><path d="M0 -10L-130 -150H-50zM0 -10L20 -150H90zM0 -10L150 -90V-20zM0 -10L-150 -60V10zM0 -10L-150 80V160zM0 -10L-40 150H30zM0 -10L150 60V150z" fill="${t.ray}"/>${i===3?[-1,1].map(q=>ci(q*62,-72,32,t.d)+ci(q*62,-73,28,t.c)+ci(q*62,-70,17,'#FF9CC0')).join(''):''}<g transform="translate(0 ${l?-20:4}) scale(${l?.98:1.080})">${face(t,...HEAD[i],o)}${top}${lau}</g>${pips}</svg>`};
// ---- badges, 40 of them. Drawn around 0,0 inside 300 x 300.
var rp=(n,r,o=-90)=>Array.from({length:n},(_,i)=>{const a=(o+i*360/n)*Math.PI/180;return [Math.cos(a)*r,Math.sin(a)*r]});
var P=l=>'M'+l.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')+'z';
const star2=(n,a,b)=>rp(n*2,1).map(([x,y],i)=>[x*(i%2?b:a),y*(i%2?b:a)]);
const SH=[[[-50,-48],[50,-48],[62,-30],[58,48],[44,58],[-44,58],[-58,48],[-62,-30]],rp(14,64),[[0,-66],[28,-54],[58,-52],[56,6],[36,42],[0,70],[-36,42],[-56,6],[-58,-52],[-28,-54]],rp(6,72),rp(8,70,-67.5),[[0,-76],[34,-50],[70,-44],[58,0],[44,46],[0,78],[-44,46],[-58,0],[-70,-44],[-34,-50]],[[0,-80],[66,-42],[60,26],[40,58],[0,78],[-40,58],[-60,26],[-66,-42]],star2(8,86,64)];
const ICON=[
 t=>pa('M-34 -4v-14q0 -12 12 -12h44q12 0 12 12v14z','#FF6FA5',O)+pa('M-42 -4q12 -8 16 6h52q4 -14 16 -6v28h-84z','#FF6FA5',O)+ln('M0 4v18M-34 26v8M34 26v8',K,5),
 t=>ln('M-24 -6q-2 -22 8 -26M-8 -8q-4 -20 6 -30M8 -8q2 -18 12 -24','#FFE14D',7)+ln('M6 -34L34 -46M12 -24L40 -34','#8A4A1E',5)+pa('M-38 -6h76q-2 40 -38 40t-38 -40z','#FF3B34',O)+ln('M-28 8h56',W,5),
 t=>ln('M0 6V-14',K,10)+ln('M0 6V-14','#1DB954',5)+pa('M0 -12Q-34 -8 -32 -38Q-2 -38 0 -12zM0 -14Q30 -14 30 -42Q2 -42 0 -14z','#4BE07C',O)+mini(0,20,0,1.250),
 t=>pa('M-42 22L36 -28Q46 -10 44 22z','#FFE14D',O)+pa('M-42 22h86v14h-86z','#FFB800',O)+ci(6,10,8,'#E09A00')+ci(28,-4,6,'#E09A00')+ci(-16,16,5,'#E09A00'),
 t=>`<path d="M-14 -22a14 14 0 1128 0" fill="none" stroke="${K}" stroke-width="13"/><path d="M-14 -22a14 14 0 1128 0" fill="none" stroke="${S}" stroke-width="6"/>`+pa('M-24 -20h48l18 54h-84z','#4A4E5C',O)+ln('M-20 -8h12',SD,5)+`<path d="M-15 24v-20l-8 5M0 4h20M10 4v20" stroke="${W}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 t=>pa('M-46 -16h92v7q-3 26 -24 26q-15 0 -19 -20h-6q-4 20 -19 20q-21 0 -24 -26z',K)+pa('M-36 -10h15l-11 17q-4 -8 -4 -17zM12 -10h15l-11 17q-4 -8 -4 -17z',W)+star(30,-30,15)+star(-32,30,9),
 t=>pa('M-22 -14h44v40h-44z',W,O)+ln('M-10 -8v30M0 -8v30M10 -8v30','#CFC4AF',4)+pa('M-34 26h68v12h-68zM-32 -28h64v14h-64z',W,O)+ci(-30,-18,9,'#FFC814',O)+ci(30,-18,9,'#FFC814',O)+pa('M-34 -30L0 -48L34 -30z','#FFC814',O),
 t=>[-1,1].map(q=>[0,1,2,3].map(k=>{const a=(90+q*(30+k*32))*Math.PI/180;return `<ellipse cx="${Math.cos(a)*40}" cy="${Math.sin(a)*40}" rx="12" ry="6.500" fill="${W}" ${O} transform="rotate(${90+q*(30+k*32)+90-q*24} ${Math.cos(a)*40} ${Math.sin(a)*40})"/>`}).join('')).join('')+pa('M8 -44L-24 8H-4L-12 44L24 -10H4L18 -44z','#FFE94D',O),
];
const FACE=['#C4F7DF','#FFF0DC','#D8E6FF','#E9E3FF','#FFD0CC','#FF3F86','#2D63FF','#7B22FF'];
const pt=(n,l,s)=>l>=n?`<g class="pt p${n}">${s}</g>`:'';
const emblem=(i,l)=>{const t=T[i],sh=SH[i],sc=(k)=>P(sh.map(([x,y])=>[x*k,y*k])),big=i>3,gold=['#FFE14D','#F0A400'];
 const db=a=>`<g transform="rotate(${a})">${`<rect x="-122" y="-5" width="244" height="10" rx="5" fill="${S}" ${O}/>`+[-1,1].map(s=>[[78,16,46,t.c],[95,13,34,W]].map(([x,w,h,c])=>`<rect x="${s>0?x:-x-w}" y="${-h/2}" width="${w}" height="${h}" rx="5" fill="${c}" ${O}/>`).join('')).join('')}</g>`;
 const wing=s=>`<g transform="scale(${s} 1)">${[[-30,82,16],[-8,72,15],[14,60,14],...(big?[[34,48,12]]:[])].map(([a,len,w],k)=>`<g transform="translate(40 ${-24+k*17}) rotate(${a-14})"><path d="M0 ${-w}Q${len*.7} ${-w*1.500} ${len+14} ${-w*.7}Q${len*.8} ${w} 0 ${w}z" fill="${k%2?t.aura[1]:W}" ${O}/></g>`).join('')}</g>`;
 const spikes=[-28,0,28].map(x=>{const h=x?22:38,y=x?-58:-66;return pa(`M${x-12} ${y+8}L${x} ${y-h}L${x+12} ${y+8}z`,x?W:gold[0],O)}).join('');
 const gem=`<g transform="translate(0 ${i===7?-68:-62})">${pa('M0 -15L14 0L0 15L-14 0z','#FF3B78',O)+pa('M0 -11L-10 0H0z','#FFB0CF')}</g>`;
 const fl=`<g transform="translate(-190 -250)">${g('flick',[190,360],pa(flame(108,104,248,13,72,1),t.aura[0],O))+g('flick f3',[190,360],pa(flame(92,88,252,11,48,2),t.aura[1]))}</g>`;
 const orb=`<g class="orb" style="transform-origin:0 0"><circle r="132" fill="none" stroke="${W}" stroke-width="5" stroke-dasharray="26 11.700"/>${[0,1,2,3].map(k=>{const a=k*Math.PI/2+.4,x=Math.cos(a)*132,y=Math.sin(a)*132;return ci(x,y,12,K)+ci(x,y,9,gold[0])+ci(x,y,3,K)}).join('')}</g>`;
 return `<svg viewBox="-150 -150 300 300" class="em" role="img" aria-label="${t.n} ${l} badge">${pt(5,l,orb+fl)}${pt(3,l,wing(1)+wing(-1))}${pt(2,l,db(-36)+(big?db(36):''))}${pt(4,l,spikes)}<path d="${sc(1.040)}" transform="translate(0 6)" fill="${K}" stroke="${K}" stroke-width="12" stroke-linejoin="round"/><path d="${sc(1)}" fill="${l>4?gold[0]:l>2?W:t.d}" stroke="${K}" stroke-width="6" stroke-linejoin="round"/><path d="${sc(.86)}" fill="${t.c}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="${sc(.7)}" fill="${FACE[i]}"/><g transform="translate(0 2) scale(${i===7?.98:.92})">${ICON[i](t)}</g>${pt(4,l,gem)}</svg>`};
// What each level brings.
const UP=[
 ['Got off the couch','Water, not popcorn','Real shoes','Headband and first aura','Wide awake'],['Shows up','Wristbands','Tiny dumbbells','A biceps, finally','Two biceps'],
 ['One plate a side','Second plate','Gloves and chalk','Third plate, first aura','Fourth plate'],['Backwards cap','Shaker bottle','Gold chain','First aura','Never leaves'],
 ['Lifting belt','Wrist wraps','Iron chains','Steam and veins','Cracks the floor'],['Shades','Diamond chain','Mirror selfie','Glow up','The crown'],
 ['Fresh marble','Laurel wreath','Gold sash','Cracks fill with gold','Gold discus'],['The statue wakes up','The cape','Sky armour','Holds lightning','The storm itself'],
];
if(typeof module!=='undefined')module.exports={T,scene,chip,emblem,UP};
