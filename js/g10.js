// GÖREV 10 — Tanrıların Son Savaşı. Taht salonu: yüzleşme, üç aşamalı Viktor dövüşü, geçmiş görüntüsü, dev dalga (yitirilen ışın durdurma),
// dua, Odin Force (eski Odin sahnesi, yeni sözlerle), son vuruş. Aşamalar (s.as): 1 → 1. aşama, 2 → 2. aşamanın ilk yarısı, 3 → ikinci yarısı, 4 → 3. aşama.
// G.kotuSon 2. aşamanın başından zafere dek açıktır: o sırada ölünce kötü son (gson.js) oynar, sonra kalınan aşamadan yeniden denenir.
import * as T from 'three';
import { viktorDalga } from './clash.js'; import { odinScene } from './odin.js'; import { MAGE, LM, CYAN, LC, DUST, ODN } from './fx.js'; import { gait } from './rig.js';
import { GOREV } from './senaryo.js'; import { izYaz, xpVer } from './gelisim.js';
import { V, S, C, R, vr, cl, mix, ss, PI, PO, run, compile, tekli, yuzle, kap, devler } from './kit.js';
import { gBasla, gKart, hedefler, telef, soz } from './gortak.js'; import { iyiSon } from './gson.js';
import { dusPoz, dusYol, denePoz } from './odinAnim.js';
const ALT = [1.20, .70, .26], B = 'Thor', YESIL = [.5, 3.1, .95];
const white = (G, r, g, b, k) => G.eng.G.uWhite.value.set(r, g, b, k);

// ================================================================= UYARLAMA KATMANI
// Mekân (js/kaleTaht.js) ve Viktor sürücüsü (js/boss.js "hikâye sürücüsü": asamaBasla, donus, sonum, yigil, bas, kalk, dik, jest, otur, ayaga, yuru, darbe)
// bu görevle aynı anda yazıldı; mekâna giden çağrılar burada toplanır, sürücü doğrudan kullanılır.
const set = G => G.world.w.set || {};
const akim = (G, k) => set(G).akim?.(k), sars = (G, k) => set(G).sars?.(k), parcala = (G, k) => set(G).parcala?.(k);
const nabiz = (G, k) => { const u = G.world.w.gm?.userData?.u?.uPulse; if (u) u.value = Math.max(u.value, k); };
// konuşma motoru kişinin jest alanını Jest nesnesi sanır; sürücüde b.jest bir yöntem olduğu için Viktor sahneye bu örtüyle verilir
const kisiV = b => new Proxy(b, { get: (o, k) => k === 'jest' ? undefined : o[k], set: (o, k, v) => { o[k] = v; return true; } });
const vDur = (b, p, d = .5) => { b.go('cine'); b.cineF = null; b.cineP = p; b.cbd = d; };
const vBirak = b => { b.cineF = null; b.cineP = null; b.cbd = undefined; b.cineTurn = 3; b.sgK = b.rkK = undefined; b.look = null; b.sunK = 0; };

// ================================================================= KÜÇÜK YARDIMCILAR (eski son bölümden)
const yuru = (G, v) => { const h = G.hero; h.cineF = fr => h.yuruF(fr, v); };
// iki kişiyi dövüşün kaldığı yerde karşı karşıya getir; dönen P(a, x, y): Viktor'dan Thor'a doğru a, yana x, yükseklik y
const yerles = (G, b, g) => { const l = Math.hypot(b.pos.x, b.pos.z), m = 26; if (l > m) { b.pos.x *= m / l; b.pos.z *= m / l; } b.pos.y = 0; yuzle(G, b, g); const h = G.hero, f = V(S(h.yaw), 0, C(h.yaw)), r = V(f.z, 0, -f.x), o = b.pos.clone(); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.pos.y = 0; return (a, x, y) => o.clone().addScaledVector(f, -a).addScaledVector(r, x).setY(y); };
// yerde yatan Viktor'un başına Thor'un yanından bakan çekim: gövdesi Thor'a doğru uzandığı için P(…) ile verilen sabit nokta kukuletanın içine düşüyordu
const basCek = (s, b, P, d) => { const o = P(0, 0, 0), tf = P(1, 0, 0).sub(o), rr = P(0, 1, 0).sub(o); s.shot({ p: k => b.rig.world('head').addScaledVector(tf, 1.55 - .2 * k).addScaledVector(rr, 1.0 - .1 * k).add(V(0, -.30 + .06 * k, 0)), l: () => b.rig.world('head'), fov: [36, 32], d, ap: .5 }); };
const temizB = (G, b) => { for (const f of [...G.foes]) if (f !== b) f.kill?.(); G.foes = [b]; G.shots.clear(); G.pulses.clear(); for (const c of G.clones) if (!c.free) c.kill(); b.cancel(); b.kuyu(); G.lock = null; };
const gurle = (G, b, k = 1) => { const fx = G.fx, a = b.aim(V()); G.audio.play('roar'); G.audio.play('gong'); fx.shock(a, 2 * k); fx.ring(b.pos, 30 * k, MAGE, 1); fx.sparks(a, 60, 18, MAGE); fx.boom(a, 1.2 * k, MAGE); G.cam.shake(.9 * k); nabiz(G, 2 * k); };
// c noktasına dört yandan akan ışık taneleri
const akin = (G, c, n, r0, r1, col, up = 0) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, r = r0 + R() * (r1 - r0), y = R() * 5 * (up || .3), l = .9 + R() * .6; G.fx.p(3, c.x + S(a) * r, y, c.z + C(a) * r, -S(a) * r / l + C(a) * 3, (c.y - y) / l, -C(a) * r / l - S(a) * 3, l, .07, .03, 0, 0, col); } };
// Viktor güçlenince salonu yeşil büyü basar
const buyuSis = (G, k = 1) => { let a = 0, b = 0, c = 1; const fx = G.fx; return dt => {
  if (!G.boss || G.boss.free) return; const Rm = G.world.def?.R || 48; a -= dt; b -= dt; c -= dt;
  if (R() < dt * 34 * k) { const g = R() * 6.28, r = Math.sqrt(R()) * Rm; fx.p(3, S(g) * r, .1, C(g) * r, vr(.5), 1.4 + R() * 2.6, vr(.5), 2 + R() * 1.8, .05, .01, .3, -.5, MAGE.map(v => v * 1.4)); }
  if (a < 0) { a = (.55 + R() * .7) / k; const g = R() * 6.28, r = Rm * (.80 + R() * .18), p = V(S(g) * r, .1, C(g) * r); for (let i = 0; i < 5; i++) fx.fire(V(p.x, .2 + i * .9, p.z), 2, 2 + i, MAGE.map(v => v * .55), { size: 2.0 - i * .2, life: .9, up: 7 + i, r: .5 }); fx.light(V(p.x, 3, p.z), LM, 160, .6, 26); fx.sparks(p, 10, 9, MAGE, { up: 7 }); }
  if (b < 0) { b = (1.4 + R() * 1.8) / k; const g = R() * 6.28, r = Rm * (.5 + R() * .5), p = V(S(g) * r, 0, C(g) * r); fx.bolt(V(p.x + vr(10), 60, p.z + vr(10)), p, { w: .18, k: 8, c: MAGE, seg: 64, jag: .09, br: 6, life: .34, sky: 1 }); fx.light(V(p.x, 4, p.z), LM, 380, .3, 50); G.sky.flash?.(V(S(g), .5, C(g)).normalize(), 1.3, MAGE); G.audio.play('crack', p, .4); }
  if (c < 0) { c = 1.6 + R(); nabiz(G, .55 * k); } }; };
// yerdeki Mjölnir: Thor'un elinden uçar, S.N.cekic'te yatar, Odin'in sözüyle havalanıp eline döner
const cekicKur = G => { const h = G.hero, m = new T.Mesh(G.assets.geo.cekic, h.mm), M = { m, hal: '', t: 0, a: V(), b: V() }; m.scale.setScalar(1.2); m.castShadow = true; m.visible = false; G.eng.scene.add(m);
  // saplı duruş: başı birkaç santim taşa gömülü, sapı eğik olarak yukarıda (eski duruşta baş aşağı dönük, 67 cm yerin altındaydı: çekiç yerde kayboluyordu)
  const yerY = p => G.world.yerY?.(p.x, p.z) ?? 0, yat = p => { m.position.set(p.x, yerY(p) + .676, p.z); m.rotation.set(PI / 2 - .66, .9, .15, 'YXZ'); };
  M.firlat = (a, b) => { M.hal = 'ucus'; M.t = 0; M.a.copy(a); M.b.copy(b); m.visible = true; G.elDolu = 1; };
  M.yatir = p => { M.hal = 'yer'; M.b.copy(p); yat(p); m.visible = true; G.elDolu = 1; };
  M.al = () => { M.hal = ''; m.visible = false; G.elDolu = 0; };
  M.uc = () => m.position;
  M.tik = dt => { if (M.hal === 'ucus') { M.t += dt; const k = cl(M.t / .95, 0, 1); m.position.lerpVectors(M.a, M.b, k); m.position.y = mix(M.a.y, .676, k) + S(k * PI) * 2.6; m.rotation.x += dt * 19; m.rotation.z += dt * 7; if (k >= 1) { M.hal = 'yer'; yat(M.b); G.audio.play('clang', M.b, 1); G.audio.play('slam', M.b, .5); G.fx.sparks(V(M.b.x, .15, M.b.z), 30, 9, CYAN); G.fx.smoke(V(M.b.x, 0, M.b.z), 5, 3, DUST, { size: .9, life: 1.2 }); G.fx.debris(V(M.b.x, 0, M.b.z), 5, 4, .1); G.fx.decal(M.b.x, M.b.z, 1.5, 2); G.cam.shake(.3); } } };
  // Odin sahnesinin saatiyle (N): dördüncü sözün ardından 15,9'da altın ışıkla yerden kalkar ("Mjölnir havalanır"), 17,86'daki patlamada Thor'un eline oturur
  M.odin = (N, dt) => { if (M.hal !== 'yer' && M.hal !== 'kalk') return; if (!G.world.g.visible) { m.visible = false; return; } m.visible = true; if (N < 17.9) return; const fx = G.fx, p0 = V(M.b.x, yerY(M.b) + .676, M.b.z), p = m.position;
    if (N < 18.7) { const a = .012 + .03 * ss(N, 17.9, 18.7); p.set(p0.x + vr(a), p0.y + vr(a * .5), p0.z + vr(a)); if (R() < dt * 24) fx.sparks(V(p0.x, .1, p0.z), 3, 4, CYAN, { up: 2 }); if (R() < dt * 8) fx.bolt(V(p0.x + vr(3), 60, p0.z + vr(3)), p.clone(), { w: .03, k: 6, seg: 60, jag: .08, br: 3, life: .2, sky: 1 }); fx.light(p, LC, 40, .06, 14); return; }
    if (M.hal === 'yer') { M.hal = 'kalk'; fx.debris(V(p0.x, 0, p0.z), 8, 6, .12); fx.smoke(V(p0.x, 0, p0.z), 5, 3, DUST, { size: 1, life: 1 }); fx.ring(V(p0.x, .1, p0.z), 4, CYAN, .4); G.audio.play('clang', p0, .8); G.audio.play('whooshBig', p0, .8); }
    const k = ss(N, 18.7, 19.3), u = ss(N, 19.3, 20.05), e = h.rig.world('handR'), y = V(p0.x, p0.y + 1.7 * k, p0.z); p.copy(y).lerp(e, u * u); m.rotation.set(mix(PI / 2 - .66, 0, k), .9 + (N - 18.7) * 16, mix(.15, 0, k), 'YXZ');
    fx.light(p, LC, 70 + 90 * k, .06, 18); for (let i = 0; i < 3; i++) fx.p(3, p.x + vr(.12), p.y + vr(.12), p.z + vr(.12), vr(.5), .4, vr(.5), .7, .05, .008, .3, -.4, ODN); if (R() < dt * 30) fx.bolt(p.clone(), V(p.x + vr(1.2), Math.max(.05, p.y - 1 - R()), p.z + vr(1.2)), { w: .014, k: 5, seg: 16, jag: .2, life: .12 });
    if (N >= 20.05) { M.al(); fx.shock(e, 1.4); fx.sparks(e, 30, 10, CYAN); fx.ring(V(h.pos.x, .1, h.pos.z), 8, CYAN, .5); G.audio.play('clang', e, 1); G.audio.play('thunder', e, .7); G.cam.shake(.6); } };
  M.sil = () => { G.eng.scene.remove(m); G.elDolu = 0; };
  return M; };

