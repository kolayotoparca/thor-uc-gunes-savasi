// GÖREV 1 — Çayın Soğuduğu Gün
// Asgard: uzaydan yaklaşan kamera, gün doğumunda çay sofrası (acilis), Loki'nin gelişi (loki_gelir), Heimdall'ın görüsü ve Bifröst (gorus).
// Midgard'ın kıyısı (harita 7): senaryonun üç hedefi; hareket, saldırı ve yıldırım yalnız ekran ipuçlarıyla öğretilir (senaryoda bu bölüme söz yazılmamış).
// Aşamalar: 1 Midgard'a varıldı · 2 bakış noktası · 3 krater incelendi · 4 alıştırma bitti · 5 ilk birlik yenildi (kapanış sahnesi kaldı)
import { V, S, C, R, vr, cl, mix, ss, run, PO, kur, kap, sofraDuzen, YER, uzay, devler, temizle, Bifrost, CYAN, LC, EMB, DUST } from './kit.js';
import { gait } from './rig.js';
import { gBasla, gKart, gTamam, gucTanit, hedefler, bekle, bolgede, kesifKoy, bifrost, telef } from './gortak.js';

const ISIK = [1.7, 1.08, .42], uzk = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const yonu = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);   // a'dan b'ye bakış yönü
// ara sahnede Thor'u p'ye yürütür. Sahne atlanırsa bekleme çalışmaz; son yer bekleyişin dışında konur
export function* yurut(G, p, hiz = 2.1, don = true) {
  const h = G.hero; if (don) h.yaw = yonu(h.pos, p); h.cbd = .25; h.cineF = fr => h.yuruF(fr, hiz);
  yield dt => { const d = uzk(p, h.pos), a = Math.min(d, hiz * dt); if (d < .06) return true; h.pos.x += (p.x - h.pos.x) / d * a; h.pos.z += (p.z - h.pos.z) / d * a; return false; };
  h.cineF = null; h.cbd = .35; h.pos.set(p.x, 0, p.z);
}
// dostları p'ye yürüten tik: L = [[oyuncu, hedef, hız, varınca yön], …]; dönen işlev her karede çağrılır, hepsi varınca true
export const yuruyenler = L => dt => { let n = 0; for (const [a, p, hz = 1.6, yw] of L) { const d = uzk(a.pos, p); if (d < .22) { a.v = 0; if (yw !== undefined) a.yaw += cl(Math.atan2(S(yw - a.yaw), C(yw - a.yaw)), -4 * dt, 4 * dt); n++; } else { a.yaw = yonu(a.pos, p); a.v = Math.min(hz, .5 + d * 1.6); } } return n === L.length; };
// Bifröst sütunları P noktalarına iner; parlamada gor() çağrılır (gelenler görünür olur), sonra sütunlar söner
export function* sutunIn(G, s, P, gor, sn = 1.15) {
  const hall = kap(G), B = [], t0 = hall.tick;
  if (!s.sk) { for (const p of P.slice(0, 5)) { const b = new Bifrost(G); B.push(b); hall.own.push(b); b.ac(p); } hall.tick = dt => { t0?.(dt); for (const b of B) b.tick(dt); }; }
  yield sn; if (!s.sk) { G.eng.G.uWhite.value.set(1, .94, 1, .85); G.cam.shake(.45); G.audio.play('impact', null, .7); for (const p of P) G.fx.smoke(V(p.x, 0, p.z), 8, 6, DUST, { size: 1.8, life: 1.8 }); }
  gor(); yield .7; for (const b of B) b.kapa();
}
// Thor'un ekibi sahaya: [loki, tyr, heimdall] P[i] = [x, z, yön]. Paket yoksa boş liste (sahneler Thor'la sürer)
export function ekip(G, P, kim = ['loki', 'tyr', 'heimdall']) {
  const E = {}; if (!G.A2) return E; kap(G);
  kim.forEach((k, i) => { try { const a = E[k] = G.allies.l.find(x => x.k === k) || G.allies.add(k); a.vis = true; a.v = 0; a.look = null; a.at(P[i][0], P[i][1], P[i][2] ?? 0, PO[['dur2', 'dur', 'dur3'][i % 3]]); a.hi?.(false); } catch (e) { console.error('ekip', k, e); } });
  return E;
}
// öğretim adımı: ipucu ekranda durur, hedefin altında ne yapılacağı yazar; yapılınca ya da süre dolunca geçilir
function* alis(G, s, H, ipucu, alt, kosul, max = 28) {
  let t = 0; G.ui.hint(ipucu); H.say(alt);
  yield dt => { t += dt; G.dersT = G.time + 1; if (!G.ui.ht) G.ui.hint(ipucu); return kosul(dt) || t > max; };
  if (G.ui.ht === ipucu) G.ui.hint(); G.audio.play('ok'); H.say(''); yield .6;
}
// yürürken sırayla gösterilen ipuçları: [[ipucu, koşul], …]. Dönen işlev her karede çağrılır; oyuncuyu durdurmaz
const dersler = (G, L, sure = 16) => { let i = 0, t = 0, su = null; return (dt, bitir) => { if (bitir || i >= L.length) { if (su && G.ui.ht === su) G.ui.hint(); su = null; return; } const [ip, ok] = L[i]; t += dt; G.dersT = G.time + 1; if (su !== ip || !G.ui.ht) { su = ip; G.ui.hint(ip); } const oldu = t > .8 && ok(dt); if (oldu || t > sure) { if (oldu) G.audio.play('ok', null, .7); if (G.ui.ht === ip) G.ui.hint(); su = null; i++; t = 0; } }; };

