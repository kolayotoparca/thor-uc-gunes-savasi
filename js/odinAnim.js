// Son savaştaki düşüş, dua ve Odin Force sahnelerinin beden oyunu. Klipler ortak CLIPS tablosuna girmez: kahramana cineF ile verilir
// (h.cc = 'look' kalır, poz her karede buradan yazılır). El ve diz temasları model uzayında iğnelenir, gövde yerin altına inmez.
import * as T from 'three'; import { clip, sample } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = T.MathUtils.clamp, ss = T.MathUtils.smoothstep, mix = T.MathUtils.lerp, S = Math.sin, PI = Math.PI;
const _e = new T.Euler(), _hq = new T.Quaternion(), _sq = new T.Quaternion(), _cq = new T.Quaternion(), _iq = new T.Quaternion(), _hp = V(), _sp = V(), _cp = V(), _v = V(), _w = V();
// pozdan gövde zinciri (rig.js solveHero ile aynı hesap): kalça, bel, göğüs
const govde = (r, p) => { const R = r.R; _hq.setFromEuler(_e.set(p[3], p[4], p[5], 'YXZ')); _hp.set(p[0], 1 + p[1], p[2]); _sq.setFromEuler(_e.set(p[6], p[7], p[8], 'YXZ')).premultiply(_hq); _sp.copy(R.spine).sub(R.hips).applyQuaternion(_hq).add(_hp); _cq.setFromEuler(_e.set(p[9], p[10], p[11], 'YXZ')).premultiply(_sq); _cp.copy(R.chest).sub(R.spine).applyQuaternion(_sq).add(_sp); _iq.copy(_cq).invert(); };
// eli model uzayındaki noktaya iğnele (s: -1 sağ, 1 sol; w: ağırlık)
const el = (p, s, x, y, z, w = 1) => { if (w <= 0) return; const o = s < 0 ? 15 : 21; _v.set(x, y, z).sub(_cp).applyQuaternion(_iq); p[o] += (_v.x - p[o]) * w; p[o + 1] += (_v.y - p[o + 1]) * w; p[o + 2] += (_v.z - p[o + 2]) * w; };
// yer koruması: kalça, göğüs, omuzlar, baş ve eller yerin (model y = -y0) altına inmez
const yer = (r, p, y0 = 0) => { const R = r.R; govde(r, p); let d = Math.max(.14 - _hp.y, .16 - _cp.y) - y0; for (const s of [-1, 1]) d = Math.max(d, .09 - _v.set(s * .205, .165, 0).applyQuaternion(_cq).add(_cp).y - y0); _w.copy(R.neck).sub(R.chest).applyQuaternion(_cq).add(_cp); _hq.setFromEuler(_e.set(p[12] * .6, p[13] * .6, 0, 'YXZ')).premultiply(_cq); d = Math.max(d, .115 - _v.set(0, .17, .02).applyQuaternion(_hq).add(_w).y - y0);
  if (d > 0) { p[1] += d; _cp.y += d; } for (const o of [15, 21]) { const y = _v.set(p[o], p[o + 1], p[o + 2]).applyQuaternion(_cq).add(_cp).y + y0; if (y < .05) { _w.set(0, .05 - y, 0).applyQuaternion(_iq); p[o] += _w.x; p[o + 1] += _w.y; p[o + 2] += _w.z; } } p[31] = Math.max(p[31], .055 - y0); p[36] = Math.max(p[36], .055 - y0); };
// titreme: yorgun kas, taşan güç
const tit = (p, t, k) => { if (k <= 0) return; p[1] += k * .005 * S(t * 47); p[5] += k * .010 * S(t * 39 + 1); p[9] += k * .012 * S(t * 43 + 2); p[11] += k * .010 * S(t * 51); p[15] += k * .008 * S(t * 57 + 3); p[16] += k * .008 * S(t * 49); p[21] += k * .008 * S(t * 53 + 1); p[22] += k * .008 * S(t * 61 + 2); p[13] += k * .012 * S(t * 45 + 4); };
// nefes: yavaş ve kesintisiz (0,38 Hz), oyunun saatine bağlı: poz işlevi değişince evre sıçramaz. Eskiden 1,5-1,9 Hz'di; diz çökmüş Thor ileri geri titriyordu
const zm = (h, t) => h.G ? h.G.time : t, nefes = (p, t, k) => { const a = S(t * 2.39), b = .5 + .5 * a; p[9] -= k * .030 * a; p[6] -= k * .015 * a; p[1] += k * .004 * b; p[12] += k * .018 * a; };

