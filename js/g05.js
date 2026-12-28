// GÖREV 5 — Cadıların Mührü (Gölge Boyutu) ve YAN GÖREV 2 — Loki'nin Borcu (eski meclis çemberi, aynı harita).
// Akış: mekân tanıtımı → Bifröst inişi → `acilis` → ilk kapının önünde `kapi` → beş hedef (mühürler, muhafızlar, Loki'nin açtığı kapılar,
// büyü merkezi, cadı lideri) → `cadi_lideri` (kötü adamın adı ilk kez burada duyulur) → dövüş, aşama 1 (Cadı Lideri) → `yalvaris` (yenilen lider
// Viktor'dan güç dilenir, mühürden inen güçle Mühür Kraliçesi olur) → dövüş, aşama 2 → `gorev_sonu` (mühürler, büyülü harita) → `iz` (Heimdall
// mührü besleyen bağı kaynağına dek sürer, Bifröst'ü terk edilmiş laboratuvara açar: görev 6'ya köprü).
// Aşamalar (s.as): 1 açılış · 2 ilk mühürler · 3 muhafızlar · 4 birinci kapı · 5 ikinci kapının mühürleri · 6 ikinci kapı · 7 ana mühür ·
// 8 büyü merkezi + üçüncü kapı · 9 lider sahnesi · 10 dönüşüm (dövüşün ikinci aşaması buradan sürer) · 11 lider yenildi.
// Belgeler: notlar/CATI-API.md, notlar/TASARIM.md §1 (golge), §3. Boss: js/cadiLider.js.
import { V, S, C, R, vr, cl, mix, PI, run, PO, compile } from './kit.js';
import { gait } from './rig.js'; import { hedefKoy as hedefAc } from './hedef.js'; import { cadiGerek } from './cadi.js'; import { liderAc, liderHazir, LIDER_AD, L_YM } from './cadiLider.js'; import { MAGE, LM } from './fx.js';
import { gBasla, gKart, gTamam, hedefler, bekle, bolgede, yoldas, soz, adla, uzak, kesifKoy, yanKoy, yanKaydet, yanBitti, havuz, bifrost, telef } from './gortak.js';

const MOR = [1.15, .45, 2.5], PEM = [2.3, .55, 1.7], uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yon = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const AD = { muhafiz: 'Cadı Muhafızı', cadi_b: 'Gölge Cadısı', cadi_k: 'Örücü Cadı', cadi_c: 'Çağırıcı Cadı' };
const canli = G => G.foes.filter(f => !f.dead && !f.free && f.d?.sp && !f.flyer);
// çağrılan muhafızlar da bu görevin adını taşısın
const adlar = G => { for (const f of G.foes) if (AD[f.type] && f.name !== AD[f.type] && !f.boss) f.name = AD[f.type]; };

// ---------------------------------------------------------------- dövüş ekleri (notlar/MEKANIK-API.md) bu görevin diliyle
// kırılabilir görev hedefi (js/hedef.js): tabanı p'de, tepesi y + rad'da dikey kapsül. e.hp <= 0 → kırıldı (e.dead'e bakma: toplu temizlik
// de onu işaretler); e.ac(true) vurulabilir kılar; e.sil() kaldırır. o: { hp, rad, y, ad, c, kapali, isik, isilti, kivilcim, sessiz, bar }
function hedefKoy(G, p, o = {}) {
  let z = R(), l = null; const r = o.rad || 2, c = o.c || MOR;
  const e = hedefAc(G, { p: V(p.x, 0, p.z), r, h: (o.y ?? 2) + r, hp: o.hp || 300, ad: o.ad || 'Büyü Mührü', kapali: !!o.kapali, renk: c, gecir: true, sessiz: !!o.sessiz, bar: o.bar ?? true, sc: 60,
    tik: (dt, t) => { if (t.untouch || G.cine) return; if ((z -= dt) < 0) { z = .45; G.fx.glow(t.pos, o.isilti || 1.5, c, .55, .8); if (o.kivilcim) G.fx.sparks(t.pos, 3, 3, c, { up: 2 }); } } });
  if (o.isik) { l = { p: V(p.x, (o.y ?? 2) + .6, p.z), c, k: o.isik, life: 0, t: 0, dist: 22 }; G.fx.lights.push(l); }
  const sil = e.sil.bind(e); e.sil = () => { if (l) { G.unlight(l); l = null; } sil(); }; return e;
}
const dus = (G, tip, x, z, o) => adla(G.spawn(tip, x, z, { hp: tip === 'muhafiz' ? 1.5 : 1.25, ...o }), AD[tip]);
// Loki dövüşte: arada bir en yakın düşmanı şaşırtır ya da yerine bağlar; dövüş çok uzarsa büyüsü can da yakar (takılma olmasın)
function lokiYardim(G, L, ara = 10) {
  let t = ara * .6, n = 0; return dt => {
    if (G.cine || L.bitti || L.mod === 'dur') return; if ((t -= dt) > 0) return;
    const h = G.hero.pos, D = canli(G).filter(e => !e.untouch && !e.boss && e.st !== 'stun' && e.st !== 'drop' && uz(e.pos, L.a.pos) < 30).sort((a, b) => uz(a.pos, h) - uz(b.pos, h))[0];
    if (!D) { t = 1.5; return; } t = ara + R() * 4;
    let tip = ['sasirt', 'bagla', 'sasirt', 'cevir'][n++ % 4]; if (tip === 'cevir' && D.type !== 'muhafiz') tip = 'sasirt';
    if (typeof D[tip] === 'function') { if (L.buyu(D, 'ac', { renk: tip })) D[tip](); } else L.buyu(D, tip);   // çatı kancaları kendisi çağırana dek buradan
  };
}
// dövüş iki dakikayı aşarsa (ulaşılamayan düşman) Loki'nin büyüsü kalanları indirir: hiçbir dalga takılı kalmaz
const takilma = (G, sinir = 120) => { let t = 0, z = 0; return dt => { const E = canli(G); if (!E.length) { t = 0; return; } t += dt; if (t > sinir && (z -= dt) < 0) { z = 2.5; for (const f of E) if (!f.boss && !f.untouch) { const p = f.aim(V()); G.fx.bolt(V(p.x, 30, p.z), p, { w: .08, k: 7, c: MAGE, seg: 40, jag: .08, life: .3 }); f.hit(f.maxHp * .5, p, { kind: 'l', poise: 999, dir: V(0, 0, 1) }); } } }; };
// arka planda yürüyen küçük üreteç (söz havuzu yürürken söylensin): her karede çağrılır
const arka = g => { let w = 0, bit = false; return dt => { if (bit) return true; if (typeof w === 'number') { if ((w -= dt) > 0) return false; } else if (typeof w === 'function' && !w(dt)) return false; const r = g.next(); if (r.done) return bit = true; w = r.value ?? 0; return false; }; };

// yol bulucu: işaret duvarın, uçurumun ya da kapalı kapının ardındaki hedefi değil, oraya giden yolu gösterir. Karanın (St.sdf) 2 m'lik
// ızgarasında hedeften yayılan uzaklık alanı tutulur; işaret, kahramanın düz çizgiyle varabildiği en ilerideki yol noktasıdır.
function yolBul(St) {
  const N = St.N, H = 2, X0 = -96, Z0 = -126, W = 96, D = 136, c = N.merkez, IZ = new Map(), AL = new Map(), kd = () => St.kapi.map(k => +!!k.acik).join('');
  const kara = (x, z) => { if (!(St.sdf(x, z) < -1.1) || Math.hypot(x - c.x, z - c.z) < 12.4) return 0; for (const k of St.kapi) { const dz = Math.abs(z - k.p.z); if (dz < 2.4 && (Math.abs(x) > 2.3 || !k.acik && dz < 1.3)) return 0; } return 1; };
  const izgara = () => { const k = kd(); let g = IZ.get(k); if (!g) { g = new Uint8Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) g[j * W + i] = kara(X0 + (i + .5) * H, Z0 + (j + .5) * H); IZ.set(k, g); } return g; };
  const hc = (x, z) => { const i = Math.floor((x - X0) / H), j = Math.floor((z - Z0) / H); return i < 0 || j < 0 || i >= W || j >= D ? -1 : j * W + i; };
  const alan = (g, p) => { const pi = Math.floor((p.x - X0) / H), pj = Math.floor((p.z - Z0) / H), key = kd() + ':' + pi + ':' + pj; let F = AL.get(key); if (F) return F; if (AL.size > 40) AL.clear();
    F = new Int16Array(W * D).fill(-1); const Q = [], ek = (i, j, d) => { if (i < 0 || j < 0 || i >= W || j >= D) return; const id = j * W + i; if (F[id] >= 0 || !g[id]) return; F[id] = d; Q.push(i, j); };
    for (let r = 0; r < 7 && !Q.length; r++) for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) if (Math.max(Math.abs(u), Math.abs(v)) === r) ek(pi + u, pj + v, r);
    for (let q = 0; q < Q.length; q += 2) { const i = Q[q], j = Q[q + 1], d = F[j * W + i] + 1; ek(i + 1, j, d); ek(i - 1, j, d); ek(i, j + 1, d); ek(i, j - 1, d); } AL.set(key, F); return F; };
  return (h, p) => { const g = izgara(), F = alan(g, p), l = uz(h, p);
    const gor = (x, z, pay = 0) => { const m = Math.hypot(x - h.x, z - h.z), n = Math.ceil(m / 1.2); for (let k = 1; k < n; k++) { const t = k / n; if (m * (1 - t) < pay) break; const id = hc(h.x + (x - h.x) * t, h.z + (z - h.z) * t); if (id < 0 || !g[id]) return false; } return true; };
    if (l < 5 || gor(p.x, p.z, 4.2)) return p;
    let id = hc(h.x, h.z); if (id < 0) return p; if (F[id] < 0) { let en = -1; for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1, 2, -2, 2 * W, -2 * W]) { const q = id + o; if (q >= 0 && q < F.length && F[q] >= 0 && (en < 0 || F[q] < F[en])) en = q; } if (en < 0) return p; id = en; }
    let son = null; for (let s = 0; s < 22 && F[id] > 0; s++) { let en = id; for (const o of [1, -1, W, -W]) { const q = id + o; if (q >= 0 && q < F.length && F[q] >= 0 && F[q] < F[en]) en = q; } if (en === id) break; id = en;
      const x = X0 + (id % W + .5) * H, z = Z0 + (Math.floor(id / W) + .5) * H; if (s < 2 || gor(x, z)) son = V(x, 0, z); else break; }
    return son || p; };
}
const YB = new WeakMap(), rota = (St, h, p) => { if (!St.sdf || !St.kapi) return p; let f = YB.get(St); if (!f) YB.set(St, f = yolBul(St)); return f(h, p); };
const yolIs = (G, St, p) => () => rota(St, G.hero.pos, p);

