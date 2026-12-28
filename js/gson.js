// SONLAR (senaryo: tools/senaryo2/son.json, sahneler `iyi` ve `kotu`; denetim maddeleri SON-İYİ-…, SON-KÖTÜ-…). Bütün sözler senaryodan okunur.
// iyiSon(G, s): Görev 10 "VİKTOR YENİLMİŞTİR." yazısından sonra çağırır (ardından G.victory() ve bekleme g10'dadır). Sırayla:
//   kurtulus  taht salonu (13): kale çöker, Thor Odin Force'u dizginler, gökte pencereler → bir evrende yıldızlar yeniden parlar (gökada) →
//             bir başkasında kararan gök aydınlanır (Midgard, 7) → Dünya 617 (8): gemiler durur, mühürler parçalanır, silme dalgası söner,
//             gökteki yarıklar altın ışıkla kapanır
//   dunyalar  yaraları kapanan bir dünya → 617'nin aydınlanan göğü → başka gezegenler
//   donus     taht salonu: Thor son kez bakar, Mjölnir'i kaldırır, Bifröst
//   asgard, cay (6): karşılama (10 söz), fincan (3 söz) → kapanis: dördü sofrada, kamera Asgard'dan uzaklaşır, "THE END" → jenerik
//   o.bas = 'asgard' yalnız sınama içindir (Asgard sahnesinden başlar).
// kotuSon(G, s): main.js, G.kotuSon açıkken (son dövüşün 2. ve 3. aşaması) ölünce çağırır; dönünce yenilgi ekranı gelir, "Tekrar dene" kalınan
//   aşamadan sürdürür; bir oturumda birçok kez oynayabilir. Sırayla:
//   olum          taht salonu: kotuVurus (2 söz, son darbe), Mjölnir açılan elden yere düşer, karanlık
//   asgard_cokus  Asgard (6), ayin alanı: geçidin ışığı söner (3 söz), Loki'nin büyüsü kesilir, gökten Sentinel gemileri iner, üçü yakalanır
//   evren_sonu    Sentinel orduları caddede yürür → evrenler haritasında dünyalar birer birer söner → evrenSonu (dünya parçalanır, gökada kararır)
//   viktorun_dunyasi  throneEnd: "VİKTOR'UN DÜNYASI", taht salonu, beş söz, "VİKTOR KAZANDI" / "THE END"
// İkisi de atlanabilir; kurdukları her şeyi finally'de kaldırır, haritaların (617, taht salonu, Asgard ekleri) hâlini eski değerine döndürür.
// kotuSon çağrıldığında g10'un finally'si çalışmıştır (çatı her şeyi kaldırmıştır): sahne burada baştan kurulur.
import * as T from 'three';
import { kotuVurus, evrenSonu, throneEnd } from './ending.js'; import { MAGE, LM, CYAN, LC, DUST } from './fx.js'; import { GOREV } from './senaryo.js'; import { HARITA } from './setler.js';
import { V, S, C, R, vr, mix, ss, PI, PO, run, compile, kap, karart, sofraDuzen, YER, Bifrost, devler, yikik } from './kit.js';
import { jenerik, bifrost } from './gortak.js';
const white = (G, r, g, b, k) => G.eng.G.uWhite.value.set(r, g, b, k), set = G => G.world.w.set || {}, ek = G => G.world.w.ek || {};
const RENK = [[2.6, 1.4, .4], [.5, 1.2, 2.6], [.5, 2.4, 1.0], [2.3, .6, 1.9], [2.4, 2.1, 1.2], [.6, 2.2, 2.4]];
const vBirak = b => { b.pl = null; b.cineF = null; b.cineP = null; b.cbd = undefined; b.cineTurn = 3; b.sgK = b.rkK = undefined; b.look = null; b.sunK = 0; b.otr = 0; };
const harita = function* (G, id) { G.fd = 1; G.fade(1, 9); G.fx.clear(); if (G.cosmos.on) G.cosmos.hide(); if (G.world.i !== HARITA[id]) G.arena(HARITA[id]); yield* compile(G); };
// gökte başka gerçekliklerin ışıkları: renkli parıltılar ve uzak çakımlar
const isiklar = (G, dt, k, c0 = V(0, 0, 0), uz = 0) => { const fx = G.fx; if (R() < dt * 26 * k) { const a = R() * 6.28, r = 30 + R() * 90, c = RENK[Math.floor(R() * RENK.length)]; fx.glow(V(c0.x + S(a) * r, 34 + R() * 60, c0.z + C(a) * r), 3 + R() * 6, c, 1.6 + R(), 1.2); } if (R() < dt * 2.4 * k) { const a = R() * 6.28; G.sky.flash?.(V(S(a), .5 + R() * .5, C(a)).normalize(), .9, RENK[Math.floor(R() * RENK.length)]); }
  /* uzaklarda, göğün derininde tek tek yanan evren ışıkları */ if (uz && R() < dt * 10 * uz) { const a = R() * 6.28, r = 300 + R() * 560, c = RENK[Math.floor(R() * RENK.length)]; fx.glow(V(c0.x + S(a) * r, 110 + R() * 330, c0.z + C(a) * r), 14 + R() * 30, c, 4 + R() * 3.5, 1.5); } };