// ---- yerde: sırtüstü serilmiş (baş çekiçten yana düşmüş), dizler yere serbest düşer
const BAC = { FR: [-.20, .075, .85, 1.15, -.40], FL: [.36, .10, .52, .95, .60], tR: 0, tL: 0 };
const SIRT = { h: [0, -.85, 0, -1.50, 0, .10], s: [.05, 0, .04], c: [.07, 0, 0], n: [.12, -.55, 0], R: [-.55, .0, -.10], W: [-.9, .1, .3], L: [.40, -.25, -.08], Lq: [0, 0, 0], g: 0, k: .35, eR: .3, eL: .3, ...BAC };
// ---- savrulma: 0 darbe (iki büklüm) · .28 tepe (gerilmiş) · .56 sırtı yere çarpar · .56-.86 seker · .86 ikinci çarpma · 1.75 durur
const UCUS = clip(2.6, [
  [0, { h: [0, -.42, 0, .60, 0, 0], s: [.42, 0, 0], c: [.36, 0, 0], n: [.45, 0, 0], R: [-.22, .02, .56], W: [0, .3, 1], L: [.24, -.02, .56], k: .15, FR: [-.13, .50, .55, .5, 0], FL: [.13, .38, .64, .4, 0] }],
  [.14, { h: [0, -.40, 0, .05, 0, .04], s: [.16, 0, 0], c: [.08, 0, 0], n: [.10, 0, 0], R: [-.46, .16, .40], L: [.48, .20, .38], FR: [-.15, .46, .72, .7, 0], FL: [.17, .62, .66, .8, 0] }],
  [.30, { h: [0, -.40, 0, -.62, 0, .08], s: [-.12, 0, 0], c: [-.24, 0, 0], n: [-.30, 0, 0], R: [-.60, .24, .06], L: [.60, .32, .02], FR: [-.17, .50, .78, 1.0, 0], FL: [.19, .86, .58, 1.2, 0] }],
  [.54, { h: [0, -.74, 0, -1.34, 0, .10], s: [.10, 0, 0], c: [.20, 0, 0], n: [.55, 0, 0], R: [-.58, .08, .22], L: [.60, .14, .18], FR: [-.17, .70, .62, 1.3, 0], FL: [.20, .98, .34, 1.5, 0] }],
  [.60, { h: [0, -.84, 0, -1.56, 0, .08], s: [.14, 0, 0], c: [.20, 0, 0], n: [.50, 0, 0], R: [-.62, -.04, .06], L: [.62, .0, .04], FR: [-.18, .62, .70, 1.3, -.2], FL: [.22, .86, .46, 1.5, .3] }],
  [.72, { h: [0, -.78, 0, -1.30, 0, -.06], s: [.20, 0, 0], c: [.24, 0, 0], n: [.40, .2, 0], R: [-.56, .14, .26], L: [.52, .20, .30], FR: [-.20, .66, .60, 1.2, -.3], FL: [.26, .50, .72, 1.0, .4] }],
  [.88, { h: [0, -.85, 0, -1.54, 0, .06], s: [.06, 0, 0], c: [.04, 0, 0], n: [.20, -.2, 0], R: [-.60, .02, -.04], L: [.50, .0, .0], FR: [-.20, .22, .82, 1.2, -.3], FL: [.30, .30, .70, 1.0, .5] }],
  [1.25, { ...SIRT, n: [.18, -.35, 0], L: [.46, -.12, -.04] }], [1.9, { ...SIRT }], [2.6, {}]]);
// kökün yolu: f ilerleme (0-1), y yükseklik
export const dusYol = t => { const f = t < .56 ? t * 1.104 : t < .86 ? .618 + (t - .56) * .733 : .838 + .162 * (1 - (1 - cl((t - .86) / .9, 0, 1)) ** 2); return { f, y: t < .56 ? Math.max(0, .42 + 2.75 * t - 6.25 * t * t) : t < .86 ? .26 * S(PI * (t - .56) / .30) : 0 }; };
export const dusPoz = (h, fr, t) => { sample(UCUS, t, fr); const y0 = dusYol(t).y, r = h.rig; govde(r, fr); if (t > .86) { const w = ss(t, .86, 1.2); el(fr, -1, -.76, .07, -.24, w); el(fr, 1, .50, .065, .02, w); } if (t > 1.3) nefes(fr, zm(h, t), .9, 1.9); yer(r, fr, y0); };