// ---------------------------------------------------------------- sahne yardımcıları
// Thor ve Loki ara sahnede yan yana yürür (atlanırsa son hâl çağıran yerde kurulur)
function* yuruIkisi(G, L, tp, lp, v = 2.3) {
  const h = G.hero, a = L.a, sn = Math.max(uz(h.pos, tp), uz(a.pos, lp)) / v; let ph = 0; h.yaw = yon(h.pos, tp); a.yaw = yon(a.pos, lp); a.look = null; h.cbd = .3;
  h.cineF = fr => { if (uz(h.pos, tp) > .25) h.yuruF(fr, v); };
  yield run(sn, (t, dt) => { if (uz(h.pos, tp) > .25) { h.pos.x += S(h.yaw) * v * dt; h.pos.z += C(h.yaw) * v * dt; } a.v = uz(a.pos, lp) > .3 ? v : 0; });
  h.cineF = null; h.cbd = undefined; a.v = 0;
}
// yeşil büyü akışı: Loki'nin elinden hedefe (ara sahnede ve kapı açarken)
const akis = (G, a, q, k = 1) => { const fx = G.fx, el = a.rig?.world ? a.rig.world('handR', V(0, -.06, .04)) : V(a.pos.x, 1.5, a.pos.z); fx.bolt(el, q, { w: .05 * k, k: 5, c: MAGE, seg: 34, jag: .07, br: 1, life: .32 }); fx.glow(el, .8 * k, MAGE, .3, 1.4); if (R() < .5) fx.sparks(q, 4, 5, MAGE); };

// ================================================================= AÇILIŞ: mekân → iniş → `acilis` → `kapi`
function* acilis(G, s, St, L) {
  const h = G.hero, N = St.N, v0 = N.varis, k0 = N.kapi[0], a = L.a, TP = V(-1.4, 0, k0.z - 8.4), LP = V(1.1, 0, k0.z - 5.4);
  s.cut(true); s.music('m_golge'); h.show(false); a.vis = false;
  // mekân: koyu mor gök, yüzen kaya adaları, kuzeye uzanan yol ve uzaktaki büyü merkezinin ışını
  s.shot({ p: [V(v0.x - 30, 34, v0.z - 26), V(v0.x - 14, 22, v0.z - 8)], l: [V(0, 12, v0.z + 84), V(0, 7, v0.z + 66)], fov: [58, 50], d: 9, ease: 'lin', ap: 0 });
  G.fade(0, .6); yield 1.3; gKart(G, s, 'g05'); yield 4.6;
  // yerdeki dev büyü simgeleri, ilk mühür taşı
  s.shot({ p: [V(v0.x + 11, 1.4, v0.z + 9), V(v0.x + 2, 3.0, v0.z + 22)], l: [V(v0.x - 5, .1, v0.z + 20), V(N.muhur[0].x, 3.2, N.muhur[0].z)], fov: [50, 42], d: 6, ease: 'lin', ap: 0 }); yield 4.8;
  // mühürlü kapı
  s.shot({ p: [V(-9, 1.6, k0.z - 19), V(-4.5, 3.4, k0.z - 11)], l: V(0, 5.4, k0.z), fov: [46, 40], d: 5, ap: 0 }); yield 3.8;
  // Bifröst: Thor ve Loki, Heimdall'ın belirlediği ara boyuta iner
  yield* bifrost(G, s, undefined, { kalkis: false, tunel: false, kim: [a], p: v0, yaw: 0 });
  h.show(true); h.pos.set(v0.x, 0, v0.z); h.yaw = 0; h.gr = true; h.cc = 'look'; a.vis = true; L.dur(V(v0.x + 1.9, 0, v0.z + 1.3), .25); a.set(PO.dur, .4);
  // Loki çevresine bakar
  { const bas = V(a.pos.x, 1.62, a.pos.z);
    s.shot({ p: [V(bas.x + 1.5, 1.5, bas.z + 3.0), V(bas.x + .5, 1.6, bas.z + 2.7)], l: bas, fov: [36, 33], d: 4.6, ease: 'lin', ap: .5 });
    a.look = V(v0.x - 34, 9, v0.z + 30); h.bak = V(v0.x + 30, 14, v0.z + 46); yield 1.5; a.look = V(v0.x + 36, 16, v0.z + 44); yield 1.5; a.set(PO.bak, 1); a.look = V(v0.x + 4, 40, v0.z + 60); yield 1.4; a.set(PO.dur, .8); h.bak = null; }
  { const K = s.sahne({ kisi: { Loki: a }, genis: { p: [V(v0.x - 4.2, 2.0, v0.z - 8.0), V(v0.x - 3.6, 2.0, v0.z - 7.0)], l: V(v0.x + 1, 2.0, v0.z + 22), fov: [48, 44] } });   /* ikisi boydan kadrajda (Loki alt köşede kesiliyordu) */ yield* s.oyna('g05', 'acilis', K); s.bit(K); }
  // kuzeye, mühürlü kapıya yürürler
  s.shot({ p: [V(v0.x + 4.2, 1.1, v0.z - 3), V(v0.x + 3.2, 1.5, v0.z - 1)], l: V(v0.x, 1.5, v0.z + 9), fov: [44, 40], d: 3.2 });
  yield* yuruIkisi(G, L, V(v0.x - .6, 0, v0.z + 6), V(v0.x + 1.6, 0, v0.z + 8.5)); G.fade(1, 2.4); yield .5;
  h.pos.set(TP.x, 0, TP.z - 4.6); a.pos.set(LP.x, 0, LP.z - 6.2); a.look = null; G.fd = 1;
  s.shot({ p: [V(-4.6, 1.0, k0.z - 16.5), V(-3.4, 1.5, k0.z - 13.5)], l: [V(.2, 3.6, k0.z), V(.4, 4.4, k0.z)], fov: [46, 42], d: 5, ease: 'lin' }); G.fade(0, 1.6);
  yield* yuruIkisi(G, L, TP, LP, 2.1);
  // son hâl: Loki kapının önünde durur
  h.pos.copy(TP); h.yaw = yon(TP, LP); a.pos.set(LP.x, 0, LP.z); a.yaw = 0; a.v = 0; a.look = V(0, 4.6, k0.z);
  { const K = s.sahne({ kisi: { Loki: a }, nesne: { kapi: { p: [V(3.3, 1.9, k0.z - 10.8), V(2.8, 2.0, k0.z - 10)], l: V(.4, 2.7, k0.z - 2), fov: [44, 40], ap: .2 } } }); yield* s.oyna('g05', 'kapi', K); s.bit(K); }
  a.look = null; a.set(PO.dur, .5); L.izle(); h.duygu = null; s.cut(false, .9);
}

