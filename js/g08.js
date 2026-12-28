// GÖREV 8 — Asgard Kuşatması: Thor ve Loki Bifröst'ten kuşatılmış Asgard'a döner. Tyr askerleri yönetir, Heimdall kulededir.
// Üç sokak cephesi (savunma hattı göstergesi; saldıranların yarısı hatta yürür), sol kanatta Loki'nin yön değiştirme büyüsü, iki Sentinel komutanı,
// Bifröst kulesi, cadıların üç mührü, Büyük Sentinel Komutanı; gorev_sonu savaş alanında, gorev_sonu_harita gözlem salonunda (karanlık bölge).
// Aşamalar (s.as): 1 açılış · 2 güney sokağı · 3 sol kanat · 3.5 saray yolu (hedef 1) · 4 komutanlar · 5 kule · 6-8 mühürler · 9 büyük komutan
import * as T from 'three';
import { V, S, C, R, vr, cl, PI, PO, run, compile, ALTIN, EMB, temizle, isikMat, karsi, dovus, pesinden } from './kit.js';
import { hedefKoy } from './hedef.js'; import { ozelDusman } from './foes.js'; import { askerKoy } from './asker.js'; import { cadiGerek } from './cadi.js';
import { satirlar, sesi, sure } from './diyalog.js';
import { gBasla, gKart, gTamam, hedefler, bekle, yoldas, soz, adla, kesifKoy, havuz, bifrost, telef, uzak } from './gortak.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), MOR = [.62, .16, 1.5], sustu = s => !s.sub.length && s.st <= 0, yum = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); }, sar = a => Math.atan2(S(a), C(a));
const AD = { muhafiz: 'Cadı Muhafızı', cadi_b: 'Cadı', cadi_k: 'Örücü Cadı', cadi_c: 'Çağırıcı Cadı' }, SIRA = [2, 1, 0];

// ================================================================= DÖVÜŞ EKLERİ (MEKANIK-API'ye bakan ince katman)
// hedef: kırılacak görev hedefi (cadı mührü) = hedef.js'in Hedef'i + kilitliyken görünen büyü kafesi
const KAFES = 'float n=gn(vec2(vU.x*26.+uTime*1.7,vU.y*5.-uTime*.6));gl_FragColor=vec4(uC*(.22+1.5*n*n)*(.45+1.3*pow(max(1.-vF,0.),2.))*uK,1.);';
function hedef(G, p, o = {}) {
  const rad = o.rad || 1.7, m = isikMat(G, KAFES, 'uniform vec3 uC;'); m.uniforms.uC = { value: new T.Vector3(...(o.c || EMB)) };
  const g = new T.Group(), hg = new T.TorusGeometry(rad * 1.5, .07, 6, 44), kat = x => { x.frustumCulled = false; x.renderOrder = 4; g.add(x); return x; };
  const Hl = [0, 1, 2].map(i => { const x = kat(new T.Mesh(hg, m)); x.rotation.set(i * 1.05, i * 2.1, 0); return x; }); g.position.set(p.x, rad * 1.6, p.z); G.eng.fx.add(g); let k = 0;
  const e = hedefKoy(G, { p: V(p.x, 0, p.z), r: rad, h: rad * 3, hp: o.hp || 500, ad: o.ad || 'Hedef', bar: true, kapali: !!o.kilitli, renk: o.c || EMB, sc: 160, halka: false,
    tik: (dt, q) => { Hl.forEach((x, i) => { x.rotation.x += dt * (.7 + i * .4); x.rotation.y += dt * (1.1 - i * .3); }); k += ((q.untouch ? 1 : .0) - k) * Math.min(1, dt * 3); m.uniforms.uK.value = k; g.visible = k > .01; },
    ol: () => { g.visible = false; } });
  const sil0 = e.sil.bind(e); e.sil = () => { G.eng.fx.remove(g); hg.dispose(); m.dispose(); sil0(); }; return e;
}
// adlı boss türleri (Sentinel Komutanı, Büyük Sentinel Komutanı)
const ozel = (G, tur, x, z, o) => ozelDusman(G, tur, x, z, o);
// Asgard askerleri: asker.js'in Birliği (safta durur, yaklaşan düşmana atılır, savrulur, yenisi gelir)
const birlikKur = (G, L, o) => { try { return askerKoy(G, L, o); } catch (e) { console.error('g08 asker', e); return null; } };
// Tyr / Heimdall: dost oyuncu
const dostKoy = (G, k, p, yaw, poz = PO.dur3, y = 0) => { if (!G.A2) return null; try { const q = V(p.x, 0, p.z); if (!y) G.world.collide(q, .6); return G.allies.add(k).at(q.x, q.z, yaw, poz, y); } catch (e) { console.error('g08 dost', k, e); return null; } };

// ================================================================= YOL BULUCU
// Güvertelerin dışı boşluktur (yüksek engeller): işaret oku iki nokta arasındaki düz çizgiyi değil, yürünebilir yolu gösterir.
// Haritanın engelleri 2 m'lik bir ızgaraya işlenir; rota(hero, hedef) → o an gösterilecek nokta; bos(p, r, ac) → p çevresinde doğma yeri.
function yolKur(G) {
  const R0 = G.world.def.R || 150, a = 2, n = Math.ceil(2 * R0 / a), dolu = new Uint8Array(n * n), ix = x => cl(Math.floor((x + R0) / a), 0, n - 1), mx = i => -R0 + (i + .5) * a;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(mx(i), mx(j)) > R0 - 2) dolu[j * n + i] = 1;
  for (const c of G.world.cols || []) { if ((c.h ?? 9) < .8) continue; const r = c.r + .6; for (let j = ix(c.z - r); j <= ix(c.z + r); j++) for (let i = ix(c.x - r); i <= ix(c.x + r); i++) if (Math.hypot(mx(i) - c.x, mx(j) - c.z) < r) dolu[j * n + i] = 1; }
  const bos = (i, j) => i >= 0 && j >= 0 && i < n && j < n && !dolu[j * n + i];
  const yakin = (x, z, m = 7) => { const i0 = ix(x), j0 = ix(z); if (bos(i0, j0)) return [i0, j0]; for (let r = 1; r <= m; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) if ((Math.abs(i - i0) === r || Math.abs(j - j0) === r) && bos(i, j)) return [i, j]; return null; };
  const gor = (ax, az, bx, bz) => { const m = Math.ceil(Math.hypot(bx - ax, bz - az) / (a * .45)); for (let k = 1; k < m; k++) { const t = k / m; if (!bos(ix(ax + (bx - ax) * t), ix(az + (bz - az) * t))) return false; } return true; };
  const KOM = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
  const bul = (p, q) => {
    const s = yakin(p.x, p.z), e = yakin(q.x, q.z); if (!s || !e) return null; const g = new Float32Array(n * n).fill(1e9), on = new Int32Array(n * n).fill(-1), kap = new Uint8Array(n * n), A = [], si = s[1] * n + s[0], ei = e[1] * n + e[0]; g[si] = 0; A.push([0, si]);
    while (A.length) { let m = 0; for (let k = 1; k < A.length; k++) if (A[k][0] < A[m][0]) m = k; const cur = A[m][1]; A[m] = A[A.length - 1]; A.pop(); if (cur === ei) break; if (kap[cur]) continue; kap[cur] = 1; const ci = cur % n, cj = (cur / n) | 0;
      for (const [di, dj, w] of KOM) { const i = ci + di, j = cj + dj; if (!bos(i, j) || di && dj && (!bos(ci + di, cj) || !bos(ci, cj + dj))) continue; const k = j * n + i, ng = g[cur] + w; if (ng < g[k]) { g[k] = ng; on[k] = cur; A.push([ng + Math.hypot(i - e[0], j - e[1]), k]); } } }
    if (ei !== si && on[ei] < 0) return null; const P = []; for (let k = ei; k >= 0; k = on[k]) { P.push([mx(k % n), mx((k / n) | 0)]); if (k === si) break; } return P.reverse();
  };
  let P = null, hd = null, zt = -1; const cikti = V();
  return {
    rota(hp, q) { if (hd !== q || G.time > zt) { hd = q; zt = G.time + 2.5; P = gor(hp.x, hp.z, q.x, q.z) ? null : bul(hp, q); } if (!P || gor(hp.x, hp.z, q.x, q.z)) return q; const o = bos(ix(hp.x), ix(hp.z)) ? [hp.x, hp.z] : P[0]; let k = Math.min(1, P.length - 1); for (let i = P.length - 1; i > k; i--) if (gor(o[0], o[1], P[i][0], P[i][1])) { k = i; break; }
      while (k < P.length - 1 && Math.hypot(P[k][0] - hp.x, P[k][1] - hp.z) < 4) k++; /* engelin dibinde sıkışana da en az dört metre ötede bir nokta gösterilir */ return cikti.set(P[k][0], 0, P[k][1]); },
    bos(p, r, ac) { for (let k = 0; k < 10; k++) { const an = ac + k * .7, rr = r * (1 - .06 * k), x = p.x + S(an) * rr, z = p.z + C(an) * rr, i = ix(x), j = ix(z); if (bos(i, j) && bos(i + 1, j) && bos(i - 1, j) && bos(i, j + 1) && bos(i, j - 1)) return V(x, 0, z); } const y = yakin(p.x + S(ac) * r, p.z + C(ac) * r, 12); return y ? V(mx(y[0]), 0, mx(y[1])) : V(p.x, 0, p.z); }
  };
}

