// GÖREV 3 — Yıldızlar Birer Birer Sönüyor
// Ekip Bifröst'le Asgard'a döner; gözlem salonunda evrenler haritası açılır, ışıklar birer birer söner, cadı mührü belirir (acilis, muhur, karar).
// Sonra Asgard'da serbest dolaşım: Tyr eğitim alanında (yan görev 3), Odin'in eski odası (yan görev 5), eski savaş alanı (yan görev 7),
// Loki, Tyr ve Heimdall'ın yanından geçerken havuzdaki atışmalar; Heimdall'ın açtığı Bifröst'e girince görev biter.
// Bu dosyanın yan görevleri: y3 Savaşçının Yemini, y5 Babanın Mirası, y7 Kırılmış Mjölnir. Odin'in bedeni yoktur: ses, ışık ve iki kuzgun.
import * as T from 'three';
import { V, S, C, R, vr, cl, mix, PO, N as AD, kap, karart, karsi, temizle, compile, Bifrost } from './kit.js';
import { gait } from './rig.js'; import { GOREV } from './senaryo.js';
import { gBasla, gKart, gTamam, hedefler, bekle, yoldas, kesifKoy, yanKoy, yanKaydet, yanBitti, havuz, adla, bifrost, telef } from './gortak.js';
import { hedefKoy } from './hedef.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yon = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), yuk = (p, y = 1.65) => V(p.x, y, p.z), ek = (p, x = 0, y = 0, z = 0) => V(p.x + x, (p.y || 0) + y, p.z + z);
// bir yerin kendi eksenleri: c merkez, g girişe doğru bir nokta (yerel +z). f(x, z, y) -> dünya noktası
const yerel = (c, g) => { const l = Math.hypot(g.x - c.x, g.z - c.z) || 1, zx = (g.x - c.x) / l, zz = (g.z - c.z) / l; return (x, z, y = 0) => V(c.x + zz * x + zx * z, y, c.z - zx * x + zz * z); };
const ODC = [2.5, 1.45, .4], ODL = [1, .72, .3], KOR = [2.6, .8, .2], MAV = [.5, 1.1, 2.5], MOR = [1.5, .45, 2.4];
// model paketi inmediyse oyun durmasın: görünmez vekil
const vekil = k => ({ k, ad: AD[k] || k, sahte: true, pos: V(), yaw: 0, vis: true, v: 0, look: null, at(x, z, y = 0) { this.pos.set(x, 0, z); this.yaw = y; return this; }, set() { return this; }, hi() { }, duy() { return this; }, jest: { oyna() { }, sus() { } } });
const oyuncu = (G, k, p, yaw = 0, poz = PO.dur) => { let a = G.allies.l.find(q => q.k === k); if (!a) try { if (G.A2) a = G.allies.add(k); } catch (e) { console.error('oyuncu', k, e); } if (!a) a = vekil(k); a.at(p.x, p.z, yaw, poz); a.vis = true; a.v = 0; a.look = null; return a; };
// ara sahnede yürüyüş: Thor adım döngüsüyle, dostlar kendi yürüyüşleriyle. Sahne atlanırsa varılacak yere konurlar
function* yuruT(G, q, v = 1.6, her) { const h = G.hero; let t = 0; h.yaw = yon(h.pos, q); h.cc = 'look'; h.cbd = .25; h.cineF = fr => h.yuruF(fr, v);
  yield dt => { t += dt; const x = q.x - h.pos.x, z = q.z - h.pos.z, d = Math.hypot(x, z), m = Math.min(d, v * dt); if (d > .001) { h.pos.x += x / d * m; h.pos.z += z / d * m; } her?.(dt); return d < .05 || t > 20; };
  h.cineF = null; h.cbd = undefined; h.pos.set(q.x, 0, q.z); }
function* yuruA(a, q, v = 1.5, sn = 9, her) { let t = 0; a.yaw = yon(a.pos, q); a.v = v; a.look = null; yield dt => { t += dt; if (uz(a.pos, q) > .4) a.yaw = yon(a.pos, q); her?.(dt); return uz(a.pos, q) < .22 || t > sn; }; a.v = 0; a.pos.set(q.x, 0, q.z); }
// yerdeki savaş mührü: Tyr'ın eski mühürleri kor rengi yanar
const muhurFx = (G, p, c = KOR, r = 3.2) => { const fx = G.fx, q = V(p.x, .06, p.z); fx.ring(q, r, c, 1.1); fx.ring(q, r * .55, c, .8); fx.burst(V(p.x, .5, p.z), r * .6, c, .5, .9); fx.sparks(V(p.x, .3, p.z), 18, 6, c, { up: 4 }); fx.light(V(p.x, 1.4, p.z), [1, .5, .2], 260, .5, 22); G.audio.play('hex', q, .7); };

