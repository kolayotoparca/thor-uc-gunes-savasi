#!/usr/bin/env python3
"""Seslendirme (yeni hikâye): ElevenLabs "Eleven v4" kayıtları -> denetim -> işleme -> data/ses.json.
  python tools/seslendir11.py say            satır / kayıt / eksik sayısı
  python tools/seslendir11.py uret [Kişi…]   eksik kayıtları üretir (ağ gerekir)
  python tools/seslendir11.py denet [son]    ham (ya da işlenmiş) kayıtları tanıma modeline dinletir, kuşkuluları listeler
  python tools/seslendir11.py isle           kırpma + karakter rengi + düzey -> <önbellek>/son/*.mp3
  python tools/seslendir11.py paketle        isle + data/ses.json içindeki `v` haritasını değiştirir (`b` ve `f` bayt bayt aynı kalır)
  python tools/seslendir11.py dogrula        paketi senaryoyla karşılaştırır
Ortam: GOKSES11 = önbellek klasörü (ham/ ve son/ burada durur; varsayılan /tmp/gok-ses11)
       GOKASR   = sherpa-onnx whisper base.en klasörü (yalnız `denet` için)
Gerekenler: ffmpeg, numpy, scipy, parselmouth; `denet` için sherpa_onnx.
Sıra: senaryo değişti -> `python3 tools/senaryo.py` -> `uret` -> `denet` (kuşkuluları YON / KES ile düzelt) -> `paketle` -> `denet son`.
İşleme belirlenimlidir (rastgelelik kaydın özetinden tohumlanır): aynı ham kayıt hep aynı mp3'ü verir.
Anahtar (API key) burada YOK ve olmamalı: istek düz curl ile gider, kimliği ortamın ağ vekili ekler.
Kendi makinende çalıştıracaksan ELEVENLABS_API_KEY ortam değişkenini ver: varsa isteğe `xi-api-key` başlığı olarak eklenir.
Kaynak tools/senaryo2/*.json; kayıt anahtarları tools/senaryo.py ile aynı kuraldan çıkar ('Kişi|Türkçe söz', yinelenen farklı okuma '#2')."""
import json, os, sys, re, hashlib, subprocess, time, base64, difflib
import concurrent.futures as cf
ANAHTAR = ['-H', 'xi-api-key: ' + os.environ['ELEVENLABS_API_KEY']] if os.environ.get('ELEVENLABS_API_KEY') else []  # yalnız kendi makinende; ağ vekili olan ortamda boş kalır
import numpy as np
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if os.path.basename(os.path.dirname(os.path.abspath(__file__))) == 'tools' else '/home/user/gokbekci'
SEN = KOK + '/tools/senaryo2/'; PAKET = KOK + '/data/ses.json'
ONB = os.environ.get('GOKSES11', '/tmp/gok-ses11').rstrip('/') + '/'; HAM = ONB + 'ham/'; SON = ONB + 'son/'
MODEL = 'eleven_v4'; SR = 44100
# Hazır (stok) sesler; klon yok. Her karakterin TEK sesi var: ses değişirse karakter başka biri gibi duyulur.
SES = {'Harry': 'SOYHLrjzK2X1ezoPC6cr', 'Callum': 'N2lVS1w4EtoT3dr4eOWO', 'Brian': 'nPczCjzI2devNBz1zQrb', 'Bill': 'pqHfZKP75CvOlQylNhV4', 'George': 'JBFqnCBsd6RMkjVDRZzb',
       'Daniel': 'onwK4e9ZLuTAKqWW03F9', 'Lily': 'pFZP5JQG7iQjIQuC4Bku', 'River': 'SAz9YHcvj6GT2YYXdXww', 'Jessica': 'cgSgspJ2msm6clMCkdW9', 'Eric': 'cjVigY5qzO86Huf0OWal', 'Sarah': 'EXAVITQu4vr4xnSDxMaL', 'Will': 'bIHbv24MWmeRgasZH58o'}
