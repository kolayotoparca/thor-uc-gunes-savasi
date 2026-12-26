// Ortak beden: iskelet, kaslar, eller, çizme, baş ve kumaş/maden malzemeleri
import * as S from './sdf.mjs';
const { abs, min, max, sin, cos, PI, hypot, floor, smin, smax, ell, cone, box, cyl, sphere, rot2, mix, clamp, sstep, fract, fbm, vnoise, atan2, sqrt } = S;
// ---- dinlenme iskeleti (A duruşu, +Z ileri, sağ = -X)
export const AA = 0.72; // kol açısı
export const sh = [.205, 1.475, -.012], armP = (s, d) => [s * (sh[0] + cos(AA) * d), sh[1] - sin(AA) * d, sh[2]];
const B = {}; let bi = 0; const bone = (n, par, p, q, r = 0) => B[n] = { i: bi++, par, p, q, r };
bone('hips', null, [0, 1.0, 0], [0, 1.08, 0], .09); bone('spine', 'hips', [0, 1.12, 0], [0, 1.26, 0], .08); bone('chest', 'spine', [0, 1.31, -.005], [0, 1.46, -.01], .1);
bone('neck', 'chest', [0, 1.545, -.015], [0, 1.60, 0], .03); bone('head', 'neck', [0, 1.62, .005], [0, 1.80, .01], .07);
for (const [t, s] of [['L', 1], ['R', -1]]) {
  bone('clav' + t, 'chest', [s * .04, 1.49, -.01], [s * .17, 1.485, -.012], .02); bone('upArm' + t, 'clav' + t, armP(s, 0), armP(s, .295), .03);
  bone('fore' + t, 'upArm' + t, armP(s, .30), armP(s, .56), .02); bone('hand' + t, 'fore' + t, armP(s, .575), armP(s, .66), .02);
  bone('thigh' + t, 'hips', [s * .1, .96, 0], [s * .115, .56, .005], .05); bone('shin' + t, 'thigh' + t, [s * .115, .53, .005], [s * .12, .12, -.02], .03);
  bone('foot' + t, 'shin' + t, [s * .12, .09, -.02], [s * .125, .04, .1], .02); bone('toe' + t, 'foot' + t, [s * .125, .03, .115], [s * .125, .03, .18], .02);
}
bone('fing1', 'handL', armP(1, .665), armP(1, .70)); bone('fing2', 'fing1', armP(1, .705), armP(1, .76)); bone('thumb', 'handL', [armP(1, .61)[0], armP(1, .61)[1], .03], [armP(1, .66)[0], armP(1, .66)[1], .06]);
bone('tasF', 'hips', [0, 1.03, .12], [0, .6, .17]); bone('tasB', 'hips', [0, 1.03, -.12], [0, .6, -.16]); bone('tasL', 'hips', [.15, 1.03, 0], [.21, .62, 0]); bone('tasR', 'hips', [-.15, 1.03, 0], [-.21, .62, 0]);
for (let i = 0; i < 5; i++) bone('br' + i, i ? 'br' + (i - 1) : 'head', [0, 1.80 - i * .085, -.125 - i * .012], [0, 1.80 - (i + 1) * .085, -.125 - (i + 1) * .012]);
export const makeBones = () => JSON.parse(JSON.stringify(B)); export const heroBones = B;
// kol yerel uzayı: x = omuzdan uzaklık, y = yukarı, z = ileri
export const armL = f => s => (x, y, z) => { const X = s * x - sh[0], Y = y - sh[1]; return f(cos(AA) * X - sin(AA) * Y, sin(AA) * X + cos(AA) * Y, z - sh[2], s); };
// renkler (doğrusal)
export const INDIGO = [.016, .021, .042], INDIGO2 = [.026, .034, .064], BRONZE = [.62, .33, .15], BRONZE2 = [.40, .19, .085], STEEL = [.36, .38, .42], LEATHER = [.075, .035, .018], TURQ = [.02, .30, .33], SKIN = [.45, .235, .15], HAIR = [.42, .40, .38], GLOW = [.25, 1, .92];
export const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---- gövde kumaşı
export const torso = (x, y, z) => {
  const ax = abs(x); let d = ell(x, y, z, 0, 1.36, .005, .172, .175, .118);
  d = smin(d, ell(ax, y, z, .085, 1.40, .05, .092, .075, .07), .05);     // göğüs
  d = smin(d, ell(ax, y, z, .12, 1.36, -.045, .085, .14, .072), .06);    // sırt
  d = smin(d, ell(x, y, z, 0, 1.18, .008, .132, .14, .098), .09);        // karın
  d = smin(d, ell(x, y, z, 0, 1.0, -.005, .158, .1, .115), .08);         // kalça
  d = smin(d, ell(ax, y, z, .075, .95, -.05, .085, .09, .085), .06);
  d = smin(d, cone(ax, y, z, .04, 1.50, -.02, .17, 1.485, -.015, .062, .062), .07); // trapez
  return smin(d, cone(x, y, z, 0, 1.49, -.02, 0, 1.6, .0, .066, .056), .05);
};
export const leg = (x, y, z) => {
  const ax = abs(x); let d = cone(ax, y, z, .098, .95, 0, .114, .56, .012, .098, .064);
  d = smin(d, ell(ax, y, z, .105, .8, .025, .078, .17, .078), .04); d = smin(d, cone(ax, y, z, .115, .54, .008, .12, .14, -.015, .06, .042), .04);
  return smin(d, ell(ax, y, z, .118, .39, -.03, .054, .12, .058), .04);
};
export const folds = (x, y, z) => .0045 * fbm(x * 14, y * 7, z * 14, 3) + .0025 * sin(y * 90 + 9 * fbm(x * 9, y * 5, z * 9, 2));
export const body = (x, y, z) => { const d = smin(torso(x, y, z), leg(x, y, z), .05); return d < .06 ? (d + folds(x, y, z)) * .8 : d; };
export const armBase = armL((X, Y, Z) => {
  let d = ell(X, Y, Z, .005, .004, 0, .085, .076, .078); d = smin(d, cone(X, Y, Z, .05, 0, 0, .29, 0, 0, .058, .044), .05);
  d = smin(d, ell(X, Y, Z, .16, .0, .022, .09, .044, .04), .03); d = smin(d, ell(X, Y, Z, .15, 0, -.026, .1, .042, .036), .03);
  d = smin(d, cone(X, Y, Z, .29, 0, 0, .56, 0, .0, .043, .029), .03); return smin(d, ell(X, Y, Z, .37, .0, .008, .085, .045, .046), .03);
});
export const fistR = armL((X, Y, Z) => { // haft Z ekseni boyunca, kavramış yumruk
  let d = box(X, Y, Z, .605, .004, 0, .04, .019, .042, .018);
  for (let i = 0; i < 4; i++) { const z = .034 - i * .0225; d = smin(d, cone(X, Y, Z, .64, .012, z, .672, -.008, z, .0135, .0125), .008); d = smin(d, cone(X, Y, Z, .672, -.008, z, .662, -.036, z, .0125, .012), .006); d = smin(d, cone(X, Y, Z, .662, -.036, z, .634, -.040, z, .012, .011), .006); }
  d = smin(d, cone(X, Y, Z, .59, -.012, .04, .63, -.034, .05, .016, .014), .012); d = smin(d, cone(X, Y, Z, .63, -.034, .05, .662, -.046, .032, .014, .011), .008);
  return smin(d, cone(X, Y, Z, .545, 0, 0, .585, 0, 0, .029, .03), .02);
});
export const handL = armL((X, Y, Z) => {
  let d = box(X, Y, Z, .61, .0, 0, .043, .016, .041, .015); d = smin(d, cone(X, Y, Z, .545, 0, 0, .585, 0, 0, .029, .03), .02);
  for (let i = 0; i < 4; i++) { const z = .034 - i * .0225, l = [.085, .1, .094, .074][i]; d = smin(d, cone(X, Y, Z, .648, 0, z, .652 + l * .5, -.004, z * 1.15, .013, .0118), .006); d = smin(d, cone(X, Y, Z, .652 + l * .5, -.004, z * 1.15, .652 + l, -.016, z * 1.2, .0118, .0095), .005); }
  d = smin(d, cone(X, Y, Z, .585, -.006, .034, .62, -.016, .062, .017, .014), .012); return smin(d, cone(X, Y, Z, .62, -.016, .062, .665, -.024, .074, .014, .0105), .006);
});
// ---- ortak parçalar
export const lam = (a, y, rows, cols, off) => { const r = y / rows, ri = floor(r), fy = r - ri, c = a / cols + (ri & 1) * .5 + off, fx = fract(c) - .5; return { ri, fx, fy, ci: floor(c) }; };
export const lamH = l => { const ex = abs(l.fx) * 2, tongue = l.fy - .32 * ex * ex; return .0075 * (1 - clamp(tongue, 0, 1)) - .0045 * sstep(.82, 1, ex) - (tongue < .06 ? .007 * sstep(.06, 0, tongue) : 0); };
export const cowl = (x, y, z) => { // boyun sargısı
  let d = 9; const a = atan2(x, z + .015); for (let i = 0; i < 4; i++) { const Y = 1.505 + i * .02 + .022 * cos(a) * (i % 2 ? -.6 : -1) - .012 * cos(a) + .008 * sin(a * 2 + i * 2), R = .118 - i * .011 + .012 * sin(a + i * 1.7); const rr = hypot(x, (z + .015) * 1.05) - R; d = smin(d, hypot(rr, (y - Y) * .92) - .0235, .008); }
  return (d + .003 * sin(a * 26 + y * 70 + 4 * vnoise(x * 20, y * 20, z * 20)) + .003 * fbm(x * 30, y * 20, z * 30, 2)) * .7;
};
export const boot = (x, y, z) => { const ax = abs(x), X = ax - .12; let d = cone(X, y, z, 0, .5, -.004, 0, .12, -.016, .074, .05); d = smin(d, ell(X, y, z, 0, .39, -.032, .064, .12, .068), .04); d = smax(d, y - .47, .008);
  d = smin(d, ell(X, y, z, .0, .055, -.03, .046, .06, .062), .03); let f = ell(X, y, z, .004, .04, .07, .05, .05, .12); f = smin(f, cone(X, y, z, .004, .035, .14, .003, .052, .2, .034, .013), .03); d = smin(d, f, .04); d = smax(d, -y + .004, .008);
  const sole = max(ell(X, y, z, .003, .02, .055, .058, .05, .148), abs(y - .01) - .011); d = min(d, sole); return (d - .003 * abs(sin(y * 60)) * sstep(.12, .2, y) * sstep(.33, .25, y)) * .85; };
