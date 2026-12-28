// GÖREV 2 — Sessiz Midgard (harita 7) ve Yan Görev 1 — Son Mesaj
// Açılış sinematiği (acilis) → beş hedef: şehir merkezi (merkez sözü), keşif birlikleri (ilk_saldiri), dev Sentinel kalıntısı,
// enerji çekirdeği, Devriye Sentineli (boss sözü) → boss_yenilir (çekirdek ve öteki evrenlerin görüntüleri) → "GÖREV TAMAMLANDI" → gorev_sonu → Bifröst.
// Aşamalar: 1 açılış bitti · 2 merkeze varıldı · 3 keşif birlikleri yenildi · 4 kalıntı incelendi · 5 çekirdek bulundu (boss uyandı) · 6 boss yenildi
import { V, S, C, R, vr, cl, ss, run, PO, kap, devler, temizle, EMB, DUST, CYAN, LC } from './kit.js';
import { MAGE, LM } from './fx.js'; import { GOREV } from './senaryo.js'; import { DUYGU } from './yuz.js'; import { ozelDusman } from './foes.js';
import { gBasla, gKart, gTamam, hedefler, bekle, yoldas, soz, sozBek, adla, kesifKoy, yanKoy, yanKaydet, yanBitti, havuz, kayitModu, bifrost, telef } from './gortak.js';
import { yonu, yurut, yuruyenler, sutunIn, ekip } from './g01.js';

DUYGU.kapali ??= { 1: 1, 3: .45, 7: .2 };   // gözler kapalı (Heimdall yaşam arar)
const ISIK = [1.7, 1.08, .42], KOR = [1.7, .6, .15], uzk = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), PI = Math.PI;
const yerde = h => { let t = 0; return dt => (t += dt) > 2.5 || h.gr && !['down', 'ult', 'dive'].includes(h.st); };
// Loki'nin büyüsü: arada bir Thor'a en yakın Sentinel'i şaşırtır
// görünen yeşil büyü çatıdan (L.buyu); etkisi düşmanın kendi büyü kancasından (e.sasirt / e.bagla / e.cevir, MEKANIK-API §3), yoksa çatının etkisi
const buyule = (L, e, tip, sn) => { if (typeof e[tip] !== 'function') return L.buyu(e, tip, sn); if (!L.buyu(e, 'ac')) return false; e[tip](sn); return true; };
const lokiBuyu = (G, L, ilk = 8, ara = 15) => { let t = ilk, n = 0; return dt => { if (!L || L.bitti || G.cine) return; t -= dt; if (t > 0) return; const h = G.hero, e = G.foes.filter(f => !f.dead && !f.free && !f.untouch && f.d?.sp && f.st !== 'stun' && f.pos.y < 2 && uzk(f.pos, L.a.pos) < 30).sort((a, b) => uzk(a.pos, h.pos) - uzk(b.pos, h.pos))[0]; t = e && buyule(L, e, e.boss || n++ % 2 === 0 ? 'sasirt' : 'bagla', e.boss ? 1.6 : n % 2 ? 3.2 : 5) ? ara : 2.5; }; };

// ================================================================= YAN GÖREV 1 — SON MESAJ
// Altın ışık ilk vericidedir. Üç verici sırayla bulunur; her birinde kayıt, kayıt görüntüsüyle dinlenir; üçüncünün ardından Thor ile Loki konuşur.
function* y1(G, s, Y) {
  const h = G.hero, S0 = G.world.w.set, N = S0.N, g = GOREV.y1, L = (G.yol || []).find(q => q.k === 'loki' && !q.bitti), AN = ['kayit1', 'kayit2', 'kayit3'];
  const cihaz = i => { const p = S0.sinyal?.[i]?.p || N.sinyal[i]; return V(p.x, 0, p.z); }, yak = (i, on) => { try { S0.sinyal?.[i]?.yan?.(on); } catch { } };
  try {
    for (let i = 0; i < 3; i++) {
      const w = N.sinyal[i], c = cihaz(i);
      if (i > 0) { yak(i, true); s.obj(`Yan görev: ${g.ad}`, `Sinyal kaynağı: ${i + 1} / 3`); yield* bekle(G, s, () => uzk(h.pos, w) < 3.6 && h.pos.y < 3, { isaret: w, r: 2.8 }); s.obj(); yield yerde(h); }
      s.again = false; s.cut(true);
      let d = V(w.x - c.x, 0, w.z - c.z); if (d.length() < .3) d.set(0, 0, -1); d.normalize(); const q = V(c.x + d.x * 2.1, 0, c.z + d.z * 2.1), yw = yonu(q, c), r = V(C(yw), 0, -S(yw)), GZ = V(c.x, .95, c.z);
      h.pos.copy(q); h.yaw = yw; h.gr = true; h.cc = 'look'; h.bak = GZ.clone(); h.tutK = 'yer'; h.duygu = 'huzun';
      if (L) { L.dur(V(q.x + r.x * 1.5 + d.x * .7, 0, q.z + r.z * 1.5 + d.z * .7)); L.a.yaw = yonu(L.a.pos, c); L.a.look = GZ.clone(); L.a.set(PO.dur, .4); }
      const yakin = { p: [V(c.x + d.x * 1.5 + r.x * .9, 1.25, c.z + d.z * 1.5 + r.z * .9), V(c.x + d.x * 1.2 + r.x * .7, 1.15, c.z + d.z * 1.2 + r.z * .7)], l: V(c.x, .82, c.z), fov: [38, 33], ap: .6 };
      if (i === 0) {   // Thor sinyali bulur: yaşayan birinden gelmiyor, bir zamanlar gönderilmiş bir yardım kaydı
        yak(0, true); s.shot({ p: [V(q.x + d.x * 5 - r.x * 3, 2.4, q.z + d.z * 5 - r.z * 3), V(q.x + d.x * 3.4 - r.x * 2, 1.8, q.z + d.z * 3.4 - r.z * 2)], l: V(c.x, 1.0, c.z), fov: [46, 40], d: 4, ease: 'lin', ap: .3, hand: .6 });
        if (!s.sk) G.audio.play('servo', GZ, .5); yield 2.2; h.cbd = .7; h.cineF = fr => fr.set(PO.diz); s.shot({ d: 3, ease: 'lin', hand: .6, ...yakin }); yield run(2.0, t => { if (R() < .2) G.fx.sparks(V(c.x + vr(.2), .8, c.z + vr(.2)), 3, 2, EMB, { up: 1 }); });
      }
      const K = s.sahne({ kisi: L ? { Loki: L.a } : {}, nesne: { '*': yakin } }); K.ses = { Insan: () => GZ.clone() };
      kayitModu(G, true, g.yazi?.[AN[i]]?.[0] || 'Kayıt'); if (!s.sk) G.audio.play('chalk', GZ, .4);
      yield* s.oyna('y1', AN[i], K); kayitModu(G, false);
      if (i === 2) {   // Thor sessiz kalır
        h.cineF = null; h.cbd = .6; h.duygu = 'huzun'; h.bak = GZ.clone(); s.shot({ p: [V(q.x - d.x * 1.3 + r.x * .5, 1.62, q.z - d.z * 1.3 + r.z * .5), V(q.x - d.x * 1.1 + r.x * .4, 1.62, q.z - d.z * 1.1 + r.z * .4)], l: V(q.x, 1.64, q.z), fov: [31, 28], d: 4, ease: 'lin', ap: .8, hand: .6 }); yield 2.4;
        yield* s.oyna('y1', 'kayit_sonrasi', K);
      }
      s.bit(K); h.cineF = null; h.cbd = undefined; h.tutK = null; if (L) { L.a.look = null; L.izle(); } s.cut(false, .8);
      if (i < 2 && !s.sk) G.ui.toast(`${g.ad}: ${i + 1} / 3`, 2.4);
    }
    yanBitti(G, 'y1');
  } finally { kayitModu(G, false); s.obj(); for (let i = 0; i < 3; i++) yak(i, false); h.cineF = null; h.cbd = undefined; L?.izle(); }
}
yanKaydet('y1', y1);