// ================================================================= OYNANIŞ PARÇALARI
// mühür taşları: yaklaşınca bulunur (ışıldar, nöbetçileri uyanır), kırılınca ve nöbetçiler bitince tamamlanır
function* muhurler(G, s, St, L, D, K, o) {
  const h = G.hero, N = St.N, M = K.map(i => ({ i, p: N.muhur[i], e: hedefKoy(G, N.muhur[i], { hp: o.hp || 300, rad: 3.15, y: 2.6, kapali: true, isilti: 2.4, kivilcim: 1 }), uy: false, kr: false }));
  D.push(...M.map(m => m.e)); const yrd = lokiYardim(G, L, 11), tk = takilma(G), hv = o.havuz ? arka(havuz(G, s, ['Thor', 'Loki'])) : null; let t = 0, son = -1; G.maxTok = o.tok || 2;
  const yakin = () => M.filter(m => !m.kr).sort((a, b) => uz(a.p, h.pos) - uz(b.p, h.pos))[0], im = () => { const m = yakin(); return m && !canli(G).length && uz(m.p, h.pos) > 9 ? rota(St, h.pos, m.p) : null; };
  yield* bekle(G, s, dt => {
    t += dt; adlar(G); yrd(dt); tk(dt); hv?.(dt); if (!im()) G.goal = null;
    for (const m of M) { if (m.kr) continue; const d = uz(m.p, h.pos), ms = St.muhur[m.i];
      ms.parla(m.uy ? 1.25 + .45 * S(G.time * 6) : mix(.35, 1, cl(1 - (d - 17) / 26, 0, 1)));
      if (!m.uy && d < 17) { m.uy = true; m.e.ac(true); o.nobet?.(m); if (!s.sk) { G.ui.toast('Büyü mührü bulundu', 2.6); G.audio.play('hex', m.p, .8); G.fx.ring(V(m.p.x, .08, m.p.z), 6, MOR, 1); } if (o.ogret) { s.tanit = true; s.ipucu('Mührü kır: [attack] vur, [aim] çekici fırlat ya da [cast] basılı tut', 9); } }
      if (m.uy && m.e.hp <= 0) { m.kr = true; ms.kir(); m.e.sil(); G.drop(V(m.p.x + vr(2), 3, m.p.z + vr(2)), 3); L.a.jest?.oyna('basSalla'); } }
    const n = M.filter(m => m.kr).length; if (n !== son) { son = n; o.say?.(n, M.length); }
    return n === M.length && !canli(G).length;
  }, { isaret: im, r: 3.6, yan: o.yan });
  for (const m of M) { if (m.e.hp > 0) St.muhur[m.i].kir(); m.e.sil(); }
}
// dalga: L satırları [tip, x, z, seçenek]; hepsi (çağrılanlarla birlikte) ölünce biter. Düşman uzaktaysa ok onu gösterir
function* dalga(G, s, St, L, Ls, o = {}) {
  const h = G.hero, yrd = lokiYardim(G, L, o.loki || 9), tk = takilma(G), GP = V(); let t = 0, q = [...Ls]; G.maxTok = o.tok || 2; if (o.mus !== false) s.music(o.mus || 'm_savas');
  const im = () => { const E = canli(G).sort((a, b) => uz(a.pos, h.pos) - uz(b.pos, h.pos))[0]; return E && uz(E.pos, h.pos) > 24 ? rota(St, h.pos, GP.set(E.pos.x, 0, E.pos.z)) : null; };
  yield* bekle(G, s, dt => { t += dt; adlar(G); yrd(dt); tk(dt); if (!im()) G.goal = null;
    while (q.length && (q[0][4] || 0) <= t && (q[0][5] === undefined || canli(G).length <= q[0][5])) { const [tip, x, z, sc] = q.shift(); dus(G, tip, x, z, sc); }
    o.her?.(dt, t); return !q.length && !canli(G).length; }, { isaret: im });
}
// kapı: Thor gelir, Loki yerine yürüyüp büyüyü çözer; muhafızlar Loki'nin yakınındayken büyü ilerlemez. Bitince kapı açılır
// Muhafızların yarısı Loki'nin büyü halkasına saldırır (MEKANIK-API §2): halka kırılırsa büyü geriler, Loki yeniden örer
function* kapiTut(G, s, St, L, H, D, i, Ls, sure = 11) {
  const h = G.hero, N = St.N, kp = N.kapi[i], lp = N.kapiLoki[i], on = V(0, 0, kp.z - 10), gz = V(kp.x, 4.6, kp.z), a = L.a, KM = { n: V(0, 0, lp.z < kp.z ? -1 : 1), w: 6.4, h: 9.6, r: 2 }; let p = 0, z = 0, t = 0, son = -1, vt = 0, q = [...Ls], hk = null, kt = 0, sn = 0; const tk = takilma(G, 90);
  const halka = () => { hk = hedefAc(G, { p: V(lp.x, 0, lp.z), r: 1.7, h: 2.6, hp: 280, ad: "Loki'nin Büyü Halkası", dost: true, gecir: true, renk: MAGE,
    ol: () => { p = Math.max(0, p - .4); kt = 3; if (!s.sk) { G.ui.toast('Büyü halkası kırıldı: Loki yeniden örüyor', 2.8); G.audio.play('break', lp, .8); } } }); D.push(hk); };
  yield* bekle(G, s, bolgede(G, on, 7.5), { isaret: yolIs(G, St, on), yan: i ? ['y2'] : null });
  L.git(lp, yon(lp, gz)); halka(); G.maxTok = 2; s.music('m_savas'); if (!s.sk) { G.ui.toast('Loki kapının büyüsünü çözüyor', 3); s.ipucu('Loki\'nin büyü halkasını koru: muhafızlar ona saldırırken büyü durur', 8); }
  yield dt => { t += dt; adlar(G); tk(dt);
    while (q.length && (q[0][4] || 0) <= t) { const [tip, x, z2, sc] = q.shift(), e = dus(G, tip, x, z2, sc); if (sn++ % 2 && hk && !hk.dead) e.hedefNesne = hk; }
    if (!L.vardi && (vt += dt) > 7) { L.isinla(lp); L.dur(null, yon(lp, gz)); }
    if (hk.dead && (kt -= dt) < 0) halka();
    const rahat = !hk.dead && G.time - hk.sonVur > 1.6 && !canli(G).some(e => uz(e.pos, a.pos) < 6);
    if (L.vardi && rahat) { p = Math.min(1, p + dt / sure); if ((z -= dt) < 0) { z = 1.5; L.buyu(gz, 'ac', { kanal: () => p, ...KM }); } }   // süren büyü: kilit halkaları ilerlemeyle oturur, rünler kapının dikişlerinde yürür (seidr.js)
    const y = Math.round(p * 20) * 5 + (L.vardi && !rahat && p < 1 ? .5 : 0); if (y !== son) { son = y; H.say(y % 1 ? `Büyü durdu (%${y - .5}): Loki'nin halkasını koru` : `Loki büyüyü çözüyor: %${y}`); }
    return p >= 1 && !q.length && !canli(G).length; };
  H.say(''); hk.sil(); L.buyu(gz, 'ac', { bitir: true, ...KM }); St.kapi[i].ac(); G.audio.play('rise', gz, .9); G.cam.shake(.3); L.izle(); s.music('m_golge'); if (!s.sk) G.ui.toast('Kapı açıldı', 2.4);
}

