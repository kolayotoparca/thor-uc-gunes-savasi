// Thor'un bitirici vuruşları (ağır vuruş tuşu, sersemlemiş düşmana): aileye göre koreografi, düşmanın tepkisi, sabit çekim ve efekt.
// Oyun kuralı eskisiyle aynıdır: tek hasar (göze/gövdeye), aynı ödüller, sürerken dokunulmazlık; yalnız görüntü ve zamanlama burada
import * as T from 'three';
import { clip, sample, pose, PN, BASE, solveHero } from './rig.js';
import { CYAN, EMB, DUST, LC, MAGE } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, R = Math.random, cl = T.MathUtils.clamp, wrap = a => Math.atan2(S(a), C(a)), VAR = f => (R() * 2 - 1) * f, UP = V(0, 1, 0);
const _e = new T.Euler(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _a = V(), _b = V(), _c = V(), _d = V(), KURU = { sw: V() };
const dog = (t, a, b) => cl((t - a) / (b - a), 0, 1), yum = (t, a, b) => { const x = dog(t, a, b); return x * x * (3 - 2 * x); }, yonV = y => V(S(y), 0, C(y)), bir = (B, k) => B.dn[k] ? false : (B.dn[k] = true);
const MORS = [.30, .12, .42], YSLS = [.10, .36, .18], MOR = [1.5, .45, 2.6], HAL = CYAN.map(v => v * .42), METAL = [.10, .10, .11];
// ---------------------------------------------------------------- ölçü: göğüs uzayı, el hedefi, çekicin ucu
// pozun göğüs kemiği (model uzayı): solveHero'nun ilk satırının aynısı
const gogus = (r, p) => { _e.set(p[3], p[4], p[5], 'YXZ'); _q.setFromEuler(_e); r.rot('hips', _q, _a.set(p[0], 1 + p[1], p[2])); r.eul('spine', p[6], p[7], p[8]); r.eul('chest', p[9], p[10], p[11]); };
// eli (15 sağ, 21 sol) dünya noktasına götür; kök: iskeletin yeri, yaw: yönü, olc: ölçeği
function elGit(r, p, kok, yaw, olc, i, Pw, k = 1) { gogus(r, p); _b.copy(Pw).sub(kok).applyAxisAngle(UP, -yaw).divideScalar(olc).sub(r.mp.chest).applyQuaternion(_q.copy(r.mq.chest).invert()); p[i] += (_b.x - p[i]) * k; p[i + 1] += (_b.y - p[i + 1]) * k; p[i + 2] += (_b.z - p[i + 2]) * k; }
// pozdaki çekiç ucunun model uzayındaki yeri (kuru çözüm: asıl çözüm kare sonunda yeniden yapılır)
function ucModel(h, p, out) { const r = h.rig; solveHero(r, p, KURU); return out.set(-.052, -.047, .66).applyQuaternion(r.mq.handR).add(r.mp.handR); }
// çekicin ucunu dünya noktasına çak: el hedefi aradaki fark kadar kayar (iki elle tutuyorsa sol el de)
function ucCak(h, p, X, k = 1) { if (k < .01) return; ucModel(h, p, _c).applyAxisAngle(UP, h.yaw).add(h.pos); _d.copy(X).sub(_c); if (_d.lengthSq() > 1.2) _d.setLength(1.1); _d.applyAxisAngle(UP, -h.yaw).applyQuaternion(_q.copy(h.rig.mq.chest).invert()).multiplyScalar(k); p[15] += _d.x; p[16] += _d.y; p[17] += _d.z; if (p[27] > .5) { p[21] += _d.x; p[22] += _d.y; p[23] += _d.z; } }
// ucun X'e değmesi için kökün olması gereken yer
const kokUc = (h, p, X, out) => out.copy(X).sub(ucModel(h, p, _c).applyAxisAngle(UP, h.yaw));
// ---------------------------------------------------------------- anahtar kareli iz: [t, değerler, geçiş] (0 yumuşak, 1 hızlanan, 2 yavaşlayan)
function izle(K, t, out) { let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1]; let x = dog(t, a[0], b[0]); x = b[2] === 1 ? x * x : b[2] === 2 ? 1 - (1 - x) * (1 - x) : x * x * (3 - 2 * x); for (let j = 0; j < out.length; j++) out[j] = a[1][j] + (b[1][j] - a[1][j]) * x; return out; }
// ---------------------------------------------------------------- çekim: yeri sabit, bakışı sönümlü. Sütunun, duvarın, zeminin içine girmez; oyun kamerasının olduğu yanda durur
function cekim(h, B, m, uz, yk, o = {}) {
  const G = h.G, W = G.world, a = B.a, yn = V(a.z, 0, -a.x), sd0 = _a.copy(G.cam.pos).sub(m).dot(yn) < 0 ? -1 : 1, ac0 = o.ac ?? 1.0, son = W.son;
  const bos = p => { _b.copy(p); if (W.collide(_b, .55, p.y) && _b.distanceToSquared(p) > .01) return false; for (let i = 1; i < 4; i++) { _b.lerpVectors(m, p, i / 4); _c.copy(_b); if (W.collide(_b, .3, _b.y) && _b.distanceToSquared(_c) > .01) return false; } return true; };
  let en = null; ara: for (const k of [1, .8, .62]) for (const sd of [sd0, -sd0]) for (const ac of [ac0, ac0 - .4, ac0 + .35]) { const p = V().copy(m).addScaledVector(a, C(ac) * uz * k).addScaledVector(yn, sd * S(ac) * uz * k).setY(yk); en = en || p; if (bos(p)) { en = p; break ara; } } W.son = son;
  B.kp = en; B.kl.copy(m); B.klT.copy(m); B.khz = o.hz || 7;
  G.cam.play({ p: () => B.kp, l: () => B.kl.lerp(B.klT, 1 - Math.exp(-B.khz * (G.cam.dt || 1 / 60))), fov: o.fov || [46, 42], d: o.d || 1.3, soft: .24, hand: .10 * (G.cam.shakeK ?? 1), ap: 0 });
}
// ---------------------------------------------------------------- ortak efekt ve kural
// darbe anı: parlama, kıvılcım, kısa donma; sarsıntı yalnız burada açılır (kamera ayarla kendi çarpar)
function carp(h, B, p, d, k, o = {}) { const G = h.G, fx = G.fx; fx.vurus(p, d, k, { c: o.c || CYAN, i: o.i || 1, s: o.s || 1 }); fx.glow(p, .32 + .36 * k, o.c || CYAN, .09, 1.5); if (k > .8) for (let i = 0; i < 5; i++) fx.bolt(p, V(p.x + VAR(1 + k), Math.max(.06, p.y + .3 + VAR(.9)), p.z + VAR(1 + k)), { w: .016, k: 5, seg: 10, jag: .28, life: .1 + R() * .08 }); /* çekirdek parlaması ve kısa yıldırım kolları */ fx.light(p, o.lc || LC, (60 + 80 * k) * (o.l ?? 1), .2, 14 + 8 * k); B.sT = G.time + .3; G.cam.shake(.14 + .24 * k); G.cam.darbe(d, .45 + .5 * k, o.rl || 0); G.input.rumble(Math.min(1, .5 + .35 * k), 90 + 110 * k); G.stop(o.dur ?? .045 + .045 * k); G.audio.play(k > .9 ? 'hitBig' : 'hit', p); }
// yere inen darbe: çatlak, toz halkası, yerde yayılan kısa şimşekler
function yer(G, p, r, k = 1) { const fx = G.fx, q = V(p.x, 0, p.z); fx.decal(q.x, q.z, r * .55, 2); fx.ring(q, r * 1.5, HAL, .45); fx.smoke(q, 8 + 8 * k, 4 + 3 * k, DUST, { size: 1 + .5 * k, life: 1.5, r: r * .25 }); fx.chips(q, 10 + 8 * k, 6 + 3 * k); fx.debris(q, 3 + 4 * k, 5 + 2 * k, .11 + .04 * k); fx.sparks(V(q.x, .15, q.z), 20 + 20 * k, 12 + 3 * k, CYAN, { up: 4 }); const n = Math.round(5 + 4 * k), a0 = R() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + (i + VAR(.6)) / n * 6.28, l = r * (.5 + R() * .7); fx.bolt(V(q.x + S(a) * .3, .09, q.z + C(a) * .3), V(q.x + S(a) * l, .07, q.z + C(a) * l), { w: .014, k: 3.4, seg: 24, jag: .18, life: .2 + R() * .22, br: 2, re: .05, del: R() * .05 }); } G.fiz.patla(V(q.x, 0, q.z), 6, 5); G.after(.09, () => { fx.ring(q, r * 2.1, DUST.map(v => v * 1.5), .5); fx.smoke(q, 4 + 4 * k, 6 + 3 * k, DUST, { size: 1.3 + .5 * k, life: 1.8, r: r * .5 }); }); }
// Sentinel'in enerji çekirdeği: parlar, titreyerek söner; kor ve is bırakır
function cekirdekSon(G, p, s) { const fx = G.fx; fx.glow(p, 1.4 * s, EMB, .15, 1.5); for (let i = 1; i < 5; i++) G.after(.07 * i + R() * .03, () => { fx.glow(p, (1.15 - i * .22) * s, EMB, .07, 1.2 - i * .2); fx.sparks(p, 8, 9, EMB, { up: 3 }); if (i > 1) fx.smoke(V(p.x, p.y + .2, p.z), 2, 1.5, [.05, .05, .055], { size: 1.1 * s, life: 1.6, up: 2.2 }); if (i === 4) fx.embers(p, 16, .9 * s, EMB, { life: 1, up: 1.6 }); }); }
// cadı: mor-yeşil sis ve kıymıklar savrulduğu yol boyunca dağılır
function cadiDagil(G, p, d, c) { const fx = G.fx; fx.ring(p, 2.4, c.map(v => v * .6), .35, d); fx.ring(V(p.x, .06, p.z), 3.2, MOR.map(v => v * .35), .5); for (let i = 1; i < 5; i++) G.after(.06 * i, () => { const q = V(p.x + d.x * i * .9, Math.max(.3, p.y + .25 * i - .08 * i * i), p.z + d.z * i * .9); fx.smoke(q, 3, 2.2, i & 1 ? MORS : YSLS, { size: .8 + .12 * i, life: 1.1, r: .3, up: 1.2 }); fx.chips(q, 4, 5, i & 1 ? [.42, .18, .58] : [.16, .5, .26], { size: .05 }); if (i < 3) fx.sparks(q, 6, 6, i & 1 ? MOR : c); }); }
// öldüren darbe: sayılar eski bitiricinin aynısı
function oldur(h, B, yon) { const G = h.G, e = B.e; if (!B.kayip && !e.dead && !e.free) { const hp = e.type === 'tac' ? e.maxHp * .34 : e.hp + 60, d = V(yon.x, 0, yon.z); e.floor = 0; e.rec = d.clone(); e.hit(hp / (e.rig ? 2.2 : 1.6) * 1.01, e.aim(V()), { kind: 'm', poise: 0, dir: d }); } h.hits += 5; h.comboT = 3; h.heal(10); h.storm = Math.min(100, h.storm + 25); h.ult = Math.min(100, h.ult + 9); G.stat.fin = (G.stat.fin || 0) + 1; G.xp?.(8); B.vur = 1; }
// yaklaşma: kısa bir şimşek atılışı; havadaysa yere iner
function yaklas(h, B, t, P1, yw) { const G = h.G, k = dog(t, 0, B.Ta), e = 1 - (1 - k) ** 2.2; h.pos.lerpVectors(B.p0, P1, e); h.pos.y += S(k * Math.PI) * Math.min(.3, B.d0 * .05); h.yaw = B.y0 + wrap(yw - B.y0) * yum(k, 0, .75); if (k < 1 && B.d0 > 1.5) { const c = h.rig.world('chest'); if (R() < .8) G.fx.p(0, c.x + VAR(.3), c.y + VAR(.6), c.z + VAR(.3), VAR(2), VAR(1), VAR(2), .3, .018, .004, 1, 0, CYAN.map(v => v * 1.4)); if (R() < .5) G.fx.bolt(h.arcP(), _a.copy(B.p0).lerp(h.pos, .6).setY(.06 + R() * 1.4).clone(), { w: .016, k: 4.5, seg: 12, jag: .2, life: .12 }); } }
// bitiş: denetim hemen geri gelir
function bit(h, B, hop) { const G = h.G; G.cam.stop(.55); h.go('free'); h.flying = false; h.inv = .55; h.bsw = 0; if (hop) { h.gr = false; h.airT = .2; h.vel.copy(hop); } else { h.gr = true; h.pos.y = 0; h.vel.set(0, 0, 0); } birak(h, B); h.bs = null; }
function birak(h, B) { const G = h.G, e = B.e; if (B.cf && e.cineF === B.cf) { e.cineF = null; e.havaY = 0; } if (B.kal) kalkan(G, B, 0, 0); if (B.bf && e.bitF === B.bf && !e.dead && B.kuy === undefined) { B.kuy = G.time; B.gs = [...B.gv]; } }
// ---------------------------------------------------------------- insan boyu düşman: pozu ve yeri bitirici sürer (cineF kancası, cadi.js)
function tut(h, B) { const e = B.e; B.ef = new Float32Array(e.bl.out); B.f0 = new Float32Array(B.ef); e.cineK = 'bit' + B.id; e.havaY = 1; e.vel.set(0, 0, 0); e.kv.set(0, 0, 0); e.wv.set(0, 0, 0);
  B.cf = e.cineF = (f, dt, q) => { if (h.bs !== B || h.st !== 'bitir' || q.dead && !(h.G.time < B.olT)) { if (q.cineF === B.cf) q.cineF = null; q.havaY = 0; return false; } f.set(B.ef); q.bd = .06; q.sp = q.sp || 1e-6; /* her karede çözülsün */ q.vel.set(0, 0, 0); q.kv.set(0, 0, 0); return true; }; }