export const greave = (x, y, z) => { const X = abs(x) - .12; let r = hypot(X, (z + .012) * 1.0) - mix(.060, .086, clamp((y - .14) / .3, 0, 1)); let d = smax(max(r, -(r + .010)), .0 - z + abs(X) * .15 + .004, .006); d = smax(d, abs(y - .31) - .145 - .03 * cos(X * 32), .008); d -= .0045 * sstep(.022, .0, abs(X)) + .003 * abs(sin(y * 48)) * sstep(.02, .04, abs(X));
  let k = smax(ell(X, y, z, -.003, .545, .03, .068, .07, .066), -ell(X, y, z, -.003, .545, .01, .062, .064, .062), .006); k = smax(k, .03 - z, .006); k = smin(k, cone(X, y, z, -.003, .55, .085, -.003, .59, .105, .014, .003), .02); return min(d, k) * .8; };
export const legStrap = (x, y, z) => { const X = abs(x) - .108; const r = hypot(X, z - .008); return max(r - .094, -(r - .06), min(abs(y - .70) - .011, abs(y - .655) - .008)); };
export const headS = (x, y, z) => { const ax = abs(x); let d = ell(x, y, z, 0, 1.745, -.012, .076, .098, .096); d = smin(d, ell(x, y, z, 0, 1.70, .03, .062, .075, .066), .03);
  d = smin(d, cone(ax, y, z, .048, 1.665, .012, .014, 1.633, .078, .026, .021), .03); d = smin(d, ell(x, y, z, 0, 1.636, .083, .02, .015, .016), .015); // çene
  d = smin(d, cone(x, y, z, 0, 1.55, -.012, 0, 1.68, -.012, .058, .057), .035); d = smin(d, ell(ax, y, z, .047, 1.708, .06, .022, .016, .02), .02); // elmacık
  d = smin(d, cone(x, y, z, 0, 1.735, .09, 0, 1.692, .108, .011, .0145), .014); d = smin(d, ell(ax, y, z, .012, 1.688, .099, .009, .007, .01), .008); // burun
  d = smin(d, ell(x, y, z, 0, 1.668, .088, .023, .0055, .013), .007); d = smin(d, ell(x, y, z, 0, 1.658, .086, .019, .006, .013), .006); d = S.smax(d, -ell(x, y, z, 0, 1.6632, .102, .021, .0016, .012), .004); // dudak
  d = smin(d, ell(ax, y, z, .079, 1.71, -.012, .009, .031, .019), .008); return S.smax(d, -ell(ax, y, z, .086, 1.71, -.004, .006, .018, .009), .006); };