KISI = {'Thor': 'Harry', 'Loki': 'Callum', 'Heimdall': 'Brian', 'Tyr': 'Bill', 'Odin': 'George', 'Viktor': 'Daniel', 'Cadi': 'Lily', 'Sentinel': 'River', 'Cocuk': 'Jessica'}
INSAN = ['Eric', 'Sarah', 'Will']  # üç acil durum kaydı = üç ayrı insan
OKU = [(r'\bTyr\b', 'Teer'), (r'Mjölnir', 'Mjolnir'), (r'Bifröst', 'Bifrost')]  # okunuş düzeltmeleri (Tyr "Tayr" okunmasın)
DOSYA = [f'g{i:02d}' for i in range(1, 11)] + ['son', 'yan', 'havuz']  # tools/senaryo.py ile aynı sıra ('#2' ekleri bu sıraya göre verilir)
# Denetimde bozuk çıkan kayıtlar için yalnız oyunculuk yönergesi değiştirildi (ses ve söz aynı). Anahtar: (kişi, İngilizce söz).
YON = {
    ('Viktor', 'Once, I too had a family.'): '[low, quiet, voice starting to crack]',          # ilk kayıt yönergeyi sesli okudu
    ('Viktor', 'Your end has come as well, Asgardian.'): '[quiet, calm, no triumph]',             # ilk kayıt "Your end, your end…" diye başladı
    ('Viktor', 'Please... Wake up...'): '[recorded, shaking voice, pleading softly]',             # ilk kayıt "please"i iki kez söyledi
}
# Sözü iki-üç kez söyleyen ya da yönergeyi okuyan kayıtlarda temiz tek söyleyişin ham dosyadaki yeri: özet -> (baş sn, son sn, ham süre).
# Ham süre tutmuyorsa (kayıt yeniden üretilmiş) kırpma uygulanmaz; o kaydı `denet` ile yeniden gözden geçir.
KES = {
    '1caa74efa8b64311': (0, 1.23, 2.64),  # Thor: Viktor...
    '4e1b9f605d04597d': (0, 1.1, 2.24),  # Thor: Viktor.
    'fb66eb82c032797a': (0, 1.1, 2.32),  # Thor: Loki...
    'f3f7bf0b3985026d': (2.15, 3.28, 3.28),  # Viktor: No!
    '964c576a02a98fd4': (0, 1.0, 2.24),  # Thor: Father...
    'd7b70eb98e9f6465': (0, 0.93, 1.84),  # Tyr: Viktor?
    '6f3a1bb365abfe47': (0, 2.72, 4.72),  # Thor: I hope it's a little better this time.
    '4b3163ae05511789': (0, 1.16, 2.4),  # Loki: Thor...
    '6e6d086bec58ca39': (0, 1.14, 2.16),  # Thor: You know them.
    'a5528f3cea5fb4f6': (0, 1.02, 2.27),  # Thor: Father... (ikinci okuma)
    '6d058da683aaed03': (1.27, 3.1, 3.16),  # Loki: That is a witch's seal.
    'd666b0c461cb1f44': (3.1, 5.76, 5.76),  # Odin: May the Odin Force be with you!
    '6d058da683aaed03': (1.24, 3.12, 3.12),  # Loki: That is a witch's seal.
    '84ca4832ce6643e9': (1.08, 3.2, 3.2),  # Loki: No. They had not.
    '651255b5706bd09b': (0, 2.8, 3.84),  # Viktor: Please... Wake up...
}

# ---------------------------------------------------------------- satırlar ve üretim
def satirlar():
    L = []; ins = 0; tur = {}
    for ad in DOSYA:
        for sid, v in json.load(open(SEN + ad + '.json', encoding='utf8')).items():
            if not (isinstance(v, dict) and 'akis' in v): continue
            n = {}
            for x in v['akis']:
                if 'k' not in x or 'tr' not in x: continue
                i = n.get(x['an'], 0); n[x['an']] = i + 1; k = x['k']; tr = x['tr'].strip(); en0 = x['en'].strip(); d = x.get('d') or 'notr'
                if k == 'Insan': ses = INSAN[ins % 3]; ins += 1
                else: ses = KISI[k]
                en = en0
                if k == 'Sentinel': en = '. '.join(c.strip().capitalize() for c in en.split('.') if c.strip()) + '.'  # BÜYÜK HARF harf harf okunmasın
                for a, b in OKU: en = re.sub(a, b, en)
                yon = YON.get((k, en0), x.get('v', '').strip())
                if k == 'Sentinel': yon = '[flat, synthetic, emotionless machine voice]'
                metin = (yon + ' ' if yon.startswith('[') else '') + en
                oz = hashlib.sha1(json.dumps([SES[ses], MODEL, metin]).encode()).hexdigest()[:16]
                # oyunun aradığı anahtar: aynı kişi aynı Türkçe sözü başka okuyuşla söylüyorsa sonraki '#2', '#3' eki alır
                a = f'{k}|{tr}'; imza = (en0, x.get('v', ''), d); T = tur.setdefault(a, [])
                if imza not in T: T.append(imza)
                if T.index(imza): a += f'#{T.index(imza) + 1}'
                L.append(dict(sid=sid, an=x['an'], i=i, k=k, ses=ses, tr=tr, en=en0, v=x.get('v', '').strip(), d=d, kayit=1 if x.get('kayit') else 0, metin=metin, oz=oz, a=a))
    kay = {}
    for s in L: kay[s['a']] = max(kay.get(s['a'], 0), s['kayit'])
    for s in L: s['kayit'] = kay[s['a']]
    return L
