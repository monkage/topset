"""Records the short sounds the app plays outside the rank-up and fight page, from tools/show/sfx.js, and writes the browser version."""
import asyncio, base64, os, subprocess
from playwright.async_api import async_playwright
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..'); OUT = os.path.join(R, 'modules/keep/android/src/main/res/raw')
WANT = {'tap': .25, 'pop': .3, 'whoosh': .5, 'bell': 1.8, 'crit': 1.0, 'win': 1.8, 'level': 1.0, 'tick': .12, 'slam': 1.6, 'charge': .6}
async def main():
    os.makedirs(OUT, exist_ok=True); js = open(os.path.join(H, 'sfx.js')).read()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox']); g = await b.new_page(); await g.set_content('<p>x'); await g.add_script_tag(content=js)
        for n, d in WANT.items():
            wav = await g.evaluate("""async([n,d])=>{const c=new OfflineAudioContext(1,Math.ceil(44100*d),44100);NB=null;wire(c);aim(c,n);SFX[n](c,.005);const q=(await c.startRendering()).getChannelData(0),v=new DataView(new ArrayBuffer(44+q.length*2)),s=(o,t)=>[...t].forEach((x,i)=>v.setUint8(o+i,x.charCodeAt(0)));let m=0;q.forEach(x=>m=Math.max(m,Math.abs(x)));const f=Math.min(1,.92/m),e=Math.floor(44100*.03);s(0,'RIFF');v.setUint32(4,36+q.length*2,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,44100,true);v.setUint32(28,88200,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,q.length*2,true);q.forEach((x,i)=>v.setInt16(44+i*2,x*f*Math.min(1,(q.length-i)/e)*32767,true));let o='';new Uint8Array(v.buffer).forEach(x=>o+=String.fromCharCode(x));return btoa(o)}""", [n, d])
            open('/tmp/s.wav', 'wb').write(base64.b64decode(wav)); f = os.path.join(OUT, f'snd_{n}.ogg'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/s.wav', '-c:a', 'libvorbis', '-q:a', '4', f], check=True); print(n, os.path.getsize(f))
        await b.close()
    open(os.path.join(R, 'src/form/synth.js'), 'w').write('// Made by tools/show/sounds.py from tools/show/sfx.js. Do not edit by hand.\n' + js + '\nexport const hum=play;export const wake=()=>{try{return audio()}catch(e){return null}};\n')
asyncio.run(main())
