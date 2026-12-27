#!/usr/bin/env python3
# Senaryo dosyalarını (b1..b8.json) oyunun okuduğu js/senaryo.js ile seslendirme listesine çevirir
import json, sys, os, re
kok = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(kok, 'tools', 'senaryo')
SN, REP = {}, {}
for i in range(1, 9):
    for sid, v in json.load(open(f'{src}/b{i}.json', encoding='utf8')).items():
        L = []
        for l in v['satirlar']:
            o = {'an': l['an'], 'k': l['k'], 't': l['tr'].strip()}
            if l.get('d') and l['d'] != 'notr': o['d'] = l['d']
            if l.get('j') and l['j'] != 'yok': o['j'] = l['j']
            if l.get('kam'): o['c'] = l['kam']
            if l.get('bekle') is not None: o['b'] = l['bekle']
            r = {k: x for k, x in (l.get('tepki') or {}).items() if x and x != 'notr'}
            if r: o['r'] = r
            if l.get('kes'): o['x'] = 1
            if l.get('ad'): o['ad'] = l['ad']
            if l.get('sn') is not None: o['s'] = l['sn']
            L.append(o); REP[f"{l['k']}|{o['t']}"] = [l['en'].strip(), l.get('v', '')]
        SN.setdefault(sid, []).extend(L)
js = '// Senaryo: tools/senaryo.py üretir; elle değiştirme. an: sahnenin anı, k: kişi, t: söz, d: duygu, j: jest, c: kadraj, b: sessizlik, r: tepkiler, x: sözü kesilir, ad: altyazıda görünen ad, s: müziğe kilitli saniye\nexport const SN = {\n' + ',\n'.join(f'  {json.dumps(k)}: [\n' + ',\n'.join('    ' + json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in v) + ']' for k, v in SN.items()) + '\n};\n'
open(os.path.join(kok, 'js', 'senaryo.js'), 'w', encoding='utf8').write(js); json.dump(REP, open(os.path.join(kok, 'tools', 'senaryo_en.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(SN), 'sahne', sum(map(len, SN.values())), 'satır', len(js) // 1024, 'KB')
