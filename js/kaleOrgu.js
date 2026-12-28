// Kale ile taht salonunun ortak kurucuları: uber'in beklediği köşe verisiyle (aC/aM/aU) çalışma anında örgü, SDF yontu (maskeli kral), ışıma gereçleri
import * as T from 'three';
import { NOISE } from './glsl.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
export const rng = s => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
export const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// gereç tanımları: c doğrusal renk, m metal, r pürüz, e ışıma katsayısı, id uber gereç kimliği
export const GR = {
  tas: { c: [.036, .038, .046], m: 0, r: .50, id: 4 }, tasK: { c: [.019, .020, .026], m: 0, r: .36, id: 4 }, cila: { c: [.020, .022, .028], m: 0, r: .13, id: 14 }, sutun: { c: [.032, .034, .041], m: 0, r: .28, id: 4 },
  metal: { c: [.070, .072, .082], m: 1, r: .40, id: 2 }, celik: { c: [.20, .21, .24], m: 1, r: .30, id: 13 }, demir: { c: [.035, .036, .042], m: 1, r: .55, id: 13 },
  altin: { c: [.84, .54, .17], m: 1, r: .25, id: 14, e: .010 }, altinK: { c: [.56, .34, .10], m: 1, r: .40, id: 14, e: .006 }, altinP: { c: [.90, .60, .20], m: 1, r: .30, id: 14, e: .020 },
  yesil: { c: [.20, 1, .42], m: 0, r: .5, id: 14, e: 1 }, yesilK: { c: [.20, 1, .42], m: 0, r: .5, id: 14, e: .32 }, goz: { c: [.30, 1, .50], m: 0, r: .5, id: 14, e: 1.0 },
  boru: { c: [.050, .054, .060], m: 1, r: .42, id: 8 }, kumas: { c: [.050, .085, .070], m: 0, r: .85, id: 7 }, kor: { c: [1, .42, .10], m: 0, r: .6, id: 14, e: .8 }, ak: { c: [.8, .9, 1], m: 0, r: .5, id: 14, e: 1.6 }
};
const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), _e = new T.Euler();
export class Orgu {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.U = []; this.I = []; this.mt = new T.Matrix4(); this.n = 0; }
  get ucgen() { return this.I.length / 3; }
  // yerel dönüşüm içinde kur: fn sırasında eklenen her köşe (x,y,z)'ye taşınır, ry (sonra rx, rz) ile döner, s ile ölçeklenir
  it(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) { const e = this.mt.clone(); this.mt.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s, s))); fn(this); this.mt.copy(e); return this; }
  v(x, y, z, nx, ny, nz, g, ao = 1, u = 0, w = 0) {
    const e = this.mt.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
    let a = e[0] * nx + e[4] * ny + e[8] * nz, b = e[1] * nx + e[5] * ny + e[9] * nz, c = e[2] * nx + e[6] * ny + e[10] * nz; const l = hyp(a, b, c) || 1, k = g.c;
    this.P.push(X, Y, Z); this.N.push(a / l, b / l, c / l); this.C.push(Math.sqrt(k[0]), Math.sqrt(k[1]), Math.sqrt(k[2]), ao); this.M.push(g.m, g.r, g.e || 0, g.id / 15); this.U.push(u / 64, w / 64); return this.n++;
  }
  // dörtgen: sarım, köşe normallerine bakılarak kendiliğinden düzeltilir
  qn(a, b, c, d) { const P = this.P, N = this.N, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[a * 3], vy = P[d * 3 + 1] - P[a * 3 + 1], vz = P[d * 3 + 2] - P[a * 3 + 2]; let fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx; if (fx * fx + fy * fy + fz * fz < 1e-12) { const wx = P[c * 3] - P[b * 3], wy = P[c * 3 + 1] - P[b * 3 + 1], wz = P[c * 3 + 2] - P[b * 3 + 2]; fx = uy * wz - uz * wy; fy = uz * wx - ux * wz; fz = ux * wy - uy * wx; if (fx * fx + fy * fy + fz * fz < 1e-12) { const tx = P[c * 3] - P[a * 3], ty = P[c * 3 + 1] - P[a * 3 + 1], tz = P[c * 3 + 2] - P[a * 3 + 2]; fx = ty * vz - tz * vy; fy = tz * vx - tx * vz; fz = tx * vy - ty * vx; } } if (fx * (N[a * 3] + N[c * 3]) + fy * (N[a * 3 + 1] + N[c * 3 + 1]) + fz * (N[a * 3 + 2] + N[c * 3 + 2]) < 0) this.I.push(a, c, b, a, d, c); else this.I.push(a, b, c, a, c, d); }
  // düz dörtgen (yerel uzayda dört nokta, önden bakınca saat yönünün tersine); ao sayı ya da dört değer, uv dört [u,v]
  dort(p0, p1, p2, p3, g, ao = 1, uv) { let ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < 1e-12) { vx = p2[0] - p0[0]; vy = p2[1] - p0[1]; vz = p2[2] - p0[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; } const A = typeof ao === 'number' ? [ao, ao, ao, ao] : ao, i = [p0, p1, p2, p3].map((p, k) => this.v(p[0], p[1], p[2], nx, ny, nz, g, A[k], uv ? uv[k][0] : 0, uv ? uv[k][1] : 0)); this.I.push(i[0], i[1], i[2], i[0], i[2], i[3]); return this; }
  // yere yatık dörtgen: sıra ne olursa olsun yüzü yukarı bakar
  yat(p0, p1, p2, p3, g, ao = 1) { return (p1[2] - p0[2]) * (p3[0] - p0[0]) - (p1[0] - p0[0]) * (p3[2] - p0[2]) < 0 ? this.dort(p0, p3, p2, p1, g, ao) : this.dort(p0, p1, p2, p3, g, ao); }
  // kutu: taban merkezi (x,y,z), boyutlar sx,sy,sz; tx/tz üst yüzün daralması, ox/oz üst yüzün kayması, a0/a1 alt-üst gölgelenme, des desen ölçeği
  kutu(x, y, z, sx, sy, sz, g, o = {}) {
    const { ry = 0, tx = 1, tz = 1, ox = 0, oz = 0, a0 = .62, a1 = 1, ust = 1, alt = 0, gu, des = 0 } = o, c = cos(ry), s = sin(ry), hx = sx / 2, hz = sz / 2, K = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const B = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => K(a, 0, b)), U = [[-hx * tx + ox, -hz * tz + oz], [hx * tx + ox, -hz * tz + oz], [hx * tx + ox, hz * tz + oz], [-hx * tx + ox, hz * tz + oz]].map(([a, b]) => K(a, sy, b));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, w = (i % 2 ? sz : sx) * des, h = sy * des; this.dort(B[j], B[i], U[i], U[j], g, [a0, a0, a1, a1], des ? [[1 + w, 1], [1, 1], [1, 1 + h], [1 + w, 1 + h]] : null); }
    if (ust && tx * tz > 1e-4) this.dort(U[0], U[3], U[2], U[1], gu || g, a1); if (alt) this.dort(B[0], B[1], B[2], B[3], g, a0); return this;
  }
  // torna: prof = [[r, y, gereç?, ao?], ...] dışarıdan bakınca aşağıdan yukarı (kapalı kesitte saat yönünün tersine) izlenir; her parça kendi keskin kenarını taşır
  torna(prof, n, g, o = {}) {
    const { a0 = 0, a1 = 2 * PI, f, ex = 1, ez = 1, yum = 0, duz = 0, des } = o, L = prof.length, sn = [];
    for (let k = 0; k < L - 1; k++) { const dr = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = hyp(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
    const pn = prof.map((_, k) => { const a = sn[Math.max(k - 1, 0)], b = sn[Math.min(k, L - 2)], x = a[0] + b[0], y = a[1] + b[1], l = hyp(x, y) || 1; return [x / l, y / l]; });
    for (let k = 0; k < L - 1; k++) {
      const A = prof[k], B = prof[k + 1]; if (A[0] === B[0] && A[1] === B[1]) continue; const gg = A[2] || g, nA = yum ? pn[k] : sn[k], nB = yum ? pn[k + 1] : sn[k], ilk = this.n;
      const kose = (P, nr, a, an) => { const ca = cos(a), sa = sin(a), cn = cos(an), sN = sin(an); let m = 1, e = 0; if (f) { m = f(a, P[1]); e = (f(a + .01, P[1]) - f(a - .01, P[1])) / .02 / m; } const nx = nr[0] * (cn + e * sN) / ex, nz = nr[0] * (sN - e * cn) / ez; return this.v(P[0] * m * ca * ex, P[1], P[0] * m * sa * ez, nx, nr[1], nz, gg, P[3] ?? 1, des ? 1 + a * des[0] : 0, des ? 1 + P[1] * des[1] : 0); };
      if (duz) for (let i = 0; i < n; i++) { const b0 = a0 + (a1 - a0) * i / n, b1 = a0 + (a1 - a0) * (i + 1) / n, bm = (b0 + b1) / 2, q = [kose(A, nA, b0, bm), kose(A, nA, b1, bm), kose(B, nB, b1, bm), kose(B, nB, b0, bm)]; this.qn(q[1], q[0], q[3], q[2]); }
      else { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; kose(A, nA, a, a); kose(B, nB, a, a); } for (let i = 0; i < n; i++) { const q = ilk + i * 2; this.qn(q + 2, q, q + 1, q + 3); } }
    } return this;
  }
  // simit: Y ekseni çevresinde yarıçap R, kesit r (ey kesitin dikey ezilmesi)
  halka(R, r, nR, nr, g, o = {}) { const pr = []; for (let i = 0; i <= nr; i++) { const a = -PI / 2 + i / nr * 2 * PI; pr.push([R + r * cos(a), (o.y || 0) + r * sin(a) * (o.ey || 1)]); } return this.torna(pr, nR, g, { yum: 1, ...o }); }
  // boru: nokta dizisi boyunca; r sayı ya da t→yarıçap; des = [çizgi sayısı, v0, v ölçeği] (id 8 akan ışık çizgileri)
  boru(pts, r, n, g, o = {}) {
    const L = pts.length, { des, ao = 1, s0 = 0 } = o, nr = V(), bn = V(), tg = V(), ilk = this.n; let len = s0;
    for (let k = 0; k < L; k++) {
      const p = pts[k]; if (k === 0) tg.subVectors(pts[1], p); else if (k === L - 1) tg.subVectors(p, pts[k - 1]); else tg.subVectors(pts[k + 1], pts[k - 1]); tg.normalize();
      if (k === 0) nr.set(0, 1, 0), Math.abs(tg.y) > .92 && nr.set(1, 0, 0); else len += p.distanceTo(pts[k - 1]); nr.addScaledVector(tg, -nr.dot(tg)).normalize(); bn.crossVectors(tg, nr);
      const rr = typeof r === 'function' ? r(k / (L - 1)) : r, aa = typeof ao === 'function' ? ao(k / (L - 1)) : ao;
      for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, c = cos(a), s = sin(a), nx = nr.x * c + bn.x * s, ny = nr.y * c + bn.y * s, nz = nr.z * c + bn.z * s; this.v(p.x + nx * rr, p.y + ny * rr, p.z + nz * rr, nx, ny, nz, g, aa, des ? des[0] * i / n + .25 : 0, des ? des[1] + len * des[2] : 0); }
      if (k) for (let i = 0; i < n; i++) { const a = ilk + (k - 1) * (n + 1) + i, b = a + n + 1; this.qn(a, a + 1, b + 1, b); }
    } return len;
  }
  // sarkan sancak: yerel XY düzleminde, üst kenarı y=0, +z'ye bakar; id 7 deseni (etek altın, ortada ışıyan damgalar)
  sancak(w, h, g, o = {}) { const nx = 8, ny = 12, { kat = .22, tohum = 0 } = o, ilk = this.n; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, t = j / ny, x = (u - .5) * w * (1 - .06 * t), sv = Math.abs(u - .5) * 2, y = -h * t - (j === ny ? (1 - sv) * h * .09 : 0), z = kat * t * sin(u * 9 + tohum + t * 2.2) + .5 * kat * t * sin(u * 4 - tohum * 2), dz = kat * t * 9 * cos(u * 9 + tohum + t * 2.2) / w; const l = hyp(dz, 1); this.v(x, y, z, -dz / l, 0, 1 / l, g, .55 + .45 * (1 - t) + .12 * sin(u * 9 + tohum), .03 + .84 * (1 - t), 1 + u * 1.1); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = ilk + j * (nx + 1) + i, b = a + nx + 1; this.I.push(a, b, a + 1, a + 1, b, b + 1); } return this; }
  geo() { const g = new T.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s)); at('position', this.P, 3); at('normal', this.N, 3); at('aC', this.C, 4); at('aM', this.M, 4); at('aU', this.U, 2); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