// ================================================================= ÖTEKİ EVRENLERİN GÖRÜNTÜLERİ (çekirdeğin gösterdikleri)
// n: 1 bir gezegen patlar · 2 başka bir gerçeklikte gök kararır · 3 bir başka evrende devasa Sentinel orduları. Kamera şehrin çok üstünde, uzayda
function* goru(G, s, n, dv, sn) {
  const co = G.cosmos, cu = co.u, au = G.audio, Y = 900, flas = k => { if (!s.sk) G.eng.G.uWhite.value.set(1, .78, .5, k); };
  const ordu = t => { if (dv) for (let i = 0; i < 30; i++) { const a = i % 6, b = i / 6 | 0; dv.koy(i, (a - 2.5) * 46 + (b % 2) * 23, Y - 20 + S(t * 1.7 + i) * .5, 110 + b * 60 - t * 7, PI, 5.6, 0, .03 * S(t * 1.3 + i)); } };
  flas(.9);
  if (n === 1) {
    co.show({ mode: 0, c: V(60, Y - 20, 430), r: 150, gr: [.5, 2.3, .8] }); cu.uImp.value.set(-.3, .3, -.9).normalize(); cu.uCr.value = .55;
    s.shot({ p: [V(-60, Y + 40, 60), V(-150, Y + 70, -40)], l: [V(56, Y - 16, 430), V(60, Y - 20, 430)], fov: [40, 52], d: 6, ease: 'out', ap: 0, hand: .8 }); let bo = 0;
    yield run(sn ?? 4.4, t => { cu.uCr.value = Math.min(1, .55 + t * .5); cu.uBr.value = ss(t, .5, 2.0) * 1.2; if (t > .9 && !bo) { bo = 1; co.burst(); if (!s.sk) { au.play('boomBig', null, 1.3); G.eng.G.uWhite.value.set(.7, 1, .8, .5); G.cam.shake(.8); } } if (bo) { const x = t - .9; cu.uFl.value = 1.9 * Math.exp(-x * .75); cu.uWave.value = .5 + x * 1.5; } });
  } else if (n === 2) {
    co.show({ mode: 1, c: V(0, Y, 460), r: 210 }); if (!s.sk) au.play('well', null, .8);
    s.shot({ p: [V(0, Y + 130, -60), V(30, Y + 200, 10)], l: [V(0, Y, 460), V(0, Y - 20, 460)], fov: [52, 58], d: 5, ease: 'lin', ap: 0, hand: .6 });
    yield run(sn ?? 3.8, t => { cu.uWave.value = .001 + ss(t, .2, 3.4) * 1.9; cu.uDark.value = ss(t, 1.0, 3.7) * 1.05; });
  } else {
    co.show({ mode: 0, c: V(-140, Y + 110, 980), r: 430, gr: [2.6, .45, .12] }); cu.uImp.value.set(.2, -.3, -.9).normalize(); cu.uCr.value = .5; ordu(0); if (!s.sk) { au.play('horn', null, .8); au.play('rumble', null, .8); }
    s.shot({ p: [V(-34, Y + 4, -34), V(16, Y + 9, -8)], l: [V(0, Y + 26, 200), V(0, Y + 22, 200)], fov: [58, 50], d: 6, ease: 'lin', ap: 0, hand: 1.5 });
    yield run(sn ?? 4.2, t => { ordu(t); G.cam.shake(.012); if (R() < .5) G.fx.p(2, vr(160), Y - 10 + R() * 60, 60 + R() * 300, 0, 2, 0, .5, 3, 1, 0, 0, [2.2, .5, .15]); });
  }
  co.hide(); if (dv) for (let i = 0; i < 30; i++) dv.koy(i, 0, -9e3, 0, 0, 1); flas(.7);
}