// ---- doğrulma denemesi: sağ dirseğine yaslanır, çekice uzanır, kolu titrer, yeniden yığılır (3,4 sn)
const DOGRUL = clip(3.4, [
  [0, { ...SIRT }],
  [.55, { h: [0, -.85, 0, -1.46, 0, .16], n: [-.30, -.70, 0], c: [.12, -.10, 0], FL: [.34, .10, .44, .8, .5] }],
  [1.25, { h: [-.03, -.80, .04, -1.02, 0, .46], s: [.10, -.18, .05], c: [.14, -.26, 0], n: [-.22, -.72, 0], L: [-.30, -.02, .46], k: .1, FL: [.28, .09, .34, .3, .3], FR: [-.24, .075, .84, 1.0, -.8] }],
  [1.95, { h: [-.05, -.78, .06, -.90, 0, .52], c: [.16, -.34, 0], n: [-.30, -.78, 0], L: [-.40, .04, .52] }],
  [2.30, { h: [-.05, -.79, .05, -.94, 0, .50], L: [-.36, -.02, .50] }],
  [2.62, { h: [0, -.85, 0, -1.47, 0, .18], s: [.05, 0, .04], c: [.07, 0, 0], n: [.25, -.62, 0], L: [-.10, -.30, .22], k: .4, FL: [.36, .10, .52, .95, .6], FR: [-.20, .075, .85, 1.15, -.4] }],
  [3.0, { ...SIRT, L: [.22, -.34, .10], n: [.14, -.60, 0] }], [3.4, {}]]);
export const dogrulPoz = (h, fr, t) => { sample(DOGRUL, t, fr); const r = h.rig; tit(fr, t, ss(t, 1.2, 1.9) * (1 - ss(t, 2.3, 2.5)) * (1.2 + 1.6 * ss(t, 1.9, 2.3))); govde(r, fr); const w = 1; el(fr, -1, mix(-.76, -.40, ss(t, .4, 1.2) * (1 - ss(t, 2.3, 2.7))), .07, mix(-.24, -.16, ss(t, .4, 1.2) * (1 - ss(t, 2.3, 2.7))), w); if (t < .6 || t > 2.75) el(fr, 1, mix(.50, .30, ss(t, 2.7, 3.1)), mix(.065, .30, ss(t, 2.7, 3.1)), mix(.02, .12, ss(t, 2.7, 3.1)), t < .6 ? 1 - ss(t, .2, .6) : ss(t, 2.75, 3.0)); nefes(fr, zm(h, t), 1, 1.9); yer(r, fr); };

// ---- dua: sırtüstü, yüzü göğe döner (k: 0-1), "duyabiliyor musun"da eli göğe kalkar (e: 0-1)
const GOK = { ...SIRT, n: [-.10, 0, 0], L: [.22, -.34, .10], c: [.03, 0, 0] };
export const gokPoz = (h, fr, t, k, e = 0) => { const a = h._oa || (h._oa = { A: clip(1, [[0, { ...SIRT, L: [.22, -.34, .10], n: [.14, -.60, 0] }], [1, {}]]), B: clip(1, [[0, GOK], [1, {}]]), f: new Float32Array(fr.length) }); sample(a.A, 0, fr); sample(a.B, 0, a.f); for (let i = 0; i < fr.length; i++) fr[i] += (a.f[i] - fr[i]) * k; const r = h.rig; govde(r, fr); el(fr, -1, -.76, .07, -.24, 1); el(fr, 1, mix(.30, .16, e), mix(.30, .62, e), mix(.12, .10, e), 1); fr[40] = mix(.4, .05, e); nefes(fr, zm(h, t), 1.1, 1.6); yer(r, fr); };