def al(s):
    f = HAM + s['oz'] + '.mp3'
    if os.path.exists(f) and os.path.getsize(f) > 1500: return 0
    for dene in range(4):
        r = subprocess.run(['curl', '-s', '-m', '120', '-o', f + '.y', '-w', '%{http_code}', '-X', 'POST', '-H', 'content-type: application/json', *ANAHTAR, '-d', json.dumps({'text': s['metin'], 'model_id': MODEL}),
                            f"https://api.elevenlabs.io/v1/text-to-speech/{SES[s['ses']]}?output_format=mp3_44100_128"], capture_output=True, text=True)
        if r.stdout == '200' and os.path.getsize(f + '.y') > 1500: os.replace(f + '.y', f); return len(s['metin'])
        print('yeniden', s['k'], r.stdout, open(f + '.y', errors='ignore').read()[:200] if os.path.exists(f + '.y') else '', flush=True); time.sleep(4 + dene * 8)
    return -1
def uret(kim=(), say=False):
    os.makedirs(HAM, exist_ok=True); L = [s for s in satirlar() if not kim or s['k'] in kim]
    es = {s['oz']: s for s in L}; eksik = [s for s in es.values() if not os.path.exists(HAM + s['oz'] + '.mp3')]
    print('satır', len(L), 'ayrı kayıt', len(es), 'eksik', len(eksik), 'eksik karakter', sum(len(s['metin']) for s in eksik), flush=True)
    if say: return
    with cf.ThreadPoolExecutor(3) as P: R = list(P.map(al, eksik))
    print('BİTTİ karakter', sum(r for r in R if r > 0), 'başarısız', sum(r < 0 for r in R), flush=True)

# ---------------------------------------------------------------- ölçüm
def coz(f, sr=SR): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'quiet', '-i', f, '-f', 'f64le', '-ac', '1', '-ar', str(sr), '-']), dtype=np.float64).copy()
def sos(y, tur, f, q=2):
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(q, f, tur, fs=SR, output='sos'), y)
def zarf(x, w=441): n = len(x) // w; return np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, 1) + 1e-12)
def kagir(x):  # BS.1770 K ağırlığı (yüksek raf + yüksek geçiren)
    from scipy.signal import lfilter
    def iki(G, Q, fc, raf):
        A = 10 ** (G / 40); w = 2 * np.pi * fc / SR; al = np.sin(w) / (2 * Q); c = np.cos(w)
        if raf: b = [A * ((A + 1) + (A - 1) * c + 2 * np.sqrt(A) * al), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - 2 * np.sqrt(A) * al)]; a = [(A + 1) - (A - 1) * c + 2 * np.sqrt(A) * al, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - 2 * np.sqrt(A) * al]
        else: b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]
        return np.array(b) / a[0], np.array(a) / a[0]
    for p in ((4.0, 1 / np.sqrt(2), 1500.0, 1), (0.0, .5, 38.0, 0)): b, a = iki(*p); x = lfilter(b, a, x)
    return x