// ================================================================= DÖNÜŞÜM (`yalvaris`): yenilen lider Viktor'dan güç dilenir, Mühür Kraliçesi olur
// boss'un can çarpanları [aşama 1, aşama 2] (Sis'in 1500 canı × çarpan × zorluk)
const LHP = [2.6, 2.8];
// gök mührü uyanır: halkada dolaşan yeşil kıvılcımlar, içinde iki soluk ışık (Viktor görünmez; yalnız bakışı sezilir)
function muhurIsi(G, M, k, dt) {
  const fx = G.fx; fx.light(M, LM, 900 * k, .05, 90); if (R() < dt * 16 * k) { const a = R() * 6.28, b = a + .7 + R(); fx.bolt(V(M.x + C(a) * 5.5, M.y + S(a) * 5.5, M.z - .3), V(M.x + C(b) * 5.5, M.y + S(b) * 5.5, M.z - .3), { w: .05, k: 6, c: L_YM, seg: 18, jag: .1, life: .22 }); }
  if (R() < dt * 22) fx.glow(V(M.x + vr(3.4), M.y + vr(3.4), M.z - .4), 2.2 + 2.6 * k, L_YM, .5, .16 * k); if (R() < dt * 30 * k) { const a = R() * 6.28, r = 5.5 * Math.sqrt(R()); fx.p(3, M.x + C(a) * r, M.y + S(a) * r, M.z - .5, 0, -.6, -2.4, 1.1, .08, .02, .2, 0, L_YM); }
  if (k > .5) for (const sx of [-.8, .8]) fx.glow(V(M.x + sx, M.y + 1.7, M.z - .7), 1.0, [.9, 3.2, 1.5], .09, (k - .5) * 2.6 * (.8 + .2 * S(G.time * 3)));
}
function* donusum(G, s, St, L, e, MH) {
  const h = G.hero, fx = G.fx, a2 = L.a, ld = St.N.lider, EP = V(ld.x, 0, ld.z + 1), TP = V(ld.x - 1.7, 0, ld.z - 7.4), LP = V(ld.x + 1.9, 0, ld.z - 8.2), go = V(EP.x, 1.5, EP.z), u = G.eng.G.uWhite.value, yum = k => k * k * (3 - 2 * k);
  let ry = null, cekim = 0, mk = 0, isin = 0;
  s.again = false; s.cut(true); for (const f of [...G.foes]) if (f !== e) f.kill?.(); G.foes = [e]; G.shots.clear(); G.pulses.clear(); G.tokens = 0; G.cdE?.sisle(0); G.lock = null; G.ui.boss(null);
  // yerleşim: lider çemberin ortasında diz çökmüş, yüzü gök mührüne dönük; Thor ve Loki birkaç adım geride
  G.fd = 1; G.fade(0, .8); e.pos.copy(EP); e.yaw = 0; e.vel.set(0, 0, 0); e.kv.set(0, 0, 0); e.poz('diz'); e.look = V(EP.x, .1, EP.z + 1.5);
  h.pos.copy(TP); h.yaw = yon(TP, EP); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.bak = go; a2.pos.copy(LP); a2.yaw = yon(LP, EP); a2.v = 0; a2.look = go; a2.set(PO.dur, .4);
  // sahnenin sürekli etkileri (lider her karede çağırır): uyanan mühür, mühürden lidere inen güç
  e.cineF = (f, dt) => { if (s.sk) return false; if (mk > 0) muhurIsi(G, MH, mk, dt);
    if (isin > 0) { const p = e.aim(V()); p.y += .75; ry = ry || fx.ray(L_YM, 1); ry.set(MH, p, .15 + .03 * S(G.time * 31), .95 * isin, { muz: 1.2, hit: .7 }); fx.light(p, LM, 420 * isin, .05, 34);
      if (R() < dt * 26) fx.bolt(MH, V(p.x + vr(1.3), p.y + vr(1.5), p.z + vr(1.3)), { w: .05, k: 6, c: R() < .6 ? L_YM : MOR, seg: 44, jag: .05, br: 1, life: .16 });
      for (let i = 0; i < 2; i++) { const an = R() * 6.28, r = .6 + R() * 2.2; fx.p(3, p.x + C(an) * r, .1 + R() * .4, p.z + S(an) * r, -S(an) * 2.6, 2.4 + R() * 3, C(an) * 2.6, .8, .07, .02, .2, -.4, R() < .6 ? L_YM : MOR); } } else ry?.off();
    return false; };
  try {
    s.shot({ p: [V(EP.x - 2.7, .5, EP.z + 3.3), V(EP.x - 2.0, .62, EP.z + 2.7)], l: V(EP.x, .9, EP.z), fov: [40, 36], d: 3, ap: .5 });
    yield run(2.4, (t, dt) => { if (R() < dt * 9) fx.smoke(V(EP.x + vr(.5), .3 + R() * .8, EP.z + vr(.5)), 1, .8, [.16, .09, .24], { size: .9, life: 1.3, up: .7 }); });
    // `nesne` çekimleri: 0 yalvaran lider, 1 gök mührü, 2 Mühür Kraliçesi
    const CEK = [{ p: [V(EP.x + 1.9, 1.35, EP.z + 2.9), V(EP.x + 1.5, 1.3, EP.z + 2.5)], l: V(EP.x, .98, EP.z), fov: [36, 33], ap: .5 },
      { p: [V(MH.x + 3.5, 5.2, MH.z - 17), V(MH.x + 2.4, 5.6, MH.z - 15)], l: MH, fov: [40, 34], ap: 0 },
      { p: [V(EP.x - 1.5, .55, EP.z - 4.4), V(EP.x - 1.2, .6, EP.z - 3.9)], l: V(EP.x, 1.95, EP.z), fov: [42, 38], ap: .3 }];
    const K = s.sahne({ kisi: { Loki: a2, Cadi: e, Viktor: { goz: () => MH.clone(), boy: 1 } }, nesne: { yalvaris: () => CEK[cekim] },
      genis: { p: [V(EP.x - 3.2, 1.1, EP.z - 5.2), V(EP.x - 2.6, 1.2, EP.z - 4.4)], l: [V(EP.x + .6, 3.6, EP.z + 6), V(EP.x + .4, 4.4, EP.z + 8)], fov: [50, 46], ap: 0 },
      on: { 'yalvaris#0': () => { cekim = 0; e.poz('uzan'); e.look = MH; }, 'yalvaris#1': () => { e.poz('cagir'); e.look = MH; mk = .35; },
        // mühür uyanır, soğuk ses yanıt verir
        'yalvaris#2': function* () { cekim = 1; G.ui.say(); s.shot({ p: [V(EP.x - 1.5, .7, EP.z - 3.4), V(EP.x - 1.1, .8, EP.z - 2.6)], l: [V(MH.x, MH.y - 3, MH.z), V(MH.x, MH.y - 1.5, MH.z)], fov: [46, 42], d: 2.4, ap: 0 }); if (!s.sk) { G.audio.play('charge', null, .8); G.audio.play('rumble', null, .7); } yield run(1.6, t => { mk = .35 + .65 * t / 1.6; G.cam.shake(.03); }); mk = 1; },
        // güç iner: lider yükselir, Viktor'un yeşili gövdesini sarar, kıymıklar çevresinde toplanır; patlamayla Mühür Kraliçesi olur
        'yalvaris#3': function* () { G.ui.say(); isin = 1; e.kyTut = 1; e.kyMod = 2; e.kyN = 8; for (const q of e.ky) { q.on = 1; q.k = 0; q.s = null; }
          s.shot({ p: [V(EP.x + 7.2, .9, EP.z - 5.2), V(EP.x + 5.6, 1.3, EP.z - 4)], l: [V(EP.x, 4.4, EP.z + 3), V(EP.x, 2.3, EP.z)], fov: [50, 42], d: 3.6, ease: 'lin', hand: 1.8 });
          if (!s.sk) { G.audio.play('beam', go, 1); G.audio.play('thunder', null, .7); G.cam.shake(.5); u.set(.5, 1, .7, .45); a2.jest?.oyna('irkil', { d: 1.6 }); h.jest?.oyna?.('irkil', { d: 1.6 }); h.duygu = 'saskin'; }
          yield run(3.4, t => { const k = yum(t / 3.4); e.hy = 1.05 * k; e.gorunus(k); e.s = 1 + .16 * k; G.cam.shake(.05 + .12 * k); });
          if (!s.sk) { u.set(.6, 1, .75, 1); fx.shock(go, 2.2); fx.burst(go, 9, L_YM, .8, 1); fx.ring(EP, 14, L_YM, .9); fx.ring(EP, 9, MOR, .7); fx.sparks(V(EP.x, 2, EP.z), 60, 16, L_YM, { up: 4 }); fx.light(go, LM, 3000, .8, 60); G.audio.play('boomBig', EP, 1); G.cam.shake(.9); }
          isin = 0; mk = .5; e.ikinciHal(); e.kyTut = 0; e.hy = 1.05; e.yaw = PI; e.poz('ayakta'); e.look = V(TP.x, 1.7, TP.z); cekim = 2; s.shot({ ...CEK[2], d: 4 });
          yield run(1.5, t => { e.hy = 1.05 * (1 - yum(Math.min(1, t / 1.1))); }); e.hy = 0; },
        'yalvaris#5': () => { cekim = 2; e.poz('cagir'); mk = 0; } } });
    K.ses = { Cadi: () => e.aim(V()) }; yield* s.oyna('g05', 'yalvaris', K); s.bit(K);
  } finally { e.cineF = null; ry?.sil(); }
  // son hâl (sahne atlansa da): Mühür Kraliçesi ayakta; dövüş sürer. Patlamanın saçtığı ışık küreleri Thor'a nefes aldırır
  if (e.fz < 2) e.ikinciHal(); adla(e, LIDER_AD[1], 'Cadi'); e.kyTut = 0; e.pos.copy(EP); e.hy = 0; e.yaw = PI; e.poz(null); e.look = undefined; h.pos.copy(TP); h.yaw = yon(TP, EP); h.bak = null; h.duygu = null; a2.look = null; a2.duy?.('notr'); L.izle();
  G.drop(V(TP.x, 2.4, TP.z + 2.5), 10); s.cut(false, .7);
}