// ================================================================= GÖREV
export function* g03(G, s) {
  const h = G.hero, fx = G.fx, H = hedefler(G, s, 'g03', ['Asgard\'da hazırlan. Hazır olunca Bifröst\'e git.']);
  let bf = null, hall = null, eskiTik = null, E = null, roam = false;
  yanKaydet('y3', y3); yanKaydet('y5', y5); yanKaydet('y7', y7);   // gyan.js'teki yer tutucular sonradan yüklenip bunların üstüne yazmasın
  try {
    const a = yield* gBasla(G, s, 'g03', { kart: false }); E = G.world.w.ek; const N = E.N, hr = E.harita;
    E.isit?.(true); yield* compile(G); E.isit?.(false);   // harita ve mühür gölgelendiricileri kara ekranın ardında derlenir (ilk gösterimde takılmasın)
    const sal = yerel(N.salon, N.salonGiris || ek(N.salon, 19.5)), hm = N.harita || ek(N.salon, 0, 4.7), mk = V(hm.x, 0, hm.z);
    const YER = N.salonYer || [sal(-2.6, 6.3), sal(2.8, 6.0), sal(-5.6, 3.4), sal(5.4, 3.0)], HY = sal(4.3, 2.0);
    const kl = Array.isArray(N.kule) ? N.kule[0] : N.kule, kule = V(kl.x, 0, kl.z), ku = N.kuleUst || ek(kule, 0, 0, -9.5), kd = V(kule.x - ku.x, 0, kule.z - ku.z).normalize(), ky = V(kd.z, 0, -kd.x);   // kd: kuleden dışarı
    const masa = V(-2.6, 0, 9.4), tp = N.egitimTyr || N.egitim, tc = N.egitim, hp = ek(kule, kd.x * 2.6 + ky.x * 3.4, 0, kd.z * 2.6 + ky.z * 3.4);
    // Loki'nin durakları: çay masası, eğitim alanında Tyr'ın yanı, Bifröst'te Heimdall'ın yanı
    const tl = V(tc.x - tp.x, 0, tc.z - tp.z).normalize(), LP = [masa, ek(tp, tl.x * 1.2 + tl.z * 2.5, 0, tl.z * 1.2 - tl.x * 2.5), ek(hp, kd.x * 1.4 - ky.x * 2.2, 0, kd.z * 1.4 - ky.z * 2.2)];
    const O = { heimdall: oyuncu(G, 'heimdall', HY, yon(HY, mk)), tyr: oyuncu(G, 'tyr', YER[1], yon(YER[1], mk)) }, L = yoldas(G, 'loki', YER[2].x, YER[2].z); L.dur(YER[2], yon(YER[2], mk)); O.loki = L.a;
    const HR = { ac() { hr?.goster?.('evrenler'); }, son(n, sn) { hr?.sondur?.(n, sn); }, sim(on) { hr?.simge?.(on); } };
    // her kare: Bifröst sütunu, alternatif Midgard'ın ışığı, dostların bakışı, haritada sönmeyi sürdüren ışıklar
    const alt = ek(hm, -2.5, 1.2, -1.7); let altOn = false, altT = 0, olT = 8, cift = null;
    hall = kap(G); eskiTik = hall.tick;
    hall.tick = dt => { eskiTik?.(dt); bf?.tick(dt);
      if (altOn && (altT -= dt) < 0) { altT = .09; fx.glow(alt, .42 + R() * .2, [.55, 1.25, 2.6], .3, 1.5); }
      if (G.cine || !roam) return;
      if (cift) { cift[0].look = yuk(cift[1].pos); cift[1].look = yuk(cift[0].pos); }
      for (const q of [O.tyr, O.heimdall, O.loki]) if (!cift?.includes(q)) q.look = uz(q.pos, h.pos) < 16 ? V(h.pos.x, h.pos.y + 1.6, h.pos.z) : null;
      if ((olT -= dt) < 0) { olT = 7 + R() * 6; if (hr && (hr.hedef ?? 0) < (hr.sayi ?? 0) * .62) HR.son(3, 3); } };
    // serbest dolaşımdaki yerler: Heimdall Bifröst'te, Tyr eğitim alanında, Loki çay masasında
    let lokiYer = 0;
    const dagil = () => { O.heimdall.at(hp.x, hp.z, yon(hp, ek(kule, kd.x * 9, 0, kd.z * 9)), PO.dur); O.tyr.at(tp.x, tp.z, yon(tp, tc), PO.dur); for (const q of [O.heimdall, O.tyr, O.loki]) { q.hi?.(false); q.duy?.('notr'); q.jest?.sus?.(); } L.dur(LP[0], yon(LP[0], V(0, 0, 6))); lokiYer = 0; };
    const SON = 200;   // açılışta sönen dünya sayısı (yeniden denemede harita aynı hâlde açılır)

    if (!a) {
      // ============ 1) Asgard'a dönüş: gökkuşağı sütunu salonun yoluna iner (sözsüz)
      s.cut(true); s.music('m_gozlem');
      const vp = sal(0, 41), DZ = [[0, 40], [-1.7, 41.2], [1.75, 41.0], [-.6, 42.9]], kim = [null, O.loki, O.heimdall, O.tyr];   // açık diziliş: Tyr Thor'un tam ardında kalmaz, kimse kimseyi örtmez
      h.show(false); h.pos.copy(sal(0, 40)); h.yaw = yon(h.pos, mk); h.gr = true; h.cc = 'look';
      kim.forEach((q, i) => { if (q) { const p = sal(...DZ[i]); q.at(p.x, p.z, yon(p, mk), PO.dur); q.vis = false; } });
      bf = new Bifrost(G);
      s.shot({ p: [ek(vp, 24, 18, 22), ek(vp, 17, 13, 15)], l: [ek(mk, 0, 9), ek(mk, 5, 6)], fov: [54, 47], d: 7, ease: 'lin', ap: 0 }); G.fade(0, .7);
      yield 1.3; gKart(G, s, 'g03'); yield 1.5;
      if (!s.sk) bf.ac(vp);
      yield 1.2;
      s.shot({ p: [sal(6.4, 31, 1.2), sal(5.4, 33, 1.5)], l: sal(0, 41, 1.9), fov: [46, 42], d: 4, ease: 'lin' });
      yield .8; if (!s.sk) G.eng.G.uWhite.value.set(1, .94, 1, .9);
      h.show(true); for (const q of kim) if (q) q.vis = true;
      yield .5; bf.kapa(); yield 1.6;
      // salona yürürler
      // önce karşıdan (yüzler ve adımlar), sonra arkadan: dördü boydan boya kadrajda, kubbe önlerinde yükselir (eski çekimde ekip kadrajın alt köşesinde kesiliyordu)
      s.shot({ p: [sal(-.9, 33.2, 1.5), sal(-1.2, 32.0, 1.55)], l: () => V(h.pos.x, 1.3, h.pos.z), fov: [40, 36], d: 2.6, ease: 'lin', ap: .2 });
      { const yw = yon(sal(0, 40), mk); for (const q of kim) if (q) { q.yaw = yw; q.v = 1.6; } }   // koşut yürürler: diziliş daralmaz
      { let yt = 0, arka = false; yield* yuruT(G, sal(0, 31), 1.6, dt => { if (!arka && (yt += dt) > 2.4) { arka = true; s.shot({ p: [sal(-2.6, 55, 2.3), sal(-1.9, 50.5, 2.1)], l: [sal(0, 18, 4.2), sal(0, 18, 3.8)], fov: [44, 41], d: 4.5, ease: 'lin' }); } }); }
      for (const q of kim) if (q) q.v = 0;
      G.fade(1, 2.6); yield .5;
      // ============ 2) gözlem salonu: Heimdall haritayı açar, ışıklar birer birer söner
      G.fd = 1; bf.kapa(); G.expT = .7;
      h.pos.copy(YER[0]); h.yaw = yon(YER[0], mk); h.bak = hm.clone(); O.tyr.at(YER[1].x, YER[1].z, yon(YER[1], mk), PO.dur); O.heimdall.at(HY.x, HY.z, yon(HY, mk), PO.dur); L.dur(YER[2], yon(YER[2], mk));
      for (const q of [O.tyr, O.heimdall, O.loki]) { q.vis = true; q.look = hm.clone(); q.hi?.(true); }
      s.shot({ p: [sal(-7.6, 15.6, 1.5), sal(-6.2, 13.6, 1.8)], l: ek(mk, 0, 3.4), fov: [50, 46], d: 5, ease: 'lin', ap: .1 }); G.fade(0, 1.2);
      yield 1.5; O.heimdall.set(PO.dur3, .8); yield .9;
      HR.ac(); if (!s.sk) { G.audio.play('rise', hm, .7); fx.light(hm, [.45, .7, 1.25], 300, 1.2, 30); }
      yield 1.1;
      s.shot({ p: [sal(1.3, 3.7, .9), sal(.9, 3.1, 1.3)], l: [ek(mk, 0, 2.2), ek(mk, 0, 6)], fov: [62, 56], d: 4.6, ease: 'lin', ap: 0 }); yield 4.2;
      s.shot({ p: [sal(-9.5, 9.5, 7.6), sal(-5.5, 11.5, 8.3)], l: ek(mk, 0, 2.9), fov: [56, 52], d: 4.4, ease: 'lin', ap: 0 }); yield 3.6;
      HR.son(7, 2.6); if (!s.sk) G.audio.play('well', hm, .5);   // önce tek tek sönerler (her biri seçilir), sonra hızlanır
      s.shot({ p: [ek(mk, 4.2, 1.5, 3.0), ek(mk, 3.7, 1.7, 2.6)], l: ek(mk, 1.3, 4.3, .9), fov: [48, 44], d: 5, ease: 'lin', ap: .1 }); yield 2.6; HR.son(33, 2.4); yield 1.8;
      O.heimdall.set(PO.dur, 1);
      const GRP = V((YER[0].x + YER[1].x) / 2, 0, (YER[0].z + YER[1].z) / 2);   // Thor ile Tyr'ın arası: haritaya dönük konuşanlar söz alınca buraya döner
      const K = s.sahne({ kisi: { Heimdall: O.heimdall, Tyr: O.tyr, Loki: O.loki },
        nesne: {
          acilis: { p: [sal(-8.8, 5.4, 2.1), sal(-8.2, 5.0, 2.4)], l: ek(mk, 0, 4.1), fov: [52, 47], ap: 0 },
          muhur: () => ({ p: [ek(O.loki.pos, -S(O.loki.yaw) * 1.5 + C(O.loki.yaw) * .7, 1.72, -C(O.loki.yaw) * 1.5 - S(O.loki.yaw) * .7), ek(O.loki.pos, -S(O.loki.yaw) * 1.25 + C(O.loki.yaw) * .62, 1.76, -C(O.loki.yaw) * 1.25 - S(O.loki.yaw) * .62)], l: ek(hm, 0, -.5), fov: [40, 36], ap: .3 }),
          karar: { p: [ek(alt, 2.2, -1.0, 1.2), ek(alt, 1.8, -.8, 1.0)], l: alt.clone(), fov: [38, 33], ap: .25 } },   // mührün yanından dışarı bakar: mühür kameranın ardında kalır, karede yalnız o tek canlı ışık
        on: {
          'acilis#1': () => { HR.son(50, 5); },
          'acilis#3': () => { HR.son(50, 6); },
          // Heimdall bir anda durur; haritanın ortasında bilinmeyen bir sembol belirir; Loki sembole yaklaşır
          muhur: function* () {
            const e = yuk(O.heimdall.pos, 1.72), f = V(S(O.heimdall.yaw), 0, C(O.heimdall.yaw));
            O.heimdall.set(PO.dur3, .5); O.heimdall.look = ek(hm, 1.5, .8, 1);
            s.shot({ p: [ek(e, f.x * 1.5 + f.z * .5, -.02, f.z * 1.5 - f.x * .5), ek(e, f.x * 1.25 + f.z * .42, 0, f.z * 1.25 - f.x * .42)], l: ek(e, 0, -.04), fov: [34, 31], d: 2.6, ease: 'lin', ap: .6 });
            yield 1.2; O.heimdall.duy?.('saskin', .8); O.heimdall.jest?.oyna('irkil', { d: 1.3 }); O.heimdall.look = hm.clone(); if (!s.sk) G.audio.play('well', hm, .7);
            yield 1.1;
            HR.sim(true); if (!s.sk) { G.audio.play('hex', hm, 1); fx.light(hm, [.75, .3, 1.3], 420, .9, 26); G.cam.shake(.25); }
            s.shot({ p: [sal(.4, 6.6, 5.0), sal(.2, 4.6, 4.9)], l: hm.clone(), fov: [46, 37], d: 3.4, ap: .2 });
            for (const q of [O.tyr, O.loki]) { q.duy?.('saskin', .6); q.look = hm.clone(); } h.duygu = 'saskin'; h.bak = hm.clone();
            yield 2.8; O.heimdall.set(PO.dur, .9); HR.son(30, 5);
            const lh = sal(-3.0, 2.3);
            s.shot({ p: [sal(-7.8, 5.6, 1.9), sal(-6.6, 4.7, 1.8)], l: ek(hm, 0, -.9), fov: [42, 38], d: 3.4, ease: 'lin', ap: .3 });
            yield* yuruA(O.loki, lh, 1.25, 5); L.dur(lh, yon(lh, mk)); O.loki.look = hm.clone(); O.loki.duy?.('notr'); h.duygu = null;
            yield .5;
          },
          'muhur#1': () => { K.kisi.Loki.don(yon(O.loki.pos, GRP)); },   // Tyr sorunca Loki ekibe döner (sırtı dönük konuşmasın)
          // Heimdall sembolün çevresindeki enerjiyi inceler
          karar: function* () {
            const q = sal(3.1, 1.7); s.shot({ p: [sal(6.2, 3.9, 1.5), sal(5.5, 3.3, 1.62)], l: ek(mk, .6, 3.3, .2), fov: [40, 36], d: 5, ease: 'lin', ap: .3 });
            yield* yuruA(O.heimdall, q, 1.1, 4); O.heimdall.yaw = yon(q, mk); O.heimdall.look = hm.clone(); O.heimdall.set(PO.dur3, .7); O.heimdall.duy?.('azim', .5);
            let z = 0; yield dt => { z += dt; const el = O.heimdall.rig?.world ? O.heimdall.rig.world('handR', V(0, -.05, .05)) : yuk(q, 1.4), k = R(), p = hm.clone().lerp(el, k); fx.p(3, p.x + vr(.25), p.y + vr(.25), p.z + vr(.25), (el.x - hm.x) * .5, (el.y - hm.y) * .5, (el.z - hm.z) * .5, .5, .05, .01, 0, 0, R() < .5 ? MOR : ODC); if (R() < .2) fx.glow(el, .35, ODC, .2, 1.2); return z > 2.8; };
            O.heimdall.set(PO.dur, 1);
            { const y1 = yon(q, GRP); let t = 0; yield dt => { t += dt; const e = Math.atan2(S(y1 - O.heimdall.yaw), C(y1 - O.heimdall.yaw)), m = 3.2 * dt; O.heimdall.yaw += Math.abs(e) <= m ? e : Math.sign(e) * m; return Math.abs(e) <= m || t > 1.6; }; O.heimdall.yaw = y1; O.heimdall.look = yuk(GRP, 1.7); }   // gördüğünü söylemek için ekibe döner (söz başlamadan: yakın çekim yüzünü görsün)
          },
          'karar#3': () => { altOn = true; if (!s.sk) { G.audio.play('ready', alt, .7); fx.light(alt, [.5, .8, 1.3], 260, .8, 18); } },
        } });
      yield* s.oyna('g03', 'acilis', K); yield* s.oyna('g03', 'muhur', K); yield* s.oyna('g03', 'karar', K); s.bit(K);
      // ============ 3) Heimdall Bifröst'ü açar
      { const p = O.heimdall.pos, g = sal(0, 19.5), y = yon(p, g), e = yuk(p, 1.7);
        O.heimdall.yaw = y; O.heimdall.look = ek(e, S(y) * 6, 2.4, C(y) * 6); O.heimdall.set(PO.dur3, .6); O.heimdall.duy?.('azim', .7);
        s.shot({ p: [ek(e, S(y) * 2.1 + C(y) * .9, -.75, C(y) * 2.1 - S(y) * .9), ek(e, S(y) * 1.8 + C(y) * .7, -.6, C(y) * 1.8 - S(y) * .7)], l: ek(e, 0, -.05), fov: [36, 33], d: 2.6, ease: 'lin', ap: .5 });
        yield 1.5; if (!s.sk) G.audio.play('gong', null, .8); yield .6; }
      altOn = false; bf.kapa(); G.expT = 1;
      s.shot({ p: [ek(kule, kd.x * 34 + ky.x * 20, 8, kd.z * 34 + ky.z * 20), ek(kule, kd.x * 27 + ky.x * 15, 6.5, kd.z * 27 + ky.z * 15)], l: [ek(kule, 0, 9), ek(kule, 0, 17)], fov: [52, 46], d: 4.6, ease: 'lin', ap: 0 });
      yield .7; if (!s.sk) bf.ac(kule); yield 3.2;
      G.fade(1, 3); yield .45;
      // ekip dağılır: Thor haritanın önünde tek başına
      G.fd = 1; G.expT = .7; dagil(); h.pos.copy(YER[0]); h.yaw = yon(YER[0], mk); h.bak = hm.clone(); h.duygu = 'huzun'; HR.son(30, 3);
      s.shot({ p: [sal(-3.4, 13.4, 2.3), sal(-3.1, 11.4, 2.2)], l: ek(mk, 0, 2.9), fov: [46, 42], d: 4, ease: 'lin', ap: .15 }); G.fade(0, 1.4);   // Thor belden yukarı karede (önce yalnız miğferi görünüyordu)
      yield 3.2; h.bak = null; h.duygu = null;
      G.expT = 1; s.cut(false, 1); s.as(1);
    } else { dagil(); h.pos.copy(YER[0]); h.yaw = G.cam.yaw = yon(YER[0], mk); s.music('m_gozlem'); G.fade(0, 1); }
    // ---- sahne atlansa da, yeniden denense de aynı hâl
    HR.ac(); HR.sim(true); if (hr && (hr.hedef ?? SON) < SON) HR.son(SON - hr.hedef, 0); altOn = false;
    if (!bf) bf = new Bifrost(G); if (!bf.kt) { if (bf.s?.position) { bf.s.position.set(kule.x, 0, kule.z); bf.kt = 1; } else bf.ac(kule); }   // çıkış: Heimdall'ın açık tuttuğu sütun (yeniden denemede sessizce açılır)
    dagil(); E.odin?.(G.gel.yan?.y5 === 1 ? .22 : 0); E.iz?.(G.gel.yan?.y7 === 1 ? .3 : 0);   // bitmiş yan görevlerin soluk ışığı yeniden denemede de durur

    // ============ 4) Asgard'da serbest dolaşım
    roam = true; SAHNE = { O, L };
    kesifKoy(G, 'harita_1', N.kesif?.[0] || sal(0, -14)); kesifKoy(G, 'odin_1', N.kesif?.[2] || N.odinOda);
    const sv = N.savasAlani, y7p = V(-sv.x, 0, -sv.z).normalize().multiplyScalar(11).add(V(sv.x, 0, sv.z));
    yanKoy(G, s, 'y3', tc); yanKoy(G, s, 'y5', N.odinKayit); yanKoy(G, s, 'y7', y7p);
    const YAN = ['y3', 'y5', 'y7'], IS = [{ p: LP[0], r: 8 }, { p: tp, r: 10 }, { p: hp, r: 9 }], HV = [['thor_loki'], ['loki_tyr', 'tyr_thor'], ['heimdall_loki', 'thor_heimdall']], LK = ['thor_loki', 'loki_tyr', 'heimdall_loki'];
    const kaldi = an => !G.gel.havuz?.[an];
    H.ac(0);
    for (; ;) {
      H.say(`Yan görevler: ${YAN.filter(k => G.gel.yan[k] === 1).length} / 3`); let ist = -1;
      yield* bekle(G, s, () => {
        // Loki, Thor'un yaklaştığı durakta belirir (söyleyeceği bir sözü kaldıysa)
        const j = [0, 1, 2].filter(i => kaldi(LK[i]) && uz(h.pos, IS[i].p) < 36).sort((x, y) => uz(h.pos, IS[x].p) - uz(h.pos, IS[y].p))[0];
        if (j !== undefined && j !== lokiYer && uz(O.loki.pos, h.pos) > 22) { L.isinla(LP[j]); L.dur(LP[j], yon(LP[j], j ? IS[j].p : h.pos)); lokiYer = j; }
        if (uz(h.pos, kule) < 3.3 && h.pos.y < 2 && h.st !== 'down') return true;   // Bifröst'e girildi: atışma başlatma, uğurlama oynar
        for (let i = 0; i < 3; i++) { const q = IS[i], d = uz(h.pos, q.p); if (d > q.r + 8) q.hazir = true; else if (d < q.r && q.hazir !== false && h.pos.y < 2 && !G.yanSu && HV[i].some((an, n) => kaldi(an) && (n || lokiYer === i))) { q.hazir = false; ist = i; } }
        return ist >= 0;
      }, { isaret: kule, r: 3, yan: YAN });
      if (ist < 0) break;
      // sakin an: yanından geçilen dostlarla havuzdan bir atışma
      if (ist === 0) { cift = [O.loki, { pos: h.pos }]; yield* havuz(G, s, ['Thor', 'Loki']); }
      else if (ist === 1) { let ok = false; if (lokiYer === 1) { cift = [O.loki, O.tyr]; ok = yield* havuz(G, s, ['Loki', 'Tyr']); } if (!ok) { cift = null; yield* havuz(G, s, ['Tyr', 'Thor']); } }
      else { let ok = false; if (lokiYer === 2) { cift = [O.loki, O.heimdall]; ok = yield* havuz(G, s, ['Heimdall', 'Loki']); } if (!ok) { cift = null; if (yield* havuz(G, s, ['Thor', 'Heimdall'])) { h.duygu = 'huzun'; yield 2.4; h.duygu = null; } } }   // Thor sessiz kalır
      cift = null;
    }
    // ============ 5) Bifröst: Heimdall Thor'u uğurlar (sözsüz)
    roam = false; H.tamam(0); s.again = false; s.cut(true);
    const tb = ek(kule, kd.x * 4.4, 0, kd.z * 4.4), hd = O.heimdall;
    h.pos.copy(tb); h.yaw = yon(tb, hp); h.gr = true; h.bak = yuk(hp, 1.7); hd.yaw = yon(hp, tb); hd.look = yuk(tb, 1.7); hd.hi?.(true);
    if (lokiYer === 2) { L.dur(LP[2], yon(LP[2], tb)); O.loki.look = yuk(tb, 1.7); }
    s.shot({ p: [ek(tb, kd.x * 4.6 - ky.x * 3.2, 1.3, kd.z * 4.6 - ky.z * 3.2), ek(tb, kd.x * 3.8 - ky.x * 2.6, 1.45, kd.z * 3.8 - ky.z * 2.6)], l: ek(kule, ky.x * 1.2, 1.9, ky.z * 1.2), fov: [44, 40], d: 4, ease: 'lin', ap: .2 });
    yield .7; hd.set(PO.selam, .8); yield 1.1; h.jest?.oyna('basSalla', { d: 1.4 }); yield 1.3;
    hd.set(PO.dur, .9); h.bak = null;
    s.shot({ p: [ek(tb, kd.x * 7.5 + ky.x * 1.6, .9, kd.z * 7.5 + ky.z * 1.6), ek(tb, kd.x * 6.4 + ky.x * 1.3, 1.1, kd.z * 6.4 + ky.z * 1.3)], l: [ek(kule, 0, 2.2), ek(kule, 0, 12)], fov: [50, 56], d: 4.5, ease: 'lin', ap: 0 });
    yield* yuruT(G, kule, 1.5); h.yaw = yon(kule, tb); hd.look = yuk(kule, 2.4);
    bf.dispose(); bf = null;
    yield* bifrost(G, s, undefined, { tunel: false, inis: false, p: kule.clone(), yaw: h.yaw, bekle: 1.3 });
    yield* gTamam(G, s, 'g03');
    s.cut(false, 0); G.fd = 1; G.fade(1, 9);
  } finally {
    roam = false; SAHNE = null; if (hall) hall.tick = eskiTik; try { bf?.dispose(); } catch { }
    const hr = E?.harita; hr?.goster?.('kapali'); hr?.simge?.(false); hr?.sifirla?.(); E?.odin?.(0); E?.iz?.(0);
    h.cineF = null; telef(G); G.allies.clear();
  }
}
let SAHNE = null;

