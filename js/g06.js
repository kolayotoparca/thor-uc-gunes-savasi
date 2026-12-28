// GÖREV 6 — Savaşın Ardındaki Adam (yok edilmiş evrendeki eski laboratuvar) ve YAN GÖREV 6 — Bir Ailenin Son Günü (aile köşesi).
// Akış: mekân tanıtımı → Bifröst inişi → Loki haritadaki izi fark eder (`acilis`, sözsüz; içinde `varis`: Heimdall izin bittiği yapıyı
// gösterir, görev 5'in sonundaki köprünün devamı), içeri girerler → keşif: üç kayıt uçbirimine
// güç verilir (arada laboratuvarın eski gözcüleri uyanır) → makinenin başında Loki kayıtları açar: KAYIT 1 (yalnız ses), KAYIT 2 (deney
// hazırlığı), KAYIT 3 (kaza, kararan ekran, yerdeki oyuncak) → `kayit_sonrasi` → `gorev_sonu` (dev Sentinel gemisi).
// Senaryo kayıtların ve iki konuşmanın art arda, araya oynanış girmeden oynamasını ister; bu yüzden keşif kayıtlardan önce gelir.
// Aşamalar (s.as): 1 açılış · 2 uçbirimler açık. Belgeler: notlar/CATI-API.md, notlar/SET-NOTLARI.md (lab), notlar/TASARIM.md §3.
import { V, S, C, R, vr, cl, PI, run, PO } from './kit.js';
import { gait } from './rig.js'; import { satirlar } from './diyalog.js'; import { hedefKoy as hedefAc } from './hedef.js'; import { MAGE, CYAN, EMB } from './fx.js'; import { GOREV } from './senaryo.js';
import { gBasla, gKart, gTamam, hedefler, bekle, bolgede, yoldas, adla, uzak, kesifKoy, yanKoy, yanKaydet, yanBitti, kayitModu, bifrost, telef } from './gortak.js';