// ================================================================= GÖREV
export function* g05(G, s) {
  const h = G.hero, fx = G.fx, H = hedefler(G, s, 'g05'), D = []; let e = null;
  try {
    const a = yield* gBasla(G, s, 'g05', { kart: false, tanit: false }), St = G.world.w.set, N = St.N, k0 = N.kapi[0], k1 = N.kapi[1], k2 = N.kapi[2], mz = N.merkez;
    yanKaydet('y2', y2); St.sifirla?.(); yield* cadiGerek(G, ['muhafiz', 'cadi_b', 'cadi_k', 'cadi_c', 'sis'], 12); liderHazir(G);
    const L = yoldas(G, 'loki');
    kesifKoy(G, 'buyu_1', N.kesif[0]); kesifKoy(G, 'buyu_2', N.kesif[1]); kesifKoy(G, 'harita_2', N.kesif[2]); yanKoy(G, s, 'y2', N.yan2);
    // ---- kalınan aşamaya göre dünyanın hâli
    if (a >= 2) { St.muhur[0].kir(); St.muhur[1].kir(); } if (a >= 4) St.kapi[0].ac(); if (a >= 5) { St.muhur[2].kir(); St.muhur[3].kir(); } if (a >= 6) St.kapi[1].ac();
    if (a >= 7) St.muhur[4].kir(); if (a >= 8) { St.merkez.yik(); St.kapi[2].ac(); }
    if (a < 1) { yield* acilis(G, s, St, L); s.as(1); }
    else { const P = [0, [-1.4, k0.z - 8.4], [-1.4, k0.z - 12], [-1.4, k0.z - 10], [0, k0.z + 7], [0, k1.z - 12], [0, k1.z + 6], [0, k1.z + 9], [0, k2.z - 8], [0, N.lider.z - 16], [0, N.lider.z - 9], [0, N.lider.z - 9]][Math.min(a, 11)];
      h.pos.set(P[0], 0, P[1]); h.yaw = 0; G.cam.yaw = 0; L.isinla(V(P[0] + 1.8, 0, P[1] - 1.4), true); s.music('m_golge'); s.tanit = true; if (a < 11) G.fade(0, 1); }

    // ---- 1) Büyü mühürlerini bul: ilk kapıyı bağlayan iki mühür taşı
    if (a < 2) { H.ac(0);
      yield* muhurler(G, s, St, L, D, [0, 1], { hp: 280, ogret: true, say: (n, m) => H.say(`Mühür: ${n} / ${m}`),
        nobet: m => { const [x, z] = [m.p.x, m.p.z], k = m.i ? -1 : 1; dus(G, 'muhafiz', x + 4.6 * k, z + 4.2, { gor: 'kargi' }); dus(G, 'muhafiz', x - 3.8 * k, z + 5.4, { gor: 'kilic', del: .5 }); if (m.i) dus(G, 'cadi_b', x - 2, z - 7.5, { del: 1.2 }); } });
      H.tamam(); s.as(2); }
    // ---- 2) Cadı muhafızlarını yen: mühürlerin kırılışına koşan nöbet
    if (a < 3) { H.ac(1); if (!s.sk) G.ui.toast('Cadı muhafızları geliyor', 2.8); const z = k0.z;
      yield* dalga(G, s, St, L, [['muhafiz', -3, z - 12, { gor: 'kargi' }], ['muhafiz', 3, z - 13, { gor: 'kilic', del: .4 }], ['muhafiz', 0, z - 17, { gor: 'kargi', del: .8 }], ['muhafiz', -2.6, z - 21, { gor: 'kilic', del: 1.2 }],
        ['cadi_k', 2.4, z - 9, {}, 3, 2], ['muhafiz', -3, z - 15, { gor: 'kilic' }, 3, 2], ['muhafiz', 3, z - 18, { gor: 'kargi', del: .5 }, 3, 2], ['cadi_b', 0, z - 24, { del: 1 }, 3, 2]],
        { tok: 3, her: (dt, t) => H.say(`Kalan: ${canli(G).length}`) });
      s.music('m_golge'); G.drop(h.pos.clone().add(V(0, 3, 3)), 4); H.tamam(); s.as(3); }
    // ---- 3) Loki'nin büyüyle açtığı kapılardan ilerle
    if (a < 6) { H.ac(2);
      if (a < 4) { yield* kapiTut(G, s, St, L, H, D, 0, [['muhafiz', -3, k0.z - 24, { gor: 'kargi' }, 2.5], ['muhafiz', 3, k0.z - 26, { gor: 'kilic' }, 3.2], ['cadi_b', 0, k0.z - 30, {}, 6], ['muhafiz', -2, k0.z - 22, { gor: 'kilic' }, 8]], 12); s.as(4); }
      if (a < 5) { if (!s.sk) G.ui.toast('İkinci kapıyı bağlayan mühürleri bul', 3);
        yield* muhurler(G, s, St, L, D, [2, 3], { hp: 320, yan: ['y2'], havuz: true, say: (n, m) => H.say(`Kapı 1 / 2 · Mühür: ${n} / ${m}`),
          nobet: m => { const x = m.p.x, z = m.p.z; if (m.i === 2) { dus(G, 'cadi_k', x - 5, z - 4); dus(G, 'muhafiz', x + 4.4, z + 3.6, { gor: 'kilic', del: .3 }); dus(G, 'muhafiz', x + 2, z - 5.6, { gor: 'kargi', del: .6 }); dus(G, 'muhafiz', x - 3, z + 6, { gor: 'kargi', del: .9 }); }
            else { dus(G, 'cadi_c', x + 5.5, z + 3); dus(G, 'cadi_b', x + 2, z - 7, { del: .5 }); dus(G, 'muhafiz', x - 4.4, z + 3.4, { gor: 'kilic', del: .3 }); dus(G, 'muhafiz', x - 3, z - 4.6, { gor: 'kargi', del: .7 }); } } });
        s.as(5); }
      H.say('Kapı 1 / 2');
      yield* kapiTut(G, s, St, L, H, D, 1, [['muhafiz', -3, k1.z - 22, { gor: 'kilic' }, 2.5], ['muhafiz', 3, k1.z - 24, { gor: 'kargi' }, 3], ['cadi_b', -2, k1.z - 28, {}, 5], ['cadi_b', 2.5, k1.z - 20, {}, 8], ['muhafiz', 0, k1.z - 25, { gor: 'kargi' }, 9], ['muhafiz', -3, k1.z - 19, { gor: 'kilic' }, 10]], 13);
      H.say('Kapı 2 / 2'); yield* bekle(G, s, () => h.pos.z > k1.z + 3.5, { isaret: yolIs(G, St, V(0, 0, k1.z + 6)), yan: ['y2'] });
      H.tamam(); s.as(6); }
    // ---- 4) Büyü merkezini yok et: önce merkezi koruyan ana mühür, sonra çukurun çevresindeki dört bağ düğümü
    if (a < 8) { H.ac(3);
      if (a < 7) { yield* muhurler(G, s, St, L, D, [4], { hp: 420, yan: ['y2'], say: n => H.say(n ? '' : 'Merkezi koruyan ana mührü kır'),
          nobet: m => { const x = m.p.x, z = m.p.z; dus(G, 'cadi_c', x - 6.5, z + 3); dus(G, 'cadi_k', x + 6.5, z + 2, { del: .4 }); dus(G, 'muhafiz', x - 3.4, z - 5, { gor: 'kargi', del: .2 }); dus(G, 'muhafiz', x + 3.4, z - 5, { gor: 'kilic', del: .5 }); dus(G, 'muhafiz', x, z - 7.5, { gor: 'kargi', del: .9 }); } });
        s.as(7); }
      // bağ düğümleri: merkezi tutan dört kaburganın dibi
      { const DG = [0, 1, 2, 3].map(k => { const an = PI / 4 + k * PI / 2; return hedefKoy(G, V(mz.x + C(an) * 13.2, 0, mz.z + S(an) * 13.2), { hp: 250, rad: 1.9, y: 1.5, ad: 'Bağ Düğümü', c: PEM, isik: 70, isilti: 2.2, kivilcim: 1 }); }); D.push(...DG);
        const yrd = lokiYardim(G, L, 9), tk = takilma(G), GP = V(); let son = -1, t = 0, bk = 3, kz = 0, kc = -1; G.maxTok = 2; s.music('m_savas'); if (!s.sk) { G.ui.toast('Büyü merkezi savunmasız', 2.8); s.ipucu('Merkezi tutan dört bağ düğümünü kır', 8); }
        const im = () => { const d = DG.filter(x => x.hp > 0).sort((p, q) => uz(p.pos, h.pos) - uz(q.pos, h.pos))[0]; return d && !canli(G).length && uz(d.pos, h.pos) > 7 ? rota(St, h.pos, GP.set(d.pos.x, 0, d.pos.z)) : null; };
        yield* bekle(G, s, dt => { t += dt; adlar(G); yrd(dt); tk(dt); if (!im()) G.goal = null; let n = 0;
          /* takılma olmasın: düşman yokken 75 sn hiçbir düğüm hasar almadıysa Loki en yakın düğümü çözer (sonrakiler 25 sn arayla) */ { const c = DG.reduce((q, d) => q + Math.max(0, d.hp), 0); if (c !== kc || canli(G).length) { kc = c; if (kz < 50) kz = 0; } else if ((kz += dt) > 75) { kz = 50; const d = DG.filter(x => x.hp > 0).sort((p, q) => uz(p.pos, L.a.pos) - uz(q.pos, L.a.pos))[0]; if (d) { try { L.buyu(V(d.pos.x, d.pos.y, d.pos.z), 'ac'); } catch (er) { console.error(er); } d.hp = 0; if (!s.sk) G.ui.toast('Loki bağ düğümünü çözdü', 2.4); } } }
          for (const d of DG) if (d.hp <= 0) { n++; if (!d.bt) { d.bt = 1; const p = d.pos.clone(); d.sil(); fx.shock(p, .8); fx.bolt(p, V(mz.x, 13.5, mz.z), { w: .12, k: 8, c: PEM, seg: 40, jag: .1, br: 2, life: .5 }); G.drop(p.clone().setY(2.5), 2); } }
          if (n !== son) { son = n; H.say(`Bağ düğümü: ${n} / 4`); if (n && n < 4) { const an = PI / 4 + ((n + 1) % 4) * PI / 2 + .6, x = mz.x + C(an) * 17, z = mz.z + S(an) * 17; dus(G, 'muhafiz', x, z, { gor: n % 2 ? 'kilic' : 'kargi' }); dus(G, 'muhafiz', mz.x - C(an) * 17, mz.z - S(an) * 17, { del: .6 }); if (n === 2) dus(G, 'cadi_b', mz.x + C(an + 1.2) * 19, mz.z + S(an + 1.2) * 19, { del: 1 }); } }
          if (!n && (bk -= dt) < 0 && !canli(G).length) { bk = 1e9; dus(G, 'muhafiz', mz.x + 15, mz.z - 9, { gor: 'kargi' }); dus(G, 'muhafiz', mz.x - 15, mz.z - 9, { gor: 'kilic', del: .5 }); dus(G, 'cadi_b', mz.x + 4.5, mz.z - 20, { del: 1 }); }
          return n === 4; }, { isaret: im, r: 2.4 });
        for (const d of DG) d.sil(); }
      // çöküş (sözsüz): bağlar kopar, dönen büyü düzeneği çukura yıkılır; Loki son kapıyı açar
      { const a2 = L.a, TP = V(mz.x + 2.5, 0, mz.z + 17.5), lp = N.kapiLoki[2], gz = V(k2.x, 4.6, k2.z); s.again = false; s.cut(true); for (const f of [...G.foes]) f.kill?.(); G.foes = []; G.shots.clear(); G.pulses.clear(); G.tokens = 0; s.music('m_golge');
        h.pos.set(mz.x - 3, 0, mz.z - 20); h.yaw = 0; h.gr = true; h.cc = 'look'; a2.pos.set(mz.x + 1.5, 0, mz.z - 21.5); a2.yaw = 0; a2.v = 0; a2.look = V(mz.x, 13, mz.z); h.bak = V(mz.x, 13, mz.z);
        s.shot({ p: [V(mz.x - 9, 1.3, mz.z - 27), V(mz.x - 7, 1.9, mz.z - 25)], l: [V(mz.x, 12, mz.z), V(mz.x, 9, mz.z)], fov: [52, 58], d: 5.5, ease: 'lin', hand: 2 });
        yield run(1.3, (t, dt) => { G.cam.shake(.04); if (R() < dt * 16) { const an = R() * 6.28; fx.bolt(V(mz.x, 13.5, mz.z), V(mz.x + C(an) * 12, .5, mz.z + S(an) * 12), { w: .09, k: 7, c: PEM, seg: 36, jag: .12, br: 2, life: .3 }); } });
        St.merkez.yik(); if (!s.sk) { G.audio.play('boomBig', mz); G.eng.G.uWhite.value.set(.8, .6, 1, .7); G.cam.shake(.9); fx.shock(V(mz.x, 12, mz.z), 2.4); } yield 4.2;
        s.shot({ p: [V(k2.x - 5.5, 1.3, k2.z - 15), V(k2.x - 4.5, 1.7, k2.z - 12.5)], l: [V(k2.x + 1, 3.4, k2.z), V(k2.x + .6, 4.4, k2.z)], fov: [44, 40], d: 5 });
        h.pos.set(TP.x - 3, 0, TP.z + 1); h.yaw = 0; a2.pos.set(lp.x, 0, lp.z); a2.yaw = yon(lp, gz); a2.look = gz; h.bak = gz; yield .8; a2.jest?.oyna('elUzat', { d: 2.4, sag: true });
        yield run(2, (t, dt) => { if (R() < dt * 14) akis(G, a2, V(gz.x + vr(2.6), gz.y + vr(3.4), gz.z)); }); St.kapi[2].ac(); if (!s.sk) G.audio.play('rise', gz, .9); yield 2.2;
        // son hâl
        St.merkez.yik(); St.kapi[2].ac(); h.pos.set(0, 0, k2.z - 8); h.yaw = 0; h.bak = null; a2.pos.set(lp.x, 0, lp.z); a2.look = null; L.izle(); s.cut(false, .9); }
      H.tamam(); s.as(8); }
    // ---- 5) Cadı lideriyle savaş: iki aşama. Cadı Lideri yenilince Viktor'dan güç dilenir ve Mühür Kraliçesi olarak döner (js/cadiLider.js);
    // aşama 2'de ölen oyuncu aşama 2'nin başından sürer (s.as 10). MH: tahtların ardındaki gök mührü (gücün indiği yer, mühür ışınının kaynağı)
    H.ac(4);
    if (a < 11) {
      const ld = N.lider, MH = V(ld.x, 11.2, ld.z + 36.4); if (a < 9) yield* bekle(G, s, bolgede(G, V(ld.x, 0, ld.z - 14), 9), { isaret: yolIs(G, St, V(ld.x, 0, ld.z - 14)) });
      const olay = {}; e = liderAc(G, ld.x, ld.z - 2, { hp: LHP[0], hp2: LHP[1], muhur: MH, del: 9e3, soz: k => { olay[k] = 1; }, olum: () => { olay.bitti = 1; } }); e.yaw = PI; adla(e, LIDER_AD[0], 'Cadi');
      if (a < 9) { // ---- `cadi_lideri`: çemberin ortasında duman toplanır, lider belirir
        const a2 = L.a, TP = V(ld.x - 1.3, 0, ld.z - 8.6), LP = V(ld.x + 1.7, 0, ld.z - 9.3), EP = V(ld.x, 0, ld.z - 2), eg = () => e.aim(V()); s.again = false; s.cut(true); s.music('m_cadi');
        h.pos.copy(TP); h.yaw = yon(TP, EP); h.gr = true; h.cc = 'look'; a2.pos.copy(LP); a2.yaw = yon(LP, EP); a2.v = 0; a2.look = V(EP.x, 1.6, EP.z); h.bak = V(EP.x, 1.6, EP.z);
        s.shot({ p: [V(ld.x + 13, 7, ld.z - 22), V(ld.x + 6, 3.2, ld.z - 15)], l: [V(ld.x, 1, ld.z + 4), V(EP.x, 1.5, EP.z)], fov: [54, 46], d: 5, ease: 'lin' });
        yield run(2.6, (t, dt) => { if (R() < dt * 30) fx.smoke(V(EP.x + vr(2.4), .3 + R() * 2.4, EP.z + vr(2.4)), 1, 1.2, [.16, .09, .24], { size: 2.6, life: 1.6, up: .8 }); if (R() < dt * 5) fx.ring(V(EP.x, .08, EP.z), 2 + R() * 5, MOR, .9); });
        e.t = Math.max(e.t, 0); if (!s.sk) { G.audio.play('ninni', EP, .7); fx.burst(V(EP.x, 1.4, EP.z), 3.4, MOR, .6, 1); fx.light(V(EP.x, 2, EP.z), MOR, 380, .8, 30); } yield 1.5;
        const K = s.sahne({ kisi: { Loki: a2, Cadi: e }, genis: { p: [V(ld.x - 6.4, 1.3, ld.z - 12.5), V(ld.x - 5.6, 1.5, ld.z - 11.6)], l: V(EP.x + .6, 1.8, EP.z), fov: [46, 42] },
          on: { 'cadi_lideri#0': () => { e.poz?.('cagir'); e.look = null; }, 'cadi_lideri#1': () => { e.poz?.('ayakta'); }, 'cadi_lideri#4': () => { e.poz?.('uzan'); },
            // Thor ve Loki birbirlerine bakar
            'cadi_lideri#5': function* () { e.poz?.('ayakta'); const tb = V(h.pos.x, 1.72, h.pos.z), lb = V(a2.pos.x, 1.68, a2.pos.z), o = V().addVectors(tb, lb).multiplyScalar(.5), d = V(EP.x - o.x, 0, EP.z - o.z).normalize();
              G.ui.say(); s.shot({ p: [o.clone().addScaledVector(d, 4.6).setY(1.62), o.clone().addScaledVector(d, 4.2).setY(1.64)], l: o.clone().setY(1.6), fov: [38, 35], d: 2.6, ap: .4 });   /* 3,4 m'den Thor kadrajın sol kenarında kesiliyordu */
              // h.bak yalnız Thor'un gözlerini çevirir, 'look' duruşu da başını göğe kaldırır: bakışma okunsun diye ikisi de gövdeleriyle birbirine döner
              const wr = x => Math.atan2(S(x), C(x)), y0 = h.yaw, dy = wr(yon(h.pos, a2.pos) - y0) * .6, l0 = a2.yaw, dl = wr(yon(a2.pos, h.pos) - l0) * .4, don = k => { const q = k * k * (3 - 2 * k); h.yaw = y0 + dy * q; a2.yaw = l0 + dl * q; };
              h.cc = 'konus'; h.bak = lb; a2.look = tb; h.duygu = 'saskin'; a2.duy?.('saskin', .8); yield run(.5, t => don(Math.min(1, t / .5))); don(1); yield 1.4; yield run(.4, t => don(1 - Math.min(1, t / .4)));
              h.yaw = y0; a2.yaw = l0; h.bak = V(EP.x, 1.6, EP.z); a2.look = V(EP.x, 1.6, EP.z); } } });
        K.ses = { Cadi: eg }; yield* s.oyna('g05', 'cadi_lideri', K); s.bit(K);
        // son hâl: dövüş başlar
        if (e.t < 1) e.t = 1; e.poz?.(null); e.look = undefined; h.bak = null; h.duygu = null; a2.look = null; a2.duy?.('notr'); L.izle(); s.cut(false, .7); s.as(9); }
      else { e.t = Math.max(e.t, 0); L.isinla(V(h.pos.x + 1.8, 0, h.pos.z - 1.4), true); if (a >= 10) { e.ikinciHal(); adla(e, LIDER_AD[1], 'Cadi'); } }
      // ---- dövüş (iki aşamada da aynı döngü): sis çöküp görüntüler çoğalınca Loki gerçeğini ortaya çıkarır, can emme bağı uzarsa bağı keser
      // yeni büyülerin ilk görünüşünde birer satırlık ipucu (uyarı renkleri: sarı karşılanır, kırmızıdan kaçılır, mavi kesilir)
      const IP = { kiymik: 'Kıymık yaylımı: [shield] ile karşıla ya da [dash] ile kaç', runler: 'Rünler dolunca patlar: kırmızı halkaların dışına çık', em: 'Can emme bağı: lidere vur ya da [aim] ile çekici bağın içinden fırlat',
        muhurIsin: 'Mühür ışını: kırmızı şeridin dışına çık', hukum: 'Viktor\'un hükmü: kırmızı halkalarda durma', cekim: 'Çekim: kırmızı halka dolunca [jump] ile sıçra' }, ipS = {};
      const dovus = function* () { const yrd = lokiYardim(G, L, 12); let gm = 0, ilk = e.fz > 1 ? 0 : 1, t = 0, uzT = 0, durT = 0, sonHp = e.hp, lz = 0, soyle = 1, emT = 0; olay.bitti = 0; G.maxTok = 2; G.ui.boss(e); G.lock = e; G.lk = true; s.music(e.fz > 1 ? 'm_boss' : 'm_cadi');
        // lider de takılmasın: Thor'dan uzakta kalırsa (ulaşılamaz bir yerde) yanına ışınlanır; canı 45 sn boyunca hiç düşmezse Loki önce
        // yanılsamayı bozar, lideri Thor'un yanına getirir, sonra büyüsüyle canını yakar. Dövüş her durumda bitirilebilir.
        const yakin = () => { const p = h.pos, c = N.lider; let en = null, ep = 1e9; for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, x = p.x + S(an) * 8, z = p.z + C(an) * 8;
          if (St.sdf && !(St.sdf(x, z) < -1.6) || Math.hypot(x - mz.x, z - mz.z) < 13 || St.kapi.some(k => Math.abs(z - k.p.z) < 3)) continue; const d = Math.hypot(x - c.x, z - c.z); if (d < ep) { ep = d; en = V(x, 0, z); } } return en || V(p.x, 0, p.z); };
        const lokiAt = () => { try { L.buyu(e, 'ac'); } catch (er) { console.error(er); } };
        yield dt => { t += dt; adlar(G); yrd(dt);
          if (e.gm && !G.cine && e.st !== 'son') { gm += dt; if (gm > (ilk ? 4.5 : 7.5)) { gm = -4; lokiAt(); if (ilk) { ilk = 0; s.ipucu('Loki yanılsamayı bozar: yeşil ışığın gösterdiği gerçek lidere saldır', 7); }
            G.after(.3, () => { if (e && !e.free && !G.cine && !G.over) e.acigaCikar(); }); } } else if (gm > 0) gm = 0;
          if (e.emA && !G.cine) { if ((emT += dt) > 3) { emT = 0; lokiAt(); e.emKop(2); } } else emT = 0;   // Thor bağı koparamadıysa Loki keser
          for (const k in IP) if (olay[k] && !ipS[k]) { ipS[k] = 1; s.ipucu(IP[k], 6); }
          if (!G.cine && !G.over && e.st !== 'son' && !e.dead && !e.free && h.st !== 'dead') { const l = uz(e.pos, h.pos);
            if (l > 28 && e.st !== 'tp') { if ((uzT += dt) > 6) { uzT = 0; e.isin(yakin()); } } else uzT = 0;
            if (e.hp > sonHp + 1) sonHp = e.hp;   // bağdan emdiği can
            if (e.hp < sonHp - .5) { sonHp = e.hp; durT = 0; lz = 0; }
            else if ((durT += dt) > 45 && (lz -= dt) < 0) { lz = 5;
              if (e.gm) { lokiAt(); e.acigaCikar(); lz = 1.2; }
              else if (l > 14 && e.st !== 'tp') { e.isin(yakin()); lz = 2; }
              else if (!e.untouch) { const p = e.aim(V()); lokiAt(); fx.bolt(V(p.x, 30, p.z), p, { w: .1, k: 8, c: MAGE, seg: 44, jag: .08, br: 2, life: .35 }); e.hit(e.maxHp * .09, p, { kind: 'l', poise: 999, dir: V(0, 0, 1) }); sonHp = e.hp;
                if (soyle) { soyle = 0; G.ui.toast('Loki büyüsüyle lideri zayıflatıyor', 3); } }
              else lz = 1; } }
          return olay.bitti || e.free || e.dead; }; };
      if (a < 10) { yield* dovus(); if (!e.free && !e.dead) yield* donusum(G, s, St, L, e, MH); s.as(10); }
      yield* dovus();
      G.ui.boss(null); G.lock = null; H.tamam(); s.as(11);
    } else H.tamam(4);
    // ---- `gorev_sonu`: Loki yerdeki mühürleri inceler, büyülü haritayı açar
    { const ld = N.lider, hr = N.harita, a2 = L.a, LP = V(hr.x + 1.7, 0, hr.z - 4.2), TP = V(hr.x - 1.5, 0, hr.z - 5.4), yer = V(LP.x + .3, .05, LP.z + 1.1), hg = V(hr.x, hr.y + .5, hr.z); s.again = false; s.cut(true);
      for (const f of [...G.foes]) if (f !== e) f.kill?.(); G.foes = e && !e.free ? [e] : []; G.shots.clear(); G.pulses.clear(); G.tokens = 0; s.music('m_golge'); G.cdE?.sisle(0);
      if (e && !e.free && a < 11) { const p = e.pos.clone(), d = V(h.pos.x - p.x, 0, h.pos.z - p.z).normalize(), r = V(d.z, 0, -d.x); e.poz?.('diz');
        s.shot({ p: [p.clone().addScaledVector(d, 4.2).addScaledVector(r, 2).setY(1.5), p.clone().addScaledVector(d, 5).addScaledVector(r, 2.6).setY(1.9)], l: V(p.x, .9, p.z), fov: [40, 44], d: 4.5 }); yield .9; e.sondur?.(); yield 3; }
      if (e && !e.free) { e.kill?.(); G.foes = []; } e = null;
      h.pos.copy(TP); h.yaw = yon(TP, LP); h.gr = true; h.cc = 'look'; h.bak = yer; a2.at(LP.x, LP.z, yon(LP, yer), PO.diz); a2.v = 0; a2.look = yer; G.fd = Math.max(G.fd, .6); G.fade(0, 1.2);
      s.shot({ p: [V(LP.x + 2.6, .5, LP.z + 3.2), V(LP.x + 2.0, .7, LP.z + 2.6)], l: yer.clone().setY(.5), fov: [40, 36], d: 4, ap: .5 });
      yield run(2.6, (t, dt) => { if (R() < dt * 9) fx.glow(V(yer.x + vr(.8), .12, yer.z + vr(.8)), .5, MOR, .7, .8); });
      const K = s.sahne({ kisi: { Loki: a2 }, nesne: { gorev_sonu: { p: [V(hr.x - 4.4, 1.5, hr.z - 7.4), V(hr.x - 3.6, 1.6, hr.z - 6.6)], l: hg, fov: [44, 40], ap: 0 } },
        on: { 'gorev_sonu#2': () => { a2.look = V(h.pos.x, 1.7, h.pos.z); },
          // Loki büyülü haritayı açar: farklı evrenlere giden enerji hatları
          'gorev_sonu#4': function* () { G.ui.say(); a2.set(PO.dur, .9); a2.look = hg; h.bak = hg; yield .9; a2.yaw = yon(a2.pos, hr); a2.jest?.oyna('elUzat', { d: 2.2, sag: true });
            s.shot({ p: [V(hr.x + 5.2, 1.2, hr.z - 7.2), V(hr.x + 3.4, 1.9, hr.z - 6.6)], l: [V(hr.x, 1.2, hr.z - 1), hg], fov: [48, 42], d: 4.2 });
            yield run(1.1, (t, dt) => { if (R() < dt * 16) akis(G, a2, V(hg.x + vr(1.2), hg.y + vr(.8), hg.z + vr(1.2))); }); St.harita.goster(true); if (!s.sk) { G.audio.play('rise', hg, .8); fx.burst(hg, 2.6, MAGE, .6, .8); fx.light(hg, LM, 300, .8, 26); } yield 2.4; h.yaw = yon(h.pos, hr); } } });
      yield* s.oyna('g05', 'gorev_sonu', K); s.bit(K);
      // ---- `iz`: haritada ötekilerden soluk tek bir hat kalır (kırılan mührü besleyen bağ). Heimdall izi kaynağına dek sürer: ilk yarığın
      // açıldığı ölü dünyadaki terk edilmiş laboratuvar. Bifröst oraya açılır; görev 6 o varışla başlar.
      St.harita.goster(true); a2.set(PO.dur, .5); a2.look = hg; h.bak = hg; uzak(G, ['Heimdall']);
      { const IZ = [.5, 2.7, 1.1], uc = V(hr.x + 30, hr.y + 34, hr.z + 52), gok = V(hr.x + 8, 10, hr.z + 20), ara = k => V().lerpVectors(hg, uc, k); let iz = 0, ck = 0;
        // izin kendisi: haritadan göğe uzanan ince, soluk yeşil hat (görev 6'nın açılışındaki izle aynı renk)
        const tk = G.cdE?.ekle({ d: 1e9, kal: 1, f: (q, dt) => { if (G.gorev !== 'g05' || !G.cine) return true; if (s.sk || !iz) return; if (R() < dt * 9 * iz) fx.bolt(V(hg.x + vr(.15), hg.y + vr(.1), hg.z + vr(.15)), V(uc.x + vr(1.5), uc.y + vr(1.5), uc.z + vr(1.5)), { w: .012 + .012 * iz, k: 1.6 + 1.6 * iz, c: IZ, seg: 46, jag: .012, life: .5 }); if (R() < dt * 14) { const p = ara(R() * .5); fx.p(3, p.x + vr(.2), p.y + vr(.2), p.z + vr(.2), 0, .2, 0, 1, .05, .012, .2, 0, IZ); } if (iz > 1 && R() < dt * 5) fx.glow(ara(.92 + R() * .08), 3 + R() * 3, IZ, .5, .5); } });
        const CEK = [{ p: [V(hr.x - 3.0, 1.75, hr.z - 3.4), V(hr.x - 2.5, 1.85, hr.z - 3.0)], l: ara(.1), fov: [42, 38], ap: 0 }, { p: [V(hr.x - 2.6, 2.2, hr.z - 3.0), V(hr.x - 2.0, 2.6, hr.z - 2.2)], l: ara(.5), fov: [56, 52], ap: 0 }];   // yalnız iz ve gök: Thor'un miğferi alt köşeden kadraja girmesin
        const K2 = s.sahne({ kisi: { Loki: a2 }, nesne: { iz: () => CEK[ck] },
          on: { 'iz#0': () => { iz = 1; ck = 0; a2.look = ara(.08); h.bak = ara(.08); if (!s.sk) G.audio.play('tick', hg, .8); }, 'iz#1': () => { h.bak = gok; },
            'iz#2': () => { iz = 2; ck = 1; a2.look = ara(.4); h.bak = ara(.4); if (!s.sk) { G.audio.play('rise', hg, .6); fx.burst(hg, 2.2, IZ, .6, .7); } }, 'iz#4': () => { a2.look = V(h.pos.x, 1.7, h.pos.z); }, 'iz#5': () => { h.bak = gok; } } });
        K2.ses = { Heimdall: () => gok.clone() }; K2.cesit = 1; yield* s.oyna('g05', 'iz', K2); s.bit(K2); iz = 1; uzak(G);
        // harita döner, kamera geri çekilir; görev tamamlanır
        a2.look = hg; h.bak = hg; s.shot({ p: [V(hr.x + 1.2, 2.2, hr.z - 9), V(hr.x + 3.4, 5.5, hr.z - 15)], l: [hg, V(hr.x, 3, hr.z)], fov: [42, 50], d: 6, ease: 'lin', ap: 0 }); yield 1.6;
        yield* gTamam(G, s, 'g05'); if (tk) tk.d = 0; St.harita.goster(false);
        // Bifröst iner; Thor ve Loki ışığın içinde yükselir
        { const BP = V(hr.x - .6, 0, hr.z - 6.2); h.pos.copy(BP); h.yaw = PI; a2.at(BP.x + 1.5, BP.z + .5, PI, PO.dur); a2.v = 0; yield* bifrost(G, s, undefined, { kim: [a2], tunel: false, inis: false, p: BP, yaw: PI, bekle: 1.4 }); } }
      G.fd = 1; St.harita.goster(false); h.bak = null; a2.look = null; s.cut(false, 0); G.fade(1, 9); G.fd = 1; }
  } finally {
    for (const d of D) d.sil?.(); if (e && !e.free) e.kill?.(); h.cineF = null; G.cdE?.sisle(0); G.world.w.set?.harita?.goster?.(false); telef(G);
  }
}