const ekok = e => _d.set(e.pos.x, e.pos.y + (e.hy || 0), e.pos.z);
// ilk darbede kalkan elden uçar (kılıçlı muhafız, Kale Şövalyesi)
function kalkanAt(G, e, d) { for (const w of e.w || []) if (w.userData?.n === 'kalkan' && w.visible) { try { G.fiz.parca(w, 9, V(d.x * 5 + VAR(1), 4.6, d.z * 5 + VAR(1))); } catch { } w.visible = false; G.audio.play('clang', e.pos, .8); G.fx.sparks(e.aim(V()), 14, 9, EMB); } }
// ---------------------------------------------------------------- dev (Sentinel): pozu bitirici sürer (bitF kancası, foes.js). Sağ kalırsa (Boynuzlu) sersem duruşuna yumuşakça döner
function devTut(h, B) { const G = h.G, e = B.e; B.g0 = [...e.v]; B.gv = [...e.v];
  B.bf = e.bitF = q => { if (h.bs === B && h.st === 'bitir') return B.gv; if (B.kuy === undefined || q.bitF !== B.bf) { if (q.bitF === B.bf) q.bitF = null; return null; } const k = (G.time - B.kuy) / .9; if (!(k >= 0 && k < 1)) { q.bitF = null; return null; } const z = k * k * (3 - 2 * k); for (let i = 0; i < 11; i++) B.gv[i] = B.gs[i] + (SERSEM[i] - B.gs[i]) * z; return B.gv; }; }
// devin gözü (enerji çekirdeği): yüzeydeki merkezi ve baktığı yön
const goz = (e, X, n) => { n.set(0, 0, 1).applyQuaternion(e.rig.mq.torso).applyAxisAngle(UP, e.yaw); return e.aim(X).addScaledVector(n, -.12 * e.s); };
// devin gövdesi kemik uzayında bir elipsoit: dünya yönü 'yon'a bakan yüzey noktası (ör. tepe)
const GM = V(0, 1.8, -.05), GR = [2.0, 1.9, 1.42], SERSEM = [-1.25, .72, 0, .10, -2.6, .6, 2.6, 3.2, .7, 1.4, 0];
function govde(e, yon, out) { const r = e.rig, q = r.mq.torso; _a.copy(yon).applyAxisAngle(UP, -e.yaw).applyQuaternion(_q2.copy(q).invert()); const l = Math.hypot(_a.x * GR[0], _a.y * GR[1], _a.z * GR[2]) || 1; return out.set(_a.x * GR[0] * GR[0] / l, _a.y * GR[1] * GR[1] / l, _a.z * GR[2] * GR[2] / l).add(GM).applyQuaternion(q).add(r.mp.torso).multiplyScalar(e.s).applyAxisAngle(UP, e.yaw).add(e.pos); }
// cadının büyü kalkanı: yeşil küre ve önünde mühür; kırılınca genişleyip söner
function kalkan(G, B, k, r) { const K = G.bkK || (G.bkK = { sh: G.fx.shell(MAGE), sg: G.fx.sigil(MAGE) }), c = B.c || MAGE; if (k > .01) { K.sh.u.uEC.value.set(c[0] * .75, c[1] * .75, c[2] * .75); K.sg.m.material.uniforms.uC.value.set(c[0], c[1], c[2]); } K.sh.set(B.km, r * 1.2, k * .9); K.sg.set(_c.copy(B.km).addScaledVector(B.a, r * 1.22), B.kq, r * .85, k * 1.3); for (const q of K.sh.u.uH.value) q.w *= .86; B.kal = k > .01; return K; }
const KUR = {}, TIK = {};
// ================================================================ İNSAN BOYU BİRLİK (kül muhafızı)
// A: alçak süpürme ayaklarını yerden keser; havada yatay kalan gövdeye iki elle indirme, yere çakar
const MA = clip(1.25, [
  [0, { h: [.05, -.36, .04, .34, .95, 0], s: [.16, .34, 0], c: [.16, .56, 0], n: [-.12, -.6, 0], R: [.38, -.22, .16], W: [.85, -.12, -.5], L: [.18, -.05, .34], FR: [-.26, .09, -.34, -.1, -.7], FL: [.18, .09, .26, 0, .25] }],
  [.10, { h: [.02, -.36, .22, .30, .10, 0], s: [.1, -.05, 0], c: [.06, -.12, 0], n: [-.1, .1, 0], R: [-.02, -.24, .55], W: [.25, -.28, .93], L: [.36, -.02, .14] }],
  [.18, { h: [-.03, -.24, .24, .10, -.75, 0], s: [-.04, -.26, 0], c: [-.04, -.44, 0], n: [0, .55, 0], R: [-.48, .06, .26], W: [-.94, .18, .1], L: [.42, .04, -.12], FL: [.18, .09, .42, 0, .1], tR: .4 }],
  [.26, { h: [0, -.12, .16, -.05, -.60, 0], s: [-.12, -.2, 0], c: [-.16, -.32, 0], n: [.08, .5, 0], R: [-.40, .36, .10], W: [-.5, .8, -.3], L: [.30, .30, .10], g: .5 }],
  [.34, { h: [0, .04, .10, -.22, -.42, 0], s: [-.26, -.14, 0], c: [-.34, -.20, 0], n: [.18, .42, 0], R: [-.09, .63, -.04], W: [.02, .15, -.98], L: [.05, .59, .15], g: 1, FR: [-.21, .09, -.34, -.25, -.6], FL: [.15, .22, .22, .1, 0], tR: .5 }],
  [.44, { h: [0, .08, .10, -.26, -.40, 0], R: [-.09, .65, -.06] }],
  [.53, { h: [.02, -.46, .30, .58, .06, 0], s: [.38, .04, 0], c: [.36, .04, 0], n: [-.46, 0, 0], R: [-.20, .20, .52], W: [-.13, .48, .87], L: [-.04, .10, .41], g: 1, FL: [.17, .09, .58, 0, 0], FR: [-.20, .10, -.32, -.6, -.5], tR: .8 }],
  [.84, { h: [.02, -.40, .28, .48, .06, 0], R: [-.20, .20, .55], W: [-.13, .45, .88], L: [-.04, .10, .44] }],
  [1.02, { h: [0, -.16, .20, .12, -.2, 0], s: [.08, 0, 0], c: [.06, -.1, 0], n: [-.1, .1, 0], R: [-.30, .02, .34], W: [-.3, .75, .5], L: [.26, -.08, .30], g: 0, FL: [.16, .09, .40, 0, 0], FR: [-.20, .09, -.26, 0, -.6], tR: 0 }],
  [1.25, { ...BASE }]]);