export const ag = (geo, mat, o = {}) => { const m = new T.Mesh(geo, mat); m.castShadow = o.golge ?? true; m.receiveShadow = o.al ?? true; if (o.noRefl) m.userData.noRefl = true; if (o.kirpma === 0) m.frustumCulled = false; return m; };
export const ornek = (geo, mat, L, o = {}) => { const m = new T.InstancedMesh(geo, mat, L.length), b = new T.Object3D(); L.forEach((l, i) => { b.position.set(l.x || 0, l.y || 0, l.z || 0); b.rotation.set(l.rx || 0, l.ry || 0, l.rz || 0, 'YXZ'); b.scale.set(l.sx ?? l.s ?? 1, l.sy ?? l.s ?? 1, l.sz ?? l.s ?? 1); b.updateMatrix(); m.setMatrixAt(i, b.matrix); }); m.castShadow = o.golge ?? true; m.receiveShadow = o.al ?? true; m.frustumCulled = false; if (o.noRefl) m.userData.noRefl = true; return m; };
export const egri = (pts, n) => new T.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
export const sark = (a, b, sarki, n = 14) => [...Array(n + 1)].map((_, i) => { const t = i / n; return V(mix(a.x, b.x, t), mix(a.y, b.y, t) - sarki * 4 * t * (1 - t), mix(a.z, b.z, t)); });