def lufs(x):  # kapılı bütünleşik gürlük (tek kanal). Kısa söz ölçülebilsin diye en az 3 sn olana dek yinelenir.
    if len(x) < 3 * SR: x = np.tile(x, int(np.ceil(3 * SR / max(1, len(x)))))
    y = kagir(x); B = int(.4 * SR); H = int(.1 * SR); c = np.concatenate([[0], np.cumsum(y ** 2)]); i = np.arange(0, len(y) - B + 1, H); z = (c[i + B] - c[i]) / B
    l = -0.691 + 10 * np.log10(z + 1e-12); g = z[l > -70]
    if not len(g): return -70.
    g = g[-0.691 + 10 * np.log10(g) > -0.691 + 10 * np.log10(g.mean()) - 10]; return float(-0.691 + 10 * np.log10(g.mean()))
def gtepe(x):  # gerçek tepe: 4 kat örnekleme
    from scipy.signal import resample_poly
    return float(np.abs(resample_poly(x, 4, 1)).max()) if len(x) else 0.
def oyunKazanci(x):  # js/audio.js `kazanc()` ile aynı ölçü: oyun her repliği çalarken bununla bir kez daha dengeler (0.8-2 arası)
    from scipy.signal import lfilter
    a = np.exp(-1885 / SR); k = 1 - np.exp(-21363 / SR); h = lfilter([a, -a], [1, -a], x); l = lfilter([k], [1, -(1 - k)], h); n = len(l) // 2048
    if not n: return 1.
    P = np.sum(l[:n * 2048].reshape(n, 2048) ** 2, 1); q = P[P > P.max() * .02]; return float(np.clip(.115 / np.sqrt(q.mean() / 2048), .8, 2))

# ---------------------------------------------------------------- işleme
def sinir(x, esik=-45):  # sözün ilk ve son örneği (10 ms'lik zarf, tepeye göre eşik)
    e = zarf(x); v = np.nonzero(e > max(e.max() * 10 ** (esik / 20), 10 ** (-66 / 20)))[0]; return v[0] * 441, (v[-1] + 1) * 441
def kirp(x, on=.04, ar=.12):  # sessizliği at: önde 40 ms, arkada 120 ms kalsın; kısa geçişler tık yapmasın
    a, b = sinir(x); A = int(on * SR); B = int(ar * SR); a0 = max(0, a - A); b0 = min(len(x), b + B)
    y = np.concatenate([np.zeros(A - (a - a0)), x[a0:b0], np.zeros(B - (b0 - b))]); n = int(.005 * SR); y[:n] *= np.linspace(0, 1, n); m = int(.03 * SR); y[-m:] *= np.linspace(1, 0, m) ** 1.5
    return y, (b - a) / SR
def salon(y, sn, k, f=3800, tohum=3):  # gürültüden oda yanıtı: sn = sönüm süresi, k = ıslak oran
    from scipy.signal import fftconvolve
    t = np.arange(int(sn * SR)) / SR; ir = np.random.default_rng(tohum).standard_normal(len(t)) * np.exp(-t * 6.9 / sn) * np.minimum(1, t / .008); ir = sos(sos(ir, 'low', f), 'high', 160); ir /= np.sqrt(np.sum(ir ** 2))
    z = np.concatenate([y, np.zeros(int(sn * SR * .8))]); return z + fftconvolve(z, ir)[:len(z)] * k
def kaydir(y, yr, lo=60, hi=500):  # perdeyi kaydır, süre aynı (Praat, örtüşmeli toplama)
    import parselmouth; from parselmouth.praat import call
    s = parselmouth.Sound(y.astype(np.float64), SR); m = call(s, 'To Manipulation', .01, lo, hi); t = call(m, 'Extract pitch tier'); call(t, 'Multiply frequencies', 0, s.duration, 2 ** (yr / 12)); call([t, m], 'Replace pitch tier')
    z = call(m, 'Get resynthesis (overlap-add)').values[0]; return z[:len(y)] if len(z) >= len(y) else np.pad(z, (0, len(y) - len(z)))
def gecik(y, ms, k): d = int(ms * SR / 1000); z = np.zeros(len(y) + d); z[d:] = y * k; return z
def topla(*L): n = max(map(len, L)); o = np.zeros(n); [np.add(o[:len(a)], a, out=o[:len(a)]) for a in L]; return o
def etkin(y): e = zarf(y); return float(np.sqrt(np.mean(e[e > e.max() * .1] ** 2)))  # söz sırasındaki ortalama düzey
def duzle(y):  # yavaş düzey toplayıcı (350 ms): satır içinde kısılan sözler müziğin altında kalmasın; oran yumuşak, oyunculuğun iniş çıkışı korunur
    from scipy.ndimage import uniform_filter1d
    e = np.sqrt(uniform_filter1d(y ** 2, int(.35 * SR)) + 1e-12); r = etkin(y); return y * np.clip((r / np.maximum(e, r * .18)) ** .3, 10 ** (-3 / 20), 10 ** (4 / 20))
