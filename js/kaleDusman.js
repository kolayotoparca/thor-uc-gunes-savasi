// GÖREV 9 — Viktor'un kalesinin kendi birlikleri (js/g09.js kurar). Üç tür, üçünün de ayrı silueti, saldırı düzeni ve karşı oyunu var:
//   sovalye  Kale Şövalyesi  : iri zırhlı beden, kule kalkanı, gürz. Önden gelen vuruşu kalkan karşılar; arkasına geç, ağır vuruşla kalkanı kır
//                              ya da gürzünü yere indirdiği an (kalkan inik) vur. Büyük boyu "Köprü Bekçisi" (o.bekci) ara boss'tur.
//   golge    Gölge Suikastçı : ince, yarı saydam beden, çift orak. Kaybolur, Thor'un arkasında belirir (sarı işaret + ses), çift vuruş yapar.
//                              İlk vuruş tam anında karşılanırsa sersemler; belirdiği an vurulursa savrulur.
//   rungoz   Rün Gözcüsü     : havada süzülen taş göz ve dört kıymık. Yere mühür basıp patlatır (kırmızı), ışın çizer (mavi: kesilir, siperle yansır).
//                              Fırlatılan çekiç yere düşürür; yerde savunmasızdır.
// Bedenler: şövalye ve suikastçı kül muhafızının iskeleti + çalışma anında örülen zırh/silah; gözcü tümüyle çalışma anında yontulur
// (kaleOrgu.js'in SDF yontusu, kalenin taşı/altını/yeşil ışığı). Düşman arayüzü foes.js/cadi.js türleriyle aynıdır (KOD-4 "foe interface",
// MEKANIK-API §3 büyü kancaları: sasirt / bagla / cevir).
import * as T from 'three'; import { Muhafiz, CKL as KL, CTC as TC } from './cadi.js'; import { CLIPS, pose } from './rig.js'; import { uber } from './materials.js';
import { Orgu, GR, yont, sm, el, bx, cp } from './kaleOrgu.js'; import { MAGE, EMB, DUST, CYAN, LM, LC } from './fx.js'; import { buyuIz, nesneGecerli } from './hedef.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, R = Math.random, PI = Math.PI, cl = T.MathUtils.clamp, ss = T.MathUtils.smoothstep, mix = T.MathUtils.lerp, UP = V(0, 1, 0), vr = f => (R() * 2 - 1) * f, wrap = a => Math.atan2(S(a), C(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = V(), _w = V(), _m = new T.Matrix4(), X1 = V(1, 0, 0), Z1 = V(0, 0, 1);
// kalenin renkleri: Viktor'un yeşili, soluk yeşil ışık, kara çelik, altın
export const K_YES = [.34, 2.3, .78], K_SOL = [.20, 1, .42], K_KOYU = [.03, .05, .045];
const ZIRH = { c: [.070, .076, .092], m: 1, r: .34, id: 13 }, ZIRHK = { c: [.030, .033, .042], m: 1, r: .45, id: 13 }, ALT = GR.altin, ALTK = GR.altinK, RUN = { c: [.16, 1, .40], m: 0, r: .5, id: 14, e: 1 }, RUNK = { c: [.16, 1, .40], m: 0, r: .5, id: 14, e: .45 },
  KEMIK = { c: [.26, .25, .22], m: 0, r: .5, id: 14 }, KARA = { c: [.010, .011, .015], m: 0, r: .5, id: 14 }, TAS = { c: [.060, .064, .078], m: 0, r: .6, id: 4 }, TASA = { c: [.13, .14, .165], m: .3, r: .45, id: 4 }, ZAR = { c: [.050, .056, .064], m: 0, r: .7, id: 4 }, GOZM = { c: [.20, 1, .46], m: 0, r: .4, id: 14, e: 1 };
// ================================================================ örgüler (bir kez kurulur)
const ucg = (O, a, b, c, g, ao = 1) => { const n = _v.subVectors(b, a).cross(_w.subVectors(c, a)); if (n.lengthSq() < 1e-12) return; n.normalize(); const i = [a, b, c].map(p => O.v(p.x, p.y, p.z, n.x, n.y, n.z, g, ao)); O.I.push(i[0], i[1], i[2]); };
const bitir = O => { const g = O.geo(); g.computeBoundingBox(); return g; };
// kule kalkanı: kavrama 0'da, yüzü +Z; altı sivri, üst köşeleri kırık; altın çerçeve, ortada ışıyan rün
function kalkanGeo() {
  const O = new Orgu(), N = 10, M = 16, H0 = -.80, H1 = .50, w = v => .32 * Math.min(1, .06 + Math.pow(v / .34, .72)) * (v > .9 ? 1 - (v - .9) * 2.2 : 1), zf = (x, y) => .055 - x * x * .95 - (y + .15) * (y + .15) * .035, P = (i, j) => { const v = j / M, y = H0 + (H1 - H0) * v, x = (-1 + 2 * i / N) * w(v); return [x, y, zf(x, y)]; };
  for (const [dz, s, g] of [[0, 1, ZIRH], [-.034, -1, ZIRHK]]) { const b = O.n; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const p = P(i, j), l = Math.hypot(1.9 * p[0], 1); O.v(p[0], p[1], p[2] + dz, s * 1.9 * p[0] / l, 0, s / l, g, .55 + .45 * Math.abs(p[0]) / .32 * (s > 0 ? 1 : .3)); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = b + j * (N + 1) + i; O.qn(a, a + 1, a + N + 2, a + N + 1); } }
  const kn = []; for (let j = M; j >= 0; j--) kn.push(V(...P(N, j))); for (let j = 1; j <= M; j++) kn.push(V(...P(0, j))); kn.push(V(...P(N, M))); for (const p of kn) p.z -= .016; O.boru(kn, .026, 6, ALT);
  for (const y of [.26, -.34]) { const L = []; for (let i = 0; i <= 8; i++) { const v = (y - H0) / (H1 - H0), x = (-1 + 2 * i / 8) * w(v); L.push(V(x, y, zf(x, y) + .004)); } O.boru(L, .014, 5, ALTK); }
  // rün: dik omurga, üstte çatal, ortada baklava
  const q = (x0, y0, x1, y1, t, g = RUN) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * t, ny = dx / l * t, z = (x, y) => zf(x, y) + .012; O.dort([x0 - nx, y0 - ny, z(x0, y0)], [x1 - nx, y1 - ny, z(x1, y1)], [x1 + nx, y1 + ny, z(x1, y1)], [x0 + nx, y0 + ny, z(x0, y0)], g); };
  q(0, -.27, 0, .19, .014); q(0, .08, .13, .20, .012); q(0, .08, -.13, .20, .012); q(0, -.02, .09, -.11, .011); q(.09, -.11, 0, -.20, .011); q(0, -.20, -.09, -.11, .011); q(-.09, -.11, 0, -.02, .011);
  for (const [x, y] of [[-.2, .37], [.2, .37], [-.2, -.2], [.2, -.2], [0, -.6]]) O.it(x, y, zf(x, y), 0, o => o.torna([[.028, 0], [.022, .014], [0, .02]], 6, ALT), 1, PI / 2);
  return bitir(O);
}
// gürz: kavrama 0'da, başı +Z; altı kanatlı baş, aralarında ışıyan çekirdek
function gurzGeo() {
  const O = new Orgu(); O.it(0, 0, 0, 0, o => {
    o.torna([[0, -.24], [.032, -.22, ALT], [.036, -.19, ALT], [.019, -.17], [.0175, .66], [.034, .67, ALT], [.038, .72, ALT], [.050, .74], [.058, .80, RUNK], [.058, .93], [.050, .99, ALT], [.034, 1.02, ALT], [.014, 1.14, ALT], [0, 1.17]], 10, ZIRH);
    for (let i = 0; i < 6; i++) o.it(0, 0, 0, i / 6 * 2 * PI, p => { p.kutu(.092, .755, 0, .085, .25, .018, ZIRH, { tx: .30, ox: -.026, a0: .8 }); p.kutu(.134, .80, 0, .012, .15, .024, ALT, { tx: .5 }); });
    for (const y of [.02, .22, .44]) o.torna([[.0185, y], [.024, y + .008, ALTK], [.024, y + .03, ALTK], [.0185, y + .038]], 8, ALTK);
  }, 1, PI / 2); return bitir(O);
}
// şövalye miğferi (baş ekleminde): uzun kubbe, ışıyan göz yarığı, sorguç sırtı, geriye kıvrık iki boynuz
const migGoz = (x, y, z) => bx(x, y, z, 0, .108, .17, .112, .012, .09);
const migF = (x, y, z) => {
  const ax = Math.abs(x), kub = el(x, y, z, 0, .125, .005, .152, .215, .168); let d = sm(kub, cp(x, y, z, 0, -.06, 0, 0, .05, 0, .176, .150), .03); d = Math.max(d, -(y + .085), -migGoz(x, y, z));
  d = Math.min(d, bx(x, y, z, 0, .108, .118, .112, .010, .012));                                                     // yarığın dibindeki ışık levhası
  d = Math.min(d, Math.max(Math.abs(x) - .011, el(x, y, z, 0, .125, .005, .188, .262, .198), -(y - .10), -(kub + .01)));   // sorguç sırtı
  d = sm(d, cp(ax, y, z, .125, .185, -.01, .245, .265, -.06, .044, .031), .02); d = Math.min(d, cp(ax, y, z, .245, .265, -.06, .285, .455, -.005, .031, .005));   // boynuzlar
  return d; };