// ================================================================= YAN GÖREV 2 — Loki'nin Borcu
// Eski meclisin çemberindeki üç mühür: Loki sırayla birini yakar, Thor ışığı sönmeden ona vurur (sıra ve zaman). `anlasma` çözülürken
// söylenir; üçü de çözülünce Loki eski anlaşmayı bozar (`gorev_sonu`).
function* y2(G, s, Y) {
  const h = G.hero, fx = G.fx, St = G.world.w.set, N = St.N, c = N.yan2, EM = St.eskiMuhur || [], L = yoldas(G, 'loki'), a = L.a, E = [], W = [], SIRA = [2, 0, 1], PEN = 5.2;
  const goal = G.goal; let bitti = false;
  try {
    // ---- `giris` (sözsüz): Loki eski meclisin izlerini bulur
    s.again = false; s.cut(true); if (!s.sk) G.ui.chapter('Yan Görev', "Loki'nin Borcu", 'Cadıların Gölge Boyutu');
    h.pos.set(c.x + 3.4, 0, c.z - 8.6); h.yaw = yon(h.pos, c); h.gr = true; h.cc = 'look'; h.bak = V(c.x, .4, c.z); a.at(c.x - .8, c.z - 3.2, yon(V(c.x - .8, 0, c.z - 3.2), c), PO.diz); a.v = 0; a.look = V(c.x, .1, c.z);
    s.shot({ p: [V(c.x + 9, 5.5, c.z - 13), V(c.x + 5, 2.4, c.z - 9)], l: [V(c.x, .6, c.z), V(c.x - .6, .9, c.z - 2.6)], fov: [52, 42], d: 6, ease: 'lin' });
    yield run(2.2, (t, dt) => { EM.forEach((m, i) => m.yak?.(S(t * 5 + i * 2.1) > .3)); if (R() < dt * 8) fx.glow(V(c.x + vr(4), .15, c.z + vr(4)), .6, MOR, .8, .7); });
    // eski meclisin cadıları (artık başka bir efendiye hizmet ediyorlar) mühürlerinin başında belirir; Loki onları olduğu yere bağlar
    for (const p of N.eskiMuhur) { const d = V(p.x - c.x, 0, p.z - c.z).normalize(); try { const e = G.spawnCadi('cadi_b', p.x + d.x * 2.7, p.z + d.z * 2.7, { ad: 'Eski Meclis Cadısı' }); e.noAtk = true; e.yaw = yon(e.pos, c); W.push(e); } catch (er) { console.error(er); } }
    a.set(PO.dur, 1); a.look = V(N.eskiMuhur[SIRA[0]].x, 1.5, N.eskiMuhur[SIRA[0]].z); h.bak = V(N.eskiMuhur[SIRA[0]].x, 1.5, N.eskiMuhur[SIRA[0]].z); yield 1.7;
    s.shot({ p: [V(c.x + 1.5, 1.7, c.z - 9.5), V(c.x + .8, 1.9, c.z - 8.2)], l: V(c.x - .5, 1.5, c.z + 2), fov: [50, 46], d: 3.4 }); a.jest?.oyna('elKaldir', { d: 2, sag: true });
    yield run(1.5, (t, dt) => { for (const e of W) if (R() < dt * 5) akis(G, a, e.aim(V()), .8); });
    // Loki sırayı gösterir
    for (const i of SIRA) { EM.forEach((m, j) => m.yak?.(j === i)); if (!s.sk) { G.audio.play('hex', N.eskiMuhur[i], .7); akis(G, a, V(N.eskiMuhur[i].x, 1.2, N.eskiMuhur[i].z)); } yield .75; }
    EM.forEach(m => m.yak?.(false)); a.look = null; h.bak = null; L.dur(V(c.x, 0, c.z), yon(c, N.eskiMuhur[SIRA[0]])); s.cut(false, .8);
    const tut = () => { for (const e of W) if (!e.dead && !e.free) { e.noAtk = true; e.untouch = true; if (!(e.bagT > 2)) e.bagla?.(1e4); } }, sal = i => { const e = W[i]; if (!e || e.dead || e.free) return; const q = e.aim(V()); fx.smoke(V(e.pos.x, 1, e.pos.z), 10, 2.4, [.16, .09, .24], { size: 1.8, life: 1.4 }); fx.burst(q, 2, MOR, .4, .8); G.audio.play('vanish', q, .8); e.kill(); G.foes = G.foes.filter(f => f !== e); }; tut();
    // ---- çözme: Loki'nin yaktığı mühre, ışığı sönmeden vur
    for (let i = 0; i < 3; i++) { const p = N.eskiMuhur[i], e = hedefKoy(G, p, { hp: 46, rad: 1.9, y: 1.1, ad: 'Eski Mühür', kapali: true, isilti: 1.6, sessiz: true, bar: false }); e.no = i; E.push(e); }
    let k = 0, t = PEN, sz = false, top = 0, yz = ''; s.obj("Loki'nin Borcu", 'Loki bir mührü yakar: ışığı sönmeden ona vur'); s.ipucu('Loki\'nin yaktığı mühre, ışığı sönmeden vur', 8);
    const kalan = () => SIRA.filter(i => E[i].hp > 0), yak = () => { const K = kalan(), i = K[k % K.length]; EM.forEach((m, j) => m.yak?.(j === i || E[j].hp <= 0)); for (const e of E) e.ac(e.no === i && e.hp > 0); a.yaw = yon(a.pos, N.eskiMuhur[i]); L.buyu(V(N.eskiMuhur[i].x, 1.2, N.eskiMuhur[i].z), 'ac', { r: .95, sure: 1.3 }); return i; };
    let su = yak();
    yield dt => { top += dt; tut(); const K = kalan(); if (!K.length) return true;
      if (E[su].hp <= 0) { sal(su); fx.burst(V(N.eskiMuhur[su].x, 1.2, N.eskiMuhur[su].z), 2.4, MAGE, .5, .9); G.audio.play('ok', null, .9); if (!sz) { sz = true; soz(G, s, 'y2', 'anlasma'); } if (!kalan().length) return true; t = PEN; su = yak(); }
      else if ((t -= dt) < 0 || top > 150) { if (top > 150) { E[su].hp = 0; return false; } k++; t = PEN; su = yak(); }
      G.goal = uz(h.pos, N.eskiMuhur[su]) > 5 ? N.eskiMuhur[su] : null; const y = `Çözülen mühür: ${3 - kalan().length} / 3`; if (y !== yz) { yz = y; s.obj("Loki'nin Borcu", y); } return false; };
    for (const e of E) e.sil(); E.length = 0; for (let i = 0; i < W.length; i++) sal(i); EM.forEach(m => m.yak?.(true)); G.goal = null; if (!sz) soz(G, s, 'y2', 'anlasma');
    // Loki anlaşmanın bağını çözerken konuşma sürer
    { let z = 0, bt = 0; s.obj("Loki'nin Borcu", 'Loki eski anlaşmanın bağını çözüyor'); a.yaw = yon(a.pos, V(c.x, 0, c.z + 1));
      yield dt => { bt += dt; if ((z -= dt) < 0) { z = 1.7; L.buyu(V(c.x + vr(.6), .4, c.z + 1.2 + vr(.6)), 'ac'); } const uzak = uz(h.pos, c) > 11; G.goal = uzak ? c : null; return bt > 2 && (!s.sub.length && s.st <= 0 || bt > 60) && (!uzak || bt > 90); }; G.goal = null; }
    // ---- `gorev_sonu`: Loki eski anlaşmayı bozar; büyülü bağlardan biri kopar
    s.obj(); s.again = false; s.cut(true); const TP = V(c.x + 2.3, 0, c.z - 3.6), LP = V(c.x - .3, 0, c.z - 2.2), go = V(c.x, 26, c.z + 4);
    h.pos.copy(TP); h.yaw = yon(TP, c); h.gr = true; h.cc = 'look'; h.bak = V(c.x, 1, c.z); a.at(LP.x, LP.z, yon(LP, V(c.x, 0, c.z + 2)), PO.dur3); a.v = 0; a.look = V(c.x, 2.4, c.z + 2);
    s.shot({ p: [V(c.x + 6.5, 1.3, c.z - 9.5), V(c.x + 5, 2.2, c.z - 7.5)], l: [V(c.x, 2.4, c.z), V(c.x, 5, c.z + 2)], fov: [50, 56], d: 5, ease: 'lin' });
    yield run(1.8, (t, dt) => { if (R() < dt * 12) akis(G, a, V(c.x + vr(1), 1 + R() * 3, c.z + 1 + vr(1))); if (R() < dt * 10) fx.bolt(V(c.x + vr(.5), .2, c.z + vr(.5)), go, { w: .1, k: 6, c: MOR, seg: 44, jag: .05, life: .3 }); });
    EM.forEach(m => m.kir?.()); if (!s.sk) { fx.bolt(V(c.x, .2, c.z), go, { w: .3, k: 10, c: MOR, seg: 56, jag: .12, br: 3, life: .7 }); fx.shock(V(c.x, 1, c.z), 1.6); fx.burst(V(c.x, 1.4, c.z), 6, MOR, .7, 1.1); G.audio.play('boomBig', c, .8); G.cam.shake(.7); G.eng.G.uWhite.value.set(.7, .5, 1, .5); } yield 2.4;
    a.set(PO.dur, .8); a.yaw = yon(LP, TP); a.look = V(TP.x, 1.7, TP.z); h.bak = null; h.yaw = yon(TP, LP);
    { const K = s.sahne({ kisi: { Loki: a } }); yield* s.oyna('y2', 'gorev_sonu', K); s.bit(K); }
    EM.forEach(m => m.kir?.()); a.look = null; a.duy?.('notr'); L.izle(); s.cut(false, .8); bitti = true; yanBitti(G, 'y2');
  } finally { for (const e of E) e.sil(); for (const e of W) if (!e.dead && !e.free) { e.kill(); G.foes = G.foes.filter(f => f !== e); } if (!bitti) { EM.forEach(m => m.yak?.(false)); L.izle(); } s.obj(); h.bak = null; h.duygu = null; G.goal = goal; }
}
yanKaydet('y2', y2);