def r_oda(y, r): return salon(y, .32, .045, 4500)  # herkes: küçücük doğal oda; stüdyo kuruluğu kırılır, söz bulanmaz
def r_odin(y, r):  # gökyüzünü dolduran ses: hafif alt oktav katmanı + dağ yankıları + uzun salon (eski seslendir.py tin() ile aynı tarif, biraz daha ölçülü)
    try: y = np.asarray(call(parselmouth.Sound(y.astype(np.float64), SR), 'Change gender', 60, 400, .91, 0, 1, 1).values[0], dtype=y.dtype)  # daha iri gövde: biçimlendiriciler %9 aşağı
    except Exception: pass
    y = kaydir(y, -2.2)  # daha kalın: perde 2,2 yarım ses aşağı
    al = kaydir(y, -12); b = topla(np.concatenate([y, np.zeros(int(1.2 * SR))]) * .9, sos(al, 'low', 420) * .55); b = np.tanh(b * 1.5) / np.tanh(1.5)  # daha gür: alt oktav katmanı güçlü + hafif doyum
    return salon(b, 2.4, .24, 2800, 7)  # ayrık yankılar kaldırıldı (söz yineleniyor gibi duyuluyordu); salon kısa ve ölçülü
def r_cadi(y, r): return salon(topla(y, gecik(kaydir(y, .35, 100, 600), 23, .22), gecik(kaydir(y, -.4, 100, 600), 41, .16)), 1.8, .17, 4600, 5)  # ürkütücü hafif çiftleme + salon
def r_sentinel(y, r):  # makine: perde neredeyse düz, halka kipleme (taşıyıcı 52 Hz), metal tarak, dar bant; söz anlaşılır kalır
    import parselmouth; from parselmouth.praat import call; from scipy.signal import lfilter
    s = parselmouth.Sound(y, SR); orta = call(s.to_pitch(.01, 75, 400), 'Get quantile', 0, 0, .5, 'Hertz'); m = call(s, 'To Manipulation', .01, 75, 400); t = call(m, 'Extract pitch tier')
    call(t, 'Formula', f'{orta} + (self - {orta}) * 0.12'); call([t, m], 'Replace pitch tier'); z = call(m, 'Get resynthesis (overlap-add)').values[0]
    z = .6 * z + .7 * z * np.sin(2 * np.pi * 52 * np.arange(len(z)) / SR); z = topla(z, gecik(z, 2.7, .42)); a = np.zeros(int(.0041 * SR) + 1); a[0] = 1; a[-1] = -.36; z = lfilter([1], a, z)
    return salon(sos(sos(z, 'high', 260, 4), 'low', 4300, 4), .25, .05, 4000)
def r_insan(y, r):  # yıkılmış Dünya'dan telsiz kaydı: dar bant, hafif kırpılma, cızırtı yatağı, başta ve sonda mandal tıkı
    y = sos(sos(y, 'high', 380, 4), 'low', 3100, 4); p = np.abs(y).max(); y = np.tanh(y / p * 2.2) / np.tanh(2.2) * p; e = etkin(y)
    z = np.concatenate([np.zeros(int(.14 * SR)), y, np.zeros(int(.20 * SR))]); n = len(z); t = np.arange(n) / SR
    z += sos(sos(r.standard_normal(n), 'high', 500), 'low', 3400) * e * .055 * (1 + .35 * np.sin(2 * np.pi * .7 * t + 1)) + sos((r.random(n) > .9998) * r.standard_normal(n), 'high', 1500) * e * .35
    m = int(.022 * SR); tik = sos(sos(r.standard_normal(m), 'high', 800), 'low', 3000) * np.exp(-np.arange(m) / SR * 240) * e * 1.5; z[:m] += tik; z[n - m - int(.03 * SR):n - int(.03 * SR)] += tik[::-1] * .8
    k = int(.002 * SR); z[:k] *= np.linspace(0, 1, k); z[-k:] *= np.linspace(1, 0, k); return z