// B: çeneye kanca havaya kaldırır; Thor olduğu yerde dönüp düşen gövdeyi yatay vuruşla savurur
const MB = clip(1.1, [
  [0, { h: [0, -.42, -.06, .46, -.5, 0], s: [.22, -.22, 0], c: [.18, -.32, 0], n: [-.42, .6, 0], R: [-.36, -.30, -.10], W: [-.25, -.65, -.7], L: [.26, -.06, .30], FR: [-.26, .09, -.34, 0, -.8], FL: [.19, .09, .26, 0, .1], tR: .3 }],
  [.10, { h: [0, -.02, .12, -.10, .35, 0], s: [-.12, .18, 0], c: [-.2, .3, 0], n: [-.3, -.3, 0], R: [-.08, .34, .44], W: [-.05, .94, .34], L: [.38, -.16, -.02], FR: [-.20, .12, -.28, -.6, -.5], FL: [.16, .09, .34, 0, 0], tR: .8 }],
  [.20, { h: [0, .06, .08, -.18, .55, 0], s: [-.14, .2, 0], c: [-.22, .32, 0], n: [-.3, -.35, 0], R: [-.02, .60, .12], W: [.25, .95, -.1], L: [.40, -.12, -.04], FR: [-.19, .12, -.22, -.3, -.6], FL: [.15, .10, .30, 0, 0] }],
  [.32, { h: [0, -.24, .04, .14, .1, 0], s: [.06, -.1, 0], c: [.02, -.35, 0], n: [-.1, .3, 0], R: [-.52, .06, .06], W: [-.96, .1, -.15], L: [.30, .02, .26], FR: [-.26, .09, -.16, 0, -.5], FL: [.22, .09, .20, 0, .3], tR: 0 }],
  [.46, { h: [.03, -.26, .22, .18, .25, 0], s: [.1, .2, 0], c: [.08, .36, 0], n: [-.05, -.25, 0], R: [-.06, .10, .56], W: [-.25, .06, .97], L: [.36, -.16, 0], FL: [.17, .09, .50, 0, 0], FR: [-.22, .1, -.34, -.5, -.4], tR: .6 }],
  [.56, { h: [.05, -.24, .24, .14, .70, .02], s: [.12, .42, -.05], c: [.08, .55, -.05], n: [0, -.55, 0], R: [.34, .06, .36], W: [.93, .1, .28], L: [.32, -.2, -.16] }],
  [.74, { h: [.05, -.20, .22, .10, .66, .02], c: [.06, .5, 0], R: [.40, .08, .20], W: [.78, .32, -.5] }],
  [1.1, { ...BASE }]]);
// muhafızın tepkileri. YER: cadi.js'teki yerde yatışın aynısı (ölüm pozu onunla sürer)
const GA1 = pose({ h: [0, -.02, 0, -.55, .25, .30], s: [.25, 0, .05], c: [.2, .1, 0], n: [.35, .1, .1], R: [-.50, .10, .30], W: [-.8, .3, .3], L: [.52, .16, .28], FR: [-.02, .62, .50, .7, 0], FL: [.34, .86, .58, .8, .3], k: .3, sl: .8 }),
  GA2 = pose({ h: [0, -.18, -.10, -1.30, 0, .10], s: [.30, 0, .04], c: [.12, .08, 0], n: [.45, .15, .1], R: [-.56, .30, .10], W: [-.8, .3, .3], L: [.56, .36, .08], FR: [-.18, 1.10, .55, .3, 0], FL: [.20, 1.25, .42, .4, .2], k: .3, sl: .8 }),
  GA3 = pose({ h: [0, -.14, -.12, -1.45, 0, .06], s: [.05, 0, .04], c: [-.05, .08, 0], n: [.35, .15, .1], R: [-.50, .28, .20], W: [-.8, .3, .3], L: [.50, .30, .20], FR: [-.18, .96, .62, .5, 0], FL: [.20, 1.06, .52, .6, .2], k: .3, sl: .8 }),
  GAv = pose({ h: [0, -.80, -.38, -1.47, .10, .05], s: [0, 0, .04], c: [.10, .05, .04], n: [.50, .2, .10], R: [-.50, .25, .20], W: [-.8, .5, .1], L: [.48, .30, .20], FR: [-.20, .50, .50, .5, -.3], FL: [.22, .56, .60, .4, .4], k: .2, sl: .8 }),
  YER = pose({ h: [0, -.82, -.40, -1.47, .10, .05], s: [.02, 0, .04], c: [0, .05, .04], n: [.30, .35, .10], R: [-.52, -.12, .02], W: [-.8, .5, .1], L: [.48, .10, .06], FR: [-.20, .16, .40, .7, -.3], FL: [.22, .13, .52, .4, .4], k: .4, sl: .8 }),
  GB1 = pose({ h: [0, 0, -.06, -.45, 0, 0], s: [-.2, 0, 0], c: [-.25, 0, 0], n: [-.5, 0, 0], R: [-.5, .30, .05], W: [-.7, .6, .2], L: [.5, .34, .05], FR: [-.14, .02, .12, .5, -.1], FL: [.14, .06, .20, .6, .1], k: .3, sl: .8 }),
  GB2 = pose({ h: [0, 0, -.25, -.95, 0, .1], s: [-.18, 0, .05], c: [-.25, .1, 0], n: [.35, .15, .1], R: [-.52, .16, -.02], W: [-.8, .3, .3], L: [.50, .24, .02], FR: [-.20, .48, .18, .5, 0], FL: [.20, .70, .10, .6, .2], k: .3, sl: .8 });
KUR.insan = (h, B) => { const G = h.G, e = B.e, a = B.a; B.sc = e.s || 1; /* iri gövde (Kale Şövalyesi): ölçüler boyla büyür */ B.O = e.pos.clone().setY(0); B.yw = Math.atan2(-a.x, -a.z); B.ye = Math.atan2(a.x, a.z); B.Ta = cl(B.d0 / 22, .10, .22); B.P1 = V().copy(B.O).addScaledVector(a, B.v ? 1.12 + (B.sc - 1) * .3 : 1.36); G.world.collide(B.P1, .4, 0); tut(h, B);
  const c1 = B.Ta + .10; B.sg = V(-C(B.yw), 0, S(B.yw)); /* Thor'un sağı: süpürme yönü */ B.ys = Math.atan2(B.sg.x, B.sg.z);
  B.gk = B.v ? { K: [{ t: 0, p: B.f0 }, { t: c1, p: B.f0 }, { t: c1 + .08, p: GB1 }, { t: c1 + .24, p: GB2 }, { t: c1 + 1, p: GB2 }] } : { K: [{ t: 0, p: B.f0 }, { t: c1, p: B.f0 }, { t: c1 + .12, p: GA1 }, { t: c1 + .28, p: GA2 }, { t: c1 + .42, p: GA3 }, { t: c1 + .47, p: GAv }, { t: c1 + .60, p: YER }, { t: c1 + 2, p: YER }] };
  cekim(h, B, V().copy(B.O).addScaledVector(a, .6).setY(1.0), 4.6, 1.5, { fov: [47, 43] }); };