// ---------------------------------------------------------------- SDF yontu (yüzey ağı): f(x,y,z) işaretli uzaklık (içerisi eksi), bb = [x0,y0,z0,x1,y1,z1], h ızgara adımı, gf(x,y,z) → gereç
export const sm = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, sx = (a, b, k) => -sm(-a, -b, k);
export const el = (x, y, z, cx, cy, cz, rx, ry, rz) => (hyp((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz);
export const bx = (x, y, z, cx, cy, cz, hx, hy, hz, r = 0) => { const dx = Math.abs(x - cx) - hx + r, dy = Math.abs(y - cy) - hy + r, dz = Math.abs(z - cz) - hz + r; return hyp(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - r; };
export const cp = (x, y, z, ax, ay, az, bx_, by, bz, r0, r1 = r0) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx_ - ax, dy = by - ay, dz = bz - az, t = cl((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return hyp(px - dx * t, py - dy * t, pz - dz * t) - mix(r0, r1, t); };
const KEN = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
export function yont(O, f, bb, h, gf) {
  const [x0, y0, z0, x1, y1, z1] = bb, nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, D = new Float32Array(nx * ny * nz), B = 4, lim = h * B * .87 + h * 1.5;
  // kaba eleme: blok merkezindeki uzaklık bloğun yarı köşegeninden büyükse blok yüzeyi kesemez, tek tek hesaplanmaz
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const d = f(x0 + (i + B / 2 - .5) * h, y0 + (j + B / 2 - .5) * h, z0 + (k + B / 2 - .5) * h), uz = Math.abs(d) > lim; for (let c = k; c < Math.min(k + B, nz); c++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++) D[a + nx * (b + ny * c)] = uz ? d : f(x0 + a * h, y0 + b * h, z0 + c * h); }
  const ix = new Int32Array(nx * ny * nz).fill(-1), d = new Float32Array(8), e = h * .5;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mk = 0; for (let c = 0; c < 8; c++) { const v = D[i + (c & 1) + nx * (j + (c >> 1 & 1) + ny * (k + (c >> 2)))]; d[c] = v; if (v < 0) mk |= 1 << c; } if (mk === 0 || mk === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0; for (const [a, b] of KEN) if ((mk >> a & 1) !== (mk >> b & 1)) { const t = d[a] / (d[a] - d[b]); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    const X = x0 + (i + px / n) * h, Y = y0 + (j + py / n) * h, Z = z0 + (k + pz / n) * h; let gx = f(X + e, Y, Z) - f(X - e, Y, Z), gy = f(X, Y + e, Z) - f(X, Y - e, Z), gz = f(X, Y, Z + e) - f(X, Y, Z - e); const l = hyp(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    const ao = cl(.30 + .70 * f(X + gx * h * 3.2, Y + gy * h * 3.2, Z + gz * h * 3.2) / (h * 3.2)) * cl(.55 + .45 * f(X + gx * h * 9, Y + gy * h * 9, Z + gz * h * 9) / (h * 9), .55, 1);
    ix[i + nx * (j + ny * k)] = O.v(X, Y, Z, gx, gy, gz, gf(X, Y, Z), ao);
  }
  const A = (i, j, k) => ix[i + nx * (j + ny * k)], S = (i, j, k) => D[i + nx * (j + ny * k)] < 0;
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = S(i, j, k);
    if (s !== S(i + 1, j, k)) { const a = A(i, j - 1, k - 1), b = A(i, j, k - 1), c = A(i, j, k), q = A(i, j - 1, k); if (a >= 0 && b >= 0 && c >= 0 && q >= 0) O.qn(a, b, c, q); }
    if (s !== S(i, j + 1, k)) { const a = A(i - 1, j, k - 1), b = A(i, j, k - 1), c = A(i, j, k), q = A(i - 1, j, k); if (a >= 0 && b >= 0 && c >= 0 && q >= 0) O.qn(a, b, c, q); }
    if (s !== S(i, j, k + 1)) { const a = A(i - 1, j - 1, k), b = A(i, j - 1, k), c = A(i, j, k), q = A(i - 1, j, k); if (a >= 0 && b >= 0 && c >= 0 && q >= 0) O.qn(a, b, c, q); } }
  return O;
}
// ---------------------------------------------------------------- maskeli kral yontusu (22,9 m; yüzü +z'ye bakar): kukuleta, yüzü örten düz maske, yedi dilli taç, yere dayalı kılıç
const GOZ = (ax, y, z) => cp(ax, y, z, .20, 18.46, 1.26, .76, 18.67, 1.0, .105, .085), MASKE = (x, y, z) => el(x, y, z, 0, 18.3, .5, 1.0, 1.42, .66);
const kralF = (x, y, z) => {
  const ax = Math.abs(x), a = Math.atan2(x, z), t = cl(y / 15.6), tt = Math.pow(t, .85), kz = 2.9;
  const rx = mix(3.55, 2.45, tt), rz = mix(2.95, 1.6, tt), rb = (hyp(x / rx, z / rz) - 1) * Math.min(rx, rz) * .9 - ((1 - t) * (1 - t) * .30 * sin(a * 10 + 1.3 * sin(y * .5)) + (1 - t) * .09 * sin(a * 23 + y * .3)) * .8;
  let d = sx(rb, y - 15.9, .5); d = Math.min(d, Math.max(rb - .13, y - .95), Math.max(rb - .10, Math.abs(y - 10.9) - .34)); // etek şeridi, kemer
  const px = mix(4.5, 3.0, tt), pz = mix(3.7, 1.9, tt); let pe = (hyp(x / px, (z + .25) / pz) - 1) * Math.min(px, pz) * .9 - (1 - t * .7) * .27 * sin(a * 6 + 2.2 + .8 * sin(y * .33)); pe = sx(sx(pe, z - .9 + ax * .25, .5), y - 16.4, .6); d = sm(d, pe, .35); // pelerin
  d = sm(d, el(ax, y, z, 3.05, 15.75, -.1, 1.85, 1.05, 1.7), .3); d = Math.min(d, el(ax, y, z, 3.5, 14.95, -.1, 1.45, .8, 1.5)); d = sm(d, el(x, y, z, 0, 14.0, 1.25, 1.55, 1.75, .75), .25); // omuzluklar, göğüs zırhı
  d = sm(d, cp(ax, y, z, 3.0, 15.4, .1, 2.75, 12.3, 1.0, 1.0, 1.2), .3); d = sm(d, cp(ax, y, z, 2.6, 12.3, 1.2, .45, 11.75, 2.8, .62, .45), .25); d = sm(d, el(ax, y, z, .38, 11.75, 2.85, .55, .46, .55), .15); // yen, ön kol, eldiven
  const hw = mix(.36, .62, cl(y / 10.2)); d = Math.min(d, Math.max(ax - hw, Math.abs(z - kz) - .19 * (1 - .75 * ax / hw), y - 10.2, -y - .5), bx(x, y, z, 0, 10.35, kz, 1.75, .22, .3, .1), el(ax, y, z, 1.8, 10.2, kz, .34, .42, .32), cp(x, y, z, 0, 10.5, kz, 0, 11.6, kz, .19), el(x, y, z, 0, 11.85, kz, .4, .4, .4)); // kılıç
  if (y > 13.2) {
    let ku = el(x, y, z, 0, 18.55, -.2, 1.78, 2.12, 2.0); ku = sm(ku, cp(x, y, z, 0, 17.3, -.5, 0, 16.2, -.6, 1.75, 2.6), .5); ku = sm(ku, cp(ax, y, z, .9, 17.0, .2, 2.2, 16.3, .1, .9, .8), .4); ku = sx(ku, -el(x, y, z, 0, 18.35, 1.25, 1.14, 1.5, 1.2), .18); d = sm(d, ku, .3); // kukuleta
    let ma = MASKE(x, y, z); ma = sm(ma, cp(ax, y, z, 0, 18.62, 1.14, .78, 19.0, .92, .13, .09), .08); ma = Math.min(ma, bx(x, y, z, 0, 18.05, 1.1, .075, .98, .16, .03)); ma = sx(ma, -GOZ(ax, y, z), .04); ma = sx(ma, -Math.min(cp(ax, y, z, .24, 17.22, 1.02, .24, 17.72, 1.1, .05), cp(ax, y, z, .48, 17.32, .92, .48, 17.76, 1.0, .05)), .03); d = Math.min(d, ma); // maske: kaş, orta sırt, göz yarıkları, ağız ızgarası
    const rr = hyp(x, z + .2), an = Math.atan2(x, z + .2), q = ((an + PI / 8) % (PI / 4) + PI / 4) % (PI / 4) - PI / 8; d = Math.min(d, Math.max(Math.abs(rr - 1.5) - .16, Math.abs(y - 19.95) - .34), cp(rr * sin(q) * 1.6, y, rr * cos(q), 0, 20.1, 1.5, 0, 22.0 + (Math.abs(an) < PI / 8 ? .9 : 0), 1.95, .26, .03) / 1.6); // taç
  }
  return d;
};
const kralG = (x, y, z) => {
  const ax = Math.abs(x);
  if (y > 16.9) { if (z > .7 && GOZ(ax, y, z) < .04) return GR.goz; if (z > .42 && y < 19.7 && MASKE(x, y, z) < .16) return GR.altin; const rr = hyp(x, z + .2); if (y > 19.58 && (rr > 1.22 || y > 20.5)) return GR.altin; return GR.tasK; }
  if (el(ax, y, z, .38, 11.75, 2.85, .55, .46, .55) < .1 || cp(ax, y, z, 2.6, 12.3, 1.2, .45, 11.75, 2.8, .62, .45) < .08) return GR.metal;
  if (Math.abs(z - 2.9) < .5 && ax < 2.3 && y < 12.3) return y > 10.08 ? GR.altin : GR.celik;
  if (y < .95 || Math.abs(y - 10.9) < .36 && z > -1.2) return GR.altinK; if (el(ax, y, z, 3.05, 15.75, -.1, 1.85, 1.05, 1.7) < .12 || el(ax, y, z, 3.5, 14.95, -.1, 1.45, .8, 1.5) < .08 || el(x, y, z, 0, 14.0, 1.25, 1.55, 1.75, .75) < .06) return GR.metal;
  return z < -.3 || ax > 2.6 ? GR.tasK : GR.tas;
};
// kaide + yontu; ayr: 1 ince (gövde ve baş ayrı çözünürlükte), 0 gölge/yansıma için kaba
export function kralOrgu(ayr) {
  const O = new Orgu(), kh = 2.6; // sekizgen kaide: altın kuşaklı
  O.torna([[4.9, 0, GR.tasK, .5], [4.9, .7, GR.altinK, .8], [4.6, .7, GR.altinK], [4.6, .95, GR.tas, .8], [4.35, 1.1, GR.tas, .8], [4.35, 2.1, GR.altin, 1], [4.55, 2.25, GR.altin], [4.55, 2.45, GR.tasK], [4.3, kh, GR.tasK], [0, kh]], 8, GR.tas, { duz: 1, a0: PI / 8, a1: 2 * PI + PI / 8 });
  O.it(0, kh, 0, 0, () => { if (ayr) { yont(O, (x, y, z) => Math.max(kralF(x, y, z), y - 16.9), [-5.3, .04, -4.3, 5.3, 17.2, 4.1], .25, kralG); yont(O, (x, y, z) => Math.max(kralF(x, y, z), 16.9 - y), [-2.5, 16.7, -2.7, 2.5, 23.4, 2.3], .115, kralG); } else yont(O, kralF, [-5.3, .04, -4.3, 5.3, 23.4, 4.1], .62, kralG); });
  return O.geo();
}
let KRAL = null; export const kralGeo = () => { if (!KRAL) { KRAL = kralOrgu(1); KRAL.userData.hafif = kralOrgu(0); } return KRAL; };
// yalnız baş (kapı üstü kabartması, salon süsü): ölçeklenip gömülür
export const kralBas = (O, h = .13) => yont(O, (x, y, z) => Math.max(kralF(x, y, z), 16.6 - y), [-2.6, 16.4, -2.8, 2.6, 23.4, 2.4], h, kralG);

// ---------------------------------------------------------------- ışıma gereçleri (ana sahnede, derinlik sınanır; eklemeli)
const EKLE = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
const VS = a => `${a}varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;`;
// ışık ırmakları: silinmiş evrenlerin yıldız ışığı; her ırmak çapraz iki şerit (her açıdan dolgun görünsün)
export function nehirGeo(L, bak = V(0, 10, 0)) {
  const P = [], U = [], C = [], Q = [], I = []; let n = 0;
  for (const r of L) { const N = r.n || 56, pts = egri(r.pts, N), tg = V(), yan = V(), d = V(), ust = V(); let s = 0;
    for (let c = 0; c < 2; c++) { const ilk = n; s = 0; for (let i = 0; i <= N; i++) { const p = pts[i], t = i / N; tg.subVectors(pts[Math.min(i + 1, N)], pts[Math.max(i - 1, 0)]).normalize(); d.subVectors(bak, p).normalize(); yan.crossVectors(tg, d).normalize(); ust.crossVectors(tg, yan); if (i) s += p.distanceTo(pts[i - 1]); const w = mix(r.w0, r.w1, t) * .5, e = c ? ust : yan; for (const v of [-1, 1]) { P.push(p.x + e.x * w * v, p.y + e.y * w * v, p.z + e.z * w * v); U.push(s / (r.w0 + r.w1) * 2, v); C.push(...r.c); Q.push(r.ph ?? 0, r.hiz ?? 1, t); n++; } if (i) I.push(ilk + i * 2 - 2, ilk + i * 2 - 1, ilk + i * 2, ilk + i * 2 - 1, ilk + i * 2 + 1, ilk + i * 2); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); return g;
}
export const nehirMat = eng => new T.ShaderMaterial({ ...EKLE, uniforms: { ...eng.pick('uTime'), uK: { value: 1 } }, vertexShader: VS('attribute vec2 aU;attribute vec3 aC,aQ;varying vec2 vU;varying vec3 vC,vQ;') + 'vU=aU;vC=aC;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: NOISE + `varying vec2 vU;varying vec3 vC,vQ,vW;uniform float uTime,uK;void main(){float v=vU.y,a=exp(-v*v*4.5),s=vU.x*1.7-uTime*vQ.y*.11+vQ.x*13.;
    float n=fb(vec2(s*.9,v*1.8+vQ.x*7.)),n2=fb(vec2(s*3.3+3.,v*4.6-1.7));float tel=smoothstep(.40,.78,n)+smoothstep(.52,.86,n2)*.7;
    vec2 g=vec2(s*16.,v*7.+vQ.x*3.),f=fract(g)-.5;float h=h21(floor(g)+17.*vQ.x);float yl=step(.86,h)*exp(-dot(f*vec2(.5,1.),f*vec2(.5,1.))*26.)*(.45+.55*sin(uTime*2.6+h*90.));
    float uc=smoothstep(0.,.14,vQ.z)*smoothstep(1.,.86,vQ.z);vec3 c=vC*a*(.07+tel*.50)+vC*exp(-v*v*46.)*.55+mix(vC,vec3(1.),.7)*yl*a*2.4;gl_FragColor=vec4(c*uc*uK,0.);}` });
// yeşil alev: her ocakta çapraz iki dikey levha
export function alevGeo(L) { const P = [], U = [], Q = [], I = []; let n = 0; L.forEach((l, k) => { for (let c = 0; c < 2; c++) { const dx = c ? 0 : l.w / 2, dz = c ? l.w / 2 : 0; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(l.x + dx * u, l.y + v * l.h, l.z + dz * u); U.push(u, v); Q.push(k * 1.37 + c * .5); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 1)); g.setIndex(I); return g; }
export const alevMat = (eng, c = [.22, 1.5, .48]) => new T.ShaderMaterial({ ...EKLE, uniforms: { ...eng.pick('uTime'), uK: { value: 1 }, uC: { value: new T.Vector3(...c) } }, vertexShader: VS('attribute vec2 aU;attribute float aQ;varying vec2 vU;varying float vQ;') + 'vU=aU;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: NOISE + `varying vec2 vU;varying float vQ;uniform float uTime,uK;uniform vec3 uC;void main(){float y=vU.y,x=vU.x,t=uTime*1.5+vQ*3.;float n=fb(vec2(x*1.5+vQ*3.,y*2.4-t)),n2=vn(vec2(x*4.+vQ,y*5.-t*2.1));
    float w=(1.-y)*.66+.04,d=abs(x+(n-.5)*.8*y)/w;float m=smoothstep(1.,.2,d)*smoothstep(1.,.5,y+(n2-.5)*.4)*smoothstep(0.,.07,y);vec3 c=mix(uC,vec3(1.1,1.7,1.1),smoothstep(.6,1.,m)*.45)*m*(.8+n2*1.1);gl_FragColor=vec4(c*uK,0.);}` });
// başka evrenlere açılan sivri kenarlı pencereler. L: { p merkez, n pencerenin baktığı yön (birim), r yarıçap, tur 0 yıldız alanı 1 mavi gezegen 2 yanan gök 3 aydınlanan gök, es açılma eşiği }
export function evrenGeo(L, R) {
  const P = [], Q = [], S = [], N = [], I = [], a = V(), b = V(); let n = 0;
  for (const l of L) { const nn = l.n; a.set(0, 1, 0); if (Math.abs(nn.y) > .9) a.set(1, 0, 0); a.addScaledVector(nn, -a.dot(nn)).normalize(); b.crossVectors(nn, a); const ro = R() * 6.28, c = cos(ro), s = sin(ro), to = R();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = (u * c - v * s) * l.r, y = (u * s + v * c) * l.r; P.push(l.p.x + a.x * x + b.x * y, l.p.y + a.y * x + b.y * y, l.p.z + a.z * x + b.z * y); Q.push(u, v, l.tur, l.es); S.push(to); N.push(nn.x, nn.y, nn.z); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 4)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 1)); g.setAttribute('aN', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const evrenMat = eng => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...eng.pick('uTime', 'uCam'), uK: { value: 0 }, uP: { value: 1 } }, vertexShader: VS('attribute vec4 aQ;attribute float aS;attribute vec3 aN;varying vec4 vQ;varying float vS;varying vec3 vN;') + 'vQ=aQ;vS=aS;vN=aN;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: NOISE + `varying vec4 vQ;varying float vS;varying vec3 vN,vW;uniform float uTime,uK,uP;uniform vec3 uCam;
    float kenar(float an,float sd){float N=7.,t=(an+3.14159)/6.28318*N,i=floor(t),f=t-i,d=6.28318/N;float r0=.28+.72*h11(mod(i,N)*1.7+sd*17.),r1=.28+.72*h11(mod(i+1.,N)*1.7+sd*17.);return r0*r1*sin(d)/(r0*sin(d*f)+r1*sin(d*(1.-f)));}
    float yz(vec3 d,float s){vec3 p=d*s,i=floor(p),f=fract(p)-.5;float h=h31(i);return step(.955,h)*smoothstep(.26,0.,length(f+(h33(i)-.5)*.4))*(.35+.65*fract(h*71.));}
    void main(){float ac=smoothstep(vQ.w,vQ.w+.14,uK);if(ac<=0.)discard;vec2 qq=vQ.xy*vec2(1.,1.+1.3*fract(vS*7.3));float r=length(qq),an=atan(qq.y,qq.x);
      float kn=kenar(an,vS)*ac*(1.+.02*sin(uTime*2.3+vS*9.));if(r>kn)discard;
      vec3 d=normalize(vW-uCam);vec3 c;float st=yz(d,70.)+yz(d,130.)*.6;
      if(vQ.z<.5){float nb=fb3(d*2.6+vS*8.);c=vec3(.10,.17,.46)*pow(nb,2.2)*3.+vec3(.60,.20,.62)*pow(fb3(d*4.1+3.+vS),3.)*1.5+vec3(1.,.95,.88)*st*4.;}
      else if(vQ.z<1.5){vec3 pc=normalize(vN+vec3(.12,.10,-.05));float cs=dot(d,pc),R=.40,sn=sqrt(max(0.,1.-cs*cs));c=vec3(.01,.015,.04)+vec3(1.,.95,.88)*st*3.;
        if(cs>0.&&sn<R){vec3 q=(d-pc*cs)/R;float qz=sqrt(max(0.,1.-dot(q,q)));vec3 nn=normalize(q-pc*qz);float lt=max(0.,dot(nn,normalize(vec3(.55,.45,-.4))));float kr=fb3(nn*2.3+vS*5.),bl=fb3(nn*4.2+vec3(uTime*.012,0.,0.)+vS);
          vec3 yz2=mix(vec3(.015,.10,.34),vec3(.05,.26,.10),smoothstep(.50,.58,kr));yz2=mix(yz2,vec3(.9),smoothstep(.52,.72,bl)*.85);c=yz2*(lt*2.4+.03)+vec3(.20,.50,1.2)*pow(1.-qz,3.)*(.35+lt*1.6);}
        else c+=vec3(.16,.40,1.)*exp(-(sn-R)*16.)*step(0.,cs)*.9;}
      else if(vQ.z<2.5){float h=d.y+.12*fb(d.xz*3.+vS*4.);float nb=fb3(vec3(d.xz*2.4,d.y*4.)+vec3(0.,uTime*.02,vS*7.));c=mix(vec3(.30,.015,.0),vec3(2.6,.62,.06),smoothstep(.30,.72,nb))+vec3(3.,1.8,.5)*pow(nb,6.)*3.;c*=.35+smoothstep(-.1,.5,h);c=mix(vec3(.004,.002,.002),c,smoothstep(-.02,.03,h-.06*vn(d.xz*40.+vS*30.)*step(.5,vn(d.xz*9.))));}
      else{float h=d.y*.5+.5;float bl=fb3(vec3(d.xz*2.2,d.y*3.)+vS*6.+vec3(uTime*.01,0.,0.));c=mix(vec3(1.25,.72,.30),vec3(.07,.22,.80),smoothstep(.30,.85,h+vS*.2));c=mix(c,vec3(1.,.95,.9),smoothstep(.50,.78,bl)*.6);c+=vec3(3.,2.2,1.1)*pow(max(0.,dot(d,normalize(vN+vec3(.2,.25,0.)))),90.);c+=vec3(1.)*st*step(.75,vS)*2.;}
      float e=smoothstep(kn-.045,kn,r);c=mix(c*uP,vec3(4.,5.,6.5),e*e)+vec3(.5,.7,1.)*smoothstep(kn-.22,kn,r)*.22;gl_FragColor=vec4(c,1.);}` });
// genel eklemeli gereç (çatlak, ışık hüzmesi, geçit perdesi): parça gölgelendiricisi gövdesi verilir; vW dünya konumu, vU aU'dan gelir
export const isiMat = (eng, govde, uni = {}) => new T.ShaderMaterial({ ...EKLE, uniforms: { ...eng.pick('uTime', 'uCam'), uK: { value: 1 }, ...uni }, vertexShader: VS('attribute vec2 aU;varying vec2 vU;') + 'vU=aU;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: NOISE + 'varying vec2 vU;varying vec3 vW;uniform float uTime,uK;uniform vec3 uCam;' + govde });
export const duzGeo = L => { const P = [], U = [], I = []; let n = 0; for (const q of L) { for (let k = 0; k < 4; k++) { P.push(...q[k]); U.push(...(q[4] ? q[4][k] : [[0, 0], [1, 0], [1, 1], [0, 1]][k])); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
// kalıcı ışıkların bekçisi: set'in haritası etkin değilken (tick durunca) ışıkları listeden düşürür
export const bekci = (W, S, L) => W.e.hooks.push(() => { if (S.canli && W.w?.set !== S) { S.canli = false; for (const l of L) { const j = W.fx.lights.indexOf(l); if (j >= 0) W.fx.lights.splice(j, 1); } } });
// borulardaki enerji akışı: ırmak şeritleriyle aynı geometri, kuyruklu nabızlar boru boyunca akar
export const akisMat = eng => new T.ShaderMaterial({ ...EKLE, uniforms: { ...eng.pick('uTime'), uK: { value: 1 } }, vertexShader: VS('attribute vec2 aU;attribute vec3 aC,aQ;varying vec2 vU;varying vec3 vC,vQ;') + 'vU=aU;vC=aC;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: NOISE + `varying vec2 vU;varying vec3 vC,vQ,vW;uniform float uTime,uK;void main(){float v=vU.y,a=exp(-v*v*5.),s=vU.x,t=uTime*vQ.y*.012;float nb=pow(1.-fract(s*.045-t+vQ.x),5.)+.4*pow(1.-fract(s*.12-t*1.7+vQ.x*3.),9.);float n=.85+.15*vn(vec2(s*.6-t*30.,v*3.+vQ.x*9.));
    float uc=smoothstep(0.,.04,vQ.z)*smoothstep(1.,.97,vQ.z);gl_FragColor=vec4(vC*(exp(-v*v*34.)*.30+a*nb*n*1.7)*uc*uK,0.);}` });