def r_cocuk(y, r):  # küçük bir oğlan: biçimlendiriciler %17 yukarı, perde 1,5-4 yarım ses yukarı (iki replik de aynı çocuk gibi 285 Hz dolayına gelsin); üstüne yumuşak "eski kayıt" tonu
    import parselmouth; from parselmouth.praat import call
    s = parselmouth.Sound(y, SR); orta = call(s.to_pitch(.01, 120, 600), 'Get quantile', 0, 0, .5, 'Hertz'); yr = float(np.clip(12 * np.log2(285 / orta), 1.5, 4.0)); z = call(s, 'Change gender', 120, 600, 1.17, orta * 2 ** (yr / 12), 1.0, 1.0).values[0]
    z = z[:len(y)] if len(z) >= len(y) else np.pad(z, (0, len(y) - len(z))); z = sos(sos(z, 'high', 190), 'low', 5200); p = np.abs(z).max(); z = np.tanh(z / p * 1.3) / np.tanh(1.3) * p
    return salon(z + sos(r.standard_normal(len(z)), 'high', 1200) * etkin(z) * .006, .30, .07, 4200, 11)
def r_kayit(y, r):  # Viktor'un kazadan önceki laboratuvar kayıtları: küçük oda, el kayıt cihazı tonu (maske yok: miğfer süzgecini oyun ekler)
    z = sos(sos(y, 'high', 150), 'low', 6200); z = z + sos(sos(z, 'high', 900), 'low', 2200) * .35; p = np.abs(z).max(); z = np.tanh(z / p * 1.2) / np.tanh(1.2) * p
    return salon(z + sos(r.standard_normal(len(z)), 'high', 1500) * etkin(z) * .004, .28, .13, 5000, 9)
RENK = {'oda': (r_oda, 0), 'Odin': (r_odin, 2.4), 'Cadi': (r_cadi, 1.1), 'Sentinel': (r_sentinel, .1), 'Insan': (r_insan, None), 'Cocuk': (r_cocuk, .15), 'kayit': (r_kayit, .15)}  # (işlev, sözden sonra kalan kuyruk sn)
def renk(s): return s['k'] if s['k'] in ('Odin', 'Cadi', 'Sentinel', 'Insan', 'Cocuk') else 'kayit' if s['k'] == 'Viktor' and s['kayit'] else 'oda'
def sicak(s):  # haykırış +2 dB, öfke +1 dB: bağıran ses konuşmadan gür duyulsun ama kulak yormasın
    return 2. if s['d'] == 'haykiris' or re.search(r'shout|roar|bellow|scream|yell|thunder', s['v']) else 1. if s['d'] == 'ofke' else 0.
def tavan(y, c):  # ileri bakışlı tepe sınırlayıcı: 4 kat örneklenmiş tepe c'yi aşmaz; kazanç 5 ms önceden iner
    from scipy.signal import resample_poly; from scipy.ndimage import minimum_filter1d
    u = np.abs(resample_poly(y, 4, 1))[:len(y) * 4].reshape(-1, 4).max(1); g = np.minimum(1, c / np.maximum(u, 1e-9))
    if g.min() >= 1: return y
    W = 220; g = minimum_filter1d(g, 2 * W + 1, mode='nearest'); w = np.hanning(2 * W + 1); return y * np.convolve(np.pad(g, W, mode='edge'), w / w.sum(), 'valid')
