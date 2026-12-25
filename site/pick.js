// The app's rule for the next bench press, after three equal sets. src/site.test.ts checks it against the app itself.
const PICK=(w,r,kg)=>{const st=kg?2.5:5,u=kg?'kg':'lb',P=kg?2.20462262:1,all=`${r}, ${r}, ${r}`,max=x=>x*(1+(r+1.5)/30);
if(r>=10){const n=w+st,e=Math.floor(30*(max(w)/n-1)),b=e<7?Math.max(11,Math.min(13,r+Math.ceil((7-e)*n/w))):10;if(r<b)return{w,r:b,why:`You hit ${all}. ${n} ${u} is a big jump from ${w}, so build to ${b} reps first.`,up:0};return{w:n,r:Math.max(8,Math.min(10,e)),why:`You hit ${all} at ${w} ${u}, so try ${st} more. Fewer reps is normal.`,up:1}}
if(r<6){const d=Math.max(st,Math.floor(max(w)/(1+10.5/30)/st)*st);if(d<w)return{w:d,r:9,why:`You got ${all} at ${w} ${u}. ${d} ${u} should put you at 8 to 10 reps.`,up:-1}}
if(r<8)return{w,r:8,why:`You got ${all}. Stay at ${w} ${u} and get every set to 8.`,up:0};
return{w,r:Math.min(10,r+1),why:`You got ${all}. Stay at ${w} ${u} and add a rep.`,up:0}};