TIK.insan = (h, B, dt, fr) => {
  const G = h.G, fx = G.fx, e = B.e, t = B.t, a = B.a, Ta = B.Ta, tt = t - Ta, c1 = Ta + .10, O = B.O, can = !B.kayip && !B.vur;
  if (t < Ta) yaklas(h, B, t, B.P1, B.yw); else { h.pos.copy(B.P1); h.yaw = B.yw; }
  if (!B.v) { // ---- A: süpür ve çak
    const c2 = Ta + .53; sample(MA, Math.max(0, tt), fr);
    // muhafız: darbeye dek Thor'a döner; süpürülünce havalanıp yan döner, göğsü Thor'un önüne gelir
    if (B.vur && !B.kayip && G.time < B.olT) sample(B.gk, t, B.ef); /* çakılınca kollar bacaklar bir an savrulur, sonra serilir */
    if (can) { sample(B.gk, t, B.ef); const x = dog(t, c1, c2), k = yum(t, c1, c2 - .08); e.pos.x = O.x + B.sg.x * .75 * B.sc * k; e.pos.z = O.z + B.sg.z * .75 * B.sc * k; e.pos.y = t < c1 ? 0 : t < c2 ? (x < .55 ? .30 * (1 - ((x - .55) / .55) ** 2) : .30 - .22 * ((x - .55) / .45) ** 2) / (B.sc * B.sc) : .08 * (1 - dog(t, c2, c2 + .04)); /* ağır gövde daha az havalanır */ if (t < c1) e.yaw += wrap(B.ye - e.yaw) * (1 - Math.exp(-16 * dt)); else e.yaw = B.ye + wrap(B.ys - B.ye) * yum(t, c1, c1 + .30); }
    // çekiç: süpürürken bacaklara, inerken göğse değer
    ucCak(h, fr, _b.set(O.x, .30 * B.sc, O.z), yum(t, c1 - .07, c1) * (1 - yum(t, c1 + .02, c1 + .09)));
    if (t > c2 - .06) { B.X2 = B.X2 || V(O.x, .25, O.z); if (!B.kayip && e.rig.root.visible) e.rig.world('chest', _a.set(0, .02, .14), B.X2); ucCak(h, fr, B.X2, yum(t, c2 - .06, c2) * (1 - yum(t, c2 + .22, c2 + .40))); }
    B.sw = tt > .03 && tt < .22 || tt > .40 && tt < .60; if (tt > .02 && bir(B, 'w1')) G.audio.play('whoosh'); if (tt > .42 && bir(B, 'w2')) G.audio.play('whooshBig');
    if (t >= c1 && bir(B, 'c1')) { const p = V(O.x, .32, O.z); carp(h, B, p, B.sg, .45, { dur: .045, l: .35 }); kalkanAt(G, e, B.sg); fx.smoke(V(O.x, .05, O.z), 4, 3, DUST, { size: .7, life: .9 }); fx.chips(p, 6, 5); if (can) { e.hitF = 1; e.rk2 = 1; } }
    if (t >= c2 && bir(B, 'c2')) { const p = B.X2.clone(); carp(h, B, p, V(0, -1, 0), 1.25, { dur: .11 }); G.slow(.3, .26); oldur(h, B, V(-a.x, 0, -a.z)); if (e.dead && !B.kayip) { e.olm = 2; e.tvl = null; e.pos.y = 0; B.olT = G.time + .16; } yer(G, p, 3.0, 1); G.audio.play('slam', p); G.audio.play('thunder', p, .6); fx.bolt(V(p.x + VAR(5), 70, p.z + VAR(5)), p, { w: .06, k: 6, seg: 56, jag: .08, br: 3, life: .24, sky: 1 }); fx.smoke(p, 8, 4, [.085, .08, .076], { size: .9, life: 1.2, r: .5 }); }
    if (t > c2 && t < c2 + .3 && R() < .5) { const p = h.maceTip(); fx.bolt(p, V(p.x + VAR(1.6), .05, p.z + VAR(1.6)), { w: .016, k: 5, seg: 12, jag: .24, life: .12 }); }
    B.klT.copy(O).addScaledVector(a, .55).setY(1.0 - .25 * yum(t, c2 - .1, c2 + .1)); if (tt > .98) bit(h, B);
  } else { // ---- B: kaldır ve savur
    const c2 = c1 + .36, x = t - c1; sample(MB, Math.max(0, tt), fr); if (tt > .20) h.yaw = B.yw - 6.2832 * yum(tt, .20, .44);
    if (can) { sample(B.gk, t, B.ef); e.pos.x = O.x; e.pos.z = O.z; e.pos.y = x > 0 ? Math.max(0, 5 * x - 13.9 * x * x) : 0; e.yaw += wrap(B.ye - e.yaw) * (1 - Math.exp(-16 * dt)); }
    B.X1 = B.X1 || V(O.x + a.x * .28 * B.sc, 1.28 * B.sc, O.z + a.z * .28 * B.sc); ucCak(h, fr, B.X1, yum(t, c1 - .06, c1) * (1 - yum(t, c1 + .02, c1 + .08)));
    if (t > c2 - .06) { B.X2 = B.X2 || V(O.x, 1.3, O.z); if (!B.kayip && !B.vur && e.rig.root.visible) e.rig.world('chest', _a.set(0, 0, .12), B.X2); ucCak(h, fr, B.X2, yum(t, c2 - .06, c2) * (1 - yum(t, c2 + .03, c2 + .10))); }
    B.sw = tt > .02 && tt < .24 || tt > .30 && tt < .60; if (tt > .02 && bir(B, 'w1')) G.audio.play('whoosh'); if (tt > .24 && bir(B, 'w2')) G.audio.play('spin'); if (tt > .40 && bir(B, 'w3')) G.audio.play('whooshBig');
    if (t >= c1 && bir(B, 'c1')) { carp(h, B, B.X1, V(-a.x * .3, 1, -a.z * .3).normalize(), .6, { dur: .05, l: .4 }); kalkanAt(G, e, V(-a.x, 0, -a.z)); fx.chips(B.X1, 6, 5); if (can) { e.hitF = 1; e.rk2 = 1; } }
    if (t >= c2 && bir(B, 'c2')) { const p = B.X2.clone(), d = V(-a.x, 0, -a.z); carp(h, B, p, d, 1.3, { dur: .11 }); G.slow(.3, .26); oldur(h, B, d); if (e.dead && !B.kayip) { e.cineF = null; e.havaY = 0; if (e.tvl) e.tvl.set(d.x * 12, 3.4, d.z * 12); e.spv = -6; } fx.ring(p, 3.4, HAL, .35, a); G.audio.play('thunder', p, .6); for (let i = 0; i < 4; i++) fx.bolt(p, V(p.x + d.x * (1.5 + i) + VAR(.8), Math.max(.06, p.y + VAR(1.2) - i * .3), p.z + d.z * (1.5 + i) + VAR(.8)), { w: .03, k: 6, seg: 20, jag: .16, life: .22 + i * .03, br: 1 }); for (let i = 1; i < 5; i++) G.after(.03 * i, () => fx.smoke(V(O.x + d.x * i * 1.3, .05, O.z + d.z * i * 1.3), 2, 3, DUST, { size: .8, life: 1 })); G.fiz.patla(V(p.x, 0, p.z), 6, 5); }
    B.klT.copy(O).addScaledVector(a, .5).setY(1.15 + .2 * yum(t, c1, c1 + .2)); if (tt > .84) bit(h, B);
  }
};
// ================================================================ TANINMAYAN DÜŞMAN: yaklaş, iki elle indir
KUR.genel = (h, B) => { const G = h.G, e = B.e, a = B.a, r = e.rad || .5; B.O = e.pos.clone().setY(0); B.yw = Math.atan2(-a.x, -a.z); B.Ta = cl(B.d0 / 22, .12, .24); B.P1 = V().copy(B.O).addScaledVector(a, r + 1.15); G.world.collide(B.P1, .4, 0); B.X2 = e.aim(V()); B.X2.y = Math.min(B.X2.y, 1.5); cekim(h, B, V().copy(B.O).addScaledVector(a, .6).setY(1.1), 4.8 + r * 2, 1.6, { fov: [47, 43] }); };
TIK.genel = (h, B, dt, fr) => { const G = h.G, e = B.e, t = B.t, a = B.a, Ta = B.Ta, tt = t - Ta, c2 = Ta + .23; if (t < Ta) yaklas(h, B, t, B.P1, B.yw); else { h.pos.copy(B.P1); h.yaw = B.yw; } sample(MA, .30 + Math.max(0, tt), fr); if (!B.kayip && !B.vur) { e.aim(B.X2); B.X2.y = Math.min(B.X2.y, 1.5); } ucCak(h, fr, B.X2, yum(t, c2 - .06, c2) * (1 - yum(t, c2 + .2, c2 + .36))); B.sw = tt > .08 && tt < .30; if (tt > .10 && bir(B, 'w')) G.audio.play('whooshBig');
  if (t >= c2 && bir(B, 'c2')) { const p = B.X2.clone(); carp(h, B, p, V(-a.x * .5, -.8, -a.z * .5), 1.3, { dur: .11 }); G.slow(.3, .26); oldur(h, B, V(-a.x, 0, -a.z)); yer(G, V(p.x, 0, p.z), 3, 1); G.audio.play('slam', p); G.audio.play('thunder', p, .6); G.fx.bolt(V(p.x + VAR(5), 70, p.z + VAR(5)), p, { w: .06, k: 6, seg: 56, jag: .08, br: 3, life: .24, sky: 1 }); } if (tt > .66) bit(h, B); };
// ================================================================ CADI: büyü kalkanını kır, yıldırımla bitir
const CA = clip(1.3, [
  [0, { h: [0, -.06, -.01, -.05, -.06, 0], c: [-.10, 0, 0], R: [-.06, .50, .30], W: [.04, .95, .20], L: [.07, .33, .31], g: 1 }],
  [.09, { h: [0, .02, -.06, -.20, -.42, 0], s: [-.22, -.14, 0], c: [-.30, -.20, 0], n: [.16, .42, 0], R: [-.09, .62, -.04], W: [.02, .15, -.98], L: [.05, .58, .15], g: 1, FR: [-.21, .09, -.34, -.15, -.6], FL: [.15, .22, .14, .1, 0], tR: .4 }],
  [.17, { h: [0, .05, -.05, -.23, -.40, 0] }],
  [.25, { h: [.01, -.12, .12, .16, -.15, 0], s: [.10, -.04, 0], c: [.06, -.06, 0], n: [-.2, .15, 0], R: [-.16, .50, .40], W: [-.08, .80, .58], L: [0, .42, .34], g: 1, FL: [.17, .09, .40, 0, 0], FR: [-.2, .10, -.30, -.3, -.55], tR: .5 }],
  [.34, { h: [.02, -.26, .22, .38, .04, 0], s: [.28, .03, 0], c: [.26, .03, 0], n: [-.4, 0, 0], R: [-.20, .20, .52], W: [-.13, .30, .95], L: [-.04, .10, .42], g: 1, FL: [.17, .09, .52, 0, 0], FR: [-.20, .10, -.30, -.5, -.5] }],
  [.50, { h: [0, -.14, .10, .14, -.35, 0], s: [.06, -.1, 0], c: [.02, -.25, 0], n: [-.05, .3, 0], R: [-.40, -.10, -.06], W: [-.3, -.3, -.9], L: [.10, .24, .56], g: 0, k: .2, FL: [.15, .09, .46, 0, 0], FR: [-.22, .10, -.36, -.4, -.4] }],
  [.64, { h: [0, -.14, .04, -.06, -.3, 0], s: [-.06, -.05, 0], c: [-.10, -.12, 0], n: [-.30, .15, 0], R: [-.20, .64, 0], W: [0, 1, .06], L: [.12, .44, .50], k: .9, FL: [.18, .09, .36, 0, .15], FR: [-.24, .09, -.30, 0, -.7], tR: 0 }],
  [.94, { h: [0, -.12, .04, -.08, -.3, 0], R: [-.20, .66, 0] }],
  [1.03, { h: [0, -.10, .02, .06, -.15, 0], s: [.04, 0, 0], c: [.04, -.1, 0], n: [-.1, .1, 0], R: [-.30, .30, .20], W: [-.2, .8, .5], L: [.14, .28, .58], k: .1 }],
  [1.3, { ...BASE }]]);
// B: kalkanı kırdıktan sonra çekicin başını göğsüne dayar; yıldırım çekicin üstünden iner
const CB = clip(1.3, [...CA.K.slice(0, 5).map(k => [k.t, { h: [...k.p.slice(0, 6)], s: [...k.p.slice(6, 9)], c: [...k.p.slice(9, 12)], n: [...k.p.slice(12, 15)], R: [...k.p.slice(15, 18)], W: [...k.p.slice(18, 21)], L: [...k.p.slice(21, 24)], g: k.p[27], FR: [...k.p.slice(30, 35)], FL: [...k.p.slice(35, 40)], tR: k.p[41] }]),
  [.50, { h: [.02, -.19, .08, .16, .10, 0], s: [.08, .06, 0], c: [.08, .10, 0], n: [-.24, -.08, 0], R: [-.06, .10, .53], W: [.02, .02, 1], L: [.06, .07, .43], g: 1, FR: [-.25, .10, -.46, -.25, -.7], FL: [.18, .09, .36, 0, .05], tR: .4 }],
  [.64, { h: [.02, -.16, .10, .10, .10, 0], R: [-.06, .16, .54], W: [.02, .14, .99], L: [.06, .13, .44] }],
  [.94, { h: [.02, -.17, .10, .12, .10, 0] }],
  [1.03, { h: [.02, -.22, .04, .22, .08, 0], R: [-.08, .10, .50], W: [.02, -.05, 1], L: [.05, .06, .40] }],
  [1.3, { ...BASE }]]);