def mp3(y, f, kbps=96):  # LAME sabit bit hızında girişi 0,95 ile çarpar (-0,45 dB); düzey tutsun diye önceden geri alınır
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f], input=(y / .95).astype(np.float32).tobytes(), check=True)
def isle1(s):
    oz = s['oz']; r = np.random.default_rng(int(oz[:8], 16)); x = coz(HAM + oz + '.mp3'); k = KES.get(oz)
    if k:
        if abs(len(x) / SR - k[2]) < .03: x = x[int(k[0] * SR):int(k[1] * SR)]
        else: print('UYARI kırpma uygulanmadı (ham kayıt değişmiş):', s['k'], s['en'], flush=True)
    y, soz = kirp(sos(x, 'high', 60)); y = duzle(y); tur = renk(s); f, kuy = RENK[tur]; z = f(y, r)
    N = len(z) if kuy is None else len(y)  # söz bölgesi: gürlük burada ölçülür (yankı kuyruğu sayılmaz)
    if kuy is not None:
        z = z[:N + int(kuy * SR)]; m = max(int(.03 * SR), min(int(kuy * SR), int(.5 * SR))); z[-m:] *= np.linspace(1, 0, m) ** 1.5
    hedef = -18 + sicak(s); z = z * 10 ** ((hedef - lufs(z[:N])) / 20); c = 10 ** (-1.5 / 20)
    for dene in range(5):  # mp3 kodlaması tepeleri biraz büyütebilir: çözülmüş dosya -1 dBFS'yi aşarsa tavanı indirip yeniden kodla
        w = tavan(z, c); mp3(w, SON + oz + '.mp3'); q = coz(SON + oz + '.mp3'); t = gtepe(q)
        if t < 10 ** (-1.05 / 20): break
        c *= 10 ** (-.5 / 20)
    sn = len(w) / SR if kuy is None else min(len(w) / SR, .04 + soz + .08)  # söz süresi: yankı kuyruğu sayılmaz (oyun sıradaki repliği buna göre başlatır)
    return oz, dict(sn=round(sn, 2), uzun=round(len(w) / SR, 2), lufs=round(lufs(q[:N]), 2), tepe=round(20 * np.log10(t + 1e-9), 2), kazanc=round(oyunKazanci(q), 2), tur=tur, hedef=hedef)
def isle(sec=None):
    os.makedirs(SON, exist_ok=True); es = {s['oz']: s for s in satirlar()}; L = [s for s in es.values() if not sec or s['oz'][:6] in sec or s['k'] in sec]
    yok = [s for s in L if not os.path.exists(HAM + s['oz'] + '.mp3')]
    if yok: sys.exit(f'{len(yok)} kayıt eksik: önce `uret`')
    M = json.load(open(ONB + 'son.json')) if os.path.exists(ONB + 'son.json') else {}
    with cf.ProcessPoolExecutor(4) as ex:
        for oz, m in ex.map(isle1, L, chunksize=4): M[oz] = m
    json.dump({k: v for k, v in M.items() if k in es}, open(ONB + 'son.json', 'w')); print('işlendi', len(L), flush=True); return M

# ---------------------------------------------------------------- denetim (tanıma modeli + bölüt çözümlemesi)
def nz(t):  # karşılaştırma için yalın sözcükler; kısaltma ekleri ('s, 've…) tanıma modelinde oynak olduğundan atılır
    t = t.lower().replace('-', ' ').replace('’', "'").replace('all right', 'alright'); return re.sub(r"[^a-z' ]", ' ', re.sub(r"'(s|ve|re|ll|d|m)\b", '', t)).split()
def bolut(a, sr=16000, esik=-42, bosluk=.16):  # sessizlikle ayrılmış sesli parçalar: tek sözcüklük replik iki parça çıkıyorsa söz yinelenmiştir
    w = sr // 100; n = len(a) // w; e = np.sqrt(np.mean(a[:n * w].reshape(n, w) ** 2, 1) + 1e-12); v = e > max(e.max() * 10 ** (esik / 20), 10 ** (-62 / 20)); B = []; i = 0
    while i < n:
        if v[i]:
            j = i
            while j < n and v[j]: j += 1
            if B and (i - B[-1][1]) * .01 < bosluk: B[-1][1] = j
            else: B.append([i, j])
            i = j
        else: i += 1
    return [(round(b[0] * .01, 2), round(b[1] * .01, 2)) for b in B if b[1] - b[0] >= 4]