export function* g02(G, s) {
  const h = G.hero, H = hedefler(G, s, 'g02'), fx = G.fx, ab0 = G.eng.G.uAb.value; let yr = null, boss = null, e0 = null;
  // açılışta uyanan Sentinel dumanın içine yürür; oyuncu bakmıyorken ya da çok uzaklaşınca sahadan çekilir (keşif birliğiyle geri gelir)
  const cekil = () => { if (!e0 || e0.dead || e0.free) { e0 = null; return; } const c = G.eng.cam, d = V(e0.pos.x - c.position.x, 0, e0.pos.z - c.position.z), l = d.length(), f = c.getWorldDirection(V()).setY(0).normalize(); if (l > 95 || l > 28 && d.dot(f) / l < .2) { e0.kill(); e0 = null; } };
  yanKaydet('y1', y1);   // gyan.js'teki yer tutucu sonradan yüklenir; Son Mesaj'ın sahibi bu dosyadır
  try {
    const a = yield* gBasla(G, s, 'g02', { kart: false }), S0 = G.world.w.set, N = S0.N, hall = kap(G);
    const dv = G.tp?.[0] && G.tp[0].free !== false ? devler(G, 30) : null;   // ordu görüntüsünün devleri: sahada düşman yokken kurulur
    hall.tick = dt => { yr?.(dt); };
    const g = N.giris, m = N.merkez, BP = N.bina, u = N.uyanan, CK = N.cekirdek, CO = N.cekirdekOn || V(CK.x, 0, CK.z - 7), BA = N.bossAlan, KL = N.kalinti;
    const L = yoldas(G, 'loki', g.x - 2.4, g.z - 1.3), lk = L.a;
    const E = ekip(G, [[g.x + 2.6, g.z - 1.0, 0], [g.x + .5, g.z - 3.2, 0]], ['tyr', 'heimdall']), ty = E.tyr, hd = E.heimdall, hep = [lk, ty, hd].filter(Boolean);
    const kisi = () => ({ Loki: lk, ...(ty ? { Tyr: ty } : {}), ...(hd ? { Heimdall: hd } : {}) }), sakla = on => { for (const x of [ty, hd]) if (x) { x.vis = !on; x.v = 0; } };
    kesifKoy(G, 'acil_2', N.kesif[1]); kesifKoy(G, 'acil_3', N.kesif[2]); yanKoy(G, s, 'y1', N.sinyal[0]); S0.cekirdek?.guc?.(.5);
    s.music('m_midgard'); G.maxTok = 0;

    // ---------------------------------------------------------------- AÇILIŞ SİNEMATİĞİ
    if (a < 1) {
      s.cut(true); const P = [V(g.x, 0, g.z), V(g.x - 2.4, 0, g.z - 1.3), V(g.x + 2.6, 0, g.z - 1.0), V(g.x + .5, 0, g.z - 3.2)];
      h.show(false); h.pos.copy(P[0]); h.yaw = 0; h.gr = true; h.cc = 'look'; L.dur(P[1], 0); for (const x of hep) x.vis = false;
      // gök duman tabakasıyla kaplı; şehirlerden yalnız harabeler kalmış
      s.shot({ p: [V(g.x + 34, 52, g.z - 64), V(g.x + 16, 30, g.z - 30)], l: [V(m.x, 10, m.z + 20), V(m.x, 6, m.z)], fov: [56, 50], d: 9, ease: 'lin', ap: 0, hand: .5 }); G.fade(0, 1.2); yield 1.8; gKart(G, s, 'g02'); yield 4.4;
      s.shot({ p: [V(g.x - 9, 1.1, g.z + 30), V(g.x - 7.5, 1.4, g.z + 22)], l: [V(g.x + 2, 3.5, g.z - 4), V(g.x + 1, 3, g.z - 8)], fov: [50, 44], d: 6, ease: 'lin', ap: .1, hand: .6 }); yield 2.4;
      // Bifröst ışığı söner; Thor ve ekibi yıkık şehrin ortasında belirir
      s.shot({ p: [V(g.x + 6.4, 1.2, g.z + 9), V(g.x + 5.4, 1.5, g.z + 7.6)], l: V(g.x, 1.7, g.z - 1.2), fov: [50, 44], d: 5, ease: 'lin', hand: .6 });
      yield* sutunIn(G, s, P, () => { h.show(true); for (const x of hep) x.vis = true; });
      // Thor çevresine bakar
      h.duygu = 'saskin'; h.tutK = 'yer'; for (const [i, x] of hep.entries()) x.look = V(g.x + (i - 1) * 46, 9, g.z + 60); yield 1.4;
      s.shot({ p: (k, t) => V(g.x + S(.5 + t * .16) * 2.6, 1.64, g.z + C(.5 + t * .16) * 2.6), l: V(g.x, 1.64, g.z), fov: [32, 30], d: 5, ap: .7, hand: .7 }); h.bak = V(g.x - 50, 14, g.z + 40); yield 1.5; h.bak = V(g.x + 60, 20, g.z + 50); h.duygu = 'huzun'; yield 1.6; h.bak = V(g.x, 4, g.z + 80); yield .8;
      let gn = 0; const TP = V(BP.x + 2.3, 0, BP.z + 2.55), LP = V(BP.x + 2.8, 0, BP.z - 2.3), HP = V(BP.x + 4.7, 0, BP.z - .2), yz = x => yonu(x, BP);
      const K = s.sahne({ kisi: kisi(), genis: () => gn ? { p: [V(BP.x - 3.0, 2.6, BP.z - 8.2), V(BP.x - 2.5, 2.45, BP.z - 7.2)], l: [V(u.x, 1.6, u.z), V(u.x, 2.0, u.z + 5)], fov: [42, 38], ap: 0 } : null,   /* ekip dizden yukarı kadrajda (eskiden alt kenarda belden kesiliyordu) */
        on: {
          // Thor yıkık bir binanın önünde durur
          'acilis#5': function* () {
            h.duygu = 'huzun'; h.bak = V(BP.x - 8, 14, BP.z); yr = yuruyenler([[lk, LP, 2.0, yz(LP)], ...(ty ? [[ty, TP, 2.0, yz(TP)]] : []), ...(hd ? [[hd, HP, 1.9, yz(HP)]] : [])]);
            s.shot({ p: [V(g.x + 3.6, 1.5, g.z - 4.6), V(g.x + 2.4, 1.7, g.z - 2.6)], l: () => V(h.pos.x, 1.45, h.pos.z), fov: [44, 40], d: 4, ease: 'lin', ap: .2, hand: .7 });
            yield* yurut(G, V(g.x + (BP.x - g.x) * .42, 0, g.z + (BP.z - g.z) * .55), 2.5);
            h.pos.set(BP.x + 5.6, 0, BP.z + .3); s.shot({ p: [V(BP.x - 3.4, .9, BP.z + 1.9), V(BP.x - 3.0, 1.2, BP.z + 1.5)], l: () => V(h.pos.x, 1.5, h.pos.z), fov: [42, 38], d: 4, ease: 'lin', ap: .3, hand: .7 });
            yield* yurut(G, BP, 2.1); yr = null; h.pos.set(BP.x, 0, BP.z); h.yaw = -PI / 2; h.tutK = 'yer';
            lk.at(LP.x, LP.z, yz(LP), PO.dur); ty?.at(TP.x, TP.z, yz(TP), PO.dur); hd?.at(HP.x, HP.z, yz(HP), PO.dur); for (const x of hep) x.v = 0;
          },
          // bir süre sessiz kalır
          'acilis#6': function* () { s.shot({ p: [V(BP.x + 4.4, .85, BP.z - 1.3), V(BP.x + 3.7, .95, BP.z - 1.1)], l: [V(BP.x - 3, 2.2, BP.z + .2), V(BP.x - 3, 3.5, BP.z + .2)], fov: [50, 46], d: 4, ease: 'lin', ap: 0, hand: .6 }); yield 2.8; },
          // Heimdall gözlerini kapatır
          'acilis#8': function* () {
            if (!hd) return; const e = K.kisi.Heimdall.goz, f = V(S(hd.yaw), 0, C(hd.yaw)), r = V(f.z, 0, -f.x); hd.look = null; hd.duy('kapali', 1);
            s.shot({ p: [e.clone().addScaledVector(f, 1.25).addScaledVector(r, .4), e.clone().addScaledVector(f, 1.0).addScaledVector(r, .3)], l: e, fov: [30, 27], d: 3, ease: 'lin', ap: .8, hand: .5 });
            let n = 0; yield run(2.4, t => { if (t > .4 + n * .55 && n < 3) { n++; fx.ring(V(hd.pos.x, .06, hd.pos.z), 4 + n * 7, ISIK, 1.3); } });
          },
          // uzakta devasa metalik bir ses; bir Sentinel yıkıntıların arasından ayağa kalkar
          'acilis#9': function* () {
            gn = 1; if (!s.sk) { G.audio.play('horn', V(u.x, 4, u.z), 1); G.audio.play('rumble', null, .8); G.cam.shake(.45); }
            for (const x of hep) { x.yaw = yonu(x.pos, u); x.look = V(u.x, 4, u.z); x.duy('saskin', .7); } h.yaw = yonu(h.pos, u); h.bak = V(u.x, 4, u.z); h.duygu = 'azim'; h.tutK = 'hazir';
            e0 = ozelDusman(G, 'devriye', u.x, u.z, { uyku: true, bar: false }); e0.yaw = yonu(e0.pos, h.pos);   // şehrin nöbetçisi: sonra çekirdeğin başında karşılarına çıkar
            s.shot({ p: [V(BP.x + 1.4, 1.7, BP.z - 3.2), V(BP.x + 2.0, 1.75, BP.z - 2.6)], l: V(u.x, 3.4, u.z), fov: [27, 22], d: 5, ease: 'lin', ap: 0, hand: 1.3 });
            yield .9; e0.uyan?.(); yield 3.5; e0.hedef = V(u.x + 46, 0, u.z + 58);
          },
          // Thor yanıtı Loki'ye doğru yarım dönerek verir: yakın çekim yüzünü görür (gövdesi deve dönükken kamera ensesinde kalıyordu)
          'acilis#10': () => { h.yaw = yonu(h.pos, LP) - .5; },
        } });
      yield* s.oyna('g02', 'acilis', K); s.bit(K); yr = null;
      // Thor çekici kavrar; Tyr ile Heimdall sağ kalan aramaya ayrılır
      h.pos.set(BP.x, 0, BP.z); h.yaw = yonu(h.pos, u); h.tutK = 'hazir'; h.duygu = 'ofke'; lk.at(LP.x, LP.z, lk.yaw, PO.dur); ty?.at(TP.x, TP.z, PI / 2, PO.dur); hd?.at(HP.x, HP.z, PI / 2, PO.dur); for (const x of [ty, hd]) if (x) x.look = null;
      if (!s.sk) { const p = h.maceTip?.() || V(h.pos.x, 1.2, h.pos.z); for (let i = 0; i < 4; i++) fx.bolt(p, V(p.x + vr(.9), p.y + vr(.9), p.z + vr(.9)), { w: .025, k: 5, seg: 12, jag: .2, life: .3, del: i * .12 }); G.audio.play('thunder', null, .5); fx.light(p, LC, 300, .5, 24); }
      s.shot({ p: [V(BP.x + 1.6, 1.3, BP.z + 3.6), V(BP.x + 1.2, 1.5, BP.z + 3.0)], l: [V(BP.x + .4, 1.5, BP.z), V(BP.x + 2.4, 1.5, BP.z - .6)], fov: [42, 46], d: 3, ap: .3, hand: .8 });
      yr = yuruyenler([...(ty ? [[ty, V(TP.x + 9, 0, TP.z + 1), 2.2]] : []), ...(hd ? [[hd, V(HP.x + 9, 0, HP.z - 1), 2.0]] : [])]); yield 2.2; yr = null;
      if (e0) { if (!e0.dead && !e0.free) e0.kill?.(); e0 = null; }   // uyanan Sentinel dumanın içine yürüdü; oynanışa vurulamayan, yanıt vermeyen bir dev kalmaz (çekirdeğin başında yeniden çıkar)
      sakla(true); h.duygu = null; h.bak = null; h.tutK = null; L.izle(); s.cut(false, .9); s.as(1);
    } else {
      const p = [g, BP, m, m, KL, V(CO.x, 0, CO.z - 12), CO][Math.min(a, 6)], o = a === 4 ? [8, -6] : [0, 0]; h.pos.set(p.x + o[0], 0, p.z + o[1]); h.yaw = G.cam.yaw = a === 4 ? yonu(h.pos, CO) : 0; L.isinla(V(h.pos.x - 1.8, 0, h.pos.z - 1.6), true); sakla(true);
      if (a < 6) G.fade(0, 1);
    }

    // ---------------------------------------------------------------- 1) Yıkılmış şehir merkezine ulaş
    if (a < 2) {
      H.ac(0); yield* bekle(G, s, () => { cekil(); if (e0) e0.untouch = true; return uzk(h.pos, m) < 10; }, { isaret: m, r: 4, yan: ['y1'] }); H.tamam(0);
      yield* sozBek(G, s, 'g02', 'merkez'); s.as(2);
    }
    // ---------------------------------------------------------------- 2) Sentinel keşif birliklerini etkisiz hale getir
    if (a < 3) {
      if (e0 && !e0.free) e0.kill(); e0 = null; H.ac(1); if (!s.sk) { G.audio.play('horn', null, .7); G.audio.play('rumble', null, .6); G.cam.shake(.4); }
      for (const [x, z] of [[m.x - 12, m.z + 10], [m.x + 13, m.z + 7]]) G.spawn('tepe', x, z, { giris: 'kalk' });
      soz(G, s, 'g02', 'ilk_saldiri'); const k0 = G.stat.kills, by = lokiBuyu(G, L, 9, 16); let n = -1;
      yield* s.wave(['kuz', 'kuz', 'tepe', 'kuz', 'avci', 'kuz', 'havan'], { max: 3, tok: 2, mus: 'm_savas', yer: [m.x, m.z, 26], her: dt => { by(dt); const k = G.stat.kills - k0; if (k !== n) H.say(`Etkisiz: ${n = k} / 9`); G.goal = uzk(h.pos, m) > 52 ? V(m.x, 2, m.z) : null; } });
      G.goal = null; H.tamam(1); s.music('m_midgard'); G.maxTok = 0; s.as(3);
      { const hv = havuz(G, s, ['Thor', 'Loki']); try { hv.next(); hv.return(); } catch { } }   // sakin an: havuzdan bir atışma, yürürken söylenir (beklemeden)
    }
    // ---------------------------------------------------------------- 3) Büyük Sentinel kalıntılarını incele
    if (a < 4) {
      H.ac(2); yield* bekle(G, s, () => !s.sub.length && s.st <= 0, { isaret: KL, r: 3.4, yan: ['y1'] });   // havuzdaki atışma yarıda kesilmesin: sahne söz bitince açılır
      yield* bekle(G, s, () => uzk(h.pos, KL) < 5.5 && h.pos.y < 3, { isaret: KL, r: 3.4, yan: ['y1'] }); yield yerde(h);
      s.again = false; s.cut(true); const kg = S0.kalinti?.position || V(KL.x - 27, 0, KL.z + 11), G0 = V(kg.x + 12, 4.2, kg.z - 1.5), T0 = V(G0.x - 2.5, 0, kg.z - 12.5), TY = V(G0.x - .8, 0, kg.z - 7.2), yw = yonu(T0, G0);
      h.pos.copy(T0); h.yaw = yw; h.gr = true; h.bak = G0.clone(); h.duygu = 'saskin'; h.tutK = 'yer'; L.dur(V(T0.x + 2.4, 0, T0.z - 1.0), yw); lk.look = G0.clone();
      // sokağa boydan boya yıkılmış dev: kuzeydeki sokaktan, gövdenin üstünden iki küçük siluet
      s.shot({ p: [V(G0.x + 1.5, 15, kg.z + 30), V(G0.x + .5, 11, kg.z + 23)], l: [V(G0.x, 4, kg.z), V(G0.x - 1, 2.5, kg.z - 8)], fov: [56, 50], d: 5, ease: 'lin', ap: 0, hand: .6 }); yield 3.4;
      yr = yuruyenler([[lk, V(TY.x + 2.6, 0, TY.z - 1.6), 2.0, yw]]);
      s.shot({ p: [V(T0.x - 2.6, .9, T0.z - 3.4), V(T0.x - 2.0, 1.1, T0.z - 2.2)], l: [V(G0.x, 3.2, G0.z), V(G0.x, 4.6, G0.z)], fov: [50, 46], d: 4, ease: 'lin', ap: .15, hand: .7 });
      yield* yurut(G, TY, 2.1); yr = null; lk.v = 0; lk.at(TY.x + 2.6, TY.z - 1.6, yw, PO.dur); h.yaw = yonu(TY, G0); h.bak = G0.clone();
      // el zırha uzanır: Asgard'ın tanımadığı bir işçilik; Loki'nin büyüsü oymaları ışıtır
      h.jest?.oyna('elUzat', { d: 2.2, sag: true }); s.shot({ p: [V(TY.x - 2.8, 1.45, TY.z - 3.6), V(TY.x - 2.1, 1.55, TY.z - 2.7)], l: [V(G0.x - .4, 1.9, G0.z - 3), V(G0.x - .4, 2.3, G0.z - 3)], fov: [46, 42], d: 4, ease: 'lin', ap: .2, hand: .7 }); yield 1.6;
      L.buyu(V(G0.x, G0.y, G0.z - 3.5), 'ac', { r: 2, n: V(0, .2, -1) }); yield run(2.2, t => { if (t > .8 && R() < .22) { const q = V(G0.x + vr(5), 2 + R() * 4, G0.z - 3.4 + vr(.6)); fx.glow(q, 1.4, MAGE, .5, 1.2); } fx.light(V(G0.x, 3, G0.z - 4), LM, 50, .08, 26); });
      // oymalardaki ışık gövde boyunca akar; aynı ışık şehrin ortasında, çekirdekte atar
      s.shot({ p: [V(TY.x - 3.6, 2.9, TY.z - 3.0), V(TY.x - 2.6, 3.2, TY.z - 2.4)], l: [V(G0.x, 4.1, G0.z - 3), V(G0.x + 13, 4.6, G0.z - 3)], fov: [48, 44], d: 2.6, ap: 0, hand: .8 }); if (!s.sk) G.audio.play('rise', null, .6);
      h.bak = V(G0.x + 30, 4, G0.z); lk.look = V(G0.x + 30, 4, G0.z); h.duygu = 'azim';
      yield run(2.3, t => { const q = V(G0.x + 17 * t / 2.3, 3.4 + S(t * 3) * .6, G0.z - 3.6); fx.ring(q, 1.5, KOR, .5, V(0, .2, -1).normalize()); fx.light(q, [1, .42, .12], 240, .1, 26); if (R() < .6) fx.sparks(q, 4, 5, EMB); });
      s.shot({ p: [V(CK.x + 9.5, 5.6, CK.z - 12.5), V(CK.x + 6.6, 4, CK.z - 8.6)], l: V(CK.x, 1.5, CK.z), fov: [44, 38], d: 3.2, ease: 'lin', ap: .3, hand: .6 }); if (!s.sk) G.audio.play('beamCharge', V(CK.x, 1.5, CK.z), .5);
      yield run(2.6, t => { S0.cekirdek?.guc?.(.6 + .8 * ss(t, 0, 1.2) + .15 * S(t * 9)); fx.light(V(CK.x, 2, CK.z), [1, .42, .12], 520 * ss(t, 0, 1), .1, 50); if (R() < .3) fx.sparks(V(CK.x + vr(.5), 1.5 + vr(.5), CK.z + vr(.5)), 4, 5, EMB); });
      h.yaw = yonu(h.pos, CK); lk.yaw = yonu(lk.pos, CK);
      S0.cekirdek?.guc?.(1.4); h.bak = null; h.duygu = null; h.tutK = null; lk.look = null; L.izle(); s.cut(false, .9); H.tamam(2); s.as(4);
    } else S0.cekirdek?.guc?.(1.4);
    // ---------------------------------------------------------------- 4) Merkezdeki enerji çekirdeğini bul
    const BX = BA.x + 14, BZ = BA.z - 13, olay = () => { };
    if (a < 5) {
      H.ac(3); yield* bekle(G, s, () => uzk(h.pos, CO) < 7.5 && h.pos.y < 3, { isaret: CO, r: 4, yan: ['y1'] }); yield yerde(h);
      // çekirdek: havada duran, Sentinel kıskaçlarının tuttuğu enerji. Toprak sarsılır, nöbetçisi uyanır
      s.again = false; s.cut(true); temizle(G); h.pos.set(CO.x, 0, CO.z); h.yaw = 0; h.gr = true; h.bak = V(CK.x, 1.5, CK.z); h.duygu = 'saskin'; h.tutK = 'yer'; L.dur(V(CO.x - 2.3, 0, CO.z - 1.2), 0); lk.look = V(CK.x, 1.5, CK.z); s.music('none');
      s.shot({ p: [V(CK.x + 6.5, 3.2, CK.z - 8), V(CK.x + 4.2, 2.3, CK.z - 5.4)], l: V(CK.x, 1.5, CK.z), fov: [42, 35], d: 4.5, ease: 'lin', ap: .4, hand: .6 }); if (!s.sk) G.audio.play('beamCharge', V(CK.x, 1.5, CK.z), .6);
      yield run(2.8, t => { S0.cekirdek?.guc?.(1.1 + .4 * S(t * 6)); if (R() < .25) fx.sparks(V(CK.x + vr(.6), 1.5 + vr(.6), CK.z + vr(.6)), 4, 5, EMB); });
      H.tamam(3); if (!s.sk) { G.audio.play('rumble', null, 1); G.audio.play('horn', V(BX, 4, BZ), .9); G.cam.shake(.6); }
      h.yaw = yonu(h.pos, V(BX, 0, BZ)); h.bak = V(BX, 5, BZ); h.duygu = 'azim'; h.tutK = 'hazir'; lk.yaw = yonu(lk.pos, V(BX, 0, BZ)); lk.look = V(BX, 5, BZ); lk.duy('saskin', .7);
      s.shot({ p: [V(CO.x - 3.2, 1.0, CO.z + 2.6), V(CO.x - 2.6, .8, CO.z + 2.0)], l: [V(BX, 30, BZ), V(BX, 5.5, BZ)], fov: [54, 50], d: 2.2, ap: 0, hand: 1.5 }); yield .8;
      boss = ozelDusman(G, 'devriye', BX, BZ, { giris: '', olay, hp: 1.3 }); adla(boss, 'Devriye Sentineli', 'Sentinel'); yield 2.6;   // nöbetçi gökten iner
      s.shot({ p: [V(BX - 5.5, 1.2, BZ + 9), V(BX - 4.6, 1.0, BZ + 7.8)], l: () => boss.aim?.(V()) || V(BX, 6, BZ), fov: [40, 36], d: 2.2, ease: 'lin', ap: 0, hand: 1.2 }); boss.konus?.(1.6); yield 1.5;
      h.bak = null; h.duygu = null; h.tutK = null; lk.look = null; L.izle(); s.cut(false, .7); s.as(5);
    }
    // ---------------------------------------------------------------- 5) Devriye Sentinel boss'unu yen
    if (a < 6) {
      H.ac(4); s.music('m_boss'); S0.cekirdek?.guc?.(1.4); G.maxTok = 2;
      if (!boss || boss.dead || boss.free) { boss = ozelDusman(G, 'devriye', BX, BZ, { giris: '', olay, hp: 1.3 }); adla(boss, 'Devriye Sentineli', 'Sentinel'); }
      { let t = 0; yield dt => (t += dt) > 6 || !['drop', 'land', 'kalk'].includes(boss.st) || boss.dead; }
      G.ui.boss(boss); G.lock = boss; G.lk = true; soz(G, s, 'g02', 'boss'); boss.konus?.(3.6);
      const by = lokiBuyu(G, L, 12, 17); let d1 = 0, d2 = 0;
      yield dt => { by(dt); const k = boss.hp / boss.maxHp;
        if (!d1 && k < .62) { d1 = 1; for (let i = 0; i < 3; i++) G.spawnDrone(boss.pos.x + vr(8), 15 + i * 2, boss.pos.z + vr(8), i * .4); if (!s.sk) G.audio.play('horn', boss.pos, .6); }
        if (!d2 && k < .3) { d2 = 1; G.spawn('tepe', BA.x - 14, BA.z - 10, { giris: 'kalk' }); }
        G.goal = uzk(h.pos, boss.pos) > 44 ? V(boss.pos.x, 4, boss.pos.z) : null; return boss.dead; };
      G.goal = null; G.ui.boss(null); G.lock = null; H.tamam(4); s.as(6); { let t = 0; yield dt => (t += dt) > 8 || !s.sub.length && s.st <= 0; }
    }

    // ---------------------------------------------------------------- BOSS YENİLİR: çekirdek, Heimdall'ın gördükleri
    yield yerde(h); s.again = false; s.cut(true); s.music('m_midgard'); G.maxTok = 0;
    if (boss && !boss.free && !(boss.t > 3.2)) {   // Sentinel'in gövdesi yere düşer (gövde çözülmeye yüz tutmuşsa boş sokağa bakılmaz)
      temizle(G, boss); const b = boss.pos, yw = yonu(b, h.pos); h.bak = V(b.x, 3, b.z);
      s.shot({ p: [V(b.x + S(yw + .7) * 13, 2.2, b.z + C(yw + .7) * 13), V(b.x + S(yw + .6) * 11, 1.6, b.z + C(yw + .6) * 11)], l: [V(b.x, 4, b.z), V(b.x, 1.6, b.z)], fov: [46, 42], d: 3.2, ease: 'out', ap: 0, hand: 1.4 }); yield 3.0;
    }
    temizle(G); const TH = V(CK.x + .4, 0, CK.z - 5.3), TP = V(CK.x + 3.3, 0, CK.z - 6.4), LP = V(CK.x - 2.7, 0, CK.z - 6.0), HP = V(CK.x - 1.3, 0, CK.z - 8.2), HR = V(CK.x - 1.7, 0, CK.z - 4.5), CG = V(CK.x, 1.5, CK.z), bk = x => yonu(x, CK);
    // Thor çekirdeğe yaklaşır; Tyr ile Heimdall yetişir
    h.pos.set(TH.x - .6, 0, TH.z - 6.5); h.yaw = 0; h.gr = true; h.bak = CG.clone(); h.duygu = 'notr'; h.tutK = 'yer'; L.dur(V(LP.x - .4, 0, LP.z - 6), 0); lk.look = CG.clone(); sakla(false);
    ty?.at(TP.x + 5, TP.z - 11, 0, PO.dur); hd?.at(HP.x + 3, HP.z - 11, 0, PO.dur); for (const x of [ty, hd]) if (x) x.look = CG.clone(); S0.cekirdek?.guc?.(1.2);
    yr = yuruyenler([[lk, LP, 2.0, bk(LP)], ...(ty ? [[ty, TP, 2.6, bk(TP)]] : []), ...(hd ? [[hd, HP, 2.6, bk(HP)]] : [])]);
    s.shot({ p: [V(CK.x + 5.2, 2.6, CK.z + 3.4), V(CK.x + 4.4, 2.2, CK.z + 2.6)], l: [V(CK.x, 1.5, CK.z), V(CK.x + .2, 1.5, CK.z - 2.4)], fov: [46, 42], d: 5, ease: 'lin', ap: .25, hand: .6 }); if (G.fd > .5) G.fade(0, 1.2);   // aşama 6'dan devam edilince (yeniden yükleme) ekran karanlıkta kalmasın
    yield* yurut(G, TH, 2.0); yield 1.0; yr = null; h.pos.set(TH.x, 0, TH.z); h.yaw = bk(TH); lk.at(LP.x, LP.z, bk(LP), PO.dur); ty?.at(TP.x, TP.z, bk(TP), PO.dur); hd?.at(HP.x, HP.z, bk(HP), PO.dur); for (const x of hep) x.v = 0;
    const cekN = { p: [V(CK.x + 2.6, 2.3, CK.z - 3.6), V(CK.x + 2.0, 2.1, CK.z - 2.9)], l: CG.clone(), fov: [38, 33], ap: .5 }, gizle = on => { h.show(!on); for (const x of hep) x.vis = !on; };
    let bag = 0; const el = () => hd?.rig?.world ? hd.rig.world('handR', V(0, -.06, .04)) : V(HR.x, 1.4, HR.z);
    hall.tick = dt => { yr?.(dt); if (bag && !G.cosmos.on) { const p = el(); if (R() < .55) fx.bolt(p, CG, { w: .035, k: 5, c: ISIK, seg: 26, jag: .07, life: .1 }); fx.light(CG, [1, .6, .22], 240 + 160 * S(G.time * 9), .08, 34); if (R() < .3) fx.sparks(CG, 3, 4, ISIK); S0.cekirdek?.guc?.(1.2 + .3 * S(G.time * 11)); } };
    {
      const K = s.sahne({ kisi: kisi(), nesne: { boss_yenilir: cekN }, on: {
        // Heimdall çekirdeğe dokunur; bir anda farklı evrenlerin görüntüleri belirir
        'boss_yenilir#3': function* () {
          if (hd) { yr = yuruyenler([[hd, HR, 1.6, bk(HR)]]); hd.look = CG.clone(); }
          s.shot({ p: [V(CK.x - 4.6, 1.7, CK.z - 1.6), V(CK.x - 4.2, 1.6, CK.z - 2.2)], l: [V(CK.x - 1, 1.5, CK.z - 3.4), V(CK.x - .6, 1.5, CK.z - 2.4)], fov: [42, 38], d: 4, ease: 'lin', ap: .4, hand: .6 }); yield 2.0; yr = null; hd?.at(HR.x, HR.z, bk(HR), PO.dur); if (hd) hd.v = 0;
          hd?.jest?.oyna('elUzat', { d: 9, sag: true }); hd?.set(PO.dur3, .6); yield .9; bag = 1; if (!s.sk) { G.audio.play('rise', CG, .8); G.cam.shake(.3); } for (const x of hep) x.duy('saskin', .7); h.duygu = 'saskin'; yield 1.3;
          G.eng.G.uAb.value = .0035; gizle(true);
          yield* goru(G, s, 1, dv); yield* goru(G, s, 2, dv); yield* goru(G, s, 3, dv);
          gizle(false); G.eng.G.uAb.value = .0014; hd?.duy('korku', .9); if (hd) hd.look = CG.clone();
        },
        'boss_yenilir#5': function* () { gizle(true); yield* goru(G, s, 3, dv, 1.5); gizle(false); },
      } });
      yield* s.oyna('g02', 'boss_yenilir', K); s.bit(K);
    }
    // görüntü aniden kesilir
    bag = 0; yr = null; gizle(false); G.eng.G.uAb.value = ab0; S0.cekirdek?.guc?.(.15); hd?.set(PO.kork, .25); hd?.jest?.sus?.(); for (const x of hep) x.look = null;
    if (!s.sk) { G.audio.play('no', null, .7); G.audio.play('crack', CG, .7); fx.sparks(CG, 30, 9, ISIK); G.cam.shake(.5); G.fd = 1; G.fade(0, 1.6); }
    s.shot({ p: [V(CK.x + 4.6, 2.4, CK.z - 9.5), V(CK.x + 4.0, 2.2, CK.z - 8.8)], l: V(CK.x, 1.5, CK.z - 4.6), fov: [44, 41], d: 6, ease: 'lin', ap: .2, hand: .6 }); yield 1.2;
    // "GÖREV TAMAMLANDI." yazısı senaryoda görev sonu sahnesinden önce gelir; armağan seçimi sona kalır
    yield* gTamam(G, s, 'g02', { up: false, sure: 4.3 });   // yazı tümüyle sönsün (4,2 sn), görev sonu sahnesinin ilk sözünün üstünde kalmasın
    // ---------------------------------------------------------------- GÖREV SONU
    const SB = V(TH.x + 4.4, 0, TH.z - 9.5), TS = V(SB.x - 2.9, 0, SB.z + 2.7);
    {
      const K = s.sahne({ kisi: kisi(), on: {
        // sönen çekirdekten birbirlerine dönerler: yemin ve Tyr'in yanıtı yüz yüze (ikisi de çekirdeğe bakarken ikili çekim sırtlarını gösteriyordu)
        'gorev_sonu': () => { h.yaw = yonu(TH, TP) - .5; if (ty) ty.yaw = yonu(TP, TH) + .3; },
        // Thor Dünya'ya son kez bakar
        'gorev_sonu#2': function* () {
          h.tutK = 'yer'; h.duygu = 'huzun'; h.bak = V(SB.x, 8, SB.z - 60); yr = yuruyenler(ty ? [[ty, TS, 1.8, yonu(TS, SB)]] : []);
          s.shot({ p: [V(TH.x + 2.4, 3.1, TH.z + 1.4), V(TH.x + 2.9, 2.7, TH.z - .2)], l: [V(SB.x, 1.6, SB.z), V(SB.x - 1, 4, SB.z - 30)], fov: [48, 44], d: 6, ease: 'lin', ap: 0, hand: .6 });   // ekibin omzunun üstünden: Thor ölü şehre doğru yürür
          yield* yurut(G, SB, 1.9); yr = null; h.pos.set(SB.x, 0, SB.z); h.yaw = PI; ty?.at(TS.x, TS.z, yonu(TS, SB), PO.dur); if (ty) ty.v = 0; yield 1.6;
        },
      } });
      yield* s.oyna('g02', 'gorev_sonu', K); s.bit(K);
    }
    // Bifröst açılır
    yr = null; h.pos.set(SB.x, 0, SB.z); h.yaw = PI; h.gr = true; h.bak = V(SB.x, 9, SB.z - 60); h.tutK = 'yer';
    s.shot({ p: [V(SB.x - 1.0, 1.66, SB.z - 2.4), V(SB.x - .8, 1.66, SB.z - 2.1)], l: V(SB.x, 1.66, SB.z), fov: [31, 28], d: 3, ease: 'lin', ap: .8, hand: .6 }); yield 1.8; hd?.jest?.oyna('elKaldir', { d: 2, sag: true }); h.bak = null;
    yield* bifrost(G, s, undefined, { kim: hep, tunel: false, inis: false, bekle: 1.2 });
    s.cut(false, 0); G.fd = 1; G.fade(1, 9); G.ui.hud(false);
    yield* s.up();
  } finally { G.eng.G.uAb.value = ab0; telef(G); G.allies.clear(); }
}