// ================================================================= YAN GÖREV 3 — SAVAŞÇININ YEMİNİ
// Tyr'ın sancağı: altın direk, kızıl kumaş. Korunacak bir görev hedefidir (hedef.js, dost: true): Sentineller e.hedefNesne ile ona salınır,
// gerçek darbeleriyle canını düşürür. Canı azaldıkça kumaş direkten aşağı iner; düşünce direk devrilir
function sancakKur(G, p, can = 160) {
  const g = new T.Group(), dm = new T.MeshStandardMaterial({ color: 0xc9a045, roughness: .32, metalness: 1, envMapIntensity: 1.4 }), km = new T.MeshStandardMaterial({ color: 0x8e1414, roughness: .85, metalness: 0, side: T.DoubleSide, emissive: 0x3a0505, emissiveIntensity: .6 });
  const dg = new T.CylinderGeometry(.055, .085, 5.4, 10).translate(0, 2.7, 0), ug = new T.OctahedronGeometry(.19, 0).translate(0, 5.55, 0), kg = new T.PlaneGeometry(1.5, 2.4, 9, 6).translate(.8, 0, 0), kumas = new T.Mesh(kg, km), P = kg.attributes.position, X = Float32Array.from(P.array);
  for (const m of [new T.Mesh(dg, dm), new T.Mesh(ug, dm), kumas]) { m.castShadow = true; m.frustumCulled = false; g.add(m); } kumas.position.y = 4;
  g.position.set(p.x, 0, p.z); g.rotation.y = R() * 6.28; g.scale.setScalar(.01); G.eng.scene.add(g);
  const B = { g, p: V(p.x, 0, p.z), oran: 1, dustu: false, dik: false, k: 0, t: R() * 6, dev: 0, yok: false,
    get ayakta() { return !B.dustu || B.dik; }, get yuzde() { return Math.round(100 * B.oran); },
    tik(dt) { B.t += dt; B.k = Math.min(1, B.k + dt * 1.6); g.scale.setScalar(Math.max(.01, B.k)); if (!B.h.dead) B.oran = cl(B.h.hp / B.h.maxHp, 0, 1); kumas.position.y += (mix(1.5, 4, B.dik ? Math.max(B.oran, .35) : B.oran) - kumas.position.y) * Math.min(1, dt * 5);
      B.dev = cl(B.dev + (B.ayakta ? -1 : 1) * dt * 1.4, 0, 1); g.rotation.z = -1.5 * B.dev * B.dev;
      for (let i = 0; i < P.count; i++) { const x = X[i * 3]; P.setZ(i, (S(B.t * 3.6 + x * 3.1) * .17 + S(B.t * 6.3 + x * 6.4) * .05) * x); } P.needsUpdate = true; },
    sil() { if (B.yok) return; B.yok = true; B.h.sil(); G.eng.scene.remove(g); dg.dispose(); ug.dispose(); kg.dispose(); dm.dispose(); km.dispose(); } };
  B.h = hedefKoy(G, { p: V(p.x, 0, p.z), r: .7, h: 5.2, hp: can, zor: false, ad: 'Sancak', dost: true, nesne: g, sessiz: true, renk: KOR,
    ol: () => { B.dustu = true; B.oran = 0; G.fx.burst(V(p.x, 2.5, p.z), 2.4, KOR, .5, 1); G.fx.sparks(V(p.x, 3, p.z), 30, 9, KOR, { up: 4 }); G.audio.play('impact', B.p, .8); G.cam.shake(.35); } });
  return B;
}
// alanın içinde, Thor'dan uzakta, engelsiz bir iniş yeri
const talimYer = (G, c, hp, r0, r1) => { for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = r0 + R() * (r1 - r0), x = c.x + S(a) * d, z = c.z + C(a) * d; if (i < 30 && Math.hypot(x - hp.x, z - hp.z) < 8) continue; if (G.world.cols.some(k => Math.hypot(x - k.x, z - k.z) < k.r + 2.4) || G.foes.some(f => !f.dead && Math.hypot(x - (f.sx ?? f.pos.x), z - (f.sz ?? f.pos.z)) < 4.5)) continue; return V(x, 0, z); } return V(c.x + vr(4), 0, c.z + vr(4)); };
function* y3(G, s, Y) {
  const h = G.hero, fx = G.fx, N = G.world.w.ek.N, c = V(N.egitim.x, 0, N.egitim.z), tp = N.egitimTyr ? V(N.egitimTyr.x, 0, N.egitimTyr.z) : ek(c, 11.6), eg = yerel(c, V(2 * c.x - tp.x, 0, 2 * c.z - tp.z));   // eg(x, z): Tyr (0, -11.6)'da durur, giriş +z yönünde
  const tyr = oyuncu(G, 'tyr', tp, yon(tp, c)), B = [], hall = kap(G), t0 = hall.tick; hall.tick = dt => { t0?.(dt); for (const b of B) b.tik(dt); };
  { const lk = SAHNE?.L, q = eg(5.2, -9.6); if (lk && !lk.bitti && uz(lk.a.pos, c) < 14) { G.world.collide(q, .5); lk.dur(V(q.x, 0, q.z), yon(q, c)); } }   // Loki buradaysa kenara çekilir, talimi izler
  const canli = () => G.foes.filter(f => !f.dead && !f.free && f.d?.sp), hedefi = b => b && !b.h.dead ? b.h : null;
  // bir talim: L = [[tür, can, ölçek, saldıracağı sancak (-1: Thor)]]. Döner: 'tamam' | 'dustu' (Thor yere serildi) | 'kayip' (sancaklar düştü) | 'terk'
  function* talim(ad, L, o = {}) {
    const q = [...L]; let next = 1.4, t = 0, uzT = 0, son = null; G.maxTok = o.tok || 2; h.minHp = 1; h.low = false;
    yield dt => { t += dt; next -= dt; const F = canli();
      if (q.length && next <= 0 && F.length < (o.max || 3)) { const [tip, hp, sc, bi] = q.shift(), p = talimYer(G, c, h.pos, 6.5, 11), e = G.spawn(tip, p.x, p.z, { hp, s: sc }); adla(e, 'Talim Sentineli'); e.tB = bi; muhurFx(G, p, KOR, 2.6); next = o.ara ?? 1.4; }
      for (const e of F) { const n = e.tB >= 0 ? hedefi(B[e.tB]) || hedefi(B.find(x => !x.h.dead)) : null; if (e.hedefNesne !== n) e.hedefNesne = n; }   // sancağa salınanlar ona vurur; sancak düşünce ötekine, o da yoksa Thor'a döner
      s.obj(ad, o.alt?.(F.length + q.length) || `Talim Sentineli: ${F.length + q.length}`);
      if (h.low) { son = 'dustu'; return true; }
      if (uz(h.pos, c) > 36) { if ((uzT += dt) > 4) { son = 'terk'; return true; } } else uzT = 0;
      if (o.kayip?.()) { son = 'kayip'; return true; }
      if (t > 300) for (const e of F) e.die?.();   // takılma olmasın
      return !q.length && !F.length; };
    for (const e of G.foes) if (e.hedefNesne) e.hedefNesne = null;
    return son || 'tamam';
  }
  // yenilince talim baştan kurulur; üçüncü denemeden sonra Tyr dersi geçer (çıkmaz yok)
  function* dene(ad, kur, L, o = {}) { for (let n = 0; ; n++) { kur?.(n > 1 ? 1.8 : 1); const r = yield* talim(ad, L, o); if (r === 'tamam' || r === 'terk') return r; temizle(G); h.heal(999); h.low = false; G.ui.toast(r === 'dustu' ? 'Tyr talimi durdurdu. Yeniden.' : 'Sancak düştü. Yeniden.', 2.6); if (n >= 2) return 'tamam'; yield 2.4; } }
    try {
    // ---- giriş: Tyr görevi verir (sözsüz). Mühür yanar, talim başlar
    s.again = false; s.cut(true); temizle(G); s.music('m_gozlem');
    { const p = eg(0, 3.4); h.pos.copy(p); h.yaw = yon(p, tp); h.gr = true; h.bak = yuk(tp, 1.75); tyr.at(tp.x, tp.z, yon(tp, p), PO.dur); tyr.look = yuk(p, 1.7); tyr.hi?.(true); }
    s.shot({ p: [eg(-12, 15, 8.5), eg(-7.5, 11.5, 5.5)], l: eg(0, -4, 1.6), fov: [52, 46], d: 5, ease: 'lin', ap: 0 }); if (!s.sk) { G.ui.chapter('Yan Görev', GOREV.y3.ad, GOREV.y3.konum); G.audio.play('gong', null, .5); }
    yield 2.8;
    s.shot({ p: [eg(2.3, -8.2, 1.35), eg(2.0, -8.6, 1.5)], l: yuk(tp, 1.6), fov: [36, 33], d: 3.4, ease: 'lin', ap: .5 });
    yield .5; tyr.set(PO.dur3, .7); yield 1; tyr.jest?.oyna('isaret', { d: 1.8 }); yield .7;
    s.shot({ p: [eg(-4.5, 6.5, 1.7), eg(-3.8, 6.0, 1.9)], l: eg(0, -1, .6), fov: [48, 44], d: 3, ease: 'lin', ap: .1 });
    if (!s.sk) muhurFx(G, eg(0, -1), KOR, 4.2); yield 1.2; h.jest?.oyna('basSalla', { d: 1.2 }); yield 1.1;
    tyr.set(PO.dur, .8); h.bak = null; s.cut(false, .8);
    // ---- 1. talim: kuşatılmış savaşçı (sayıca üstün düşman)
    s.music('m_savas');
    let r = yield* dene('Talim 1: Kuşatılmış savaşçı', null, [['tepe', .62, .8, -1], ['tepe', .62, .8, -1], ['tepe', .62, .8, -1], ['bicer', .5, .8, -1]], { max: 4, ara: .7 });
    if (r === 'terk') return;
    // ---- ders: talimler arasında Tyr konuşur
    if (!Y.ders) { h.minHp = 0; s.music('m_gozlem'); s.again = false; s.cut(true); temizle(G); tyr.at(tp.x, tp.z, yon(tp, c), PO.dur); karsi(G, tyr, 2.4, yon(tp, c)); tyr.hi?.(true);
      s.shot({ p: [eg(3.2, -6.4, 1.5), eg(2.7, -7, 1.55)], l: eg(0, -10.2, 1.5), fov: [42, 39], d: 3, ease: 'lin', ap: .3 }); yield 1.2;
      const K = s.sahne({ kisi: { Tyr: tyr } }); yield* s.oyna('y3', 'ders', K); s.bit(K); Y.ders = true; s.cut(false, .8); }
    // ---- 2. talim: sancağı koru
    s.music('m_savas');
    r = yield* dene('Talim 2: Sancağı koru', k => { for (const b of B.splice(0)) b.sil(); const p = eg(0, -1.5); B.push(sancakKur(G, p, 130 * k)); muhurFx(G, p, KOR, 3); },
      [['tepe', .6, .8, 0], ['tepe', .6, .8, 0], ['tepe', .6, .8, -1], ['siper', .5, .8, 0], ['tepe', .6, .8, 0]], { max: 3, alt: n => `Sancak: %${B[0].yuzde}   Talim Sentineli: ${n}`, kayip: () => B[0].dustu });
    if (r === 'terk') return;
    // ---- 3. talim: ikisini birden kurtaramazsın; neyi koruyacağını seç
    r = yield* dene('Talim 3: Neyi koruyacağını seç', k => { for (const b of B.splice(0)) b.sil(); for (const x of [-8.5, 8.5]) { const p = eg(x, 0); B.push(sancakKur(G, p, 85 * k)); muhurFx(G, p, KOR, 3); } },
      [['tepe', .6, .8, 0], ['tepe', .6, .8, 1], ['tepe', .6, .8, 0], ['tepe', .6, .8, 1], ['siper', .5, .8, 0], ['siper', .5, .8, 1]], { max: 6, ara: .35, alt: n => `Sancaklar: %${B[0].yuzde} · %${B[1].yuzde}   En az biri ayakta kalsın   Talim Sentineli: ${n}`, kayip: () => B.every(b => b.dustu) });
    if (r === 'terk') return;
    // ---- yemin: Tyr eski Asgard savaş yeminini öğretir
    const ay = B.find(b => !b.dustu) || B[0], ds = B.find(b => b.dustu && b !== ay), bp = ay ? ay.p : eg(0, 0), u = V(tp.x - bp.x, 0, tp.z - bp.z).normalize(), w = V(u.z, 0, -u.x);
    if (w.dot(V(c.x - bp.x, 0, c.z - bp.z)) < 0) w.negate();   // kamera hep alanın ortasından bakar (dış yanda talim kuklaları araya giriyordu)
    if (ay) ay.dik = true;   // ayakta kalan sancak (hepsi düştüyse Tyr birini yeniden diker) sahne boyunca durur
    h.minHp = 0; s.obj(); s.music('m_gozlem'); s.again = false; s.cut(true); temizle(G); h.tutK = 'el';   // çekiç aşağıda: göğse konan yumruk görünsün
    const tq = ek(bp, u.x * 1.25 + w.x * 1.1, 0, u.z * 1.25 + w.z * 1.1), hq = ek(bp, -u.x * 1.25 + w.x * 1.1, 0, -u.z * 1.25 + w.z * 1.1);
    tyr.at(tq.x, tq.z, yon(tq, hq), PO.dur); tyr.look = yuk(hq, 1.7); tyr.hi?.(true); h.pos.copy(hq); h.yaw = yon(hq, tq); h.gr = true; h.bak = yuk(tq, 1.7);
    s.shot(ds ? { p: [ek(ds.p, w.x * 2.6 - u.x * 1.5, .7, w.z * 2.6 - u.z * 1.5), ek(ds.p, w.x * 3.4 - u.x * 2.2, 1.1, w.z * 3.4 - u.z * 2.2)], l: [ek(ds.p, 0, .6), ek(bp, 0, 2.4)], fov: [46, 42], d: 4.2, ap: .2 }
      : { p: [ek(bp, w.x * 7 - u.x * 3, 1.1, w.z * 7 - u.z * 3), ek(bp, w.x * 5.6 - u.x * 2.4, 1.4, w.z * 5.6 - u.z * 2.4)], l: ek(bp, 0, 2.6), fov: [46, 42], d: 4.2, ease: 'lin', ap: .2 });
    yield 3.4;
    const K = s.sahne({ kisi: { Tyr: tyr }, on: { yemin: function* () { tyr.set(PO.selam, .9); s.shot({ p: [ek(bp, w.x * 4.6 + u.x * .2, 1.25, w.z * 4.6 + u.z * .2), ek(bp, w.x * 4.0 + u.x * .2, 1.4, w.z * 4.0 + u.z * .2)], l: ek(bp, w.x * 1.1, 1.5, w.z * 1.1), fov: [40, 37], d: 3, ease: 'lin', ap: .3 }); yield 1.6; tyr.set(PO.dur, .7); tyr.jest?.oyna('gogseEl', { d: 4 }); yield .3; } } });
    yield* s.oyna('y3', 'yemin', K);
    // Thor yemini içinden yineler: yumruk göğse
    h.duygu = 'azim'; h.jest?.oyna('gogseEl', { d: 3.2 }); { const e = yuk(hq, 1.7), f = V(S(h.yaw), 0, C(h.yaw)); s.shot({ p: [ek(e, f.x * 1.5 + f.z * .55, -.05, f.z * 1.5 - f.x * .55), ek(e, f.x * 1.25 + f.z * .45, -.03, f.z * 1.25 - f.x * .45)], l: ek(e, 0, -.05), fov: [33, 30], d: 3, ease: 'lin', ap: .6 }); }
    yield 2.6; s.bit(K);
    s.shot({ p: [ek(bp, w.x * 5 - u.x * 2, 1.6, w.z * 5 - u.z * 2), ek(bp, w.x * 8 - u.x * 3.4, 5.5, w.z * 8 - u.z * 3.4)], l: [ek(bp, 0, 2.4), ek(bp, 0, 3.4)], fov: [44, 48], d: 4, ap: 0 }); tyr.set(PO.dur, .8); tyr.look = ek(bp, 0, 4.2); h.bak = ek(bp, 0, 4.2);
    yield 3.2; h.bak = null; h.duygu = null; h.tutK = null; tyr.look = null; tyr.at(tp.x, tp.z, yon(tp, c), PO.dur); tyr.hi?.(false);
    s.cut(false, .9); yanBitti(G, 'y3');
  } finally { hall.tick = t0; for (const b of B) b.sil(); h.minHp = 0; h.low = false; h.tutK = null; G.maxTok = 2; s.obj(); if (canli().some(e => e.name === 'Talim Sentineli')) temizle(G); if (!s.inC) s.music('m_gozlem'); }
}

