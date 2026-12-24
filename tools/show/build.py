"""Packs the rank-up and fight page into one string the app can show. Run after changing anything in tools/show."""
import base64, glob, io, json, os
from fontTools import subset
from fontTools.ttLib import TTFont
R = os.path.join(os.path.dirname(__file__), '..', '..'); H = os.path.dirname(__file__)
def font(p):
    f = TTFont(glob.glob(os.path.join(R, 'node_modules/@expo-google-fonts', p), recursive=True)[0]); s = subset.Subsetter(subset.Options(flavor='woff2', layout_features=['*'])); s.populate(unicodes=list(range(32, 127)) + [0x2019, 0x2212, 0xB4]); s.subset(f); f.flavor = 'woff2'; b = io.BytesIO(); f.save(b)
    return 'data:font/woff2;base64,' + base64.b64encode(b.getvalue()).decode()
rd = lambda n: open(os.path.join(H, n)).read()
s = rd('page.html').replace('FONTX', font('sofia-sans-extra-condensed/**/*_800ExtraBold.ttf')).replace('FONTB', font('sofia-sans/**/*_800ExtraBold.ttf')).replace('CSSMOVES', rd('moves.css')).replace('<script>ART</script>', '<script>' + rd('art.js') + '</script>').replace('SFXJS', rd('sfx.js')).replace('MAINJS', rd('main.js').replace('// ---------- one rank, alive', rd('card.js') + '\n// ---------- one rank, alive'))
os.makedirs(os.path.join(R, 'src/form'), exist_ok=True)
open(os.path.join(R, 'src/form/page.ts'), 'w').write('// Made by tools/show/build.py. Do not edit by hand.\nexport const PAGE: string = ' + json.dumps(s) + ';\n'); print(len(s) // 1024, 'KB')