// ================================================================= ASGARD: uzaydan yaklaşma, çay, Loki, görü, Bifröst
function* asgard(G, s) {
  const h = G.hero, fx = G.fx, cu = G.cosmos.u, e = G.eng;
  const O = yield* kur(G, s, { heimdall: [...YER.heimdall, 'cay'], tyr: [...YER.tyr, 'cay'], loki: [-1.5, -9, 0, 'dur'] }, 'Asgard uyanıyor');
  if (!O) {   // dost modelleri inmedi: sözler Thor'un üstünde, kamera sofrada; görev yine de sürer
    h.show(true); h.pos.set(0, 0, 3.4); h.yaw = 0; h.gr = true; s.shot({ p: [V(-7.4, 3.4, -2.4), V(-4.2, 2.1, 1.4)], l: [V(1, 2.2, 14), V(0, 1.2, 6.4)], fov: [52, 44], d: 9, ease: 'lin' }); G.fade(0, .8); gKart(G, s, 'g01');
    const K = s.sahne({}); for (const an of ['acilis', 'loki_gelir', 'gorus']) yield* s.oyna('g01', an, K); s.bit(K); return [];
  }
  const hd = O.heimdall, ty = O.tyr, lk = O.loki, hall = G.allies.hall, D = sofraDuzen(G, O, ['heimdall', 'tyr']), dv = devler(G, 5), d0 = G.world.def;
  const DUN = V(40, -12, 430), GZ = V(-150, 60, -250) /* donuk bakış: önünün 30° sağına, uzağa. Hem sahnenin kendi çekimleri hem söz yakın çekimleri yüzünü görür (eski hedef sırtının ardındaydı: ensesi görünüyordu) */, UZ = [[-52, -44, 210, 2.6, 6.2], [104, -76, 300, 3.6, 8.5], [-128, -20, 330, 2.3, 8.5], [30, 74, 330, 3.1, 6], [188, 10, 400, 4.0, 10]];
  // gökte süzülen ışıklar: sarayların ve yolun üstünde ağır ağır yükselen altın fenerler
  const FEN = [...Array(22)].map((_, i) => ({ x: (i % 2 ? 1 : -1) * (8 + R() * 78), z: -20 + R() * 150, y: 10 + R() * 40, f: R() * 6.3, b: 1.2 + R() * 1.8 }));
  let gk = 0, gh = .5, gv = 14, uz = 0, ut = 0, vis = null, lokiVar = false, elde = false, lkH = null, lkY, gn = 0, donuk = false;
  // gün doğumu: k = 0 güneş ufukta ve kızıl, k = 1 haritanın olağan sabahı
  const sabah = k => { const c = d0.sunC.map((v, i) => mix([1, .56, .28][i], v, k)); e.sunDir.set(-.55, mix(.075, .47, k), .42).normalize(); e.sun.intensity = d0.sunI * mix(.6, 1, k); e.sun.color.setRGB(...c); e.shared.uSunC.value.set(...c).multiplyScalar(e.sun.intensity * .28); };
  // Heimdall'ın görüsü: Midgard uzaydan. n = 1 kararan gök · 2 inenler · 3 dev silüetler
  const gorAc = n => { if (uz) return; uz = n; ut = 0; vis = hall.g.children.map(c => c.visible); if (dv) dv.m.userData.uz = 1; uzay(G, O, 1, { mode: 0, c: DUN, r: 150, gr: [1.5, .36, .09] }); cu.uImp.value.set(-.35, .25, -.9).normalize(); cu.uCr.value = [.03, .10, .16][n - 1]; if (!s.sk) { fx.clear(); e.G.uWhite.value.set(1, .86, .62, .8); G.audio.play('well', null, .8); } };
  const gorKapa = () => { if (!uz) return; uz = 0; uzay(G, O, 0); hall.g.children.forEach((c, i) => { if (vis && vis[i] !== undefined) c.visible = vis[i]; }); if (dv) for (let i = 0; i < 5; i++) dv.koy(i, 0, -9e3, 0, 0, 1); lk.vis = lokiVar; h.show(true); if (!elde) h.mace.visible = false; sabah(gk); if (!s.sk) e.G.uWhite.value.set(1, .9, .7, .6); };
  hall.tick = dt => {
    D.tick(dt); O.bf.tick(dt); const t = G.time;
    const as = G.world.i === 6; if (gk !== gh) { gk += Math.sign(gh - gk) * Math.min(Math.abs(gh - gk), dt / gv); } if (!uz && as) sabah(gk);
    if (!uz && as) for (const f of FEN) { const y = f.y + ((t * .35 + f.f * 4) % 16); fx.p(2, f.x + S(t * .21 + f.f) * 2.4, y, f.z + C(t * .17 + f.f) * 2.4, 0, .25, 0, Math.max(.16, dt * 3), f.b, f.b, 0, 0, ISIK); }
    if (lkH) { const d = uzk(lk.pos, lkH); if (d < .2) { lk.v = 0; lkH = null; if (lkY !== undefined) lk.yaw = lkY; } else { lk.yaw = yonu(lk.pos, lkH); lk.v = Math.min(1.55, .4 + d * 1.5); } }
    if (uz > 0) { ut += dt; cu.uCr.value = Math.min(.26, cu.uCr.value + dt * .012);
      if (uz === 2) for (let i = 0; i < 9; i++) { const k = ((ut * .16 + i * .37) % 1), a = i * 2.4, p = V(DUN.x + S(a) * (150 + 240 * (1 - k)) * .8 - 60, DUN.y + 90 + 210 * (1 - k), DUN.z - 150 - 120 * (1 - k) + C(a) * 60); fx.p(2, p.x, p.y, p.z, 0, 0, 0, Math.max(.12, dt * 3), 5.5, 2, 0, 0, [2.4, .7, .22]); fx.p(2, p.x, p.y + 9, p.z - 3, 0, 0, 0, Math.max(.12, dt * 3), 3, 1, 0, 0, [1.4, .4, .12]); }
      if (uz === 3 && dv) UZ.forEach(([x, y, z, yw, bo], i) => dv.koy(i, x + S(ut * .2 + i) * 2, y - ut * 1.6, z + ut * 1.2, yw + ut * .02, bo, .10 * S(ut * .3 + i), .16 * S(i * 2.1) + ut * .01)); }
  };
  lk.vis = false; D.otur(); h.bak = V(0, 1.3, 7.42); h.duygu = 'huzur'; hd.look = ty.look = V(0, 1.4, 4.58); sabah(0); G.sky.full?.();
  // ---- 1) uzayın derinlikleri: sarmal gökada, kamera Asgard'ın yıldızına doğru süzülür
  uz = -1; uzay(G, O, 1, { mode: 1, c: V(0, 0, 460), r: 210 }); s.music('m_cay');
  s.shot({ p: [V(-60, 210, -190), V(-14, 96, 40)], l: [V(0, 0, 460), V(0, -24, 470)], fov: [56, 46], d: 7.5, ease: 'lin', ap: 0, hand: .3 }); G.fade(0, .5);
  yield 5.2;
  if (!s.sk) { e.G.uWhite.value.set(1, .93, .74, 1.15); G.audio.play('rise', null, .7); }
  uz = 0; uzay(G, O, 0); lk.vis = false; h.show(true); h.mace.visible = false; sabah(gk = 0); gh = .34; gv = 26;
  // ---- 2) Asgard gün doğumunda: altın saraylar, kuleler, gökte süzülen ışıklar
  s.shot({ p: [V(52, 96, -250), V(24, 30, -118)], l: [V(-8, 22, 60), V(-4, 13, 70)], fov: [54, 48], d: 9, ease: 'lin', ap: 0, hand: .4 });
  yield 1.5; gKart(G, s, 'g01'); yield 5.2;
  s.shot({ p: [V(26, 26, 38), V(6, 21, 62)], l: [V(-52, 26, 104), V(-66, 24, 106)], fov: [50, 44], d: 7, ease: 'lin', ap: 0, hand: .4 }); yield 4.6;
  s.shot({ p: [V(-10, 15, 20), V(-7.4, 3.4, -2.4)], l: [V(40, 20, 100), V(1, 2.0, 12)], fov: [52, 50], d: 4.6, ap: 0, hand: .4 }); yield 4.4;
  // ---- 3) gözlem terası: Thor, Heimdall ve Tyr çay içiyor
  s.shot({ p: [V(-7.4, 3.4, -2.4), V(-4.2, 2.1, 1.4)], l: [V(1, 2.0, 12), V(0, 1.2, 6.4)], fov: [50, 44], d: 5.5, ease: 'lin', ap: .1 }); yield 3.4;
  const Th = { otur: 1, elDolu: 1 }, HD = { a: hd, otur: 1, elDolu: 1 }, TY = { a: ty, otur: 1, elDolu: 1 }, MASA = { p: [V(.9, 1.35, 4.7), V(.7, 1.25, 4.9)], l: V(-.1, .74, 5.9), fov: [40, 34], ap: .6 };
  { const K = s.sahne({ kisi: { Heimdall: HD, Tyr: TY, Thor: Th }, nesne: { acilis: MASA } }); yield* s.oyna('g01', 'acilis', K); s.bit(K); }
  // Thor güler
  h.duygu = 'sevinc'; ty.duy('gulus', .5); hd.duy('gulus', .7); s.shot({ p: [V(1.05, 1.44, 5.95), V(.95, 1.43, 5.8)], l: V(0, 1.36, 4.6), fov: [35, 32], d: 3, ease: 'lin', ap: .5, hand: .5 }); yield 1.7;
  // ---- 4) Loki terasa girer, masaya yaklaşır
  const K = s.sahne({ tut: false, kisi: { Heimdall: HD, Tyr: TY, Loki: lk, Thor: Th },
    genis: K => K.an === 'loki_gelir' ? { p: [V(1.0, 1.55, 7.35), V(.95, 1.52, 7.1)], l: [V(-1.3, 1.3, 2.0), V(-1.5, 1.3, 3.0)], fov: [42, 39], ap: .06 }   /* Thor önde, Loki ardından girer: ön plan bulanık sırtlarla dolmaz */
      : gn > 1 ? { p: [V(-5.2, 1.05, -2.2), V(-4.6, 1.15, -1.4)], l: [V(-.4, 1.9, 5.2), V(-.4, 2.6, 5.4)], fov: [52, 47], ap: 0 } : { p: [V(5.4, 1.5, 1.2), V(4.9, 1.45, 1.7)], l: [V(-.4, 1.5, 5.6), V(-.2, 1.5, 5.8)], fov: [46, 43], ap: .1 },
    on: {
      'loki_gelir': () => { lokiVar = true; lk.vis = true; lk.at(-1.5, -7.5, 0, PO.dur); lk.duy('alay', .8); lkH = V(-2.0, 0, 1.0); lkY = .5; },
      'loki_gelir#1': function* () { lkH = V(-2.35, 0, 4.5); lkY = 1.0; s.shot({ p: [V(-5.2, 1.25, 1.2), V(-4.9, 1.3, 2.2)], l: () => V(lk.pos.x, 1.45, lk.pos.z), fov: [40, 37], d: 3, ease: 'lin', ap: .4, hand: .6 }); yield 2.2; lkH = null; lk.v = 0; lk.at(-2.35, 4.5, 1.0, PO.dur2); },
      // Heimdall bir yudum alır, bir anda durur, fincanı masaya bırakır; yüzü değişir
      'gorus': function* () {
        const c = D.L.find(c => c.a === hd); for (const q of D.L) { q.t = 1e9; q.i = 0; } D.el = 'cay'; ty.set(PO.cay, .6); h.duygu = null;
        s.shot({ p: [V(-1.3, 1.44, 5.95), V(-1.08, 1.43, 6.2)], l: V(0, 1.34, 7.36), fov: [35, 31], d: 7, ease: 'lin', ap: .6, hand: .5 });
        if (c) c.i = 1; hd.set(PO.cay2, .6); hd.duy('huzur', .5); yield 1.7;
        donuk = true; s.music('none'); hd.duy('saskin', .8); hd.look = GZ.clone(); if (!s.sk) G.audio.play('well', null, .5); yield 1.3;
        if (c) c.i = 0; hd.set(PO.cay, 1.0); yield .9;
        if (c) { const i = D.L.indexOf(c); if (i >= 0) D.L.splice(i, 1); c.m.visible = true; c.m.position.set(.07, .702, 6.62); c.m.rotation.set(0, 0, 0); } hd.set(PO.cay3, .8); hd.duy('korku', .85); if (!s.sk) G.audio.play('clang', V(0, .8, 6.6), .25); yield 1.1;
      },
      // Heimdall cevap vermez
      'gorus#1': function* () { ty.duy('azim', .6); s.shot({ p: [V(-.55, 1.42, 5.75), V(-.42, 1.41, 6.0)], l: V(0, 1.35, 7.38), fov: [30, 27], d: 3, ease: 'lin', ap: .8, hand: .8 }); yield 1.5; },
      // görü 1: Midgard'ın göğü kararıyor; sonra Thor ayağa kalkar (çekici henüz yerde)
      'gorus#4': function* () {
        gorAc(1); s.shot({ p: [V(-10, 4, -24), V(-5, 7, -10)], l: [V(18, 8, 340), V(24, 2, 340)], fov: [48, 45], d: 5, ease: 'lin', ap: 0, hand: .6 }); yield 3.0; gorKapa();
        D.kalk(); Th.otur = Th.elDolu = 0; h.pos.set(0, 0, 3.4); h.yaw = 0; h.gr = true; h.cbd = .55; h.calm = true; G.elDolu = 1; h.mace.visible = false; D.mj.visible = true; h.duygu = 'korku';
        s.shot({ p: [V(1.9, .95, 5.4), V(1.7, 1.25, 5.2)], l: [V(0, 1.2, 3.6), V(0, 1.62, 3.4)], fov: [40, 36], d: 1.6, ap: .4, hand: .8 }); yield .9;
      },
      // Thor'un gülümsemesi kaybolur; görü 2: bir şeyler Midgard'a iniyor
      'gorus#6': function* () {
        h.duygu = 'azim'; s.shot({ p: [V(.75, 1.66, 4.75), V(.66, 1.66, 4.6)], l: V(0, 1.66, 3.4), fov: [30, 27], d: 2.4, ease: 'lin', ap: .8, hand: .8 }); yield 1.3;
        gorAc(2); s.shot({ p: [V(8, 13, 12), V(2, 9, 30)], l: [V(26, 30, 340), V(30, 6, 340)], fov: [46, 42], d: 5, ease: 'lin', ap: 0, hand: .7 }); yield 3.4; gorKapa();
      },
      // görü 3: uzaklarda devasa metalik silüetler; dönüşte Heimdall ve Tyr de ayaktadır
      'gorus#7': function* () {
        gorAc(3); if (!s.sk) { G.audio.play('horn', null, .8); G.audio.play('rumble', null, .7); }
        s.shot({ p: [V(-12, 2, -30), V(-2, 8, -4)], l: [V(10, -6, 300), V(26, -2, 340)], fov: [50, 44], d: 6, ease: 'lin', ap: 0, hand: 1.2 }); yield 4.6; gorKapa();
        { const c = D.L.find(c => c.a === ty); if (c) { D.L.splice(D.L.indexOf(c), 1); c.m.visible = true; c.m.position.set(.62, .702, 6.04); c.m.rotation.set(0, 0, 0); } }
        hd.at(-2.15, 7.75, 0, PO.dur); hd.yaw = yonu(hd.pos, h.pos); ty.at(2.55, 5.3, 0, PO.dur2); ty.yaw = yonu(ty.pos, h.pos); HD.otur = HD.elDolu = TY.otur = TY.elDolu = 0; hd.look = GZ.clone(); lk.set(PO.dur, .5); s.music('m_midgard');
      },
      'gorus#8': () => { donuk = false; hd.look = null; }, 'gorus#11': () => { gn = 1; },
      // Thor Mjölnir'i eline alır
      'gorus#12': function* () {
        const mj = D.mj, a = mj.position.clone(), el = () => h.rig.world('handR', V(0, -.06, .03)); gn = 2;
        s.shot({ p: [V(-2.9, .62, 2.5), V(-2.5, .8, 2.9)], l: [V(-.9, .8, 3.85), V(-.35, 1.15, 3.55)], fov: [38, 34], d: 2.2, ease: 'lin', ap: .5, hand: .8 });
        h.bak = a.clone(); h.jest?.oyna('elUzat', { d: 1.5, sag: true }); if (!s.sk) G.audio.play('servo', a, .5);
        yield run(.75, () => { if (R() < .5) fx.bolt(a, V(a.x + vr(.5), a.y + vr(.5), a.z + vr(.5)), { w: .02, k: 4, seg: 10, jag: .2, life: .12 }); });
        yield run(.34, t => { const k = ss(t, 0, .34); mj.position.lerpVectors(a, el(), k * k); mj.rotation.z += .5; fx.p(0, mj.position.x, mj.position.y, mj.position.z, vr(2), vr(2), vr(2), .3, .05, .01, 2, 0, CYAN); });
        mj.visible = false; G.elDolu = 0; h.calm = false; elde = true; h.show(true); h.bak = null; K.tut = true; h.tutK = 'hazir';
        if (!s.sk) { const p = el(); G.audio.play('thunder', null, .8); G.audio.play('clang', p, .6); fx.burst(p, 1.8, CYAN, .45, 1); fx.sparks(p, 22, 6, CYAN); fx.light(p, LC, 520, .5, 34); G.cam.shake(.4); G.sky.flash(V(0, .6, 1).normalize(), 1.1); }
        yield 1.0;
      },
    } });
  { const kh = K.kisi.Heimdall, b0 = kh.bak.bind(kh); kh.bak = (q, g) => donuk ? b0(GZ.clone(), 0) : b0(q, g); }   // görü sürerken Heimdall'ın bakışı uzakta kalır
  yield* s.oyna('g01', 'loki_gelir', K);
  // hepsi kısa süreliğine güler
  lkH = null; lk.v = 0; lokiVar = true; lk.vis = true; lk.at(-2.35, 4.5, 1.0, PO.dur2); h.duygu = 'sevinc'; hd.duy('sevinc', .8); ty.duy('gulus', .7); lk.duy('sevinc', .8);
  s.shot({ p: [V(3.6, 1.6, 2.4), V(3.2, 1.55, 2.9)], l: V(-.5, 1.3, 5.9), fov: [44, 41], d: 3, ease: 'lin', ap: .2, hand: .5 }); yield 1.8;
  yield* s.oyna('g01', 'gorus', K);
  // sahne atlandıysa da herkes ayakta, çekiç elde, görü kapalı
  gorKapa(); donuk = false; if (!elde) { D.kalk(); D.mj.visible = false; G.elDolu = 0; h.calm = false; elde = true; h.show(true); } Th.otur = Th.elDolu = 0; h.pos.set(0, 0, 3.4); h.yaw = 0; h.gr = true; h.cbd = undefined;
  hd.at(-2.15, 7.75, yonu(V(-2.15, 0, 7.75), h.pos), PO.dur3); ty.at(2.55, 5.3, yonu(V(2.55, 0, 5.3), h.pos), PO.dur2); lk.at(-2.35, 4.5, 1.0, PO.dur2); s.bit(K); h.tutK = 'hazir';
  // gökkuşağı renklerinde devasa bir ışık patlar; hepsi ışınlanır
  if (!s.sk) { G.sky.flash(V(0, 1, .2).normalize(), 1.6, [1.4, 1.1, 1.9]); G.cam.shake(.6); }
  return [hd, ty, lk];
}