// ================================================================= YAN GÖREV 5 — BABANIN MİRASI
// Odin'in ışığı: altın bir parıltı sütunu (beden yok)
const odinIsik = (G, p) => { const fx = G.fx, o = { k: 0, kt: 0, tik(dt) { o.k += (o.kt - o.k) * Math.min(1, dt * 1.6); const k = o.k; if (k < .02) return; fx.light(V(p.x, 2.2, p.z), ODL, 260 * k, .08, 24); if (R() < dt * 34 * k) fx.glow(V(p.x + vr(.35), .5 + R() * 2.6, p.z + vr(.35)), .5 + R() * .5, ODC, .4, .9 * k); if (R() < dt * 26 * k) { const a = R() * 6.28, r = .3 + R() * .9; fx.p(3, p.x + C(a) * r, .1 + R() * .6, p.z + S(a) * r, 0, .9 + R() * 1.4, 0, 1.6 + R(), .05, .01, .2, -.15, ODC); } } }; return o; };
// iki kuzgun: yol[i] = t => ({ p, kon, yaw }) | null (gizli)
const kargalar = G => { let t = 0; const K = [0, 1].map(i => new Karga(G, i)), o = { K, yol: [null, null], get t() { return t; }, tik(dt) { t += dt; K.forEach((k, i) => { const q = o.yol[i]?.(t); if (q) k.git(q.p, dt, q.kon || 0, q.yaw); else k.gor(false); }); }, sil() { for (const k of K) k.sil(); } }; return o; };
// süzülerek gelir, p çevresinde döner
const kDon = (p, r, y, w, f0, t0, gel = 0) => t => { const u = t - t0, k = gel ? cl(u / gel, 0, 1) : 1, e = k * k * (3 - 2 * k), rr = r + (1 - e) * 16, a = f0 + u * w; return { p: V(p.x + C(a) * rr, y + (1 - e) * 7 + S(u * 1.7 + f0) * .25, p.z + S(a) * rr) }; };
// dönüşten yere konar (sn saniyede), sonra durur
const kKon = (bas, yer, t0, sn, yaw) => t => { const u = cl((t - t0) / sn, 0, 1), e = u * u * (3 - 2 * u), a = bas(t0).p; return { p: V(mix(a.x, yer.x, e), mix(a.y, yer.y, e) + S(u * Math.PI) * .5, mix(a.z, yer.z, e)), kon: u > .93 ? 1 : 0, yaw }; };
// yerden havalanıp uzaklaşır, sonra görünmez olur
const kKalk = (yer, yonu, t0) => t => { const u = Math.max(0, t - t0); return u > 4.5 ? null : { p: V(yer.x + S(yonu) * u * u * 1.6, yer.y + u * 2.2 + u * u * .5, yer.z + C(yonu) * u * u * 1.6), kon: u <= 0 ? 1 : 0 }; };
function* y5(G, s, Y) {
  const h = G.hero, fx = G.fx, E = G.world.w.ek, N = E.N, ts = V(N.odinKayit.x, 0, N.odinKayit.z), oc = V(N.odinOda.x, 0, N.odinOda.z), tk = N.odinTaht ? V(N.odinTaht.x, 0, N.odinTaht.z) : ek(oc, 0, 0, -.6);
  const od = yerel(oc, tk.distanceTo(oc) > .05 ? V(2 * oc.x - tk.x, 0, 2 * oc.z - tk.z) : ek(oc, 1)), hall = kap(G), t0 = hall.tick; let kg = null, oK = 0, oT = 0;   // od(x, z): giriş +z yönünde
  hall.tick = dt => { t0?.(dt); kg?.tik(dt); oK += (oT - oK) * Math.min(1, dt * 1.3); E.odin?.(oK); };
  try {
    s.again = false; s.cut(true); temizle(G);
    // Thor rün taşının önünde: taşla odanın ortası arasında
    const u = V(oc.x - ts.x, 0, oc.z - ts.z).normalize(), w = V(u.z, 0, -u.x), tp = ek(ts, u.x * 1.9, 0, u.z * 1.9), tg = ek(ts, 0, 1.25);
    h.pos.copy(tp); G.world.collide(h.pos, .5); h.pos.y = 0; h.yaw = yon(h.pos, ts); h.gr = true; h.bak = tg.clone();
    // ---- oda (sözsüz): mumlar, eski taht, rün taşı
    s.shot({ p: [od(-1.2, 9.5, 2.3), od(-.6, 6.6, 1.9)], l: [ek(oc, 0, 2.2), ek(tk, 0, 1.8)], fov: [52, 46], d: 5, ease: 'lin', ap: .1 }); if (!s.sk) { G.ui.chapter('Yan Görev', GOREV.y5.ad, GOREV.y5.konum); G.audio.play('gong', null, .4); }
    yield 3.6;
    // ---- Thor kaydı bulur: elini taşa uzatır, oymalar ışır, Odin'in kuzgunları gelir
    s.shot({ p: [ek(ts, w.x * 2.5 + u.x * 2.6, 1.15, w.z * 2.5 + u.z * 2.6), ek(ts, w.x * 2.1 + u.x * 2.2, 1.35, w.z * 2.1 + u.z * 2.2)], l: ek(ts, u.x * .9, 1.35, u.z * .9), fov: [42, 38], d: 4.5, ease: 'lin', ap: .35 });
    yield .8; h.jest?.oyna('elUzat', { d: 2.6 }); yield 1.1;
    oT = 1; if (!s.sk) { G.audio.play('rise', ts, .6); G.audio.play('well', ts, .6); fx.ring(V(ts.x, .06, ts.z), 2.6, ODC, 1.2); fx.light(tg, ODL, 380, .8, 20); }
    kg = kargalar(G); const yr = [ek(ts, -w.x * 1.25 + u.x * .5, .03, -w.z * 1.25 + u.z * .5), ek(ts, w.x * 1.45 + u.x * .3, .03, w.z * 1.45 + u.z * .3)], d0 = kDon(ek(ts, u.x * 1.2, 0, u.z * 1.2), 2.3, 3.1, 2.1, 0, kg.t, 2.6), d1 = kDon(ek(ts, u.x * 1.2, 0, u.z * 1.2), 2.3, 3.4, 2.1, Math.PI, kg.t, 3.1);
    kg.yol = [d0, d1]; yield 1.7;
    s.shot({ p: [ek(tp, u.x * 2.4 - w.x * 1.6, .7, u.z * 2.4 - w.z * 1.6), ek(tp, u.x * 2.0 - w.x * 1.3, .9, u.z * 2.0 - w.z * 1.3)], l: [ek(ts, 0, 3.2), ek(ts, 0, 2.2)], fov: [50, 46], d: 4.6, ease: 'lin', ap: .1 }); if (!s.sk) kg.K[0].ot(.7);
    yield 2.4; kg.yol = [kKon(d0, yr[0], kg.t, 1.5, yon(yr[0], tp)), kKon(d1, yr[1], kg.t + .5, 1.6, yon(yr[1], tp))]; yield 2.3;
    const K = s.sahne({ kisi: { Odin: { goz: () => tg.clone() } },
      nesne: { kayit: { p: [ek(ts, u.x * 2.3 - w.x * .9, 1.0, u.z * 2.3 - w.z * .9), ek(ts, u.x * 1.9 - w.x * .7, 1.15, u.z * 1.9 - w.z * .7)], l: ek(ts, 0, 1.35), fov: [38, 34], ap: .4 } },
      on: {
        // bir süre sessizlik
        'kayit#1': function* () { s.shot({ p: [od(3.4, 8.6, 1.7), od(2.6, 7.8, 1.9)], l: ek(ts, u.x * 1, 1.3, u.z * 1), fov: [48, 45], d: 4.5, ease: 'lin', ap: .15 }); h.duygu = 'huzun'; yield 2.8; },
        // Thor çevresine bakar
        'kayit#2': function* () { const e = yuk(h.pos, 1.7), f = V(S(h.yaw), 0, C(h.yaw));
          s.shot({ p: [ek(e, f.x * 2.2 - f.z * 1.3, -.2, f.z * 2.2 + f.x * 1.3), ek(e, f.x * 1.9 - f.z * 1.0, -.15, f.z * 1.9 + f.x * 1.0)], l: ek(e, 0, -.08), fov: [36, 33], d: 4, ease: 'lin', ap: .5 });
          h.bak = ek(tk, 0, 2.4); h.duygu = 'saskin'; yield 1.3; h.bak = od(-4, 3, 2.6); yield 1.2; h.bak = ek(oc, 0, 5); yield 1.1; h.bak = tg.clone(); h.duygu = null; yield .3; },
        // kayıt sona erer; Thor Mjölnir'e bakar
        'kayit#4': function* () { oT = .12; if (!s.sk) G.audio.play('well', ts, .4);
          s.shot({ p: [ek(ts, u.x * 3.4 + w.x * 1.8, 1.5, u.z * 3.4 + w.z * 1.8), ek(ts, u.x * 3.1 + w.x * 1.6, 1.5, u.z * 3.1 + w.z * 1.6)], l: ek(ts, u.x * .6, 1.3, u.z * .6), fov: [42, 40], d: 3, ease: 'lin', ap: .3 }); yield 2.2;
          // Thor çekici önüne kaldırır ve ona bakar (tutuş yerine oturunca çekilir: kamera yüzle çekicin başını yan yana, önden görür)
          h.tutK = 'hazir'; K.elde = 1; h.duygu = 'duygulu'; yield 1.1;
          { const m = h.maceTip(), e = yuk(h.pos, 1.72), o = e.clone().lerp(m, .5), f = V(S(h.yaw), 0, C(h.yaw)), n = V(m.z - e.z, 0, e.x - m.x); if (n.lengthSq() < 1e-4) n.copy(f); n.normalize(); if (n.dot(f) < 0) n.negate();
            h.bak = m.clone(); s.shot({ p: [ek(o, n.x * 1.4, .02, n.z * 1.4), ek(o, n.x * 1.2, .05, n.z * 1.2)], l: o, fov: [40, 37], d: 3.4, ap: .5 }); }
          yield 2.9; h.tutK = 'el'; h.bak = null; yield .5; },   // söz için çekiç iner: yakın çekimde yüzü örtmesin
      } });
    yield* s.oyna('y5', 'kayit', K); s.bit(K);
    // ---- kuzgunlar kalkar; taş soluk bir ışıkla kalır
    kg.yol = [kKalk(yr[0], yon(ts, oc) + 2.6, kg.t), kKalk(yr[1], yon(ts, oc) - 2.4, kg.t + .4)]; if (!s.sk) kg.K[1].ot(.6);
    s.shot({ p: [od(-2.8, 7.8, 1.5), od(-3.2, 9, 2.2)], l: [ek(ts, 0, 1.6), ek(oc, 0, 3.4)], fov: [48, 52], d: 4, ap: .1 }); h.bak = null; h.duygu = null;
    yield 3.2; oT = .22; s.cut(false, .9); yanBitti(G, 'y5');
  } finally { hall.tick = t0; kg?.sil(); h.bak = null; h.duygu = null; h.tutK = null; E.odin?.(G.gel.yan.y5 === 1 ? .22 : 0); }
}