const migG = (x, y, z) => { const ax = Math.abs(x); if (z > .09 && bx(x, y, z, 0, .108, .13, .12, .016, .03) < .004) return RUN; if (ax > .215 && y > .29) return ALT; if (ax < .02 && el(x, y, z, 0, .125, .005, .152, .215, .168) > .006 && y > .1) return ALT; if (y < -.045) return ALT; if (Math.abs(y - .108) < .034 && z > .06 && ax < .14) return ALTK; return ZIRH; };
// omuzluk (sol; sağdaki aynalanır): iki katlı kubbe ve diken, eklem 0'da, dışarısı +X
const omzF = (x, y, z) => { let d = Math.max(el(x, y, z, .04, .03, 0, .175, .125, .16), -(y + .03) - x * .3); d = Math.min(d, Math.max(el(x, y, z, .075, -.035, 0, .16, .11, .15), -(y + .105) - x * .2, y + .01)); return sm(d, cp(x, y, z, .07, .115, 0, .185, .31, 0, .036, .005), .02); };
const omzG = (x, y, z) => x > .12 && y > .19 ? ALT : Math.abs(y + .03 + x * .3) < .022 || Math.abs(y + .105 + x * .2) < .02 ? ALT : ZIRH;
// göğüs zırhı (göğüs ekleminde): öne bombeli levha, ortada ışıyan baklava, altın çatı çizgisi
const gogF = (x, y, z) => Math.max(el(x, y, z, 0, .055, .035, .235, .25, .172), Math.abs(x) - .205, -(y + .15), y - .235 + Math.abs(x) * .25);
const gogG = (x, y, z) => { const ax = Math.abs(x); if (z > .1 && ax + Math.abs(y - .075) * .8 < .042) return RUN; if (z > .08 && Math.abs(ax * 1.15 - (.215 - y)) < .013 && y > -.02) return ALT; if (y < -.125) return ALT; return ZIRH; };
// etek levhaları (kalça ekleminde): önde ve yanlarda dört sarkan levha
function etekGeo() { const O = new Orgu(); for (const [a, w, h] of [[0, .17, .30], [PI, .17, .26], [PI / 2, .13, .24], [-PI / 2, .13, .24]]) O.it(0, 0, 0, a, o => { o.dort([w, .03, .15], [-w, .03, .15], [-w * .8, -h, .19], [w * .8, -h, .19], ZIRH, [1, 1, .6, .6]); o.dort([-w, .03, .15], [w, .03, .15], [w * .8, -h, .19], [-w * .8, -h, .19], ZIRHK, .4); o.boru([V(-w * .8, -h, .192), V(w * .8, -h, .192)], .012, 5, ALT); o.dort([.03, -.05, .163], [-.03, -.05, .163], [-.02, -h + .05, .191], [.02, -h + .05, .191], RUNK); }); O.torna([[.19, -.02, ALT], [.20, .0, ALT], [.20, .05, ALT], [.185, .07]], 14, ALT, { ex: 1, ez: .82 }); return bitir(O); }
// suikastçının orağı: kavrama 0'da, uç +Z; kanca ağzı ışır
function orakGeo() {
  const O = new Orgu(), D = [[-.020, .10], [-.030, .30], [-.012, .48], [.058, .64], [.170, .74], [.300, .765]], Ic = [[.022, .10], [.016, .30], [.048, .44], [.105, .55], [.190, .635], [.300, .765]], th = .011;
  for (let i = 0; i < D.length - 1; i++) for (const s of [1, -1]) { const a = V(D[i][0], s * th, D[i][1]), b = V(D[i + 1][0], s * th, D[i + 1][1]), c = V(Ic[i + 1][0], 0, Ic[i + 1][1]), d = V(Ic[i][0], 0, Ic[i][1]), q = s > 0 ? [a, b, c, d] : [a, d, c, b]; const n = _v.subVectors(q[1], q[0]).cross(_w.subVectors(q[3], q[0])).normalize(), ix = q.map((p, k) => O.v(p.x, p.y, p.z, n.x, n.y, n.z, p.y === 0 ? RUN : ZIRH, 1)); O.I.push(ix[0], ix[1], ix[2], ix[0], ix[2], ix[3]); }
  for (let i = 0; i < D.length - 1; i++) { const a = V(D[i][0], th, D[i][1]), b = V(D[i + 1][0], th, D[i + 1][1]), c = V(D[i + 1][0], -th, D[i + 1][1]), d = V(D[i][0], -th, D[i][1]); ucg(O, a, c, b, ZIRHK); ucg(O, a, d, c, ZIRHK); }
  O.it(0, 0, 0, 0, o => o.torna([[0, -.13], [.020, -.12, ALT], [.022, -.10, ALT], [.014, -.09], [.013, .08], [.030, .09, ALT], [.030, .11, ALT], [.012, .125]], 8, ZAR), 1, PI / 2); return bitir(O);
}
// suikastçının yüzlüğü (baş ekleminde): kemik rengi düz maske, iki eğik ışıyan göz yarığı
const yzlGoz = (ax, y) => { const px = ax - .020, py = y - .110, t = cl((px * .05 + py * .022) / .002984, 0, 1); return Math.hypot(px - .05 * t, py - .022 * t) - .0125; };
const yzlF = (x, y, z) => { const ax = Math.abs(x); let d = Math.max(el(x, y, z, 0, .080, .055, .090, .140, .098) + Math.max(0, .03 - y) * .25, .058 - z, -yzlGoz(ax, y)); return Math.min(d, Math.max(el(x, y, z, 0, .085, .045, .082, .122, .086), .06 - z)); };
const yzlG = (x, y, z) => { const ax = Math.abs(x); return yzlGoz(ax, y) < .003 ? RUN : KEMIK; };
// gözcü: zırhlı göz. İki taş kapak (dişli kenar), arkada sivri kuyruk, üstte ve altta boynuz; önü +Z
const gzKap = (x, y, z) => .115 + .05 * C(Math.atan2(x, z) * 9) - Math.abs(y);
const gzF = (x, y, z) => { const r = Math.hypot(x, y, z); let d = Math.abs(r - .40) - .062; if (z > -.12) d = Math.max(d, gzKap(x, y, z) * .8); d = sm(d, cp(x, y, z, 0, 0, -.36, 0, 0, -1.05, .21, .015), .08); d = Math.min(d, cp(x, y, z, 0, .43, .06, 0, .84, -.10, .085, .008), cp(x, y, z, 0, -.43, .06, 0, -.92, -.14, .085, .008)); return Math.min(d, el(x, y, z, 0, 0, .285, .034, .185, .07)); };
const gzG = (x, y, z) => { const r = Math.hypot(x, y, z); if (z > .2 && Math.abs(x) < .06 && Math.abs(y) < .2 && r < .37) return KARA; if (z > -.12 && r > .34 && gzKap(x, y, z) > -.05) return ALT; if (Math.abs(y) > .62 || z < -.8) return ALT; return TAS; };
// kıymık: uzun taş dikit (uzun eksen Y), belinde altın kuşak, yüzlerinde ışıyan çizgi
function kiymikGeo() { const O = new Orgu(), u = V(0, .66, 0), a = V(0, -.44, 0), W = [0, 1, 2, 3].map(i => V(C(i * PI / 2 + PI / 4) * .135, .06, S(i * PI / 2 + PI / 4) * .135)); for (let i = 0; i < 4; i++) { const p = W[i], q = W[(i + 1) % 4]; ucg(O, q, p, u, TASA, 1); ucg(O, p, q, a, TASA, .7); const m = p.clone().add(q).multiplyScalar(.5), o = m.clone().setY(0).normalize().multiplyScalar(.006), t = (k, w) => m.clone().lerp(u, k).add(o).add(V().subVectors(q, p).multiplyScalar(w * (1 - k))); ucg(O, t(.10, .15), t(.10, -.15), t(.80, 0), RUN); } O.torna([[.098, .035, ALT], [.112, .05, ALT], [.112, .085, ALT], [.094, .10]], 4, ALT, { duz: 1, a0: PI / 4, a1: 2 * PI + PI / 4 }); return bitir(O); }
function halkaGeo() { const O = new Orgu(); O.halka(.62, .026, 44, 6, ALT); for (let i = 0; i < 8; i++) O.it(C(i * PI / 4) * .62, 0, S(i * PI / 4) * .62, -i * PI / 4, o => o.kutu(0, -.03, 0, .10, .06, .05, i % 2 ? RUN : ALTK, { alt: 1 })); return bitir(O); }
// ortak takım: örgüler ve yer mühürleri. G.klK
const GEO = {}; const geo = (k, f) => GEO[k] || (GEO[k] = f());
const yontG = (f, bbx, h, g) => bitir(yont(new Orgu(), f, bbx, h, g));
const KUR = { kalkan: kalkanGeo, gurz: gurzGeo, mig: () => yontG(migF, [-.34, -.11, -.24, .34, .50, .24], .0125, migG), omz: () => yontG(omzF, [-.17, -.19, -.19, .27, .36, .19], .0125, omzG), gog: () => yontG(gogF, [-.24, -.18, -.18, .24, .27, .24], .0135, gogG), etek: etekGeo, orak: orakGeo, yzl: () => yontG(yzlF, [-.11, -.07, .04, .11, .24, .17], .0075, yzlG),
  goz: () => yontG(gzF, [-.52, -.98, -1.12, .52, .90, .52], .028, gzG), kiymik: kiymikGeo, halka: halkaGeo, cekirdek: () => { const O = new Orgu(), L = []; for (let i = 0; i <= 12; i++) L.push([.30 * S(i / 12 * PI) + 1e-4, -.30 * C(i / 12 * PI)]); O.torna(L, 18, GOZM, { yum: 1 }); return bitir(O); }, };