// ---- diz çöküş: iki dizi yerde, topuklarına çökmüş, sol eli yere dayalı, başı önde
const DZ = { FR: [-.15, .11, -.083, -2.90, -.06], FL: [.15, .11, -.083, -2.90, .06], tR: 0, tL: 0 };
const DIZ = { h: [0, -.64, .02, .30, 0, 0], s: [.22, 0, 0], c: [.20, 0, 0], n: [.52, 0, 0], R: [-.20, -.42, .16], W: [.2, -.3, .9], L: [.34, -.50, .20], Lq: [0, 0, 0], g: 0, k: .5, eR: .3, eL: .3, ...DZ };
// sırtüstünden dize: doğrulur (elleri arkada), ayaklarını altına çeker, öne dizlerine devrilir (2,6 sn)
const KALK = clip(2.6, [
  [0, { ...GOK }],
  [.75, { h: [0, -.86, -.02, -.72, 0, 0], s: [.22, 0, 0], c: [.20, 0, 0], n: [.40, 0, 0], R: [-.30, -.40, -.20], L: [.30, -.40, -.20], k: .2, FR: [-.20, .09, .56, .3, -.2], FL: [.22, .09, .50, .3, .2] }],
  [1.45, { h: [0, -.70, .06, .10, 0, 0], s: [.30, 0, 0], c: [.24, 0, 0], n: [.45, 0, 0], R: [-.24, -.36, .22], L: [.30, -.44, .22], FR: [-.17, .10, .16, -.7, -.1], FL: [.18, .10, .20, -.7, .1], tR: .8, tL: .8 }],
  [2.1, { ...DIZ, h: [0, -.60, .04, .42, 0, 0], FR: [-.15, .12, -.07, -2.2, -.06], FL: [.15, .12, -.07, -2.2, .06], tR: .5, tL: .5 }],
  [2.6, { ...DIZ }]]);
export const kalkPoz = (h, fr, t) => { sample(KALK, t, fr); const r = h.rig; govde(r, fr); const a = ss(t, .25, .7) * (1 - ss(t, 1.0, 1.4)); el(fr, -1, -.36, .06, -.40, a); el(fr, 1, .36, .06, -.38, a); el(fr, 1, .16, .25, .24, ss(t, 1.5, 2.0)); tit(fr, t, .5 * ss(t, .3, .8) * (1 - ss(t, 2.1, 2.5))); nefes(fr, zm(h, t), 1, 1.7); yer(r, fr); };
// diz üstünde bekleyiş. o: { bas: baş eğimi (+ öne), yan: baş dönüşü, dik: 0-1 gövde doğrulur, ac: 0-1 göğsünü göğe açar, nf: nefes }
const DIK = { ...DIZ, h: [0, -.56, .09, .10, 0, 0], s: [.08, 0, 0], c: [.04, 0, 0], n: [0, 0, 0], L: [.24, -.46, .22], R: [-.22, -.44, .20] }, AC = { ...DIZ, h: [0, -.50, .17, -.06, 0, 0], s: [-.08, 0, 0], c: [-.14, 0, 0], n: [-.50, 0, 0], R: [-.30, -.46, .20], W: [-.2, .3, .9], L: [.30, -.46, .20], Lq: [0, 0, -1.2], k: .1 };
const KD = [DIZ, DIK, AC].map(p => clip(1, [[0, p], [1, {}]])), _f = [0, 1].map(() => new Float32Array(44));
export const dizPoz = (h, fr, t, o = {}) => { sample(KD[0], 0, fr); const dk = o.dik || 0, ac = o.ac || 0; if (dk > 0) { sample(KD[1], 0, _f[0]); for (let i = 0; i < 44; i++) fr[i] += (_f[0][i] - fr[i]) * dk; } if (ac > 0) { sample(KD[2], 0, _f[1]); for (let i = 0; i < 44; i++) fr[i] += (_f[1][i] - fr[i]) * ac; } if (o.bas !== undefined) fr[12] = o.bas; fr[13] = o.yan || 0; fr[10] += (o.yan || 0) * .25; const r = h.rig; nefes(fr, zm(h, t), o.nf ?? 1, 1.5); govde(r, fr); el(fr, 1, .16, .25, .24, (1 - dk) * (1 - ac)); yer(r, fr); };