// ================================================================= YAN GÖREV 7 — KIRILMIŞ MJÖLNİR
function* y7(G, s, Y) {
  const h = G.hero, fx = G.fx, E = G.world.w.ek, N = E.N, sc = V(N.savasAlani.x, 0, N.savasAlani.z), iz = V(N.iz.x, 0, N.iz.z), hall = kap(G), t0 = hall.tick; let kg = null, oi = null, iK = 0, iT = 0, kr = 0, krT = 0;
  hall.tick = dt => { t0?.(dt); kg?.tik(dt); oi?.tik(dt); iK += (iT - iK) * Math.min(1, dt * 1.4); E.iz?.(iK); if (Math.abs(krT - kr) > .005) { kr += (krT - kr) * Math.min(1, dt * 1.2); karart(G, kr); } };
  // çekicin titreştiği yerler: alanın iki ucu, sonra izin kendisi
  const P = [ek(sc, -6.5, 0, 5.5), ek(sc, 6, 0, -7), iz].map(p => { const q = V(p.x, 0, p.z); if (p !== iz) G.world.collide(q, 1.3); q.y = 0; return q; });
  try {
    // ---- giriş (sözsüz): Thor eski savaş alanında
    s.again = false; s.cut(true); temizle(G);
    s.shot({ p: [ek(sc, 15, 9, 13), ek(sc, 9, 5.5, 8)], l: [ek(sc, 0, 1.5), ek(iz, 0, .8)], fov: [54, 47], d: 6, ease: 'lin', ap: 0 }); if (!s.sk) { G.ui.chapter('Yan Görev', GOREV.y7.ad, GOREV.y7.konum); G.audio.play('gong', null, .4); }
    yield 3.4;
    { const e = yuk(h.pos, 1.7), f = V(S(h.yaw), 0, C(h.yaw)); h.bak = ek(sc, 0, 1.2); h.duygu = 'huzun'; s.shot({ p: [ek(e, f.x * 2.3 + f.z * 1.1, -.5, f.z * 2.3 - f.x * 1.1), ek(e, f.x * 2.0 + f.z * .9, -.4, f.z * 2.0 - f.x * .9)], l: ek(e, 0, -.1), fov: [38, 35], d: 3, ease: 'lin', ap: .5 }); }
    yield 2.4; h.bak = null; h.duygu = null; s.cut(false, .8);
    // ---- oynanış: Mjölnir'in çektiği yere git
    for (let i = (Y.adim || 0); i < 3; i++) {
      let uzT = 0, terk = false; s.obj(GOREV.y7.ad, i < 2 ? `Çekicin titreştiği yere git   ${i} / 2` : 'Mjölnir\'in eski izine git');
      yield* bekle(G, s, dt => { if (R() < dt * 6) fx.p(3, P[i].x + vr(.8), .1, P[i].z + vr(.8), 0, 1.2 + R() * 1.5, 0, 1.2, .05, .01, 0, 0, MAV); if (uz(h.pos, sc) > 60) { if ((uzT += dt) > 4) terk = true; } else uzT = 0; return terk || uz(h.pos, P[i]) < 2.6 && h.pos.y < 2; }, { isaret: P[i], r: 2.2 });
      if (terk) return;
      if (i < 2) { iT = .22 + i * .22; const q = P[i]; fx.bolt(V(q.x + vr(2), 46, q.z + vr(2)), V(q.x, 0, q.z), { w: .09, k: 8, seg: 48, jag: .14, life: .4, br: 3, c: MAV }); fx.ring(V(q.x, .06, q.z), 5, MAV, .9); fx.burst(V(q.x, .6, q.z), 3, MAV, .5, 1); fx.sparks(V(q.x, .4, q.z), 30, 9, MAV, { up: 5 }); fx.light(V(q.x, 2, q.z), [.42, .68, 1], 520, .5, 40); G.audio.play('thunder', q, .8); G.cam.shake(.4); h.storm = Math.min(100, h.storm + 30); Y.adim = i + 1; }
    }
    // ---- iz: Thor çekici ize dayar; Odin'in sesi bir anlığına duyulur
    s.obj(); s.again = false; s.cut(true); temizle(G);
    const u = V(h.pos.x - iz.x, 0, h.pos.z - iz.z); if (u.lengthSq() < .01) u.set(sc.x - iz.x, 0, sc.z - iz.z); u.normalize(); const w = V(u.z, 0, -u.x), tp = ek(iz, u.x * 1.5, 0, u.z * 1.5), op = ek(iz, -u.x * 3.2, 0, -u.z * 3.2), og = ek(op, 0, 2.4);
    h.pos.copy(tp); h.yaw = yon(tp, iz); h.gr = true; h.bak = ek(iz, 0, .1);
    s.shot({ p: [ek(tp, u.x * 3.2 + w.x * 2.2, 1.5, u.z * 3.2 + w.z * 2.2), ek(tp, u.x * 2.6 + w.x * 1.7, 1.1, u.z * 2.6 + w.z * 1.7)], l: ek(iz, 0, .5), fov: [44, 40], d: 4, ease: 'lin', ap: .25 });
    yield 1.2; h.cc = 'kneel'; h.go('cine'); h.cc = 'kneel'; yield 1.3;
    iT = 1; krT = .5; if (!s.sk) { G.audio.play('thunder', iz, .7); G.audio.play('rise', iz, .6); fx.ring(V(iz.x, .06, iz.z), 6, MAV, 1.3); fx.burst(V(iz.x, .4, iz.z), 3, MAV, .6, 1); G.cam.shake(.35); }
    s.shot({ p: [ek(iz, w.x * 1.9 + u.x * .4, .45, w.z * 1.9 + u.z * .4), ek(iz, w.x * 1.5 + u.x * .5, .6, w.z * 1.5 + u.z * .5)], l: ek(iz, u.x * .7, .5, u.z * .7), fov: [42, 38], d: 3.4, ease: 'lin', ap: .5 });
    yield 2.6;
    // görüntü: altın ışık ve iki kuzgun
    oi = odinIsik(G, op); oi.kt = 1; kg = kargalar(G); kg.yol = [kDon(op, 2.1, 3.0, 1.9, 0, kg.t, 2.4), kDon(op, 2.6, 3.6, -1.6, 2, kg.t, 3)]; if (!s.sk) { G.audio.play('well', op, .7); kg.K[0].ot(.8); }
    s.shot({ p: [ek(tp, u.x * 2.6 - w.x * 1.5, .8, u.z * 2.6 - w.z * 1.5), ek(tp, u.x * 2.2 - w.x * 1.2, 1.0, u.z * 2.2 - w.z * 1.2)], l: [ek(op, 0, 1.4), ek(op, 0, 2.6)], fov: [50, 46], d: 4, ease: 'lin', ap: .1 }); h.bak = og.clone(); h.duygu = 'saskin';
    yield 1.3; h.cc = 'look'; h.go('cine'); h.cc = 'look'; h.cbd = .9; yield 1.7; h.cbd = undefined; h.duygu = null;   // Thor ışığa bakarak doğrulur
    const K = s.sahne({ kisi: { Odin: { goz: () => og.clone() } }, genis: { p: [ek(tp, u.x * 3.4 - w.x * 2, 1.1, u.z * 3.4 - w.z * 2), ek(tp, u.x * 3 - w.x * 1.7, 1.2, u.z * 3 - w.z * 1.7)], l: ek(op, 0, 2), fov: [48, 45] } });
    yield* s.oyna('y7', 'iz', K); s.bit(K);
    // ---- görüntü kaybolur
    oi.kt = 0; krT = 0; iT = .3; kg.yol = [kKalk(ek(op, 1.5, 3, 0), yon(tp, op) + .5, kg.t), kKalk(ek(op, -1.5, 3.6, 0), yon(tp, op) - .6, kg.t + .2)]; h.cc = 'look'; h.bak = og.clone(); if (!s.sk) kg.K[1].ot(.6);
    s.shot({ p: [ek(tp, u.x * 4.5 - w.x * 2.5, 1.3, u.z * 4.5 - w.z * 2.5), ek(tp, u.x * 7 - w.x * 4, 3.6, u.z * 7 - w.z * 4)], l: [ek(op, 0, 2), ek(iz, 0, 1.2)], fov: [46, 50], d: 4.4, ap: 0 });
    yield 2.2; h.bak = h.maceTip(); h.duygu = 'azim'; yield 1.8; h.bak = null; h.duygu = null;
    s.cut(false, .9); yanBitti(G, 'y7');
  } finally { hall.tick = t0; kg?.sil(); oi = null; h.cbd = undefined; if (kr > .005 || G.world.kara) karart(G, 0); h.bak = null; h.duygu = null; s.obj(); E.iz?.(G.gel.yan.y7 === 1 ? .3 : 0); }
}