const CAM = [.45, 1.25, 1.9], MOR = [1.15, .45, 2.5], ALT = [2.4, 1.7, .45], PEM = [2.1, .5, 1.5], RENK = [CYAN, MAGE, EMB, MOR, ALT, PEM];
const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yon = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), ss = (t, a, b) => { const k = cl((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- yardımcılar
// uçbirime güç vermek için vurulabilir hedef (js/hedef.js, notlar/MEKANIK-API.md §1): e.hp <= 0 → vuruldu; e.ac(on) açar/kapatır; e.sil() kaldırır
function hedefKoy(G, p) {
  let z = R(); return hedefAc(G, { p: V(p.x, 0, p.z), r: 1.3, h: 2.3, hp: 1, zor: false, ad: 'Kayıt Uçbirimi', kapali: true, renk: CAM, gecir: true, sessiz: true, halka: false, sc: 20,
    tik: (dt, t) => { if (t.untouch || G.cine) return; if ((z -= dt) < 0) { z = .5; G.fx.glow(t.pos, 1.1, CAM, .5, .7); } } });
}
// kayıttaki kişi: var olan bir modelin yüzü seçilmeyen görüntüsü. İki görünüşü var: açık renkli yarı saydam hayalet (koyu zeminde okunur) ve
// f.koyu() ile koyu siluet (parlak zeminde: patlayan makinenin, aydınlık duvarın önünde okunur). olc: boy oranı (çocuk için küçük)
function golgeKisi(G, k, olc = 1) {
  if (!G.A2) return null; let a = null; try { a = G.allies.add(k); } catch (e) { console.error('görüntü', k, e); return null; }
  const u = a.mat.userData.u, gorunus = k => { if (k) { u.uTint.value.set(.012, .018, .028); u.uGhost.value = .05; u.uHit.value.set(.45, .85, 1.35, 0); } else { u.uTint.value.set(.035, .06, .095); u.uGhost.value = .13; u.uHit.value.set(.45, .85, 1.35, .42); } }; gorunus(0); a.rig.root.scale.setScalar(a.ks * olc); a.rig.root.visible = false; a.vis = false; a.hi?.(false);
  const kafa = () => V(a.pos.x, 1.62 * olc, a.pos.z);
  return { a, olc, kafa, koyu(k = 1) { gorunus(k); return this; },
    goster(on) { a.vis = !!on; if (!G.story.sk) { const p = V(a.pos.x, 1.05 * olc, a.pos.z); G.fx.burst(p, 1.3 * olc, CAM, .3, .5); G.fx.sparks(p, 10, 3, CAM, { up: 1 }); } },
    sil() { const l = G.allies.l, i = l.indexOf(a); if (i < 0) return; l.splice(i, 1); G.eng.scene.remove(a.rig.root); const son = () => { try { a.free(); } catch { } }; G.derle ? G.derle.then(son) : son(); } };
}
// (Söz havuzunun hafif Thor–Loki atışması bu görevde söylenmez: yas havasına uymaz. g02, g03, g05 ve g07'de söylenir.)
// Thor ve Loki ara sahnede yan yana yürür
function* yuruIkisi(G, L, tp, lp, v = 2.2) {
  const h = G.hero, a = L.a, sn = Math.max(uz(h.pos, tp), uz(a.pos, lp)) / v; let ph = 0; h.yaw = yon(h.pos, tp); a.yaw = yon(a.pos, lp); a.look = null; h.cbd = .3;
  h.cineF = fr => { if (uz(h.pos, tp) > .25) h.yuruF(fr, v); };
  yield run(sn, (t, dt) => { if (uz(h.pos, tp) > .25) { h.pos.x += S(h.yaw) * v * dt; h.pos.z += C(h.yaw) * v * dt; } a.v = uz(a.pos, lp) > .3 ? v : 0; });
  h.cineF = null; h.cbd = undefined; a.v = 0;
}
const el = a => a.rig?.world ? a.rig.world('handR', V(0, -.06, .04)) : V(a.pos.x, 1.5, a.pos.z);
const akis = (G, a, q, c = MAGE) => { const fx = G.fx, e = el(a); fx.bolt(e, q, { w: .05, k: 5, c, seg: 34, jag: .07, br: 1, life: .32 }); fx.glow(e, .8, c, .3, 1.4); if (R() < .5) fx.sparks(q, 4, 5, c); };
// işaret makinenin ve salon duvarının ardını değil, çevresinden dolanan yolu gösterir
function rota(St, h, p) {
  const N = St.N, mk = N.makine, kp = N.kapi, x0 = mk.x - 8.2, x1 = mk.x + 8.2, z0 = mk.z - 3.6, z1 = mk.z + 3.6;
  if (Math.hypot(h.x, h.z - 4) > 33.4 && Math.hypot(p.x, p.z - 4) < 33) { const d = V(kp.x, 0, kp.z - 2.6); return uz(h, d) > 2.2 && h.z < kp.z + .5 ? d : V(kp.x, 0, kp.z + 3.5); }
  const kes = (a, b) => { let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[a.x, b.x - a.x, x0, x1], [a.z, b.z - a.z, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; } let u = (lo - o) / d, w = (hi - o) / d; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) return false; } return true; };
  if (!kes(h, p)) return p; const sx = h.x + p.x < 0 ? -1 : 1, c1 = V(mk.x + sx * 9.8, 0, h.z < mk.z ? z0 - 1.4 : z1 + 1.4), c2 = V(c1.x, 0, h.z < mk.z ? z1 + 1.4 : z0 - 1.4);
  return uz(h, c1) > 1.6 && kes(h, c2) ? c1 : c2;
}
// kayıt başlarken ve kesilirken görüntüdeki cızırtı
const cizirti = (G, s, k = 1) => { if (s.sk) return; G.eng.G.uWhite.value.set(.55, .7, .85, .22 * k); G.audio.play('crack', null, .35 * k); G.audio.play('servo', null, .5 * k); };

// ================================================================= AÇILIŞ (`acilis`: sözü yok, yönergeleri sırayla)
function* acilis(G, s, St, L) {
  const h = G.hero, fx = G.fx, N = St.N, a = L.a, v0 = N.varis, kp = N.kapi, mk = N.makine, hd = V(kp.x, 9, kp.z + 8);
  s.cut(true); s.music('m_lab'); h.show(false); a.vis = false;
  // mekân: kırık gök, ölen kızıl güneş, süzülen enkaz; çatısı yırtılmış yuvarlak salon
  s.shot({ p: [V(62, 36, -108), V(42, 23, -86)], l: [V(0, 18, 4), V(0, 9, 4)], fov: [58, 50], d: 9, ease: 'lin', ap: 0 });
  G.fade(0, .6); yield 1.3; gKart(G, s, 'g06'); yield 4.5;
  s.shot({ p: [V(-17, 2.6, v0.z - 9), V(-9, 2.0, v0.z + 3)], l: [V(-40, 46, 70), V(0, 6.5, kp.z)], fov: [56, 46], d: 6, ap: 0 }); yield 4.8;
  // Bifröst: Thor ve Loki yok edilmiş evrene iner
  yield* bifrost(G, s, undefined, { kalkis: false, kim: [a], p: v0, yaw: 0, tunelSn: 1.9 });
  h.show(true); h.pos.set(v0.x, 0, v0.z); h.yaw = 0; h.gr = true; h.cc = 'look'; a.vis = true; L.dur(V(v0.x + 1.7, 0, v0.z + 1.2), -.15);
  // Loki, büyülü haritadaki enerji izlerinden birinin eski bir deney merkezine uzandığını fark eder
  { const ap = a.pos, c0 = () => { const c = el(a); c.y += .2; return c; };
    const harita = (dt, iz) => { const c = c0(), p = i => V(c.x + S(i * 2.4 + G.time * .7) * .24, c.y + C(i * 1.7) * .09, c.z + C(i * 2.4 + G.time * .7) * .24);
      if (R() < dt * 30) { const i = (R() * 6) | 0; fx.bolt(p(i), p(i + 1 + ((R() * 3) | 0)), { w: .012, k: 3, c: MAGE, seg: 6, jag: .03, life: .24 }); fx.glow(p(i), .1, MAGE, .3, 1); }
      if (iz && R() < dt * 10) fx.bolt(c, V(hd.x + vr(1.2), hd.y + vr(1.2), hd.z), { w: .03, k: 5, c: [.5, 2.7, 1.1], seg: 46, jag: .015, life: .42 }); };
    a.set(PO.dur3, .6); a.look = V(ap.x, 1.2, ap.z + .5); h.bak = V(ap.x, 1.3, ap.z + .4); h.yaw = yon(h.pos, V(ap.x, 0, ap.z + 1.4));
    s.shot({ p: [V(ap.x - 1.5, 1.55, ap.z + 2.1), V(ap.x - 1.2, 1.5, ap.z + 1.8)], l: V(ap.x + .1, 1.36, ap.z + .3), fov: [36, 33], d: 3, ap: .6 });
    yield run(2.8, (t, dt) => harita(dt, 0));
    s.shot({ p: [V(v0.x + 4.3, 2.2, v0.z - 5.0), V(v0.x + 3.8, 2.4, v0.z - 4.2)], l: [V(ap.x, 1.4, ap.z + .4), V(kp.x, 5.6, kp.z + 10)], fov: [40, 47], d: 3.4 }); a.look = hd; h.bak = hd;
    yield run(3.4, (t, dt) => harita(dt, 1));
    // `varis`: Heimdall mührü besleyen izi buraya dek sürdü (görev 5'in sonu); iz yıkık yapının içinde bitiyor, ötesini o da göremiyor
    { uzak(G, ['Heimdall']); const K = s.sahne({ kisi: { Loki: a }, nesne: { varis: { p: [V(v0.x - 2.8, 1.7, v0.z - 4.8), V(v0.x - 2.3, 1.9, v0.z - 3.9)], l: V(kp.x, 5, kp.z + 6), fov: [48, 44], ap: 0 } } }); K.ses = { Heimdall: () => hd.clone() }; yield* s.oyna('g06', 'varis', K); s.bit(K); uzak(G); }
    a.set(PO.dur, .6); a.look = null; h.bak = null; }
  // terk edilmiş laboratuvara yürürler
  s.shot({ p: [V(v0.x - 5.4, 1.1, v0.z - 5), V(v0.x - 4.4, 1.6, v0.z - 1)], l: [V(kp.x, 3, kp.z), V(kp.x, 5.5, kp.z)], fov: [46, 42], d: 5 });
  yield* yuruIkisi(G, L, V(-.9, 0, v0.z + 10), V(1.2, 0, v0.z + 11.6), 2.3); G.fade(1, 2.2); yield .55;
  // içerisi: ortada büyük deney makinesi
  G.fd = 1; h.pos.set(-1.1, 0, kp.z + 3); a.pos.set(1.3, 0, kp.z + 4.2); h.yaw = a.yaw = 0;
  s.shot({ p: [V(-7, 1.5, kp.z + 5), V(-11.5, 8.5, kp.z + 15)], l: [V(mk.x, 4, mk.z), V(mk.x, 6.3, mk.z)], fov: [54, 46], d: 7, ease: 'lin', ap: 0 }); G.fade(0, 1.4);
  yield* yuruIkisi(G, L, V(-1.1, 0, kp.z + 8), V(1.3, 0, kp.z + 9.4), 1.6); yield 2.8;
  // teknolojik cihazlar ve duvarlardaki büyü simgeleri
  s.shot({ p: [V(12, 2.1, -13), V(6, 2.6, -3)], l: [V(31, 4.5, 5), V(17, 5, 31)], fov: [50, 44], d: 6.5, ease: 'lin', ap: 0 }); yield 4.8;
  s.shot({ p: [V(-6.5, 1.1, mk.z + 12.5), V(-4, 1.4, mk.z + 10)], l: [V(mk.x, 5.6, mk.z), V(mk.x, 6.6, mk.z)], fov: [46, 41], d: 5, ap: 0 }); yield 3.6;
  // son hâl
  h.pos.set(-1.1, 0, kp.z + 8); h.yaw = 0; h.bak = null; a.pos.set(1.3, 0, kp.z + 9.4); a.yaw = 0; a.v = 0; a.look = null; a.set(PO.dur, .4); L.izle(); s.cut(false, .9);
}

// ================================================================= KAYITLAR: Loki kayıtları açar → KAYIT 1-3 → `kayit_sonrasi` → `gorev_sonu`
function* kayitlar(G, s, St, L) {
  const h = G.hero, fx = G.fx, N = St.N, a = L.a, mk = N.makine, pr = N.perde, sh = N.sahne, oy = N.oyuncak, YZ = GOREV.g06.yazi;
  const TP = V(mk.x - 2.1, 0, mk.z + 6.9), LP0 = V(mk.x + 1.5, 0, mk.z + 4.7), LP = V(mk.x + 1.6, 0, mk.z + 7.4), cek = V(mk.x, 6.3, mk.z), ekran = V(pr.x, pr.y + .8, pr.z - .3);
  const F = golgeKisi(G, 'vidar', 1), E = { dalga: 0, akim: 0, carp: 0, sizi: 0, toz: 0 }, eski = G.haunt; let az = 0, isik = null;
  const KA = RENK.map((c, i) => ({ c, x: sh.x - 5.2 + i * 2.1, z: pr.z - 1.6 - (i % 2) * 2.2, f: i * 1.9 })), KC = RENK.map((c, i) => { const an = i / 6 * 6.283 + .4; return { c, p: V(mk.x + C(an) * 13, 2.5 + (i % 3) * 3.6, mk.z + S(an) * 13) }; });
  const olu = () => { St.makine.guc(.02); St.makine.guc(0); };   // patlama hâlini silip makineyi yeniden ölü bırakır
  // kare başı görüntü efektleri (sahne atlanırken çalışmaz; bayraklar kapanınca durur)
  G.haunt = dt => { eski?.(dt); if (s.sk) return; const t = G.time;
    if (E.dalga && R() < dt * 22) { const g = E.dalga * (.25 + .75 * Math.abs(S(t * 9) * S(t * 2.3))); fx.bolt(V(ekran.x - 5.2, ekran.y, ekran.z), V(ekran.x + 5.2, ekran.y, ekran.z), { w: .035, k: 4, c: CAM, seg: 48, jag: .03 + g * .26, life: .16 }); }
    if (E.akim && (az -= dt) < 0) { az = .028; const q = KA[(R() * KA.length) | 0], x = q.x + S(t * .7 + q.f) * .9; fx.bolt(V(x, .2, q.z), V(x + S(t * .9 + q.f) * 2.2, 10.5, q.z + .6), { w: .065 * E.akim, k: 4, c: q.c, seg: 40, jag: .035, life: .36 }); if (R() < .5) fx.p(3, x + vr(.4), R() * 8, q.z + vr(.4), 0, 2.4, 0, 1.1, .05, .01, 0, 0, q.c); }
    if (E.carp && R() < dt * (6 + 44 * E.carp)) { const q = KC[(R() * 6) | 0], w = KC[(R() * 6) | 0], m = V(cek.x + vr(1.6), cek.y + vr(1.6), cek.z + vr(1.6));
      fx.bolt(q.p, m, { w: .05 + .09 * E.carp, k: 6, c: q.c, seg: 44, jag: .05 + .1 * E.carp, br: E.carp > .6 ? 2 : 0, life: .22 }); if (R() < E.carp) { fx.bolt(m, w.p, { w: .04 + .06 * E.carp, k: 5, c: w.c, seg: 40, jag: .12, life: .2 }); fx.sparks(m, 6, 9, w.c); fx.glow(m, 1.2 + 2 * E.carp, q.c, .2, 1.2); } }
    if (E.sizi && R() < dt * 7) { const q = KC[(R() * 6) | 0]; fx.bolt(V(q.p.x * .6 + cek.x * .4, q.p.y, q.p.z * .6 + cek.z * .4), V(cek.x + vr(1), cek.y + vr(1), cek.z), { w: .03, k: 4, c: q.c, seg: 30, jag: .08, life: .3 }); }
    if (E.toz && R() < dt * 26 * E.toz) fx.smoke(V(vr(18), 16 + R() * 8, 4 + vr(18)), 1, 1, [.14, .12, .11], { size: 1.6, life: 2.4, up: -5 });
  };
  try {
    s.again = false; s.cut(true); s.music('m_lab');
    // ---- Loki cihazın üzerindeki kayıtları açar
    h.pos.copy(TP); h.yaw = yon(TP, LP0); h.gr = true; h.cc = 'look'; h.bak = V(LP0.x, 1.5, LP0.z); a.pos.copy(LP0); a.yaw = PI; a.v = 0; a.look = cek; a.set(PO.dur, .3);
    isik = { p: V(mk.x - .2, 3.2, mk.z + 8.4), c: [1, .86, .72], k: 46, life: 0, t: 0, dist: 15 }; fx.lights.push(isik);
    s.shot({ p: [V(LP0.x + 2.9, 1.45, LP0.z + 3.7), V(LP0.x + 2.2, 1.6, LP0.z + 2.8)], l: [V(LP0.x - .3, 1.8, LP0.z - 1.2), V(LP0.x - .6, 3.1, LP0.z - 3)], fov: [44, 40], d: 5 });
    yield .9; a.jest?.oyna('elUzat', { d: 2.6, sag: true }); yield run(2.2, (t, dt) => { if (R() < dt * 9) { const q = V(cek.x + vr(1.5), cek.y - 1.5 + vr(1.5), cek.z + 1.5); fx.bolt(el(a), q, { w: .028, k: 3, c: MAGE, seg: 30, jag: .06, life: .3 }); fx.glow(q, .5, MAGE, .3, 1); } });
    St.makine.guc(.1); St.perde.ac(true); if (!s.sk) { G.audio.play('rise', cek, .7); cizirti(G, s); } yield 1.3;
    a.pos.copy(LP); a.yaw = 0; a.look = ekran; h.yaw = 0; h.bak = ekran;
    // KAYIT 1 yalnız sestir: perdedeki ses dalgası (iki kez), ölü makine, sonra perdeye bakan ikisinin sırtı. Dinleyenin yüzü kayıt görüntüsüne girmez
    const K1c = { p: [V(mk.x + .9, 2.6, mk.z + 3.5), V(mk.x + .7, 2.7, mk.z + 4.2)], l: V(pr.x, pr.y - .4, pr.z), fov: [50, 46], ap: 0 }; let k1 = 0;
    const K1 = [K1c, K1c, { p: [V(mk.x - 5.6, 1.3, mk.z + 8.6), V(mk.x - 4.6, 1.6, mk.z + 7.4)], l: cek, fov: [46, 42], ap: 0 }, { p: [V(mk.x - .5, 2.35, mk.z + 3.6), V(mk.x - .45, 2.3, mk.z + 4.0)], l: V(pr.x, pr.y - 1.4, pr.z), fov: [52, 48], ap: 0 }];
    const K = s.sahne({ kisi: { Loki: a },
      nesne: { kayit1: () => K1[Math.min(k1++, K1.length - 1)],
        kayit2: { p: [V(sh.x + 2.2, 1.7, sh.z - 4.6), V(sh.x + 1.7, 1.75, sh.z - 3.9)], l: V(sh.x - .3, 1.95, sh.z + 1.6), fov: [44, 40], ap: 0 },
        kayit3: { p: [V(oy.x + 1.1, .36, oy.z + 1.5), V(oy.x + .8, .4, oy.z + 1.15)], l: V(oy.x, .16, oy.z), fov: [32, 29], ap: .6 },
        kayit_sonrasi: { p: [V(mk.x - 5.6, 1.3, mk.z + 8.6), V(mk.x - 4.6, 1.6, mk.z + 7.4)], l: cek, fov: [46, 42], ap: 0 } },
      on: {
        // KAYIT 2: görüntüde deney hazırlığı; arkada farklı boyutlardan enerji akışları
        'kayit2#0': function* () { h.show(false); a.vis = false; if (F) { F.koyu(0); F.a.at(sh.x - .3, sh.z, 0, PO.dur3); F.a.look = V(sh.x - 1, 2.2, pr.z); F.goster(true); } E.akim = 1; St.makine.guc(.5);
          s.shot({ p: [V(sh.x + 3.4, 1.6, sh.z - 6.2), V(sh.x + 2.2, 1.7, sh.z - 4.6)], l: V(sh.x - .3, 1.95, sh.z + 1.6), fov: [46, 44], d: 2.2, ap: 0 }); yield .7; F?.a.jest?.oyna('elUzat', { d: 2.2, sag: true }); yield 1.3; },
        'kayit2#1': () => { if (F) { F.a.set(PO.dur2, .9); F.a.yaw = .35; F.a.look = V(sh.x + 3, 4, pr.z); F.a.jest?.oyna('isaret', { d: 3, sag: true }); } },
        // KAYIT 3: makine kontrolden çıkar, akımlar çarpışır, patlama; ekran kararır, bir süre sonra yalnız ses
        'kayit3#0': function* () { h.show(false); a.vis = false; E.akim = 0; E.carp = .15; if (F) { F.koyu(1); F.a.at(mk.x + .7, mk.z + 7.4, PI, PO.dur); F.a.look = cek; F.a.vis = true; }
          s.shot({ p: [V(mk.x + .1, .95, mk.z + 10.2), V(mk.x + .3, 1.05, mk.z + 9.7)], l: [V(cek.x, cek.y - 1.1, cek.z), V(cek.x, cek.y - .5, cek.z)], fov: [48, 54], d: 6, ease: 'lin', hand: 2.2, ap: 0 });
          yield run(2.4, t => { const k = t / 5.4; E.carp = .15 + .85 * k; St.makine.guc(.5 + .5 * k); G.cam.shake(.02 + .05 * k); }); if (F) { F.a.set(PO.kork, .35); }
          yield run(2, t => { const k = (2.4 + t) / 5.4; E.carp = .15 + .85 * k; St.makine.guc(.5 + .5 * k); G.cam.shake(.03 + .08 * k); }); if (F) { F.a.set(PO.dur3, .3); F.a.v = 2.6; F.a.jest?.oyna('elUzat', { d: 1.2, sag: true }); }
          yield run(1, t => { E.carp = 1; St.makine.guc(1); G.cam.shake(.12); });
          E.carp = 0; St.makine.guc(1); St.makine.patla(); if (F) { F.a.v = 0; } if (!s.sk) { G.audio.play('boomBig', cek); G.eng.G.uWhite.value.set(.85, .95, 1, 1.1); G.cam.shake(1); } yield .32;
          G.fd = 1; G.fade(1, 9); if (F) F.a.vis = false; St.perde.ac(false); yield 2.6; },
        // bir erkek çocuğunun oyuncağı yerde görünür
        'kayit3#1': function* () { olu(); s.shot({ p: [V(oy.x + 1.6, .3, oy.z + 2.1), V(oy.x + 1.1, .36, oy.z + 1.5)], l: V(oy.x, .16, oy.z), fov: [36, 32], d: 2.4, ap: .6 }); G.fade(0, .5); yield 2.2; },
        'kayit_sonrasi#1': () => { a.look = V(mk.x + .6, 1.2, mk.z + 3.2); },
        'kayit_sonrasi#3': () => { E.sizi = 1; St.makine.guc(.12); a.look = cek; h.bak = cek; },
        'kayit_sonrasi#4': () => { E.sizi = 0; St.makine.guc(0); a.look = V(h.pos.x, 1.7, h.pos.z); h.bak = null; },
        // Thor bir süre sessiz kalır
        'kayit_sonrasi#6': function* () { G.ui.say(); const b = V(h.pos.x, 1.7, h.pos.z); h.bak = V(oy.x, .2, oy.z); h.duygu = 'huzun';
          s.shot({ p: [V(b.x + 1.5, 1.6, b.z + 2.5), V(b.x + 1.1, 1.62, b.z + 2.0)], l: b, fov: [34, 31], d: 3, ap: .5 }); yield 2.6; h.bak = null; },
        // dışarıdan devasa metalik sesler; Loki ekrana bakar
        'gorev_sonu#0': function* () { E.toz = 1; St.perde.ac(true); a.look = ekran; a.yaw = yon(a.pos, pr) - .8; h.bak = V(0, 46, -30);
          s.shot({ p: [V(mk.x + 4.6, .9, mk.z + 12.5), V(mk.x + 4.0, 1.0, mk.z + 11.6)], l: [V(mk.x, 9, mk.z + 2), V(mk.x - 1, 16, mk.z - 6)], fov: [56, 60], d: 3.6, hand: 2 });
          if (!s.sk) { G.audio.play('boomBig', V(0, 60, -60), .55); G.audio.play('servo', V(0, 40, -30), 1); } yield run(1.5, () => G.cam.shake(.05)); if (!s.sk) { G.audio.play('clang', V(20, 40, -20), .9); G.audio.play('boomBig', V(0, 60, -40), .7); cizirti(G, s, .6); } yield run(1.5, () => G.cam.shake(.07)); },
        'gorev_sonu#1': () => { h.bak = null; } } });
    K.ses = { Viktor: () => F?.a.vis ? F.kafa() : ekran };
    // ---- KAYIT 1 (yalnız ses)
    kayitModu(G, true, YZ.kayit1?.[0] || 'KAYIT 1'); cizirti(G, s); E.dalga = 1; yield* s.oyna('g06', satirlar('g06', 'kayit1').map(l => l.c === 'dinleyen' ? { ...l, c: 'nesne' } : l), K); E.dalga = 0;
    // ---- KAYIT 2
    kayitModu(G, true, YZ.kayit2?.[0] || 'KAYIT 2'); cizirti(G, s); yield* s.oyna('g06', 'kayit2', K);
    // ---- KAYIT 3
    kayitModu(G, true, YZ.kayit3?.[0] || 'KAYIT 3'); cizirti(G, s); yield* s.oyna('g06', 'kayit3', K);
    // ---- kayıt kesilir; Thor sessizdir
    kayitModu(G, false); cizirti(G, s); E.akim = E.carp = E.dalga = 0; if (F) F.a.vis = false; St.perde.ac(false); olu(); G.fade(0, 2);
    h.show(true); h.pos.copy(TP); h.yaw = yon(TP, LP) - .4; h.cc = 'look'; h.duygu = 'huzun'; h.bak = V(oy.x, .2, oy.z); a.vis = true; a.pos.copy(LP); a.yaw = yon(LP, TP) + .4; a.look = V(TP.x, 1.7, TP.z); a.set(PO.dur, .3);
    { const b = V(TP.x, 1.6, TP.z); h.yaw = yon(TP, oy) - .45; h.cc = 'konus'; h.tutK = 'yer'; s.shot({ p: [V(b.x + 2.3, 1.42, b.z - 1.9), V(b.x + 2.0, 1.5, b.z - 1.6)], l: b, fov: [36, 32], d: 3.4, ap: .5 }); yield 3; h.bak = null; h.yaw = yon(TP, LP) - .4; }
    yield* s.oyna('g06', 'kayit_sonrasi', K);
    // Loki başını sallar
    { const o = V((TP.x + LP.x) / 2, 1.6, (TP.z + LP.z) / 2); E.sizi = 0; s.shot({ p: [V(TP.x + .7, 1.6, TP.z + 1.0), V(TP.x + .9, 1.62, TP.z + .95)], l: V(LP.x, 1.6, LP.z), fov: [32, 30], d: 2.4, ap: .4 }); a.look = V(TP.x, 1.7, TP.z); a.jest?.oyna('basSalla', { d: 1.6 }); G.ui.say(); yield 2; }
    yield* s.oyna('g06', 'gorev_sonu', K); s.bit(K);
    // ---- laboratuvarın üzerinde devasa bir Sentinel gemisi belirir
    E.toz = 1; a.set(PO.bak, 1); a.look = V(0, 60, -10); h.bak = V(0, 60, -10); h.yaw = PI; a.yaw = PI; G.ui.say();
    s.shot({ p: [V(mk.x - 2.6, 1.0, mk.z + 12.6), V(mk.x - 3.2, .9, mk.z + 13.8)], l: [V(0, 26, mk.z - 8), V(0, 44, mk.z - 6)], fov: [60, 66], d: 8, ease: 'lin', hand: 1.6, ap: 0 });
    if (!s.sk) G.audio.play('boomBig', V(0, 60, -20), .8);
    yield run(7.5, t => { St.gemi.goster(ss(t, 0, 7.5)); G.cam.shake(.035 + .05 * ss(t, 2, 7)); });
    St.gemi.goster(1); E.toz = 0;
    s.shot({ p: [V(104, 16, -104), V(92, 24, -90)], l: [V(0, 40, 0), V(0, 52, 0)], fov: [52, 47], d: 7, ease: 'lin', ap: 0 }); if (!s.sk) G.audio.play('servo', null, .8); yield 2.6;
    // son hâl + "GÖREV TAMAMLANDI" (yeni görev başlar)
    St.gemi.goster(1); olu(); St.perde.ac(false); kayitModu(G, false); h.show(true); a.vis = true; a.look = null; a.set(PO.dur, .3); h.bak = null; h.duygu = null;
    yield* gTamam(G, s, 'g06', { up: false }); G.fade(1, 1.3); yield 1.1; G.fd = 1; s.cut(false, 0); G.fade(1, 9); G.fd = 1;
  } finally { G.haunt = eski || null; F?.sil(); if (isik) G.unlight(isik); kayitModu(G, false); h.show(true); if (!a.sahte) a.vis = true; }
}

// ================================================================= GÖREV
export function* g06(G, s) {
  const h = G.hero, fx = G.fx, H = hedefler(G, s, 'g06', ['Kayıt uçbirimlerini bul ve çalıştır.', 'Deney makinesine dön.']), D = [];
  try {
    const a = yield* gBasla(G, s, 'g06', { kart: false }), St = G.world.w.set, N = St.N, kp = N.kapi, mk = N.makine, MP = V(mk.x - 2.1, 0, mk.z + 6.9);
    yanKaydet('y6', y6); St.sifirla?.(); const L = yoldas(G, 'loki');
    kesifKoy(G, 'deney_1', N.kesif[0]); kesifKoy(G, 'aile_2', N.kesif[1]); kesifKoy(G, 'deney_2', N.kesif[2]); kesifKoy(G, 'aile_1', V(N.aile.x + 2.7, 0, N.aile.z - 2.9)); yanKoy(G, s, 'y6', N.aile);
    if (a < 1) { yield* acilis(G, s, St, L); s.as(1); }
    else { const P = a < 2 ? [-1.1, kp.z + 8] : [mk.x - 7, mk.z + 12]; h.pos.set(P[0], 0, P[1]); h.yaw = 0; G.cam.yaw = 0; L.isinla(V(P[0] + 1.8, 0, P[1] - 1.3), true); s.music('m_lab'); G.fade(0, 1); }
    // ---- 1) Kayıt uçbirimlerini bul ve çalıştır: Thor'un yıldırımı ölü uçbirimlere güç verir; ikincisinde eski gözcüler uyanır
    if (a < 2) { H.ac(0); G.maxTok = 2;
      const U = N.uc.map((p, i) => ({ i, p, on: false, ip: 0, e: hedefKoy(G, p) })); D.push(...U.map(u => u.e));
      const DR = () => G.foes.filter(f => f.type === 'kuzgun' && !f.dead); let n = 0, gz = 0, gt = 0, gs = 0, lz = 5, gk = 0;
      const yakin = () => U.filter(u => !u.on).sort((p, q) => uz(p.p, h.pos) - uz(q.p, h.pos))[0], im = () => { const u = gz === 1 ? null : yakin(); return u && uz(u.p, h.pos) > 3.6 ? rota(St, h.pos, u.p) : null; };
      H.say('Uçbirim: 0 / 3');
      yield* bekle(G, s, dt => { if (!im()) G.goal = null;
        for (const u of U) { if (u.on) continue; const d = uz(u.p, h.pos); { const ac = gz !== 1 && d <= 7; if (ac === u.e.untouch) u.e.ac(ac); }
          if (d < 4.5 && !u.ip && gz !== 1) { u.ip = 1; s.ipucu('Uçbirime güç ver: [attack] vur ya da [cast] ile yıldırım gönder', 7); }
          if (u.e.hp <= 0) { u.on = true; n++; St.uc[u.i]?.ac(true); u.e.sil(); const q = V(u.p.x, 1.4, u.p.z); fx.burst(q, 2.2, CAM, .4, .9); fx.sparks(q, 26, 8, CAM, { up: 2 }); fx.light(q, CAM, 260, .6, 22); fx.bolt(V(q.x, 30, q.z), q, { w: .07, k: 7, seg: 40, jag: .08, br: 2, life: .3 });
            G.audio.play('ready', q, .9); G.audio.play('servo', q, .7); St.perde.ac(true); G.after(.8, () => { if (!G.cine) St.perde.ac(false); }); if (!s.sk) G.ui.toast(`Kayıt ${u.i + 1} bulundu`, 2.6); H.say(`Uçbirim: ${n} / 3`);
            if (n === 2 && !gz) { gz = 1; gt = 0; gs = 0; G.ui.toast('Laboratuvarın eski gözcüleri uyandı', 3); G.audio.play('servo', null, 1); H.say('Uyanan gözcüleri düşür');
              gk = 2; } } }
        if (gz === 1 && gk && (gk === 2 || DR().length <= 1 && gt > 3)) { for (let i = 0; i < 3; i++) { const an = (gk * 1.7 + i) / 3 * 6.283, e = G.spawnDrone(mk.x + C(an) * 17, 11 + R() * 5, mk.z - 4 + S(an) * 17, i * .4); if (e) adla(e, 'Eski Gözcü'); } gk--; gt = Math.min(gt, 1); }
        if (gz === 1) { gt += dt; gs += dt; const E = DR(); if (gs > 50) { gk = 0; for (const e of E) { L.buyu(e, 'ac'); e.stun?.(); } }   /* takılma olmasın: Loki kalanları düşürür */ if ((lz -= dt) < 0 && E.length) { lz = gt > 45 ? 2.5 : 7; const e = E.sort((p, q) => uz(p.pos, L.a.pos) - uz(q.pos, L.a.pos))[0]; if (!e.untouch) L.buyu(e, 'sasirt'); }
          if (gt > 2 && !DR().length && !gk) { gz = 2; H.say(`Uçbirim: ${n} / 3`); G.drop(h.pos.clone().add(V(0, 3, 2)), 3); } }
        return n === 3 && gz !== 1; }, { isaret: im, r: 2.2, yan: ['y6'] });
      for (const u of U) { u.e.sil(); St.uc[u.i]?.ac(true); } for (const e of DR()) e.kill?.();
      H.tamam(); s.as(2); }
    else for (const u of St.uc || []) u.ac?.(true);
    // ---- 2) Deney makinesine dön
    H.ac(1); yield* bekle(G, s, bolgede(G, MP, 3.4), { isaret: () => rota(St, h.pos, MP), yan: ['y6'] }); H.tamam(); H.kapat();
    yield* kayitlar(G, s, St, L);
    yield* s.up();
  } finally { for (const d of D) d.sil?.(); h.cineF = null; telef(G); }
}

// ================================================================= YAN GÖREV 6 — Bir Ailenin Son Günü
// Aile köşesindeki küçük uçbirim: kazadan önce çekilmiş kayıt (kadın, çocuk, uçbirimin başındaki baba), sonra Thor ile Loki.
function* y6(G, s, Y) {
  const h = G.hero, fx = G.fx, St = G.world.w.set, N = St.N, L = yoldas(G, 'loki'), a = L.a, al = N.aile, ut = N.aileUc || V(al.x - 2.6, 0, al.z + 1.6), ek = V(ut.x, 1.5, ut.z);
  const on = V(-.27, 0, -.96), BP = V(ut.x + on.x * 1.35, 0, ut.z + on.z * 1.35), CP0 = V(al.x - .2, 0, al.z - 2.6), CP1 = V(BP.x + 1.06, 0, BP.z - .07), AP = V(al.x + .8, 0, al.z + .25);
  const TP = V(BP.x - 1.2, 0, BP.z - 2.1), td = V(ut.x - TP.x, 0, ut.z - TP.z).normalize(), LP = V(TP.x - td.z * 1.5 + td.x * .9, 0, TP.z + td.x * 1.5 + td.z * .9), B = golgeKisi(G, 'vidar', .98)?.koyu(), A = golgeKisi(G, 'freya', .93)?.koyu(), Co = golgeKisi(G, 'alper', .56)?.koyu(), goal = G.goal;
  const cek = { p: [V(BP.x - 2.6, 1.45, BP.z - 4.1), V(BP.x - 2.2, 1.5, BP.z - 3.5)], l: V(BP.x + 1.1, .95, BP.z + .1), fov: [41, 38], ap: 0 }; let bitti = false;
  try {
    s.again = false; s.cut(true); if (!s.sk) G.ui.chapter('Yan Görev', 'Bir Ailenin Son Günü', "Viktor'un eski laboratuvarı");
    // Thor aile köşesindeki küçük uçbirimi bulur, yıldırımıyla uyandırır
    h.pos.copy(TP); h.yaw = yon(TP, ut); h.gr = true; h.cc = 'look'; h.bak = ek; a.pos.copy(LP); a.yaw = yon(LP, ut); a.v = 0; a.look = ek; a.set(PO.dur, .3);
    s.shot({ p: [V(TP.x - 1.7, 1.75, TP.z - 2.6), V(TP.x - 1.2, 1.7, TP.z - 2.0)], l: [V(ut.x, 1.2, ut.z), V(ut.x, 1.5, ut.z)], fov: [42, 38], d: 4, ap: .3 });
    yield 1.1; h.jest?.oyna('elUzat', { d: 1.8 }); yield .7; if (!s.sk) { fx.bolt(h.rig.world('handR', V()), ek, { w: .04, k: 6, seg: 20, jag: .1, life: .3 }); fx.sparks(ek, 14, 5, CAM, { up: 1 }); G.audio.play('ready', ek, .8); } St.aile?.ac?.(true); yield 1.4;
    // ---- `kayit`: görüntüde Viktor'un karısı ve çocuğu; çocuk babasına yaklaşır
    kayitModu(G, true, 'AİLE KAYDI'); cizirti(G, s); h.show(false); a.vis = false; h.bak = null;
    if (B) { B.a.at(BP.x, BP.z, yon(BP, ut), PO.dur3); B.a.look = ek; B.goster(true); } if (A) { A.a.at(AP.x, AP.z, yon(AP, CP1), PO.dur2); A.a.look = V(CP0.x, .9, CP0.z); A.goster(true); } if (Co) { Co.a.at(CP0.x, CP0.z, yon(CP0, CP1), PO.dur); Co.a.look = B ? B.kafa() : ek; Co.goster(true); }
    s.shot({ p: [V(BP.x - 3.3, 1.4, BP.z - 5.2), cek.p[0]], l: cek.l, fov: [44, 41], d: 3, ap: 0 }); yield .8;
    if (Co) { const sn = uz(CP0, CP1) / 1.25; yield run(sn, () => { Co.a.v = uz(Co.a.pos, CP1) > .15 ? 1.25 : 0; if (A) A.a.look = Co.kafa(); }); Co.a.v = 0; Co.a.pos.set(CP1.x, 0, CP1.z); Co.a.yaw = yon(CP1, BP); if (A) A.a.look = Co.kafa(); } else yield 1.6;
    const K = s.sahne({ kisi: { Loki: a }, nesne: { kayit: cek },
      on: { 'kayit#0': () => { Co?.a.jest?.oyna('elKaldir', { d: 1.6, sag: true }); },
        'kayit#1': () => { if (B) { B.a.look = Co ? Co.kafa() : null; B.a.jest?.oyna('basSalla', { d: 1.4 }); } },
        'kayit#2': () => { if (B) { B.a.look = ek; B.a.jest?.oyna('elUzat', { d: 2, sag: true }); } Co?.a.jest?.oyna('basEg', { d: 2.2 }); } } });
    K.ses = { Cocuk: () => Co ? Co.kafa() : ek, Viktor: () => B ? B.kafa() : ek };
    yield* s.oyna('y6', 'kayit', K);
    // Viktor gülümser: işini bırakır, çocuğun boyuna iner. Kayıt sona erer
    if (B) { B.a.yaw = yon(BP, CP1); B.a.set(PO.diz, 1.1); B.a.look = Co ? Co.kafa() : null; } if (Co) Co.a.look = V(BP.x, .95, BP.z); if (A) A.a.set(PO.dur3, 1.2); G.ui.say();
    s.shot({ p: [cek.p[1], V(BP.x - 1.9, 1.3, BP.z - 3.0)], l: [cek.l, V(BP.x + .6, .8, BP.z - .2)], fov: [38, 34], d: 3.4, ap: 0 }); yield 3;
    kayitModu(G, false); cizirti(G, s); for (const f of [B, A, Co]) if (f) f.goster(false);
    // ---- `kayit_sonrasi`: Thor uzun süre ekrana bakar
    h.show(true); h.pos.copy(TP); h.yaw = yon(TP, ut); h.cc = 'konus'; h.bak = ek; h.duygu = 'huzun'; a.vis = true; a.pos.copy(LP); a.yaw = yon(LP, TP); a.look = V(TP.x, 1.7, TP.z);
    { const b = V(TP.x, 1.7, TP.z), d = V(ut.x - TP.x, 0, ut.z - TP.z).normalize(), r = V(d.z, 0, -d.x);
      s.shot({ p: [b.clone().addScaledVector(d, 2.3).addScaledVector(r, 1.1).setY(1.6), b.clone().addScaledVector(d, 1.8).addScaledVector(r, .8).setY(1.63)], l: b, fov: [34, 30], d: 4.4, ap: .5 }); yield 3.8; }
    yield* s.oyna('y6', 'kayit_sonrasi', K); s.bit(K);
    h.bak = null; h.duygu = null; a.look = null; a.duy?.('notr'); L.izle(); s.cut(false, .8); bitti = true; yanBitti(G, 'y6');
  } finally { for (const f of [B, A, Co]) f?.sil(); kayitModu(G, false); h.show(true); if (!a.sahte) a.vis = true; if (!bitti) L.izle(); h.bak = null; G.goal = goal; }
}
yanKaydet('y6', y6);