const takim = G => { if (G.klK) return G.klK; const fx = G.fx; return G.klK = { sg: [...Array(6)].map(() => ({ g: fx.sigil(K_YES), son: -9 })), gor: {}, dT: 0 }; };
const sigilAl = (G, sn) => { const K = takim(G); let b = K.sg[0]; for (const s of K.sg) if (s.son < b.son) b = s; b.son = G.time + sn; return b.g; };
const QYER = new T.Quaternion().setFromAxisAngle(X1, -PI / 2);
// ilk karşılaşmada tek satırlık ipucu (oturum başına bir kez; başka ipucu açıksa sırasını bekler)
const DERS = { sovalye: 'Kale Şövalyesi önden gelen vuruşu kalkanıyla karşılar. Arkasına geç ya da [heavy] ile kalkanı kır', golge: 'Gölge Suikastçı kaybolur, arkanda belirir. Sarı işareti görünce [shield] ya da [dash]', rungoz: 'Rün Gözcüsü yere mühür basar, ışın çizer. Çekici fırlat ([aim]): yere düşer' };
const ders = (G, k) => { const K = takim(G); if (K.gor[k] || G.cine || G.state !== 'play' || G.time < (G.dersT || 0)) return; K.gor[k] = 1; G.dersT = G.time + 9; const o = G.ui.ht; G.ui.hint(DERS[k]); const h = G.ui.ht; G.after(7, () => { if (G.ui.ht === h) G.ui.hint(o && o !== h ? o : null); }); };
const poz = (n, o) => { const p = pose(o); p.id = n; p.len = 1e9; return p; };
const zirhMat = G => uber(G.eng, { scale: 1, em: 5.5, rim: [.05, .30, .17], fill: [.30, .34, .40], near: .55, occ: .72, disC: [.5, 2.4, .9], pat: [.22, 1.4, .46], patE: 1.6, env: 1.25 });