// ================================================================= ODİN'İN KUZGUNLARI (js/odin.js'teki kuzgunun eşi; orada dışa verilmediği için burada da durur)
const P3 = (o, a, s, c, w, cu, n = 5) => { // yaprak biçimli telek: o kök, a uç yönü, s yan yön, c dışa yön
  const L = []; for (let i = 0; i <= n; i++) { const k = i / n, ww = w * Math.pow(S(Math.PI * Math.min(1, .16 + k * .80)), .62) * (k > .97 ? .12 : 1), m = V().copy(o).addScaledVector(a, k).addScaledVector(c, -cu * k * k); L.push([V().copy(m).addScaledVector(s, -ww).addScaledVector(c, -ww * .22), m, V().copy(m).addScaledVector(s, ww).addScaledVector(c, -ww * .22)]); } return L; };
const orgu = (B, L, dm = 1) => { const N = L.length - 1, z = R(); for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = L[i][j], b = L[i][j + 1], c = L[i + 1][j], d = L[i + 1][j + 1], q = (x, y) => [x === 1 ? dm : 0, y / N, x - 1, z]; B.push([a, q(j, i)], [b, q(j + 1, i)], [c, q(j, i + 1)], [b, q(j + 1, i)], [d, q(j + 1, i + 1)], [c, q(j, i + 1)]); } };
const mesh = (B, mat) => { const g = new T.BufferGeometry(), p = new Float32Array(B.length * 3), q = new Float32Array(B.length * 4); B.forEach(([v, d], i) => { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; if (d) q.set(d, i * 4); }); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aQ', new T.BufferAttribute(q, 4)); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; };
// gövde yüzeyi: boğumlu elips halkaları + üstüne kiremit gibi dizili küçük tüyler
const govde = (B, H, seg = 14, tn = 9, tl = .055, tw = .017) => { const pt = (k, a) => { const f = k * (H.length - 1), i = Math.min(H.length - 2, f | 0), t = f - i, h0 = H[i], h1 = H[i + 1], e = t * t * (3 - 2 * t), m = x => mix(h0[x], h1[x], e); return V(S(a) * m(2), m(1) + C(a) * m(3), m(0)); }; const N = 16; for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const a0 = j / seg * 6.2832, a1 = (j + 1) / seg * 6.2832, a = pt(i / N, a0), b = pt(i / N, a1), c = pt((i + 1) / N, a0), d = pt((i + 1) / N, a1); B.push([a, 0], [c, 0], [b, 0], [b, 0], [c, 0], [d, 0]); }
  if (tn) for (let i = 1; i < 15; i++) for (let j = 0; j < tn; j++) { const k = i / 15.5, a = (j + (i % 2) * .5) / tn * 6.2832, p = pt(k, a), p2 = pt(k + .02, a), p3 = pt(k, a + .1), ax = V().subVectors(p, p2).normalize(), sd = V().subVectors(p3, p).normalize(), n = V().crossVectors(ax, sd).normalize(); if (n.dot(V().subVectors(p, V(0, pt(k, 0).y * .5 + pt(k, Math.PI).y * .5, p.z))) < 0) n.negate(); orgu(B, P3(p.addScaledVector(n, .003), ax.multiplyScalar(tl * (.8 + R() * .4)).addScaledVector(n, tl * .16), sd, n, tw, .004, 3), .90); } };