const CW1 = pose({ h: [0, -.08, -.04, -.06, -.30, 0], s: [-.04, -.10, 0], c: [-.06, -.15, 0], n: [-.02, .35, 0], R: [-.34, .06, .06], W: [-.25, .93, .25], L: [.10, .28, .50], g: 0, k: 0, FR: [-.20, .09, -.26, 0, -.5], FL: [.14, .09, .16, 0, .1], sl: .9 }),
  CW2 = pose({ h: [0, -.12, -.16, -.32, .10, .05], s: [-.20, 0, 0], c: [-.28, .1, 0], n: [-.40, -.1, .1], R: [-.56, .30, -.10], W: [-.7, .5, -.3], L: [.56, .34, -.08], k: .2, FR: [-.18, .09, -.40, 0, -.4], FL: [.20, .22, .06, .3, .2], sl: .9 }),
  CW3 = pose({ h: [0, -.02, 0, -.14, 0, 0], s: [-.06, 0, 0], c: [-.10, 0, 0], n: [-.50, .08, 0], R: [-.12, .30, .22], W: [-.3, .5, .8], L: [.12, .30, .22], k: .8, FR: [-.12, .03, -.04, .55, -.1], FL: [.12, .06, .08, .65, .1], tR: .6, tL: .6, sl: .9 }),
  CW3b = pose({ h: [0, -.04, -.10, -.40, 0, 0], s: [-.22, 0, 0], c: [-.30, 0, 0], n: [-.45, 0, 0], R: [-.58, .22, -.12], W: [-.8, .3, -.4], L: [.58, .24, -.12], k: .1, FR: [-.14, .03, .10, .5, -.1], FL: [.14, .08, .18, .6, .1], sl: .9 });
KUR.cadi = (h, B) => { const G = h.G, e = B.e, a = B.a; B.O = e.pos.clone().setY(0); B.yw = Math.atan2(-a.x, -a.z); B.ye = Math.atan2(a.x, a.z); B.Ta = cl(B.d0 / 22, .10, .22); B.P1 = V().copy(B.O).addScaledVector(a, 1.95); G.world.collide(B.P1, .4, 0); B.P2 = V().copy(B.O).addScaledVector(a, B.v ? .78 : .40); B.c = e.kvl || MAGE; tut(h, B);
  const cw = B.Ta + .25, g1 = cw + .28; B.km = V(B.O.x, 1.05, B.O.z); B.kq = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), a);
  B.gk = { K: [{ t: 0, p: B.f0 }, { t: .12, p: CW1 }, { t: cw, p: CW1 }, { t: cw + .10, p: CW2 }, { t: g1 - .04, p: CW2 }, { t: g1 + .08, p: B.v ? CW3b : CW3 }, { t: g1 + 2, p: B.v ? CW3b : CW3 }] };
  cekim(h, B, V().copy(B.O).addScaledVector(a, .7).setY(1.2), 4.9, 1.6, { fov: [47, 43] }); };
TIK.cadi = (h, B, dt, fr) => {
  const G = h.G, fx = G.fx, e = B.e, t = B.t, a = B.a, Ta = B.Ta, tt = t - Ta, cw = Ta + .25, g1 = cw + .28, ck = g1 + .42, O = B.O, can = !B.kayip && !B.vur, c = B.c;
  if (t < Ta) yaklas(h, B, t, B.P1, B.yw); else { h.pos.lerpVectors(B.P1, B.P2, yum(t, cw + .08, g1 - .02)); h.yaw = B.yw; } sample(B.v ? CB : CA, Math.max(0, tt), fr);
  // cadı: kalkanı açar, kırılınca geri savrulur, yakalanınca yerden kesilir
  if (can) { sample(B.gk, t, B.ef); const k = yum(t, cw, cw + .14); e.pos.x = O.x - a.x * .35 * k; e.pos.z = O.z - a.z * .35 * k; e.pos.y = (B.v ? .16 : .42) * yum(t, g1, g1 + .14); e.yaw += wrap(B.ye - e.yaw) * (1 - Math.exp(-18 * dt)); if (t > g1 + .12) { const j = .02 + .03 * dog(t, g1 + .2, ck); for (const i of [6, 9, 12, 15, 16, 21, 22, 30, 32, 35, 37]) B.ef[i] += VAR(j); } }
  // kalkan
  if (t < cw + .14) { const r = t < cw ? .25 + .75 * (1 - (1 - dog(t, .02, .16)) ** 2) : 1 + .35 * dog(t, cw, cw + .12), k = t < cw ? dog(t, .02, .12) : 1 - dog(t, cw + .02, cw + .12); kalkan(G, B, k * (t >= cw ? 1.6 : 1), r); } else if (B.kal) kalkan(G, B, 0, 1);
  // çekiç kalkanın üst önüne iner; sonra sol el boğazına (A) ya da çekicin başı göğsüne (B)
  B.X1 = B.X1 || V().copy(B.km).addScaledVector(a, .80).setY(B.km.y + .86); ucCak(h, fr, B.X1, yum(t, cw - .07, cw) * (1 - yum(t, cw + .01, cw + .07)));
  if (t > g1 - .14 && t < ck + .05 && !B.kayip && e.rig.root.visible) { const w = yum(t, g1 - .12, g1) * (1 - yum(t, ck, ck + .05)); if (B.v) ucCak(h, fr, e.rig.world('chest', _a.set(0, .06, .13), B.X2 = B.X2 || V()), w); else { elGit(h.rig, fr, h.pos, h.yaw, 1, 21, e.rig.world('neck', _a.set(0, .01, .05), B.X2 = B.X2 || V()), w); if (can && t > g1) { const p = h.rig.world('foreL').lerp(h.rig.world('handL'), .55), r = e.rig, ol = (e.ks || 1) * (e.s || 1), k2 = yum(t, g1, g1 + .1); elGit(r, B.ef, ekok(e).clone(), e.yaw, ol, 15, _c.copy(p).add(_b.set(0, -.02, 0)), k2); elGit(r, B.ef, ekok(e).clone(), e.yaw, ol, 21, _c.copy(p).add(_b.set(0, .03, 0)), k2); } } }
  B.sw = tt > .12 && tt < .36; if (bir(B, 'hx')) G.audio.play('hex', O, .7); if (tt > .14 && bir(B, 'w1')) G.audio.play('whooshBig');
  if (t >= cw && bir(B, 'cw')) { const p = B.X1.clone(), n = _a.copy(p).sub(B.km).normalize().clone(), K = kalkan(G, B, 1.6, 1); K.sh.u.uH.value[0].set(n.x, n.y, n.z, 1); K.sh.u.uHC.value[0].set(3, 3, 3); for (let i = 0; i < 8; i++) { const u = V(n.x + VAR(.9), n.y + VAR(.9), n.z + VAR(.9)).normalize(), w = V(u.x + VAR(.5), u.y + VAR(.5), u.z + VAR(.5)).normalize(); fx.bolt(V().copy(B.km).addScaledVector(u, 1.2), V().copy(B.km).addScaledVector(w, 1.22), { w: .012, k: 4, c: [c[0] * .5 + .8, c[1] * .5 + .8, c[2] * .5 + .8], seg: 8, jag: .32, life: .2 + R() * .1 }); } /* kalkan çatlar */ carp(h, B, p, V(-a.x * .6, -.7, -a.z * .6).normalize(), .9, { dur: .07, c: [c[0] * .6 + .4, c[1] * .6 + .5, c[2] * .6 + .9] }); G.audio.play('break', p); G.audio.play('clang', p, .7); fx.ring(p, 2.6, c.map(v => v * .7), .3, a); fx.ring(B.km, 2.2, c.map(v => v * .5), .35); fx.chips(p, 16, 8, [.16, .5, .26], { size: .07 }); fx.chips(p, 10, 7, [.42, .18, .58], { size: .06 }); fx.sparks(p, 30, 12, c, { dir: V(-a.x, .2, -a.z), cone: 1.1 }); fx.sparks(p, 14, 9, MOR, { dir: V(-a.x, .4, -a.z), cone: 1.2 });
    if (can) { e.hitF = 1; e.rk2 = 1.1; for (const w of e.w || []) if (w.visible) { try { G.fiz.parca(w, 5, V(-a.x * 3 + VAR(1.5), 3.6, -a.z * 3 + VAR(1.5))); } catch { } w.visible = false; } } }
  if (t >= g1 && bir(B, 'g1')) { const p = (B.X2 || B.km).clone(); G.audio.play(B.v ? 'sapla' : 'catch', p); fx.sparks(p, 12, 6, CYAN); B.sT = G.time + .12; G.cam.shake(.12); if (can) { e.hitF = 1; e.rk2 = .8; } }
  // yük: gökten çekice, çekiçten cadıya
  if (t >= g1 + .14 && bir(B, 'fd')) { const m = h.maceTip(); h.feed(1.1, m, .5); G.audio.play('thunder', m, .7); G.slow(.4, .2); fx.sparks(m, 16, 10, CYAN); }
  if (t > g1 + .14 && t < ck) { const m = h.maceTip(), q = B.X2 || B.km, hl = h.rig.world('handL'); if (R() < .7) fx.bolt(m, B.v ? V(q.x + VAR(.5), q.y + VAR(.6), q.z + VAR(.5)) : h.rig.world('chest', V(VAR(.1), .1, .1)), { w: .02, k: 6, seg: 12, jag: .22, life: .09 }); if (!B.v && R() < .7) fx.bolt(h.rig.world('upArmL'), hl, { w: .016, k: 6, seg: 8, jag: .2, life: .08 }); if (R() < .8) fx.bolt(B.v ? m : hl, V(q.x + VAR(.35), q.y - R() * 1.2, q.z + VAR(.35)), { w: .018, k: 6, seg: 12, jag: .26, life: .1 }); if (R() < .35) fx.bolt(V(q.x, q.y - .3, q.z), V(q.x + VAR(1.3), .05, q.z + VAR(1.3)), { w: .014, k: 4, c, seg: 12, jag: .24, life: .12 }); fx.light(q, LC, 60, .07, 10); if (R() < dt * 40) fx.smoke(V(q.x + VAR(.2), q.y - R() * .9, q.z + VAR(.2)), 1, 1.0, R() < .5 ? MORS : YSLS, { size: .5, life: .9, up: 1.6, r: .15 }); if (R() < dt * 9) G.audio.play('crack', q, .45); if (can) e.hitF = Math.max(e.hitF, .5); }
  if (t >= ck && bir(B, 'ck')) { const p = (B.X2 || B.km).clone(), d = V(-a.x, 0, -a.z); carp(h, B, p, d, 1.35, { dur: .10 }); G.slow(.3, .28); oldur(h, B, d); if (e.dead && !B.kayip) { e.cineF = null; e.havaY = 0; if (e.tvl) e.tvl.set(d.x * 8.5, 4.2, d.z * 8.5); e.spv = -3.5; }
    fx.burst(p, 1.5, c, .32, .8); cadiDagil(G, p, d, c); fx.smoke(p, 12, 4.5, MORS, { size: 1.1, life: 1.3, r: .4 }); fx.smoke(p, 9, 5.5, YSLS, { size: .9, life: 1.1, r: .3 }); fx.chips(p, 18, 9, [.16, .5, .26], { size: .06 }); fx.chips(p, 12, 8, [.42, .18, .58], { size: .05 }); fx.embers(p, 22, .7, c, { life: .8, up: 1.5 }); fx.sparks(p, 30, 13, MOR, { dir: d, cone: 1 }); fx.bolt(B.v ? h.maceTip() : h.rig.world('handL'), V(p.x + d.x * 2.6, .08, p.z + d.z * 2.6), { w: .06, k: 7, seg: 24, jag: .14, life: .26, br: 2 }); G.audio.play('thunder', p, .8); G.audio.play('crack', p); G.fiz.patla(V(p.x, 0, p.z), 6, 5); if (B.v) fx.bolt(V(p.x + VAR(5), 70, p.z + VAR(5)), p, { w: .08, k: 7, seg: 56, jag: .08, br: 3, life: .26, sky: 1 }); }
  B.klT.copy(O).addScaledVector(a, .6 - .3 * yum(t, cw, g1)).setY(1.2 + .12 * yum(t, g1, g1 + .2)); if (tt > 1.20) bit(h, B);
};
// ================================================================ DEV SENTINEL: kancayla sırtüstü devir, tepeden göze in
const DV = clip(1.3, [
  [0, { h: [0, -.36, -.04, .40, -.45, 0], s: [.2, -.2, 0], c: [.16, -.3, 0], n: [-.4, .6, 0], R: [-.36, -.28, -.08], W: [-.25, -.6, -.75], L: [.26, -.06, .30], FR: [-.24, .09, -.32, 0, -.8], FL: [.18, .09, .26, 0, .1], tR: .3 }],
  [.10, { h: [0, -.06, .10, 0, .30, 0], s: [-.06, .16, 0], c: [-.14, .26, 0], n: [-.25, -.25, 0], R: [-.10, .30, .46], W: [-.05, .90, .42], L: [.36, -.14, .02], FR: [-.20, .10, -.26, -.5, -.5], FL: [.16, .09, .32, 0, 0], tR: .7 }],
  [.20, { h: [0, .06, .06, -.16, .45, 0], s: [-.14, .2, 0], c: [-.22, .32, 0], n: [-.3, -.3, 0], R: [-.04, .60, .16], W: [.22, .96, -.1], L: [.40, -.10, -.04], FR: [-.14, .05, -.22, .7, -.2], FL: [.14, .28, .14, .3, 0], tR: 0 }],
  [.36, { h: [0, .10, 0, -.25, 0, 0], s: [-.25, 0, 0], c: [-.35, 0, 0], n: [.4, 0, 0], R: [-.10, .50, -.12], W: [0, .1, -.99], L: [.12, .50, -.06], g: 1, FR: [-.14, .35, -.3, 1.0, 0], FL: [.14, .5, .05, .7, 0] }],
  [.44, { h: [0, .12, 0, -.30, 0, 0], R: [-.10, .54, -.14] }],
  [.52, { h: [0, -.42, .05, .6, 0, 0], s: [.35, 0, 0], c: [.34, 0, 0], n: [-.8, 0, 0], R: [-.02, -.26, .46], W: [0, -.62, .78], L: [.03, 0, .5], g: 1, FR: [-.2, .13, -.45, -.8, 0], FL: [.18, .09, .30, 0, 0], tR: 1 }],
  [.84, { h: [0, -.40, .05, .56, 0, 0] }],
  [1.3, { ...BASE }]]);