// ---- Odin Force (t: sahne saati). 15,70 güç iner: gövde yay gibi gerilir · 17,0-17,86 çekice uzanır, yakalar · 17,86 ikinci dalga ·
// 18,2-20,6 kalkar (önce sol diz, çekice yaslanır, sonra gövde, omuzlar geri, baş yukarı) · 21,1-23,4 gücü tutamaz: büzülür, ayakları yerden kesilir ·
// 21,5 çekice uzanır, 22,25'te yakalar · 23,5 haykırış: kollar açılır, baş geride · 25,5 iner (çömelir) · 26,5 doğrulmuş
const YAY = { h: [0, -.50, .19, -.20, 0, 0], s: [-.24, 0, 0], c: [-.32, 0, 0], n: [-.60, 0, 0], R: [-.50, -.36, -.12], W: [-.5, -.5, .6], L: [.50, -.36, -.12], Lq: [0, 0, 0], g: 0, k: 1.1, eR: .5, eL: .5, ...DZ };
const AYK = { FR: [-.17, .09, .06, 0, -.22], FL: [.19, .09, .40, 0, .12], tR: 0, tL: 0 };
const HAM = { R: [-.40, -.42, .08], W: [-.2, -.9, .3] }; // çekiç elde, yanda
const GUC = clip(16, [
  [15.60, { ...AC }], [15.70, { ...AC, n: [-.30, 0, 0] }],
  [15.86, { ...YAY, h: [0, -.48, .20, -.26, 0, 0], c: [-.40, 0, 0], n: [-.72, 0, 0] }], [16.25, { ...YAY }], [17.0, { ...YAY, h: [0, -.50, .19, -.16, 0, .03] }],
  [17.70, { ...YAY, h: [0, -.48, .19, -.10, 0, .03], c: [-.26, 0, 0] }],
  [18.02, { ...YAY, h: [0, -.47, .20, -.30, 0, 0], c: [-.42, 0, 0], n: [-.75, 0, 0], R: [-.52, -.30, -.14], W: [-.6, -.5, .5] }],
  [18.60, { ...YAY, h: [0, -.50, .19, -.14, 0, 0], c: [-.24, 0, 0], n: [-.30, 0, 0] }],
  [19.30, { ...YAY, h: [0, -.50, .19, -.08, -.16, 0], s: [-.10, 0, 0], c: [-.14, -.18, 0], n: [-.10, -.50, 0], R: [-.64, .08, .14], W: [-.5, .8, .2] }], [20.0, { R: [-.66, .10, .12] }],
  [20.14, { h: [0, -.50, .19, -.06, -.08, 0], c: [-.10, -.06, 0], n: [-.06, -.2, 0], R: [-.48, .02, .06], W: [-.3, .9, .2] }],
  [20.70, { ...YAY, h: [0, -.50, .18, -.02, 0, 0], s: [-.04, 0, 0], c: [-.08, 0, 0], n: [-.08, 0, 0], ...HAM, L: [.40, -.40, .08] }],
  [21.10, { h: [0, -.50, .18, .0, 0, 0] }],
  [22.20, { h: [0, -.54, .15, .30, 0, 0], s: [.22, 0, 0], c: [.26, 0, 0], n: [.32, 0, 0], R: [-.24, -.06, .24], W: [.4, .8, .3], L: [.24, -.08, .24] }],
  [22.85, { h: [0, -.13, .22, .24, 0, 0], FR: [-.20, .09, .08, -.3, -.3], FL: [.20, .09, .34, -.3, .2], tR: 0, tL: 0 }],
  [23.25, { h: [0, -.10, .22, .30, 0, 0], s: [.26, 0, 0], c: [.30, 0, 0], n: [.34, 0, 0], R: [-.20, -.02, .26], L: [.20, -.04, .26], FR: [-.18, .09, .10, -.55, -.2], FL: [.18, .15, .30, -.65, .15] }],
  [23.42, { h: [0, -.08, .22, .12, 0, 0], s: [.10, 0, 0], c: [.08, 0, 0], n: [.0, 0, 0], R: [-.34, -.10, .22], L: [.34, -.12, .22] }],
  [23.56, { h: [0, -.02, .20, -.26, 0, 0], s: [-.22, 0, 0], c: [-.36, 0, 0], n: [-.50, 0, 0], R: [-.64, -.10, -.18], W: [-.9, -.2, .3], L: [.64, -.10, -.18], k: 1.1, FR: [-.21, .05, -.10, -.9, -.2], FL: [.21, .11, .06, -.8, .2] }],
  [24.9, { h: [0, -.03, .20, -.22, 0, 0], c: [-.32, 0, 0], n: [-.46, 0, 0], R: [-.62, -.14, -.14], L: [.62, -.14, -.14] }],
  [25.40, { h: [0, -.06, .22, .04, 0, 0], s: [.0, 0, 0], c: [-.04, 0, 0], n: [.0, 0, 0], R: [-.44, -.36, .02], W: [-.3, -.85, .3], L: [.44, -.36, .02], FR: [-.20, .09, .06, -.4, -.25], FL: [.21, .09, .36, -.4, .15] }],
  [25.60, { h: [0, -.36, .22, .48, 0, 0], s: [.22, 0, 0], c: [.16, 0, 0], n: [.40, 0, 0], R: [-.42, -.34, .20], W: [-.1, -.9, .4], L: [.42, -.40, .22], FR: [-.24, .09, .04, 0, -.3], FL: [.24, .09, .40, 0, .2] }],
  [26.30, { h: [0, -.33, .22, .44, 0, 0] }],
  [27.30, { h: [0, -.14, .22, .22, 0, 0], s: [.10, 0, 0], c: [.04, 0, 0], n: [.16, 0, 0], R: [-.40, -.40, .10], L: [.40, -.40, .10] }],
  [28.30, { h: [0, -.035, .22, -.06, 0, 0], s: [-.05, 0, 0], c: [-.12, 0, 0], n: [-.12, 0, 0], R: [-.40, -.44, .0], W: [-.2, -.9, .35], L: [.40, -.44, .0], ...AYK }], [31.6, {}]]);