// ================================================================= İYİ SON — ÇOKLU EVRENİN KURTULUŞU
export function* iyiSon(G, s, o = {}) {
  const h = G.hero, fx = G.fx, au = G.audio, co = G.cosmos, cu = co.u, SG = [], GM = [], AS = o?.bas === 'asgard'; let tk = null, bf = null, Z13 = null, Z8 = null;
  if (s.inC) s.cut(false, 0); s.again = false; s.cut(true); s.st = .01; s.music('m_iyi'); G.ui.boss(null); G.kotuSon = false; G.don?.('cancel'); G.ui.hint(); /* dövüşten kalan bildirim ya da ipucu sahnenin üstünde kalmasın */
  for (const f of [...G.foes]) f.kill?.(); G.foes = []; if (G.boss && !G.boss.free) G.boss.kill(); G.shots.clear(); G.pulses.clear(); G.lock = null; G.haunt = dt => tk?.(dt);
  const sgSil = () => { for (const m of SG.splice(0)) { m.m.visible = false; fx.s.remove(m.m); m.m.geometry.dispose(); m.m.material.dispose(); const i = fx.sigils.indexOf(m); if (i >= 0) fx.sigils.splice(i, 1); } };
  try {
    const HP = V(0, 0, 2), LP = V(0, 0, -3.4);
    if (!AS) {
    if (G.world.i !== HARITA.taht) yield* harita(G, 'taht');
    let Z = Z13 = set(G), N = Z.N || {}, TP = N.taht || V(0, 1.44, 34), ck = 0; Z.parcala?.(0);
    // ---- kurtulus: Viktor'un kalesi çökmeye başlar; Thor Odin Force'un enerjisini kontrol etmeye çalışır
    h.show(true); h.setOdin(1); h.pos.copy(HP); h.yaw = PI; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.go('cine'); h.cc = 'odin2'; h.cbd = .8; h.arcF = 1; h.duygu = 'haykir'; h.cineF = fr => { if (h.t > 2.6) h.t = 2.6; fr[9] = Math.max(fr[9], -.05); fr[12] = Math.max(fr[12], .04); }; if (!s.sk) { au.play('rumble'); au.play('rise', null, .6); }
    tk = dt => { ck = Math.min(.6, ck + dt * .15); Z.cok?.(ck); Z.sars?.(.5 + .3 * S(G.time * 7)); G.cam.shake(.012); if (R() < dt * 12) fx.debris(V(HP.x + vr(22), 9 + R() * 9, HP.z + vr(22)), 1, 2, .3 + R() * .6, 0, { up: -1 }); if (R() < dt * 7) fx.smoke(V(HP.x + vr(24), .2, HP.z + vr(24)), 2, 3, DUST, { size: 2.4, life: 2.2 });
      if (h.arcF && R() < dt * 16) { const p = h.arcP?.() || h.pos.clone().setY(1.2), a = R() * 6.28, r = 3 + R() * 9; fx.bolt(p, V(h.pos.x + S(a) * r, R() * 5, h.pos.z + C(a) * r), { w: .02 + R() * .03, k: 6, seg: 40, jag: .16, br: 3, life: .16 }); } };
    s.shot({ p: k => { const a = 2.4 + k * 1.3, r = 7.5 - k * 2; return V(HP.x + S(a) * r, .7 + k * 1.1, HP.z + C(a) * r); }, l: [V(0, 1.3, HP.z), V(0, 1.6, HP.z)], fov: [50, 46], d: 4.4, ease: 'lin', hand: 1.6 }); G.fade(0, .8); yield 4.2;
    // dizginler: altın halka salonu geçer
    h.duygu = 'azim'; h.arcF = 0; if (!s.sk) { fx.ring(HP, 46, CYAN, 1.6); fx.ring(HP, 24, CYAN, 1); fx.shock(V(HP.x, 1.2, HP.z), 1.6); au.play('kutsal', null, .9); white(G, 1, .86, .5, .12); }
    s.shot({ p: () => h.rig.world('head', V(.5, -.05, 1.25)), l: () => h.rig.world('head', V(0, .04, 0)), fov: [32, 28], d: 3, hand: .6, ap: .6 }); yield 2.4;
    // gökyüzünde farklı gerçekliklere açılan yüzlerce pencere belirir
    { let pk = 0; const t0 = tk; tk = dt => { t0(dt); pk = Math.min(1, pk + dt * .22); Z.pencere?.(pk); isiklar(G, dt, .4 + pk, HP); }; }
    h.cc = 'look'; h.cineF = null; h.cbd = .8; h.yaw = 0; h.bak = V(0, 40, HP.z + 30); s.shot({ p: [V(1.9, .5, HP.z - 3.6), V(1.5, .45, HP.z - 3.0)], l: [V(0, 9, HP.z + 14), V(0, 22, HP.z + 26)], fov: [58, 66], d: 5.5, ease: 'lin' }); yield 5.2;
    tk = null; h.bak = null; h.duygu = null;
    // ---- pencerelerin ardı. Bir evrende yıldızlar yeniden parlar
    fx.clear(); h.show(false); co.show({ mode: 1, c: V(0, 0, 460), r: 210, dark: 1.05 }); cu.uWave.value = 1.9; if (!s.sk) { white(G, 1, .95, .8, .9); au.play('kutsal', null, .7); }
    s.shot({ p: [V(30, 210, 20), V(0, 130, -60)], l: [V(0, -20, 460), V(0, 0, 460)], fov: [58, 52], d: 6.5, ease: 'lin', ap: 0 }); G.fade(0, 2);
    yield run(6, t => { cu.uDark.value = 1.05 * (1 - ss(t, .8, 5)); cu.uWave.value = .001 + 1.9 * (1 - ss(t, .4, 5.4)); });
    // ---- bir başkasında kararan gökyüzü aydınlanır (yıkık Midgard'ın üstündeki karanlık açılır)
    yield* harita(G, 'sehir'); Z = set(G); { const q = Z.N?.bakis || V(0, 0, -80); h.show(false); h.pos.set(q.x, 0, q.z - 12); karart(G, 1); yield* compile(G); if (!s.sk) white(G, 1, .95, .8, .5);
      s.shot({ p: [V(q.x - 2, 3.4, q.z - 3), V(q.x + 1, 4.8, q.z + 5)], l: [V(q.x + 4, 18, q.z + 90), V(q.x + 2, 40, q.z + 120)], fov: [54, 62], d: 6, ease: 'lin' }); G.fade(0, 1.4);
      yield run(5.2, (t, dt) => { const k = ss(t, .5, 4.6); karart(G, 1 - k); isiklar(G, dt, .35 * k, V(q.x, 0, q.z + 80), .6 * k); }); G.fade(1, 2.4); yield .5; karart(G, 0); }
    // ---- Dünya 617 (silinmekte olan dünya): Sentinel gemileri hareketsiz kalır, büyülü mühürler parçalanır, yok etme sistemi tamamen durur
    yield* harita(G, 'sehir617'); Z = Z8 = set(G); { const q = Z.N?.inis || V(0, 0, -64), hl = kap(G); h.show(false); h.pos.set(q.x, 0, q.z - 30); karart(G, .95); Z.yarik?.(1.5); Z.dalga?.(1);
      for (const g of Z.gemiler || []) GM.push([g, g.position.clone(), g.rotation.clone()]);
      yikik(G, [[q.x - 7, q.z + 12, .6, 1.25, .3], [q.x + 9, q.z + 17, -1.2, 1.4, -.4], [q.x + 2, q.z + 26, 2.4, 1.2, .2], [q.x - 13, q.z + 30, 1.4, 1.5, .5]]);
      const QF = new T.Quaternion().setFromEuler(new T.Euler(-.9, PI, 0)), SP = [V(q.x - 26, 46, q.z + 70), V(q.x + 6, 58, q.z + 86), V(q.x + 34, 44, q.z + 64)]; for (const p of SP) { const m = fx.sigil(MAGE); m.set(p, QF, 9, .9); SG.push(m); } yield* compile(G);
      // gemiler: ilerleyişleri kesilir, gökte asılı kalırlar
      { const gem = (Z.gemiler || []).slice(3, 5), yon = gem.map(g => V(S(g.rotation.y), 0, C(g.rotation.y))); let dn = 0; if (!s.sk) au.play('rumble');
        s.shot({ p: [V(-36, 90, -100), V(-33, 93, -108)], l: [V(60, 190, -380), V(30, 200, -350)], fov: [58, 52], d: 5, ease: 'lin', ap: 0 }); G.fade(0, 1.4);
        yield run(4.6, (t, dt) => { const v = 26 * (1 - ss(t, .6, 3)); gem.forEach((g, i) => { g.position.addScaledVector(yon[i], v * dt); if (t > 3) { g.rotation.z = (i ? -.05 : .06) * ss(t, 3, 4.6); g.position.y -= 2.2 * dt; } }); SG.forEach((m, i) => m.set(SP[i], QF, 9 + .6 * S(t * 9 + i), .9)); if (t > 3 && !dn) { dn = 1; au.play('down', null, .7); } }); }
      // mühürler birer birer parçalanır
      { let kr = 0; s.shot({ p: [V(q.x + 5, 1.4, q.z + 4), V(q.x + 4, 1.9, q.z + 7)], l: [V(q.x + 4, 40, q.z + 70), V(q.x + 4, 48, q.z + 76)], fov: [58, 62], d: 4.8, ease: 'lin' });
        yield run(4.5, (t, dt) => { SG.forEach((m, i) => { if (i >= kr) m.set(SP[i], QF, 9 + .6 * S(t * 9 + i), .9); }); if (kr < 3 && t > 1.3 + kr * .95) { const p = SP[kr], m = SG[kr]; kr++; m.set(p, QF, 9, 0); fx.burst(p, 12, MAGE, .7, 1.3); fx.sparks(p, 60, 22, MAGE); fx.light(p, LM, 1400, .5, 120); au.play('break', null, .8); G.cam.shake(.3); } }); sgSil(); }
      // güney ufkundaki silme dalgası titrer ve söner
      { let dn = 0; s.shot({ p: [V(-30, 92, -110), V(-30, 96, -124)], l: [V(0, 180, -700), V(0, 230, -700)], fov: [60, 54], d: 4.4, ease: 'lin', ap: 0 });
        yield run(4, (t, dt) => { Z.dalga?.((1 - ss(t, .8, 3.4)) * (.8 + .2 * S(t * 31))); if (t > .8 && !dn) { dn = 1; au.play('down', null, .8); } if (t > 3.3 && dn < 2) { dn = 2; au.play('vanish', null, .8); } }); Z.dalga?.(0); }
      // Odin Force gerçekliklerin birbirinden kopmasını engeller: gökteki yarıklar altın ışıkla kapanır, denge yeniden kurulur
      if (!s.sk) { white(G, 1, .86, .5, .45); au.play('kutsal', null, .9); au.play('thunder', null, .5); }
      s.shot({ p: [V(-61, 96, -143), V(-52, 90, -128)], l: [V(-30, 240, 520), V(0, 300, 560)], fov: [62, 56], d: 5, ease: 'lin', ap: 0 });
      yield run(4.6, (t, dt) => { const k = ss(t, .5, 4); Z.yarik?.(1.5 * (1 - k)); karart(G, .95 - .25 * k); if (R() < dt * 5) G.sky.flash?.(V(-.3 + vr(.4), .62, .72 + vr(.3)).normalize(), 1.2, [2.6, 1.9, .6]); if (R() < dt * 14) fx.glow(V(vr(260), 260 + R() * 160, 380 + R() * 240), 14 + R() * 22, [2.6, 1.9, .6], 1.2 + R(), 1.3); });
      Z.yarik?.(0);
      // ---- dunyalar: farklı dünyalardan görüntüler geçer (yaraları kapanan bir dünya)
      G.fade(1, 2.4); yield .5; hl.g.visible = false; fx.clear(); co.show({ mode: 0, c: V(60, -20, 430), r: 150, gr: [2.2, 1.5, .5] }); cu.uImp.value.set(.25, .55, -.8).normalize(); cu.uCr.value = .9;
      s.shot({ p: [V(-150, 70, -40), V(-60, 40, 60)], l: [V(60, -20, 430), V(56, -16, 430)], fov: [52, 42], d: 5, ease: 'lin', ap: 0 }); G.fade(0, 1.6); yield run(4.4, t => { cu.uCr.value = .9 * (1 - ss(t, .3, 3.8)); });
      // kamera bir zamanlar yok edilmekte olan alternatif Dünya'ya döner: gökyüzü aydınlanmaktadır
      G.fade(1, 2.4); yield .5; co.hide(); hl.g.visible = true; karart(G, .7);
      s.shot({ p: [V(-45, 78, -115), V(-36, 68, -98)], l: [V(10, 200, 420), V(20, 290, 520)], fov: [58, 54], d: 7, ease: 'lin', ap: 0 }); G.fade(0, 1.4);
      yield run(6.4, (t, dt) => { const k = ss(t, .6, 5.6); karart(G, .7 * (1 - k)); isiklar(G, dt, .3 * k, V(q.x, 0, q.z + 110), .8 * k); });
      karart(G, 0); G.fade(1, 2); yield .6; G.allies.clear(); }
    // ardından başka gezegenler: hayat yeniden devam eder
    G.fd = 1; fx.clear(); co.show({ mode: 0, c: V(-90, 30, 520), r: 115, gr: [.5, 1.3, 2.6] }); s.shot({ p: [V(40, 10, -20), V(10, 20, 60)], l: V(-90, 30, 520), fov: [44, 38], d: 5, ease: 'lin', ap: 0 }); G.fade(0, 1.4); yield 4.2;
    co.show({ mode: 0, c: V(120, 40, 380), r: 90, gr: [2.2, 1.3, .4] }); s.shot({ p: [V(-30, 0, 0), V(-10, 14, 50)], l: V(120, 40, 380), fov: [46, 40], d: 5, ease: 'lin', ap: 0 }); yield 3.6; G.fade(1, 1.2); yield 1.3;
    // ---- donus: Thor son kez kaleye bakar; Mjölnir'i kaldırır; Bifrost açılır
    yield* harita(G, 'taht'); Z = set(G); N = Z.N || {}; TP = N.taht || TP; Z.cok?.(.6); Z.pencere?.(1); ck = .6;
    h.show(true); h.pos.copy(HP); h.yaw = 0; h.gr = true; h.go('cine'); h.cc = 'look'; h.cbd = .01; h.duygu = 'yorgun'; h.sakin = true; h.bak = V(TP.x, TP.y + 3, TP.z);
    tk = dt => { ck = Math.min(1, ck + dt * .05); Z.cok?.(ck); Z.sars?.(.6); G.cam.shake(.014); if (R() < dt * 9) fx.debris(V(HP.x + vr(24), 9 + R() * 9, HP.z + 6 + vr(24)), 1, 2, .3 + R() * .6, 0, { up: -1 }); if (R() < dt * 6) fx.smoke(V(HP.x + vr(24), .2, HP.z + 8 + vr(24)), 2, 3, DUST, { size: 2.6, life: 2.4 }); isiklar(G, dt, .8, HP); };
    s.shot({ p: [V(.9, 1.5, HP.z + 2.6), V(.7, 1.55, HP.z + 2.2)], l: () => h.rig.world('head'), fov: [36, 32], d: 3.4, ap: .5 }); G.fade(0, 1.2); yield 3;
    s.shot({ p: [V(-2.4, 1.1, HP.z - 4.2), V(-2.0, 1.4, HP.z - 3.2)], l: [V(0, TP.y + 3, TP.z), V(0, TP.y + 5, TP.z)], fov: [50, 46], d: 3.6, ease: 'lin' }); yield 3.2;
    h.bak = null; h.cc = 'call'; h.go('cine'); h.cbd = .4; h.cineF = fr => { if (h.t > .95) h.t = .95; fr[9] = Math.max(fr[9], -.05); fr[12] = Math.max(fr[12], .04); }; s.shot({ p: [V(1.6, .6, HP.z + 3.2), V(1.4, .5, HP.z + 3.0)], l: [V(0, 1.6, HP.z), V(0, 2.1, HP.z)], fov: [48, 52], d: 2.2 }); if (!s.sk) au.play('thunder', null, .6);
    yield run(1.8, (t, dt) => { const m = h.maceTip(); if (t > .5 && R() < dt * 24) fx.bolt(m, V(m.x + vr(3), 95, m.z + vr(3)), { w: .05 + R() * .08, k: 8, seg: 90, jag: .05, br: 5, life: .3, sky: 1 }); if (t > .5) fx.light(m, LC, 300, .06, 40); });
    h.cineF = null; tk = null;
    yield* bifrost(G, s, 'kiyi', { p: LP, yaw: 0, inis: false, bekle: .8 });
    } else yield* harita(G, 'kiyi');
    // ---- asgard: ASGARD – SON SAHNE. Thor Asgard'a geri döner; Loki, Heimdall ve Tyr onu karşılar
    G.fd = 1; G.fade(1, 9); ek(G).kusatma?.(0); karart(G, 0); h.setOdin(0); h.sakin = false; h.show(false); const hl = kap(G), O = {}; let D = null;
    if (G.A2) { for (const [k, x, z] of [['loki', -1.7, .5], ['heimdall', 0, 1.3], ['tyr', 1.8, .6]]) { O[k] = G.allies.add(k); O[k].at(x, z, PI, PO.bak); O[k].hi(true); O[k].look = V(LP.x, 14, LP.z); } if (G.world.w.yasam?.sofra) { D = sofraDuzen(G, O, ['heimdall', 'tyr', 'loki']); D.kalk(); } }
    bf = new Bifrost(G); hl.own.push(bf); hl.tick = dt => { D?.tick(dt); bf.tick(dt); tk?.(dt); }; yield* compile(G);
    h.show(true); h.pos.set(LP.x, 16, LP.z); h.yaw = 0; h.gr = false; h.go('cine'); h.cc = 'hover'; h.cbd = .01; h.duygu = 'yorgun'; G.ceil = 60; bf.ac(LP);
    s.shot({ p: [V(2.9, 1.5, 4.4), V(2.3, 1.45, 3.8)], l: (k, t) => V(LP.x, Math.max(1.5, h.pos.y + .8), LP.z), fov: [46, 42], d: 4.4, ease: 'lin' }); G.fade(0, 1.2);
    yield run(3.4, t => { h.pos.y = 16 * (1 - ss(t, 0, 3.2)); h.gr = false; for (const k in O) O[k].look = V(LP.x, h.pos.y + 1.6, LP.z); });
    h.pos.set(LP.x, 0, LP.z); h.gr = true; h.cc = 'look'; h.cbd = .6; G.ceil = 32; bf.kapa(); for (const k in O) { O[k].set(PO.dur, .9); O[k].look = V(LP.x, 1.7, LP.z); O[k].duy?.('sevinc', .7); } yield 1.2;
    { const cup = V(.18, .76, 5.48), K = s.sahne({ kisi: { Loki: O.loki, Heimdall: O.heimdall, Tyr: O.tyr }, genis: { p: [V(-5.2, 1.5, -2.2), V(-4.6, 1.6, -1.6)], l: V(.2, 1.4, -.6), fov: [44, 40] }, nesne: { cay: { p: [V(-1.0, 1.25, 4.1), V(-.75, 1.15, 4.4)], l: cup, fov: [34, 30], ap: .7 } }, on: {
        // Thor Loki'ye bakar
        'asgard#6': function* () { if (O.loki) h.bak = O.loki.rig.world('head'); yield .5; },
        // bir süre sessizlik olur
        'asgard#7': function* () { s.shot({ p: [V(4.6, 1.3, -4.4), V(4.9, 1.4, -5)], l: V(0, 1.4, -.8), fov: [42, 44], d: 3 }); yield 1.8; },
        // Loki masanın üzerindeki çay fincanını gösterir
        'cay#0': () => { if (O.loki) O.loki.look = cup; },
        'cay#1': () => { if (O.loki) O.loki.look = V(LP.x, 1.7, LP.z); } } });
      if (!O.loki) for (const k of ['Loki', 'Heimdall', 'Tyr']) delete K.kisi[k];
      yield* s.oyna('iyi', 'asgard', K); yield* s.oyna('iyi', 'cay', K); s.bit(K); }
    // ---- kapanis: dört kişi sofrada; kamera yavaşça Asgard'dan uzaklaşır, uzaklarda farklı evrenlerin ışıkları yeniden parlar
    G.fade(1, 1.4); yield 1.5; h.bak = null; h.duygu = 'gulus';
    if (D) { for (const k in O) { O[k].at(...YER[k], PO.cay); O[k].look = null; O[k].duy?.('gulus', .7); } D.on = 1; D.mj.visible = true; D.otur(); }
    s.music('m_jenerik'); tk = dt => isiklar(G, dt, .35, V(0, 60, 60), 2);
    s.shot({ p: [V(3.7, 1.75, 2.5), V(3.3, 1.95, 2.2)], l: V(0, 1.05, 5.9), fov: [38, 40], d: 4.6, ease: 'lin', ap: .35 }); G.fade(0, 1.6); yield 4.4;
    s.shot({ p: k => V(mix(3.3, 26, k * k), mix(1.95, 150, k * k), mix(2.2, -250, k * k)), l: k => { const e = ss(k, .3, 1); return V(0, mix(1.05, 150, e), mix(5.9, 520, e)); }, fov: [40, 52], d: 28, ease: 'lin', ap: 0 }); yield 8;
    if (!s.sk) { G.ui.chapter('', GOREV.iyi.yazi.kapanis[0], ''); au.play('gong', null, .5); } yield 6.5;
    jenerik(G, s, 22, [], 1); yield 22; G.ui.credits(null); G.fade(1, 1.2); yield 1.3; s.cut(false, 0); G.fd = 1; G.fade(1, 9);
  } finally {
    sgSil(); for (const [g, p, r] of GM) { g.position.copy(p); g.rotation.copy(r); } Z8?.yarik?.(1); Z8?.dalga?.(0); Z13?.cok?.(0); Z13?.pencere?.(0); Z13?.sars?.(0); Z13?.parcala?.(0); Z13?.akim?.(.25);
    G.ui.credits(null); if (co.on) co.hide(); if (G.world.kara) karart(G, 0); G.allies.clear(); h.cineF = null; h.bak = null; h.arcF = 0; h.cbd = undefined; h.duygu = null; h.sakin = false; h.calm = false; G.ceil = 32; G.haunt = null;
  }
}