KUR.dev = (h, B) => { const G = h.G, e = B.e, s = e.s, f = B.f = yonV(e.yaw), E = B.E = e.pos.clone().setY(0); B.a = f.clone(); devTut(h, B); B.X = V(); B.n = V(); goz(e, B.X, B.n); B.X1 = B.X.clone(); B.n1 = B.n.clone(); B.yw = Math.atan2(-f.x, -f.z);
  // kanca anında ucun göze değeceği kök; gözü yüksek devde Thor yerden kesilir
  const p = sample(DV, .10, new Float32Array(PN)); B.u1 = ucModel(h, p, V()).applyAxisAngle(UP, B.yw); B.R1 = V().copy(B.X1).sub(B.u1); B.R1.y = Math.max(0, B.R1.y); B.Rg = V(B.R1.x + f.x * .3, 0, B.R1.z + f.z * .3); G.world.collide(B.Rg, .4, 0);
  // gözün önüne dolan: yandan ya da arkadan gelirse devin çevresinden
  const d = V().subVectors(B.p0, E), g = V().subVectors(B.Rg, E); B.th0 = Math.atan2(d.x, d.z); B.r0 = Math.hypot(d.x, d.z); B.th1 = B.th0 + wrap(Math.atan2(g.x, g.z) - B.th0); B.r1 = Math.hypot(g.x, g.z); B.Ta = cl(.12 + Math.abs(B.th1 - B.th0) * .07 + Math.abs(B.r1 - B.r0) * .02, .14, .36);
  B.Ap = V(E.x + f.x * .9 * s / .72, 3.2 + 2.2 * s, E.z + f.z * .9 * s / .72); const c1 = B.Ta + .10, c2 = B.Ta + .52, z = B.v ? 1 : -1;
  // çekiç göze, dev daha devrilirken iner (kukla yere kendi hızıyla çarpar); sağ kalan dev aynı yolu pozla sürdürür
  B.gk = [[0, B.g0], [Math.min(.24, c1 - .02), SERSEM], [c1, SERSEM], [c1 + .10, [-.55, -.30, .06 * z, .10 * z, -3.6, 4.6, .6, 3.6, 4.4, .4, .6], 2], [c2, [-1.2, -.80, .10 * z, .12 * z, -3.9, 4.4 + .4 * z, -.8, 3.9, 4.2 - .4 * z, -1.0, .9], 0], [c2 + .25, [-1.6, -.85, .10 * z, .10 * z, -4.0, 1.6, -.6, 4.0, 1.5, -.8, .6], 1], [c2 + 3, [-1.6, -.85, .10 * z, .10 * z, -4.0, 1.6, -.6, 4.0, 1.5, -.8, .6], 0]]; /* kukla yalnız ölçülü pozdan düzgün doğar: çekiç, dev geriye savrulmuşken iner; yere fizik serer */
  cekim(h, B, V(E.x + f.x * .9, 1.5 + 1.3 * s, E.z + f.z * .9), 6.0 + 3.4 * s, 1.2 + 1.0 * s, { fov: [46, 43], hz: 6 }); };