// ================================================================ KALE ŞÖVALYESİ
const S_DUR = poz('ks_dur', { h: [0, -.10, 0, .04, -.38, 0], s: [.06, .05, 0], c: [.05, .12, 0], n: [.02, .22, 0], R: [-.40, -.20, .02], W: [-.12, .92, .36], L: [.10, -.07, .40], g: 0, eR: .6, eL: .7, FR: [-.22, .09, -.22, 0, -.8], FL: [.15, .09, .22, 0, -.05], k: .95, sl: 1 });
const S_TIP = { sovalye: { s: 1.3, kalkan: 150, d: { hp: 270, poise: 170, sc: 320, yur: 1.5, kos: 3.5, cd: 2.0, n: 'Kale Şövalyesi' } }, bekci: { s: 1.8, kalkan: 360, boss: 1, d: { hp: 1250, poise: 320, sc: 900, yur: 1.7, kos: 4.3, cd: 1.45, n: 'Köprü Bekçisi', bas: 1 } } };
export class Sovalye extends Muhafiz {
  giy() { this.gor = 1; super.giy('muhafiz'); if (!this.zr) this.zirhKur(); return this; }
  zirhKur() {
    const G = this.G, r = this.rig, m = this.wm, ek = (k, ad) => { const q = new T.Mesh(geo(k, KUR[k]), m); q.castShadow = q.receiveShadow = true; q.userData.ek = ad; r.root.add(q); return q; };
    for (const w of this.w) { w.geometry = geo(w.userData.n === 'kalkan' ? 'kalkan' : 'gurz', KUR[w.userData.n === 'kalkan' ? 'kalkan' : 'gurz']); } this.ucB = geo('gurz', KUR.gurz).boundingBox.max.z;
    this.zr = { mig: ek('mig', 'head'), omL: ek('omz', 'upArmL'), omR: ek('omz', 'upArmR'), gog: ek('gog', 'chest'), etek: ek('etek', 'hips') }; this.zr.omR.scale.x = -1;
    for (const u of [this.mat.userData.u, m.userData.u]) { u.uRimC.value.set(.05, .30, .17); u.uDisC.value.set(.5, 2.4, .9); u.uPat.value.set(.22, 1.4, .46); } m.userData.u.uEm.value = 5.5; this.mat.userData.u.uTint.value.set(.62, .66, .78);
  }
  spawn(type, x, z, o = {}) {
    super.spawn('muhafiz', x, z, { ...o, gor: 'kilic' }); const G = this.G, q = S_TIP[o.bekci ? 'bekci' : 'sovalye']; this.type = 'sovalye'; this.ozel = o.bekci ? 'bekci' : null; this.d = { ...this.d, ...q.d, ...o.d }; this.s = q.s * (o.s || 1); this.rad = .46 * this.s; this.size = this.s; this.maxHp = this.hp = this.d.hp * (o.hp || 1) * G.diff.hp; this.sc = this.d.sc; this.name = o.ad || this.d.n; this.boss = !!q.boss; this.bar = !!q.boss && o.bar !== false;
    this.arm = this.arm0 = q.kalkan * (o.kalkan || 1) * G.diff.hp; this.dr = S_DUR; this.acik = 0; this.donH = 2.1; this.kirT = 0; this.ofke = 0; this.iz0 = .62; this.cd = 1.2 + R() * 1.4; if (!this.tr) this.tr = G.fx.trail(18, [.30, 1.5, .55]); if (this.mat) this.mat.userData.u.uTint.value.set(.62, .66, .78); return this; }
  aim(v) { return super.aim(v); }
  near(p, v) { const y0 = this.pos.y + .3, y1 = this.pos.y + (this.st === 'yer' ? .6 : 1.75) * this.s, c = _v.set(this.pos.x, cl(p.y, y0, y1), this.pos.z), d = _w.subVectors(p, c), l = d.length(); return v.copy(c).addScaledVector(d.divideScalar(Math.max(l, .01)), Math.min(.40 * this.s, l)); }
  push(h) { if (this.untouch || h.st === 'dash' || h.st === 'bitir' || ['toss', 'yer'].includes(this.st) || Math.abs(h.pos.y - this.pos.y) > 1.7 * this.s) return; const x = h.pos.x - this.pos.x, z = h.pos.z - this.pos.z, l = Math.hypot(x, z), m = .45 + this.rad; if (l < m) { const k = (m - l) / Math.max(l, .01); h.pos.x += x * k * .85; h.pos.z += z * k * .85; this.pos.x -= x * k * .15; this.pos.z -= z * k * .15; } }
  // ağır zırh: dönüşü yavaştır (çevresinden dolanılır); bağlıyken hiç dönemez
  don(k, dt, y = this.hy_()) { if (this.bagT > 0 && !this.G.cine) return; const d = wrap(y - this.yaw), m = this.donH * (this.ofke ? 1.3 : 1) * dt; this.yaw = wrap(this.yaw + cl(d * (1 - Math.exp(-k * dt)), -m, m)); }
  // kule kalkanı: önden gelen çekici karşılar; ağır vuruş yıpratır, kırılınca şövalye sersemler. Arkadan ve gürzünü indirdikten sonra açıktır
  karsila(dm, p, o, on) {
    this.pasif = false; const G = this.G; if (this.arm <= 0 || ['stun', 'toss', 'yer', 'drop'].includes(this.st)) return 1; if (!on) { if (G.time > (this.arT || 0)) { this.arT = G.time + .9; G.ui.pop('ARKADAN', p, 'c'); } return 1.3; }
    if (this.acik > 0) { if (G.time > (this.arT || 0)) { this.arT = G.time + .9; G.ui.pop('AÇIKTA', p, 'c'); } return 1.15; }
    const agir = dm > 30 || (o.poise || 0) > 60, c = this.w.find(q => q.userData.n === 'kalkan'), q = c?.visible ? V(0, .1, .06).applyQuaternion(c.quaternion).add(c.position).applyMatrix4(this.rig.root.matrixWorld) : p; this.arm -= o.kind === 'l' ? dm * .5 : agir ? dm * 2.2 : dm * .35; this.blk = 1; G.audio.play('clang', q, agir ? 1 : .7); G.fx.sparks(q, agir ? 26 : 12, agir ? 13 : 9, K_YES, { dir: V(-(o.dir?.x || 0), .3, -(o.dir?.z || 0)), cone: 1 }); if (agir) G.fx.ring(q, 1.6, K_YES, .3, V(S(this.yaw), 0, C(this.yaw)));
    if (this.arm > 0) { if (G.time > (this.kpT || 0)) { this.kpT = G.time + 1.1; G.ui.pop(agir ? 'KALKAN ÇATLADI' : 'KALKAN', q, 'w'); ders(G, 'sovalye'); } return o.kind === 'l' ? .45 : agir ? .3 : .06; }
    this.arm = 0; if (c?.visible) { try { G.fiz.parca(c, 14, V((o.dir?.x || 0) * 5 + vr(1), 4.5, (o.dir?.z || 0) * 5 + vr(1))); } catch { } c.visible = false; } G.audio.play('break', q, .9); G.fx.chips(q, 16, 8, [.10, .10, .12], { size: .08 }); G.fx.burst(q, 1.8, K_YES, .35, .8); G.cam.shake(.25); G.ui.pop('KALKAN KIRILDI', q, 'c'); this.kirT = 1; return .8; }
  tepki(dm, o, d) {
    const blk = this.blk; this.blk = 0; if (this.kirT) { this.kirT = 0; this.po = 0; return this.stun(this.boss ? 2.2 : 3); } if (this.st === 'toss' || this.st === 'drop' || dm < 3) return; if (this.st === 'yer') { if (dm > 30) this.savrul(d, 2.5); return; } if (this.st === 'stun') { this.kv.addScaledVector(d, 1.2); return; }
    if (this.po >= this.d.poise) { this.po = 0; return this.stun(this.boss ? 2.4 : 3.2); } if (this.ozel === 'bekci' && !this.ofke && this.hp < this.maxHp * .5) this.ofkelen(); if (this.st === 'atk' && dm < 34) return;   // saldırısı hafif darbeyle bölünmez
    this.yak = 0; this.kv.addScaledVector(d, Math.min(2.6, .6 + dm * .045) / this.s); if (!blk && dm > 15 && !this.boss) this.sendele(d, dm > 34 ? .5 : .32); }
  ofkelen() { const G = this.G, p = this.aim(V()); this.ofke = 1; this.d.cd *= .72; this.d.kos *= 1.2; G.fx.ring(this.pos, 7, K_YES, .9); G.fx.burst(p, 3, K_YES, .5, .9); G.audio.play('roar', this.pos, .8); G.cam.shake(.4); G.ui.pop('ÖFKELENDİ', p, 'w'); this.soz('yari'); }
  // zırhlı beden havalanmaz: yalnız sersemken ya da kalkanı kırılmışken savrulur
  toss(dir, v = 8) { if (this.boss || this.arm > 0 && this.st !== 'stun') return; super.toss(dir, v * .72); }
  itme(d, big) { if (this.dead || this.untouch || ['toss', 'yer', 'dead'].includes(this.st) || big < .5) return; this.kv.addScaledVector(d, 2.2 * big / this.s); }
  drag(dir, sp, dt) { super.drag(dir, sp * .45, dt); }
  akil(dt) {
    const G = this.G, h = G.hero, l = this.uzak(), bos = h.st === 'dead' || h.st === 'clash' || this.noAtk || this.pasif, k = this.s / 1.3, men = 2.45 * k + .25; if (this.bar && G.ui.bs !== this && !G.ui.bs) G.ui.boss(this);
    if (this.pasif) { this.wv.set(0, 0, 0); return this.yuru(dt, this.dr); } this.donH = 2.1; this.don(6, dt); const dy = Math.abs(wrap(this.hy_() - this.yaw));
    if (l > men) this.git(h.pos.x, h.pos.z, l > 8.5 ? this.d.kos : this.d.yur * (this.ofke ? 1.5 : 1), dt, men * .8); else this.wv.set(0, 0, 0); this.yuru(dt, this.dr);
    if (bos || this.cd > 0 || G.tokens >= G.maxTok || dy > .7) return; if (h.pos.y > 2.7 * k) { if (l < 15 && this.arm0) { this.al(); this.basla('ruh'); } return; }
    if (l < men + .35) { this.al(); const r = R(); this.basla(r < .46 ? 'gurz' : r < .78 ? 'supur' : 'tos'); } else if (l > 3.6 * k && l < 9.5 * k && R() < dt * 1.6) { this.al(); this.basla(this.ozel && R() < .5 ? 'sarsinti' : 'tos'); } }
  saldir(dt) {
    const G = this.G, h = G.hero, fx = G.fx, t = this.t, k = this.s / 1.3; let son = false; switch (this.at) {
      // tepeden gürz: kırmızı (kalkan durdurmaz). Yere çarpar, ardından gürz saplı kalır ve kalkan iner: en açık an
      case 'gurz': son = this.yakin(dt, CLIPS.a3, { w: this.ofke ? .78 : .95, k0: .15, r: 2.75 * k, a: 1.3, d: this.boss ? 21 : 16, i: 'k', unblock: 1, big: 1, g: 1.5 * k, v: .9, son: .62, slam: .29, sl: () => { const p = this.ucu(.92).setY(.05); fx.sparks(p, 30, 12, K_YES, { up: 4 }); fx.smoke(p, 8, 5, DUST, { size: 1.1 }); fx.ring(p, 3.2 * k, K_YES, .4); fx.debris(p, 6, 7, .15); fx.decal(p.x, p.z, 1.6 * k, 3); fx.light(V(p.x, .8, p.z), LM, 220, .3, 16); G.audio.play('impact', p, .9); G.cam.shake(.3 * k); if (this.boss) G.pulses.add(p, { v: 12, R: 20, dmg: 10, c: K_YES }); } }); if (son) { son = false; this.at = 'acik'; this.t = 0; this.dn = {}; this.acik = this.boss ? 1.1 : 1.5; this.trOn = 0; this.rel(); } break;
      case 'acik': { this.dur(dt); this.kp(CLIPS.a3, .46, 'ac' + this.sn, .2); if (R() < dt * 9) { const p = this.ucu(.9); fx.p(3, p.x + vr(.2), p.y + vr(.2), p.z + vr(.2), vr(.5), 1 + R(), vr(.5), .5, .05, .01, .5, -.3, K_YES); } son = t > (this.boss ? 1.0 : 1.4); break; }
      // geniş savuruş: sarı (karşılanır)
      case 'supur': son = this.yakin(dt, CLIPS.a1, { w: this.ofke ? .62 : .8, k0: .11, r: 2.85 * k, a: 2.5, d: this.boss ? 15 : 11, sari: 1, g: 2.5 * k, v: .85 }); this.kalkanTut(.7); break;
      // kalkanla hücum: sarı; çarparsa Thor'u geriye iter
      case 'tos': { const w = this.ofke ? .55 : .7; if (this.once('b')) { this.isle('s'); this.tm = this.yer(this.pos, 3 * k, w, 's', { w: 1.3 * k, yaw: this.yaw }); this.vz.push({ t: w + .24, r: 4.2 * k }); } const ct = t < w ? t / w * .26 : Math.min(.55, .26 + (t - w));
        if (t < w) { this.donH = 3.4; this.don(7, dt); this.ser(this.tm, 3 * k); this.dur(dt); } else { if (this.once('ses')) G.audio.play('whooshBig', this.pos, .7); const q = 1 - ss(t, w + .46, w + .66), m = this.bagT > 0 ? 0 : Math.min(10.5 * k * q * dt, Math.max(0, this.uzak() - .9 * k)); this.pos.x += S(this.yaw) * m; this.pos.z += C(this.yaw) * m; if (R() < .5) fx.smoke(this.pos, 1, 2, DUST, { size: .6, life: .7 }); if (!this.dn.v && t < w + .6) { const r = this.vur(1.5 * k, 1.8, this.boss ? 14 : 11, { sari: 1 }); if (r !== null) { this.dn.v = 1; if (this.st !== 'atk') return; if (r === true) h.vel.add(V(S(this.yaw) * 8, 0, C(this.yaw) * 8)); G.audio.play('clang', this.pos); } } }
        this.kp(KL.kalkan, t < w + .6 ? ct : .62 + (t - w - .6), 'tos' + this.sn, .14); if (t > w + .65) this.rel(); son = t > w + 1.05; break; }
      // gürzden rün oku: yalnız Thor havadayken
      case 'ruh': { const w = .75; if (this.once('b')) { this.isle('s'); this.vz.push({ t: w + .3, r: 15 }); } this.donH = 4; this.don(9, dt); this.dur(dt); if (t < w) this.kp(CLIPS.thr0, Math.min(.2, t / w * .2), 'r0' + this.sn, .2); else { this.kp(CLIPS.thr1, t - w, 'r1' + this.sn, .05); if (t > w + .10 && this.once('at')) { const p = this.ucu(.85), d = V(h.pos.x, h.pos.y + 1.1, h.pos.z).sub(p).normalize(); G.shots.add({ p, v: d.multiplyScalar(21), c: K_YES, r: .22, life: 2, dmg: 8, hom: .8, homT: .7, src: this }); G.audio.play('hex', p, .6); this.rel(); } } son = t > w + .6; break; }
      // Köprü Bekçisi: gürzü yere vurur, iki halka yayılır (üstünden atla)
      case 'sarsinti': { const w = .9; if (this.once('b')) { this.isle('k'); this.tm = this.yer(this.pos, 4.2 * k, w, 'k'); } this.dur(dt); this.kp(CLIPS.a3, t < w ? t / w * .15 : .15 + (t - w) * .9, 'sr' + this.sn, .16); for (let i = 0; i < 2; i++) if (t > w + .16 + i * .55 && this.once('p' + i)) { const p = V(this.pos.x + S(this.yaw) * 1.6 * k, 0, this.pos.z + C(this.yaw) * 1.6 * k); if (!i) { fx.shock(V(p.x, .3, p.z), .8); fx.debris(p, 8, 8, .18); fx.decal(p.x, p.z, 2.4, 3); G.cam.shake(.5); } G.audio.play('impact', p, i ? .6 : 1); fx.ring(p, 5, K_YES, .5); G.pulses.add(p, { v: 12 + i * 3, R: 26, dmg: 11, c: K_YES }); } if (t > w + .3) this.rel(); son = t > w + 1.5; break; }
      default: return super.saldir(dt);
    } if (son && this.st === 'atk') this.bitti();
  }
  silahTut() {
    const r = this.rig, Z = this.zr; super.silahTut(); if (!Z) return;
    for (const w of this.w) if (w.userData.n === 'kalkan') { const q = r.mq.chest, n = _v.set(.06, .0, 1).applyQuaternion(q); n.y *= .5; n.normalize(); const y = _w.set(0, 1, 0).applyQuaternion(q), x = V().crossVectors(y, n).normalize(); y.crossVectors(n, x); const a = this.at === 'acik' ? ss(this.t, 0, .3) * (1 - ss(this.t, 1.0, 1.4)) : 0; w.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, n)); w.position.copy(r.mp.handL).lerp(r.mp.foreL, .5).addScaledVector(n, .075).addScaledVector(y, -.12 - .18 * a); if (a > 0) w.quaternion.multiply(_q.setFromAxisAngle(X1, .5 * a)); }
    Z.mig.position.copy(r.mp.head); Z.mig.quaternion.copy(r.mq.head); Z.gog.position.copy(r.mp.chest); Z.gog.quaternion.copy(r.mq.chest); Z.etek.position.copy(r.mp.hips); Z.etek.quaternion.copy(r.mq.hips); for (const [m, n] of [[Z.omL, 'upArmL'], [Z.omR, 'upArmR']]) { m.position.copy(r.mp[n]); m.quaternion.copy(r.mq.chest).slerp(r.mq[n], .28); }
  }
  // gövdedeki ışık: öfkeliyken ve gürz inmek üzereyken parlar
  ek(dt) { this.acik = Math.max(0, this.acik - dt); const u = this.wm?.userData.u; if (!u) return; const k = this.st === 'atk' && this.at !== 'acik' ? 1 : this.st === 'stun' || this.at === 'acik' ? .25 : .55; this.emK = damp(this.emK ?? .55, k + (this.ofke ? .35 : 0), 6, dt); u.uEm.value = 2 + 7 * this.emK; }
  die(dm, o) { if (this.G.ui.bs === this) this.G.ui.boss(null); return super.die(dm, o); }
  kapat() { super.kapat(); this.acik = 0; if (this.G.ui.bs === this) this.G.ui.boss(null); }
}