// ================================================================= MIDGARD'IN KIYISI
// varış: dört sütun yıkık köprüye iner, ekip belirir; Heimdall kuzeyi gösterir
function* varis(G, s, N) {
  const h = G.hero, v = N.varis, P = [[0, 0], [-2.9, -1.7], [3.0, -1.4], [.5, -3.8]].map(([x, z]) => V(v.x + x, 0, v.z + z));
  const E = ekip(G, P.slice(1).map(p => [p.x, p.z, 0])), L = Object.values(E); for (const a of L) a.vis = false;
  h.show(false); h.pos.copy(P[0]); h.yaw = 0; h.gr = true; h.cc = 'look'; s.music('m_midgard');
  s.shot({ p: [V(v.x - 15, 11, v.z - 26), V(v.x - 10, 7, v.z - 18)], l: [V(v.x + 4, 5, v.z + 60), V(v.x + 2, 3, v.z + 40)], fov: [54, 48], d: 7, ease: 'lin', ap: 0, hand: .5 }); G.fade(0, 1.2); yield 2.6;
  s.shot({ p: [V(v.x + 6.2, 1.2, v.z + 8.8), V(v.x + 5.2, 1.5, v.z + 7.4)], l: V(v.x, 1.7, v.z - 1.2), fov: [50, 44], d: 5, ease: 'lin', hand: .6 });
  yield* sutunIn(G, s, P, () => { h.show(true); for (const a of L) a.vis = true; });
  h.duygu = 'saskin'; h.bak = V(v.x + 30, 8, v.z + 80); for (const [i, a] of L.entries()) a.look = V(v.x + (i - 1) * 40, 6, v.z + 70); yield 1.6;
  // Thor çevresine bakar: duman, yıkık köprü, sessizlik
  s.shot({ p: [V(v.x + 1.0, 1.66, v.z + 2.5), V(v.x + .8, 1.66, v.z + 2.2)], l: V(v.x, 1.66, v.z), fov: [31, 28], d: 3.4, ease: 'lin', ap: .8, hand: .7 }); h.duygu = 'huzun'; h.bak = V(v.x - 40, 6, v.z + 60); yield 1.5; h.bak = V(v.x + 46, 10, v.z + 70); yield 1.6;
  // Heimdall kuzeyi gösterir: gidilecek nokta
  s.shot({ p: [V(v.x - 2.6, 2.6, v.z - 10.6), V(v.x - 2.2, 2.5, v.z - 10.0)], l: [V(v.x + 2, 2.6, v.z + 30), V(v.x + 1.4, 3.2, v.z + 42)], fov: [50, 46], d: 4.5, ease: 'lin', ap: 0, hand: .5 });   // ekip net ve kadrajın içinde: eskiden bulanık kalıp alt kenarda kesiliyordu
  E.heimdall?.jest?.oyna('isaret', { d: 2.6, sag: true }); if (E.heimdall) E.heimdall.look = V(N.bakis.x, 3, N.bakis.z); h.bak = V(N.bakis.x, 3, N.bakis.z); yield 1.5; h.jest?.oyna('basSalla', { d: 1.1 }); h.duygu = 'azim'; yield 1.5;
  h.bak = null; h.duygu = null; h.tutK = null; bekcile(E, v);   // tutuş serbest: yoksa ilk yürüyüş boyunca çekiç 'hazir' tutuşta kilitli kalırdı
}
// ekip varış noktasında kalır (Tyr: "Ne olduğunu öğrenmeden bir adım bile atmamalıyız"); Thor öncü gider
const bekcile = (E, v) => { if (E.loki) { E.loki.set(PO.dur2, .8); E.loki.look = V(v.x - 40, 4, v.z + 30); } if (E.tyr) { E.tyr.set(PO.dur, .8); E.tyr.look = V(v.x + 50, 5, v.z + 40); } if (E.heimdall) { E.heimdall.set(PO.dur3, .8); E.heimdall.look = V(v.x, 9, v.z + 90); } };
const ekipVaris = (G, N) => { const v = N.varis, E = ekip(G, [[-2.9, -1.7], [3.0, -1.4], [.5, -3.8]].map(([x, z]) => [v.x + x, v.z + z, 0])); bekcile(E, v); return E; };