TIK.dev = (h, B, dt, fr) => {
  const G = h.G, fx = G.fx, e = B.e, s = e.s, t = B.t, f = B.f, E = B.E, Ta = B.Ta, tt = t - Ta, c1 = Ta + .10, ap = c1 + .30, dv0 = c1 + .34, c2 = Ta + .52, can = !B.kayip;
  if (can) { goz(e, B.X, B.n); if (t < c1) { B.X1.copy(B.X); B.n1.copy(B.n); B.R1.copy(B.X1).sub(B.u1); B.R1.y = Math.max(0, B.R1.y); } } sample(DV, Math.max(0, tt), fr); h.yaw = t < Ta ? B.y0 + wrap(B.yw - B.y0) * yum(t, 0, Ta * .8) : B.yw;
  // kök: dolan, kanca, yüksel, dal, gözün başında diz çök
  if (t < Ta) { const k = dog(t, 0, Ta), q = 1 - (1 - k) ** 2.2, th = B.th0 + (B.th1 - B.th0) * q, r = B.r0 + (B.r1 - B.r0) * q; h.pos.set(E.x + S(th) * r, B.p0.y * (1 - q) + S(k * Math.PI) * .25, E.z + C(th) * r); if (R() < .6) fx.bolt(h.arcP(), V(h.pos.x + VAR(.8), .05, h.pos.z + VAR(.8)), { w: .016, k: 4.5, seg: 12, jag: .2, life: .12 }); }
  else if (t < c1) h.pos.lerpVectors(B.Rg, B.R1, dog(t, Ta, c1) ** 1.6);
  else if (t < dv0) { h.pos.lerpVectors(B.R1, B.Ap, 1 - (1 - dog(t, c1, ap)) ** 2.2); h.pos.y += .12 * dog(t, ap, dv0); }
  else { kokUc(h, fr, B.X, _b); B.A2 = B.A2 || h.pos.clone(); if (t < c2) h.pos.lerpVectors(B.A2, _b, dog(t, dv0, c2) ** 2); else if (!B.vur || !e.dead) h.pos.lerp(_b, 1 - Math.exp(-30 * dt)); }
  ucCak(h, fr, B.X1, yum(t, c1 - .06, c1) * (1 - yum(t, c1 + .02, c1 + .08)));
  // dev: kancayla geriye savrulur, sırtüstü yere serilir
  if (can && !e.dead) { izle(B.gk, t, B.gv); e.ei = t < c1 ? .35 + .3 * S(t * 30) : t < c2 ? 1.2 + 1.8 * Math.exp(-(t - c1) * 9) + .4 * S(t * 40) : .6; }
  B.sw = tt > .02 && tt < .24 || tt > .40 && tt < .56; if (tt > .03 && bir(B, 'w1')) G.audio.play('whooshBig'); if (t > dv0 && bir(B, 'w2')) G.audio.play('whooshBig');
  if (t >= c1 && bir(B, 'c1')) { const p = B.X1.clone(), d = B.n1.clone().negate(); carp(h, B, p, d, 1.0, { dur: .07 }); G.audio.play('clang', p); fx.sparks(p, 30, 13, EMB, { dir: B.n1, cone: .9 }); fx.chips(p, 10, 8, METAL, { size: .12 }); if (can) { e.hitF = 1; e.rv.addScaledVector(f, -8); G.audio.play('servo', e.pos, .8); } }
  if (t > c1 && t < dv0 && R() < .5) fx.bolt(h.arcP(), V(B.R1.x + VAR(1.2), .05, B.R1.z + VAR(1.2)), { w: .018, k: 5, seg: 16, jag: .18, life: .12 });
  if (t >= c1 + .22 && bir(B, 'fd')) { const m = h.maceTip(); h.feed(1.2, m, .5); G.audio.play('thunder', m, .6); G.slow(.35, .2); fx.sparks(m, 18, 10, CYAN); }
  /* yere seriliş: fizik */
  if (t >= c2 && bir(B, 'c2')) { const p = B.X.clone(), n = B.n.clone(); carp(h, B, p, V(0, -1, 0), 1.5, { dur: .12 }); G.fiz.patla(V(p.x, 0, p.z), 6, 5); oldur(h, B, V(-f.x, 0, -f.z)); if (!e.dead) G.slow(.3, .3); if (e.K) for (const k of ['torso', 'upArmL', 'upArmR', 'foreL', 'foreR', 'handL', 'handR']) { const b = e.K.B[k]; b.vx *= .7; b.vz *= .7; b.vy -= 3; } G.after(.42, () => { const q = V(E.x - f.x * 1.3 * s / .72, 0, E.z - f.z * 1.3 * s / .72); fx.smoke(q, 16, 9, DUST, { size: 2.4 * s, life: 2, r: 1.6 * s }); fx.debris(q, 6, 8, .2); fx.chips(q, 16, 10, undefined, { size: .16 }); fx.decal(q.x, q.z, 3.2 * s, 0); G.audio.play('impact', q); });
    cekirdekSon(G, p, s); fx.sparks(p, 40, 17, EMB, { up: 6 }); fx.sparks(p, 36, 14, CYAN, { up: 3 }); fx.ring(p, 4.6 * s, EMB.map(v => v * .6), .45, n); fx.burst(p, 2.0 * s, CYAN, .3, .7); fx.chips(p, 20, 12, METAL, { size: .15 }); fx.debris(p, 5, 9, .16, 1); fx.embers(p, 20, 1.2 * s, EMB, { life: .7, up: 2 }); fx.decal(E.x - f.x * .6, E.z - f.z * .6, 3.4 * s, 2);
    for (let i = 0; i < 9; i++) { const an = i / 9 * 6.28 + VAR(.3), r = (2 + R() * 2.6) * s / .72; fx.bolt(p, V(p.x + S(an) * r, .06, p.z + C(an) * r), { w: .026, k: 5, seg: 24, jag: .2, life: .26 + R() * .2, br: 2, del: R() * .04 }); } G.audio.play('sapla', p); G.audio.play('thunder', p, .9); }
  if (t > c2 && R() < .6) { const p = B.X; fx.bolt(p, V(p.x + VAR(2.4 * s), Math.max(.06, p.y - R() * 1.6), p.z + VAR(2.4 * s)), { w: .02, k: 5, seg: 14, jag: .24, life: .12 }); if (R() < .3) fx.sparks(p, 5, 7, EMB); }
  // bakış: Thor ile gözün arası
  B.klT.copy(h.pos).setY(h.pos.y + 1.1).lerp(_a.copy(B.X).setY(Math.max(B.X.y, 1.2)), .45); if (t > c2 + (e.dead ? .10 : .30)) bit(h, B, V(f.x * 5.2, 5.4, f.z * 5.2));
};
// ================================================================ UÇAN SENTINEL (Avcı): kaçmak için yükselir; Thor üstüne sıçrar, tepesinden vurup yere çakar, ardından iner
const UC = clip(1.7, [
  [0, { h: [0, -.30, .02, .30, -.1, 0], s: [.2, 0, 0], c: [.12, 0, 0], n: [-.55, 0, 0], R: [-.40, -.10, .22], W: [-.6, .2, .4], L: [.38, -.24, .20], FR: [-.22, .09, -.16, 0, -.4], FL: [.17, .09, .22, 0, .1] }],
  [.14, { h: [0, -.44, .02, .36, -.1, 0], n: [-.7, 0, 0], R: [-.42, -.16, .18], L: [.40, -.28, .16] }],
  [.26, { h: [0, .04, .02, -.06, 0, 0], s: [-.05, 0, 0], c: [-.12, 0, 0], n: [-.35, 0, 0], R: [-.36, .08, .10], W: [-.4, .7, .1], L: [.40, .10, .10], FR: [-.13, -.02, -.12, .75, 0], FL: [.13, .24, .16, .3, 0] }],
  [.46, { h: [0, .10, 0, -.25, 0, 0], s: [-.25, 0, 0], c: [-.35, 0, 0], n: [.4, 0, 0], R: [-.10, .50, -.12], W: [0, .1, -.99], L: [.12, .50, -.06], g: 1, FR: [-.14, .35, -.3, 1.0, 0], FL: [.14, .5, .05, .7, 0] }],
  [.64, { h: [0, .12, 0, -.30, 0, 0], R: [-.10, .54, -.14] }],
  [.72, { h: [0, -.20, .05, .55, 0, 0], s: [.32, 0, 0], c: [.30, 0, 0], n: [-.5, 0, 0], R: [-.04, -.10, .52], W: [0, -.30, .95], L: [.03, -.02, .5], g: 1, FR: [-.16, .30, -.40, .6, 0], FL: [.16, .20, .20, .3, 0] }],
  [.84, { h: [0, -.10, .02, .40, 0, 0], R: [-.04, -.06, .52] }],
  [.98, { h: [0, .05, 0, .55, 0, 0], s: [.05, 0, 0], c: [-.10, 0, 0], n: [-.50, 0, 0], R: [-.12, .52, .20], W: [-.02, .85, .2], L: [.50, .10, -.20], g: 0, FR: [-.14, .42, -.46, 1.2, 0], FL: [.14, .60, .02, .7, 0] }],
  [1.07, { h: [0, -.53, .04, .50, .06, 0], s: [.32, .05, 0], c: [.30, .06, 0], n: [.32, 0, 0], R: [-.36, .07, .26], W: [-.16, .56, .82], L: [.55, .16, -.26], k: .3, FR: [-.21, .13, -.44, -1.05, -.1], FL: [.22, .09, .30, 0, .2], tR: 1 }],
  [1.34, { h: [0, -.49, .03, .40, .06, 0], s: [.24, .04, 0], c: [.20, .04, 0], n: [-.52, 0, 0], R: [-.36, -.01, .35], W: [-.13, .29, .95], L: [.50, .02, -.16] }],
  [1.7, { ...BASE }]]);
KUR.ucan = (h, B) => { const G = h.G, e = B.e, s = e.s, a = B.a, E = B.E = e.pos.clone().setY(0); devTut(h, B); B.yw = Math.atan2(-a.x, -a.z); B.Hc = Math.min(1.7, (G.ceil || 32) - 9); B.X = V(); B.G1 = V(E.x + a.x * (e.rad + 1.7), 0, E.z + a.z * (e.rad + 1.7)); G.world.collide(B.G1, .45, 0); B.z0 = B.p0.y > .6 ? .02 : .14; B.yn = V(a.x * .5, .87, a.z * .5).normalize(); B.ey0 = e.pos.y;
  const c1 = .72, gd = c1 + .16, z = B.v ? -1 : 1;
  B.gk = [[0, B.g0], [.40, [-.35, .34, 0, .06 * z, -3.4, 3.2, .4, 3.4, 3.4, .2, .5], 2], [c1 - .02, [-.30, .30, 0, -.05 * z, -3.3, 3.4, .2, 3.5, 3.1, .3, .5], 0], [c1 + .06, [-.9, .85, 0, .1 * z, -3.6, 5.2, -.2, 3.6, 5.4, -.4, .9], 2], [gd, [-1.3, .85, 0, .1 * z, -3.4, 2.0, 2.4, 3.4, 1.8, 2.6, .2], 1], [gd + 3, [-1.3, .85, 0, .1 * z, -3.4, 2.0, 2.4, 3.4, 1.8, 2.6, .2], 0]];
  cekim(h, B, V(E.x + a.x * .8, 3.0, E.z + a.z * .8), 10.8, 2.3, { fov: [50, 47], hz: 6 }); };
