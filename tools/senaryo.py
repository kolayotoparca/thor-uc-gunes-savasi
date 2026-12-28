#!/usr/bin/env python3
# Senaryo verisini (tools/senaryo2/*.json) oyunun okuduğu js/senaryo.js ile ses kaydı listesine (tools/senaryo_en.json) çevirir.
#   python3 tools/senaryo.py [kaynak klasörü]
# js/senaryo.js:  SN    = { sahne: [ {an, k, t, d, j, c, b, r, x, ad, vk}, … ] }   yalnız söylenen satırlar, dosyadaki sırayla
#                 GOREV = { sahne: { no, ad, konum, ozet, hedefler: [...], yazi: { an: [ekran yazıları] } } }
# tools/senaryo_en.json: { "<k>|<tr>" ya da "<k>|<tr>#2": { k, tr, en, v, d, kayit } }
#   Aynı kişi aynı sözü başka bir yerde başka İngilizce metin, yönerge ya da duyguyla söylüyorsa sonraki kayıt "#2", "#3" … eki alır,
#   satıra da vk: 2 yazılır; oyun önce ekli anahtara, yoksa düz anahtara bakar.
import json, sys, os
kok = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(kok, 'tools', 'senaryo2')
DOSYA = [f'g{i:02d}' for i in range(1, 11)] + ['son', 'yan', 'havuz']
GORUNEN = {'Cadi': 'Cadı', 'Insan': 'İnsan Kaydı', 'Cocuk': 'Çocuk'}  # altyazıda görünen ad (satırda ad yoksa)
DUYGU = 'notr gulus alay gurur azim ofke haykiris huzun aci korku saskin duygulu sefkat yorgun fisilti'.split()
JEST = 'yok basSalla hayir basEg irkil elKaldir elUzat omuzSilk kolKavustur isaret yumruk gogseEl dusun arkaDon baltaOmuz baltaYere kalk'.split()
KAM = 'genis iki omuz yakin cokyakin dinleyen nesne'.split()
SN, GOREV, REP, uyari = {}, {}, {}, []
tur = {}  # "k|tr" -> [(en, v, d), …]  sıra = ek numarası
for ad in DOSYA:
    for sid, v in json.load(open(os.path.join(src, ad + '.json'), encoding='utf8')).items():
        L, yazi = [], {}
        for l in v.get('akis', []):
            if 'yazi' in l: yazi.setdefault(l['an'], []).append(l['yazi'].strip())
            if 'k' not in l or 'tr' not in l: continue
            t = l['tr'].strip(); o = {'an': l['an'], 'k': l['k'], 't': t}; d = l.get('d') or 'notr'
            if d not in DUYGU: uyari.append(f'{sid}/{l["an"]}: bilinmeyen duygu {d}')
            if l.get('j') and l['j'] not in JEST: uyari.append(f'{sid}/{l["an"]}: bilinmeyen jest {l["j"]}')
            if l.get('kam') and l['kam'] not in KAM: uyari.append(f'{sid}/{l["an"]}: bilinmeyen kadraj {l["kam"]}')
            if d != 'notr': o['d'] = d
            if l.get('j') and l['j'] != 'yok': o['j'] = l['j']
            if l.get('kam'): o['c'] = l['kam']
            if l.get('bekle') is not None: o['b'] = l['bekle']
            r = {k: x for k, x in (l.get('tepki') or {}).items() if x and x != 'notr'}
            if r: o['r'] = r
            if l.get('kes'): o['x'] = 1
            g = l.get('ad') or GORUNEN.get(l['k'])
            if g: o['ad'] = g
            anahtar = f"{l['k']}|{t}"; imza = (l['en'].strip(), l.get('v', ''), d); T = tur.setdefault(anahtar, [])
            if imza not in T: T.append(imza)
            n = T.index(imza) + 1
            if n > 1: o['vk'] = n; anahtar += f'#{n}'
            e = REP.setdefault(anahtar, {'k': l['k'], 'tr': t, 'en': imza[0], 'v': imza[1], 'd': d, 'kayit': 0})
            if l.get('kayit'): e['kayit'] = 1
            L.append(o)
        if sid in SN: uyari.append(f'{sid}: sahne iki dosyada')
        SN[sid] = L
        GOREV[sid] = {'no': v.get('no', 0), 'ad': v.get('ad', ''), 'konum': v.get('konum', ''), 'ozet': v.get('ozet', ''), 'hedefler': v.get('hedefler', []), 'yazi': yazi}
        bilinen = {a['an'] for a in v.get('anlar', [])}
        for a in {l['an'] for l in v.get('akis', [])} - bilinen: uyari.append(f'{sid}: an listesinde olmayan an {a}')
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
js = ('// Senaryo: tools/senaryo.py üretir (kaynak tools/senaryo2); elle değiştirme.\n'
      '// SN satırı: an: sahnenin anı, k: kişi, t: söz, d: duygu, j: jest, c: kadraj, b: sessizlik, r: tepkiler, x: sözü kesilir, ad: altyazıda görünen ad, vk: ses kaydının ek numarası\n'
      'export const SN = {\n' + ',\n'.join(f'  {json.dumps(k)}: [\n' + ',\n'.join('    ' + J(l) for l in v) + ']' for k, v in SN.items()) + '\n};\n'
      '// GOREV: no, ad, konum, ozet, hedefler (görev hedefleri sırayla), yazi (an -> ekrana gelen yazılar)\n'
      'export const GOREV = {\n' + ',\n'.join(f'  {json.dumps(k)}: {J(v)}' for k, v in GOREV.items()) + '\n};\n')
open(os.path.join(kok, 'js', 'senaryo.js'), 'w', encoding='utf8').write(js)
json.dump(REP, open(os.path.join(kok, 'tools', 'senaryo_en.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
for u in uyari: print('UYARI', u)
print(len(SN), 'sahne', sum(map(len, SN.values())), 'satır', len(REP), 'ses kaydı', sum(len(e['en']) for e in REP.values()), 'İngilizce karakter', len(js) // 1024, 'KB')
print('ekli kayıtlar:', [k for k in REP if '#' in k.split('|', 1)[1][-3:]] or 'yok')