// ================================================================ GÖLGE SUİKASTÇI
const G_DUR = poz('gs_dur', { h: [0, -.17, 0, .15, -.30, 0], s: [.10, .04, 0], c: [.10, .08, 0], n: [-.14, .18, 0], R: [-.31, -.25, .20], W: [.42, -.12, .90], L: [.28, -.22, .24], Lq: [0, 0, 0], g: 0, eR: .75, eL: .75, FR: [-.21, .09, -.27, 0, -.8], FL: [.16, .09, .22, 0, -.05], k: .95, sl: 1 });
const G_D = { hp: 115, poise: 60, sc: 260, yur: 2.6, kos: 5.6, cd: 3.1, n: 'Gölge Suikastçı' };
export class Golge extends Muhafiz {
  giy() { this.gor = 0; super.giy('muhafiz'); if (!this.zr) this.zirhKur(); return this; }
  zirhKur() {
    const r = this.rig, m = this.wm, g = geo('orak', KUR.orak), ek = k => { const q = new T.Mesh(geo(k, KUR[k]), m); q.castShadow = true; r.root.add(q); return q; }; for (const w of this.w) w.geometry = g; this.ucB = g.boundingBox.max.z;
    this.zr = { sol: ek('orak'), yzl: ek('yzl') }; this.zr.sol.scale.x = -1; for (const u of [this.mat.userData.u, m.userData.u]) { u.uRimC.value.set(.14, 1.0, .60); u.uDisC.value.set(.3, 2.2, 1.1); } m.userData.u.uEm.value = 6;
  }
  spawn(type, x, z, o = {}) {
    super.spawn('muhafiz', x, z, { ...o, gor: 'kargi' }); const G = this.G; this.type = 'golge'; this.d = { ...this.d, ...G_D, ...o.d }; this.s = 1.04 * (o.s || 1); this.maxHp = this.hp = this.d.hp * (o.hp || 1) * G.diff.hp; this.sc = this.d.sc; this.name = o.ad || this.d.n; this.arm = 0; this.dr = G_DUR; this.gm = 0; this.gt = 0; this.gh = 0; this.ghT = 0; this.iz0 = .35; this.cd = 1.4 + R() * 2.2; this.yanA = R() * 6.28;
    if (!this.tr) this.tr = G.fx.trail(18, [.25, 1.5, .8]); if (this.mat) { this.mat.userData.u.uTint.value.set(.30, .36, .42); this.hayalet(0); } return this; }
  hayalet(k) { for (const m of [this.mat, this.wm]) if (m) m.userData.u.uGhost.value = k; }
  // gölgeye karışır: dokunulmaz, kilit düşer
  kaybol() { const G = this.G, a = this.aim(V()); this.gm = 1; this.gt = 0; this.ghT = .97; G.fx.smoke(a, 9, 3, [.02, .03, .03], { size: .9, life: .9, r: .3 }); G.fx.sparks(a, 10, 6, K_YES); G.audio.play('vanish', this.pos, .5); }
  belir(p, yaw) { const G = this.G; this.pos.set(p.x, 0, p.z); G.world.collide(this.pos, .5); this.yaw = yaw; this.vel.set(0, 0, 0); this.kv.set(0, 0, 0); this.untouch = false; this.gm = 0; this.ghT = 0; this.golgesiz = false; const a = this.aim(V()); G.fx.smoke(a, 7, 2.5, [.02, .03, .03], { size: .8, life: .7, r: .3 }); G.fx.glow(V(a.x, a.y + .42, a.z), .9, K_YES, .3, 1.4); G.fx.light(a, LM, 150, .3, 9); ders(G, 'golge'); }
  arka(d = 2.1) { const h = this.G.hero, f = h.fwd(), a = Math.atan2(f.x, f.z) + vr(.5); return V(h.pos.x - S(a) * d, 0, h.pos.z - C(a) * d); }
  akil(dt) {
    const G = this.G, h = G.hero, l = this.uzak(), bos = h.st === 'dead' || h.st === 'clash' || this.noAtk || this.pasif; if (this.pasif) { this.wv.set(0, 0, 0); return this.yuru(dt, this.dr); }
    if (this.gm === 1) { this.gt += dt; this.wv.set(0, 0, 0); this.yuru(dt, this.dr); if (this.gt > .22 && !this.untouch) { this.untouch = true; this.golgesiz = true; if (G.lock === this) G.lock = null; } if (this.gt > .5) { this.gm = 2; this.gt = 0; this.bekS = .55 + R() * .5; } return; }
    if (this.gm === 2) { this.gt += dt; const q = this.arka(2.6); this.pos.x = damp(this.pos.x, q.x, 5, dt); this.pos.z = damp(this.pos.z, q.z, 5, dt); this.wv.set(0, 0, 0); this.vel.set(0, 0, 0); this.f.set(this.dr); this.key = this.dr.id; if (bos || h.pos.y > 2.6 && this.gt < 4) { if (this.gt > 3.4 || bos && this.gt > 1) { const p = this.arka(6); this.belir(p, Math.atan2(h.pos.x - p.x, h.pos.z - p.z)); this.rel(); this.cd = 2 + R() * 2; } return; } if (this.gt >= this.bekS) { const p = this.arka(2.1); this.belir(p, Math.atan2(h.pos.x - p.x, h.pos.z - p.z)); this.basla('cift'); } return; }
    // görünürken: Thor'un çevresinde döner, sırasını bekler
    this.yanA += dt * .55 * this.yan; if (R() < dt * .2) this.yan *= -1; const r = 6.2 + 1.2 * S(G.time * .7 + this.sd), uz = l > r + 4; this.aci = Math.atan2(this.pos.x - h.pos.x, this.pos.z - h.pos.z); const a = this.aci + .5 * this.yan; this.git(h.pos.x + S(a) * r, h.pos.z + C(a) * r, uz ? this.d.kos : this.d.yur, dt, .4); this.don(7, dt); this.yuru(dt, this.dr);
    if (bos || this.cd > 0 || l > 18 || G.tokens >= G.maxTok || this.bagT > 0 || h.pos.y > 2.6) return; this.al(); this.kaybol(); }
  saldir(dt) {
    const G = this.G, t = this.t, w = .58; let son = false; if (this.at !== 'cift') return super.saldir(dt);
    if (this.once('b')) { this.isle('s'); this.tm = this.yer(this.pos, 1.25, w + .1, 's', { w: 1.3, yaw: this.yaw }); this.vz.push({ t: w + .07, r: 2.5 }, { t: w + .47, r: 2.5 }); G.audio.play('chirp', this.pos, 1); G.audio.play('hex', this.pos, .5); }
    if (t < w) { this.don(11, dt); this.ser(this.tm, 1.25); this.dur(dt); this.kp(CLIPS.a1, t / w * .11, 'c0' + this.sn, .14); }
    else if (t < w + .40) { const ct = .11 + (t - w) * .95; if (this.once('s1')) G.audio.play('whoosh', this.pos, .8); this.dur(dt); this.kp(CLIPS.a1, ct, 'c1' + this.sn, .06); this.ilerle(CLIPS.a1, ct, .8, .95); this.trOn = 1; if (ct > .17 && ct < .32 && !this.dn.v1) { const r = this.vur(2.35, 2.4, 8, { sari: 1 }); if (r !== null) { this.dn.v1 = 1; if (this.st !== 'atk') return; } } }
    else if (t < w + .40 + .46) { const ct = .04 + (t - w - .40) * .95; if (this.once('s2')) { G.audio.play('whoosh', this.pos, .9); this.mz = 0; } this.don(6, dt); this.dur(dt); this.kp(CLIPS.a2, ct, 'c2' + this.sn, .08); this.ilerle(CLIPS.a2, ct, .7, .95); if (ct > .15 && ct < .30 && !this.dn.v2) { const r = this.vur(2.4, 2.4, 10, { sari: 1 }); if (r !== null) { this.dn.v2 = 1; if (this.st !== 'atk') return; } } }
    else { this.trOn = 0; this.rel(); this.dur(dt); this.kp(this.dr, 0, this.dr.id, .3); son = t > w + 1.75; }
    if (son && this.st === 'atk') this.bitti(); }
  tepki(dm, o, d) { if (this.gm) { this.gm = 0; this.ghT = 0; this.untouch = false; this.golgesiz = false; this.rel(); } return super.tepki(dm, o, d); }
  stun(t) { if (this.gm === 2) return; if (this.gm) { this.gm = 0; this.ghT = 0; this.untouch = false; this.golgesiz = false; } return super.stun(t); }
  bagla(sn) { const r = super.bagla(sn); if (r && this.gm) { const p = this.pos.clone(); this.belir(p, this.yaw); this.rel(); this.cd = 1; } return r; }
  silahTut() { const r = this.rig, Z = this.zr; super.silahTut(); if (!Z) return; Z.sol.quaternion.copy(r.mq.handL); Z.sol.position.set(.052, -.047, 0).applyQuaternion(r.mq.handL).add(r.mp.handL); Z.sol.visible = this.w[0]?.visible; Z.yzl.position.copy(r.mp.head); Z.yzl.quaternion.copy(r.mq.head); }
  // duman gibi beden: yarı saydam, ardında gölge parçaları; gölgedeyken neredeyse görünmez
  ek(dt) { const G = this.G, fx = G.fx; this.gh = damp(this.gh, this.st === 'dead' ? 0 : Math.max(this.ghT, this.st === 'stun' ? 0 : .09 + .05 * S(G.time * 5 + this.sd)), this.ghT > .5 ? 9 : 7, dt); this.hayalet(this.gh); if (!this.rig?.root.visible || this.st === 'drop') return; this.dmN = (this.dmN || 0) + dt * (this.gm === 2 ? 5 : 16); for (; this.dmN > 1; this.dmN--) { const p = this.rig.world(['chest', 'hips', 'foreL', 'foreR', 'shinL', 'shinR', 'head'][R() * 7 | 0], V(vr(.1), vr(.1), vr(.1))); if (this.gm === 2) fx.p(3, p.x, p.y * .3, p.z, vr(.3), .5 + R(), vr(.3), .5, .04, .01, .5, -.2, K_YES); else fx.p(1, p.x, p.y, p.z, vr(.3) - this.vel.x * .2, .25 + R() * .5, vr(.3) - this.vel.z * .2, .55 + R() * .4, .16, .34, 1.2, -.3, [.012, .02, .018]); } }
  coz(dt) { super.coz(dt); const r = this.rig.root, k = this.ks * this.s; if (r.visible && r.scale.x === r.scale.y) { r.scale.set(k * .9, k * 1.03, k * .9); r.updateMatrixWorld(true); } }
  die(dm, o) { this.gm = 0; this.ghT = 0; this.untouch = false; return super.die(dm, o); }
  kapat() { super.kapat(); this.gm = 0; this.ghT = this.gh = 0; this.golgesiz = false; if (this.mat) this.hayalet(0); }
}