TIK.ucan = (h, B, dt, fr) => {
  const G = h.G, fx = G.fx, e = B.e, s = e.s, t = B.t, a = B.a, E = B.E, z0 = B.z0, ap = .50, st0 = .64, c1 = .72, gd = c1 + .16, ld = c1 + .34, can = !B.kayip;
  sample(UC, z0 < .1 ? Math.max(t, .12) : t, fr); h.yaw = B.y0 + wrap(B.yw - B.y0) * yum(t, 0, .12);
  // avcı: itkileri ateşler, yükselir; vurulunca burun üstü çakılır
  if (can && !e.dead) { izle(B.gk, t, B.gv); B.gv[3] += .07 * S(t * 15) * (t < c1 ? 1 : 0); B.gv[5] += .5 * S(t * 11) * (t < c1 ? 1 : 0); B.gv[8] += .5 * C(t * 12) * (t < c1 ? 1 : 0); e.pos.x = E.x; e.pos.z = E.z; e.pos.y = t < c1 ? B.ey0 + (B.Hc - B.ey0) * (1 - (1 - dog(t, .03, .44)) ** 2) + .1 * S(t * 9) * dog(t, .3, .5) : B.Hc * (1 - dog(t, c1 + .01, gd) ** 2); e.ei = t < c1 ? 1.4 + .8 * S(t * 37) : .5; if (t > .04 && t < c1) e.itki(dt); govde(e, B.yn, B.X); }
  // kök: çömel, sıçra, tepede asılı kal, vur, geri tep, in
  if (t < z0) h.pos.copy(B.p0); else if (t < st0) { const k = 1 - (1 - dog(t, z0, ap)) ** 2.4; _b.copy(B.X).addScaledVector(a, .95); _b.y += 1.15; h.pos.lerpVectors(B.p0, _b, k); h.pos.y += .1 * dog(t, ap, st0); B.A1 = B.A1 || V(); B.A1.copy(h.pos); }
  else if (t < c1 + .10) { kokUc(h, fr, B.X, _b); const k = t < c1 ? yum(t, st0, c1) : 1; h.pos.lerpVectors(B.A1, _b, k); if (t >= c1) { h.pos.y += .35 * dog(t, c1, c1 + .10); h.pos.addScaledVector(a, .3 * dog(t, c1, c1 + .10)); } B.A2 = B.A2 || V(); B.A2.copy(h.pos); }
  else if (t < ld) { const k = dog(t, c1 + .10, ld); h.pos.lerpVectors(B.A2, B.G1, k).setY(B.A2.y * (1 - k ** 1.8)); } else h.pos.copy(B.G1);
  B.sw = t > st0 - .04 && t < c1 + .10 || t > c1 + .12 && t < ld; if (bir(B, 'sv')) G.audio.play('servo', E); if (t >= z0 && bir(B, 'jm')) { G.audio.play('jump'); G.audio.play('dash'); fx.ring(B.p0, 3.2, HAL, .35); fx.smoke(B.p0, 6, 5, DUST, { size: 1, life: 1 }); fx.sparks(V(B.p0.x, .2, B.p0.z), 20, 9, CYAN, { up: 5 }); const c = h.rig.world('chest'); fx.bolt(V(B.p0.x, .1, B.p0.z), c, { w: .05, k: 7, seg: 24, jag: .1, life: .22, br: 2 }); }
  if (t > z0 && t < ap && R() < .7) fx.bolt(h.arcP(), V(B.p0.x + VAR(.8), Math.max(.05, h.pos.y - 1.5 - R() * 2), B.p0.z + VAR(.8)), { w: .02, k: 5, seg: 16, jag: .16, life: .12 });
  if (can && t > .05 && t < .3 && R() < .6) fx.smoke(V(E.x + VAR(1.5), .05, E.z + VAR(1.5)), 1, 6, DUST, { size: 1.4, life: 1.1 });
  if (t >= ap && bir(B, 'fd')) { const m = h.maceTip(); h.feed(1.2, m, .5); G.audio.play('thunder', m, .6); G.slow(.35, .2); fx.sparks(m, 18, 10, CYAN); } if (t > st0 - .03 && bir(B, 'w1')) G.audio.play('whooshBig');
  if (t >= c1 && bir(B, 'c1')) { const p = B.X.clone(); carp(h, B, p, V(a.x * -.2, -1, a.z * -.2).normalize(), 1.35, { dur: .09 }); G.audio.play('clang', p); G.audio.play('thunder', p, .7); fx.sparks(p, 40, 15, EMB, { up: 5 }); fx.chips(p, 14, 10, METAL, { size: .14 }); fx.burst(p, 1.5, CYAN, .25, .7); fx.bolt(V(p.x + VAR(5), 70, p.z + VAR(5)), p, { w: .08, k: 7, seg: 56, jag: .08, br: 3, life: .24, sky: 1 }); if (can) { e.hitF = 1; G.audio.play('fallin', e.pos, .7); } }
  if (t > c1 && t < gd && can && !e.dead) { const p = e.aim(V()); fx.sparks(V(p.x + VAR(1), p.y + 1.5, p.z + VAR(1)), 3, 7, EMB, { up: 5 }); if (R() < .4) fx.smoke(V(p.x + VAR(1), p.y + 2, p.z + VAR(1)), 1, 2, [.05, .05, .055], { size: .9, life: .8, up: 3 }); fx.bolt(B.X, V(B.X.x + VAR(1.5), B.X.y + 1.5 + R() * 2, B.X.z + VAR(1.5)), { w: .02, k: 5, seg: 12, jag: .2, life: .1 }); }
  if (t >= gd && bir(B, 'gd')) { const p = V(E.x, 0, E.z), q = can ? e.aim(V()) : V(E.x, 1.5, E.z); if (can && !e.dead) e.pos.y = 0; B.sT = G.time + .34; G.cam.shake(.6); G.cam.darbe(V(0, -1, 0), 1); G.stop(.11); oldur(h, B, V(-a.x, 0, -a.z)); if (!e.dead) G.slow(.3, .3);
    fx.decal(p.x, p.z, 4.2 * s, 2); fx.ring(p, 9 * s, EMB.map(v => v * .5), .55); fx.shock(V(p.x, .6, p.z), 1.1); fx.smoke(p, 22, 11, DUST, { size: 2.6, life: 2.2, r: 1.6 }); fx.debris(p, 12, 10, .22, .3); fx.chips(p, 26, 13, METAL, { size: .18 }); fx.sparks(V(p.x, .3, p.z), 50, 17, EMB, { up: 6 }); cekirdekSon(G, q, s); fx.light(V(p.x, 1.6, p.z), [1, .5, .2], 240, .3, 26); fx.embers(q, 24, 1.6, EMB, { life: .8, up: 2 });
    for (const sd of [-1, 1]) { const m = V(E.x - a.x * 1.2 + a.z * sd * 1.3 * s, 2.2 * s, E.z - a.z * 1.2 - a.x * sd * 1.3 * s); fx.fire(m, 3, 4, EMB, { size: .8, life: .4 }); fx.sparks(m, 18, 11, EMB); fx.smoke(m, 3, 2, [.05, .05, .055], { size: 1.6, life: 1.8, up: 2 }); } G.audio.play('slam', p); G.audio.play('boom', p, .7); G.audio.play('impact', p); G.fiz.patla(V(p.x, 0, p.z), 6, 5); }
  if (t >= ld && bir(B, 'ld')) { const p = B.G1; B.sT = G.time + .2; G.cam.shake(.22); G.cam.darbe(V(0, -1, 0), .5); yer(G, p, 2.2, .4); G.audio.play('land'); G.audio.play('slam', p, .5); }
  if (t > ld && t < ld + .25 && R() < .5) fx.bolt(h.arcP(), V(h.pos.x + VAR(1.6), .05, h.pos.z + VAR(1.6)), { w: .018, k: 5, seg: 12, jag: .22, life: .12 });
  B.klT.copy(h.pos).setY(h.pos.y + 1.0).lerp(_a.set(E.x, can && !e.dead ? e.pos.y + 2.4 * s : 1.4, E.z), t < c1 ? .38 : .5); if (t > ld + .30) bit(h, B);
};
// ================================================================ ortak giriş ve kare
// açık aileler: kapalı olan eski bitiriciye düşer (hero.js). Avcı'nın kendi bitiricisi (ucan) yazılı ama görüntüyle doğrulanmadı: şimdilik dev bitiricisini kullanır
const ACIK = { insan: 1, cadi: 1, dev: 1, ucan: 1, genel: 1 };
// bitirilebilir mi: iskeletli düşmanlar, bir de yere düşmüş Rün Gözcüsü (iskeletsiz taş)
export const bitirOlur = e => !!(e.rig || ACIK.genel && e.g?.isObject3D && typeof e.dusur === 'function');
export function bitirBasla(h, e) {
  const G = h.G, ol = (e.ks || 1) * (e.s || 1); let tip = e.feet && e.ex ? (e.d?.hv ? 'ucan' : 'dev') : e.ks && e.bl && e.rig?.R.chest && ol < 1.5 ? (e.halk || !e.kvl ? 'insan' : 'cadi') : 'genel'; /* Kale Şövalyesi ve Gölge Suikastçı muhafız, lider cadının küçükleri cadı, iri gövde ve Rün Gözcüsü (iskeletsiz taş) genel bitiriciyi kullanır */ if (tip === 'ucan' && !ACIK.ucan) tip = 'dev'; if (!ACIK[tip]) return false;
  h.bvs = h.bvs || {}; const v = h.bvs[tip] = ((h.bvs[tip] ?? (R() < .5 ? 0 : 1)) + 1) % 2, a = V(h.pos.x - e.pos.x, 0, h.pos.z - e.pos.z); if (a.lengthSq() < .04) a.copy(h.fwd()).negate(); a.normalize();
  const B = h.bs = { e, tip, v, a, p0: h.pos.clone(), y0: h.yaw, d0: Math.hypot(h.pos.x - e.pos.x, h.pos.z - e.pos.z), dn: {}, kl: V(), klT: V(), sT: -9, t: 0, id: h.bsN = (h.bsN || 0) + 1 };
  h.be = e; h.flying = false; h.gr = false; h.aiming = false; h.go('bitir'); h.bfv = !h.bfv; h.inv = 2; h.fin = null; h.vel.set(0, 0, 0); G.ui.hint(null); G.audio.play('whooshBig'); e.sT = Math.max(e.sT || 0, e.t + 3.4); KUR[tip](h, B); return true;
}
export function bitirTik(h, dt, fr) {
  const G = h.G, B = h.bs; if (!B) { h.go('free'); return 'bt'; } const e = B.e; h.inv = .3; h.vel.set(0, 0, 0); B.t = h.t; if (!B.vur && !B.kayip && (e.dead || e.free)) { B.kayip = 1; birak(h, B); } /* başkası indirdi: gösteri son bilinen yerde biter */
  B.sw = 0; TIK[B.tip](h, B, dt, fr); h.sweep = h.bsw = !!B.sw; if (G.time > B.sT) G.cam.tr = Math.min(G.cam.tr, .03); /* sarsıntı yalnız darbe anında */ return 'bt' + B.id;
}
