// Asgard sabahı, sofradaki gölge ve Kurt Geçidi (s01, s02, s09). Sözler js/senaryo.js'te, sahneyi js/diyalog.js çeker
import * as T from 'three';
import { V, S, C, R, vr, cl, mix, PI, B, U, H, Y, L_, A_, F_, ALTIN, ALTINL, PO, CYAN, EMB, DUST, LC, YER, DEV, run, compile, good, devler, devKoy, kur, uc, bitir, isinlan, kapat, temiz, ates, karart, sofraDuzen, uzay, tekli, karsi, yere, pesinden } from './kit.js';
// ================================================================= s01: ASGARD SABAHI
export function* sabah(G, s) {
  const h = G.hero, fx = G.fx, t112 = 112 / 64; let q = null; try {
    const O = yield* kur(G, s, { heimdall: [...YER.heimdall, 'otur'], tyr: [...YER.tyr, 'otur'], freya: [2.7, -36, -2.4, 'dur2'], loki: [-2.9, -15, 2.4, 'dur2'] }, 'Asgard uyanıyor'); if (!O) { s.cut(false); return; }
    const ys = G.world.w.yasam, SOF = V(0, 0, 6), ag = [...(ys?.o.agac || [])].filter(a => a[0] > 4).sort((a, b) => Math.hypot(a[0] - 13, a[1] + 46) - Math.hypot(b[0] - 13, b[1] + 46))[0] || [13, -46], AG = V(ag[0], 0, ag[1]); let is = 0;
    G.allies.hall.tick = dt => { O.bf.tick(dt); is -= dt; if (is < 0) { is = .12; fx.smoke(V(AG.x + vr(.4), 3 + R() * 2.4, AG.z + vr(.4)), 1, .5, [.10, .10, .11], { size: 1.3, life: 4.5, up: 1.5 }); if (R() < .35) fx.embers(V(AG.x, 2 + R() * 2, AG.z), 1, .5, EMB, { up: 1 }); } };
    h.show(true); h.pos.set(0, 0, -58); h.yaw = 0; h.gr = true; h.cc = 'look'; h.calm = true; h.duygu = 'huzur'; yield* compile(G);
    s.shot({ p: [V(-30, 17, -84), V(-18, 11, -66)], l: [V(6, 9, 50), V(3, 7, 50)], fov: [56, 48], d: 11, ease: 'lin', ap: 0 }); G.fade(0, .5); yield 1.6; if (!s.sk) { G.ui.chapter('Asgard', 'Çay soğumadan', 'Göğün en sakin sabahı'); G.audio.play('gong', null, .6); } yield 4.6;
    const K = s.sahne({ genis: { p: [V(-3.6, 1.15, -63), V(-2.6, 1.35, -62)], l: [V(.6, 1.9, -46), V(.3, 1.8, -46)], fov: [46, 41] } }); yield* s.oyna('s01', 'giris', K); s.bit(K); h.calm = false; h.duygu = null; s.cut(false, .9); G.ceil = 48; h.storm = 100;
    s.ipucu('[up] ile yürü, [look] ile bak, [dash] basılı tut: koş', 9); const b = tekli(), adim = () => `Kalan: ${Math.max(0, Math.round(Math.hypot(h.pos.x, h.pos.z - SOF.z - 0) * t112))} adım`, yol = () => { b('ilk', h.pos.z > -55.5 || Math.abs(h.pos.x) > 4, () => s.soz('s01', 'ilk_adim')); b('agac', h.pos.z > -50, () => s.soz('s01', 'yanik_agac')); };
    // Freya kapısında çelenklerle bekler
    yield* yere(G, s, V(1.2, 0, -37.4), 3.2, 'Çaya yetiş', adim, yol); s.cut(true); karsi(G, O.freya, 2.3); O.freya.look = V(h.pos.x, 1.7, h.pos.z); { const K = s.sahne({ kisi: { Freya: O.freya } }); yield* s.oyna('s01', 'freya', K); s.bit(K); } O.freya.set(PO.dur, .8); s.cut(false, .8);
    // Loki kestirme satar
    yield* yere(G, s, V(-1.2, 0, -16.6), 3.2, 'Çaya yetiş', adim); s.cut(true); karsi(G, O.loki, 2.2); { const K = s.sahne({ kisi: { Loki: O.loki } }); yield* s.oyna('s01', 'loki', K); yield* s.oyna('s01', 'loki_tac', K); s.bit(K); } s.cut(false, .8);
    const lk = O.loki, pes = pesinden(G, lk); let git = 0; const birak = dt => { if (git) return; pes(dt); if (Math.hypot(h.pos.x, h.pos.z - 6) < 15) { git = 1; const p = lk.pos.clone(); lk.vis = false; lk.v = 0; fx.burst(V(p.x, 1.1, p.z), 1.3, ALTIN, .4, .5); fx.sparks(V(p.x, 1.2, p.z), 16, 4, ALTIN); } };
    // kestirme: bahçelerin arkasından, altın halkaların içinden
    const YOL = [[-13, -10], [-16.5, 1], [-9, 10]].map(([x, z]) => { const p = V(x, 0, z); G.world.collide(p, 1.4); return p; }); s.ipucu('[dash] basılı tut: koş. [jump]: zıpla, havada bir daha [jump]: uç', 8); for (let i = 0; i < YOL.length; i++) { yield* yere(G, s, YOL[i], 3.6, 'Loki\'nin kestirmesi', adim, birak); G.audio.play('ready', null, .5); }
    yield* yere(G, s, V(-2.5, 0, 3.5), 3.4, 'Loki\'nin kestirmesi', adim, birak); lk.vis = false; s.obj(); G.ui.hint();
    s.cut(true); h.show(true); h.pos.set(-1.0, 0, 2.2); h.yaw = .24; h.gr = true; O.heimdall.look = O.tyr.look = V(-1, 1.7, 2.2); { const K = s.sahne({ kisi: { Heimdall: { a: O.heimdall, otur: 1 } }, genis: { p: [V(-3.4, 1.5, 8.6), V(-3.0, 1.55, 8.2)], l: [V(-1.0, 1.35, 1.4), V(-1.1, 1.3, 1.0)], fov: [46, 42] } }); yield* s.oyna('s01', 'varis', K); s.bit(K); } yield* kapat(G);
  } finally { if (q) q.el = null; temiz(G); }
}

