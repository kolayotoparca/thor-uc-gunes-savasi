// GÖREV 4 — Son Nefesini Alan Dünya (Dünya 617). Thor yalnızdır; Heimdall, Tyr ve Loki bağlantıdan konuşur.
// Akış: şehrin tanıtımı → acilis (enerji patlaması) → 1 kalkanları koru (ilk_dalga, sentinel_saldirisi) → 2 saldırı birlikleri (ikinci_dalga,
// ikinci_dalga_komuta) → 3 üç savaş makinesi → 4 komuta çekirdeği → 5 Ana Sentinel: ışını durdur, açılan çekirdek, cekirdek → gorev_sonu → Bifröst.
// Aşamalar (s.as): 1 açılış bitti · 2-4 hedef 1-3 bitti · 5 komutaya varıldı (Ana Sentinel indi) · 6 ışın durduruldu (çekirdek açıkta).
import { V, S, C, R, vr, cl, PI, CYAN, EMB, DUST, LC, run, tekli, kap, devler } from './kit.js';
import { hedefKoy } from './hedef.js'; import { ozelDusman } from './foes.js'; import { Clash } from './clash.js';
import { gBasla, gKart, gTamam, hedefler, bekle, uzak, soz, adla, kesifKoy, havuz, bifrost, telef } from './gortak.js'; import { satirlar } from './diyalog.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yon = (a, b) => V(b.x - a.x, 0, b.z - a.z).normalize(), yat = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const buyukler = G => G.foes.filter(f => !f.flyer && !f.dead && f.d?.sp && !f.cevrik), kuzgunlar = G => G.foes.filter(f => f.type === 'kuzgun' && !f.dead).length;
const sayim = (n, d) => [n ? `Sentinel: ${n}` : '', d ? `Kuzgun: ${d}` : ''].filter(Boolean).join('   ');

// ================================================================= DÖVÜŞ MEKANİĞİ (notlar/MEKANIK-API.md): çağrılar tek yerde dursun
// korunacak nesne: Sentinellerin vurduğu kalkan direği. vur(hasar, kim) her darbede çağrılır; nesne kendiliğinden yıkılmaz (çöküşü görev yönetir)
const direkKoy = (G, p, ad, hp, vur) => hedefKoy(G, { p, r: 1.7, h: 11, hp, zor: false, ad, dost: true, gecir: true, olmez: true, sessiz: true, vur: (dm, kalan, hd, kim) => vur(dm, kim) });
// düşmanı Thor yerine direğe sal / Thor'a geri döndür (uçan Avcı direğe salınmaz)
const direkSal = (e, hd) => { e.hedefNesne = hd; }, direkBirak = e => { e.hedefNesne = null; };
// "Savaş Makinesi": yerinde bekleyen, zırhlı, bombardımandan sonra aşırı ısınan büyük Sentinel (can çubuğunu görev açar)
const makineKoy = (G, x, z) => ozelDusman(G, 'makine', x, z, { giris: 'yok', bar: false, d: { hp: 1000 } });
// Ana Sentinel (G.tulip): gökten süzülüp p'nin y metre üstünde durur, ağzı at'a bakar (dx, dz: gökte ilk belirdiği yerin kayması)
const anaGel = (tl, p, y, at, dx, dz) => tl.gel(p, { y, at, dx, dz, hiz: .55 });
// yalnız çekirdekli kısa dövüş: (x, z) üstünde y yüksekliğine iner, kilit yok, çekirdek (tl.cp) iniş bitince açılır
const ACIK = .62;                                              // taçyaprakların açıklığı: bulvarın iki yanındaki yapılara girmesin
const anaCekirdek = (tl, x, z, hp, y) => { tl.cekirdek(x, z, hp, y); tl.lvl = 1; tl.kp = .9; tl.to = ACIK; };

// ================================================================= ORTAK PARÇALAR
// p'nin çevresinde (d0…d1 m) boş bir iniş yeri: yapıların ve öteki düşmanların dışında, Thor'un dibinde değil. a verilirse o yöne (± ac) düşer
const inisYeri = (G, p, d0, d1, a, ac = .7) => {
  const h = G.hero.pos, Rm = G.world.def.R - 8;
  for (let i = 0; i < 48; i++) { const g = a === undefined ? R() * 6.283 : a + vr(ac + i * .04), d = d0 + R() * (d1 - d0) + (i > 30 ? 4 : 0), x = p.x + S(g) * d, z = p.z + C(g) * d; if (Math.hypot(x, z) > Rm || Math.hypot(x - h.x, z - h.z) < 8) continue;
    if (G.world.cols.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 3.4) || G.foes.some(f => !f.dead && f.d?.sp && Math.hypot(x - (f.sx ?? f.pos.x), z - (f.sz ?? f.pos.z)) < 6)) continue; return [x, z]; }
  return [p.x + S(a || 0) * d1, p.z + C(a || 0) * d1];
};
// dalga: Q = [[tür, () => [x, z], G.spawn seçenekleri, sonra(e)] | ['kuz', () => [x, z]] | ['?', (t, canlı) => bool, olunca()]] sırayla sahaya iner;
// '?' bir kapıdır: koşulu sağlanana dek arkasındakiler bekler. o: { max (eşzamanlı büyük düşman), tok, her(dt, t, kalan, kuzgun) }. Hepsi yıkılınca biter
function* dalga(G, s, Q, o = {}) {
  const q = [...Q]; let t = 0, next = 0; G.maxTok = o.tok || 2;
  yield dt => { t += dt; next -= dt; const canli = buyukler(G).length;
    if (q.length && next <= 0) { const [k, yer, so, sonra] = q[0];
      if (k === '?') { if (yer(t, canli)) { q.shift(); so?.(); } }
      else if (k === 'kuz') { if (kuzgunlar(G) < 5) { q.shift(); const [x, z] = yer(); G.spawnDrone(x, 14 + R() * 8, z); next = .35; } else next = 1; }
      else if (canli < (o.max || 3)) { q.shift(); const [x, z] = yer(), e = G.spawn(k, x, z, so); sonra?.(e); next = o.ara ?? 1.1; } }
    const n = buyukler(G).length + q.filter(x => x[0] !== 'kuz' && x[0] !== '?').length, d = kuzgunlar(G) + q.filter(x => x[0] === 'kuz').length;
    o.her?.(dt, t, n, d); return !q.length && !n && !d; };
}
// c'nin r metre çevresinde yapılardan, araçlardan ve direklerden en uzak nokta (sahne kurulacak ferah yer)
const ferahYer = (G, c, r = 7) => { let b = c.clone(), bs = -1e9; for (let i = 0; i < 60; i++) { const a = i * 2.39996, d = Math.sqrt(i / 60) * r, p = V(c.x + S(a) * d, 0, c.z + C(a) * d); let m = 9; for (const k of G.world.cols) m = Math.min(m, Math.hypot(k.x - p.x, k.z - p.z) - k.r); const sk = Math.min(m, 6) - d * .12; if (sk > bs) { bs = sk; b = p; } } return b; };
// bir üreteci ana bekleyişin içinde kare kare yürütür (yield kuralları yönetmeninkiyle aynı); bitince true döner
const kosut = g => { let w = null, bitti = false; return dt => { if (bitti) return true; for (let n = 0; n < 12; n++) { if (w !== null) { if (typeof w === 'number') { w -= dt; if (w > 0) return false; } else if (!w(dt)) return false; w = null; } const r = g.next(); if (r.done) return bitti = true; w = r.value ?? 0; } return false; }; };

