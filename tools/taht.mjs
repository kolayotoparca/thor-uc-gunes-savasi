// TAHT SALONU: kemik hilalli obsidyen taht, basamaklı kürsü ve hilal sütun
import * as S from './sdf.mjs';
const { abs, min, max, sin, cos, PI, hypot, smin, smax, ell, cone, box, mix, clamp, sstep, fract, fbm, atan2 } = S;
const t3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const obs = (x, y, z) => { const g = fbm(x * 2.2, y * 2.2, z * 2.2, 4); return { c: t3([.034, .036, .046], 1 + g * .7), m: 1, r: clamp(.24 + g * .30, .12, .8), d: 2 }; };
const bone = (x, y, z) => { const g = fbm(x * 5, y * 3, z * 5, 4), q = fbm(x * 1.2, y * 1.2, z * 1.2, 3); return { c: t3([.50, .435, .335], 1 + g * .4 + q * .5), m: 0, r: clamp(.46 + g * .25, .25, .85), d: 4 }; };
const cop = (x, y, z) => ({ c: t3([.50, .205, .095], 1 + .5 * fbm(x * 6, y * 6, z * 6, 3)), m: 1, r: .26, d: 2 }), glow = e => () => ({ c: [.3, 1, .45], r: .2, e });
// hilal: merkez (0,cy), dış yarıçap R; uçları yukarı bakar
const mo = (cy, R, k) => (x, y) => max(hypot(x, y - cy) - R, R * .86 - hypot(x, y - cy - R * k));
const M = mo(4.35, 2.35, .30);
const seat = (x, y, z) => { const ax = abs(x); let d = box(x, y, z, 0, .47, .05, .98, .47, .86, .06); d = smax(d, -box(x, y, z, 0, .40, 1.0, .62, .30, .16, .05), .03); d = min(d, box(x, y, z, 0, 2.35, -.80 - .10 * (y - .9), .80 - .10 * (y - .9), 1.75, .13, .05)); d = min(d, smin(box(x, y, z, ax * Math.sign(x || 1), 0, 0, 0, 0, 0), 9, .1) + 9); for (const X of [.88]) { d = min(d, box(ax, y, z, X, 1.36, .02, .15, .10, .84, .05), box(ax, y, z, X, 1.05, .70, .11, .34, .12, .04), box(ax, y, z, X, 1.05, -.50, .11, .34, .16, .04), ell(ax, y, z, X, 1.40, .86, .20, .19, .20)); } const g = min(abs(ax - .42), abs(fract(y * 1.6) - .5) / 1.6 + (z > -.4 ? 9 : 0)); return smax(d, -(max(g - .014, -.4 - 0 * z) + (y > .95 && z < -.5 ? 0 : 9)), .01) * .7; };
const spikes = (x, y, z) => { const ax = abs(x); let d = 9; for (let i = 0; i < 4; i++) { const a = .16 + i * .20, r = 1.9 - i * .18; d = min(d, cone(ax, y, z, sin(a) * .7, 2.9, -.98, sin(a) * r * 1.4, 3.1 + cos(a) * r * 1.35, -1.12, .085, .006)); } return min(d, cone(x, y, z, 0, 3.0, -.98, 0, 5.35, -1.1, .10, .006)) * .85; };
const moon = (x, y, z) => { const m = M(x, y), Z = abs(z + 1.25); let d = smax(m, Z - .13 + .22 * max(0, m + .22), .04); const a = atan2(x, 4.35 - y); d = smax(d, -max(abs(m + .13) - .016, .07 - Z), .012); return smax(d, -max(abs(fract(a * 4.2 + .5) - .5) * .48 - .012, .085 - Z, m + .16), .012) * .72; };
const moonR = (x, y, z) => (hypot(M(x, y), z + 1.25) - .048) * .8;
const vein = (x, y, z) => { const s = box(x, y, z, 0, 2.35, -.80 - .10 * (y - .9), .80 - .10 * (y - .9), 1.75, .13, .05), q = min(abs(abs(x) - .24 - .10 * sin(y * 3.2)), abs(x) + max(0, 1.2 - y) * 2); return max(abs(s + .004) - .012, q - .012, -z - .80 - .10 * (y - .9), 1.1 - y, y - 3.9) * .6; };
const step = (x, y, z) => { let d = 9; for (let i = 0; i < 4; i++) { const R = 3.2 + i * 1.15, h = -.36 * i, r = hypot(x, z - .4), a = atan2(x, z - .4), q = max(r - R - .04 * abs(sin(a * 24)), abs(y - h + .36) - .36); d = min(d, smax(q, -(hypot(r - R + .02, y - h + .16) - .035), .02)); } return d * .85; };
const stepG = (x, y, z) => { let d = 9; for (let i = 0; i < 4; i++) { const R = 3.2 + i * 1.15, r = hypot(x, z - .4); d = min(d, hypot(r - R + .035, y + .36 * i + .16) - .024); } return d; };
export const taht = () => S.buildMesh('taht', [
  { name: 'oturak', f: seat, bb: [-1.15, -.02, -1.4, 1.15, 4.15, 1.12], h: .020, keep: .12, mat: obs }, { name: 'dikenler', f: spikes, bb: [-2.6, 2.8, -1.25, 2.6, 5.6, -.85], h: .020, keep: .14, mat: obs }, { name: 'damar', f: vein, bb: [-.5, 1.0, -1.3, .5, 4, -.5], h: .012, keep: .16, mat: glow(.8) },
  { name: 'hilal', f: moon, bb: [-2.5, 1.9, -1.45, 2.5, 6.8, -1.05], h: .024, keep: .14, mat: bone }, { name: 'hilal kenarı', f: moonR, bb: [-2.5, 1.9, -1.45, 2.5, 6.8, -1.05], h: .022, keep: .14, mat: cop },
  { name: 'kürsü', f: step, bb: [-6.8, -1.9, -6.4, 6.8, .1, 7.2], h: .048, keep: .10, mat: obs }, { name: 'kürsü ışığı', f: stepG, bb: [-6.8, -1.4, -6.4, 6.8, 0, 7.2], h: .030, keep: .14, mat: glow(.55) }], null, { ao: .12 });
const M2 = mo(11.2, 1.7, .30);
export const sutun = () => S.buildMesh('sütun', [
  { name: 'gövde', f: (x, y, z) => { const a = atan2(x, z), r = hypot(x, z), R = mix(.95, .62, clamp(y / 9, 0, 1)) + .30 * sstep(.9, 0, y) + .22 * sstep(8.4, 9.2, y); return smax(r - R + .055 * abs(sin(a * 6)), max(-y, y - 9.3), .06) * .8; }, bb: [-1.4, -.05, -1.4, 1.4, 9.4, 1.4], h: .036, keep: .10, mat: obs },
  { name: 'hilal', f: (x, y, z) => { const m = M2(x, y); return smax(m, abs(z) - .16 + .3 * max(0, m + .16), .04) * .75; }, bb: [-1.8, 9.4, -.2, 1.8, 13, .2], h: .026, keep: .14, mat: bone }, { name: 'oluk ışığı', f: (x, y, z) => { const a = atan2(x, z), r = hypot(x, z), R = mix(.95, .62, clamp(y / 9, 0, 1)); return max(abs(r - R + .02) - .02, abs(a) * r - .035, .9 - y, y - 8.3) * .7; }, bb: [-.2, .8, .4, .2, 8.4, 1.1], h: .02, keep: .16, mat: glow(.7) }], null, { ao: .12 });