// ================================================================= s02: ÇAY VE GÖLGE
export function* cay(G, s) {
  const h = G.hero, fx = G.fx, cu = G.cosmos.u, tl = G.tulip, gz = V(60, 96, 420), YL = V(96, 168, 380); let O = null; try {
    O = yield* kur(G, s, { heimdall: [...YER.heimdall, 'cay'], tyr: [...YER.tyr, 'cay'] }, 'Çay demleniyor'); if (!O) { h.show(true); h.pos.set(0, 0, 1); yield* isinlan(G, s); return yield* kapat(G); }
    const D = sofraDuzen(G, O, ['heimdall', 'tyr']), dv = devler(G, 5), hd = O.heimdall, ty = O.tyr, SF = G.world.w.yasam.sofra, BL = new T.Mesh(SF.f[0], SF.m); /* Loki'nin sahipsiz bardağı */ BL.position.set(-.60, .703, 5.94); BL.scale.setScalar(1.35); BL.castShadow = true; G.allies.hall.g.add(BL); let kr = 0, kh = 0, dk = 0, uz = 0, ut = 0, by = 0; const DUN = V(40, -12, 430);
    const UZ = [[-52, -44, 210, 2.6, 6.2], [104, -76, 300, 3.6, 8.5], [-128, -20, 330, 2.3, 8.5], [30, 74, 330, 3.1, 6], [188, 10, 400, 4.0, 10]];
    G.allies.hall.tick = dt => { D.tick(dt); O.bf.tick(dt); if (!uz && R() < dt * 1.6) fx.smoke(V(-.60, .80, 5.94), 1, .06, [.62, .60, .56], { size: .10, life: 1.4, up: .4, r: .02, h: .02 }); if (kh !== kr) { kr += Math.sign(kh - kr) * Math.min(Math.abs(kh - kr), dt / 4.2); karart(G, kr); }
      if (dv && !uz) { dk = Math.min(1, dk + (kh ? dt / 6.5 : 0)); if (dk > 0) devKoy(G, dv, dk, G.time); }
      // uzay: Ana Sentinel bir dünyanın üstünde açılır, ışını kabuğa iner, kıtalar kızarır
      if (uz) { const t = ut += dt; if (dv) UZ.forEach(([x, y, z, yw, bo], i) => dv.koy(i, x + S(t * .2 + i) * 2, y + t * .5, z, yw + t * .02, bo, .10 * S(t * .3 + i), .16 * S(i * 2.1) + t * .01)); cu.uCr.value = cl((t - 4.2) / 11, 0, .85); tl.to = cl((t - .8) / 2.6, 0, 1); tl.ch = cl((t - 2) / 3, 0, 1); if (!by) { const m = tl.mouth(V()), e = DUN.clone().addScaledVector(cu.uImp.value, 150), w = cl((t - 3.6) * 1.2, 0, 1); if (w > 0) fx.setBeam(m, e, 1.7, w); G.audio.loop('beam', w * .5); if (w > 0) G.cam.shake(.008); } } };
    D.otur(); h.bak = V(0, 1.3, 7.42); hd.look = ty.look = V(0, 1.4, 4.58); yield* compile(G); s.music('calm'); s.shot({ p: [V(-7.4, 3.4, -2.4), V(-4.2, 2.1, 1.4)], l: [V(1, 2.2, 14), V(0, 1.2, 6.4)], fov: [52, 44], d: 7, ease: 'lin', ap: .1 }); G.fade(0, .7); yield 3.6; h.duygu = 'huzur';
    const Th = { otur: 1, elDolu: 1 }, i0 = s.i, yildiz = (n = 1) => { for (let i = 0; i < n; i++) { const p = V(YL.x + vr(i ? 90 : 0), YL.y + vr(i ? 40 : 0), YL.z); G.after(i * .5, () => { if (s.sk || s.i !== i0) return; fx.glow(p, 7, [1.5, 1.6, 2.2], 1.5, 2); G.after(1.5, () => { if (s.i !== i0) return; fx.glow(p, 13, [1.8, 1.0, .5], .3, 2); G.audio.play('no', null, .35); }); }); } };
    const K = s.sahne({ kisi: { Heimdall: { a: hd, otur: 1, elDolu: 1 }, Tyr: { a: ty, otur: 1, elDolu: 1 }, Thor: Th }, nesne: { bos_sandalye: { p: [V(.44, 1.40, 5.34), V(.32, 1.33, 5.42)], l: V(-.72, .74, 5.95), fov: [40, 33], ap: .6 }, yildiz_soner: { p: [V(-.9, 1.55, 2.9), V(-.8, 1.6, 2.6)], l: YL.clone(), fov: [38, 31] }, uzay: () => ({ p: () => V(mix(-10, 8, cl(ut / 18, 0, 1)), mix(4, 13, cl(ut / 18, 0, 1)), mix(-24, 12, cl(ut / 18, 0, 1))), l: () => V(mix(16, 30, cl(ut / 18, 0, 1)), mix(8, -2, cl(ut / 18, 0, 1)), 340), fov: [48, 46], ap: 0 }) }, genis: K => K.an === 'golge' ? { p: [V(-2.3, 1.15, 2.3), V(-2.9, 1.1, 1.2)], l: [V(.6, 1.7, 9), V(7, 14, 40)], fov: [48, 58], ap: 0 } : K.an === 'isinlanma' ? { p: [V(-3.8, 1.2, -5.4), V(-3.4, 1.35, -4.8)], l: [V(0, 1.7, 1.4), V(0, 1.9, 1.6)], fov: [48, 44] } : null,
      on: {
        'yildiz_soner#0': () => { yildiz(1); s.music('none'); }, 'yildiz_soner#3': () => yildiz(4),
        'yildiz_soner#5': () => { D.kalk(); Th.otur = Th.elDolu = 0; h.pos.set(0, 0, 3.4); h.yaw = 0; h.gr = true; },
        'golge#0': function* () { kh = 1; D.sars = 1; G.audio.play('horn'); G.audio.play('rumble'); G.cam.shake(.5); hd.look = ty.look = gz; hd.duy('korku', .9); ty.duy('korku', .8); h.bak = gz; h.duygu = 'saskin'; s.shot({ p: [V(-2.3, 1.15, 2.3), V(-2.7, 1.1, 1.4)], l: [V(.6, 1.6, 9), V(6, 12, 34)], fov: [48, 56], d: 6, ease: 'io', ap: 0 }); let ek = .6; yield run(3.0, (t, dt) => { G.cam.shake(.015); ek -= dt; if (ek < 0) { ek = .9; const [x, z] = DEV[Math.floor(R() * 3)]; fx.bolt(V(x + vr(40), 330, z), V(x + vr(30), 120, z), { w: 1.0, k: 6, c: [2.6, .6, .2], seg: 60, jag: .09, br: 5, life: .35, sky: 1 }); G.audio.play('thunder', null, .5); } }); s.music('tense'); ty.at(2.6, 6, 0, PO.dur2); ty.look = gz; hd.at(-1.7, 8.4, 0, PO.dur3); hd.look = gz; D.sars = 0; Kk.Heimdall.o.otur = Kk.Heimdall.o.elDolu = Kk.Tyr.o.otur = Kk.Tyr.o.elDolu = 0; },
        'uzay#0': () => { s.sk || G.eng.G.uWhite.value.set(1, .5, .3, .9); uz = 1; ut = 0; if (dv) dv.m.userData.uz = 1; uzay(G, O, 1, { mode: 0, c: DUN, r: 150, gr: [2.9, .62, .12] }); cu.uImp.value.set(-.35, .25, -.9).normalize(); tl.show(V(-30, 96, 238), V(DUN.x - 40, DUN.y + 40, DUN.z - 120)); G.audio.play('well'); },
        'uzay#3': () => { G.audio.play('horn', null, .7); },
        'uzay_sonu#0': () => { by = 1; uz = 0; fx.setBeam(V(), V(0, 1, 0), 1, 0); G.audio.loop('beam', 0); tl.hide(); uzay(G, O, 0); dk = 1; kr = kh = 1; karart(G, 1); D.kalk(); hd.at(-1.7, -.2, 1.0, PO.dur3); ty.at(1.8, -.1, -1.0, PO.dur2); h.show(true); h.pos.set(0, 0, 1.2); h.yaw = PI; h.gr = true; h.cc = 'look'; },
        'telas#4': () => { ty.duy('sefkat', .9); },
        'isinlanma#0': () => { ty.at(3.6, 2.6, -1.9, PO.dur2); hd.at(-3.7, 2.4, 1.9, PO.ac); hd.look = ty.look = V(0, 6, 1.2); }, 'isinlanma#1': () => O.bf.ac(h.pos),
      } }), Kk = K.kisi;
    for (const an of ['sofra', 'bos_sandalye', 'ters_sandalye', 'oda', 'aci_cay', 'el', 'av', 'yildiz_soner', 'golge', 'uzay', 'uzay_sonu', 'telas', 'isinlanma']) yield* s.oyna('s02', an, K);
    if (by === 0 && uz) { uz = 0; uzay(G, O, 0); } h.show(true); h.pos.set(0, 0, 1.2); s.bit(K); yield* isinlan(G, s);
    // sofrada üç boş sandalye
    h.show(false); h.pos.set(0, 90, 0); hd.at(-3.4, 3.2, -2.6, PO.dur3); hd.look = V(8, 30, 90); ty.at(1.9, 4.0, -.6, PO.dur); ty.look = V(-3.4, 1.6, 3.2); s.shot({ p: [V(4.8, 1.7, 1.2), V(4.2, 1.6, 1.5)], l: [V(-.6, 1.0, 6), V(-.8, 1.1, 5.6)], fov: [42, 38], d: 9, ease: 'lin', ap: .2 }); s.music('none'); G.fade(0, .8); yield 1.6; { const K = s.sahne({ thor: false, kisi: { Tyr: ty, Heimdall: hd } }); yield* s.oyna('s02', 'bos_sofra', K); s.bit(K); } yield* kapat(G);
  } finally { fx.setBeam(V(), V(0, 1, 0), 1, 0); G.audio.loop('beam', 0); if (tl.g.visible) tl.hide(); if (G.cosmos.on && O) uzay(G, O, 0); temiz(G); }
}