// ---- üç kalkan: güçleri (0..1), direklerine vuran Sentineller, çöküş, gösterge. Hepsi çökerse görev düşer (G.onCrust)
function kalkanKur(G, s, St) {
  const h = G.hero, fx = G.fx, P = St.N.kalkan, AD = ['Batı', 'Merkez', 'Doğu'], K = [1, 1, 1], HD = [null, null, null], SAL = new Map(), uy = [0, 0, 0], HP0 = 380; let acik = false;
  const etiket = t => { const l = document.querySelector('#crust label'); if (l) l.textContent = t; };
  const X = { K, SAL, etiket, dondu: null,
    canli: () => K.some(k => k > 0),
    yakin(q) { let b = -1, bd = 1e9; P.forEach((p, i) => { const d = uz(p, q); if (K[i] > 0 && d < bd) { bd = d; b = i; } }); return b; },   // q'ya en yakın ayaktaki kalkan (yoksa -1)
    yuzey(i, q) { const n = yon(P[i], q); return V(P[i].x + n.x * 17.6, 13.2, P[i].z + n.z * 17.6); },                                        // kubbenin q'ya bakan yüzünde bir nokta
    // kubbe: sağlamken dolu, gücü azaldıkça solar, tükenirken titrek parçalara ayrılır (set ~.4'ün altında böler), çökünce söner. aninda: geçişsiz
    ciz(aninda) { K.forEach((k, i) => { const v = k > 0 ? .34 + .66 * k : 0; St.kalkan[i].guc(v); if (aninda) St.kalkan[i].k = v; if (HD[i]) HD[i].hp = Math.max(1, k * HD[i].maxHp); }); if (acik) G.crust = Math.max(.5, (K[0] + K[1] + K[2]) / 3 * 100); },
    // gösterge açılır; k0: ayaktaki kalkanların en az gücü (yeniden denemede ve yeni hedefte nefes payı)
    ac(k0 = 0) { acik = true; etiket('Şehir kalkanları'); G.crustYazi = ['Kalkanlar çöktü', 'Kalkan direklerine vuran Sentinelleri önce indir: darbe yiyen Sentinel direği bırakıp sana döner.'];
      K.forEach((k, i) => { if (k > 0) K[i] = Math.max(k, k0); if (K[i] > 0 && (!HD[i] || HD[i].dead || HD[i].free)) HD[i] = direkKoy(G, P[i], `${AD[i]} kalkanı`, HP0, (dm, kim) => X.hasar(i, dm / HP0, kim?.aim ? kim.aim(V()) : null)); }); X.ciz(); G.ui.crust(true); },
    kapat() { acik = false; G.ui.crust(false); },
    sal(e, i) { if (!e || i < 0 || !HD[i]) return e; SAL.set(e, { i, t: 0, hp: e.hp }); direkSal(e, HD[i]); return e; },
    birak(e) { SAL.delete(e); direkBirak(e); },
    hasar(i, d, q, taban = 0) { if (!(K[i] > 0)) return; K[i] = Math.max(taban, K[i] - d); if (q) St.kalkan[i].vur(q); if (K[i] <= 0) return X.cok(i);
      if (K[i] < .3 && !uy[i] && acik) { uy[i] = 1; G.ui.toast(`${AD[i]} kalkanı zayıflıyor`, 2.6); G.audio.play('no', null, .6); } X.ciz(); },
    cok(i) { K[i] = 0; const p = V(P[i].x, 10, P[i].z); HD[i]?.sil?.(); HD[i] = null; fx.boom(p, 1.6); fx.burst(p, 22, [.5, 1.3, 2.4], .9, .7); fx.shock(p, 1.6); G.audio.play('boomBig', p); G.audio.play('down', null, .7); G.cam.shake(.6); G.ui.toast(`${AD[i]} kalkanı çöktü`, 3.2);
      for (const [e, q] of [...SAL]) if (q.i === i) { const j = X.yakin(e.pos); if (j < 0) X.birak(e); else X.sal(e, j); }   // direği yıkanlar sıradaki kalkana yürür
      X.ciz(); if (!X.canli() && !G.over) { G.crust = .01; G.hurtCrust(1); } },
    tik(dt) {
      for (const [e, q] of [...SAL]) { if (e.dead || e.free || e.cevrik) { SAL.delete(e); continue; } if (e.t < 0 || e.st === 'drop' || e.st === 'land') { q.hp = e.hp; continue; }
        // darbe yiyen ya da Thor dibine gelen Sentinel direği bırakıp ona döner
        if (e.hp < q.hp - .5 || (uz(e.pos, h.pos) < 6.5 && h.pos.y < 6 && (q.t += dt) > 1.4)) { X.birak(e); X.dondu?.(e); continue; }
        if (!(K[q.i] > 0)) { const j = X.yakin(e.pos); if (j < 0) X.birak(e); else X.sal(e, j); } }   // direği çöken, sıradaki kalkana yürür
    },
    sil() { for (const hd of HD) hd?.sil?.(); etiket('Yer kabuğu'); St.kalkan.forEach(k => { k.guc(1); k.k = 1; }); } };
  return X;
}
// ---- ufuktaki devler: şehrin çevresini saran dev Sentineller (donuk gövdeler), göz ışınları kalkan kubbelerine iner. Yalnız görüntü
function devKur(G, St, KL) {
  const fx = G.fx, P = St.N.kalkan, Y = [[-190, 22, 14], [198, -10, 14], [-80, 205, 15], [140, 186, 13.5]] /* [x, z, ölçek]: sahanın hemen dışında, çatıların üstünde */; let D = null, t = 0, at = 5, su = null; kap(G);
  try { D = devler(G, Y.length, 8); } catch (e) { console.error('devler', e); }
  const ray = fx.ray(EMB, 0), goz = i => V(Y[i][0], Y[i][2] * 6.1 - 5, Y[i][1]);
  const X = { sahne: 0, sus: 0, yer: i => V(Y[i][0], 0, Y[i][1]), boy: i => Y[i][2] * 6.1 - 5,
    // i. dev en yakın ayaktaki kalkana (ya da j'ye) ışın indirir
    atis(i, j) { if (!D) return; const g = goz(i); j = j ?? KL.yakin(g); if (j < 0) return; su = { i, j, b: KL.yuzey(j, g), t: 0, v: 0 }; },
    tik(dt) { t += dt; if (D) Y.forEach(([x, z, b], i) => D.koy(i, x, -5 + S(t * .5 + i) * .4, z, Math.atan2(-x, -z), b, .025 * S(t * .4 + i * 2), .025 * S(t * .33 + i)));
      if (su) { su.t += dt; const k = su.t < .15 ? su.t / .15 : Math.max(0, Math.min(1, (1.0 - su.t) / .2)); ray.set(goz(su.i), su.b, 2.4, k, { hit: .7, muz: 1.6, fs: 1.2 }); if (su.t > su.v) { su.v += .2; St.kalkan[su.j].vur(su.b); fx.light(su.b, [1, .46, .2], 900, .25, 120); if (G.cine) fx.sparks(su.b, 10, 16, EMB); } if (su.t > 1) { ray.off(); su = null; } }
      else if (D && !X.sus && (!G.cine || X.sahne) && G.state === 'play' && (at -= dt) < 0) { at = X.sahne ? 2.2 : 7 + R() * 7; X.atis(Math.floor(R() * Y.length)); } },
    sil() { ray.sil(); } };
  kap(G).tick = dt => X.tik(dt); return X;
}