// yerden yükseklik (kök): 22,35'te ayakları kesilir, haykırışta en yüksek, 25,5'te yere iner
export const gucY = t => t < 22.6 ? 0 : t < 23.5 ? .30 * ss(t, 22.6, 23.3) + .16 * ss(t, 23.42, 23.56) : t < 25.2 ? .46 + .03 * S((t - 23.5) * 4) : t < 25.26 ? .46 : .46 * Math.max(0, 1 - ((t - 25.26) / .30) ** 2);
export const gucPoz = (h, fr, t) => { sample(GUC, t, fr); const r = h.rig, d = t - 16.4, vu = d > 0 && t < 17.86 ? Math.exp(-((d % .182) * 14)) : 0; fr[1] += .012 * vu; fr[9] -= .05 * vu; fr[12] -= .04 * vu; // davul vuruşlarıyla sarsılır
  tit(fr, t, t < 15.7 ? 0 : t < 21.1 ? 1.3 : t < 23.5 ? .5 + 2 * ss(t, 21.1, 23.3) : t < 25.2 ? 2.4 : .25 * (1 - ss(t, 25.6, 27.5))); yer(r, fr, 0); };
// doğrulur, dizlerinin üstüne gelir, ayağa kalkmayı bir kez dener (sol ayağını basar, yarıya kadar kalkar), dizleri çözülür ve elleri yere çarparak dizlerinin üstüne yığılır; sonrası diz çöküş (5 sn)
const DENE = clip(2.4, [[0, { ...DIZ }],
  [.75, { h: [.03, -.46, .10, .42, 0, 0], s: [.26, 0, 0], c: [.20, 0, 0], n: [.30, 0, 0], R: [-.30, -.44, .22], L: [.26, -.34, .34], k: .8, FL: [.20, .09, .42, 0, .1], tL: 0 }],
  [1.25, { h: [.04, -.33, .14, .46, 0, .03], FR: [-.16, .13, -.10, -1.0, -.1], tR: 1 }], [1.55, { h: [.03, -.38, .12, .50, 0, -.04] }],
  [1.80, { h: [0, -.62, .04, .62, 0, 0], s: [.30, 0, 0], c: [.26, 0, 0], n: [.58, 0, 0], R: [-.26, -.50, .30], L: [.30, -.52, .30], ...DZ }], [2.4, { ...DIZ }]]);
export const denePoz = (h, fr, t) => { if (t < 2.6) return kalkPoz(h, fr, t); const u = t - 2.6, r = h.rig; sample(DENE, u, fr); tit(fr, t, 1.6 * ss(u, .5, 1.25) * (1 - ss(u, 1.55, 1.8))); nefes(fr, zm(h, t), 1, 1.8); govde(r, fr); const w = ss(u, 1.6, 1.8) * (1 - ss(u, 2.3, 3.2)); el(fr, -1, -.34, .06, .52, w); el(fr, 1, .34, .06, .52, w); el(fr, 1, .16, .25, .24, 1 - ss(u, .3, .6) + ss(u, 2.6, 3.2)); el(fr, 1, .20, .50, .40, ss(u, .5, .75) * (1 - ss(u, 1.5, 1.7))); yer(r, fr); };
// Viktor'un tepkisi: kolunu yüzüne siper eder, geri savrulur (boss.js cineP için düz poz)
export const SIPER = clip(1, [[0, { h: [0, .06, 0, -.52, .55, .10], s: [-.10, .16, 0], c: [-.14, .22, 0], n: [.34, -.60, 0], R: [-.60, .02, -.22], W: [-.6, .2, .6], L: [.06, .40, .30], Lq: [0, 0, 0], g: 0, k: .9, sl: .3, eL: .9, FR: [-.13, .06, -.34, 1.1, -.2], FL: [.15, .50, .20, .2, .1] }], [1, {}]]).K[0].p; // geri savrulur: gövde geride ve yan dönük, sol kolu yüzünün önünde, sağ kolu geride, bir dizi karnına çekik