// ================================================================= s09: KURT GEÇİDİ
const OCAK = V(-63.8, 0, 32.4), YATAK = V(-52, 0, 47);
export function* kurt(G, s) {
  const h = G.hero, fx = G.fx; try {
    const O = yield* kur(G, s, { asena: [-52, 26, 2.6, 'dur'], loki: [-62, 30.2, 2.2, 'dur2'] }, 'Kuzeyde bir ateş yanıyor'); if (!O) { s.cut(false); return; }
    const a1 = ates(G, OCAK), a2 = ates(G, V(68.4, 0, 76.6)); let ot = 0; G.allies.hall.tick = dt => { a1(dt); a2(dt); O.bf.tick(dt); ot -= dt; if (ot < 0) { ot = .5; fx.smoke(V(-49, .6, 20), 1, .6, [.09, .09, .10], { size: 2.4, life: 5, up: 1.6 }); } };
    // köye iniş: ahırın çatısında yarım gemi
    h.show(false); h.pos.set(-46, 90, 12); yield* compile(G); s.shot({ p: [V(8, 13, -24), V(-6, 9, -10)], l: [V(-52, 5, 34), V(-56, 4, 36)], fov: [54, 46], d: 10, ease: 'lin' }); s.music('calm'); G.fade(0, .6); yield 1.4; if (!s.sk) { G.ui.chapter('İkinci bölüm', 'Kurt Geçidi', 'On dokuz ocak hâlâ yanıyor'); G.audio.play('gong', null, .7); } yield 4.2; const q = V(-46, 0, 12); s.shot({ p: [V(-41, .9, 7), V(-41.6, 1.1, 8)], l: (k, t) => V(-46, t < 1.1 ? 16 - t * 13 : 1.1, 12), fov: [54, 46], d: 4, ease: 'lin' }); yield* s.descend(q, -.4); yield 1.0; s.pose('look'); s.cut(false, .8); G.ceil = 48;
    yield* yere(G, s, V(-50.8, 0, 23.8), 4.2, 'Köye gir', 'Kapıda biri bekliyor'); s.cut(true); karsi(G, O.asena, 2.4); { const K = s.sahne({ kisi: { Asena: O.asena } }); yield* s.oyna('s09', 'giris', K); s.bit(K); } O.asena.look = null; s.cut(false, .8);
    // odun taşı: köy seni işe koşar, Loki ocağın başında
    { const OD = [[-46, 33], [-70, 24], [-58, 41]].map(([x, z]) => { const p = V(x, 0, z); G.world.collide(p, 1.2); return p; }); let n = 0, z = 0; s.ipucu('Odunları topla, ocağın başına götür', 7); yield dt => { z -= dt; const L = OD.filter(p => !p.g); if (z < 0) { z = .9; for (const p of L) fx.ring(p, 1.5, ALTIN, 1.0); } for (const p of L) { if (R() < .1) fx.p(3, p.x + vr(.5), .3 + R(), p.z + vr(.5), 0, .5, 0, .8, .04, .01, 0, 0, ALTIN); if (Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 2.1 && h.pos.y < 2) { p.g = 1; n++; G.audio.play('pick'); fx.burst(V(p.x, .6, p.z), 1.1, ALTIN, .35, .4); } } G.goal = L[0] ? L.map(p => p).sort((a, b) => a.distanceTo(h.pos) - b.distanceTo(h.pos))[0].clone().setY(1.6) : null; s.obj('Odun taşı', `Odun: ${n}/3`); return n >= 3; }; G.goal = null; }
    yield* yere(G, s, V(-60.6, 0, 31.6), 3.4, 'Ocağa dön', 'Çorbanın başında tanıdık biri var'); fx.embers(OCAK, 14, 1.4, EMB, { up: 5 }); s.cut(true); O.loki.at(-61.6, 30.4, 1.4, PO.dur2); karsi(G, O.loki, 2.2, 1.2); O.asena.at(-59.4, 33.6, -2.2, PO.dur); { const K = s.sahne({ kisi: { Loki: O.loki, Asena: O.asena } }); yield* s.oyna('s09', 'loki', K); s.bit(K); }
    // ateş başı
    G.fade(1, 2); yield () => G.fd > .98; O.loki.vis = false; O.asena.at(-65.4, 34.4, 2.35, PO.dur); h.pos.set(-62.2, 0, 30.6); h.yaw = -.75; G.world.collide(h.pos, .5); O.asena.yaw = Math.atan2(h.pos.x - O.asena.pos.x, h.pos.z - O.asena.pos.z); h.yaw = O.asena.yaw + PI; G.fade(0, 1); { const K = s.sahne({ kisi: { Asena: O.asena }, genis: { p: [V(-58.6, 1.5, 36.4), V(-59.2, 1.45, 35.8)], l: V(-64, 1.0, 32.4), fov: [46, 41] } }); s.music('none'); yield* s.oyna('s09', 'ates', K);
      // açık kapı, boş yatak
      const kp = V(-50, 1.2, 44); K.nesne.kapi = { p: [V(-55.5, 1.5, 39.5), V(-54.6, 1.5, 40.4)], l: kp, fov: [40, 34] }; K.genis = { p: [V(-66.6, 1.4, 27.4), V(-67.2, 1.5, 26.6)], l: [V(-58, 2.4, 44), V(-56, 3.0, 50)], fov: [50, 56] }; K.on['kapi#0'] = () => { G.audio.play('whoosh', kp, .6); for (let i = 0; i < 10; i++) fx.smoke(V(kp.x + vr(3), .4, kp.z + vr(3)), 1, 1.2, [.42, .44, .50], { size: 3, life: 6, up: .3 }); s.music('tense'); }; yield* s.oyna('s09', 'kapi', K); s.bit(K); }
    G.stat.score += 200; yield* bitir(G, s, 'OCAĞIN SICAKLIĞI'); yield* kapat(G); s.cut(false); G.fade(1, 3); G.fd = 1;
  } finally { temiz(G); }
}