let KG = null; const kargaGeo = () => { if (KG) return KG; const g = {}, X = V(1, 0, 0), Y = V(0, 1, 0);
  let B = []; govde(B, [[-.21, .015, .012, .012], [-.16, .02, .042, .036], [-.06, .012, .068, .064], [.04, .012, .072, .070], [.12, .035, .056, .056], [.17, .062, .042, .044]], 14, 11, .062, .020); g.gov = B;
  B = []; govde(B, [[-.05, -.02, .034, .036], [-.01, .0, .038, .040], [.035, .008, .036, .036], [.07, .004, .024, .024], [.085, .0, .015, .016]], 12, 9, .036, .012); for (let i = 0; i < 9; i++) { const a = (i - 4) * .30; orgu(B, P3(V(S(a) * .030, -.030, .02 - Math.abs(i - 4) * .004), V(S(a) * .012, -.045, -.018), V(C(a), 0, S(a) * .3), V(0, 0, 1), .007, 0, 3)); } g.bas = B;
  B = []; const gaga = (y0, h, len, tip) => { const N = 7, sg = 8, pt = (k, a) => { const w = .0145 * Math.pow(1 - k, .55) + .0008, hh = h * Math.pow(1 - k, .6) + .0008; return V(S(a) * w, y0 + C(a) * hh - tip * k * k * k, .072 + len * k); }; for (let i = 0; i < N; i++) for (let j = 0; j < sg; j++) { const a0 = j / sg * 6.2832, a1 = (j + 1) / sg * 6.2832, a = pt(i / N, a0), b = pt(i / N, a1), c = pt((i + 1) / N, a0), d = pt((i + 1) / N, a1); B.push([a, 0], [c, 0], [b, 0], [b, 0], [c, 0], [d, 0]); } }; gaga(-.010, .007, .058, .002); g.alt = B; B = []; gaga(.004, .0135, .070, .012); for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) orgu(B, P3(V(sx * .010, .012 - i * .004, .070), V(sx * .003, .001, .030), V(0, 1, 0), V(sx, 0, 0), .0022, 0, 2)); g.gaga = B;
  B = []; for (let i = 0; i < 11; i++) { const k = i / 10; orgu(B, P3(V(k * .205, .004 * S(k * 3), -.010), V(.02 + k * .03, -.004, -.165 - k * .02), X, Y, .0155, .012, 5)); } for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const k = (i + r * .3) / 9; orgu(B, P3(V(k * .20, .010 - r * .002, .018 - r * .010), V(.012, .004, -.060 - r * .022), X, Y, .014, .008, 3)); } g.ic = B;
  B = []; for (let i = 0; i < 10; i++) { const k = i / 9, a = mix(.16, 1.36, k), l = .175 + .085 * S(Math.min(1, k * 1.25) * 1.75) - .02 * k; orgu(B, P3(V(k * .115, .002 + k * .003, -.006 + k * .004), V(S(a) * l, .006, -C(a) * l), V(C(a), 0, S(a)), Y, .0135 - k * .003, .010, 6)); } for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const k = i / 7, a = mix(.10, 1.0, k); orgu(B, P3(V(k * .10, .010 - r * .002, .014 - r * .010), V(S(a) * .07, .004, -C(a) * (.065 + r * .025)), V(C(a), 0, S(a)), Y, .012, .006, 3)); } g.dis = B;
  B = []; for (let i = 0; i < 9; i++) { const a = (i - 4) / 4 * .42; orgu(B, P3(V(S(a) * .012, .006 - Math.abs(i - 4) * .0016, 0), V(S(a) * .16, -.006, -C(a) * (.175 - Math.abs(i - 4) * .010)), V(C(a), 0, S(a)), Y, .0145, .006, 5)); } g.kuy = B;
  B = []; const boru = (a, b, r0, r1) => { const d = V().subVectors(b, a).normalize(), u = V().crossVectors(d, Math.abs(d.y) > .9 ? X : Y).normalize(), w = V().crossVectors(d, u); for (let j = 0; j < 6; j++) { const p = (o, r, t) => V().copy(o).addScaledVector(u, C(t) * r).addScaledVector(w, S(t) * r), a0 = j / 6 * 6.2832, a1 = (j + 1) / 6 * 6.2832; B.push([p(a, r0, a0), 0], [p(b, r1, a0), 0], [p(a, r0, a1), 0], [p(a, r0, a1), 0], [p(b, r1, a0), 0], [p(b, r1, a1), 0]); } }; for (const s of [-1, 1]) { const d = V(s * .030, -.050, -.005), f = V(s * .034, -.112, .012); boru(d, f, .013, .0055); for (const a of [-.5, 0, .5]) boru(f, V(f.x + S(a) * .045, f.y - .004, f.z + C(a) * .050), .0045, .002); boru(f, V(f.x, f.y - .003, f.z - .030), .0045, .002); } g.bac = B; return KG = g; };