// ================================================================= DÖVÜŞ
// Viktor'un hikâye sürücüsüyle (boss.js asamaBasla) bir aşama parçası. o: { n: aşama 1-3, as: asamaBasla seçenekleri (can, bekle …), mus,
//   sz: [[saniye | işlev(t, b, vur), an, işlev]] her biri bir kez tetiklenen sözler, her(dt, t, vur), bit(t, b): aşama içi kesme (Viktor güç duruşunda bekler),
//   sure: en geç bu kadar saniyede biter (dayanma), damla: can damlaları }. vur: o karede Viktor'un yediği hasar. Aşama eşiğinde boss kendisi yığılır/durur (b.olay).
function* dovus(G, s, o) {
  const h = G.hero, b = G.boss, one = tekli(); let t = 0, son = null, dr = 20;
  s.bev = null; G.maxTok = 1; b.asamaBasla(o.n, o.as || {}); let hp0 = b.hp; if (o.mus) s.music(o.mus); const E0 = b.esik;
  yield dt => { t += dt; const vur = Math.max(0, hp0 - b.hp); hp0 = b.hp;
    // tetiklenen söz sürerken aşama bitmez: Viktor'un canı eşiğin hemen üstünde bekler (hızlı oyuncuda senaryonun sözü yarıda kesilmesin); en çok 75 sn
    const sozde = t < 75 && !son && (s.sub.length > 0 || s.st > 0); if (sozde) { b.esik = -1; const alt = Math.max(b.maxHp * E0, 1) + b.maxHp * .012; if (b.hp < alt) hp0 = b.hp = alt; } else if (b.esik !== E0 && b.olay !== 'esik') b.esik = E0;
    for (const [q, an, f] of o.sz || []) one(an, typeof q === 'number' ? t > q : q(t, b, vur), () => { soz(G, s, 'g10', an); f?.(t); });
    o.her?.(dt, t, vur); dr -= dt; if (dr < 0 && o.damla) { dr = 24; G.drop(V(vr(14), 9, vr(14)), 3); }
    if (s.bev || b.olay === 'esik') son = 'esik'; else if (!sozde && (o.bit?.(t, b) || o.sure && t > o.sure)) { son = 'ara'; b.dik(); }
    return son; };
  b.esik = E0; G.lock = null; h.inv = Math.max(h.inv, 1.4); G.slow(.3, .6);
  { let w = 0; yield dt => (w += dt) > 9 || !s.sub.length && s.st <= 0; } // tetiklenen söz yarıda kesilmesin
  s.bev = null;
}

// ================================================================= GEÇMİŞ GÖRÜNTÜSÜ (senaryo: gecmis)
// Karanlık bir sahnede yalnız siluetler: Viktor laboratuvarında çalışır, yan odada ailesi bekler, makine kontrolden çıkar, patlama.
function* gecmis(G, s) {
  const h = G.hero, fx = G.fx, au = G.audio, co = G.cosmos, SC = V(420, 0, 420), Q = (x, y, z) => V(SC.x + x, y, SC.z + z), g = new T.Group(), own = [], L = [];
  const mb = (c, o = {}) => { const m = new T.MeshBasicMaterial({ color: new T.Color(...c), ...o }); own.push(m); return m; }, ek = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { own.push(geo); const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); g.add(q); return q; };
  const kara = mb([.002, .003, .004]), duvar = mb([.010, .012, .016]), sicak = mb([2.7, 1.6, .72]), dok = mb([.50, .28, .11]), mak = mb([.25, 1.7, .8]), ic = mb([.10, .9, .45], { transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), ekran = mb([.5, 1.6, 1.9]);
  let sil = null, hk = 0;
  try {
    if (!s.sk) white(G, .9, .95, 1, .9); co.show({ mode: 2, dark: 1.1 }); h.show(false); G.ui.say(); G.expT = .9; if (!s.sk) { au.play('well'); au.hush?.(.35, .4); }
    g.position.copy(SC); G.eng.scene.add(g);
    ek(new T.CircleGeometry(34, 48).rotateX(-PI / 2), mb([.016, .019, .024]), 0, 0, 0);
    // arka duvar ve yan odaya açılan kapı; kapının ardı sıcak ışık
    ek(new T.BoxGeometry(24, 9, .4), duvar, -8, 4.5, 9); ek(new T.BoxGeometry(14, 9, .4), duvar, 14.2, 4.5, 9); ek(new T.BoxGeometry(3.2, 5.6, .4), duvar, 5.6, 6.2, 9);
    ek(new T.PlaneGeometry(9, 7), sicak, 5.6, 2.6, 13.6, 0, PI, 0); ek(new T.PlaneGeometry(3.0, 9).rotateX(-PI / 2), dok, 5.6, .02, 5.6); ek(new T.PlaneGeometry(7, 5).rotateX(-PI / 2), dok, 5.6, .02, 11.4);
    // deney makinesi: halka kapı, bobinler, kumanda masası
    const M0 = V(-3.2, 2.7, 5), halka = ek(new T.TorusGeometry(2.3, .17, 12, 72), mak, M0.x, M0.y, M0.z), halka2 = ek(new T.TorusGeometry(1.9, .05, 8, 64), mak, M0.x, M0.y, M0.z - .1), goz = ek(new T.CircleGeometry(2.1, 48), ic, M0.x, M0.y, M0.z + .05);
    ek(new T.BoxGeometry(5.6, .5, 1.6), kara, M0.x, .25, M0.z); for (const x of [-2.9, 2.9]) { ek(new T.CylinderGeometry(.28, .36, 5.2, 12), kara, M0.x + x, 2.6, M0.z + .2); ek(new T.TorusGeometry(.42, .06, 6, 20), mak, M0.x + x, 4.4, M0.z + .2, PI / 2); ek(new T.TorusGeometry(.42, .06, 6, 20), mak, M0.x + x, 3.4, M0.z + .2, PI / 2); }
    ek(new T.BoxGeometry(1.7, 1.05, .7), kara, -.9, .52, 2.3); ek(new T.PlaneGeometry(1.2, .42), ekran, -.9, 1.09, 2.2, -1.2, 0, 0); ek(new T.BoxGeometry(2.6, .9, 1.1), kara, 2.6, .45, 7.6); ek(new T.BoxGeometry(.5, 2.4, .5), kara, -7.4, 1.2, 7.4);
    // siluetler: adam kumanda masasında; kadın ve çocuk kapıda bekler
    if (G.A2) { sil = mb([0, 0, 0]); for (const [k, x, z, sc, poz] of [['alper', -.9, 1.45, 1, PO.dur3], ['freya', 5.15, 9.7, 1, PO.dur2], ['asena', 6.15, 9.45, .6, PO.dur]]) { if (!G.A2.geo[k]) continue; const a = G.allies.add(k); a.rig.mesh.material = sil; a.rig.root.scale.setScalar(a.ks * sc); L.push(a); const p = Q(x, 0, z); a.at(p.x, p.z, 0, poz); } }
    const [adam, kadin, cocuk] = L; if (adam) { adam.yaw = Math.atan2(M0.x + .9, M0.z - 1.45); adam.look = Q(M0.x, M0.y, M0.z); } for (const a of [kadin, cocuk]) if (a) { a.yaw = Math.atan2(-.9 - 5.6, 1.45 - 9.6); a.look = Q(-.9, 1.6, 1.45); }
    yield* compile(G);
    const don = (dt, k) => { hk += dt * (1.2 + k * 22); halka.rotation.z = hk; halka2.rotation.z = -hk * 1.7; const p = .6 + .4 * S(G.time * (3 + k * 30)); mak.color.setRGB(.25 + 3 * k * p, 1.7 + 1.6 * k * p, .8 + 2 * k * p); ic.opacity = .35 + .25 * p + .4 * k; goz.scale.setScalar(1 + .06 * p * k); fx.light(Q(M0.x, M0.y, M0.z - 1), [.3, 1, .6], 30 + 260 * k, .06, 16); };
    // 1) Viktor laboratuvarında çalışır
    s.shot({ p: [Q(2.9, 1.55, -3.4), Q(1.8, 1.6, -1.9)], l: [Q(-2.2, 2.1, 4), Q(-2.6, 2.3, 4.6)], fov: [42, 38], d: 3.6, ease: 'lin', ap: .2 }); yield run(3.2, (t, dt) => don(dt, 0));
    // 2) yan odada ailesi onu bekler
    if (adam) adam.look = Q(5.6, 1.4, 9.6); if (cocuk && !s.sk) cocuk.jest?.oyna('elKaldir', { sag: 1, d: 2.2 });
    s.shot({ p: [Q(-2.6, 1.5, -1.9), Q(-2.2, 1.5, -1.2)], l: [Q(4.6, 1.35, 9.6), Q(5.4, 1.3, 9.6)], fov: [38, 33], d: 3.4, ease: 'lin', ap: .2 }); yield run(3.2, (t, dt) => don(dt, 0));
    // 3) deney makinesi kontrolden çıkar
    if (adam) { adam.look = Q(M0.x, M0.y, M0.z); adam.set(PO.kork, .5); } if (!s.sk) { au.play('charge'); au.play('rumble'); }
    s.shot({ p: [Q(1.6, 1.2, -2.8), Q(.5, 1.0, -1.3)], l: [Q(M0.x + .6, 2.4, M0.z), Q(M0.x, 2.7, M0.z)], fov: [44, 38], d: 2.8, ease: 'lin', hand: 2.4 });
    yield run(2.8, (t, dt) => { const k = ss(t, 0, 2.6); don(dt, k); G.cam.shake(.01 + .05 * k); if (t > 1.3) { for (const a of [kadin, cocuk]) if (a) a.set(PO.kork, .5); if (adam) { adam.yaw += (Math.atan2(5.6 + .9, 9.6 - 1.45) - adam.yaw) * Math.min(1, dt * 5); adam.look = Q(5.6, 1.4, 9.6); } } if (R() < dt * (8 + 40 * k)) { const a = R() * 6.28, e = R() * 6.28; fx.bolt(Q(M0.x + S(a) * 2.3, M0.y + C(a) * 2.3, M0.z), Q(M0.x + S(e) * (1 + 6 * k * R()), Math.max(.1, M0.y + C(e) * (1 + 4 * k * R())), M0.z - R() * 5 * k), { w: .02 + .03 * k, k: 7, c: [.6, 2.6, 1.3], seg: 26, jag: .2, br: 2, life: .14 }); } });
    // 4) enerji patlaması
    if (!s.sk) { white(G, .85, 1, .9, 1.6); au.play('boomBig', null, 1.5); G.cam.shake(1); fx.burst(Q(M0.x, M0.y, M0.z), 14, [.6, 2.6, 1.3], .7, 1.4); fx.shock(Q(M0.x, M0.y, M0.z), 3); } sicak.color.setRGB(6, 6, 6); mak.color.setRGB(8, 9, 8);
    s.shot({ p: [Q(8.5, 3.2, -9), Q(11, 4.2, -13)], l: Q(-1, 2.2, 5), fov: [50, 60], d: 1.2, ease: 'out' }); yield .9;
  } finally {
    if (!s.sk) white(G, 1, 1, 1, 1.2); G.eng.scene.remove(g); for (const q of own) q.dispose(); if (L.length) G.allies.clear(); if (co.on) co.hide(); G.expT = 1; h.show(true); au.hush?.(1, .5);
  }
}

