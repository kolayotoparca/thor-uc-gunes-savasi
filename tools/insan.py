# İNSAN: CC0 lisanslı MakeHuman/MPFB2 temel ağından kahraman bedenleri üretir (yaş, cinsiyet, kas, yüz hatları), oyunun dinlenme iskeletine oturtur,
# bir kez Catmull-Clark böler ve kıyafetlerin oturacağı mesafe alanını çıkarır.   kullanım: python3 insan.py <mpfb2 klasörü> <çıktı klasörü> [ad...]
import sys, json, gzip, os, numpy as np
from scipy.spatial import cKDTree
SRC, OUT = sys.argv[1], sys.argv[2]; T = SRC + '/targets/'
V0, F, FT, VT, G, g = [], [], [], [], {}, None
for l in open(SRC + '/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V0.append([float(a) for a in p[1:4]])
    elif p[0] == 'vt': VT.append([float(a) for a in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f':
        c = [a.split('/') for a in p[1:]]; G.setdefault(g, []).append(len(F)); F.append([int(a[0]) - 1 for a in c][:4]); FT.append([int(a[1]) - 1 for a in c][:4])
V0 = np.array(V0); VT = np.array(VT); F = [f if len(f) == 4 else f + [f[-1]] for f in F]; FT = [f if len(f) == 4 else f + [f[-1]] for f in FT]; F = np.array(F); FT = np.array(FT)
def target(n):
    D = np.zeros_like(V0)
    for l in gzip.open(T + n + '.target.gz', 'rt'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': D[int(p[0])] = [float(a) for a in p[1:]]
    return D
# yüz kasları: 12 kanal (çene, kırpma, gülümseme, hüzün, öfke, büzme, diş gösterme, dudak kapama, kısık göz, kaş kaldırma, bakış yatay, bakış dikey)
FU = os.path.dirname(os.path.normpath(SRC)) + '/faceunits01/targets/faceunits/'
def unit(n):
    D = np.zeros_like(V0)
    for l in open(FU + n + '.target'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': D[int(p[0])] = [float(a) for a in p[1:]]
    return D
LR = lambda n, k: [(n + 'Left', k), (n + 'Right', k)]
KANAL = [[('jawOpen', 1)], LR('eyeBlink', 1), LR('mouthSmile', 1) + LR('mouthDimple', .35) + LR('cheekSquint', .55), [('browInnerUp', 1)] + LR('mouthFrown', .6), LR('browDown', 1) + LR('noseSneer', .7), [('mouthPucker', .55), ('mouthFunnel', .6)], LR('mouthStretch', .55) + LR('mouthUpperUp', .6) + LR('mouthLowerDown', .7), LR('mouthPress', .8) + [('mouthRollLower', .35), ('mouthRollUpper', .25)], LR('eyeSquint', 1) + LR('cheekSquint', .4), LR('browOuterUp', 1) + [('browInnerUp', .6)] + LR('eyeWide', .8), [('eyeLookOutLeft', 1), ('eyeLookInRight', 1)], LR('eyeLookDown', 1)]
KD = [sum(unit(n) * k for n, k in c) for c in KANAL]
def both(n, k): return [(n.replace('*', s), k) for s in 'lr'] if '*' in n else [(n, k)]
W = json.load(open(SRC + '/rigs/standard/weights.default.json'))['weights']
KEYS = dict(clavicle='clav', shoulder='clav', upperarm='upArm', lowerarm='fore', wrist='hand', metacarpal='hand', finger='hand', upperleg='thigh', lowerleg='shin', foot='foot', toe='toe')
def MAP(n):
    if n.startswith('neck'): return 'neck'
    if n.startswith(('root', 'pelvis', 'spine05')): return 'hips'
    if n.startswith(('spine04', 'spine03')): return 'spine'
    if n.startswith(('spine', 'breast')): return 'chest'
    for k, v in KEYS.items():
        if n.startswith(k): return v + n[-1]
    return 'head'
BN = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ('clav', 'upArm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe')]
WM = np.zeros((len(V0), len(BN)))
for n, L in W.items():
    b = BN.index(MAP(n))
    for i, w in L: WM[i, b] += w
WM /= np.maximum(WM.sum(1, keepdims=True), 1e-6)
# ---- oyunun dinlenme iskeleti
AA = .72; ca, sa = np.cos(AA), np.sin(AA); arm = lambda s, d: np.array([s * (.205 + ca * d), 1.475 - sa * d, -.012])
def rot(u, v):
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); c = u @ v; a = np.cross(u, v); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def axrot(a, t): a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def vnorm(V, Q):
    n = np.cross(V[Q[:, 2]] - V[Q[:, 0]], V[Q[:, 3]] - V[Q[:, 1]]); N = np.zeros_like(V)
    for k in range(4): np.add.at(N, Q[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def cc(V, Q, U, A): # Catmull-Clark; U: yüz köşesi uv, A: köşe nitelikleri (doğrusal)
    n, m = len(V), len(Q); fp = V[Q].mean(1); fa = A[Q].mean(1); E = np.stack([Q, np.roll(Q, -1, 1)], 2).reshape(-1, 2); Es = np.sort(E, 1); ue, inv, cnt = np.unique(Es, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1); fi = np.repeat(np.arange(m), 4)
    sf = np.zeros((len(ue), 3)); np.add.at(sf, inv, fp[fi]); mid = V[ue].mean(1); inn = cnt == 2; ep = mid.copy(); ep[inn] = (V[ue[inn]].sum(1) + sf[inn]) / 4; ea = A[ue].mean(1)
    val = np.zeros(n); np.add.at(val, ue[:, 0], 1); np.add.at(val, ue[:, 1], 1); FF = np.zeros((n, 3)); fc = np.zeros(n); np.add.at(FF, Q.reshape(-1), np.repeat(fp, 4, 0)); np.add.at(fc, Q.reshape(-1), 1); RR = np.zeros((n, 3)); np.add.at(RR, ue[:, 0], mid); np.add.at(RR, ue[:, 1], mid)
    v = np.maximum(val, 1)[:, None]; NV = (FF / np.maximum(fc, 1)[:, None] + 2 * RR / v + (v - 3) * V) / v; bd = np.zeros(n, bool); bd[ue[~inn].reshape(-1)] = True; BB = np.zeros((n, 3)); bc = np.zeros(n); be = ue[~inn]
    if len(be): np.add.at(BB, be[:, 0], mid[~inn]); np.add.at(BB, be[:, 1], mid[~inn]); np.add.at(bc, be.reshape(-1), 1); NV[bd] = .5 * V[bd] + .5 * BB[bd] / np.maximum(bc[bd], 1)[:, None]
    NV[val == 0] = V[val == 0]; ei = inv.reshape(m, 4) + n; f0 = np.arange(m) + n + len(ue); X = np.concatenate([NV, ep, fp]); XA = np.concatenate([A, ea, fa]); uc = U.mean(1); um = (U + np.roll(U, -1, 1)) / 2
    NQ = np.concatenate([np.stack([Q[:, k], ei[:, k], f0, ei[:, k - 1]], 1) for k in range(4)]); NU = np.concatenate([np.stack([U[:, k], um[:, k], uc, um[:, k - 1]], 1) for k in range(4)]); return X, NQ, NU, XA
from PIL import Image
TX = {k: np.asarray(Image.open(SRC + '/textures/mpfb_' + k + '.jpg').convert('L')).astype(float) / 255 for k in ('lips', 'eyelids', 'face', 'ears', 'fingernails', 'inside-mouth')}
def samp(t, uv): h, w = t.shape; x = np.clip(uv[:, 0] * w, 0, w - 1).astype(int); y = np.clip((1 - uv[:, 1]) * h, 0, h - 1).astype(int); return t[y, x]
def make(name, o):
    V = V0.copy(); r = o['race']; sex = o['sex']; old = o.get('old', 0); mu = o.get('muscle', .5); we = o.get('weight', .5)
    ages = [('young', 1 - old), ('old', old)]; mus = [('minmuscle', max(0, 1 - 2 * mu)), ('averagemuscle', 1 - abs(2 * mu - 1)), ('maxmuscle', max(0, 2 * mu - 1))]; wes = [('minweight', max(0, 1 - 2 * we)), ('averageweight', 1 - abs(2 * we - 1)), ('maxweight', max(0, 2 * we - 1))]
    for a, ka in ages:
        for c, k in r.items():
            if k * ka > 0: V += target(f'macrodetails/{c}-{sex}-{a}') * k * ka
        for m, km in mus:
            for w, kw in wes:
                if ka * km * kw > 0:
                    V += target(f'macrodetails/universal-{sex}-{a}-{m}-{w}') * ka * km * kw
                    pr = o.get('prop', .6); q = f'macrodetails/proportions/{sex}-{a}-{m}-{w}-' + ('idealproportions' if pr > 0 else 'uncommonproportions')
                    if os.path.exists(T + q + '.target.gz'): V += target(q) * ka * km * kw * abs(pr)
    for n, k in o.get('t', {}).items():
        for a, b in both(n, k): V += target(a) * b
    J = lambda n: V[np.unique(F[G['joint-' + n]])].mean(0)
    # parmaklar: gevşek kıvrım
    for s in 'lr':
        S = s.upper(); k1, k5 = J(f'{s}-finger-2-1'), J(f'{s}-finger-5-1'); ac = k5 - k1; wr = J(f'{s}-hand'); al = J(f'{s}-finger-3-1') - wr
        for fi in range(1, 6):
            jo = [J(f'{s}-finger-{fi}-{q}') for q in (1, 2, 3)]; cu = (o['curlR'] if s == 'r' and 'curlR' in o else o.get('curl', [.10, .26, .30, .36, .42]))[fi - 1]
            for q in (2, 1, 0):
                g_ = [f'finger{fi}-{e}.{S}' for e in range(q + 1, 4)]; w = np.zeros(len(V))
                for n in g_:
                    for i, x in W.get(n, []): w[i] += x
                ax = ac if fi > 1 else np.cross(ac, al) * -1 + ac * .5; sg = 1 if s == 'l' else -1; R = axrot(ax, sg * cu * (1.15 if q == 1 else .8)); P = jo[q]; V2 = (V - P) @ R.T + P; V = V + (V2 - V) * np.clip(w, 0, 1)[:, None]
    J = lambda n: V[np.unique(F[G['joint-' + n]])].mean(0)
    eye = (J('l-eye') + J('r-eye')) / 2; gr = V[F[G['body']]].reshape(-1, 3)[:, 1].min(); s = 1.7405 / (eye[1] - gr); V = (V - [0, gr, 0]) * s; J = lambda n: V[np.unique(F[G['joint-' + n]])].mean(0); eye = (J('l-eye') + J('r-eye')) / 2
    M = {}
    def seg(b, A, B, a, c, lat=1.0): d = B - A; e = c - a; R = rot(d, e); u = d / np.linalg.norm(d); k = np.linalg.norm(e) / np.linalg.norm(d); S_ = np.eye(3) * lat + (k - lat) * np.outer(u, u); L = R @ S_; M[b] = (L, a - L @ A)
    def tr(b, A, a): M[b] = (np.eye(3), np.array(a) - A)
    hipc = (J('l-upper-leg') + J('r-upper-leg')) / 2; shc = (J('l-shoulder') + J('r-shoulder')) / 2
    tr('hips', hipc, [0, .96, .0]); tr('chest', shc, [0, 1.475, -.012]); M['spine'] = (np.eye(3), (M['hips'][1] + M['chest'][1]) / 2); tr('head', eye, [0, 1.7405, .070]); M['neck'] = (np.eye(3), (M['head'][1] + M['chest'][1]) / 2)
    for t, S, q in (('l', 'L', 1), ('r', 'R', -1)):
        sc = M['chest']; seg('clav' + S, J(t + '-clavicle'), J(t + '-shoulder'), J(t + '-clavicle') + sc[1], arm(q, 0)); seg('upArm' + S, J(t + '-shoulder'), J(t + '-elbow'), arm(q, 0), arm(q, .30)); seg('fore' + S, J(t + '-elbow'), J(t + '-hand'), arm(q, .30), arm(q, .575)); hl = np.linalg.norm(J(t + '-finger-3-1') - J(t + '-hand')); seg('hand' + S, J(t + '-hand'), J(t + '-finger-3-1'), arm(q, .575), arm(q, .575 + hl))
        L_, t_ = M['hand' + S]; X = L_ @ (J(t + '-finger-2-1') - J(t + '-finger-5-1')); a = arm(q, 1) - arm(q, 0); a /= np.linalg.norm(a); want = np.array([0, 0, 1.]) - a * a[2]; X = X - a * (X @ a); X /= np.linalg.norm(X); th = np.arctan2(np.cross(X, want) @ a, X @ want); Rz = axrot(a, th); p = arm(q, .575); M['hand' + S] = (Rz @ L_, Rz @ (t_ - p) + p); L_, t_ = M['fore' + S]; R2 = axrot(a, th * .5); p = arm(q, .30); M['fore' + S] = (R2 @ L_, R2 @ (t_ - p) + p)
        hp, kn, an = np.array([q * .1, .96, 0]), np.array([q * .115, .53, .005]), np.array([q * .12, .09, -.02]); seg('thigh' + S, J(t + '-upper-leg'), J(t + '-knee'), hp, kn); seg('shin' + S, J(t + '-knee'), J(t + '-ankle'), kn, an); fd = V[np.unique(F[G[f'joint-{t}-toe-2-1']])].mean(0); seg('foot' + S, J(t + '-ankle'), fd, an, np.array([q * .125, .028, .115])); M['toe' + S] = M['foot' + S]
    X = np.zeros_like(V)
    for i, b in enumerate(BN): L_, t_ = M[b]; X += WM[:, i:i + 1] * (V @ L_.T + t_)
    bf = np.array(G['body']); Q = F[bf]; U = VT[FT[bf]]; used = np.unique(Q); re = np.full(len(X), -1); re[used] = np.arange(len(used)); Y, Q2, U2, A2 = cc(X[used], re[Q], U, WM[used]); N = vnorm(Y, Q2)
    # maske: dudak, göz kapağı, yüz, tırnak
    uv = np.zeros((len(Y), 2)); uv[Q2.reshape(-1)] = U2.reshape(-1, 2); MK = np.stack([samp(TX[k], uv) for k in ('lips', 'eyelids', 'face', 'ears', 'fingernails', 'inside-mouth')], 1)
    # ifade farkları: aynı bölme, aynı kemik dönüşümü (baş ve boyunda yalnız ölçek)
    dY, dN = [], []
    for D in KD:
        XD = np.zeros_like(V)
        for i, b in enumerate(BN): XD += WM[:, i:i + 1] * (D * s @ M[b][0].T)
        Yk = cc((X + XD)[used], re[Q], U, WM[used])[0]; dY.append(Yk - Y); dN.append(vnorm(Yk, Q2) - N)
    dY = np.stack(dY, 1); dN = np.stack(dN, 1); hm = (Y[:, 1] > 1.50) & (np.abs(Y[:, 0]) < .13); act = hm & ((np.abs(dY).max((1, 2)) > 5e-5)); ids = np.where(act)[0]
    # diş ve dil: MakeHuman yardımcı ağları; alt diş ve dil çeneyle iner
    agiz = {}
    for t, gn in (('ust', 'helper-upper-teeth'), ('alt', 'helper-lower-teeth'), ('dil', 'helper-tongue')):
        q = F[np.array(G[gn])]; u_ = np.unique(q); r2 = np.full(len(X), -1); r2[u_] = np.arange(len(u_)); a_, q_ = X[u_], r2[q]; dj = (KD[0][u_] * s)
        for _ in range(2 if t != 'dil' else 1): b_ = cc(a_, q_, np.zeros((len(q_), 4, 2)), dj); a_, q_, dj = b_[0], b_[1], b_[3]
        agiz[t] = {'P': a_.round(5).reshape(-1).tolist(), 'N': vnorm(a_, q_).round(3).reshape(-1).tolist(), 'Q': q_.reshape(-1).tolist(), 'J': dj.round(5).reshape(-1).tolist()}
    res = {'n': len(Y), 'agiz': agiz, 'yuz': int(len(ids))}; eyes = []
    for t in 'lr':
        e = np.unique(F[G[f'helper-{t}-eye']]); P = X[e]; c = (P.min(0) + P.max(0)) / 2; rad = float(np.median(np.linalg.norm(P - c, axis=1))); eyes.append([*map(float, c), rad])
    lash = []
    for t in 'lr':
        for h in (1, 2):
            fs = F[G[f'helper-{t}-eyelashes-{h}']]; ec = np.array(eyes[0 if t == 'l' else 1][:3])
            for f in fs:
                P = X[f]; d = np.linalg.norm(P - ec, axis=1); o_ = np.argsort(d); a, b = P[o_[:2]], P[o_[2:]]
                if np.linalg.norm(a[0] - b[0]) > np.linalg.norm(a[0] - b[1]): b = b[::-1]
                lash.append([h, *map(float, np.concatenate([a[0], a[1], b[0], b[1]]))])
    res['eyes'] = eyes; res['lash'] = lash
    d = OUT + '/' + name; os.makedirs(d, exist_ok=True); Y.astype('<f4').tofile(d + '/P.f32'); N.astype('<f4').tofile(d + '/N.f32'); Q2.astype('<u4').tofile(d + '/Q.u32'); A2.astype('<f4').tofile(d + '/W.f32'); MK.astype('<f4').tofile(d + '/M.f32'); res['bones'] = BN; ids.astype('<u4').tofile(d + '/Fi.u32'); np.concatenate([dY[ids], dN[ids]], 2).astype('<f4').tofile(d + '/F.f32')
    print(name, 'yüz', len(ids), [round(float(np.linalg.norm(dY[:, k], axis=1).max() * 1000), 1) for k in range(12)], {k: [round(float(v), 3) for v in np.array(a['P']).reshape(-1, 3).min(0).tolist() + np.array(a['P']).reshape(-1, 3).max(0).tolist()] for k, a in agiz.items()}, flush=True)
    # mesafe alanları: gövde 10 mm, baş 3.5 mm
    tree = cKDTree(Y)
    def field(lo, hi, h):
        n = [int(np.ceil((hi[i] - lo[i]) / h)) + 1 for i in range(3)]; ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]; Z, Yg, Xg = np.meshgrid(ax[2], ax[1], ax[0], indexing='ij'); P = np.stack([Xg, Yg, Z], -1).reshape(-1, 3); D, I = tree.query(P, k=6, distance_upper_bound=.30, workers=2); ok = np.isfinite(D[:, 0]); out = np.full(len(P), .30, 'f4'); I = np.minimum(I, len(Y) - 1); w = 1 / (np.where(np.isfinite(D), D, 9) + .002) ** 2; w /= w.sum(1, keepdims=True); pl = ((P[:, None] - Y[I]) * N[I]).sum(2); sd = (pl * w).sum(1); near = D[:, 0] < .02; out[ok] = np.where(near[ok], sd[ok], np.sign(sd[ok]) * D[ok, 0]); return n, out.astype('<f4')
    res['grid'] = {}
    for k, lo, hi, h in (('body', [-.80, -.02, -.34], [.80, 1.96, .34], .010), ('head', [-.13, 1.50, -.17], [.13, 1.93, .17], .0035)): n, D = field(lo, hi, h); D.tofile(f'{d}/{k}.f32'); res['grid'][k] = {'lo': lo, 'h': h, 'n': n}
    json.dump(res, open(d + '/meta.json', 'w')); print(name, len(Y), 'köşe', 'göz', [round(a, 4) for a in eyes[0]], 'boy', round(float(Y[:, 1].max()), 3), 'oran', round(float(s), 4), flush=True)
C, A_, N_ = 'caucasian', 'asian', 'african'
H = {
 'umay': dict(sex='female', race={C: .35, A_: .65}, old=.06, muscle=.50, weight=.36, prop=.9, t={'head/head-oval': .55, 'cheek/*-cheek-bones-incr': .45, 'nose/nose-scale-horiz-decr': .35, 'eyes/*-eye-scale-incr': .22, 'neck/neck-scale-vert-incr': .25}),
 'asena': dict(sex='female', race={C: .55, A_: .45}, old=.0, muscle=.90, weight=.40, prop=.8, t={'cheek/*-cheek-bones-incr': .6, 'chin/chin-bones-incr': .25, 'head/head-invertedtriangular': .35, 'eyes/*-eye-corner2-up': .45, 'nose/nose-scale-horiz-decr': .25}),
 'tyr': dict(sex='male', race={C: 1}, old=.55, muscle=.95, weight=.60, prop=.6, t={'nose/nose-hump-incr': .4, 'head/head-rectangular': .5, 'eyes/*-eye-bag-incr': .3, 'cheek/*-cheek-bones-incr': .4, 'chin/chin-width-incr': .3}),
 'freya': dict(sex='female', race={C: 1}, old=.03, muscle=.62, weight=.40, prop=1.0, t={'head/head-oval': .4, 'eyes/*-eye-scale-incr': .28, 'nose/nose-point-up': .2, 'nose/nose-scale-horiz-decr': .3, 'cheek/*-cheek-bones-incr': .35}),
 'heimdall': dict(sex='male', race={C: .8, A_: .2}, old=.22, muscle=.92, weight=.42, prop=.9, t={'head/head-rectangular': .45, 'cheek/*-cheek-bones-incr': .7, 'chin/chin-jaw-drop-decr': .2, 'nose/nose-hump-incr': .2, 'chin/chin-bones-incr': .3}),
 'alper': dict(sex='male', race={C: .45, A_: .55}, old=.12, muscle=.95, weight=.55, prop=.7, t={'cheek/*-cheek-bones-incr': .6, 'head/head-square': .4, 'chin/chin-width-incr': .3}),
 'kam': dict(sex='male', race={C: .3, A_: .7}, old=.92, muscle=.50, weight=.34, prop=.2, t={'cheek/*-cheek-bones-incr': .7, 'eyes/*-eye-bag-incr': .4}),
 'skadi': dict(sex='female', race={C: 1}, old=.18, muscle=.88, weight=.42, prop=.8, t={'head/head-diamond': .5, 'cheek/*-cheek-bones-incr': .6, 'nose/nose-hump-incr': .2, 'chin/chin-bones-incr': .3}),
 'sigrun': dict(sex='female', race={N_: 1}, old=.04, muscle=.92, weight=.44, prop=.9, t={'head/head-oval': .5, 'cheek/*-cheek-bones-incr': .5}),
 'vidar': dict(sex='male', race={N_: .85, C: .15}, old=.20, muscle=1.0, weight=.62, prop=.8, t={'head/head-square': .5, 'chin/chin-width-incr': .4}),
 'loki': dict(sex='male', race={C: 1}, old=.14, muscle=.62, weight=.34, prop=.8, t={'head/head-invertedtriangular': .55, 'cheek/*-cheek-bones-incr': .55, 'nose/nose-hump-incr': .35, 'nose/nose-point-up': .25, 'eyes/*-eye-corner2-up': .40, 'chin/chin-bones-incr': .25}),
 'ulgen': dict(sex='male', race={C: .6, A_: .4}, old=.85, muscle=.70, weight=.50, prop=.5, t={'head/head-rectangular': .4, 'nose/nose-hump-incr': .4}),
 'thor': dict(sex='male', race={C: 1}, old=.16, muscle=1.0, weight=.56, prop=.9, curlR=[.55, 1.25, 1.30, 1.35, 1.40], t={'head/head-rectangular': .5, 'chin/chin-width-incr': .4, 'cheek/*-cheek-bones-incr': .45, 'chin/chin-bones-incr': .2}),
}
only = sys.argv[3:]
for k, o in H.items():
    if not only or k in only: make(k, o)