// ================================================================= GÖREV
export function* g04(G, s) {
  const h = G.hero, fx = G.fx, tl = G.tulip, H = hedefler(G, s, 'g04'); let KL = null, DV = null, St = null;
  try {
    const a = yield* gBasla(G, s, 'g04', { kart: false }); St = G.world.w.set; const N = St.N, KP = N.kalkan, MP = N.makine, KM = N.komuta, IN = N.inis, UF = N.ufuk;
    // şehrin ekseni: gz komutadan şehir merkezine, sx ona dik. Q(p, ileri, yan, y): p'den şehre doğru "ileri", yana "yan" metre
    const ORT = V((KP[0].x + KP[1].x + KP[2].x) / 3, 0, (KP[0].z + KP[1].z + KP[2].z) / 3), gz = yon(KM, ORT), sx = V(gz.z, 0, -gz.x), Q = (p, f, r = 0, y = 0) => V(p.x + gz.x * f + sx.x * r, y, p.z + gz.z * f + sx.z * r);
    const KU = N.kule || Q(KM, -14), GK = V(KU.x, 100, KU.z), Pc = Q(KM, 18), Pa = Q(KM, 26), AY = 20, HPK = .95;   // kule, Ana Sentinel'in kule üstündeki yeri, ışının ineceği yer, çekirdek dövüşünün yeri ve yüksekliği
    const yerles = (p, yaw) => { h.show(true); h.pos.set(p.x, 0, p.z); G.world.collide(h.pos, .7); h.yaw = yaw; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); G.cam.yaw = yaw; G.cam.pitch = .1; };
    const GP = V(), cagir = p => { G.goal = p && uz(h.pos, p) > 28 ? GP.set(p.x, 2, p.z) : null; };   // dövüş uzaktaysa yön oku
    uzak(G, ['Heimdall', 'Tyr', 'Loki']); kesifKoy(G, 'varyant_617', N.kesif[0]); kesifKoy(G, 'sema_1', N.kesif[2]);
    St.yarik(1); St.dalga(0); KL = kalkanKur(G, s, St); KL.ciz(true); DV = devKur(G, St, KL);
    // savaş makinelerinin kalkanlara attığı mermiler (görüntü + kalkan hasarı; kalkan bununla çökmez)
    let MER = [];
    const mermiAt = (p, j) => { const b = KL.yuzey(j, p); MER.push({ a: p.clone(), b, j, t: 0, T: 1.5 + uz(p, b) * .012 }); G.audio.play('mortar', p, .8); fx.glow(p, 3, EMB, .3, 1.4); fx.smoke(p, 4, 3, DUST, { size: 1.6, life: 1.4 }); };
    const tik = dt => { KL.tik(dt); if (!MER.length) return;
      for (const m of MER) { m.t += dt; const k = Math.min(1, m.t / m.T), x = m.a.x + (m.b.x - m.a.x) * k, z = m.a.z + (m.b.z - m.a.z) * k, y = m.a.y + (m.b.y - m.a.y) * k + S(k * PI) * (14 + uz(m.a, m.b) * .22); fx.p(2, x, y, z, 0, 0, 0, .1, 2.6, 1.4, 0, 0, EMB); fx.p(3, x, y, z, vr(1), vr(1), vr(1), .5, .09, .02, 0, 0, EMB);
        if (k >= 1) { m.bitti = 1; KL.hasar(m.j, .012, m.b, .15); fx.burst(m.b, 4, EMB, .4, .7); fx.sparks(m.b, 18, 14, EMB); fx.light(m.b, [1, .46, .2], 500, .3, 60); G.audio.play('boom', m.b, .7); } }
      MER = MER.filter(m => !m.bitti); };
    let sonYazi = ''; const yaz = t => { if (t !== sonYazi) H.say(sonYazi = t); };

    // ---------------------------------------------------------------- açılış: şehir, gök, devler; enerji patlaması ve acilis
    function* acilis() {
      s.cut(true); h.show(false); h.pos.set(IN.x, 0, IN.z); h.yaw = 0; DV.sahne = 1; s.music('m_d617');
      // yaşayan şehir: ışıklı pencereler, üç kalkan kubbesi, kuzeyde komuta kulesi
      s.shot({ p: [Q(ORT, 168, 62, 96), Q(ORT, 140, 46, 78)], l: [Q(ORT, -30, 0, 26), Q(ORT, -20, 0, 18)], fov: [58, 52], d: 6.5, ease: 'lin', ap: 0 }); G.fade(0, 1.2); yield 1.3; gKart(G, s, 'g04'); yield 3.4;
      // gökteki yarıklar ve Sentinel gemileri
      St.yarik(1.7); s.shot({ p: [Q(KP[1], 30, -20, 34), Q(KP[1], 23, -16, 38)], l: [V(KU.x, 58, KU.z), V(KU.x + sx.x * 30, 150, KU.z - gz.z * 90)], fov: [50, 58], d: 4, ap: 0 }); if (!s.sk) G.audio.play('rumble', null, .7); yield 3.3;
      // dev Sentineller şehre saldırıyor: ufuktaki devin ışını batı kalkanına iner
      { const g0 = DV.yer(0), dg = yon(KP[0], g0), A = V(g0.x - dg.x * 24, DV.boy(0) * .72, g0.z - dg.z * 24), B = V(KP[0].x, 16, KP[0].z);   // çatıların üstünden: önce dev, sonra ışının indiği kubbe
        s.shot({ p: [V(KP[0].x - dg.x * 10 + dg.z * 46, 100, KP[0].z - dg.z * 10 - dg.x * 46), V(KP[0].x - dg.x * 4 + dg.z * 40, 92, KP[0].z - dg.z * 4 - dg.x * 40)], l: k => A.clone().lerp(B, cl((k - .42) / .5, 0, 1) ** 2), fov: [52, 46], d: 4.4, ease: 'lin', ap: 0 }); }
      yield .5; if (!s.sk) { DV.atis(0, 0); G.audio.play('beamHit', null, .6); G.cam.shake(.3); } yield 1.6; if (!s.sk) { DV.atis(0, 0); G.audio.play('boomBig', null, .5); G.cam.shake(.3); } yield 1.7;
      // enerji patlaması: yıldırım toplanır, küre büyür
      const q = V(IN.x, 0, IN.z), c = V(IN.x, 1.4, IN.z); St.yarik(1); DV.sahne = 0;
      s.shot({ p: [V(q.x + 5.6, 1.3, q.z + 9.8), V(q.x + 4.2, 1.5, q.z + 7.6)], l: V(q.x, 1.7, q.z), fov: [50, 44], d: 4.2, ease: 'out' }); if (!s.sk) G.audio.play('charge');
      yield run(1.6, (t, dt) => { const k = t / 1.6; fx.p(2, c.x, c.y, c.z, 0, 0, 0, .1, 2 + k * 10, 1 + k * 7, 0, 0, CYAN.map(v => v * (.4 + k)));
        for (let i = 0; i < 3; i++) { const g = R() * 6.28, d = 5 + R() * 5; fx.p(3, c.x + S(g) * d, R() * 5, c.z + C(g) * d, -S(g) * d * 2.2, 1, -C(g) * d * 2.2, .45, .07, .02, 0, 0, CYAN); }
        if (R() < dt * 14) { fx.bolt(V(c.x + vr(9), 70, c.z + vr(9)), V(c.x + vr(1.2), .1 + R() * 2.4, c.z + vr(1.2)), { w: .05, k: 6, seg: 48, jag: .1, br: 3, life: .2, sky: 1 }); G.audio.play('crack', c, .5); } fx.light(c, LC, 200 + 900 * k, .08, 40); G.cam.shake(.03 + .1 * k); });
      // patlamanın ortasında Thor (durum beklemelerin dışında: sahne atlansa da yerinde olur)
      yerles(IN, 0); s.pose('hland'); h.cbd = .01; h.duygu = 'azim';
      if (!s.sk) { G.eng.G.uWhite.value.set(.75, .88, 1, 1.1); fx.strike(q, { pw: 1.6 }); fx.boom(c, 2.4, CYAN); fx.burst(c, 16, CYAN, .9, 1); fx.shock(c, 2.2); for (const [r, k] of [[9, .5], [17, .8], [28, 1.2]]) fx.ring(q, r, CYAN, k); fx.smoke(q, 16, 16, DUST, { size: 2.6, life: 2.2 }); fx.decal(q.x, q.z, 6, 2);
        for (let i = 0; i < 12; i++) { const g = i / 12 * 6.28 + vr(.2), l = 6 + R() * 7; fx.bolt(V(q.x, .12, q.z), V(q.x + S(g) * l, .1, q.z + C(g) * l), { w: .06, k: 9, seg: 40, jag: .18, life: .5, re: .05, br: 3 }); } G.audio.play('boomBig', null, 1.2); G.audio.play('thunder'); G.cam.shake(1); G.slow(.3, .5); }
      s.shot({ p: [V(q.x - 3.4, .7, q.z + 6.4), V(q.x - 2.6, 1.1, q.z + 5.2)], l: [V(q.x, .9, q.z), V(q.x, 1.5, q.z)], fov: [46, 40], d: 3.4, ease: 'out' }); fx.light(V(q.x - 2.2, 2.6, q.z + 3.4), LC, 240, 3.4, 26);
      yield 1.5; h.cbd = undefined; s.pose('look'); h.bak = V(ORT.x, 14, ORT.z); yield 1.2;
      const K = s.sahne({ on: { 'acilis#2': () => { h.bak = V(KP[0].x, 5, KP[0].z); } } }); K.ses = { Heimdall: () => V(q.x - 2, 7, q.z + 14) }; K.cesit = 1;
      yield* s.oyna('g04', 'acilis', K); s.bit(K); DV.sahne = 0; St.yarik(1); h.cbd = undefined; s.cut(false, .9);
    }
    if (a < 1) { yield* acilis(); s.as(1); }
    else { const p = [IN, IN, Q(KP[2], 0, 0).addScaledVector(yon(KP[2], ORT), 9), ORT, Q(KM, 30), KM, KM][Math.min(a, 6)]; yerles(p, a > 3 ? yat(p, KU) : yat(p, ORT)); s.music('m_d617'); G.fade(0, 1); }

    // ---------------------------------------------------------------- 1) Şehrin enerji kalkanlarını koru
    if (a < 2) {
      H.ac(0); KL.ac(); const b = tekli(); let dondu = false;
      // Sentinel Thor'u hedef aldığında: sentinel_saldirisi (ses o Sentinel'den gelir)
      KL.dondu = e => { if (dondu) return; dondu = true; adla(e, 'Sentinel', 'Sentinel'); e.konus?.(5); soz(G, s, 'g04', 'sentinel_saldirisi'); };
      // batı kalkanına yetiş: önce iniş bulvarı boyunca kuzeye, sonra kalkana (yapıların arasından düz geçilmez)
      const ara = V(IN.x, 0, KP[0].z);
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, ara) < 14 || uz(h.pos, KP[0]) < 42; }, { isaret: ara, ipucu: '[dash] basılı tut: koş · [jump] iki kez: uç' });
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, KP[0]) < 42; }, { isaret: KP[0] });
      s.music('m_savas'); G.ui.toast('Batı kalkanı saldırı altında', 3); G.audio.play('horn', null, .5);
      const bat = () => inisYeri(G, KP[0], 9, 15);
      yield* dalga(G, s, [['tepe', bat, { hp: 1 }, e => KL.sal(e, 0)], ['tepe', bat, { hp: 1 }, e => KL.sal(e, 0)], ['tepe', bat, { hp: 1 }, e => KL.sal(e, 0)], ['kuz', bat], ['kuz', bat]],
        { max: 3, tok: 3, her: (dt, t, n, d) => { tik(dt); b('ilk', t > 1.4, () => soz(G, s, 'g04', 'ilk_dalga')); yaz(sayim(n, d)); cagir(n ? KP[0] : null); } });
      // doğu kalkanı: şehrin öbür ucu
      G.ui.toast('Doğu kalkanı saldırı altında', 3); G.audio.play('horn', null, .5);
      const dog = () => inisYeri(G, KP[2], 9, 15), hedefAl = e => { if (dondu) return KL.sal(e, 2); KL.dondu(e); return e; };   // Sentinel'in sözü henüz söylenmediyse ilk inen doğrudan Thor'a döner
      yield* dalga(G, s, [['tepe', dog, { hp: 1 }, hedefAl], ['siper', dog, { hp: 1 }, e => KL.sal(e, 2)], ['tepe', dog, { hp: 1 }, e => KL.sal(e, 2)], ['kuz', dog], ['kuz', dog]],
        { max: 3, tok: 3, her: (dt, t, n, d) => { tik(dt); yaz(sayim(n, d)); cagir(n ? KP[2] : null); } });
      G.goal = null; KL.dondu = null; H.tamam(0); s.as(2);
    }

    // ---------------------------------------------------------------- 2) Sentinel saldırı birliklerini yen
    if (a < 3) {
      H.ac(1); KL.ac(.3); s.music('m_savas'); const b = tekli(); let tk = 0;
      // ikinci dalga: Thor'un arkasına inerler
      soz(G, s, 'g04', 'ikinci_dalga'); G.audio.play('horn', null, .5);
      const ark = () => inisYeri(G, h.pos, 11, 16, G.cam.yaw + PI, .55), yak = () => inisYeri(G, h.pos, 15, 22), dir = e => KL.sal(e, KL.yakin(e.pos));
      const o = { max: 3, tok: 2, her: (dt, t, n, d) => { tik(dt); if (tk && (tk += dt) > 2.6) b('komuta', true, () => soz(G, s, 'g04', 'ikinci_dalga_komuta')); yaz(sayim(n, d)); } };
      yield* dalga(G, s, [['bicer', ark, { hp: 1 }], ['tepe', ark, { hp: 1.05 }, dir], ['avci', ark, { hp: 1 }], ['kuz', ark],
        // takviye: ikinci dalga sürerken düşman sayısı artar (ikinci_dalga_komuta)
        ['?', (t, n) => t > 15 || n <= 1, () => { o.max = 4; o.tok = G.maxTok = 3; tk = .01; G.audio.play('horn', null, .5); }],
        ['havan', yak, { hp: 1 }], ['siper', yak, { hp: 1 }, dir], ['bicer', yak, { hp: 1 }], ['kuz', yak], ['kuz', yak], ['uyar', yak, { hp: .9 }]], o);
      G.goal = null; H.tamam(1); s.as(3);
    }

    // ---------------------------------------------------------------- 3) Üç büyük Sentinel savaş makinesini etkisiz hale getir
    if (a < 4) {
      H.ac(2); KL.ac(.3); s.music('m_savas'); G.maxTok = 2; let n = 0; yaz('0 / 3');
      // makineler yerlerinde durur ve en yakın kalkanı döver; Thor yaklaşınca (ya da vurunca) koruyucusuyla birlikte ona döner
      const M = MP.map((p, i) => { const e = makineKoy(G, p.x, p.z), j = Math.max(0, KL.yakin(p)), kd = yon(p, KP[j]), [bx, bz] = inisYeri(G, p, 6, 9, Math.atan2(kd.x, kd.z) + PI * .5, .5), y = G.spawn('tepe', bx, bz, { hp: .9, del: .4 + i * .5 });
        return { e, p, yan: [y], bek: V(bx, 0, bz), nis: V(p.x + kd.x * ((e.d.far || 5) - 2), 0, p.z + kd.z * ((e.d.far || 5) - 2)), hp0: e.hp, at: 2.5 + i * .9, uy: 0, bitti: 0 }; });
      const mtik = dt => { for (const m of M) { const e = m.e;
        if (e.dead) { if (!m.bitti) { m.bitti = 1; n++; yaz(`${n} / 3`); G.ui.toast(`Savaş makinesi etkisiz: ${n} / 3`, 2.8); G.audio.play('ok', null, .8); for (const y of m.yan) y.hedef = null; } continue; }
        if (m.uy || e.t < 0 || e.st === 'drop' || e.st === 'land') continue;
        if (uz(h.pos, e.pos) < 36 || e.hp < m.hp0 - 1 || m.yan.some(y => !y.dead && y.hp < y.maxHp - 1)) { m.uy = 1; e.hedef = null; for (const y of m.yan) y.hedef = null; G.ui.boss(e); G.audio.play('horn', e.pos, .5); for (let i = 0; i < 2; i++) G.spawnDrone(e.pos.x + vr(6), 14 + R() * 6, e.pos.z + vr(6), i * .5); continue; }
        e.hedef = m.nis; e.cd = Math.max(e.cd, .8); for (const y of m.yan) if (!y.dead) { y.hedef = m.bek; y.cd = Math.max(y.cd, .8); }
        if ((m.at -= dt) < 0) { m.at = 2.8 + R(); const j = KL.yakin(e.pos); if (j >= 0) mermiAt(e.aim(V()).add(V(0, 1.4 * e.s, 0)), j); } } };
      const sira = () => { let b = null, bd = 1e9; for (const m of M) if (!m.e.dead) { const d = uz(m.e.pos, h.pos); if (d < bd) { bd = d; b = m; } } return b && b.e.pos; };   // en yakın ayaktaki makine
      yield dt => { tik(dt); mtik(dt); cagir(sira()); return M.every(m => m.e.dead) && !buyukler(G).length && !kuzgunlar(G); };
      G.goal = null; MER = []; G.ui.boss(null); G.ui.toast('Savaş makineleri sustu', 2.8); H.tamam(2); s.as(4);
    }

    // ---------------------------------------------------------------- 4) Sentinel komuta çekirdeğine ulaş
    if (a < 5) {
      H.ac(3); KL.kapat(); s.music('m_d617'); G.maxTok = 2;
      // sakin yürüyüş: havuzdan Thor ile Heimdall'ın atışması (bağlantıdan); söz bitmeden sahne başlamaz
      const hv = kosut(havuz(G, s, ['Thor', 'Heimdall'])); let ht = 0;
      yield* bekle(G, s, dt => { tik(dt); const bitti = hv(dt) || (ht += dt) > 30; return bitti && uz(h.pos, KM) < 7 && h.pos.y < 3; }, { isaret: KM, r: 4 });
      H.tamam(3);
      // Ana Sentinel'in gelişi: kule, yarıktan iniş, şehre ilk atış
      s.again = false; s.cut(true); for (const f of [...G.foes]) if (f.type === 'kuzgun') f.kill?.(); G.shots.clear(); yerles(KM, yat(KM, KU)); s.pose('look'); h.bak = V(KU.x, 40, KU.z); s.music('none'); St.yarik(2);
      s.shot({ p: [Q(KM, 6.5, 2.8, .8), Q(KM, 5.4, 2.3, 1.1)], l: [V(KU.x, 20, KU.z), V(KU.x, 62, KU.z)], fov: [50, 58], d: 3.2 }); if (!s.sk) G.audio.play('rumble', null, .9);
      yield run(2.6, (t, dt) => { G.cam.shake(.03 + t * .03); if (R() < dt * 5) fx.bolt(V(KU.x, 62, KU.z), V(KU.x + vr(26), 150 + R() * 40, KU.z + vr(26)), { w: .16, k: 6, c: EMB, seg: 40, jag: .1, life: .3, br: 2 }); });
      anaGel(tl, KU, GK.y, V(KU.x, 0, KU.z), -gz.x * 30, -gz.z * 30); tl.to = .12; h.bak = GK; s.music('m_ana');
      s.shot({ p: [Q(KM, 24, -7, 1.4), Q(KM, 21, -6, 1.7)], l: () => tl.pos.clone(), fov: [38, 46], d: 4.2, ease: 'lin', ap: 0 }); if (!s.sk) { G.audio.play('horn'); G.cam.shake(.4); } yield 4;
      // gözü şehre döner ve ilk ışını bir kalkana indirir: kalkan bir vuruşu daha kaldırmaz
      { const j = KL.K[1] > 0 ? 1 : Math.max(0, KL.yakin(KM)), pj = KP[j], km = V(pj.x, 0, pj.z), b = KL.yuzey(j, GK).setY(15); tl.aimAt(km); tl.to = .55;
        s.shot({ p: [Q(GK, -40, 16, GK.y + 30), Q(GK, -34, 13, GK.y + 26)], l: V(pj.x, 12, pj.z), fov: [46, 40], d: 3.6, ease: 'lin', ap: 0 }); if (!s.sk) G.audio.play('beamCharge', null, 1.1);
        yield run(1.4, t => { tl.charge(t / 1.4); }); if (!s.sk) tl.isin(km, { r: 22 });
        yield run(1.5, (t, dt) => { if (R() < dt * 9) St.kalkan[j].vur(b); fx.light(b, [1, .46, .2], 2400, .08, 160); G.cam.shake(.06); });
        tl.isinKes(); tl.ch = .2; tl.to = .1; if (KL.K[j] > 0) KL.K[j] = Math.max(.12, KL.K[j] - .5); KL.ciz(); }
      // Thor ışının yoluna döner
      h.yaw = yat(KM, Pc); h.bak = V(ORT.x, 8, ORT.z); h.tutK = 'hazir'; h.duygu = 'ofke';
      s.shot({ p: [Q(KM, 3.6, 1.7, 1.45), Q(KM, 3.0, 1.4, 1.5)], l: V(KM.x, 1.6, KM.z), fov: [40, 36], d: 2 }); yield 1.7;
      h.tutK = h.duygu = h.bak = null; s.cut(false, .8); s.as(5);
    }

    // ---------------------------------------------------------------- 5) Ana Sentinel'i yen
    H.ac(4); KL.kapat(); G.maxTok = 2;
    // çekirdek dövüşünün kurulumu: Ana Sentinel bulvarın üstünde asılı, kilitleri erimiş, çekirdeği açıkta (yeniden denemede de buradan)
    const cekirdekAc = () => { if (tl.mode !== 'as') { if (tl.mode !== 'sky') tl.show(V(Pa.x, AY + 34, Pa.z)); anaCekirdek(tl, Pa.x, Pa.z, HPK, AY); } G.ceil = 48; };
    if (a < 6) {
      // ---- ışın: Ana Sentinel şehre nişan alır; Thor ışının ineceği halkaya girip yıldırım kalkanıyla karşılar
      if (tl.mode !== 'sky') tl.show(GK.clone(), Pc); tl.tp.copy(GK); tl.kp = 1.2; tl.aimAt(Pc); tl.to = .1; tl.ch = 0;
      s.music('m_ana'); s.obj('Işını durdur', 'Kızaran halkanın içine geç'); KL.etiket('Şehir kalkanları'); G.crust = Math.max(G.crust, 70); G.ui.crust(true);
      G.crustYazi = ['Işın şehre ulaştı', 'Kızaran halkanın içinde dur. Hedefi ışının üstünde tut, yıldırım işareti dolunca vur.']; G.audio.play('horn'); G.cam.shake(.3);
      const vn = G.world.w.gm.userData.u.uVein.value; vn.set(Pc.x, Pc.z, 13, 0); let hold = 0, lt = 26, tk = 0;
      yield* bekle(G, s, dt => { vn.set(Pc.x, Pc.z, 13, Math.min(.8, vn.w + dt * .35)); tl.ch = Math.min(.5, tl.ch + dt * .06); if ((tk -= dt) < 0) { tk = 1.5; fx.ring(Pc, 6, EMB, 1.2); fx.embers(Pc, 8, 5, EMB, { up: 2 }); }
        if ((lt -= dt) < 0) G.hurtCrust(2.5 * dt); hold = uz(h.pos, Pc) < 4 && h.pos.y < 3 && h.st !== 'down' && h.st !== 'ult' ? hold + dt : 0; return hold > .35; }, { isaret: Pc, r: 4 });
      s.obj(); G.stat.perf = G.stat.perf || 0;
      const c = new Clash(G, { lv: 0, T: 9, at: Pc, from: v => tl.mouth(v), charge: k => tl.charge(k), hitBack: () => tl.hitBack() });
      yield () => c.done;                                     // yenilgide ölüm akışı devralır (G.over): buradan öteye geçilmez
      G.stat.perf += c.perf; G.stat.score += 1500; G.audio.sting('win'); G.ui.toast('IŞIN DURDURULDU'); G.crust = 100; G.ui.crust(false); G.crustYazi = null;
      // ---- kendi ışınını yiyen Ana Sentinel bulvarın üstüne çöker: çekirdek açılır
      s.again = false; s.cut(true); yerles(Pc, yat(Pc, KU)); s.pose('look'); h.bak = GK; s.music('m_ana');
      s.shot({ p: [Q(Pc, 5.5, 2.6, .8), Q(Pc, 4.6, 2.2, 1.0)], l: () => tl.pos.clone(), fov: [46, 40], d: 2.2, ap: 0 }); let bt = 0;
      yield run(1.8, (t, dt) => { tl.sk = Math.max(tl.sk, .8); tl.ch = 1; if ((bt -= dt) < 0) { bt = .2; const q = V(tl.pos.x + vr(7), tl.pos.y + vr(9), tl.pos.z + vr(7)); fx.boom(q, .9 + R() * .8); G.audio.play('boom', null, .6); G.cam.shake(.16); } });
      anaCekirdek(tl, Pa.x, Pa.z, HPK, AY); h.bak = V(Pa.x, AY, Pa.z);
      s.shot({ p: [Q(Pa, 12, 38, 10), Q(Pa, 10, 33, 8.5)], l: () => V(Pa.x, tl.pos.y - 5, Pa.z), fov: [58, 50], d: 4, ease: 'lin', ap: 0 }); if (!s.sk) { G.audio.play('boomBig', null, 1.1); G.audio.play('horn'); }
      yield run(3.6, (t, dt) => { tl.sk = Math.max(tl.sk, .35); if (R() < dt * 7) fx.smoke(V(tl.pos.x + vr(6), tl.pos.y + vr(6), tl.pos.z + vr(6)), 2, 3, [.05, .05, .055], { size: 3, life: 2.6, up: 2 }); if (R() < dt * 3) fx.boom(V(tl.pos.x + vr(7), tl.pos.y + vr(7), tl.pos.z + vr(7)), .7); G.cam.shake(.04); });
      yerles(KM, yat(KM, Pa)); h.bak = null; s.cut(false, .8); cekirdekAc(); s.as(6);
    } else cekirdekAc();
    // ---- açılan çekirdek: uç ve vur
    s.music('m_ana'); yaz('Çekirdek açıkta'); s.ipucu('[jump] iki kez: uç. Çekirdeğe [attack] ya da [heavy]', 9);
    { let lk = 0, ad = 0; yield dt => { const c = tl.cp; if (tl.to > ACIK) tl.to = ACIK; if (c && !ad) { ad = 1; adla(c, 'Ana Sentinel'); G.ui.boss(c); } if (c && !c.dead && !G.lock && !lk) { lk = 1; G.lock = c; }
      if (h.storm < 14 && h.flying) h.storm += dt * 4; return tl.dead || (!!c && c.hp < c.maxHp * .08); }; }
    G.ui.hint(); H.tamam(4);

    // ---------------------------------------------------------------- cekirdek + gorev_sonu
    s.again = false; s.cut(true); for (const f of [...G.foes]) f.kill?.(); G.foes = []; G.shots.clear(); G.tokens = 0; G.ui.boss(null); G.lock = null; G.goal = null; H.kapat(); KL.kapat(); DV.sus = 1; tl.sus(); G.ceil = 90; s.music('none');
    tl.dead = false; tl.ph = 2; tl.ch = 1; tl.to = ACIK; tl.tp.set(Pa.x, AY, Pa.z);   // çekirdek son vuruşa dek yanar (ara sahnede saldırmaz)
    // "Thor büyük Sentinel'in enerji çekirdeğini parçalar": gökten yıldırım toplar, çekirdeğin içinden geçer
    { const m = V(Pa.x, AY - 6, Pa.z), A = Q(m, 12, 3, m.y + 6.5), B = Q(m, -10, -1.5, m.y - 3), yw = yat(A, m);
      h.show(true); h.pos.copy(A); h.yaw = yw; h.gr = false; h.vel.set(0, 0, 0); s.pose('call'); h.cbd = .12; h.arcF = 1; h.duygu = 'haykir';
      s.shot({ p: [Q(A, -3.4, 1.9, A.y - 1.1), Q(A, -2.7, 1.5, A.y - .7)], l: V(A.x, A.y + 1.3, A.z), fov: [44, 38], d: 1.8, ease: 'out' }); if (!s.sk) G.audio.play('thunder', null, .9);
      yield run(1.5, (t, dt) => { h.pos.copy(A); h.vel.set(0, 0, 0); if (R() < dt * 16) { const mt = h.maceTip(); fx.bolt(V(mt.x + vr(14), 96, mt.z + vr(14)), mt, { w: .05, k: 6, seg: 64, jag: .09, br: 4, life: .22, sky: 1 }); fx.flashK = Math.max(fx.flashK, .5); G.audio.play('crack', null, .5); } fx.light(V(A.x, A.y + 1.5, A.z), LC, 500, .08, 40); });
      s.pose('fly'); h.cbd = .08; s.shot({ p: [Q(m, 3, 18, m.y - 2.5), Q(m, 1, 16, m.y - 2)], l: m, fov: [52, 46], d: 1.4, ease: 'out', ap: 0 });
      yield run(.42, t => { const k = t / .42; h.pos.lerpVectors(A, m, k * k); h.vel.set(0, 0, 0); fx.sparks(h.pos, 4, 9, CYAN); });
      tl.dead = true; tl.ph = 3; tl.ch = 0; tl.sk = 1; h.pos.copy(m);
      if (!s.sk) { G.eng.G.uWhite.value.set(.7, .86, 1, 1.15); fx.bolt(V(m.x + vr(6), 120, m.z + vr(6)), m, { w: .3, k: 9, seg: 72, jag: .07, br: 6, life: .5, sky: 1 }); fx.boom(m, 4.2, CYAN); fx.burst(m, 20, CYAN, 1, 1); fx.shock(m, 2.4); fx.light(m, LC, 5200, 1.4, 220); fx.flashK = 1; G.audio.play('boomBig', null, 1.4); G.audio.play('thunder'); G.cam.shake(1); G.slow(.22, .9); }
      yield run(.55, t => { h.pos.lerpVectors(m, B, t / .55); h.vel.set(0, 0, 0); });
      // "Büyük Sentinel yere yığılır"
      h.show(false); h.arcF = 0; h.duygu = null; h.cbd = undefined;
      s.shot({ p: [Q(Pa, -5, 44.5, 15), Q(Pa, -4.5, 41, 13)], l: [V(Pa.x, 13, Pa.z), V(Pa.x, 4, Pa.z)], fov: [52, 46], d: 5.5, ease: 'out', ap: 0 }); let bt = 0;   // yan sokağın üstünden, ağaçların ve düşen taçyaprakların dışından (sokak düzeyinde 30 m'den ağaç sırası ve taçyaprak kamerayı örtüyordu)
      yield run(1.3, (t, dt) => { tl.sk = 1; if ((bt -= dt) < 0) { bt = .18; fx.boom(V(tl.pos.x + vr(6), tl.pos.y + vr(9), tl.pos.z + vr(6)), .9 + R() * .8); G.audio.play('boom', null, .6); G.cam.shake(.16); } });
      tl.shatter(); if (!s.sk) { G.audio.play('boomBig', null, 1.2); G.eng.G.uWhite.value.set(1, .86, .7, .5); }
      yield run(4, (t, dt) => { if (R() < dt * 8) fx.smoke(V(Pa.x + vr(14), .3, Pa.z + vr(12)), 2, 12, DUST, { size: 3.6, life: 3 }); if (R() < dt * 2.5) fx.boom(V(Pa.x + vr(8), 1 + R() * 6, Pa.z + vr(8)), .7 + R() * .6); });
    }
    // Thor şehrin ortasına, ufka açılan bulvarın ağzına iner (arkasında üç kalkan ve enkaz); çevresine bakar: dünyanın bir kısmı hâlâ ayakta
    const u0 = yon(ORT, UF), TS = ferahYer(G, V(ORT.x + u0.x * 30, 0, ORT.z + u0.z * 30)), uf = yon(TS, UF), yd = Math.atan2(uf.x, uf.z), T = (f, r, y) => V(TS.x + uf.x * f - uf.z * r, y, TS.z + uf.z * f + uf.x * r);   // T(ileri, yan, y): ufka doğru "ileri"
    yerles(TS, yat(TS, Pa)); s.pose('hland'); h.cbd = .01; h.calm = false; G.ceil = 32; St.yarik(.6); KL.K.forEach((k, i) => St.kalkan[i].guc(k > 0 ? 1 : 0)); s.music('m_d617');
    if (!s.sk) { G.audio.play('impact'); fx.shock(V(TS.x, .5, TS.z), 1.2); fx.smoke(TS, 18, 10, DUST, { size: 2.2, life: 2.2 }); fx.ring(TS, 7, CYAN, .6); G.cam.shake(.4); }
    s.shot({ p: [T(4.4, 2.2, .7), T(3.4, 1.7, 1.2)], l: [V(TS.x, .9, TS.z), V(TS.x, 1.5, TS.z)], fov: [48, 42], d: 3.2, ease: 'out' }); yield 1.5; h.cbd = undefined; s.pose('look'); h.duygu = 'yorgun'; h.tutK = 'yer'; yield 1.1;
    h.bak = V(KP[0].x, 9, KP[0].z); s.shot({ p: [T(-2.6, 1.3, 1.5), T(-2.3, .7, 1.55)], l: V(TS.x, 1.62, TS.z), fov: [36, 33], d: 3.4 }); yield 1.6; h.bak = V(KP[2].x, 9, KP[2].z); yield 1.6;
    h.bak = null; s.shot({ p: [T(20, -9, 9), T(32, -13, 23)], l: [Q(TS, -22, 0, 7), Q(TS, -40, 0, 11)], fov: [52, 58], d: 4.4, ease: 'lin', ap: 0 }); yield 3.8;
    // son söz ("Dayanın. Geri döneceğiz.", arkaDon): Thor ufka sırtını döner, yüzü kameraya gelir, dalga arkasında kalır (motorun yakın çekimi ensesine düşüyordu)
    const ys = yd + PI, SL = satirlar('g04', 'gorev_sonu').map((l, i, A) => i === A.length - 1 ? { ...l, c: 'genis', j: 'yok' } : l);
    { const K = s.sahne({ genis: () => ({ p: [T(-1.64, .44, 1.32), T(-1.4, .36, 1.38)], l: V(TS.x, 1.72, TS.z), fov: [30, 26], ap: .12, hand: .5 }), on: {
        // "Uzaktan çok büyük bir enerji dalgası görülür.": Thor ufka döner
        'gorev_sonu#6': function* () { const y0 = h.yaw, e = Math.atan2(S(yd - y0), C(yd - y0)); if (!s.sk) G.audio.play('rumble', null, 1); h.duygu = 'korku'; h.tutK = 'el';
          s.shot({ p: [T(-4.2, 1.15, 1.6), T(-3.5, 1.0, 1.55)], l: [T(60, 5, 4.4), T(60, 5, 6)], fov: [48, 41], d: 5, ease: 'lin', ap: 0 });   // omuz üstü ufuk: Thor dizden yukarı kadrajda (miğferi köşede kesiliyordu)
          yield run(3.9, t => { St.dalga(cl(t / 3.2, 0, 1)); const k = cl(t / 1.1, 0, 1); h.yaw = y0 + e * k * k * (3 - 2 * k); h.bak = T(80, 0, 14); G.cam.shake(.02 * cl(t / 3, 0, 1)); });
          St.dalga(1); h.yaw = yd; h.bak = T(80, 0, 14); },
        // "Thor son kez ufka bakar."
        'gorev_sonu#9': function* () { h.yaw = yd; h.bak = T(80, 0, 14); h.duygu = 'huzun'; s.shot({ p: [T(-6.6, -1.5, 2.5), T(-5.4, -1.2, 2.3)], l: [T(50, 0, 6.5), T(50, 0, 8.5)], fov: [46, 40], d: 3.4, ease: 'lin', ap: 0 }); yield 2.8;
          K.kisi.Thor.don(ys); h.bak = null; h.duygu = 'azim'; } } });
      K.ses = { Heimdall: () => T(6, 3, 8), Tyr: () => T(6, 3, 8), Loki: () => T(6, -3, 8) }; K.cesit = 1;   // bağlantı sözlerinde hep aynı yakın çekim yinelenmesin
      yield* s.oyna('g04', SL, K); s.bit(K); St.dalga(1); }
    // "Bifrost açılır."
    h.duygu = h.tutK = null; yield* bifrost(G, s, undefined, { tunel: false, inis: false, bekle: 1.3 });
    tl.hide(); St.dalga(0); s.cut(false); G.fade(1, 3); G.fd = 1; G.ui.hud(false);   // "GÖREV TAMAMLANDI" kara ekranda: can çubuğu ve güç simgeleri görünmesin (sıradaki görev arayüzü kendi açar)
    yield* gTamam(G, s, 'g04');
  } finally {
    KL?.sil(); DV?.sil(); if (tl.mode) tl.hide(); G.allies.clear(); if (St) { St.dalga(0); St.yarik(1); } G.fx.setBeam(V(), V(0, 1, 0), 1, 0); G.audio.loop('beam', 0); h.arcF = 0; telef(G);
  }
}