// ================================================================ iskeletsiz taş yapıların ortak yanı (Rün Gözcüsü): düşman arayüzü ve büyü kancaları
class Tas {
  constructor(G) { this.G = G; this.pos = V(); this.vel = V(); this.kv = V(); this.yaw = 0; this.dead = this.free = true; this.t = 0; this.st = 'yok'; this.dn = {}; this.hitF = 0; this.tk = false; this.size = 1.4; this.s = 1; this.rad = .8; this.no = (G.cdN0 = (G.cdN0 || 0) + 1); this.mat = zirhMat(G); this.g = new T.Group(); this.g.visible = false; G.eng.scene.add(this.g); this.isik = { p: V(), c: [.2, 1, .42], k: 0, life: 0, t: 0, dist: 11 }; }
  ag(k, par = this.g, mat = this.mat) { const m = new T.Mesh(geo(k, KUR[k]), mat); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; par.add(m); return m; }
  temel(type, x, z, o, D) {
    const G = this.G; this.type = type; this.o = o; this.d = { sp: 1, ...D, ...o.d }; this.s = (D.s || 1) * (o.s || 1); this.maxHp = this.hp = this.d.hp * (o.hp || 1) * G.diff.hp; this.po = 0; this.sc = this.d.sc; this.name = o.ad || this.d.n; this.boss = false; this.floor = o.floor || 0; this.noAtk = false; this.hedefNesne = null; this.cevrik = 0; this.bagT = 0; this.dead = this.free = false; this.untouch = true; this.hitF = 0; this.yuk = this.yukS = this.yukT = this.sars = 0; this.tk = false; this.cd = 1 + R() * 1.6; this.t = -(o.del || 0); this.dn = {}; this.at = null; this.isT = null; this.A = null; this.sT = 0;
    this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.kv.set(0, 0, 0); this.yaw = Math.atan2(G.hero.pos.x - x, G.hero.pos.z - z); this.sx = x; this.sz = z; this.alan = o.yer || null; this.sd = R() * 9; this.yan = R() < .5 ? -1 : 1; const u = this.mat.userData.u; u.uDis.value = 1; u.uHit.value.w = 0; u.uGhost.value = 0; u.uTint.value.set(1, 1, 1); this.g.scale.setScalar(this.s); this.g.visible = false; return this; }
  once(k) { return this.dn[k] ? false : (this.dn[k] = true); }
  go(s) { this.st = s; this.t = 0; this.dn = {}; this.sn = (this.sn || 0) + 1; if (s !== 'atk') { this.at = null; this.isT = null; this.A = null; } }
  al() { if (!this.tk) { this.tk = true; this.G.tokens++; } }
  rel() { if (this.tk) { this.tk = false; this.G.tokens = Math.max(0, this.G.tokens - 1); } }
  isle(c) { this.isT = c; this.G.isaret(this.aim(V()), c); }
  // hedef: görev nesnesi (hedefNesne) ya da Thor
  hdf() { const N = this.hedefNesne; if (N) { if (nesneGecerli(N)) return N; this.hedefNesne = null; } return null; }
  bos() { const G = this.G, h = G.hero; return G.cine || this.noAtk || h.st === 'dead' || h.st === 'clash'; }
  alanda(x, z, pay = 0) { if (!this.alan) return [x, z]; const [cx, cz, R0] = this.alan, d = Math.hypot(x - cx, z - cz), m = R0 - pay; return d > m ? [cx + (x - cx) * m / d, cz + (z - cz) * m / d] : [x, z]; }
  aim(v) { return v.copy(this.pos); }
  near(p, v) { const c = this.aim(_v), d = _w.subVectors(p, c), l = d.length(); return v.copy(c).addScaledVector(d.divideScalar(Math.max(l, .01)), Math.min(this.rad, l)); }
  push(h) { if (this.untouch || this.dead || this.pos.y > h.pos.y + 2.2 || h.pos.y > this.pos.y + 2.2 * this.s) return; const x = h.pos.x - this.pos.x, z = h.pos.z - this.pos.z, l = Math.hypot(x, z), m = this.rad + .35; if (l < m) { h.pos.x += x / Math.max(l, .01) * (m - l); h.pos.z += z / Math.max(l, .01) * (m - l); } }
  hit(dm, p, o = {}) {
    const G = this.G; if (this.dead || this.untouch) return; let m = this.zirh(dm, p, o); if (m === false || this.dead) return; let crit = false; if (this.st === 'stun') { m *= 1.6; crit = true; } dm *= m; this.hp -= dm; this.hitF = 1; G.stat.dealt += dm; G.ui.dmg(dm, p, crit); if (this.st !== 'stun') this.po += (o.poise || dm) * .8; if (o.dir) this.kv.addScaledVector(_v.set(o.dir.x, 0, o.dir.z), Math.min(4, 1 + dm * .06));
    if (dm > 5) { G.fx.chips(p, 3 + dm / 10, 6, [.10, .105, .12], { size: .06 }); G.fx.sparks(p, 6, 7, K_YES); } if (this.floor) this.hp = Math.max(this.hp, this.maxHp * this.floor); if (this.hp <= 0) return this.die(dm, o); this.tepki(dm, o); }
  zirh() { return 1; } tepki() { } sondur() { }
  die(dm = 20, o = {}) { const G = this.G; if (this.dead) return; this.rel(); this.sondur(); this.dead = true; this.hp = 0; this.untouch = false; this.cevrik = 0; this.go('dead'); if (G.lock === this) G.lock = null; G.onKill(this); this.o.olum?.(this); }
  kill() { this.rel(); this.sondur(); this.dead = this.free = true; this.cevrik = 0; this.g.visible = false; this.G.unlight(this.isik); }
  // ---- büyü kancaları (MEKANIK-API §3)
  sasirt(sn = 3) { if (this.dead || this.t < 0 || this.untouch) return false; const p = this.aim(V()); this.G.fx.burst(p, 1.6, MAGE, .4, .8); this.G.fx.sparks(p, 14, 8, MAGE); this.stun(sn); return true; }
  bagla(sn = 5) { if (this.dead || this.t < 0 || typeof sn !== 'number') return false; this.bagT = Math.max(this.bagT || 0, sn); this.G.fx.ring(V(this.pos.x, .07, this.pos.z), 1.8, MAGE, .7); this.G.ui.pop('BAĞLANDI', this.aim(V()), 'c'); return true; }
  // taş yapı yön değiştirmez: büyü rününü bozar (ağır hasar ve sersemleme)
  cevir() { if (this.dead || this.t < 0 || this.untouch) return false; const G = this.G, p = this.aim(V()); G.fx.burst(p, 2, MAGE, .5, .9); G.ui.pop('RÜN BOZULDU', p, 'c'); this.hit(this.maxHp * .45, p, { kind: 'l', poise: 1 }); if (!this.dead) this.stun(4); return true; }
  buyuTik(dt) { if (this.bagT > 0) { this.bagT -= dt; buyuIz(this.G, this, dt, 'bagla'); } }
  itme(d, big) { if (this.dead || this.untouch || big < .5) return; this.kv.addScaledVector(d, 2.4 * big); }
  drag(dir, sp, dt) { if (this.dead || this.untouch) return; this.pos.addScaledVector(dir, sp * dt * .5); }
  toss() { this.stun(3); } cak() { this.stun(3.4); } kes() { return false; } tehdit() { return false; }
  parla(dt) { this.hitF *= Math.exp(-dt * 8); this.mat.userData.u.uHit.value.set(.7, 1, .8, this.hitF * .45); }
}
// ================================================================ RÜN GÖZCÜSÜ
const RG_D = { hp: 150, poise: 80, sc: 280, cd: 2.5, n: 'Rün Gözcüsü', hv: 4.9 };
export class RunGoz extends Tas {
  constructor(G) { super(G); this.flyer = true; this.matG = uber(G.eng, { scale: 1, em: 6, rim: [.1, .7, .35], disC: [.5, 2.4, .9] }); this.gv = this.ag('goz'); this.ck = this.ag('cekirdek', this.g, this.matG); this.ck.castShadow = false; this.hl = this.ag('halka'); this.ky = [0, 1, 2, 3].map(() => this.ag('kiymik')); this.ray = G.fx.ray(K_YES, 0); this.mh = []; this.lp = V(); }
  spawn(type, x, z, o = {}) { this.temel('rungoz', x, z, o, RG_D); this.rad = .8 * this.s; this.size = 1.3 * this.s; this.hv = this.d.hv + vr(.5); this.pos.y = this.hv + 2.5; this.go('gel'); this.kyK = -1.2; this.kyA = R() * 6; this.hlA = 0; this.emS = 0; this.dv = 0; this.rol = 0; this.aci = Math.atan2(x - this.G.hero.pos.x, z - this.G.hero.pos.z); this.mh.length = 0; this.ray.off(); this.bs = null; this.matG.userData.u.uDis.value = 1; for (const m of [this.gv, this.ck, this.hl, ...this.ky]) m.visible = true; return this; }
  isinKes() { this.ray.off(); if (this.bs) { try { this.bs.gain?.setTargetAtTime(0, this.G.audio.c.currentTime, .06); } catch { } this.bs = null; } }
  muhurSil() { for (const q of this.mh) { q.g.set(q.p, QYER, 1, 0); const u = q.m?.userData; if (u && q.m.visible) u.t = Math.max(u.t, u.d * .97); } this.mh.length = 0; }
  sondur() { this.isinKes(); this.muhurSil(); }
  tehdit(h) { for (const q of this.mh) { const d = q.sn - q.t; if (d > -.06 && d < .3 && Math.hypot(h.pos.x - q.p.x, h.pos.z - q.p.z) < 3.4) return true; } return false; }
  // yere düşer: bir süre savunmasız yatar, sonra yeniden yükselir
  dusur(sn = 4.2, yazi = 'DÜŞTÜ') { const G = this.G; if (this.dead || this.st === 'gel') return; this.rel(); this.sondur(); if (this.st === 'stun') { this.sT = Math.max(this.sT, this.t + sn * .5); return; } if (this.st === 'dus') { this.sT = Math.max(this.sT, sn); return; } const p = this.aim(V()); this.go('dus'); this.sT = sn; this.po = 0; this.dv = 0; G.audio.play('down', this.pos, .8); G.fx.sparks(p, 20, 10, K_YES); G.ui.pop(yazi, p, 'c'); }
  stun(t = 3) { this.dusur(Math.max(t, 2.4), 'SERSEMLEDİ'); }
  toss() { this.dusur(3); } cak() { this.dusur(3.6); }
  // fırlatılan çekiç (ve kalkan darbesi) havadaki gözcüyü düşürür; mavi saldırısı sürüyorsa yük geri teper
  kes(p) { const G = this.G; if (this.dead || this.untouch || !['gez', 'atk'].includes(this.st)) return false; const mavi = this.st === 'atk' && this.isT === 'm', e = this.aim(V()); if (mavi) { G.audio.play('parry', e); G.fx.burst(e, 2.4, CYAN, .3, 1); G.hero.storm = Math.min(100, G.hero.storm + 12); } this.dusur(4.4, mavi ? 'SALDIRI KESİLDİ' : 'DÜŞTÜ'); return true; }
  tepki(dm, o) { if (this.po >= this.d.poise && ['gez', 'atk'].includes(this.st)) this.dusur(3.6, 'SERSEMLEDİ'); }
  patla(p) { const G = this.G, fx = G.fx, h = G.hero, q = V(p.x, .3, p.z); fx.burst(q, 2.8, K_YES, .4, 1); fx.fire(q, 10, 6, K_YES, { size: 1.4, life: .5, up: 7, r: .8 }); fx.sparks(q, 30, 14, K_YES, { up: 8 }); fx.ring(V(p.x, .08, p.z), 4, K_YES, .5); fx.light(V(p.x, 1.4, p.z), LM, 420, .35, 20); fx.decal(p.x, p.z, 2, 3); fx.bolt(V(p.x + vr(.4), 11, p.z + vr(.4)), V(p.x, .1, p.z), { w: .10, k: 8, c: K_YES, seg: 24, jag: .05, life: .3 }); G.audio.play('boom', p, .7); G.cam.shake(.2);
    const N = this.hdf(); if (N) { if (Math.hypot(N.pos.x - p.x, N.pos.z - p.z) < 2.6 + (N.rad || 0)) N.hasar?.(12 * G.diff.dmg, this); } else if (Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 2.55 && h.pos.y < 3) h.hurt(13, V(p.x, .5, p.z), { src: this, unblock: 1, c: K_YES }); }
  update(dt) {
    if (this.free) return; const G = this.G, h = G.hero, fx = G.fx; this.t += dt; if (this.t < 0) return; this.g.visible = true; this.buyuTik(dt); const N = this.hdf(), Tp = N ? N.pos : h.pos, tx = Tp.x - this.pos.x, tz = Tp.z - this.pos.z, l = Math.hypot(tx, tz), ang = Math.atan2(tx, tz), u = this.mat.userData.u, ug = this.matG.userData.u, t = this.t; let em = 1, kyK = 0, don = 3.5;
    for (let i = this.mh.length; i--;) { const q = this.mh[i]; q.t += dt; q.g.set(V(q.p.x, .12, q.p.z), QYER, 2.5, .6 + 1.6 * q.t / q.sn, 1.2); if (q.t >= q.sn) { q.g.set(q.p, QYER, 1, 0); this.mh.splice(i, 1); this.patla(q.p); } }
    switch (this.st) {
      case 'gel': { const k = cl(t / 1.1, 0, 1); if (this.once('s')) { fx.burst(this.pos, 2.2, K_YES, .5, .8); fx.light(this.pos, LM, 200, .5, 16); G.audio.play('rise', this.pos, .5); } u.uDis.value = ug.uDis.value = 1 - ss(k, .05, .8); this.pos.y = damp(this.pos.y, this.hv, 3, dt); kyK = -1.2 * (1 - ss(k, 0, 1)); em = k; if (k > .55) this.untouch = false; if (k >= 1) { u.uDis.value = ug.uDis.value = 0; this.go('gez'); ders(G, 'rungoz'); } break; }
      case 'gez': { // hedefin çevresinde süzülür; nöbet yerinden uzaklaşmaz
        this.cd -= dt; if (R() < dt * .15) this.yan *= -1; this.aci += dt * .28 * this.yan; const r = 10.5 + 1.5 * S(G.time * .5 + this.sd), [gx, gz] = this.alanda(Tp.x + S(this.aci) * r, Tp.z + C(this.aci) * r, 1), v = _v.set(gx - this.pos.x, 0, gz - this.pos.z), d = v.length(); v.multiplyScalar(Math.min(3.2, d * 1.2) / Math.max(d, .01)); if (this.bagT > 0) v.set(0, 0, 0); this.vel.lerp(v, 1 - Math.exp(-2.5 * dt)); this.pos.y = damp(this.pos.y, this.hv + .28 * S(G.time * 1.3 + this.sd), 2.5, dt);
        if (this.cd <= 0 && !this.bos() && G.tokens < G.maxTok && l < 26) { const isin = l > 6 && G.time > (G.lzT || 0) && R() < .5; this.al(); this.go('atk'); this.at = isin ? 'laser' : 'muhur'; this.A = { hit: isin ? 1.15 : .55 }; if (isin) G.lzT = G.time + 5 * G.diff.cd; } break; }
      case 'atk': { this.vel.multiplyScalar(Math.exp(-4 * dt)); this.pos.y = damp(this.pos.y, this.hv, 2.5, dt);
        if (this.at === 'muhur') { // üç rün mührü: biri hedefin altına, ikisi çevresine; süre dolunca patlar
          em = 1.5 + 1.8 * ss(t, 0, .55) * (1 - ss(t, 1.2, 2.2)); kyK = .3 * (1 - ss(t, 1.4, 2.2)); if (this.once('b')) { this.isle('k'); G.audio.play('hex', this.pos, .8); }
          if (t > .55 && this.once('m')) { const L = [V(Tp.x + (N ? 0 : h.lv.x * .45), 0, Tp.z + (N ? 0 : h.lv.z * .45))]; for (let i = 0; i < 2; i++) { const a = R() * 6.283, r = 3.2 + R() * 2.2; L.push(V(Tp.x + S(a) * r, 0, Tp.z + C(a) * r)); } const e = this.aim(V()); L.forEach((p, i) => { const sn = 1.25 + i * .24; this.mh.push({ p, t: 0, sn, g: sigilAl(G, sn + .2), m: fx.tele(p, 2.5, sn, TC.k) }); fx.bolt(e, V(p.x, .1, p.z), { w: .035, k: 5, c: K_YES, seg: 20, jag: .05, life: .28 }); }); G.audio.play('well', L[0], .6); this.rel(); }
          if (t > 2.3) { this.cd = this.d.cd * G.diff.cd * (.7 + R() * .8); this.go('gez'); } }
        else { // ışın: kıymıklar öne toplanır, göz dolunca hedefi izleyen ince ışın
          const f = _w.set(S(this.yaw), 0, C(this.yaw)), e = this.aim(V()).addScaledVector(f, .45 * this.s); kyK = ss(t, 0, .9) * (1 - ss(t, 3.3, 3.7)); don = 5;
          if (t < 1.15) { if (this.once('b')) { this.isle('m'); G.audio.play('beamCharge', this.pos); this.lp.set(Tp.x - tx / Math.max(l, .1) * 4.5, 0, Tp.z - tz / Math.max(l, .1) * 4.5); } em = 1.5 + 3 * t; fx.p(3, e.x + vr(1.4), e.y + vr(1.4), e.z + vr(1.4), 0, 0, 0, .3, .06, .01, 0, 0, K_YES); }
          else if (t < 3.5) { if (this.once('f')) this.bs = G.audio.play('beam', this.pos); em = 4.5; const d = V(Tp.x - this.lp.x, 0, Tp.z - this.lp.z), dl = d.length(); this.lp.addScaledVector(d.divideScalar(Math.max(dl, .01)), Math.min(dl, (3.3 + G.diff.dmg * 1.2) * dt)); const gd = N ? null : h.guard(e, this.lp, K_YES), en = gd || this.lp; this.ray.set(e, en, .17 * (1 + .15 * S(t * 60)), 1.6, { hit: gd ? 1.5 : 1.1 }); fx.light(en, LM, 120, .08, 14);
            if (gd && h.shT < .26 && this.once('rf')) { fx.bolt(gd, e, { w: .10, k: 10, seg: 32, jag: .06, life: .35, br: 2 }); fx.sparks(e, 40, 14, CYAN); fx.light(e, LC, 260, .3, 20); G.audio.play('parry'); G.ui.pop('IŞIN YANSIDI', e, 'c'); G.stat.parry++; h.storm = Math.min(100, h.storm + 18); this.hit(40, e, { kind: 'l', poise: 10 }); if (!this.dead) this.dusur(3.8); break; }
            if (!gd) { fx.sparks(this.lp, 3, 10, K_YES, { up: 4 }); if ((this.dz = (this.dz || 0) + dt) > .13) { this.dz = 0; fx.decal(this.lp.x, this.lp.z, .7, 3); } if (G.time > (this.lzh || 0) && Math.hypot(Tp.x - this.lp.x, Tp.z - this.lp.z) < 1.1 && (N || h.pos.y < 2.2)) { this.lzh = G.time + .9; N ? N.hasar?.(8 * G.diff.dmg, this) : h.hurt(9, this.pos, { src: this, c: K_YES }); } } }
          else { this.isinKes(); if (t > 3.9) { this.rel(); this.cd = this.d.cd * G.diff.cd * (.8 + R() * .8); this.go('gez'); } } }
        break; }
      case 'dus': { this.vel.set(0, 0, 0); this.dv += 24 * dt; this.pos.y -= this.dv * dt; this.rol += dt * 5.5; em = .3; kyK = -.4; const y0 = .62 * this.s; if (this.pos.y <= y0) { this.pos.y = y0; const p = V(this.pos.x, .1, this.pos.z), s = this.sT; fx.smoke(p, 10, 5, DUST, { size: 1.2 }); fx.debris(p, 6, 6, .14); fx.ring(p, 3, K_YES, .4); fx.decal(p.x, p.z, 1.4, 1); G.audio.play('impact', p, .8); G.cam.shake(.22); this.go('stun'); this.sT = s; } break; }
      case 'stun': { this.vel.set(0, 0, 0); em = .2 + (S(t * 31) > .2 && R() > .4 ? .5 : 0); kyK = -.4; don = 0; if (R() < dt * 7) { const p = this.aim(V()); fx.sparks(V(p.x + vr(.5), p.y + vr(.3), p.z + vr(.5)), 4, 5, K_YES); } if (t > this.sT) this.go('kalk'); break; }
      case 'kalk': { this.pos.y = damp(this.pos.y, this.hv, 2.4, dt); this.rol = damp(this.rol, Math.round(this.rol / 6.283) * 6.283, 4, dt); em = .5 + .5 * ss(t, 0, 1.1); kyK = -.4 * (1 - ss(t, 0, 1)); if (t > 1.2) { this.rol = 0; this.cd = Math.max(this.cd, .9); this.go('gez'); } break; }
      case 'dead': { if (this.once('d')) { const p = this.aim(V()); fx.boom(p, .55, K_YES); fx.debris(p, 9, 9, .2); fx.chips(p, 20, 11, [.09, .095, .11], { size: .1 }); G.audio.play('break', p, .9); G.cam.shake(.3); if (R() < .6) G.drop(p.clone(), 1 + (R() < .4 ? 1 : 0)); for (const m of [this.gv, this.hl, ...this.ky]) m.visible = false; } em = 3 * Math.max(0, 1 - t * 3); ug.uDis.value = cl(t * 2.2, 0, 1); if (t > .5) { this.free = true; this.g.visible = false; G.unlight(this.isik); } break; }
    }
    this.pos.addScaledVector(this.vel, dt); this.pos.addScaledVector(this.kv, dt); this.kv.multiplyScalar(Math.exp(-4 * dt)); if (this.alan && this.st !== 'dead') { const [x, z] = this.alanda(this.pos.x, this.pos.z); this.pos.x = x; this.pos.z = z; } if (don) this.yaw = wrap(this.yaw + cl(wrap(ang - this.yaw) * don, -3, 3) * dt);
    // görünüş: gövde hedefe bakar, halka döner, kıymıklar çevrede (kyK: -1 dağınık, 0 haç, 1 öne toplanmış)
    this.emS = damp(this.emS, em, 8, dt); this.kyK = damp(this.kyK, kyK, 5, dt); const K = this.kyK, g = this.g; g.position.copy(this.pos); g.rotation.set(this.st === 'stun' ? .5 : 0, this.yaw, this.rol, 'YXZ'); this.hlA += dt * (.8 + this.emS * 1.3); this.hl.rotation.set(PI / 2, this.hlA, 0); this.kyA += dt * (.45 + Math.max(K, 0) * 2.2);
    this.ky.forEach((m, i) => { const a = this.kyA + i * PI / 2, kp = Math.max(K, 0), rr = mix(1.02, .52, kp) + Math.max(-K, 0) * 1.3, d = _v.set(C(a) * (1 - kp * .85), S(a) * (1 - kp * .85), kp * 1.2 + .001).normalize(); m.position.set(C(a) * rr, S(a) * rr + (K < 0 ? S(a * 3 + i) * .2 * -K : 0), .5 * kp - .15 * Math.max(-K, 0) * C(i * 2.1)); m.quaternion.setFromUnitVectors(UP, d); });
    ug.uEm.value = .6 + 3.2 * this.emS; u.uEm.value = 1.5 + 3 * this.emS; this.parla(dt); ug.uHit.value.copy(u.uHit.value); this.isik.p.copy(this.pos); this.isik.k = 20 * this.emS * (this.st === 'dead' ? 0 : 1); if (!fx.lights.includes(this.isik) && !this.free) fx.lights.push(this.isik);
  }
}