// kapanış: ekip Thor'a yetişir, Bifröst hepsini şehrin içine taşır (Görev 2 "Bifrost ışığı söner" diye açılır)
function* kapanis(G, s, N) {
  const h = G.hero; let t = 0; yield dt => (t += dt) > 3 || h.gr && !['down', 'ult', 'dive'].includes(h.st);
  s.again = false; s.cut(true); temizle(G); const m = N.ilkSavas, d = uzk(h.pos, m); if (d > 16) h.pos.set(m.x + (h.pos.x - m.x) / d * 16, 0, m.z + (h.pos.z - m.z) / d * 16); h.pos.y = 0; h.gr = true;
  const p = h.pos.clone(), kz = V(N.merkez?.x ?? 0, 6, N.merkez?.z ?? 22); h.yaw = yonu(p, kz); h.cc = 'look'; h.tutK = 'yer'; h.duygu = 'huzun'; h.bak = kz;
  const f = V(S(h.yaw), 0, C(h.yaw)), r = V(C(h.yaw), 0, -S(h.yaw)), Q = (a, b, y = 0) => p.clone().addScaledVector(f, a).addScaledVector(r, b).setY(y);
  const son = [Q(-2.6, -2.4), Q(-2.2, 2.6), Q(-4.2, .3)], E = ekip(G, son.map(q => { const b = q.clone().addScaledVector(f, -8.5); return [b.x, b.z, h.yaw]; })), L = Object.values(E);
  s.music('m_midgard'); s.shot({ p: [Q(-3.4, 1.9, .9), Q(-2.6, 1.5, 1.3)], l: [Q(6, 0, 3.2), Q(40, 0, 9)], fov: [44, 50], d: 5, ease: 'lin', ap: .2, hand: .6 }); yield 2.2;
  s.shot({ p: [Q(5.6, 2.6, 1.3), Q(4.6, 2.0, 1.45)], l: [Q(-3, 0, 1.4), Q(-1.5, 0, 1.5)], fov: [46, 42], d: 4.5, ease: 'lin', ap: .2, hand: .5 });
  yield yuruyenler(L.map((a, i) => [a, son[i], 2.3, h.yaw])); for (const [i, a] of L.entries()) { a.v = 0; a.at(son[i].x, son[i].z, h.yaw, PO.dur); a.look = kz; }
  h.bak = null; h.duygu = 'azim'; h.tutK = 'hazir'; yield .6; E.heimdall?.jest?.oyna('elKaldir', { d: 2, sag: true }); yield .9;
  yield* bifrost(G, s, undefined, { kim: L, tunel: false, inis: false, bekle: 1.1 });
  s.cut(false, 0); G.fd = 1; G.fade(1, 9); G.ui.hud(false);
}