class Karga {
  constructor(G, ix = 0) {
    const g = kargaGeo(); this.G = G; this.u = { uIs: { value: 0 } }; const m = this.mat = new T.MeshStandardMaterial({ color: 0x08090d, roughness: .38, metalness: 0, side: T.DoubleSide, envMapIntensity: 1.7 }); m.onBeforeCompile = s => { s.uniforms.uIs = this.u.uIs; s.uniforms.uTime = G.eng.shared.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aQ;varying vec4 vQl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQl=aQ;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vQl;uniform float uIs,uTime;')
      // telek: saçaklar çapraz oluklar, orta damar parlak; parıltı bakış açısına göre mor, lacivert, yeşil
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float bz=(vQl.y*30.-abs(vQl.z)*9.)*step(.001,vQl.x+vQl.y);float aa=clamp(1.-fwidth(bz)*.55,0.,1.);vec3 gd=cross(normal,dFdx(vViewPosition)*dFdy(bz)-dFdy(vViewPosition)*dFdx(bz));normal=normalize(normal+gd/max(length(gd),1e-7)*sin(bz*6.2832)*.20*aa);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        float nv=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);float fz=nv*2.4+vQl.w*.55+vQl.y*.35;vec3 ir=.5+.5*cos(6.2832*(fz*.5+vec3(.02,.36,.60)));ir=mix(vec3(.085,.090,.105),ir*vec3(.10,.125,.20),.38);material.specularColor=ir*(.62+.6*pow(1.-nv,2.));material.roughness=mix(.30,.48,vQl.w)+.10*(1.-aa);`)
      .replace('#include <emissivemap_fragment>', `float qd=pow(clamp(vQl.x,0.,1.),26.);float dal=pow(.5+.5*sin(uTime*5.-vQl.y*5.-vQl.w*6.3),4.);diffuseColor.rgb*=.75+.5*vQl.w;totalEmissiveRadiance+=vec3(2.9,1.42,.28)*(qd*uIs*(.18+1.9*dal)+smoothstep(.75,1.4,uIs)*.9);{float nvk=saturate(dot(normal,normalize(vViewPosition))),fk=pow(1.-nvk,2.6);float lk=.45+.55*normal.y;totalEmissiveRadiance+=vec3(.17,.24,.38)*fk*(.55+.7*vQl.w)*(.5+.5*lk)+vec3(.020,.026,.044)*(.35+.65*nvk)*(.6+.8*vQl.w);}`); }; m.customProgramCacheKey = () => 'karga';
    this.goz = new T.MeshBasicMaterial({ color: new T.Color(3.4, 1.7, .34) }); const r = this.r = new T.Group(), bd = this.bd = new T.Group(); r.add(bd); bd.add(mesh(g.gov, m)); const bs = this.bs = new T.Group(); bs.position.set(0, .078, .175); bs.add(mesh(g.bas, m), this.gg = mesh(g.gaga, new T.MeshStandardMaterial({ color: 0x09090b, roughness: .30, metalness: .0, side: T.DoubleSide, envMapIntensity: 1.6 }))); const ag = this.ag = new T.Group(); ag.position.set(0, -.006, .066); const am = mesh(g.alt, this.gg.material); am.position.set(0, .006, -.066); ag.add(am); bs.add(ag); this.gzs = [];
    const kr = this.kr = new T.MeshBasicMaterial({ color: 0x000000 }); for (const s of [-1, 1]) { const e = new T.Group(); e.position.set(s * .0305, .014, .046); const a = new T.Mesh(new T.SphereGeometry(.0066, 14, 10), this.goz), b = new T.Mesh(new T.SphereGeometry(.0040, 12, 8), kr); b.position.set(s * .0034, .0002, .0014); e.add(a, b); bs.add(e); this.gzs.push(e); }
    // boyunda burma halka, bacakta bilezik: biri altın, biri gümüş
    { const tm = this.tm = new T.MeshStandardMaterial({ color: ix ? 0xb9c2cc : 0xd9a03c, roughness: .24, metalness: 1, envMapIntensity: 1.8 }), n = 150, P = []; for (const f of [0, Math.PI]) { const c = new T.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const a = -2.62 + i / 89 * 5.24, q = a * 13 + f; return V(S(a) * (.0485 + C(q) * .0030), -C(a) * (.0475 + C(q) * .0030), S(q) * .0030); })); P.push(new T.Mesh(new T.TubeGeometry(c, n, .0030, 6), tm)); } const tr = new T.Group(); tr.add(...P); for (const a of [-2.62, 2.62]) { const u = new T.Mesh(new T.SphereGeometry(.0072, 12, 10), tm); u.position.set(S(a) * .0485, -C(a) * .0475, 0); tr.add(u); } tr.position.set(0, .046, .138); tr.rotation.x = -.62; bd.add(tr); const bl = new T.Mesh(new T.TorusGeometry(.0074, .0026, 8, 18), tm); bl.rotation.x = 1.5; bl.position.set(.0325, -.094, .006); this.bl = bl; } bd.add(bs); this.ky = new T.Group(); this.ky.position.set(0, .018, -.185); this.ky.add(mesh(g.kuy, m)); bd.add(this.ky); this.bk = mesh(g.bac, m); this.bk.add(this.bl); bd.add(this.bk); this.kt = this.gk = 0;
    this.kn = [-1, 1].map(s => { const a = new T.Group(), b = new T.Group(); a.position.set(s * .050, .045, .075); a.scale.x = s; a.add(mesh(g.ic, m)); b.position.set(.205, 0, .004); b.add(mesh(g.dis, m)); a.add(b); bd.add(a); return [a, b, s]; }); r.scale.setScalar(1.55); G.eng.scene.add(r); r.visible = false; this.p = V(); this.yaw = 0; this.pt = 0; this.rl = 0; this.w = 1; this.ph = R() * 6; this.sd = R() * 9; this.bx = this.by = 0; this.bt = 0; }
  is(k) { this.u.uIs.value = k; }
  // yol: t -> konum; kon 1 olunca kanatlar kapanır, ayaklar tutar
  git(q, dt, kon = 0, y0) {
    if (dt <= 0) return; this.r.visible = true; const v = V().subVectors(q, this.p); if (v.length() > 3) v.set(0, 0, .01); this.p.copy(q); const s = v.length() / dt; if (y0 !== undefined && kon > .5) { let d = y0 - this.yaw; d = Math.atan2(S(d), C(d)); this.yaw += d * Math.min(1, dt * 6); } else if (s > .25) { let d = Math.atan2(v.x, v.z) - this.yaw; d = Math.atan2(S(d), C(d)); this.yaw += d * Math.min(1, dt * 8); this.rl += (cl(-d * 1.8, -1, 1) - this.rl) * Math.min(1, dt * 6); this.pt += (cl(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -.9, .7) - this.pt) * Math.min(1, dt * 6); } if (kon > .5) { this.pt += (-.42 - this.pt) * Math.min(1, dt * 6); this.rl *= Math.exp(-dt * 6); }
    const up = cl(v.y / dt * .35 + .45, .10, 1); this.ph += dt * mix(5, 13, up); this.w += ((1 - kon) - this.w) * Math.min(1, dt * 6.5); const w = this.w, f = S(this.ph) * mix(.22, .85, up) + .14, f2 = S(this.ph - .95) * mix(.18, .80, up) - .10; this.bd.rotation.set(this.pt, 0, this.rl * w, 'YXZ'); this.bd.position.y = S(this.ph + 1.6) * .018 * w + (1 - w) * .02; for (const [a, b, sd] of this.kn) { a.rotation.set(-.10 * w, sd * (1 - w) * 1.42, sd * (f * w - (1 - w) * .34), 'YXZ'); b.rotation.set(0, (1 - w) * 1.18 + (1 - up) * .16 * w, f2 * w, 'YXZ'); b.position.x = mix(.150, .205, w); b.scale.x = mix(.55, 1, w); }
    this.bk.visible = true; this.bk.scale.y = mix(1, .35, w); this.ky.rotation.set((1 - w) * .30 - S(this.ph) * .08 * w, 0, 0); this.ky.scale.x = mix(.55, 1.15, w * (1 - up * .3)); this.bt -= dt; if (this.bt < 0) { this.bt = .35 + R() * 1.1; this.hx = (R() - .5) * 1.1; this.hy = (R() - .5) * .5; } const kb = 1 - Math.exp(-dt * 16); this.bx += ((kon > .5 ? this.hx : 0) - this.bx) * kb; this.by += ((kon > .5 ? this.hy : 0) - this.by) * kb; this.kt = Math.max(0, this.kt - dt); const ga = this.kt > 0 ? S(Math.min(1, (.62 - this.kt) / .5) * Math.PI) : 0; this.ag.rotation.x = .02 + ga * .42; this.bs.position.z = .175 + ga * .020; this.gk -= dt; if (this.gk < -.13) this.gk = 1 + R() * 3; const kp = this.gk < 0 ? .12 : 1; for (const e of this.gzs) e.scale.y += (kp - e.scale.y) * Math.min(1, dt * 40); this.bs.rotation.set(-this.pt * .85 + this.by * (1 - ga) - ga * .16, this.bx * (1 - ga), S(this.sd + this.bx * 3) * .22 * kon, 'YXZ'); this.r.position.copy(this.p); this.r.rotation.y = this.yaw; }
  // öter: gaga açılır, baş öne uzanır
  ot(k = 1) { if (this.kt > 0) return; this.kt = .62; this.G.audio.play('karga', null, k); }
  gor(v) { this.r.visible = v; }
  sil() { this.G.eng.scene.remove(this.r); this.r.traverse(o => o.isMesh && o.geometry.dispose()); this.mat.dispose(); this.goz.dispose(); this.gg.material.dispose(); this.kr.dispose(); this.tm.dispose(); }
}