// ================================================================ bağlantı: g09.js kaleGerek ile hazırlar, kaleSpawn ile doğurur (G.spawn da bu tür adlarını buraya yollar)
const SINIF = { sovalye: Sovalye, bekci: Sovalye, golge: Golge, rungoz: RunGoz };
export const KALE_TUR = Object.keys(SINIF), kaleMi = t => !!SINIF[t];
export function kaleKur(G) { if (G.klP) return; G.klP = []; const s0 = G.spawn; G.spawn = (t, x, z, o) => SINIF[t] ? kaleSpawn(G, t, x, z, o) : s0(t, x, z, o); }
// kaleSpawn(G, tur, x, z, { hp, s, del, ad, yer: [cx, cz, r] (uçanların ayrılmayacağı alan), olum(e), soz(k, e), d: {...} })
export function kaleSpawn(G, tur, x, z, o = {}) { kaleKur(G); const Sf = SINIF[tur]; if (!Sf) return G.spawn(tur, x, z, o); takim(G); if (x === undefined || x === null) { const p = G.spot(8, 14); x = p.x; z = p.z; } let e = G.klP.find(q => q.free && q.constructor === Sf && !G.foes.includes(q)); if (!e) { e = new Sf(G); G.klP.push(e); } e.spawn(tur, x, z, tur === 'bekci' ? { ...o, bekci: 1 } : o); G.foes.push(e); return e; }
// örgüler ve havuz önceden kurulur (karede bir iş): ilk dalgada takılma olmasın. Önce cadiGerek çağrılmış olmalı (muhafız bedeni)
export function* kaleGerek(G, L = ['sovalye', 'golge', 'rungoz'], n = 2) {
  kaleKur(G); takim(G); for (const k in KUR) { if (!GEO[k]) { geo(k, KUR[k]); yield () => true; } }
  for (const t of L) for (let i = G.klP.filter(e => e.constructor === SINIF[t]).length; i < n; i++) { const e = new SINIF[t](G); if (e.kur) { if (!G.cdA) break; e.kur('muhafiz'); } e.kill(); G.klP.push(e); yield () => true; }
}