export function* g01(G, s) {
  const h = G.hero, H = hedefler(G, s, 'g01'); let asg = false;
  try {
    const a = yield* gBasla(G, s, 'g01', { kart: false, tanit: false });
    if (a < 1) {
      asg = true; const kim = yield* asgard(G, s);
      yield* bifrost(G, s, 'sehir', { kim, inis: false, bekle: 1.3 }); asg = false; G.allies.clear(); G.elDolu = 0; h.calm = false; h.cineF = null; h.show(true);
      yield* varis(G, s, G.world.w.set.N); s.cut(false, .9); s.as(1);
    } else {
      yield* bifrost(G, s, 'sehir', { kalkis: false, tunel: false, inis: false }); const N = G.world.w.set.N, p = [N.varis, N.varis, N.bakis, N.krater, N.ilkSavas, N.ilkSavas][Math.min(a, 5)];
      h.pos.set(p.x - (a === 3 ? 3 : 0), 0, p.z - (a >= 4 ? 9 : 0)); h.yaw = G.cam.yaw = a === 3 ? yonu(h.pos, N.ilkSavas) : 0; ekipVaris(G, N); s.music('m_midgard'); G.fd = 1; G.fade(0, 1.2);
    }
    const N = G.world.w.set.N, KM = N.kraterMerkez || V(N.krater.x + 14, -5, N.krater.z - 3); let e = null;
    kesifKoy(G, 'acil_1', N.kesif[0]); G.maxTok = 0;
    // ---- 1) Heimdall'ın gösterdiği noktaya ulaş: yürüme, bakış, koşu, atılma, zıplama
    if (a < 2) {
      H.ac(0); let yol = 0, at = 0, zp = 0, ls = '', p0 = h.pos.clone();
      const ders = dersler(G, [['[up] ile yürü, [look] ile çevrene bak', () => { yol += Math.min(1, uzk(h.pos, p0)); p0.copy(h.pos); return yol > 7; }], ['[dash] basılı tut: koş. Kısa bas: atıl', () => { if (h.st === 'dash' && ls !== 'dash') at++; ls = h.st; return at >= 1 || Math.hypot(h.vel.x, h.vel.z) > 8.6; }], ['[jump] ile zıpla. Havadayken bir daha bas: çekiçle uç', () => { if (h.pos.y > .7) zp = 1; return zp && h.gr; }]]);
      yield* bekle(G, s, dt => { ders(dt); return uzk(h.pos, N.bakis) < 4.5 && h.pos.y < 3; }, { isaret: N.bakis, r: 3 }); ders(0, true);
      // bakış: çökmüş üst geçidin ucundan şehir
      let t = 0; yield dt => (t += dt) > 2 || h.gr; s.again = false; s.cut(true); const b = N.bakis; h.pos.set(b.x, 0, b.z); h.yaw = 0; h.gr = true; h.duygu = 'huzun'; h.tutK = 'yer'; h.bak = V(b.x + 10, 12, b.z + 90);
      s.shot({ p: [V(b.x - 2.4, 1.5, b.z - 4.2), V(b.x - 1.5, 2.2, b.z - 2.6)], l: [V(b.x, 1.6, b.z), V(b.x + 6, 10, b.z + 70)], fov: [42, 52], d: 4.5, ap: .2, hand: .6 }); if (!s.sk) G.audio.play('rumble', null, .5); yield 3.4;
      s.shot({ p: [V(b.x + 5, 15, b.z - 9), V(b.x + 12, 24, b.z + 6)], l: [V(b.x + 8, 8, b.z + 70), V(b.x + 22, 2, b.z + 60)], fov: [52, 56], d: 5.5, ease: 'lin', ap: 0, hand: .5 }); yield 4.0;
      s.shot({ p: [V(b.x + 1.1, 1.64, b.z + 2.6), V(b.x + .9, 1.64, b.z + 2.3)], l: V(b.x, 1.64, b.z), fov: [30, 27], d: 3, ease: 'lin', ap: .8, hand: .7 }); h.duygu = 'aci'; h.bak = V(KM.x, 4, KM.z); yield 1.8;
      h.bak = null; h.duygu = null; h.tutK = null; s.cut(false, .9); H.tamam(0); s.as(2);
    }
    // ---- 2) Dünya'daki yıkımın kaynağını araştır: krater ve yanan iniş kapsülü
    if (a < 3) {
      H.ac(1); H.say('Dumanı izle: kratere git');
      const ders = dersler(G, [['Hedef okunu izle. [dash] basılı tutarak koşabilirsin', () => uzk(h.pos, N.krater) < 22], ['Mavi halkanın içine gir', () => false]], 12);
      yield* bekle(G, s, dt => { ders(dt); return uzk(h.pos, N.krater) < 4.2 && h.pos.y < 3; }, { isaret: N.krater, r: 3 }); ders(0, true); H.say('');
      let t = 0; yield dt => (t += dt) > 2 || h.gr; s.again = false; s.cut(true); const k = N.krater, yw = yonu(k, KM), f = V(S(yw), 0, C(yw)), r = V(C(yw), 0, -S(yw)), Q = (a, b, y) => V(k.x + f.x * a + r.x * b, y, k.z + f.z * a + r.z * b);
      h.pos.set(k.x, 0, k.z); h.yaw = yw; h.gr = true; h.duygu = 'saskin'; h.bak = KM.clone(); h.tutK = 'yer'; s.music('none');
      s.shot({ p: [Q(-3.6, 1.6, 2.2), Q(-2.4, 1.2, 2.6)], l: [Q(4, 0, .4), Q(12, 0, -3.5)], fov: [46, 42], d: 4, ease: 'lin', ap: .2, hand: .7 }); yield 2.2;
      // diz çöker, kavrulmuş toprağa dokunur
      h.cbd = .7; h.cineF = fr => fr.set(PO.diz); h.duygu = 'huzun'; s.shot({ p: [Q(.8, -3.0, 1.1), Q(.6, -2.6, 1.0)], l: Q(.3, 0, .78), fov: [38, 35], d: 3.2, ease: 'lin', ap: .5, hand: .7 }); yield 2.4;
      // kapsül: yıkımı getiren şey. Gövdesi hâlâ kızgın, içi boş
      s.shot({ p: [V(KM.x - 8, KM.y + 9.5, KM.z + 7), V(KM.x - 5.5, KM.y + 7, KM.z + 4.6)], l: [V(KM.x + 1.5, KM.y + 3, KM.z - 1), V(KM.x + 1.5, KM.y + 4.5, KM.z - 1)], fov: [46, 40], d: 4.5, ease: 'lin', ap: .2, hand: .8 });
      if (!s.sk) G.audio.play('servo', V(KM.x, KM.y + 4, KM.z), .8);
      yield run(3.4, (t, dt) => { const q = V(KM.x + 1.5, KM.y + 5, KM.z - 1); if (R() < .35) G.fx.sparks(V(q.x + vr(1.6), q.y + vr(2), q.z + vr(1.6)), 4, 4, EMB, { up: 2 }); G.fx.light(q, [1, .3, .08], 160 + 120 * S(t * 7), .08, 30); });
      // gökten ilk birlik iner
      h.cineF = null; h.cbd = .5; h.duygu = 'azim'; h.tutK = 'hazir'; const m = N.ilkSavas; h.yaw = yonu(h.pos, m); h.bak = V(m.x, 9, m.z);
      if (!s.sk) { G.audio.play('horn', null, .7); G.cam.shake(.3); }
      s.shot({ p: [Q(-2.8, 3.4, 1.3), Q(-3.6, 3.0, 1.2)], l: [V(m.x, 26, m.z), V(m.x, 3, m.z)], fov: [50, 46], d: 2.6, ap: 0, hand: 1.4 }); yield .8;
      e = G.spawn('tepe', m.x + 2, m.z + 4, { s: 1 }); yield 2.6;
      h.bak = null; h.duygu = null; h.tutK = null; h.cbd = undefined; s.cut(false, .8); s.music('m_savas'); H.tamam(1); s.as(3);
    }
    // ---- 3) İlk Sentinel birlikleriyle savaş: önce tek Sentinel üstünde alıştırma, sonra ilk birlik
    if (a < 4) {
      H.ac(2); s.music('m_savas'); G.maxTok = 0; const m = N.ilkSavas;
      if (!e || e.dead || e.free) e = G.spawn('tepe', m.x + 2, m.z + 4, { s: 1 }); e.floor = .4; e.d = { ...e.d, atk: ['slam'] };
      { let t = 0; yield dt => (t += dt) > 6 || e.st === 'walk' || e.dead; }
      const isr = dt => { G.goal = uzk(h.pos, e.pos) > 26 && !e.dead ? V(e.pos.x, 3, e.pos.z) : null; };
      h.hits = 0; let c4 = 0, lc = 0, hv = 0, th = 0, cs = 0;
      yield* alis(G, s, H, '[attack] arka arkaya: dördüncü vuruş yere iner', 'Alıştırma: dört vuruşluk diziyi tamamla', dt => { isr(dt); if (h.st === 'attack' && h.combo === 4 && lc !== 4) c4++; lc = h.st === 'attack' ? h.combo : 0; return c4 >= 1 && h.st !== 'attack'; });
      yield* alis(G, s, H, '[heavy] basılı tut, çekiç parlayınca bırak', 'Alıştırma: ağır vuruşu doldurup indir', dt => { isr(dt); if (h.st === 'heavy' && h.ck > .6) hv = 1; return hv && h.st !== 'heavy'; });
      yield* alis(G, s, H, '[aim] ile Mjölnir\'i fırlat. Saplanırsa yine [aim]: geri çağır', 'Alıştırma: çekici fırlat ve geri çağır', dt => { isr(dt); if (h.ms !== 'hand') th = 1; return th && h.ms === 'hand'; });
      h.storm = 100;
      yield* alis(G, s, H, '[cast] ile gökten yıldırım indir', 'Alıştırma: yıldırımı Sentinel\'in tepesine indir', dt => { isr(dt); h.storm = Math.max(h.storm, 40); if (h.st === 'cast' && h.t > .4) cs = 1; return cs && h.st !== 'cast'; });
      // yeni güç: Göğü Çağır
      gucTanit(G, s, 'call'); if (h.cd) h.cd.call = 0; { let t = 0, ok = 0; const ip = '[call] bas: göğü çağır, çekici yıldırımla doldur'; H.say('Alıştırma: göğü çağır, çekici yıldırımla doldur'); yield dt => { t += dt; isr(dt); G.dersT = G.time + 1; if (!G.ui.ht) G.ui.hint(ip); if (h.st === 'call' || h.pow > 0) ok = 1; return ok && h.st !== 'call' || t > 24; }; G.audio.play('ok'); H.say(''); G.ui.hint(); }
      // sarı halka: kalkanla karşıla ya da kaç; sonra bitir
      G.maxTok = 1; e.floor = 0;
      yield* alis(G, s, H, 'Sarı halka dolunca kolu iner: [shield] ile karşıla ya da [dash] ile kaç. Sersemleyince [heavy]: bitirici vuruş', 'Sentinel\'i yık', dt => { isr(dt); h.heal(dt * 4); return e.dead; }, 75);
      if (!e.dead) { e.floor = 0; try { e.hit(e.hp + 1e5, e.aim(V()), { kind: 'l', poise: 999, dir: V(0, 0, 1) }); } catch { } if (!e.dead) e.die?.(); }
      G.goal = null; s.as(4);
    }
    if (a < 5) {
      H.ac(2); const m = N.ilkSavas, k0 = G.stat.kills; let n = -1; G.ui.hint(); h.heal(40);
      if (!s.sk) { G.audio.play('horn', null, .6); G.ui.toast('İlk Sentinel birliği', 2.6); }
      yield* s.wave(['tepe', 'kuz', 'tepe', 'kuz', 'kuz', 'tepe'], { max: 2, tok: 1, mus: 'm_savas', yer: [m.x, m.z, 22], her: () => { const k = G.stat.kills - k0; if (k !== n) H.say(`Yıkılan: ${n = k} / 6`); G.goal = uzk(h.pos, m) > 46 ? V(m.x, 2, m.z) : null; } });
      G.goal = null; H.tamam(2); s.music('m_midgard'); s.as(5);
      yield* gTamam(G, s, 'g01');
    }
    yield* kapanis(G, s, N);
  } finally { if (asg && G.world.i === 6) G.world.set(6); telef(G); G.allies.clear(); }
}