export const ARM = s => ({ bones: ['chest', 'clav' + s, 'upArm' + s, 'fore' + s, 'hand' + s], k: 4 });
export const bodyW = (x, y, z) => { const s = x > 0 ? 'L' : 'R'; const b = ['hips', 'spine', 'chest', 'neck', 'clav' + s, 'upArm' + s, 'thigh' + s, 'shin' + s, 'foot' + s]; return { bones: y < .9 ? b.filter(q => /hips|thigh|shin|foot/.test(q)) : y > 1.2 ? b.slice(1, 6) : b.slice(0, 7).filter(q => q !== 'upArm' + s && q !== 'clav' + s), k: 3.4 }; };
export const torW = (x, y, z) => { const a = sstep(1.06, 1.2, y), b = sstep(1.2, 1.36, y); return [['hips', (1 - a) * .9 + .001], ['spine', a * (1 - b) + .001], ['chest', b + .001]]; };
export const metal = (c, r = .32) => (x, y, z, a, b, n) => { const g = fbm(x * 26, y * 26, z * 26, 3); return { c: tint(c, 1 + g * .5), m: 1, r: clamp(r + g * .22, .12, .8), d: 2 }; };
export const cloth = (c, r = .85) => (x, y, z) => ({ c: tint(c, 1 + .4 * fbm(x * 12, y * 12, z * 12, 3)), m: 0, r, d: 1 });