// ================================================================= SON VURUŞUN EVRENLERDEKİ YANKISI (senaryo: son_vurus)
// "Viktor'un enerji sistemi çöker" ile "VİKTOR YENİLMİŞTİR." yazısı arasında üç kısa sözsüz görüntü, uzay perdesinde (g02'nin evren görüntüleri gibi; harita
// değişmez): Sentinel orduları devre dışı kalır · cadı birliklerinin büyüleri çözülür · çoklu evrenin üzerindeki karanlık yayılma durur.
// Atlanabilir; kurduğu her şeyi (devler, mühürler, uzay perdesi) finally'de kaldırır, salona olduğu gibi döner.
function* evrenler(G, s) {
  if (s.sk) return; const h = G.hero, fx = G.fx, au = G.audio, co = G.cosmos, cu = co.u, hl = kap(G), Y = 900, SG = [], MOR = [1.15, .45, 2.5], flas = k => { if (!s.sk) white(G, 1, .86, .5, k); }, e0 = G.expT; let dv = null;
  try {
    fx.clear(); h.show(false); flas(.9); G.expT = 1; dv = devler(G, 30); const ku = dv?.km.userData.u, em0 = ku?.uEm.value ?? 0, pe0 = ku?.uPatE.value ?? 0;
    const QS = [[-.25, .2], [.12, -.3], [.3, .12], [-.1, -.15]].map(([x, y]) => new T.Quaternion().setFromEuler(new T.Euler(x, PI + y, 0))), SP = [V(-36, Y + 11, 100), V(29, Y + 10, 112), V(-11, Y - 12, 88), V(38, Y - 11, 98)], SR = [15, 16, 12, 13];
    for (let i = 0; i < 4; i++) { const m = fx.sigil(MOR); m.set(V(0, Y - 400, 300), QS[i], 1, .02); SG.push(m); }
    // ---- 1) Sentinel orduları devre dışı kalır: yanan bir dünyanın önünde yürüyen saflar; gözleri ve oymaları söner, yürüyüş olduğu yerde kalır
    co.show({ mode: 0, c: V(-140, Y + 110, 980), r: 430, gr: [2.0, .36, .10] }); cu.uImp.value.set(.2, -.3, -.9).normalize(); cu.uCr.value = .5;
    let yol = 0, ph = 0, ad = 0, dn = 0; const ordu = (t, dt) => { const v = 1 - ss(t, 1.0, 1.2); yol += 7 * v * dt; ph += v * dt; if (dv) for (let i = 0; i < 30; i++) { const a = i % 6, r = i / 6 | 0; dv.koy(i, (a - 2.5) * 46 + (r % 2) * 23, Y - 20 + S(ph * 1.7 + i) * .5, 110 + r * 60 - yol, PI, 5.6, 0, .03 * S(ph * 1.3 + i)); } };
    ordu(0, 0); yield* compile(G); for (const m of SG) m.set(SP[0], QS[0], 1, 0); if (!s.sk) au.play('rumble', null, .8);
    s.shot({ p: [V(-9, Y - 9, 44), V(-5, Y - 8, 50)], l: [V(2, Y - 5, 110), V(2, Y - 4.5, 110)], fov: [52, 48], d: 2.9, ease: 'lin', ap: 0, hand: .9 });
    yield run(2.7, (t, dt) => { ordu(t, dt); const k = t < 1 ? 1 : cl(1 - (t - 1) / .55, 0, 1) * (R() < .35 ? .25 : 1); if (ku) { ku.uEm.value = em0 * k; ku.uPatE.value = pe0 * k; }
      if (t < 1) { G.cam.shake(.012); if ((ad -= dt) < 0) { ad = .5; if (!s.sk) au.play('step', null, 1.2); } if (R() < .5) fx.p(2, vr(160), Y - 10 + R() * 60, 60 + R() * 300, 0, 2, 0, .5, 3, 1, 0, 0, [2.2, .5, .15]); } else if (!dn) { dn = 1; if (!s.sk) { au.play('down', null, .9); au.play('servo', null, .5); } } });
    if (dv) for (let i = 0; i < 30; i++) dv.koy(i, 0, -9e3, 0, 0, 1);
    // ---- 2) cadı birliklerinin büyüleri çözülür: bir dünyayı saran mor mühür halkaları çatlar, kıvılcıma dağılır; dünyanın üstündeki mor damarlar çekilir
    flas(.5); fx.clear(); co.show({ mode: 0, c: V(-20, Y - 10, 600), r: 150, gr: [.95, .32, 1.8] }); cu.uImp.value.set(-.25, .35, -.9).normalize(); cu.uCr.value = .5; if (!s.sk) au.play('hex', null, .7);
    s.shot({ p: [V(0, Y, 0), V(1, Y + .5, 7)], l: [V(2, Y, 110), V(2, Y + .5, 110)], fov: [50, 47], d: 2.9, ease: 'lin', ap: 0, hand: .6 }); let kr = 0; const KT = i => .75 + i * .38;
    yield run(2.7, (t, dt) => { cu.uCr.value = .5 * (1 - .85 * ss(t, .9, 2.6));
      SG.forEach((m, i) => { const p = SP[i], r = SR[i], x = t - KT(i); if (x < 0) { const yk = x > -.5; m.set(p, QS[i], r * (1 + .03 * S(t * 9 + i)), 1.25 * (yk && R() < .45 ? .3 : 1)); if (yk && R() < dt * 30) { const a = R() * 6.28, b = a + 2 + R() * 2.3; fx.bolt(V(p.x + C(a) * r, p.y + S(a) * r, p.z), V(p.x + C(b) * r * .6, p.y + S(b) * r * .6, p.z), { w: .1, k: 6, c: MOR, seg: 24, jag: .22, life: .14 }); } } else m.set(p, QS[i], r * (1 + .3 * x), 1.25 * cl(1 - x / .5, 0, 1), 1.2 * cl(1 - x / .42, 0, 1)); });
      while (kr < 4 && t > KT(kr)) { const p = SP[kr], r = SR[kr]; kr++; if (!s.sk) { fx.burst(p, r * .55, MOR, .5, .7); fx.sparks(p, 90, r * 2.2, MOR); fx.sparks(p, 30, r * 1.2, [2.2, 1.6, 2.6]); fx.light(p, MOR, 1400, .5, 140); au.play('break', null, .8); G.cam.shake(.25); } } });
    for (const m of SG) m.set(SP[0], QS[0], 1, 0);
    // ---- 3) çoklu evrenin üzerindeki karanlık yayılma durur: ışık tarlasını yiyen karanlık cephe olduğu yerde kalır, kalan ışıklar yanmayı sürdürür
    flas(.5); fx.clear(); co.show({ mode: 1, c: V(0, Y, 460), r: 210 }); if (!s.sk) au.play('well', null, .7); let dr = 0;
    s.shot({ p: [V(0, Y + 130, -60), V(12, Y + 158, -32)], l: [V(0, Y, 460), V(0, Y - 8, 460)], fov: [52, 55], d: 3.1, ease: 'lin', ap: 0, hand: .5 });
    yield run(2.9, t => { const k = cl(t / 1.2, 0, 1); cu.uWave.value = .20 + .40 * k; cu.uDark.value = .06 + .26 * k; if (k >= 1) { if (!dr) { dr = 1; if (!s.sk) { white(G, 1, .86, .5, .16); au.play('kutsal', null, .6); } } const g = ss(t, 1.2, 2.0); cu.uGR.value.set(mix(.42, 2.3, g), mix(2.5, 1.55, g), mix(.78, .5, g)); } });
  } finally {
    for (const m of SG.splice(0)) { m.m.visible = false; fx.s.remove(m.m); m.m.geometry.dispose(); m.m.material.dispose(); const i = fx.sigils.indexOf(m); if (i >= 0) fx.sigils.splice(i, 1); }
    if (dv) { hl.g.remove(dv.m); for (const q of [dv.m.geometry.userData.hafif, dv.m.geometry, dv.km, dv.m]) if (q) { q.dispose?.(); const i = hl.own.indexOf(q); if (i >= 0) hl.own.splice(i, 1); } }
    if (co.on) co.hide(); fx.clear(); h.show(true); G.expT = e0; flas(.7);
  }
}

