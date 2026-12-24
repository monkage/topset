// Made by tools/show/sounds.py from tools/show/sfx.js. Do not edit by hand.
// Every sound is made on the spot, so there are no files to download and nothing to license.
let AC=null,OUT=null,mute=false;
const audio=()=>{if(mute)return null;if(!AC){let up=null;try{up=parent!==window&&parent.TOPSET_AUDIO}catch(e){}if(up){AC=up;wire(AC);return AC}const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();wire(AC)}if(AC.state==='suspended')AC.resume();return AC};
function wire(c){const k=c.createDynamicsCompressor();k.threshold.value=-5;k.ratio.value=14;k.attack.value=.002;k.release.value=.09;LIM=k;OUT=k;k.connect(c.destination)}
let LIM=null;const VOL={"tap": 5.0, "pop": 2.74, "whoosh": 2.19, "hit": 1.37, "crit": 0.8, "bell": 1.28, "rumble": 3.21, "beam": 1.79, "ko": 0.68, "freeze": 1.1, "fall": 1.6, "slam": 1.0, "win": 1.27, "lose": 3.38, "talk": 4.38, "squeak": 2.55, "charge": 2.17, "level": 2.22, "tick": 4.21, "rank": 0.88};
// Each sound gets its own volume, so a tap stays small and a knockout does not.
const aim=(c,n)=>{OUT=c.createGain();OUT.gain.value=VOL[n]||1;OUT.connect(LIM)};
let NB=null;const nbuf=c=>{if(NB&&NB.sampleRate===c.sampleRate)return NB;NB=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return NB};
const env=(c,t,a,d,g)=>{const n=c.createGain();n.gain.setValueAtTime(.0001,t);n.gain.linearRampToValueAtTime(g,t+a);n.gain.exponentialRampToValueAtTime(.0001,t+a+d);n.connect(OUT);return n};
const tone=(c,t,type,f0,f1,d,g,a=.004)=>{const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);o.connect(env(c,t,a,d,g));o.start(t);o.stop(t+a+d+.05)};
const hiss=(c,t,ft,f0,f1,d,g,a=.004,q=1)=>{const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=nbuf(c);s.loop=true;f.type=ft;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+a+d);s.connect(f);f.connect(env(c,t,a,d,g));s.start(t,Math.random());s.stop(t+a+d+.05)};
// Iron on iron: a few partials that do not line up, each dying at its own speed.
const clang=(c,t,k=1,g=.2)=>[1,1.86,2.74,4.12,5.83].forEach((m,i)=>tone(c,t,i?'sine':'triangle',310*k*m,308*k*m,.55/(1+i*.55),g/(1+i*.6),.002));
const horn=(c,t,f,d,g)=>{tone(c,t,'sawtooth',f,f,d,g*.5,.02);tone(c,t,'square',f*1.003,f*1.003,d,g*.22,.02)};
const SFX={
 tap:(c,t)=>tone(c,t,'sine',520,380,.05,.18),
 pop:(c,t)=>{tone(c,t,'sine',260,720,.09,.35);hiss(c,t,'highpass',3000,5000,.04,.08)},
 whoosh:(c,t)=>hiss(c,t,'bandpass',420,3000,.2,.55,.07,1.400),
 hit:(c,t,p=1)=>{tone(c,t,'sine',210,46,.24,.95*p);tone(c,t,'triangle',420,110,.12,.5*p);hiss(c,t,'lowpass',3800,300,.14,.75*p);clang(c,t,.9,.1*p)},
 crit:(c,t)=>{tone(c,t,'sine',240,28,.75,1);tone(c,t,'triangle',520,90,.3,.55);tone(c,t,'triangle',120,30,.55,.6);hiss(c,t,'lowpass',7000,160,.8,.9);clang(c,t+.02,.62,.26);clang(c,t+.09,1.240,.12)},
 bell:(c,t)=>[0,.16].forEach(q=>{[880,1320,2210,2950].forEach((f,i)=>tone(c,t+q,'sine',f,f*.998,.9/(1+i*.5),.2/(1+i*.5),.002))}),
 rumble:(c,t)=>{hiss(c,t,'lowpass',90,260,.8,.9,.25);tone(c,t,'sawtooth',46,82,.95,.16,.3)},
 beam:(c,t,d=2.9)=>{tone(c,t,'sawtooth',88,260,d,.15,.12);tone(c,t,'sawtooth',89.500,268,d,.15,.12);hiss(c,t,'bandpass',500,3600,d*.95,.3,.2,.8);for(let i=0;i<d*9;i++)hiss(c,t+.2+i/9+Math.random()*.05,'highpass',3500,7000,.03,.2)},
 ko:(c,t)=>{tone(c,t,'sine',900,70,.7,.3);tone(c,t+.62,'sine',150,34,.4,1);hiss(c,t+.62,'lowpass',2200,120,.35,.8);clang(c,t+.64,.7,.2)},
 freeze:(c,t)=>{tone(c,t,'sine',240,28,.55,1);hiss(c,t,'highpass',5200,900,.09,.8);clang(c,t,1.9,.22);tone(c,t+.02,'sine',2350,2300,.9,.09,.01)},
 fall:(c,t)=>{tone(c,t,'triangle',1250,190,1.4,.22,.05);tone(c,t,'sine',620,95,1.4,.2,.05);hiss(c,t+.9,'bandpass',300,1900,.5,.3,.3)},
 slam:(c,t)=>{tone(c,t,'sine',190,22,1.1,1);tone(c,t,'triangle',95,30,.5,.8);hiss(c,t,'lowpass',7000,90,.8,1);hiss(c,t+.05,'bandpass',900,180,1.2,.3,.02);clang(c,t+.02,.5,.34);tone(c,t+.2,'sine',120,26,.6,.7);for(let i=0;i<7;i++)hiss(c,t+.3+i*.09,'bandpass',700+((i*331)%900),300,.05,.35)},
 win:(c,t)=>{[[0,392,.12],[.13,392,.12],[.26,392,.12],[.4,523,.26],[.68,466,.14],[.83,523,.6]].forEach(([q,f,d])=>{horn(c,t+q,f,d,.32);horn(c,t+q,f*1.260,d,.18)});tone(c,t+.83,'sine',130,65,.5,.5)},
 lose:(c,t)=>[[0,311,.3],[.36,293,.3],[.72,277,.3],[1.080,261,.95]].forEach(([q,f,d],i)=>{horn(c,t+q,f,d,.3);if(i===3)for(let k=0;k<5;k++)horn(c,t+q+.15+k*.15,k%2?f*.97:f*.94,.14,.16)}),
 talk:(c,t)=>{for(let i=0;i<7;i++)tone(c,t+i*.065,'square',150+((i*53)%90),170+((i*31)%110),.045,.12)},
 squeak:(c,t)=>{for(let i=0;i<6;i++)tone(c,t+i*.075,'triangle',480-i*28,410-i*30,.05,.2)},
 charge:(c,t,d=.42)=>{tone(c,t,'triangle',160,520,d,.26,.05);hiss(c,t,'bandpass',300,2400,d,.24,.1)},
 level:(c,t)=>{clang(c,t,1.150,.26);tone(c,t,'sine',160,60,.18,.7);[523,659,784,1047].forEach((f,i)=>{tone(c,t+.1+i*.075,'triangle',f,f,.26,.24);tone(c,t+.1+i*.075,'sine',f*2,f*2,.2,.08)})},
 tick:(c,t,p=1)=>tone(c,t,'square',300*p,340*p,.035,.16),
 rank:(c,t)=>{tone(c,t,'sine',210,26,1,1);hiss(c,t,'lowpass',8000,140,1,.75);clang(c,t+.02,.6,.24);[[261,.05],[392,.05],[523,.05],[659,.18],[784,.18],[1047,.34]].forEach(([f,q])=>{horn(c,t+q,f,1.150,.16);tone(c,t+q,'triangle',f*2,f*2,1.300,.08,.03)});for(let i=0;i<12;i++)tone(c,t+.5+i*.055,'sine',1568+((i*7)%5)*210,1568+((i*7)%5)*212,.16,.06)},
};
const play=(n,...a)=>{try{const c=audio();if(c){aim(c,n);SFX[n](c,c.currentTime+.005,...a)}}catch(e){}};

export const hum=play;export const wake=()=>{try{return audio()}catch(e){return null}};