// ================================================================= GÖREV 8
export function* g08(G, s) {
  const h = G.hero, fx = G.fx, H = hedefler(G, s, 'g08'), NS = [], O = { tyr: null, heim: null }; let E = null, L = null, etiket = null, geriAl = null, bir = null, hat = null, YS = null;
  const lb = () => document.querySelector('#crust label');
  try {
    // aşama kaydı: çatı, kayıttan okurken aşamayı tam sayıya yuvarlar (3.5 → 3; sayfa yenilenince saray yolu baştan savunulurdu). Bu yüzden aşama 100 + 2·aşama olarak yazılır;
    // 100'den küçük değerler (eski kayıtlar, sınama araçlarının elle verdiği aşamalar) olduğu gibi okunur
    const asYaz = k => s.as(100 + Math.round(k * 2)), asOku = v => v >= 100 ? (v - 100) / 2 : v || 0;
    const a = asOku(yield* gBasla(G, s, 'g08', { kart: false })); E = G.world.w.ek; const N = E.N, c0 = N.sokak[0], c1 = N.sokak[1], c2 = N.sokak[2], MH = N.muhur, ku = N.kuleUst, hm = N.harita, sy = N.salonYer;
    yield* cadiGerek(G, ['muhafiz', 'cadi_b', 'cadi_k', 'cadi_c'], 12);
    YS = G.world.w.yasam || null; for (const q of YS?.suru || []) if (q.m) q.m.visible = false;   // kuşatmada otlayan hayvanlar ortada yok (sahne çekimlerinde safın önünde keçi otluyordu); finally geri getirir
    E.isit?.(true); yield* compile(G); E.isit?.(false);          // Asgard eklerinin gölgelendiricileri kara ekranın ardında derlenir
    const kirik = cl(a - 5, 0, 3); let kK = a >= 9 ? .2 : 1 - .15 * kirik, kT = kK; E.kusatma(kK); E.muhur.forEach((m, i) => m.goster(a >= 5 && a < 9 && SIRA.indexOf(i) >= kirik));
    const gem = i => E.gemiler?.yer ? E.gemiler.yer(i) : V([-95, 72, 24, -48][i] ?? 0, 80, [70, -58, 176, -128][i] ?? 0);
    L = yoldas(G, 'loki'); const Yl = yolKur(G), rota = p => Yl.rota(h.pos, p);
    { const p1 = V(c0.x + 9, 0, c0.z - 9), p2 = V(MH[1].x + 7, 0, MH[1].z + 3); G.world.collide(p1, 1); G.world.collide(p2, 1); kesifKoy(G, 'odin_2', p1); kesifKoy(G, 'buyu_3', p2); }
    // ---- dostlar: Tyr ve askerler sokak başlarında, Heimdall kulenin tepesinde
    const tyrYer = k => k >= 3 && k < 8 ? [V(c2.x + 5.4, 0, c2.z - 4), 0] : [V(c0.x + 5.4, 0, c0.z + 3.4), PI]; let tyH = tyrYer(a);   // Tyr askerlerle birlikte cepheden cepheye geçer
    // Heimdall kulenin seyir balkonunda durur (kapı yönünde, korkuluğun önünde). Tepedeki merceğin içinde durursa ışığın içinde kaybolur; mercek onun bakışını şehre indirir
    const kd = V(N.kule.x - ku.x, 0, N.kule.z - ku.z).normalize(), ky = V(kd.z, 0, -kd.x), hb = V(ku.x + kd.x * 4.4, 26.84, ku.z + kd.z * 4.4);
    const kuleCek = o => ({ p: [V(hb.x + kd.x * 6.5 + ky.x * 3.4, hb.y + 2.3, hb.z + kd.z * 6.5 + ky.z * 3.4), V(hb.x + kd.x * 4.8 + ky.x * 2.4, hb.y + 1.9, hb.z + kd.z * 4.8 + ky.z * 2.4)], l: V(hb.x, hb.y + 1.5, hb.z), fov: [44, 38], d: 4.5, ap: .3, ...o });
    O.tyr = dostKoy(G, 'tyr', tyH[0], tyH[1], PO.dur2); O.heim = dostKoy(G, 'heimdall', hb, Math.atan2(kd.x, kd.z), PO.dur3, hb.y);
    if (G.A2) bir = birlikKur(G, [{ x: c0.x, z: c0.z, n: 5, yaw: PI }, { x: c1.x, z: c1.z, n: 3, yaw: 0 }, { x: c2.x, z: c2.z, n: 4, yaw: 0 }], { r: 9, dmg: 8 });
    const sag = q => q && G.allies.l.includes(q);
    // ---- her karede: Loki'nin, askerlerin, Tyr'ın ve Heimdall'ın yardımı; savunma hattı; kuşatma göğünün yavaş değişimi
    let lt = 10, ht = 16, st = 18, savun = null, sal = 0, geri = false, uy = .5; const gor = new Set(), GS = V();
    const canli = (p, r) => G.foes.filter(f => f.d?.sp && !f.dead && !f.free && !f.untouch && !f.cevrik && f.st !== 'drop' && f.st !== 'kalk' && uz(f.pos, p) < r).sort((x, y) => uz(x.pos, p) - uz(y.pos, p));
    const tik = dt => {
      if (kK !== kT) { kK += cl(kT - kK, -dt * .1, dt * .1); E.kusatma(kK); }
      if (G.cine || G.over) return;
      if (kK > .45 && R() < dt * .12) vurus();
      // Tyr yeni cepheye, oyuncunun görmediği bir anda geçer (iki yer de kameranın arkasındayken ya da çok uzaktayken)
      // (ölçü kameranın kendi yeridir: Thor ile kamera arasında kalan bir nokta "arkada" sayılmaz)
      if (sag(O.tyr) && uz(O.tyr.pos, tyH[0]) > 3) { const cy = G.cam.yaw, cp = G.cam.pos || h.pos, ark = p => (p.x - cp.x) * S(cy) + (p.z - cp.z) * C(cy) < -3 || uz(p, h.pos) > 80; if (ark(O.tyr.pos) && ark(tyH[0])) { O.tyr.v = 0; O.tyr.at(tyH[0].x, tyH[0].z, tyH[1], PO.dur2); O.tyr.look = null; } }
      // savunulan sokaktan uzaklaşan oyuncuya dönüş yolu gösterilir
      if (savun) { const d = uz(h.pos, savun); if (d > (geri ? 22 : 34)) { if (!geri) { geri = true; G.ui.toast('Savunma hattından uzaklaştın', 2.2); } const q = rota(savun); G.goal = GS.set(q.x, 2, q.z); } else if (geri) { geri = false; if (G.goal === GS) G.goal = null; } }
      if ((lt -= dt) < 0) { const e = canli(L.a.pos, 22).filter(f => !f.boss && f.st !== 'stun')[0]; lt = e && L.buyu(e, R() < .5 ? 'sasirt' : 'bagla') ? 17 + R() * 6 : 2; }
      if ((st -= dt) < 0) { const ty = O.tyr; if (!sag(ty) || uz(ty.pos, h.pos) > 45 || h.hp > h.maxHp * .55 || h.st === 'dead') st = 2; else { st = 26; h.heal(30); h.shHp = 100; G.ui.toast('Tyr hattı tutuyor', 1.8); fx.bolt(V(ty.pos.x, 1.4, ty.pos.z), V(h.pos.x, h.pos.y + 1.1, h.pos.z), { w: .05, k: 4, c: ALTIN, seg: 32, jag: .05, br: 0, life: .8 }); fx.ring(V(h.pos.x, .1, h.pos.z), 4, ALTIN, 1); G.audio.play('ready'); ty.set(PO.selam, .4); G.after(1.6, () => { if (sag(ty)) ty.set(PO.dur2, .8); }); } }
      if ((ht -= dt) < 0) { const e = sag(O.heim) && O.heim.pos.y > 20 ? canli(h.pos, 30).filter(f => !f.boss && f.st !== 'stun')[0] : null; if (!e) ht = 3; else { ht = 21 + R() * 6; const q = e.aim(V()); fx.bolt(V(ku.x, ku.y + 1.6, ku.z), q, { w: .12, k: 7, c: ALTIN, seg: 60, jag: .015, br: 0, life: .6 }); fx.shock(q, .9); fx.ring(V(e.pos.x, .1, e.pos.z), 3 * (e.s || 1), ALTIN, .8); G.audio.play('gong', q, .6); e.stun?.(3.4); G.ui.toast('Heimdall\'ın bakışı', 1.6); } }
      // savunma hattı: inen her iki düşmandan biri Thor'a değil hatta yürür (e.hedefNesne); hattın canı göstergede
      if (hat && !hat.dead) { for (const f of gor) if (f.dead || f.free) gor.delete(f); for (const f of G.foes) if (f.d?.sp && !f.dead && !f.free && !f.boss && !f.cevrik && !gor.has(f)) { gor.add(f); if (sal++ % 2 === 0 && f.type !== 'avci') f.hedefNesne = hat; } }
      for (const f of G.foes) if (AD[f.type] && !f.adSabit && f.name !== AD[f.type]) adla(f, AD[f.type]);
    };
    const savunAc = (c, ad) => { savun = c; uy = .5; G.crust = 100; gor.clear(); hat?.sil();
      hat = hedefKoy(G, { p: V(c.x, 0, c.z), r: 2.6, h: 3, hp: 1500 / (G.mercy || 1), zor: false, ad: 'Savunma hattı', dost: true, gecir: true, vur: (d, kalan, t) => { const k = kalan / t.maxHp; G.crust = Math.max(1, 100 * k); if (k > 0 && k < uy) { uy = k < .25 ? -1 : .25; G.ui.toast(k < .25 ? 'Savunma hattı çökmek üzere' : 'Savunma hattı zorlanıyor', 2.2); } }, ol: () => { G.crust = 0; G.onCrust(); } }); G.crustYazi = ['Savunma hattı düştü', 'Sentineller sokağı aştı. Onları hattın uzağında karşıla; hatta yaklaşanı önce indir.']; const e = lb(); if (e) { etiket = etiket ?? e.textContent; e.textContent = 'Savunma hattı'; } G.ui.crust(true); H.say(ad); };
    const savunKapa = () => { savun = null; geri = false; if (G.goal === GS) G.goal = null; hat?.sil(); hat = null; G.ui.crust(false); const e = lb(); if (e && etiket !== null) e.textContent = etiket; H.say(''); };
    const cik = (k, p, r, ac, o = {}) => { const q = V(p.x + S(ac) * r, 0, p.z + C(ac) * r); G.world.collide(q, 2.4); return G.spawn(k, q.x, q.z, { hp: (o.hp || 1) * 1.45, del: o.del, s: o.s, ad: o.ad }); };
    // gemiler şehri döver: gökteki bir gemiden yangın yerlerinden birine kızıl ışın iner
    const isin = (i, q) => { fx.bolt(gem(i), q, { w: .22, k: 6, c: [3, .7, .2], seg: 48, jag: .012, br: 0, life: .45 }); fx.boom(q, .9); G.audio.play('boomBig', q, .25); };
    const vurus = () => { const Y = E.yangin || []; if (!Y.length) return; const y = Y[(R() * Y.length) | 0]; isin((R() * 4) | 0, V(y.p.x + vr(5), .4, y.p.z + vr(5))); };
    const savasFx = dt => { if (R() < dt * .5) vurus(); if (R() < dt * .8) { const q = V(c0.x + vr(26), 1, c0.z - 24 - R() * 18); fx.boom(q, .8); G.audio.play('boomBig', q, .3); } if (R() < dt * .5) G.sky?.flash?.(V(vr(1), .6, -1).normalize(), .7, [2.6, .7, .25]); };
    const yerles = (p, yaw = 0) => { h.pos.set(p.x, 0, p.z); G.world.collide(h.pos, .8); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.yaw = G.cam.yaw = yaw; L.isinla(V(h.pos.x + 1.8, 0, h.pos.z - 1.6), true); };
    // ara sahne açılırken hâlâ inmekte olan (dokunulmaz) düşmanlar ve kuzgunlar da kalkar; askerler (Birlik) ve görev hedefleri yerinde kalır
    const supur = haric => { const dus = f => f !== haric && (f.d?.sp || f.type === 'kuzgun'); for (const f of [...G.foes]) if (dus(f)) { try { f.kill?.(); } catch { } } G.foes = G.foes.filter(f => !dus(f)); sustur(); };
    // savas_sirasinda: an tek seferde değil, satırları savaşın uygun yerlerine dağıtılarak söylenir (sıra bozulmaz)
    const SS = satirlar('g08', 'savas_sirasinda').filter(l => !l.y), satir = (i, j) => { if (s.sk) return; for (const l of SS.slice(i, j + 1)) s.say(l.k, l.t, sure(G, l.k, sesi(l), l.d) + .15 + Math.min(l.b || 0, 1.2), l.vk ? sesi(l) : undefined, l.d, l.ad); };
    const sustur = () => { G.shots.clear(); G.pulses.clear(); G.tokens = 0; G.lock = null; };
    // etkisiz kalan komutan: gözü ve oymaları söner. Sentinel'in sersemleme hâli gözü her karede yeniden yazdığından (kızıl titreşim) güncellemesi sarılır;
    // yere çöküp durulunca (2,6 sn) tümüyle durur, gözünden kıvılcım da çıkmaz. Dönen işlev sarmayı kaldırır (Sentinel nesneleri havuzdan yeniden kullanılır)
    const sondur = e => { let t = 0; const u = e.mat?.userData.u; e.update = function (dt) { t += dt; if (t < 2.6 || this.pos.y > 0) Object.getPrototypeOf(this).update.call(this, dt); const k = Math.max(0, 1 - t / 1.2); this.ei = this.eiS = (this.eiS || 0) * k; if (u) { u.uEm.value *= k; u.uPatE.value = .1 + (u.uPatE.value - .1) * k; u.uHit.value.w = 0; } if (this.eyeL) this.eyeL.k *= k; }; return () => { delete e.update; }; };
    const kirKalan = haric => { for (const f of [...G.foes]) { if (f === haric || f.dead) continue; if (f.type === 'kuzgun') f.stun?.(1); else if (f.d?.sp && !f.untouch) { try { f.hit(f.hp + 1e5, f.aim(V()), { kind: 'l', poise: 999, dir: V(0, 0, 1) }); } catch { } } } };

    // ================= AÇILIŞ (acilis): gemilerle dolu gök, kulede Heimdall, sokakta Tyr ve askerler; Bifröst Thor'la Loki'yi indirir
    if (a < 1) {
      const pz = c0.z + 15; s.cut(true); s.music('m_kusatma');
      yield* bifrost(G, s, undefined, { kalkis: false, inis: false, p: V(c0.x - 1, 0, pz), yaw: PI, kim: [L.a] });   // gökkuşağı tüneli: eve dönüş
      h.show(false); L.a.vis = false;
      s.shot({ p: [V(c0.x - 14, 2.2, c0.z - 2), V(c0.x - 9, 3.8, c0.z + 9)], l: [gem(1), gem(3)], fov: [60, 52], d: 8, ease: 'lin', ap: 0 }); G.fade(0, .8);
      yield 1.6; gKart(G, s, 'g08'); { let b = 0; yield run(4.6, (t, dt) => { savasFx(dt); if (b < 2 && t > 1.1 + b * 2.1) isin(1, V(c0.x + 24 + 30 * b++, .4, c0.z - 62)); }); }   // rastgele ışınlar çoğu kez kadrajın dışına düşer: kadrajdaki gemiden iki ışın iner
      if (O.heim) { O.heim.look = gem(0); s.shot(kuleCek()); yield 3.4; O.heim.look = null; }
      s.shot({ p: [V(c0.x + 11.5, 1.7, c0.z + 3), V(c0.x + 10.8, 1.65, c0.z + 2.9)], l: V(c0.x, 1.4, c0.z - 1), fov: [46, 42], d: 4.5 }); O.tyr?.jest?.oyna('isaret', { d: 2.6, sag: true });   // Tyr ve saf yandan: Tyr solda, askerler sıra hâlinde, yüzleri savaşa (sağa) dönük
      { let b = 0; yield run(3.2, (t, dt) => { savasFx(dt); if (!b && t > 1) { b = 1; isin(3, V(c0.x - 24, .4, c0.z - 13)); } }); }   // safın ötesine bir ışın iner
      yield* bifrost(G, s, undefined, { kalkis: false, tunel: false, p: V(c0.x - 1, 0, pz), yaw: PI, kim: [L.a] });
      h.show(true); h.pos.set(c0.x - 1, 0, pz); h.yaw = PI; h.gr = true; h.cc = 'look'; L.a.vis = true; L.dur(V(c0.x + 1.2, 0, pz + .8), PI);
      const kisi = { Loki: L.a }; if (O.tyr) kisi.Tyr = O.tyr;
      const K = s.sahne({ kisi, genis: { p: [V(c0.x + 2.6, 1.3, pz + 5.5), V(c0.x + 2.1, 1.5, pz + 4.4)], l: [V(c0.x, 2.4, c0.z), V(c0.x, 4, c0.z - 12)], fov: [52, 47] },
        // Thor savaşın içinden Tyr'ın yanına varır; Tyr durmadan, omzunun üstünden konuşur
        on: { 'acilis#1': () => { if (O.tyr) { karsi(G, O.tyr, 2.7, 0); L.dur(V(h.pos.x - 2, 0, h.pos.z + .7), PI - .3); } } } });
      yield* s.oyna('g08', 'acilis', K); s.bit(K);
      if (O.tyr) { O.tyr.yaw = PI; O.tyr.look = null; } h.yaw = PI; L.izle(); s.cut(false, .9); asYaz(1);
    } else {
      yerles(a < 2 ? V(c0.x - 1, 0, c0.z + 6) : a < 3 ? V(c0.x, 0, c0.z + 8) : a < 3.5 ? V(c1.x, 0, c1.z + 6) : a < 5 ? V(c2.x, 0, c2.z + 4) : a < 6 ? N.kule : a < 9 ? V(MH[SIRA[a - 6]].x + 3, 0, MH[SIRA[a - 6]].z + 7) : V(c0.x - .6, 0, c0.z + 5), a < 3 || a >= 9 ? PI : 0);
      s.music('m_kusatma'); G.fade(0, 1);
    }
    let asm = asOku(s.as()) || 1;

    // ================= HEDEF 1 — sokakları savun: güney sokağı, sonra düşen sol kanat (savas_sirasinda, loki_buyu)
    if (asm < 2) {
      H.ac(0); savunAc(c0, 'Güney sokağı');
      yield* s.wave(['tepe', 'tepe', 'kuz', 'kuz', 'siper', 'tepe', 'kuz', 'havan', 'kuz', 'bicer'], { max: 4, tok: 3, hp: 1.6, mus: false, yer: [c0.x, c0.z - 17, 12], her: tik });
      savunKapa(); G.drop(h.pos.clone().add(V(0, 3, 3)), 6); asYaz(2);
    }
    if (asm < 3) {
      H.ac(0); satir(0, 1);                                     // Tyr: "Sol kanat düşüyor!" — Thor koşarken yanıtlar
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, c1) < 16; }, { isaret: () => rota(c1) });
      savunAc(c1, 'Sol kanat'); let at = false;                 // dövüşün ortasında Loki sızlanır, Thor terslenir
      yield* s.wave(['bicer', 'tepe', 'kuz', 'kuz', 'avci', 'siper', 'kuz', 'uyar'], { max: 4, tok: 3, hp: 1.6, mus: false, yer: [c1.x, c1.z + 12, 12], her: (dt, t) => { tik(dt); if (!at && t > 9 && sustu(s)) { at = true; satir(2, 4); } } });
      if (!at) satir(2, 4);
      yield* bekle(G, s, dt => { tik(dt); return sustu(s); });
      // loki_buyu: büyük bir Sentinel iner; Loki onu kendi tarafına saldırtır
      const dp = V(c1.x, 0, c1.z + 15), yeni = () => cik('tac', dp, 2, R() * 6, { hp: .7, s: 1.12, ad: 'Yıkıcı Sentinel' }); let dev = yeni(), cv = false, ct = 0, ov = 0; const yan = [cik('tepe', dp, 9, 1.2, { del: .6 }), cik('tepe', dp, 9, -1.2, { del: 1 })];
      yield* bekle(G, s, dt => {
        tik(dt); ct += dt; if (!cv && dev.dead) dev = yeni();
        // Thor'un övgüsü büyünün sonucuna gelir: çevrilen Sentinel kendi tarafına ilk darbesini savururken (en geç üç saniye sonra)
        if (cv && ov >= 0 && ((ov += dt) > 3 || dev.dead || dev.st === 'atk')) { ov = -1; soz(G, s, 'g08', 'loki_buyu'); }
        if (!cv && (ct > 45 || dev.st !== 'drop' && !dev.untouch && dev.pos.y < 1)) { const d = V(h.pos.x - dev.pos.x, 0, h.pos.z - dev.pos.z).normalize(), r = dev.rad + 4.5; L.isinla(V(dev.pos.x + d.x * r + d.z * 2.5, 0, dev.pos.z + d.z * r - d.x * 2.5)); if ((typeof dev.cevir === 'function' ? L.buyu(dev, 'ac', { renk: 'cevir' }) && dev.cevir(12) : L.buyu(dev, 'cevir')) || ct > 45) { cv = true; lt = 12; G.slow?.(.4, 1); G.cam.shake(.3); G.ui.toast('Loki, Sentinel\'in yönünü değiştirdi', 2.6); } }
        return cv && ov < 0 && dev.dead && yan.every(e => e.dead) && !canli(h.pos, 60).length || ct > 150 && ov < 0;
      }, {});
      savunKapa(); G.drop(h.pos.clone().add(V(0, 3, 3)), 6); asYaz(3);
    }
    if (asm < 3.5) {                                             // üçüncü cephe: saray yolu
      H.ac(0); tyH = tyrYer(3);
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, c2) < 16; }, { isaret: () => rota(c2) });
      savunAc(c2, 'Saray yolu');
      yield* s.wave(['tepe', 'kuz', 'siper', 'kuz', 'tepe', 'bicer', 'kuz', 'havan'], { max: 4, tok: 3, hp: 1.6, mus: false, yer: [c2.x, c2.z + 12, 12], her: tik });
      savunKapa(); G.drop(h.pos.clone().add(V(0, 3, 3)), 6); H.tamam(0); asYaz(3.5);
    }

    // ================= HEDEF 2 — Sentinel komutanları: saray yolunda iki komutan, her biri kendi birliğiyle
    if (asm < 4) {
      H.ac(1); yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, c2) < 18; }, { isaret: () => rota(c2) });
      for (let n = 0; n < 2; n++) {
        H.say(`${n} / 2`); const q = V(c2.x + (n ? -4 : 4), 0, c2.z + 12); G.world.collide(q, 3); ozel(G, 'komutan', q.x, q.z, { hp: n ? 2.2 : 1.9, bar: true });
        yield* s.wave(n ? ['bicer', 'muhafiz', 'muhafiz', 'cadi_b', 'siper', 'kuz', 'kuz'] : ['muhafiz', 'muhafiz', 'tepe', 'kuz', 'kuz', 'havan'], { max: 3, tok: 2, hp: 1.4, mus: n ? 'm_boss' : 'm_savas', yer: [c2.x, c2.z + 6, 13], her: tik });
        G.ui.boss(null); H.say(`${n + 1} / 2`); G.drop(h.pos.clone().add(V(0, 3, 3)), 6);
      }
      H.tamam(1); s.music('m_kusatma'); asYaz(4);
    }

    // ================= HEDEF 3 — Bifröst kulesi: Heimdall'ın bakışı cadıların sokaklara kazıdığı mühürleri açığa çıkarır
    if (asm < 5) {
      H.ac(2); tyH = tyrYer(4); let kz = false, kt = 0;
      if (!sag(O.tyr) || uz(O.tyr.pos, h.pos) > 30) uzak(G, ['Tyr']);   // Tyr bu cepheye henüz varmadıysa bağlantıdan konuşur
      havuz(G, s, ['Thor', 'Tyr', 'Loki']).next();          // sakin an: komutanlar düştü, kuleye yürürken bir atışma (beklemeden, yürürken söylenir)
      const kS = Math.max(24, s.sub.reduce((t, x) => t + (x?.[2] || 0), Math.max(0, s.st)) + 4);   // kapıdaki bekleyişin üst sınırı: sıradaki sözlerin süresi (atışma yarıda kesilmez, bekleyiş de sonsuz olmaz)
      yield* bekle(G, s, dt => { tik(dt); kt += dt; if (!kz && (kt > 3 && sustu(s) || uz(h.pos, N.kule) < 15)) { kz = true; for (let j = 0; j < 4; j++) G.spawnDrone(N.kule.x + vr(18), 15 + R() * 6, N.kule.z - 8 + vr(10), .5 + j * .4); } return kz && uz(h.pos, N.kule) < 6 && (sustu(s) || kt > kS); }, { isaret: () => rota(N.kule) }); uzak(G);
      const ty = Math.atan2(ku.x - N.kule.x, ku.z - N.kule.z), f = V(S(ty), 0, C(ty)), r = V(f.z, 0, -f.x), m = MH[2], ust = V(m.x, 5, m.z);
      s.again = false; s.cut(true); kirKalan(null); h.show(true); h.pos.set(N.kule.x, 0, N.kule.z); h.yaw = ty; h.gr = true; h.cc = 'look'; h.bak = V(ku.x, ku.y, ku.z); L.dur(V(N.kule.x + r.x * 2 - f.x, 0, N.kule.z + r.z * 2 - f.z), ty); L.a.look = V(ku.x, ku.y, ku.z);
      s.shot({ p: [V(N.kule.x - f.x * 7 + r.x * 3, 1.1, N.kule.z - f.z * 7 + r.z * 3), V(N.kule.x - f.x * 5.5 + r.x * 2.4, 1.3, N.kule.z - f.z * 5.5 + r.z * 2.4)], l: [V(ku.x, 14, ku.z), V(ku.x, ku.y, ku.z)], fov: [52, 44], d: 4.5, ap: 0 });
      yield 3.4;
      if (O.heim) { O.heim.yaw = Math.atan2(m.x - hb.x, m.z - hb.z); O.heim.look = ust.clone(); s.shot(kuleCek({ fov: [40, 36], d: 3.5 })); O.heim.jest?.oyna('isaret', { d: 2.4, sag: true }); yield 2.4; }
      // altın bakış sokağa iner, mühürler yerden fışkırır
      s.shot({ p: [V(m.x + 8, 2, m.z - 9), V(m.x + 6, 3.2, m.z - 7)], l: V(m.x, 3, m.z), fov: [50, 44], d: 4.5 });
      if (!s.sk) { fx.bolt(V(ku.x, ku.y + 1.6, ku.z), ust, { w: .14, k: 8, c: ALTIN, seg: 60, jag: .015, br: 0, life: .9 }); G.audio.play('gong', null, .7); G.audio.play('rumble', null, .7); G.cam.shake(.5); }
      E.muhur.forEach(q => q.goster(true)); yield 3.4;
      s.shot({ p: [V(m.x + 4, 1.1, m.z - 5), V(m.x + 3.4, 1.2, m.z - 4.2)], l: [V(m.x, 6, m.z), gem(0)], fov: [56, 50], d: 3.6, ap: 0 }); if (!s.sk) { fx.bolt(V(m.x, 7, m.z), gem(0), { w: .2, k: 6, c: MOR, seg: 60, jag: .03, br: 0, life: 1.6 }); G.audio.play('hex', m, .8); }
      yield 2.8; h.bak = null; L.a.look = null; if (O.heim) O.heim.look = null; L.izle(); s.cut(false, .9); H.tamam(2); asYaz(5);
    }

    // ================= HEDEF 4 — cadıların mühürleri: bekçi cadı yenilince Loki büyüyü çözer, Thor mührü kırar; her kırılan mühürle gök açılır
    if (asm < 8) {
      H.ac(3); const n0 = cl((asOku(s.as()) || 5) - 5, 0, 3); if (n0) H.say(`${n0} / 3`);
      for (let n = n0; n < 3; n++) {
        const i = SIRA[n], p = MH[i], d = hedef(G, p, { hp: 520 + n * 60, ad: 'Cadı Mührü', c: MOR, kilitli: true, rad: 1.35 }), M = []; NS.push(d); let acik = false, coz = false, t = 0, bekci = null;
        yield* bekle(G, s, dt => {
          tik(dt); const u = uz(h.pos, p);
          if (!acik && u < 30) { acik = true; s.music('m_cadi'); bekci = cik('cadi_c', p, 5, 2.2, { hp: 1.6 }); bekci.adSabit = true; adla(bekci, 'Mühür Bekçisi'); M.push(bekci); ['muhafiz', 'muhafiz', 'muhafiz', ...(n ? ['cadi_b'] : []), ...(n > 1 ? ['tepe'] : [])].forEach((k, j) => M.push(cik(k, p, 7 + j, j * 1.3, { del: .3 + j * .3 }))); G.ui.toast('Mühür bekçisini yen: büyü çözülsün', 3); }
          if (acik && !coz && ((t += dt) > 120 || bekci.dead)) { coz = true; bekci.adSabit = false; const v = V(h.pos.x - p.x, 0, h.pos.z - p.z).normalize(); L.isinla(V(p.x + v.x * 5 + v.z * 2.5, 0, p.z + v.z * 5 - v.x * 2.5)); L.buyu(V(p.x, 3, p.z), 'ac'); d.ac(true); G.ui.boss(d, true); G.ui.toast('Loki mührün büyüsünü çözdü: kır', 2.6); }
          if (u < 13) G.goal = null; return d.dead;
        }, { isaret: () => uz(h.pos, p) >= 13 ? rota(p) : null });
        E.muhur[i].kir(); kT = 1 - .15 * (n + 1); G.ui.boss(null); G.cam.shake(.6); G.audio.play('boomBig', p); if (!G.cine) G.sky?.flash?.(V(0, 1, 0), 1, [1.6, .5, 3]);
        for (const e of M) if (!e.dead) e.stun?.(3.2); H.say(`${n + 1} / 3`); G.drop(V(p.x + 2, 3, p.z + 3), 5); d.sil(); s.music('m_kusatma'); if (n < 2) asYaz(6 + n);
      }
      H.tamam(3); asYaz(8);
    }

    // ================= HEDEF 5 — Büyük Sentinel Komutanı: güney kapısına iner; etkisiz kalınca birlikleri de söner
    let bk = null;
    if (asm < 9) {
      const bp = V(c0.x, 0, c0.z - 15); G.world.collide(bp, 4); H.ac(4); tyH = tyrYer(8);
      s.again = false; s.cut(true); kirKalan(null); sustur(); s.music('m_boss');
      if (sag(O.tyr)) { O.tyr.at(c0.x + 5.4, c0.z + 3.4, PI, PO.dur2); O.tyr.look = V(bp.x, 5, bp.z); }
      h.show(true); h.pos.set(c0.x - .8, 0, c0.z + 6); h.yaw = PI; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.bak = V(bp.x, 6, bp.z); L.dur(V(c0.x + 1.7, 0, c0.z + 6.8), PI); L.a.look = V(bp.x, 6, bp.z);
      bk = ozel(G, 'buyukKomutan', bp.x, bp.z, { bar: false, hp: 2.2 }); bk.hedef = bp.clone();
      s.shot({ p: [V(c0.x - 5, 1.2, c0.z + 11), V(c0.x - 4.2, 1.3, c0.z + 9.6)], l: [V(bp.x, 34, bp.z), V(bp.x, 5, bp.z)], fov: [56, 50], d: 2.6, ap: 0 }); if (!s.sk) { G.audio.play('horn', null, .8); G.audio.play('rumble', null, .7); }
      yield 2.7;
      s.shot({ p: [V(bp.x + 5, 1.0, bp.z + 12), V(bp.x + 3.6, 1.3, bp.z + 9.5)], l: () => bk.aim(V()), fov: [50, 44], d: 4 }); if (!s.sk) { G.cam.shake(.8); fx.shock(V(bp.x, 1, bp.z), 1.4); G.audio.play('boomBig', bp, .8); }
      yield 3;
      s.shot({ p: [V(h.pos.x + 1.2, 1.5, h.pos.z - 2.6), V(h.pos.x + 1, 1.55, h.pos.z - 2.1)], l: V(h.pos.x, 1.6, h.pos.z), fov: [34, 31], d: 3, ap: .6 }); h.duygu = 'azim';
      yield 1.8; h.duygu = null; h.bak = null; L.a.look = null; if (sag(O.tyr)) O.tyr.look = null; bk.hedef = null; L.izle(); s.cut(false, .8);
      const ek = L2 => L2.forEach((k, j) => k === 'kuz' ? G.spawnDrone(bk.pos.x + vr(14), 15 + R() * 6, bk.pos.z + vr(14), .3 * j) : cik(k, bk.pos, 10 + j * 2, j * 2.1 + R(), { del: .4 * j, hp: .85 }));
      yield* dovus(G, s, bk, { mus: 'm_boss', ob: 'Büyük Sentinel Komutanı', alt: 'Etkisiz hale getir', tok: 2,
        her: dt => { tik(dt); if (bk.hp < bk.maxHp * .28) bk.floor = .04; },
        can: [[.72, () => ek(['bicer', 'kuz', 'kuz'])], [.5, () => { const d = V(h.pos.x - bk.pos.x, 0, h.pos.z - bk.pos.z).normalize(); L.isinla(V(bk.pos.x + d.x * 8 + d.z * 3, 0, bk.pos.z + d.z * 8 - d.x * 3)); if (L.buyu(bk, 'bagla', 5)) G.ui.toast('Loki komutanı yerine bağladı', 2.2); }], [.4, () => ek(['siper', 'muhafiz', 'muhafiz'])]],
        bit: e => e.dead || e.hp <= e.maxHp * .055 });
      // etkisiz: diz çöker, oymaları söner; kalan birlikler yıkılır
      if (!bk.dead) { bk.floor = .04; bk.untouch = true; try { bk.rel?.(); } catch { } bk.stun(1e6); bk.sT = 1e9; geriAl = sondur(bk); }
      kirKalan(bk); G.lock = null; H.tamam(4); G.drop(h.pos.clone().add(V(0, 3, 3)), 8); asYaz(9);
    }

    // ================= SALDIRI DURUR — gorev_sonu savaş alanında: komutan diz çöker, gemiler çekilir, Heimdall kuleden iner; sonra gözlem salonu
    {
      // kayıttan dönüldüyse (aşama 9) etkisiz komutan güney kapısında diz çökmüş olarak yerine konur
      if (!bk && a >= 9) { try { const q = V(c0.x, 0, c0.z - 15); G.world.collide(q, 4); bk = ozel(G, 'buyukKomutan', q.x, q.z, { bar: false, hp: 2.2, giris: 'yok' }); bk.yaw = 0; bk.floor = .04; bk.untouch = true; bk.go('stun'); bk.sT = 1e9; geriAl = sondur(bk); } catch (e) { console.error('g08 komutan', e); bk = null; } }
      // komutan konuşma yerlerinden birinin dibinde yığıldıysa sahne kayar: dokuz metre kuzeye, o da olmuyorsa (komutan kuzeydeyse) meydanın doğusuna ya da batısına.
      // Ölçü: bütün duruş yerleri (Thor, Heimdall, Tyr, Loki'nin iki yeri, Heimdall'ın yürümeye başladığı yer) komutandan en az 7,5 metre, Thor'unki 10 metre uzakta olmalı
      const yon = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), MRK = [[-.6, 5], [-1.5, 8], [2.2, 7], [-6, .5], [-3.3, 5.6], [-2.4, 17]], ara = ([dx, dz]) => bk ? Math.min(...MRK.map(([x, z], i) => Math.hypot(c0.x + x + dx - bk.pos.x, c0.z + z + dz - bk.pos.z) - (i ? 0 : 2.5))) : 99;
      const KAY = [[0, 0], [0, 9], [10, 0], [-10, 0], [0, 18]], [kx, kz] = KAY.find(q => ara(q) >= 7.5) || KAY.reduce((p, q) => ara(q) > ara(p) ? q : p), yer = (x, z) => { const p = V(c0.x + x + kx, 0, c0.z + z + kz); G.world.collide(p, .6); return p; };
      const [PT, PH, PY, PL0, PL1, H0] = MRK.map(([x, z]) => yer(x, z)), bp = bk ? bk.pos : V(c0.x, 0, c0.z - 15), hd = sag(O.heim) ? O.heim : null, ty = sag(O.tyr) ? O.tyr : null;
      s.again = false; s.cut(true); supur(bk); s.music('m_gozlem'); G.ui.boss(null);
      h.show(true); h.pos.set(PT.x, 0, PT.z); h.yaw = yon(PT, bp); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.bak = bk ? bk.aim(V()) : null;
      L.dur(PL0, yon(PL0, bp)); L.a.look = null;
      if (ty) { ty.v = 0; ty.at(PY.x, PY.z, yon(PY, bp), PO.dur2); ty.look = null; }
      if (hd) { hd.v = 0; hd.at(H0.x, H0.z, yon(H0, PH), PO.dur, 0); hd.look = null; }
      // etkisiz kalan komutan: oymaları söner
      if (bk) { const u = V(PT.x - bp.x, 0, PT.z - bp.z).normalize(), r = V(u.z, 0, -u.x);   // Thor'un omzunun üstünden, askerlerin ötesinde diz çökmüş dev
        s.shot({ p: [V(PT.x + u.x * 4.8 - r.x * 2, 1.8, PT.z + u.z * 4.8 - r.z * 2), V(PT.x + u.x * 3.3 - r.x * 1.5, 1.65, PT.z + u.z * 3.3 - r.z * 1.5)], l: bk.aim(V()).multiply(V(1, .4, 1)).add(V(0, 1, 0)), fov: [50, 44], d: 4 });   /* kamera Thor'un solunda (sağında Tyr durur, omzu kadraja girerdi); bakış devin gövdesine: Thor da kadrajda kalır */ if (!s.sk) fx.sparks(bk.aim(V()), 30, 8, EMB, { up: 3 }); yield 2.8; }
      // askerler selam durur; gemiler çekilir, gök açılır
      for (const q of [...(bir?.l || []).map(x => x.a), ty]) if (sag(q)) { q.look = null; q.set(PO.selam, .7); }
      // önce saf (selam görünsün), sonra kamera göğe döner. Bakış gemiye değil, gemi yönünde on iki metre ötedeki noktaya kayar: dönüş ilk anda sıçramaz
      s.shot({ p: [V(c0.x + 9, 1.4, c0.z + 8), V(c0.x + 8.3, 1.5, c0.z + 7.3)], l: V(c0.x, 1.5, c0.z + 1), fov: [46, 44], d: 2.2, ap: 0 }); yield 2;
      { const cp = V(c0.x + 7.5, 1.6, c0.z + 6.6); s.shot({ p: [V(c0.x + 8.3, 1.5, c0.z + 7.3), cp], l: [V(c0.x, 1.5, c0.z + 1), cp.clone().addScaledVector(gem(1).sub(cp).normalize(), 12)], fov: [44, 56], d: 5.5, ap: 0 }); }
      const k0 = kK; yield run(5, t => { kK = k0 + (.2 - k0) * yum(t / 4.6); E.kusatma(kK); }); kK = kT = .2; E.kusatma(.2);
      h.bak = null; h.yaw = yon(PT, PH); if (ty) { ty.set(PO.dur2, .8); ty.yaw = yon(PY, PT); }
      // Heimdall kuleden inip sokağa gelir; yüzü endişelidir
      if (hd) {
        let tt = 0; hd.duy?.('korku', .6); hd.v = 1.5; hd.look = V(PT.x, 1.6, PT.z);
        s.shot({ p: [V(PH.x - 3.6, 1.2, PH.z - 2.4), V(PH.x - 2.9, 1.5, PH.z - 1.7)], l: () => V(hd.pos.x, 1.5, hd.pos.z), fov: [48, 42], d: 6.5 });
        yield dt => (tt += dt) > 7 || uz(hd.pos, PH) < .4; hd.v = 0; hd.pos.set(PH.x, 0, PH.z); hd.yaw = yon(PH, PT);
        const q = hd.pos, y = hd.yaw; s.shot({ p: [V(q.x + S(y) * 1.5 + C(y) * .6, 1.62, q.z + C(y) * 1.5 - S(y) * .6), V(q.x + S(y) * 1.2 + C(y) * .5, 1.64, q.z + C(y) * 1.2 - S(y) * .5)], l: V(q.x, 1.66, q.z), fov: [33, 30], d: 3, ap: .7 }); yield 2.2;
      }
      const kisi = { Loki: L.a }; if (hd) kisi.Heimdall = hd; if (ty) kisi.Tyr = ty;
      const K = s.sahne({ kisi, on: {
        // Loki yaklaşır
        'gorev_sonu#6': function* () { let tt = 0; L.a.yaw = yon(L.a.pos, PL1); L.a.v = 1.6; s.shot({ p: [V(PT.x + 2.2, 1.6, PT.z + 3.4), V(PT.x + 1.7, 1.6, PT.z + 2.9)], l: () => V(L.a.pos.x, 1.5, L.a.pos.z), fov: [44, 40], d: 4 }); yield dt => (tt += dt) > 5 || uz(L.a.pos, PL1) < .5; L.a.v = 0; L.a.pos.set(PL1.x, 0, PL1.z); L.a.yaw = yon(PL1, PT); } } });
      yield* s.oyna('g08', 'gorev_sonu', K); L.a.v = 0; L.a.pos.set(PL1.x, 0, PL1.z); L.a.yaw = yon(PL1, PT); s.bit(K);
      // ---- geçiş (araya oynanış girmez): kararma, gözlem salonu
      G.fade(1, 1.6); yield .9; s.cut(false, 0); s.again = false; s.cut(true); G.fd = 1; G.fade(1, 9);
      const sg = N.salonGiris, bakY = p => Math.atan2(hm.x - p.x, hm.z - p.z), kr = V(N.salon.x + 4.6, 7.6, N.salon.z + 3.4), dg = V(sg.x - N.salon.x, 0, sg.z - N.salon.z).normalize(), orta = V(hm.x, 1.6, hm.z);
      bir?.sil(); bir = null; geriAl?.(); geriAl = null; temizle(G, null); s.music('m_gozlem'); G.expT = .72; E.harita.karanlik(false); E.harita.goster('kapali');
      h.show(true); h.pos.set(sy[0].x, 0, sy[0].z); h.yaw = bakY(sy[0]); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.bak = null;
      if (hd) { hd.v = 0; hd.at(sy[2].x, sy[2].z, bakY(sy[2]), PO.dur, 0); hd.look = orta; } if (ty) { ty.v = 0; ty.at(sy[3].x, sy[3].z, bakY(sy[3]), PO.dur2); ty.look = null; }
      L.dur(V(sy[1].x, 0, sy[1].z), bakY(sy[1])); L.a.look = null;
      // salona giriş (sözsüz): kapıdan içeri, sönük haritaya doğru
      s.shot({ p: [V(sg.x - dg.x * 1.2, 3.3, sg.z - dg.z * 1.2), V(sg.x - dg.x * 5, 2.3, sg.z - dg.z * 5)], l: [V(hm.x, 5, hm.z), V(hm.x, 2.4, hm.z)], fov: [54, 46], d: 4.5, ap: 0 }); G.fade(0, 1);
      yield 3.6;
      const lp2 = V(sy[1].x - sy[0].x, 0, sy[1].z - sy[0].z).normalize().multiplyScalar(2.1).add(V(sy[0].x, 0, sy[0].z));   // Loki'nin ağabeyinin yanına geldiği yer
      const K2 = s.sahne({ kisi, nesne: { gorev_sonu_harita: { p: [V(sy[2].x + dg.x * 3.5, 2.2, sy[2].z + dg.z * 3.5), V(sy[2].x + dg.x * 2.4, 2.6, sy[2].z + dg.z * 2.4)], l: kr, fov: [44, 38], ap: .2 } },
        on: {
          // Heimdall büyük haritayı açar; çoklu evrenlerin dışında karanlık bir bölge belirir
          'gorev_sonu_harita': function* () { if (hd) { hd.jest?.oyna('elKaldir', { d: 2.6, sag: true }); hd.look = orta; } E.harita.goster('evrenler'); if (!s.sk) G.audio.play('ready', null, .6); h.bak = V(hm.x, 5, hm.z);
            s.shot({ p: [V(sg.x - dg.x * 5, 1.4, sg.z - dg.z * 5 + 2), V(sg.x - dg.x * 8, 2.6, sg.z - dg.z * 8 + 1.4)], l: [V(hm.x, 3, hm.z), V(hm.x, 5.4, hm.z)], fov: [56, 50], d: 4.5, ap: 0 }); yield 3.2;
            E.harita.karanlik(true); if (!s.sk) { G.audio.play('rumble', null, .5); G.audio.play('hex', null, .4); } s.shot({ p: [V(hm.x + dg.x * 9, 3, hm.z + dg.z * 9 - 2), V(hm.x + dg.x * 7.5, 3.6, hm.z + dg.z * 7.5 - 1.6)], l: kr, fov: [42, 34], d: 4, ap: .2 }); h.bak = kr.clone(); yield 2.6; },
          // Loki haritanın başından ağabeyinin yanına gelir; Thor ona döner (sözsüz), sonra Loki konuşur
          'gorev_sonu_harita#4': function* () { let tt = 0; const a = L.a, m = V((h.pos.x + lp2.x) / 2, 1.45, (h.pos.z + lp2.z) / 2), ic = V(hm.x - m.x, 0, hm.z - m.z).normalize(), y1 = yon(h.pos, lp2);
            a.look = null; a.yaw = yon(a.pos, lp2); a.v = 1.5; h.bak = null;
            s.shot({ p: [V(m.x + ic.x * 3.8, 1.4, m.z + ic.z * 3.8), V(m.x + ic.x * 3.1, 1.5, m.z + ic.z * 3.1)], l: () => V((h.pos.x + a.pos.x) / 2, 1.45, (h.pos.z + a.pos.z) / 2), fov: [44, 40], d: 3.6 });
            yield dt => { const e = Math.atan2(S(y1 - h.yaw), C(y1 - h.yaw)); h.yaw += cl(e, -2.6 * dt, 2.6 * dt); return (tt += dt) > 4 || uz(a.pos, lp2) < .35; };
            a.v = 0; a.pos.set(lp2.x, 0, lp2.z); a.yaw = yon(lp2, h.pos); h.yaw = y1; }
        } });
      yield* s.oyna('g08', 'gorev_sonu_harita', K2); E.harita.goster('evrenler'); E.harita.karanlik(true); L.a.v = 0; L.a.pos.set(lp2.x, 0, lp2.z); L.a.yaw = yon(lp2, h.pos); h.yaw = yon(h.pos, lp2);
      // kapanış (sözsüz): Thor karanlık bölgeye bakar; Loki şehre, koruyacağı Asgard'a döner
      h.bak = kr.clone(); L.a.look = V(sg.x + dg.x * 30, 3, sg.z + dg.z * 30); s.shot({ p: [V(h.pos.x + dg.x * 2.4, 1.5, h.pos.z + dg.z * 2.4 - 1.6), V(h.pos.x + dg.x * 3.4, 1.7, h.pos.z + dg.z * 3.4 - 2.2)], l: [V(h.pos.x, 1.65, h.pos.z), kr], fov: [36, 44], d: 4.2, ap: .3 });
      yield 3.6; s.bit(K2); h.bak = null; L.a.look = null; s.cut(false, .8);
    }
    yield* gTamam(G, s, 'g08');
    G.fade(1, 1.2); yield 1.3;
  } finally {
    for (const x of NS) x.sil(); hat?.sil(); G.haunt = null; geriAl?.(); for (const q of YS?.suru || []) if (q.m) q.m.visible = true; { const e = lb(); if (e && etiket !== null) e.textContent = etiket; }
    if (E) { E.kusatma(0); E.muhur.forEach(m => m.goster(false)); E.harita.karanlik(false); E.harita.goster('kapali'); }
    G.ui.boss(null); G.allies.clear(); telef(G);
  }
}