// ================================================================= GÖREV
export function* g10(G, s) {
  const h = G.hero, b = G.boss, fx = G.fx, au = G.audio, D = { amb: null, lamba: null, yat: 0 }, H0 = V(0, 0, -6), CL = V(0, 0, 2);
  const H = hedefler(G, s, 'g10', ['Viktor\'la yüzleş.', 'Viktor\'un gerçek gücüne dayan.', 'Odin Force ile bitir.']);
  let mj = null;
  // her karede, boss ve Thor güncellendikten sonra (G.haunt): yerde yatış, büyü sisi, çekiç
  const tik = dt => {
    D.amb?.(dt); if (D.lamba !== null && !b.free) b.lamp.k *= D.lamba;
    if (D.yat && h.cc === 'down') { if (h.t >= D.yat) D.yt = 1; if (D.yt) h.t = D.yat; } else D.yt = 0; /* yere serildikten sonra klip baştan oynamaz (h.go saati sıfırlasa da) */ mj?.tik(dt);
    if (D.goz) { D.gk = Math.min(1, (D.gk || 0) + dt * 2.4); const u = h.yz?.u; if (u) u[1] = Math.max(u[1], D.gk); } /* dua: gözlerini kapatır */
  };
  // poz saati sahnenin kendi saatidir: h.t her s.cut / h.go ile sıfırlandığı için klip baştan oynuyor, Thor kalkıp yeniden yatıyordu
  let kt = null, ft = 0, f0 = null; const oyun = f => { const t0 = G.time; h.cineF = fr => f(h, fr, G.time - t0); }, diz = ek => { if (kt === null) { kt = G.time; bk = null; } h.cineF = fr => { denePoz(h, fr, G.time - kt); if (ek) ek(fr); else if (bk !== null) fr[12] = bk; }; }; let bk = null; /* bk: başın o anki eğimi; yeni hareket hep oradan başlar, baş sıçramaz */
  const isinKapa = () => { au.loop('beam', 0); fx.setBeam(V(), V(0, 1, 0), 1, 0); fx.setDome(V(), 1, 0); fx.bU.uC.value.set(3.4, .82, .17); };
  try {
    const a = yield* gBasla(G, s, 'g10', { kart: false }), S_ = set(G), N = S_.N, TP = N.taht, T0 = V(TP.x, 0, TP.z - 18);
    G.haunt = tik; mj = cekicKur(G); sars(G, 0); parcala(G, 0); S_.cok?.(0); S_.pencere?.(0); akim(G, .55);
    // yeniden denemede dövüş alanı baştan kurulur: boss ilgili aşamada, ikisi salonun ortasında karşı karşıya
    const kur = guc => { if (b.free) b.spawn(0, 9, { untouch: true }); b.untouch = true; b.pos.set(0, 0, 9); b.yaw = PI; if (guc) { b.donus(1); b.dnK = 1; } h.show(true); h.pos.set(0, 0, -7); h.yaw = 0; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); G.cam.yaw = 0; G.cam.pitch = .1; G.cam.stop(); G.fade(0, 1.2); };
    const guclu = k => { G.kotuSon = true; D.amb = buyuSis(G, k); D.lamba = .4; akim(G, 1); sars(G, .3); };

    // ============================================================ TAHT: yüzleşme
    if (a < 1) {
      s.cut(true); s.music('m_kale'); b.otur(TP); h.show(true); h.pos.set(N.giris.x, 0, N.giris.z); h.yaw = 0; h.gr = true; h.duygu = 'azim'; yield* compile(G);
      // salon: girişin üstünden tahta doğru alçalan bakış (sütunlar, düzenekler, enerji akımları)
      s.shot({ p: [V(-13, 19, N.giris.z - 8), V(-7, 7.5, N.giris.z + 6)], l: [V(0, 8, TP.z - 30), V(0, 4.5, TP.z)], fov: [60, 50], d: 7.5, ease: 'lin', ap: 0 }); G.fade(0, .6); yield 1.5; gKart(G, s, 'g10'); yield 4.8;
      // Thor eşikten içeri yürür
      yuru(G, 1.5); s.shot({ p: [V(4.2, .6, N.giris.z + 8), V(3.2, .9, N.giris.z + 10.5)], l: () => V(h.pos.x, 1.5, h.pos.z), fov: [42, 36], d: 5, ease: 'lin', ap: .3 }); yield run(4.4, (t, dt) => { h.pos.z += 1.5 * dt; });
      // uzakta taht: Viktor oturuyor, akımlar ona akıyor
      akim(G, .8); s.shot({ p: [V(-6, 2.0, TP.z - 34), V(-1.6, 2.5, TP.z - 13)], l: [V(0, TP.y + 1.2, TP.z), V(0, TP.y + 1.5, TP.z)], fov: [46, 30], d: 6.5, ease: 'lin', ap: .15 }); yield 5.4;
      // Thor tahtın önünde durur
      h.pos.set(T0.x, 0, T0.z - 5.2); yuru(G, 1.5); s.shot({ p: [V(-2.6, 1.0, T0.z - 9.5), V(-2.0, 1.3, T0.z - 3.6)], l: [V(0, 2.2, TP.z - 6), V(0, TP.y + 1.4, TP.z)], fov: [50, 44], d: 4, ease: 'lin' }); yield run(3.4, (t, dt) => { h.pos.z = Math.min(T0.z, h.pos.z + 1.5 * dt); });
      h.cineF = null; h.pos.copy(T0); h.cc = 'look'; b.look = V(T0.x, 1.7, T0.z);
      // yüzleşme dört bölümdür: taht (Viktor oturur) → taht_aile (ayağa kalkar) → taht_teklif (basamaklardan iner; gerekçe, teklif, ret) → taht_son (sessizlik, son söz)
      // VA: tahtın önü, VB: Thor'un karşısı, VC: teklif için yaklaştığı yer, VD: dövüşün başladığı yer
      const VA = V(TP.x, TP.y, TP.z - 1.85), VB = V(TP.x, 0, T0.z + 5.7), VC = V(TP.x, 0, T0.z + 4.3), VD = V(TP.x, 0, T0.z + 7); let gs = 0, bk = 0;
      // Viktor'un örtüsü (kisiV gibi); bk açıkken başını konuşma motoru çeviremez
      const kV = new Proxy(b, { get: (o, k) => k === 'jest' ? undefined : o[k], set: (o, k, v) => { if (k !== 'look' || !bk) o[k] = v; return true; } });
      const GEN = [{ p: [V(-1.9, 1.5, T0.z - 4.4), V(-1.5, 1.55, T0.z - 3.8)], l: [V(.3, 2.8, TP.z), V(.3, 2.9, TP.z)], fov: [32, 30] },   // Thor'un ardından uzaktaki taht
        { p: [V(1.0, 1.80, T0.z - 2.1), V(.92, 1.80, T0.z - 1.9)], l: [V(-.2, 3.0, VA.z), V(-.2, 3.05, VA.z)], fov: [21, 20], ap: .5 },         // Thor'un omzundan kürsüde ayakta duran Viktor
        { p: [V(-2.6, .7, T0.z + 1.6), V(-2.2, .75, T0.z + 2.4)], l: () => b.aim(V()), fov: [42, 38] },                                     // basamaklardan iniş
        { p: [V(1.15, 1.6, T0.z + 3.4), V(1.05, 1.6, T0.z + 3.1)], l: V(-.05, 1.48, T0.z), fov: [27, 25], ap: .5 },                               // Viktor'un yanından Thor
        { p: [V(-4.4, 1.45, T0.z - 1.6), V(-4.1, 1.45, T0.z - 1.3)], l: V(0, 1.5, T0.z + 1.9), fov: [41, 40], ap: .2 }];                       // yandan ikisi birden: teklif
      const K = s.sahne({ kisi: { Viktor: { a: kV, otur: 1, goz: () => b.rig.world('head', V(0, .06, .03)) } }, genis: () => GEN[gs], on: {
        // Viktor yavaşça ayağa kalkar; yitirilen ailenin ezgisi (laboratuvar) girer
        'taht_aile': function* () { s.music('m_lab'); K.kisi.Viktor.o.otur = 0; b.ayaga(1.85, 2.8); if (!s.sk) au.play('servo', null, .4); s.shot({ p: [V(2.6, TP.y + .4, TP.z - 7), V(2.0, TP.y + .9, TP.z - 6)], l: [V(0, TP.y + 1.4, TP.z), V(0, TP.y + 2.5, TP.z - 1.4)], fov: [40, 36], d: 3.6, ease: 'lin' }); yield 3; b.pl = null; b.pos.copy(VA); },
        // "birazdan": bakışı yere iner; sonra başını kaldırır
        'taht_aile#2': () => { bk = 1; b.look = V(TP.x + .7, .2, TP.z - 6.5); },
        'taht_aile#3': () => { bk = 0; gs = 1; },
        // tahtın basamaklarından ağır adımlarla iner: söz yürürken sürer
        'taht_teklif': function* () { s.music('m_kale'); bk = 0; gs = 2; K.elde = 1; h.tutK = 'kol'; b.yuru(VB, { hiz: 1.2, duz: 1.55, inis: 3.9 }); s.shot({ p: [V(5.6, .8, TP.z - 9.5), V(5.0, .9, TP.z - 10.5)], l: () => b.aim(V()), fov: [44, 40], d: 3, ease: 'lin' }); yield 2.2; },
        'taht_teklif#2': () => { gs = 3; },
        // teklif: Thor'a yaklaşır, elini uzatır
        'taht_teklif#4': function* () { const yol = b.pos.z - VC.z; /* sözler hızlı geçildiyse hâlâ basamaklarda olabilir: adımlarını açar */ b.yuru(VC, { hiz: Math.max(1, yol / 1.8), duz: 0, inis: Math.max(.01, b.pos.z - (VA.z - 5.45)) }); { let t = 0; yield dt => (t += dt) > 2.6 || b.vardi; } b.pl = null; b.cineF = null; b.pos.copy(VC); b.jest('konus', .9); gs = 4; },
        // Thor Mjölnir'e bakar; sonra başını kaldırır, çekici göğsüne çeker
        'taht_teklif#5': function* () { h.duygu = 'huzun'; h.bak = V(T0.x - .25, .6, T0.z + .9); s.shot({ p: [V(.9, .7, T0.z + 1.75), V(.82, .74, T0.z + 1.62)], l: V(-.1, 1.22, T0.z + .1), fov: [46, 44], d: 2.2, ap: .5 }); yield 1.5; h.bak = null; h.tutK = 'hazir'; yield .6; } } });
      yield* s.oyna('g10', 'taht', K); yield* s.oyna('g10', 'taht_aile', K); yield* s.oyna('g10', 'taht_teklif', K);
      // sessizlik: Viktor elini indirir; ikisi karşı karşıya durur
      s.music('none'); bk = 0; b.pl = null; b.cineF = null; b.jest('dur', 1.3); s.shot({ p: [V(-6.5, 1.2, T0.z + 2.2), V(-6.1, 1.17, T0.z + 2.2)], l: V(0, 1.7, T0.z + 2.2), fov: [32, 31], d: 4.5, ease: 'lin', ap: .2 }); yield 2.8;
      yield* s.oyna('g10', 'taht_son', K); s.bit(K);
      // güç toplar, geriye süzülür: savaş başlar
      s.music('m_viktor1'); b.look = null; b.jest('guc', 1.1); akim(G, 1); h.duygu = 'azim'; h.tutK = 'hazir'; if (!s.sk) { au.play('rise', null, .6); au.play('gong'); }
      s.shot({ p: [V(2.8, .7, T0.z - 3.6), V(2.2, .85, T0.z - 2.7)], l: () => b.aim(V()), fov: [48, 44], d: 3.6 });
      { const z0 = b.pos.z; yield run(3.1, t => { b.pos.z = mix(z0, VD.z, ss(t, .2, 2.5)); }); }
      b.pl = null; b.cineF = null; b.pos.copy(VD); b.yaw = PI; h.duygu = null; h.tutK = null; s.cut(false, .9); s.as(1);
    } else { s.music(['', 'm_viktor1', 'm_viktor2', 'm_viktor2', 'm_viktor3'][a] || 'm_viktor3'); kur(a > 1); }

    // ============================================================ AŞAMA 1
    if (a < 2) {
      let ts = 0; H.ac(0);
      yield* dovus(G, s, { n: 1, as: { dm: .85 }, mus: 'm_viktor1', damla: 1, sz: [
        [(t, b) => b.sinyal.saldiri && t > 1 || t > 14, 'asama1_saldiri', t => { ts = t; }],
        [(t, b) => ts && t > ts + 7 && (b.sinyal.agir || b.hp < b.maxHp * .45), 'asama1_agir']] });
      // ---- asama1_sonu: Viktor yere düşer; başını kaldırır; yavaşça ayağa kalkar
      s.again = false; s.cut(true); temizB(G, b); s.music('none'); G.ui.boss(null); const P = yerles(G, b, 3.6), c0 = b.pos.clone(); b.untouch = true; b.cineTurn = 0; if (!b.yat) b.yigil(); h.duygu = 'azim'; h.tutK = 'yer';
      s.shot({ p: [P(3.9, 1.8, .9), P(3.2, 1.2, 1.25)], l: [P(.4, 0, 1.2), P(.2, 0, .9)], fov: [48, 42], d: 5 }); yield 1.6;
      const K = s.sahne({ kisi: { Viktor: kisiV(b) }, on: {
        'asama1_sonu#1': function* () { b.bas(1); basCek(s, b, P, 3); yield 1.3; },
        'asama1_sonu#2': function* () { b.kalk(2.6); if (!s.sk) au.play('servo', null, .35); s.shot({ p: [P(2.7, 1.6, .5), P(3.1, .3, .55)], l: [P(0, 0, 1.2), P(0, 0, 2.5)], fov: [44, 50], d: 3.2 }); yield 2.8; },
        'asama2_donusum#3': () => { b.jest('konus', .8); } } });
      yield* s.oyna('g10', 'asama1_sonu', K);
      // ---- asama2_donusum: enerji değişir, kale sarsılır, evrenlerden toplanan enerji bedenine akar, zırhı dönüşür, gerçeklik bükülür
      s.music('m_viktor2'); b.yat = 0; b.klT = 0; b.jest('kaldir', 1.2); b.cineTurn = 0; h.duygu = 'saskin'; h.tutK = 'hazir'; if (!s.sk) { au.play('rise'); au.play('rumble'); }
      s.shot({ p: [P(7.5, -3.4, .5), P(9.6, -4.3, .8)], l: () => V(c0.x, 2.2 + b.pos.y, c0.z), fov: [50, 60], d: 6.5, ease: 'lin', roll: .04 });
      yield run(6, (t, dt) => { const k = cl(t / 5.2, 0, 1), p = b.aim(V()); b.pos.y = ss(t, .4, 4.8) * 3.2; b.sgK = k * 1.5; b.rkK = k; b.donus(ss(t, 1.2, 5)); akim(G, .6 + .4 * k); sars(G, k); nabiz(G, .5 + .4 * k); akin(G, p, 8, 12, 40, MAGE, 1); G.cam.shake(.010 + .020 * k); fx.light(V(p.x, p.y + 1, p.z), LM, 170 * k, .06, 60);
        if (R() < dt * (4 + 9 * k)) { const g = R() * 6.28; fx.bolt(V(p.x + S(g) * 24, 80, p.z + C(g) * 24), p, { w: .06 + .05 * k, k: 7, c: MAGE, seg: 72, jag: .08, br: 7, life: .26, sky: 1 }); G.sky.flash?.(V(S(g), .6, C(g)).normalize(), 1.6, MAGE); au.play('crack', p, .8); } if (R() < dt * 8) fx.debris(V(c0.x + vr(8), 0, c0.z + vr(8)), 1, 7, .24, 0, { up: 1.5 }); });
      b.pos.y = 3.2; b.sgK = 1.5; b.rkK = 1; b.donus(1); guclu(.7); b.jest('guc', .5);
      if (!s.sk) { const c = b.aim(V()); white(G, .55, 1, .7, .2); fx.boom(c, 2.6, MAGE); fx.burst(c, 20, MAGE, 1, 1.2); fx.bulan?.(c, .08); fx.ring(c0, 36, MAGE, 1.1); au.play('boomBig', null, 1.3); gurle(G, b, 1.1); G.slow(.4, .8); }
      K.genis = { p: [P(8.4, 2.8, .7), P(7.6, 2.3, .9)], l: () => V(c0.x, 2.2 + b.pos.y * .7, c0.z), fov: [52, 48] };
      yield* s.oyna('g10', 'asama2_donusum', K); s.bit(K);
      // dalga Thor'u geri savurur: denge değişti
      b.jest('guc', .2); if (!s.sk) { const c = b.aim(V()); white(G, .5, 1, .68, .12); fx.shock(c, 2.2); fx.ring(c0, 30, MAGE, .9); fx.boom(h.pos.clone().setY(1), 1.2, MAGE); au.play('boom'); G.cam.shake(.9); G.slow(.4, .5); }
      const hz = h.pos.clone(), hy = h.yaw; h.cc = 'down'; h.go('cine'); h.cbd = .1; h.duygu = 'aci'; h.tutK = null;
      s.shot({ p: [P(11.5, -2.6, .5), P(12.6, -3, .7)], l: () => V(h.pos.x, .7, h.pos.z), fov: [48, 42], d: 2.4 });
      yield run(1.7, t => { const k = ss(t, 0, .6); h.pos.set(hz.x - S(hy) * 5 * k, .5 * S(Math.min(1, t / .6) * PI), hz.z - C(hy) * 5 * k); b.pos.y = Math.max(0, 3.2 - t * 2.4); });
      h.pos.set(hz.x - S(hy) * 5, 0, hz.z - C(hy) * 5); b.pos.y = 0; h.hp = Math.max(h.maxHp * .45, h.hp - h.maxHp * .2);
      // ---- asama2_hukum: yere serilen Thor'a tepeden bakar, hükmünü söyler
      { const K2 = s.sahne({ tut: false, kisi: { Viktor: kisiV(b) } }); K2.otY = .2; yield* s.oyna('g10', 'asama2_hukum', K2); s.bit(K2); }
      h.duygu = null; h.cbd = undefined; s.cut(false, .8); s.as(2);
    }

    // ============================================================ AŞAMA 2 — ilk yarı
    if (a < 3) {
      guclu(.7); H.ac(1);
      yield* dovus(G, s, { n: 2, as: { bekle: .35 }, mus: 'm_viktor2', damla: 1, sure: 110, bit: (t, b) => b.sinyal.yari, sz: [[1.2, 'asama2_dovus']] });
      // ---- asama2_savrulma: Viktor'un büyük saldırısı Thor'u yere savurur
      s.again = false; s.cut(true); temizB(G, b); G.ui.boss(null); const P = yerles(G, b, 6.5); b.untouch = true; h.duygu = 'azim'; h.tutK = 'hazir';
      s.shot({ p: [P(9.6, 3.2, .6), P(8.7, 2.6, .8)], l: [P(1.5, 0, 2.2), P(1, 0, 2.8)], fov: [50, 46], d: 3 });
      b.darbe(h.pos.clone().setY(0), { don: 0 }); yield run(2.5, t => { G.cam.shake(.008 * t); }); if (b.pl && !b.pl.v) b.pl = null; /* sahne atlandıysa darbe sonradan inmesin */
      if (!s.sk) { G.cam.shake(1); G.slow(.35, .7); }
      const hz = h.pos.clone(), hy = h.yaw; D.yat = .8; h.cc = 'down'; h.go('cine'); h.cbd = .08; h.duygu = 'aci'; h.tutK = null;
      s.shot({ p: [P(14, -2.4, .5), P(15.2, -3, .7)], l: () => V(h.pos.x, .6, h.pos.z), fov: [46, 40], d: 3 });
      yield run(1.5, t => { const k = ss(t, 0, .7); h.pos.set(hz.x - S(hy) * 6 * k, .7 * S(Math.min(1, t / .7) * PI), hz.z - C(hy) * 6 * k); });
      h.pos.set(hz.x - S(hy) * 6, 0, hz.z - C(hy) * 6); h.hp = Math.max(h.maxHp * .35, h.hp - h.maxHp * .25);
      const K = s.sahne({ tut: false, kisi: { Viktor: kisiV(b) }, genis: { p: [P(15.8, 2.2, .45), P(14.9, 1.9, .5)], l: [P(1, 0, 2.8), P(.5, 0, 3)], fov: [44, 40] }, on: {
        // Thor ayağa kalkmaya çalışır
        'asama2_savrulma#1': function* () { D.yat = 0; h.cc = 'kneel'; h.go('cine'); h.cbd = 1.3; s.shot({ p: [P(10.4, 1.5, .55), P(10.7, 1.2, .65)], l: () => h.rig.world('chest'), fov: [40, 36], d: 3 }); yield 1.9; b.pl = null; b.jest('konus', 1.4); b.cineTurn = 0; },
        'asama2_yuzlesme#2': () => { b.jest('guc', .3); if (!s.sk) gurle(G, b, .8); } } });
      yield* s.oyna('g10', 'asama2_savrulma', K);
      D.yat = 0; h.cc = 'kneel'; h.cbd = 1.3;
      // ---- gecmis: görüntü kısa bir an için Viktor'un geçmişine döner
      yield* gecmis(G, s);
      G.haunt = tik; b.pl = null; b.jest('dur', .3); h.show(true); h.go('cine'); h.cc = 'kneel'; h.t = 9; h.cbd = .01; h.duygu = 'huzun'; s.shot({ p: [P(3.4, 1.7, 2.3), P(3.0, 1.5, 2.4)], l: () => b.rig.world('head'), fov: [38, 34], d: 4 }); yield .8;
      // ---- asama2_yuzlesme
      yield* s.oyna('g10', 'asama2_yuzlesme', K); s.bit(K);
      b.pos.y = 0; h.cc = 'look'; h.cbd = .4; h.duygu = null; s.cut(false, .6); s.as(3);
    }

    // ============================================================ AŞAMA 2 — ikinci yarı: Viktor öfkeyle saldırır; sonunda dev dalga
    if (a < 4) {
      guclu(.9); H.ac(1);
      yield* dovus(G, s, { n: 2, as: { can: .715, bekle: .15 }, mus: 'm_viktor2', damla: 1, sure: 110, sz: [[.4, 'asama2_ofke']] });
      // ---- dalga: Viktor devasa bir enerji dalgası oluşturur
      s.again = false; s.cut(true); temizB(G, b); G.ui.boss(null); H.kapat(); b.untouch = true; b.pl = null; b.jest('kaldir', .8); b.cineTurn = 0; b.pos.set(0, 0, 14); b.yaw = PI; b.sunP.set(0, 17, 31); b.sunK = 0;
      h.show(true); h.pos.copy(CL); h.yaw = 0; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.duygu = 'azim'; h.tutK = 'hazir'; akim(G, 1); sars(G, .7); if (!s.sk) { au.play('rise'); au.play('gong'); }
      s.shot({ p: [V(-3.4, .5, CL.z - 5.5), V(-2.9, .7, CL.z - 6.6)], l: [V(0, 4, 14), V(0, 13, 27)], fov: [54, 62], d: 6 });
      yield run(4.6, t => { const q = ss(t, 0, 4); b.pos.set(0, q * 8, 14 + q * 12); b.sunK = q * 6.5; G.cam.shake(.008 + q * .02); for (let i = 0; i < 3; i++) { const g = R() * 6.28, r = 9 + R() * 10; fx.p(3, b.sunP.x + S(g) * r, b.sunP.y + C(g) * r, b.sunP.z + vr(4), -S(g) * r, -C(g) * r, 0, .9, .3, .05, 0, 0, MAGE); } });
      b.pos.set(0, 8, 26); b.sunK = 6.5; b.jest('guc', .4); b.cineTurn = 0; h.duygu = null; h.tutK = null; s.cut(false);
      // Thor Mjölnir'le savunmaya çalışır: oyunun ikinci ve son ışın durdurması (clash.js viktorDalga: kazanılamaz; kubbe kırılır, Thor savrulur, ölüm akışı yok)
      h.minHp = 1; G.noCrust = true; s.obj('Dalgayı tut', 'Kalkanı ışının karşısında tut');
      const c = viktorDalga(G, b, { sn: 8, at: CL }); { let x = 0; yield dt => (x += dt) > 30 || c.done || G.clash !== c; } { let x = 0; yield dt => (x += dt) > 1.1; }
      if (G.clash) G.clash.end(); s.obj(); G.crust = 100; G.noCrust = false; const hd = h.pos.clone().setY(0);
      // ---- dalga Thor'u yere düşürür; Mjölnir elinden uzaklaşır; Thor ağır yaralıdır
      s.again = false; s.cut(true); s.music('none'); isinKapa(); h.show(true); h.yaw = 0; h.gr = true; b.untouch = true; b.jest('guc', .4); b.cineTurn = 0;
      mj.firlat(V(H0.x - .4, 1.3, H0.z + 6.8), N.cekic); D.yat = 0; h.cc = 'look'; h.go('cine'); h.t = 0; h.cbd = .05; h.duygu = 'aci'; b.sunK = 2; h.pos.set(H0.x, .42, H0.z + 6.8); kt = null; ft = 0; f0 = null; h.cineF = fr => dusPoz(h, fr, f0 === null ? ft : G.time - f0); /* savrulma, sırtüstü çarpma, sekme, kayma: js/odinAnim.js. Poz ve kök aynı saati kullanır (ağır çekimde ayrışmaz) */
      s.shot({ p: [V(-3.7, .45, H0.z + 2.9), V(-3.3, .52, H0.z + .9)], l: () => V(h.pos.x, .5 + h.pos.y * .6, h.pos.z), fov: [52, 45], d: 2.2, hand: 1.6 }); /* yandan, alçaktan: önünden savrulur, kameranın dibine çarpar, kayar */
      { let c1 = 0, c2 = 0; yield run(2.0, (t, dt) => { ft = t; const y = dusYol(t); h.pos.set(H0.x, y.y, mix(H0.z + 6.8, H0.z, y.f)); if (s.sk) return; const p = V(h.pos.x, 0, h.pos.z - .5); if (t > .56 && !c1) { c1 = 1; fx.smoke(p, 12, 5, DUST, { size: 1.5, life: 1.6 }); fx.debris(p, 8, 6, .14); au.play('slam', p, .9); au.play('fall', p, 1); G.cam.shake(.7); } if (t > .86 && !c2) { c2 = 1; fx.smoke(p, 7, 4, DUST, { size: 1.2, life: 1.3 }); au.play('fall', p, .6); G.cam.shake(.3); } if (t > .86 && t < 1.6 && R() < dt * 30) fx.smoke(p, 1, 2, DUST, { size: .9, life: 1 }); }); }
      f0 = G.time - 2.0; h.pos.copy(H0); mj.yatir(N.cekic); h.hp = Math.max(1, h.maxHp * .08); h.minHp = 0;
      // çekiç uzakta, yerde; Thor ona uzanamaz
      s.shot({ p: [V(N.cekic.x - 1.5, .3, N.cekic.z - 1.7), V(N.cekic.x - 1.2, .35, N.cekic.z - 1.5)], l: [V(N.cekic.x, .15, N.cekic.z), V(N.cekic.x + 1.2, .3, N.cekic.z)], fov: [40, 36], d: 3, ap: .7 }); yield 2.2;
      b.jest('ucus', 1); b.cineTurn = 0; s.shot({ p: [V(1.9, .35, H0.z - 2.6), V(1.6, .4, H0.z - 2.2)], l: () => h.rig.world('chest'), fov: [42, 36], d: 4, ap: .4 }); yield run(2.2, t => { b.pos.set(0, mix(8, 4, ss(t, 0, 2)), mix(26, 13, ss(t, 0, 2))); });
      b.pos.set(0, 4, 13);
      // ---- dalga (1-3. sözler), dua (4-9), gok (10-15), odin (16-18), asama3_basi (19-23): kullanıcının Odin Force senaryosu. Görüntüler satır kancalarına bağlıdır (süre ses kaydından gelir)
      { let yq = null; const yuzCek = (yk, d) => { yq = null; s.shot({ p: k => { const c = h.rig.world('head', V(0, .05, 0)); yq = yq ? yq.lerp(c, .12) : c.clone(); return V(yk ? .42 - .10 * k : -.52 + .14 * k, -.24 + .06 * k, yk ? .80 - .10 * k : 1.02 - .12 * k).add(yq); }, l: () => yq || h.rig.world('head', V(0, .05, 0)), fov: yk ? [30, 27] : [34, 30], d, ease: 'lin', hand: .7, ap: .85 }); };
        const bas = (a, c, sn = 1.2) => { const t0 = G.time, a0 = bk ?? a; diz(fr => { bk = fr[12] = mix(a0, c, ss(G.time - t0, 0, sn)); }); }, TK = on => { const K = s.sahne({ tut: false, kisi: { Viktor: kisiV(b) }, on }); K.kisi.Thor.o.goz = () => h.rig.world('head', V(0, .06, .03)); K.otY = .16; K.ses = { Odin: () => V(0, 30, 40) }; return K; };
        { const K = TK({
          // Thor kalkmayı bir kez dener: dizlerinin üstüne gelir, yarıya kadar kalkar, dizleri çözülür
          'dalga': function* () { h.cc = 'odin0'; h.cbd = .5; diz(); /* poz yalnız buradan gelir: baş-gövde bakış düzeltmesi ('kneel'de açık) karışmaz */ if (!s.sk) au.voice?.(B, '!aci'); s.shot({ p: [V(-2.3, .55, H0.z + 1.9), V(-1.9, .7, H0.z + 1.6)], l: () => h.rig.world('chest'), fov: [44, 40], d: 5.4, ap: .3 }); yield 4.2; if (!s.sk) { fx.smoke(V(0, 0, H0.z + .4), 6, 3, DUST, { size: 1, life: 1.2 }); au.play('fall', h.pos, .7); G.cam.shake(.25); } yield 1.1; },
          'dalga#1': function* () { bas(.5, -.12, 1.0); h.duygu = 'azim'; yuzCek(0, 8); K.sk = 'Thorcokyakin'; yield .8; } }); yield* s.oyna('g10', 'dalga', K); s.bit(K); }
        // Viktor elini kaldırır: devasa enerji küresi
        b.jest('kaldir', 1); b.cineTurn = 0; if (!s.sk) au.play('charge', null, .7); s.shot({ p: [V(-2.2, .4, H0.z - 3.2), V(-1.8, .5, H0.z - 2.9)], l: () => V(0, 1.4 + b.pos.y, b.pos.z), fov: [46, 40], d: 3.4 });
        yield run(2.8, t => { const q = ss(t, 0, 2.6); b.pos.set(0, mix(4, 7, q), mix(13, 27, q)); b.sunK = 2 + 5 * q; b.sunP.set(0, 16, 33); }); b.pos.set(0, 7, 27); b.sunK = 7; b.jest('ucus', .6); b.cineTurn = 0;
        // Thor uzaktaki çekice bakar, onu çağırmayı dener; çekiç kıpırdamaz
        { const t0 = G.time; diz(fr => { const k = ss(G.time - t0, 0, .8) * (1 - ss(G.time - t0, 2.7, 3.5)); bk = fr[12] = mix(-.12, .05, k); fr[13] = -.85 * k; fr[10] -= .25 * k; fr[15] = mix(fr[15], -.62, k); fr[16] = mix(fr[16], .02, k); fr[17] = mix(fr[17], .22, k); }); h.duygu = 'aci';
          s.shot({ p: [V(1.5, .75, H0.z + .9), V(1.3, .8, H0.z + .7)], l: () => h.rig.world('chest', V(-.2, .25, 0)), fov: [40, 37], d: 1.9, ap: .3 }); yield 1.7;
          s.shot({ p: [V(N.cekic.x - 1.9, .34, N.cekic.z - 1.1), V(N.cekic.x - 1.7, .37, N.cekic.z - 1.0)], l: [V(-3, .7, H0.z), V(-2.4, .75, H0.z)], fov: [38, 36], d: 2, ap: .3 }); if (!s.sk) fx.sparks(V(N.cekic.x, .2, N.cekic.z), 6, 3, CYAN, { up: 1.5 }); yield 1.8; }
        // ---- dua
        s.music('m_dua'); G.expT = .8;
        { const K = TK({
          'dua': function* () { bas(.05, -.42, 1.6); h.duygu = 'huzun'; yuzCek(1, 9); K.sk = 'Thorcokyakin'; yield 1.2; },
          'dua#1': function* () { yield 1.4; yuzCek(0, 9); K.sk = 'Thorcokyakin'; },
          'dua#2': () => { bas(-.42, -.2, 1.5); yuzCek(1, 9); K.sk = 'Thorcokyakin'; },
          'dua#3': () => { bas(-.2, .22, 1.4); h.duygu = 'aci'; yuzCek(0, 8); K.sk = 'Thorcokyakin'; },
          // Viktor yaklaşır
          'dua#4': function* () { s.shot({ p: [V(-2.2, .45, H0.z - 3.0), V(-1.9, .5, H0.z - 2.8)], l: () => V(0, 1.4 + b.pos.y, b.pos.z), fov: [44, 40], d: 2.4 }); yield run(2.0, t => { const q = ss(t, 0, 2); b.pos.set(0, mix(7, 5, q), mix(27, 15, q)); b.sunP.set(0, mix(16, 13, q), mix(33, 21, q)); }); },
          // Thor gözlerini kapatır
          'dua#5': function* () { h.duygu = 'yorgun'; D.goz = 1; bas(.22, .34, 1); yuzCek(1, 11); K.sk = 'Thorcokyakin'; yield .8; } }); yield* s.oyna('g10', 'dua', K); s.bit(K); }
        // her şey susar; Viktor'un elindeki enerji donar; gökte küçük altın bir ışık, ardından devasa kozmik dalga
        s.music('none'); bas(.34, .5, 1.4); s.shot({ p: [V(-1.25, .62, H0.z - 2.7), V(-1.1, .7, H0.z - 2.4)], l: [V(.1, 3.1, 6), V(0, 5, 9)], fov: [40, 37], d: 3.2, ap: .25 });
        yield run(2.2, t => { if (!s.sk && t > .9) fx.glow?.(V(0, 44, 14), 3 + 5 * ss(t, .9, 2.2), ODN, .12, 1.2); });
        if (!s.sk) { white(G, 1, .9, .6, .35); G.sky.flash?.(V(0, .9, .3).normalize(), 3, ODN); fx.light(V(0, 30, 4), ALT, 3000, 1.2, 160); au.play('kutsal', null, .9); au.play('thunder', null, 1); au.play('boomBig', null, .9); fx.glow?.(V(0, 44, 14), 30, ODN, 1.6, 1.4); fx.ring(V(0, .1, 8), 46, ODN, 1.4); G.cam.shake(.8); s.shot({ p: [V(-1.25, .62, H0.z - 2.7), V(-1.2, .66, H0.z - 2.6)], l: [V(0, 6, 8), V(0, 21, 12)], fov: [44, 56], d: 1.3, ease: 'out', ap: 0 }); }
        yield run(1.05, t => { if (!s.sk) { fx.light(V(0, 30, 4), ALT, 1400 + 1600 * ss(t, 0, .6), .06, 160); if (R() < .5) G.sky.flash?.(V(vr(.3), .9, .3 + vr(.2)).normalize(), 2, ODN); } }); D.yat = 0; diz(); h.bak = null; G.expT = 1;
        // ---- gok + odin + asama3_basi: Odin sahnesi (js/odin.js). 10-15 ve 19-23 söz motoruyla, 16-18 müziğin saatiyle; çekiç aynı saate göre titrer, kopar, ele uçar
        s.again = false; yield* odinScene(G, s, { sn: 'g10', an: 'odin', soz: { o3: 0, o5: 1, o4: 2 },
          her: (n, dt) => { mj.odin(n, dt); if (n > 9.3 || D.sunSon) b.sunK = Math.max(0, b.sunK - dt * 9); /* Odin gökte belirince Viktor'un güneşi söner */ if (D.goz) { const u = h.yz?.u; if (u) u[1] = Math.max(u[1], 1); } },
          once: function* (od, P) { const K = TK({
            // THOOOOOR!: gök gürültüsü; altın ışık sütunu iner
            'gok': function* () { P.h.kol = 1; P.h.k = .35; s.shot({ p: [V(-1.35, .70, -8.5), V(-1.25, .74, -8.4)], l: [V(0, 15, 40), V(0, 18, 40)], fov: [56, 52], d: 6, ease: 'lin', hand: .8, ap: 0 }); K.sk = 'Odindinleyen'; if (!s.sk) { au.play('thunder', null, 1.2); G.cam.shake(.7); } yield .3; },
            // gök gürültüsü kaleyi sarsar; Thor başını kaldırır; altın ışık büyür
            'gok#1': function* () { if (!s.sk) { au.play('thunder', null, 1); au.play('boomBig', null, .8); G.cam.shake(1); sars(G, .8); fx.debris(V(vr(4), 0, H0.z + 6), 10, 6, .16); } P.h.dik = .75; P.h.bas = -.45; P.h.k = .6; h.duygu = 'saskin'; yuzCek(0, 6); K.sk = 'Odindinleyen'; yield .9; },
            // Odin'in silueti gökte belirir
            'gok#2': function* () { D.sunSon = 1; P.h.g = 1; P.h.k = .95; sars(G, .3); s.shot({ p: [V(-1.35, .70, -8.5), V(-1.2, .76, -8.3)], l: [V(0, 17, 40), V(0, 20, 40)], fov: [54, 50], d: 6, ease: 'lin', hand: .6, ap: 0 }); K.sk = 'Odindinleyen'; yield 1.0; },
            // kıvılcımlar; damarlar yanmaya başlar
            'gok#3': function* () { P.h.kv = 1; h.arcF = 1; s.shot({ p: [V(1.9, .55, -3.9), V(1.6, .65, -4.1)], l: () => h.rig.world('chest'), fov: [42, 38], d: 6, hand: 1 }); K.sk = 'Odindinleyen'; yield .3; },
            'gok#4': () => { s.shot({ p: [V(1.4, .42, -8.8), V(1.25, .5, -8.5)], l: [V(0, 13, 20), V(0, 15, 20)], fov: [56, 52], d: 6, ease: 'lin', ap: 0 }); K.sk = 'Odindinleyen'; },
            // Thor gözlerini açar: "Baba…"
            'gok#5': function* () { D.goz = D.gk = 0; h.duygu = 'duygulu'; P.h.bas = -.5; yuzCek(1, 6); K.sk = 'Thorcokyakin'; yield .5; } }); yield* s.oyna('g10', 'gok', K); s.bit(K); },
          sonra: function* (od, P) { h.go('cine'); h.cc = 'look'; h.cbd = .6; h.cineF = null; h.duygu = 'azim'; b.pos.set(0, 0, 13); b.yaw = PI; b.untouch = true; b.jest('dur', .6); b.cineTurn = 0; b.donus(1); b.sgK = 1; const K = TK({
            // Viktor ilk kez geri adım atar
            'asama3_basi': function* () { vDur(b, PO.kork, .5); b.cineTurn = 0; s.shot({ p: [V(2.6, 1.3, 7.5), V(2.9, 1.5, 8.6)], l: () => b.aim(V()), fov: [44, 40], d: 2.6 }); yield run(1.5, t => { b.pos.z = 13 + 4.5 * ss(t, 0, 1.4); }); b.pos.z = 17.5; K.sk = 'Viktoryakin'; },
            // Thor Mjölnir'i kaldırır
            'asama3_basi#1': function* () { h.cc = 'call'; h.go('cine'); h.cbd = .35; h.cineF = fr => { if (h.t > .95) h.t = .95; fr[9] = Math.max(fr[9], -.05); fr[12] = Math.max(fr[12], .04); }; if (!s.sk) au.play('thunder', null, .8); s.shot({ p: [V(1.3, .6, H0.z + 2.9), V(1.1, .75, H0.z + 2.5)], l: () => h.rig.world('chest', V(0, .35, 0)), fov: [42, 38], d: 5, ap: .3 }); K.sk = 'Thorcokyakin'; yield .9; },
            // gözlerinden altın ışık yayılır
            'asama3_basi#2': function* () { h.eyF = 1.2; h.eySz = 1.3; yuzCek(1, 6); K.sk = 'Thorcokyakin'; yield .5; },
            // Odin son kez: Thor'un ardından göğe
            'asama3_basi#3': function* () { h.cc = 'look'; h.go('cine'); h.cbd = .7; h.cineF = null; s.shot({ p: [V(1.5, .42, H0.z - 2.8), V(1.3, .5, H0.z - 2.5)], l: [V(0, 13, 20), V(0, 15, 20)], fov: [56, 52], d: 6, ease: 'lin', ap: 0 }); K.sk = 'Odindinleyen'; yield .4; },
            // Odin'in silueti yavaşça kaybolur; Thor Viktor'a döner
            'asama3_basi#4': function* () { P.h.g = 0; P.h.k = 0; P.h.kol = 0; yield 1.8; h.eyF = .8; h.eySz = 0; yuzCek(0, 6); K.sk = 'Thoryakin'; } }); yield* s.oyna('g10', 'asama3_basi', K); s.bit(K);
            s.sk || G.ui.chapter('3. AŞAMA', 'Odin Force Uyanıyor', 'Yıldırımın artık altın. Bütün güçlerin katlandı.'); yield 1.4; } }); }
      s.again = false; s.cut(true); G.haunt = tik; mj.al(); b.sunK = 0; D.amb = null; D.goz = D.gk = D.sunSon = 0; h.setOdin(1); parcala(G, .12); sars(G, .2); h.pos.copy(H0); h.yaw = 0; h.gr = true; b.pos.set(0, 0, 17.5); b.yaw = PI; b.untouch = true; b.donus(1);
      b.pos.z = 17.5; h.hp = h.maxHp; h.duygu = null; G.cam.yaw = h.yaw = 0; G.cam.pitch = .1; G.cam.rl = G.cam.rv = 0; G.cam.kick = 0; /* denetim dönerken kamera Thor'un ardında, Viktor'a bakar */ s.cut(false, .8); s.as(4);
    }

    // ============================================================ AŞAMA 3 — ODIN FORCE
    let pk = .12; G.kotuSon = true; h.setOdin(1); D.amb = buyuSis(G, 1.1); D.lamba = .4; akim(G, 1); H.ac(2);
    yield* dovus(G, s, { n: 3, as: { bekle: .8 }, mus: 'm_viktor3', damla: 1, sz: [[2.2, 'asama3_dovus']],
      // gerçeklik parçalanmaya başlar: Viktor'un canı azaldıkça salon dağılır
      her: dt => { pk += (cl(.2 + .8 * (1 - b.hp / b.maxHp), 0, 1) - pk) * Math.min(1, dt * .8); parcala(G, pk); sars(G, .2 + .5 * pk); } });
    // ---- asama3_sonu: büyük Odin Force saldırısı; Viktor yere düşer, zırhındaki ışıklar söner
    G.kotuSon = false; h.minHp = 1; s.again = false; s.cut(true); temizB(G, b); G.ui.boss(null); H.tamam(2); const P = yerles(G, b, 7); b.untouch = true; b.yat = 0; b.jest('diz', .3); b.cineTurn = 0; h.duygu = 'bagir'; h.cc = 'call'; h.go('cine'); h.cbd = .25; h.cineF = fr => { if (h.t > .95) h.t = .95; fr[9] = Math.max(fr[9], -.05); fr[12] = Math.max(fr[12], .04); };
    s.shot({ p: [P(8.6, 1.5, .55), P(8.3, 1.3, .5)], l: () => h.rig.world('chest', V(0, .4, 0)), fov: [48, 52], d: 1.6, hand: 1.4 }); if (!s.sk) au.play('charge');
    yield run(1.3, (t, dt) => { const m = h.maceTip(); if (R() < dt * 30) fx.bolt(V(m.x + vr(5), 80, m.z + vr(5)), m, { w: .05, k: 8, seg: 80, jag: .06, br: 5, life: .22, sky: 1 }); fx.light(m, LC, 200, .06, 30); G.cam.shake(.03); });
    if (!s.sk) { const q = b.aim(V()); white(G, 1, .82, .44, .3); for (let i = 0; i < 5; i++) fx.bolt(V(q.x + vr(6), 90, q.z + vr(6)), q, { w: i ? .08 : .3, k: 9, seg: 96, jag: .05, br: 8, life: .6, sky: 1 }); fx.strike(b.pos.clone(), { pw: 1.6, l: .1 }); fx.burst(q, 6, CYAN, .8, 1.2); fx.shock(q, 3); fx.ring(b.pos.clone().setY(.1), 30, CYAN, 1.1); fx.ring(b.pos.clone().setY(.1), 16, CYAN, .7); fx.debris(b.pos.clone(), 26, 14, .28, 1, { r: 3 }); au.play('boomBig', null, 1.5); au.play('thunder', null, 1.2); G.cam.shake(1); G.slow(.3, 1); }
    D.amb = null; b.yigil(); b.powT = 0; D.lamba = 0; { const bz = b.pos.clone(), f = V(S(h.yaw), 0, C(h.yaw)); s.shot({ p: [P(-1.5, 3.4, .9), P(-2.2, 2.8, 1.1)], l: () => b.aim(V()).setY(.8), fov: [50, 44], d: 3.4 });
      yield run(2.6, t => { const k = ss(t, 0, .8); b.pos.copy(bz).addScaledVector(f, 3.5 * k); b.sonum(ss(t, .3, 2.2)); akim(G, 1 - .5 * ss(t, 0, 2.4)); }); b.pos.copy(bz).addScaledVector(f, 3.5); }
    b.sonum(1); h.cineF = null; h.cc = 'look'; h.cbd = .6; h.duygu = 'yorgun'; h.tutK = 'yer';
    { const P2 = yerles(G, b, 3.2), K = s.sahne({ kisi: { Viktor: kisiV(b) }, on: {
        // Viktor maskesinin arkasından Thor'a bakar
        'asama3_sonu#1': function* () { b.bas(1); basCek(s, b, P2, 4); yield 1.5; },
        // Thor bir süre sessiz kalır
        'asama3_sonu#2': function* () { h.duygu = 'huzun'; s.shot({ p: () => h.rig.world('head', V(.35, .02, 1.05)), l: () => h.rig.world('head', V(0, .05, 0)), fov: [30, 27], d: 3, ap: .7, hand: .5 }); yield 2.2; } } });
      yield* s.oyna('g10', 'asama3_sonu', K); s.bit(K);
      // ---- son_vurus: Thor son saldırısını gerçekleştirir; Viktor'un enerji sistemi çöker
      h.tutK = null; h.duygu = 'azim'; h.cc = 'call'; h.go('cine'); h.cbd = .5; h.cineF = fr => { if (h.t > .95) h.t = .95; fr[9] = Math.max(fr[9], -.05); fr[12] = Math.max(fr[12], .04); };
      s.shot({ p: [P2(6.2, 1.6, .5), P2(7.4, 2.2, .7)], l: [P2(1.6, 0, 1.5), P2(1.6, 0, 2.6)], fov: [46, 54], d: 3 }); if (!s.sk) { au.play('rise', null, .7); au.play('kutsal', null, .7); }
      yield run(1.8, (t, dt) => { const m = h.maceTip(); if (R() < dt * 26) fx.bolt(V(m.x + vr(6), 80, m.z + vr(6)), m, { w: .05, k: 8, seg: 80, jag: .06, br: 5, life: .22, sky: 1 }); fx.light(m, LC, 150 + 250 * t, .06, 34); G.cam.shake(.02 + .03 * t); });
      if (!s.sk) { const q = b.aim(V()).setY(1), m = h.maceTip(), tp = V(TP.x, TP.y + 2, TP.z); white(G, 1, .86, .5, 1.3); fx.bolt(m, q, { w: .4, k: 10, seg: 60, jag: .08, br: 6, life: .7 }); for (let i = 0; i < 6; i++) fx.bolt(V(q.x + vr(8), 90, q.z + vr(8)), q, { w: i ? .1 : .4, k: 9, seg: 96, jag: .05, br: 9, life: .8, sky: 1 }); for (let i = 0; i < 4; i++) fx.bolt(q, V(tp.x + vr(3), tp.y + vr(2), tp.z), { w: .12, k: 8, seg: 80, jag: .1, br: 6, life: .9 }); fx.burst(q, 12, CYAN, 1, 1.5); fx.shock(q, 3.4); fx.boom(tp, 3.4, CYAN); fx.ring(b.pos.clone().setY(.1), 44, CYAN, 1.4); au.play('boomBig', null, 1.6); au.play('thunder', null, 1.3); G.cam.shake(1); G.slow(.25, 1.2); }
      b.kill(); G.foes = []; D.lamba = null; akim(G, 0); sars(G, .5); h.cineF = null; h.cc = 'look'; h.cbd = .8; h.duygu = 'yorgun';
      // sistem çöker: tahta akan akımlar kopar, salonun yeşil ışığı söner
      s.shot({ p: [V(-9, 5, TP.z - 30), V(-7, 7, TP.z - 34)], l: [V(0, TP.y + 2, TP.z), V(0, TP.y + 3, TP.z)], fov: [50, 54], d: 5, ease: 'lin' });
      yield run(3.4, (t, dt) => { if (R() < dt * 9) { const q = V(TP.x + vr(10), R() * 9, TP.z - R() * 14); fx.sparks(q, 14, 9, MAGE, { up: 3 }); fx.boom(q, .5 + R() * .6, MAGE); au.play('crack', q, .5); } sars(G, .5 + .3 * S(t * 9)); G.cam.shake(.02); }); }
    // çöküş evrenlere yayılır: Sentinel orduları devre dışı kalır, cadı birliklerinin büyüleri çözülür, çoklu evrenin üzerindeki karanlık yayılma durur
    yield* evrenler(G, s);
    // ekran yazısı: VİKTOR YENİLMİŞTİR.
    H.kapat(); G.goal = null; if (!s.sk) { G.ui.gorevTamam(GOREV.g10.yazi.son_vurus[0], `Görev ${GOREV.g10.no} · ${GOREV.g10.ad}`); au.sting('win'); } s.music('m_iyi'); h.heal(200); h.minHp = 0; izYaz(G, `Görev tamamlandı: ${GOREV.g10.ad}`); xpVer(G, 110); s.put();
    s.shot({ p: [V(h.pos.x + 2.4, 1.2, h.pos.z - 3.4), V(h.pos.x + 2.0, 1.4, h.pos.z - 2.8)], l: () => h.rig.world('head'), fov: [40, 36], d: 5, ap: .4 }); yield 4.6;
    // ============================================================ İYİ SON
    yield* iyiSon(G, s);
    G.victory(); yield () => false;
  } finally {
    isinKapa(); mj?.sil(); if (G.clash) G.clash.end(); document.body.classList.remove('clash'); if (!b.free) vBirak(b); b.pl = null; b.donus(0); b.sonum(0); b.cbd = undefined; b.look = null;
    const S_ = set(G); if (S_.N?.taht) { sars(G, 0); parcala(G, 0); } h.cineF = null; h.cbd = undefined; h.arcF = 0; G.allies.clear(); telef(G);
  }
}