def denet(son=False):
    import sherpa_onnx
    A = os.environ.get('GOKASR', '/tmp/gok-asr/sherpa-onnx-whisper-base.en').rstrip('/') + '/base.en-'
    R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=A + 'encoder.int8.onnx', decoder=A + 'decoder.int8.onnx', tokens=A + 'tokens.txt', num_threads=4, language='en')
    def tani(a):
        st = R.create_stream()
        try: st.set_option('max_tokens_per_second', '30')  # hızlı söz yarıda kesilmesin
        except Exception: pass
        st.accept_waveform(16000, a.astype(np.float32)); R.decode_stream(st); return st.result.text.strip()
    G = {}; kotu = 0
    for s in {s['oz']: s for s in satirlar()}.values():
        a = coz((SON if son else HAM) + s['oz'] + '.mp3', 16000); b = nz(re.sub(r'\bTyr\b', 'Teer', s['en'])); o = 0; t = ''
        for pay in (0, 8000):  # çok kısa kayıtta model sözü yineleyerek uydurur; sessizlik ekli ve eksiz iki denemenin iyisi alınır
            t1 = tani(np.concatenate([np.zeros(pay), a, np.zeros(pay)])); o1 = difflib.SequenceMatcher(None, b, nz(t1)).ratio()
            if o1 >= o: o, t = o1, t1
            if o >= .9: break
        B = bolut(a); G[s['oz']] = dict(o=round(o, 2), sn=round(len(a) / 16000, 2), t=t, B=B, kelime=len(b))
        if (len(b) > 3 and o < .8) or (len(b) <= 3 and len(B) > 1 and not re.search(r'[.,!?…].*\w', s['en'])):
            kotu += 1; print(f"{o:.2f} {len(a) / 16000:4.1f}s {s['oz'][:6]} {s['sid']}/{s['an']}#{s['i']} {s['k']}: {s['en'][:60]} || {t[:80]} | {B if len(B) < 5 else len(B)}", flush=True)
    json.dump(G, open(ONB + ('denet-son.json' if son else 'denet-ham.json'), 'w'), ensure_ascii=False)
    uz = [g['o'] for g in G.values() if g['kelime'] > 3]; print('kayıt', len(G), 'kuşkulu', kotu, '| üç sözcükten uzun:', len(uz), 'en düşük örtüşme', min(uz), 'ortalama', round(sum(uz) / len(uz), 3))

# ---------------------------------------------------------------- paket
def paketle():
    M = isle(); L = satirlar(); V = {}
    for s in L: V[s['a']] = [base64.b64encode(open(SON + s['oz'] + '.mp3', 'rb').read()).decode(), M[s['oz']]['sn']]
    T = open(PAKET, encoding='utf8').read(); yeni = json.dumps(V, ensure_ascii=False, separators=(',', ':'))
    if T.startswith('{"v":'):  # yalnız `v` değeri değişir; dosyanın kalanı (b, f) bayt bayt aynı kalsın diye metin olarak eklenir
        _, son = json.JSONDecoder().raw_decode(T, 5); T2 = '{"v":' + yeni + T[son:]
    else: P = json.loads(T); P['v'] = V; T2 = json.dumps(P, ensure_ascii=False, separators=(',', ':'))
    json.loads(T2); open(PAKET + '.y', 'w', encoding='utf8').write(T2); os.replace(PAKET + '.y', PAKET)
    print('söz', len(V), f"{sum(v[1] for v in V.values()) / 60:.1f} dk", f'{len(T2.encode()) / 1e6:.1f} MB', flush=True); dogrula()
def dogrula():
    P = json.load(open(PAKET, encoding='utf8')); V = P['v']; L = satirlar(); A = {s['a'] for s in L}
    eksik = sorted(A - set(V)); artik = sorted(set(V) - A); bos = [k for k, v in V.items() if not (isinstance(v, list) and len(v) == 2 and len(v[0]) > 2000 and 0.2 < v[1] < 40)]
    f = KOK + '/tools/senaryo_en.json'
    if os.path.exists(f):
        E = json.load(open(f, encoding='utf8')); fark = set(E) ^ A if E and isinstance(next(iter(E.values())), dict) else {'senaryo_en.json eski biçimde'}
        print('senaryo_en.json anahtar farkı:', sorted(fark)[:5] or 'yok')
    print('senaryo satırı', len(L), 'anahtar', len(A), '| pakette', len(V), '| eksik', eksik[:5] or 'yok', '| eski hikâyeden kalan', artik[:5] or 'yok', '| bozuk', bos[:5] or 'yok', '| b', len(P.get('b', {})), 'f', len(P.get('f', {})), f'| {os.path.getsize(PAKET) / 1e6:.1f} MB')
    return not (eksik or artik or bos)
if __name__ == '__main__':
    a = sys.argv[1:] or ['say']
    {'say': lambda: uret(say=True), 'uret': lambda: uret(a[1:]), 'denet': lambda: denet('son' in a), 'isle': lambda: isle(a[1:]), 'paketle': paketle, 'dogrula': dogrula}[a[0]]()