// ================================================================= KÖTÜ SON — VİKTOR'UN DÜNYASI
export function* kotuSon(G, s) {
  const h = G.hero, b = G.boss, fx = G.fx, au = G.audio, co = G.cosmos, L = []; let tk = null, mj = null, EK = null, Z13 = null;
  if (G.clash) G.clash.end(); s.again = false; s.cut(true); s.st = .01; s.music('m_kotu'); G.ui.boss(null); G.fd = 1; G.fade(1, 9); G.don?.('cancel'); G.ui.hint(); /* dövüşten kalan bildirim ya da ipucu sahnenin üstünde kalmasın */
  for (const f of [...G.foes]) f !== b && f.kill?.(); G.foes = []; G.clones?.forEach(c => c.free || c.kill()); G.shots.clear(); G.pulses.clear(); fx.clear(); G.lock = null;
  G.haunt = dt => { if (!b.free) b.lamp.k *= .4; tk?.(dt); };
  try {
    if (G.world.i !== HARITA.taht) yield* harita(G, 'taht');
    Z13 = set(G); Z13.akim?.(1); Z13.sars?.(.2); Z13.parcala?.(0);
    // ---- olum (js/ending.js kotuVurus): Thor yerde yatmaktadır, Odin Force uyanmaz, Mjölnir elinde hareketsizdir; Viktor ağır adımlarla yürür,
    //      Thor son kez doğrulmayı dener, gücü kalmamıştır; son darbe, ekran kararır
    yield* kotuVurus(G, s, { sn: 'kotu', an: 'olum' });
    // Thor ölür; Mjölnir açılan elinden yere düşer; ekran kararır
    { const HP = h.pos.clone().setY(0), yw = h.yaw, r = V(C(yw), 0, -S(yw)), f = V(S(yw), 0, C(yw)), m0 = HP.clone().addScaledVector(r, .55).addScaledVector(f, .3); let vy = .5, yer = 0;
      h.show(true); h.go('cine'); h.cc = 'down'; h.t = .52; h.cbd = .01; h.calm = true; h.duygu = 'huzur'; h.cineF = () => { h.t = .52; }; G.elDolu = 1; G.expT = .8; b.jest?.('dur', .5); b.cineTurn = 0;
      // çekiç bir kabın içinde: yerde yatış duruşu (g10'daki ile aynı) kabın yönünden bağımsız kalır
      mj = new T.Group(); const m = new T.Mesh(G.assets.geo.cekic, h.mm); m.scale.setScalar(1.2); m.castShadow = true; m.position.set(0, .62, 0); m.rotation.set(.5, .9, .2); mj.add(m); mj.position.copy(m0); mj.rotation.y = yw + .6; G.eng.scene.add(mj);
      G.haunt = dt => { if (!b.free) b.lamp.k *= .4; if (yer || !mj) return; vy -= 9 * dt; m.position.y += vy * dt; mj.position.addScaledVector(r, dt * .5); m.rotation.x = Math.min(PI / 2 - .66, m.rotation.x + dt * 3); if (m.position.y < .676) { yer = 1; m.position.y = .676; m.rotation.set(PI / 2 - .66, .9, .15, 'YXZ'); /* başı taşa saplı, sapı yukarıda (eskiden yerin altında kayboluyordu) */ fx.smoke(V(mj.position.x, 0, mj.position.z), 4, 3, DUST, { size: .8, life: 1 }); au.play('clang', mj.position, 1); fx.sparks(V(mj.position.x, .12, mj.position.z), 14, 6, CYAN); G.cam.shake(.2); } };
      s.shot({ p: [HP.clone().addScaledVector(r, 2.5).addScaledVector(f, -.9).setY(.3), HP.clone().addScaledVector(r, 2.2).addScaledVector(f, -.7).setY(.26)], l: HP.clone().addScaledVector(r, .7).setY(.3), fov: [38, 34], d: 4.6, ap: .6 }); G.fade(0, .8); yield 3.1; G.fade(1, .7); yield 1.6; }
    G.haunt = dt => { if (!b.free) b.lamp.k *= .4; tk?.(dt); }; if (mj) G.eng.scene.remove(mj); mj = null; G.elDolu = 0; b.pl = null; b.kill(); h.show(false); h.calm = false; h.cineF = null; h.duygu = null; G.expT = 1;

    // ---- asgard_cokus: Loki, Heimdall ve Tyr, Thor'dan gelen enerjinin kesildiğini fark eder
    yield* harita(G, 'kiyi'); { const E = EK = ek(G), A0 = E.N?.ayin || V(0, 0, -84), c = V(A0.x, 0, A0.z), hl = kap(G), O = {}; h.show(false); h.pos.set(c.x, 0, c.z - 60); E.kusatma?.(0); E.isit?.(true); yield .05; yield* compile(G); E.isit?.(false); E.ayin?.(1); karart(G, .25);
      if (G.A2) for (const [k, x, z, y] of [['loki', -1.6, -3.4, .25], ['heimdall', 0, -4.6, 0], ['tyr', 1.7, -3.5, -.25]]) { O[k] = G.allies.add(k); O[k].at(c.x + x, c.z + z, y, PO.dur); O[k].hi(true); O[k].look = V(c.x, 3.2, c.z); O[k].duy?.('korku', .6); }
      yield* compile(G); let ak = 1; tk = dt => { E.ayin?.(ak * (.75 + .25 * S(G.time * 23))); };
      s.shot({ p: [V(c.x + 5.4, 1.7, c.z - 9.5), V(c.x + 4.4, 1.6, c.z - 8.6)], l: V(c.x, 2.2, c.z - 1.5), fov: [46, 42], d: 4.6, ease: 'lin' }); G.fade(0, 1.2); yield 1.6;
      // geçidin ışığı titrer ve söner
      yield run(1.8, t => { ak = 1 - ss(t, 0, 1.6); }); ak = 0; E.ayin?.(0); tk = null; if (!s.sk) { au.play('down', null, .6); au.play('vanish', null, .8); }
      const K = s.sahne({ thor: false, kisi: O.loki ? { Loki: O.loki, Heimdall: O.heimdall, Tyr: O.tyr } : {}, genis: { p: [V(c.x - 4.6, 1.5, c.z - 8.6), V(c.x - 4.0, 1.6, c.z - 8.0)], l: V(c.x, 1.5, c.z - 3.8), fov: [44, 40] } });
      yield* s.oyna('kotu', 'asgard_cokus', K); s.bit(K);
      // Loki öfkeyle büyüsünü kullanmaya çalışır; ancak Viktor'un gücü bütün bağlantıları keser
      if (O.loki) { const lk = O.loki; lk.set(PO.ac, .5); lk.duy?.('ofke', 1); lk.look = V(c.x, 5, c.z); s.shot({ p: [V(c.x - 3.2, 1.2, c.z - 1.4), V(c.x - 2.8, 1.3, c.z - 1.7)], l: () => lk.rig.world('chest'), fov: [42, 38], d: 3.4 }); if (!s.sk) au.play('charge', null, .6);
        yield run(1.9, t => { for (const el of ['handR', 'handL']) { const p = lk.rig.world(el); fx.light(p, [.4, 1, .5], 14 + 26 * t, .06, 7); if (R() < .7) fx.sparks(p, 2, 3, [.6, 2.4, .9]); if (R() < .2) fx.bolt(p, V(c.x + vr(1.5), 2.5 + R() * 2, c.z + vr(1.5)), { w: .012, k: 5, c: [.6, 2.4, .9], seg: 20, jag: .2, life: .12 }); } });
        if (!s.sk) { const p = lk.rig.world('chest'); white(G, .2, .5, .3, .2); fx.shock(p, 1.6); fx.ring(V(c.x, .1, c.z), 30, [.1, .5, .2], 1); fx.smoke(p, 8, 3, [.05, .12, .07], { size: 1.2, life: 1.2 }); au.play('break', null, .9); G.cam.shake(.6); } lk.set(PO.kork, .25); lk.duy?.('korku', 1); yield 1.1; }
      // Viktor'un orduları Asgard'ı ele geçirir: gökten Sentinel gemileri iner, gün kızıla döner
      for (const k in O) { O[k].look = V(c.x + 30, 60, c.z + 50); O[k].duy?.('korku', .9); } if (!s.sk) { au.play('horn', null, .7); au.play('rumble'); }
      s.shot({ p: [V(c.x + 1.2, 1.0, c.z - 8.2), V(c.x + 1.6, 1.3, c.z - 9.8)], l: [V(c.x + 20, 34, c.z + 50), V(c.x + 34, 58, c.z + 50)], fov: [58, 66], d: 5, ease: 'lin' });
      yield run(4.6, (t, dt) => { E.kusatma?.(ss(t, 0, 4.2)); G.cam.shake(.008 + .02 * ss(t, 1, 4)); });
      // Heimdall, Tyr ve Loki yakalanır: Sentineller arkalarını ve iki yanlarını sarar (kamera kuzeyde, yüzleri görünür)
      G.fade(1, 3); yield .5; E.kusatma?.(1); karart(G, 1); { const dv = devler(G, 10); if (dv) { [1.5, 2.15, 2.8, 3.48, 4.13, 4.78].forEach((a, i) => dv.koy(i, c.x + S(a) * 8, 0, c.z - 3.8 + C(a) * 8, a + PI, 1.45)); for (let i = 0; i < 4; i++) { const a = -1.1 + i * .7; dv.koy(6 + i, c.x + S(a) * (60 + i * 14), -4, c.z + C(a) * (60 + i * 14), a + PI, 7 + i * 1.5); } } }
      for (const k in O) { O[k].set([PO.diz, PO.diz3, PO.diz2][L.length % 3], .01); O[k].look = null; O[k].duy?.(['ofke', 'huzun', 'boyun'][L.length % 3], .9); L.push(O[k]); } yield* compile(G);
      s.shot({ p: [V(c.x + 1.2, .9, c.z + 2.4), V(c.x + 2.2, 2.8, c.z + 6.2)], l: [V(c.x, 1.0, c.z - 3.8), V(c.x, 3.4, c.z - 4.4)], fov: [44, 56], d: 6.5, ease: 'lin' }); G.fade(0, 1);
      yield run(5.2, (t, dt) => { if (R() < dt * 3) { const a = R() * 6.28; fx.bolt(V(c.x + S(a) * 40, 80, c.z + C(a) * 40), V(c.x + S(a) * 30, 0, c.z + C(a) * 30), { w: .16, k: 8, c: MAGE, seg: 64, jag: .09, br: 6, life: .3, sky: 1 }); G.sky.flash?.(V(S(a), .5, C(a)).normalize(), 1.4, MAGE); } G.cam.shake(.012); });
      G.fade(1, 1.6); yield .8; L.length = 0;

      // ---- evren_sonu 1: Viktor bütün Sentinel ordularını harekete geçirir (Asgard'ın ana caddesinde saf saf yürürler)
      { const sk = E.N?.sokak?.[1] || V(0, 0, 42), n = 40, or = devler(G, n); let ad = 0; h.pos.set(sk.x, 0, sk.z - 14);
        const yur = t => { if (or) for (let i = 0; i < n; i++) { const kol = i % 4, sira = Math.floor(i / 4), ph = t * 3 + sira * 1.3 + kol * .7; or.koy(i, sk.x + (kol - 1.5) * 5.2, .12 * Math.abs(S(ph)), sk.z + 22 + sira * 7.5 - t * 2.6, PI, 1.45, 0, .03 * S(ph)); } };
        yur(0); yield* compile(G); if (!s.sk) au.play('horn', null, .8);
        s.shot({ p: [V(sk.x + 7, 16, sk.z - 14), V(sk.x + 5, 10.5, sk.z - 6)], l: [V(sk.x, 2, sk.z + 32), V(sk.x, 3, sk.z + 38)], fov: [52, 46], d: 5.4, ease: 'lin', ap: 0 }); G.fade(0, 1.2);
        yield run(5, (t, dt) => { yur(t); G.cam.shake(.014); if ((ad -= dt) < 0) { ad = .52; au.play('step', V(sk.x, 0, sk.z + 20), 1.6); } }); G.fade(1, 1.6); yield .8; }
      // ---- evren_sonu 2: alternatif gerçeklikler birer birer silinmeye başlar (Asgard'ın evrenler haritasında dünyalar söner)
      if (E.harita?.sondur && E.N?.harita) { const hm = E.N.harita, sg = E.N.salonGiris || V(hm.x + 19.5, 0, hm.z), dg = V(sg.x - hm.x, 0, sg.z - hm.z).normalize(), X = E.harita; let n = 0; h.pos.set(hm.x + dg.x * 12, 0, hm.z + dg.z * 12);
        X.sifirla(); X.karanlik(false); X.goster('evrenler'); G.expT = .7; yield* compile(G); yield 2.2; /* ağaç karartmanın ardında büyür */
        s.shot({ p: [V(hm.x + dg.x * 10, 2.4, hm.z + dg.z * 10 - 1.5), V(hm.x + dg.x * 7.5, 3.4, hm.z + dg.z * 7.5 - 1)], l: [V(hm.x, 5.6, hm.z), V(hm.x, 6.6, hm.z)], fov: [52, 46], d: 7, ease: 'lin', ap: .2 }); G.fade(0, 1.2);
        yield run(6.6, (t, dt) => { const w = Math.floor(ss(t, .5, 5.4) * 7); while (n < w) { n++; X.sondur(Math.ceil((X.sayi || 442) / 6), 1.1); au.play('down', null, .3); } if (t > 5.6 && n < 99) { n = 99; X.karanlik(true); } });
        G.fade(1, 1.6); yield .8; X.sifirla(); X.karanlik(false); X.goster('kapali'); G.expT = 1; }
      G.allies.clear(); E.kusatma?.(0); E.ayin?.(0); karart(G, 0); }

    // ---- evren_sonu 3 (js/ending.js evrenSonu, sözsüz): bir dünya parçalanır, gökada içten dışa kararır, yıldızlar söner; çoklu evrenin tamamı yok edilir
    yield* evrenSonu(G, s);
    // ---- yok edilen gerçekliklerin yerine tek bir dünya; viktorun_dunyasi: "VİKTOR'UN DÜNYASI" … "VİKTOR KAZANDI", "THE END"
    // (throneEnd: yeni evren doğar, Viktor ağır adımlarla tahtına yürür ve oturur; Loki, Heimdall ve Tyr esir, herkes diz çökmüş; beş söz sırayla)
    { const YZ = GOREV.kotu.yazi.viktorun_dunyasi; yield* throneEnd(G, s, { sn: 'kotu', an: 'viktorun_dunyasi', kart: ['', YZ[0], ''], son: [YZ[1], YZ[2]], muzik: 'm_kotu' }); }
  } finally {
    tk = null; if (mj) G.eng.scene.remove(mj); G.elDolu = 0; G.haunt = null; G.ui.credits(null); if (co.on) co.hide(); if (G.world.kara) karart(G, 0); G.allies.clear(); if (!b.free) { vBirak(b); b.kill(); } h.cineF = null; h.calm = false; h.duygu = null; h.cbd = undefined; G.expT = 1;
    Z13?.akim?.(.25); Z13?.sars?.(0); Z13?.parcala?.(0); const E = EK || ek(G); E.kusatma?.(0); E.ayin?.(0); if (EK?.harita?.sondur) { EK.harita.sifirla(); EK.harita.karanlik(false); EK.harita.goster('kapali'); }
    s.cut(false, 0); G.fd = 1; G.fade(1, 9);
  }
}
