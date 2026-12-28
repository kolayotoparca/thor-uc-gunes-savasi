// Şehir örgüleri: örgü kurucu, bina üreteci (sağlam, hasarlı, iskelet, çökmüş), araçlar ve sokak eşyaları
import * as T from 'three';
export const PI = Math.PI, S = Math.sin, C = Math.cos, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (v, a, b) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, lr = (a, b, t) => a + (b - a) * t;
export const zar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hs = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export const gur = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g; };
export const fbm = (x, y) => gur(x, y) * .55 + gur(x * 2.3 + 7, y * 2.3 + 3) * .3 + gur(x * 5.1 + 1, y * 5.1 + 9) * .15;
const k = (n, r = .8, e = 0) => [n / 20, r, e, 10];
export const M = { duvar: k(0, .85), cephe: st => k(1, .8, st / 8), cam: (kirik = 0) => k(2, .1, kirik), boya: k(3, .6), arac: y => k(4, .3, y), tabela: (e = 1, s = 0) => k(5, e, s), demir: k(6, .7), su: k(7, .06), kaldirim: (b = 0) => k(8, .8, b), isik: (kanal = 0, tit = 0) => k(9, tit, kanal / 8), toprak: k(10, .95), koyu: [0, .7, 0, 14], kaya: [0, .9, 0, 5], celik: [.9, .5, 0, 13], metal: [1, .6, 0, 2], hat: [.9, .45, 0, 8], kumas: [0, .9, 0, 1] };
const _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
export const mat = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));

export class Orgu {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.U = []; this.I = []; this.n = 0; this.mt = null; }
  ile(m, fn) { const e = this.mt; this.mt = e ? e.clone().multiply(m) : m; fn(); this.mt = e; }
  k(x, y, z, nx, ny, nz, c, m, u = 0, v = 0, ao = 1) {
    const t = this.mt; if (t) { const e = t.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], A = e[0] * nx + e[4] * ny + e[8] * nz, B = e[1] * nx + e[5] * ny + e[9] * nz, D = e[2] * nx + e[6] * ny + e[10] * nz, l = 1 / (Math.hypot(A, B, D) || 1); x = X; y = Y; z = Z; nx = A * l; ny = B * l; nz = D * l; }
    this.P.push(x, y, z); this.N.push(nx, ny, nz); this.C.push(Math.sqrt(c[0]), Math.sqrt(c[1]), Math.sqrt(c[2]), ao); this.M.push(m[0], m[1], m[2], m[3] / 15); this.U.push(u / 64, v / 64); return this.n++;
  }
  // dört köşe dıştan bakınca saat yönünün tersine; uv ve ao köşe başına verilebilir
  dort(a, b, c, d, col, m, uv, ao) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const q = [a, b, c, d].map((p, i) => this.k(p[0], p[1], p[2], nx, ny, nz, col, m, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, ao ? ao[i] : 1)); this.I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  ucgen(a, b, c, col, m) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / (Math.hypot(nx, ny, nz) || 1); const q = [a, b, c].map(p => this.k(p[0], p[1], p[2], nx * l, ny * l, nz * l, col, m)); this.I.push(q[0], q[1], q[2]); }
  // eksenlere dizili kutu; o.yok: çizilmeyecek yüzler ('x','X','y','Y','z','Z' küçük = eksi yön), o.ao: [alt, üst]
  kutu(x0, y0, z0, x1, y1, z1, col, m, o = {}) {
    const y = o.yok || '', a0 = o.ao ? o.ao[0] : 1, a1 = o.ao ? o.ao[1] : 1, A = [a0, a0, a1, a1];
    if (!y.includes('X')) this.dort([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, m, 0, A); if (!y.includes('x')) this.dort([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, m, 0, A);
    if (!y.includes('Z')) this.dort([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, m, 0, A); if (!y.includes('z')) this.dort([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, m, 0, A);
    if (!y.includes('Y')) this.dort([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.ust || col, m, 0, [a1, a1, a1, a1]); if (!y.includes('y')) this.dort([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, m, 0, [a0, a0, a0, a0]);
  }
  // köşeleri oynatılmış kutu: moloz parçası, kırık beton
  parca(x, y, z, sx, sy, sz, R, col, m, oy = .32) {
    const p = []; for (let i = 0; i < 8; i++) p.push([x + ((i & 1) - .5) * sx * (1 + (R() - .5) * oy * 2), y + ((i >> 1 & 1) - .5) * sy * (1 + (R() - .5) * oy * 2), z + ((i >> 2 & 1) - .5) * sz * (1 + (R() - .5) * oy * 2)]);
    for (const f of [[5, 1, 3, 7], [0, 4, 6, 2], [4, 5, 7, 6], [1, 0, 2, 3], [6, 7, 3, 2], [0, 1, 5, 4]]) this.dort(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, m);
  }
  // dikey çokgen gövde (yumuşak normal); r0 alt, r1 üst yarıçap
  silindir(x, y0, z, r0, r1, h, sg, col, m, kap = 1, ao = [1, 1]) {
    const b = this.n; for (let i = 0; i <= sg; i++) { const a = i / sg * 2 * PI, c = C(a), s = S(a); this.k(x + c * r0, y0, z + s * r0, c, (r0 - r1) / h, s, col, m, 0, 0, ao[0]); this.k(x + c * r1, y0 + h, z + s * r1, c, (r0 - r1) / h, s, col, m, 0, 0, ao[1]); }
    for (let i = 0; i < sg; i++) { const q = b + i * 2; this.I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    if (kap && r1 > .01) { const c = this.k(x, y0 + h, z, 0, 1, 0, col, m), e = this.n; for (let i = 0; i <= sg; i++) { const a = i / sg * 2 * PI; this.k(x + C(a) * r1, y0 + h, z + S(a) * r1, 0, 1, 0, col, m); } for (let i = 0; i < sg; i++) this.I.push(c, e + i + 1, e + i); }
  }
  // iki nokta arasında boru
  boru(a, b, r, sg, col, m, r2 = r) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return; d.divideScalar(L); const x = new T.Vector3(0, 1, 0).cross(d); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = new T.Vector3().crossVectors(d, x), b0 = this.n;
    for (let i = 0; i <= sg; i++) { const t = i / sg * 2 * PI, nx = x.x * C(t) + y.x * S(t), ny = x.y * C(t) + y.y * S(t), nz = x.z * C(t) + y.z * S(t); this.k(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, col, m); this.k(b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz, col, m); }
    for (let i = 0; i < sg; i++) { const q = b0 + i * 2; this.I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  // yumru: düşük çokgenli, köşeleri oynatılmış küre (ağaç tacı, çalı)
  kure(x, y, z, rx, ry, rz, R, col, m, oy = .3) {
    const b = this.n, E = [1.57, .62, 0, -.62, -1.57], n = 6; for (let j = 0; j < 5; j++) for (let i = 0; i < (j === 0 || j === 4 ? 1 : n); i++) { const a = i / n * 2 * PI + j * .5, e = E[j], k = 1 + (R() - .5) * oy * 2, nx = C(a) * C(e), ny = S(e), nz = S(a) * C(e); this.k(x + nx * rx * k, y + ny * ry * k, z + nz * rz * k, nx, ny, nz, col, m, 0, 0, .55 + .45 * (ny * .5 + .5)); }
    for (let i = 0; i < n; i++) { const i1 = (i + 1) % n; this.I.push(b, b + 1 + i1, b + 1 + i); for (let j = 0; j < 2; j++) { const p = b + 1 + j * n, q = p + n; this.I.push(p + i, p + i1, q + i, p + i1, q + i1, q + i); } this.I.push(b + 1 + 3 * n, b + 1 + 2 * n + i, b + 1 + 2 * n + i1); }
  }
  // sarkan kablo
  kablo(a, b, sark, n, r, col, m) { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [lr(a[0], b[0], t), lr(a[1], b[1], t) - sark * 4 * t * (1 - t), lr(a[2], b[2], t)]; this.boru(p, q, r, 3, col, m); p = q; } }
  // yükseklik ızgarası: h(x,z) <= 0 olan yerler çizilmez (zemine karışır)
  izgara(x0, z0, x1, z1, nx, nz, hf, cf, m, taban = 0) {
    const b = this.n, H = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lr(x0, x1, i / nx), z = lr(z0, z1, j / nz), h = hf(x, z), e = .35, dx = hf(x + e, z) - hf(x - e, z), dz = hf(x, z + e) - hf(x, z - e), l = 1 / Math.hypot(dx, 2 * e, dz); H.push(h); this.k(x, taban + (h > 0 ? h : -.06), z, -dx * l, 2 * e * l, -dz * l, cf(x, z, h), m, 0, 0, cl(.55 + h * .25, .5, 1)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, c = a + nx + 1, q = j * (nx + 1) + i; if (H[q] <= 0 && H[q + 1] <= 0 && H[q + nx + 1] <= 0 && H[q + nx + 2] <= 0) continue; this.I.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  // ışık kartı / hale için ayrı kurucular bunu kullanmaz; yalnız uber öznitelikli örgü
  geo() { const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); at('position', this.P, 3); at('normal', this.N, 3); at('aC', this.C, 4); at('aM', this.M, 4); at('aU', this.U, 2); g.setIndex(this.n > 65535 ? new T.BufferAttribute(new Uint32Array(this.I), 1) : this.I); g.computeBoundingSphere(); return g; }
}

// ---------------------------------------------------------------- çarpışma: dikdörtgeni dairelerle doldur
export function dikCol(cols, x0, x1, z0, z1, h, g = 'bina', pay = 0, R = 152) {
  x0 -= pay; x1 += pay; z0 -= pay; z1 += pay; const w = x1 - x0, d = z1 - z0, r = cl(Math.min(w, d) / 2, .6, 4.6), nx = Math.max(1, Math.ceil((w - 2 * r) / (r * 1.3))), nz = Math.max(1, Math.ceil((d - 2 * r) / (r * 1.3)));
  const ek = (x, z, r) => { if (Math.hypot(x, z) - r < R) cols.push({ x, z, r, h, g }); };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if ((w - 2 * r < .01 && i) || (d - 2 * r < .01 && j)) continue; ek(x0 + r + (w - 2 * r) * i / nx, z0 + r + (d - 2 * r) * j / nz, r); }
  if (r > 2.2) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) ek(x + (x === x0 ? 1.5 : -1.5), z + (z === z0 ? 1.5 : -1.5), 1.5);
}

// ---------------------------------------------------------------- bina
// B: { x0,x1,z0,z1, kat, d (0 sağlam, 1 hasarlı, 2 iskelet, 3 çökmüş), s (tohum), stil (0 delikli, 1 şerit, 2 cam giydirme, 4 dar), renk, bay, kh, g0, sus (zemin kat tabelaları), tac }
const ODA = [[.42, .40, .34], [.30, .36, .34], [.40, .33, .28], [.26, .30, .36], [.44, .42, .40], [.36, .30, .30], [.33, .35, .28]], BETON = [.22, .21, .20], TAVAN = [.30, .29, .28];
export function bina(o, B, lo, ay, yigin = true) {
  const { x0, x1, z0, z1, kat, d = 0, s = 1 } = B, R = zar(s * 7919 + 13), kh = B.kh || 3.5, g0 = B.g0 || 4.6, st = B.stil ?? 0, renk = B.renk || [.3, .29, .27], bay = B.bay || 3.3;
  const nx = Math.max(2, Math.round((x1 - x0) / bay)), nz = Math.max(2, Math.round((z1 - z0) / bay)), bx = (x1 - x0) / nx, bz = (z1 - z0) / nz, Y = f => f <= 0 ? 0 : g0 + (f - 1) * kh, u0 = Math.floor(R() * 40) + 2, v0 = Math.floor(R() * 20) + 2;
  const ek = [d === 1 ? .86 + R() * .3 : .52 + R() * .42, (R() - .5) * (d === 1 ? .5 : 1.2), (R() - .5) * (d === 1 ? .5 : 1.2)], hc = [];
  for (let i = 0; i < nx; i++) { hc[i] = []; for (let j = 0; j < nz; j++) { let h = kat; if (d) { h = kat * (ek[0] + ek[1] * ((i + .5) / nx * 2 - 1) + ek[2] * ((j + .5) / nz * 2 - 1)) + (gur(i * .55 + s, j * .55 + s * 3) - .5) * kat * .55; if (d === 3) h *= .2; h = cl(Math.round(h), d === 3 ? 0 : Math.min(2, kat), kat); } if (B.ezik) for (const q of B.ezik) { const di = Math.hypot(x0 + (i + .5) * bx - q[0], z0 + (j + .5) * bz - q[1]); if (di < q[2]) h = Math.min(h, Math.floor(di / q[2] * 4)); } if (B.hf) h = B.hf(i, j, nx, nz, h); hc[i][j] = h; } }
  let hmax = 0; for (const r of hc) for (const h of r) hmax = Math.max(hmax, h);
  const yan = [{ ax: x1, az: z0, dx: -1, dz: 0, bw: bx, nb: nx, c: b => [nx - 1 - b, 0] }, { ax: x0, az: z0, dx: 0, dz: 1, bw: bz, nb: nz, c: b => [0, b] }, { ax: x0, az: z1, dx: 1, dz: 0, bw: bx, nb: nx, c: b => [b, nz - 1] }, { ax: x1, az: z1, dx: 0, dz: -1, bw: bz, nb: nz, c: b => [nx - 1, nz - 1 - b] }];
  // patlama delikleri
  const del = []; if (d) for (let i = 0, n = d === 1 ? 2 + (R() * 3 | 0) : 3 + (R() * 4 | 0); i < n; i++) del.push({ s: R() * 4 | 0, b: R(), f: .08 + R() * .8, r: 1.2 + R() * 2.6 });
  const var_ = (si, b, f) => { const y = yan[si], [i, j] = y.c(b); if (f >= hc[i][j]) return false; if (!d) return true; for (const q of del) if (q.s === si) { const db = b + .5 - q.b * y.nb, df = (f + .5 - q.f * kat) * 1.15; if (db * db + df * df < q.r * q.r * (.6 + .8 * hs(b + si * 31, f + s))) return false; }
    const n = gur(b * .5 + si * 9.1 + s, f * .5 + s * 1.7), h = hs(b * 7 + si * 13 + s, f * 5 + s); return d === 1 ? h > .05 && n > .2 : d === 2 ? n > .56 || (f < 2 && h > .5) : h > .3; };
  const P = (y, b) => [y.ax + y.dx * y.bw * b, y.az + y.dz * y.bw * b], sut = new Set();
  yan.forEach((y, si) => {
    const nxn = -y.dz, nzn = y.dx, G = []; for (let f = 0; f < hmax; f++) { G[f] = []; for (let b = 0; b < y.nb; b++) G[f][b] = var_(si, b, f); }
    // açgözlü birleştirme: zemin kat ayrı (vitrin biçimi)
    const kul = G.map(r => r.map(() => false)); for (let f = 0; f < hmax; f++) for (let b = 0; b < y.nb; b++) { if (!G[f][b] || kul[f][b]) continue; let b1 = b; while (b1 < y.nb && G[f][b1] && !kul[f][b1]) b1++; let f1 = f + 1; if (f > 0) for (; f1 < hmax; f1++) { let tam = true; for (let q = b; q < b1; q++) if (!G[f1][q] || kul[f1][q]) { tam = false; break; } if (!tam) break; }
      for (let ff = f; ff < f1; ff++) for (let q = b; q < b1; q++) kul[ff][q] = true; const [xa, za] = P(y, b), [xb, zb] = P(y, b1), ya = Y(f), yb = Y(f1), m = M.cephe(f === 0 ? 3 : st), uo = u0 + si * 17;
      o.dort([xa, ya, za], [xb, ya, zb], [xb, yb, zb], [xa, yb, za], renk, m, [[uo + b, v0 + f], [uo + b1, v0 + f], [uo + b1, v0 + f1], [uo + b, v0 + f1]], f === 0 ? [.62, .62, 1, 1] : null);
      if (!lo && st !== 2 && (f === 0 || st !== 1)) for (let ff = f === 0 ? 1 : f; ff <= f1; ff++) { if (ff > 1 && st === 0 && ff % 2) continue; const yy = Y(ff), ck = ff === 1 ? .32 : .16, hh = ff === 1 ? .34 : .2, mm = Math.atan2(y.dx, y.dz); o.ile(mat(xa, yy - hh * .5, za, mm), () => o.kutu(-ck, -hh / 2, 0, 0, hh / 2, (b1 - b) * y.bw, renk.map(v => v * 1.08), M.duvar, { yok: 'X' })); } }
    for (let b = 0; b < y.nb; b++) {
      const [i, j] = y.c(b), h = hc[i][j], [xa, za] = P(y, b), [xb, zb] = P(y, b + 1);
      // kırık tepe: yarım kalmış duvar parçası (arkası sıva)
      if (d && h < kat && h > 0 && hs(b + si * 5 + s, h) > .25) { const t0 = hs(b + si * 3 + s, 7) * 1.25, t1 = hs(b + 1 + si * 3 + s, 7) * 1.25, ya = Y(h), m = M.cephe(st), uo = u0 + si * 17; if (t0 + t1 > .25) { o.dort([xa, ya, za], [xb, ya, zb], [xb, ya + t1 * kh, zb], [xa, ya + t0 * kh, za], renk, m, [[uo + b, v0 + h], [uo + b + 1, v0 + h], [uo + b + 1, v0 + h + t1], [uo + b, v0 + h + t0]]); if (!lo) o.dort([xb - nxn * .25, ya, zb - nzn * .25], [xa - nxn * .25, ya, za - nzn * .25], [xa - nxn * .25, ya + t0 * kh, za - nzn * .25], [xb - nxn * .25, ya + t1 * kh, zb - nzn * .25], ODA[(b + si) % 7], M.duvar); } }
      if (!lo && ay && (st === 0 || st === 4) && y.bw > 2.6 && hs(b * 3 + si * 5 + s, 77) > .60) for (let f = 1; f < h; f++) { if (!G[f][b]) continue; const hh = hs(b + si * 9 + s, f * 3 + 5); if (d && hh < .4) continue; const w = y.bw * .42, eg = d && hh > .86 ? .9 : 0, KR = [.06, .06, .065];
        o.ile(mat((xa + xb) / 2, Y(f), (za + zb) / 2, Math.atan2(nxn, nzn), eg), () => { o.kutu(-w, -.07, 0, w, .07, 1.15, renk.map(v => v * 1.1), M.duvar, { yok: 'z' }); o.kutu(-w, .07, 1.1, w, 1.0, 1.15, KR, M.metal, { yok: 'y' }); o.kutu(-w, .07, 0, -w + .05, 1.0, 1.1, KR, M.metal, { yok: 'yz' }); o.kutu(w - .05, .07, 0, w, 1.0, 1.1, KR, M.metal, { yok: 'yz' }); }); }
      if (lo || !d) continue;
      for (let f = 0; f < h; f++) {
        if (G[f][b]) continue; const ya = Y(f), yb = Y(f + 1) - .3, dr = Math.min(bay * 1.35, (y.dx ? z1 - z0 : x1 - x0) * .42), rk = ODA[(hs(b + si * 11 + s, f) * 7) | 0], ix = -nxn * dr, iz = -nzn * dr;
        // oda: arka duvar, yan bölme
        o.dort([xa + ix, ya, za + iz], [xb + ix, ya, zb + iz], [xb + ix, yb, zb + iz], [xa + ix, yb, za + iz], rk, M.duvar, 0, [.5, .5, .8, .8]);
        if (hs(b * 3 + si + s, f * 7) > .35) { const e = .08; o.dort([xa + y.dx * e, ya, za + y.dz * e], [xa + ix + y.dx * e, ya, za + iz + y.dz * e], [xa + ix + y.dx * e, yb, za + iz + y.dz * e], [xa + y.dx * e, yb, za + y.dz * e], rk, M.duvar, 0, [.9, .5, .7, 1]); o.dort([xa + ix - y.dx * e, ya, za + iz - y.dz * e], [xa - y.dx * e, ya, za - y.dz * e], [xa - y.dx * e, yb, za - y.dz * e], [xa + ix - y.dx * e, yb, za + iz - y.dz * e], ODA[(hs(b + si * 11 + s - 1, f) * 7) | 0], M.duvar, 0, [.5, .9, 1, .7]); }
        // kolonlar
        for (const q of [b, b + 1]) { const key = si * 1e4 + q * 100 + f, [px, pz] = P(y, q), cx = px - nxn * .38 + (q === 0 ? y.dx * .3 : q === y.nb ? -y.dx * .3 : 0), cz = pz - nzn * .38 + (q === 0 ? y.dz * .3 : q === y.nb ? -y.dz * .3 : 0); if (sut.has(key)) continue; sut.add(key); o.kutu(cx - .26, ya, cz - .26, cx + .26, yb, cz + .26, BETON, M.duvar, { yok: 'yY', ao: [.6, .9] }); }
        // alt kenarda kalan parapet kırığı
        if (ay && hs(b + si + s, f + 40) > .45) { let pa = [xa, ya, za], ha = hs(b + si * 7, f) * .9; for (let q = 1; q <= 3; q++) { const t = q / 3, hb = q === 3 ? hs(b + 1 + si * 7, f) * .9 : hs(b * 5 + q + si, f + s) * 1.1, pb = [lr(xa, xb, t), ya, lr(za, zb, t)], uo = u0 + si * 17; o.dort(pa, pb, [pb[0], ya + hb, pb[2]], [pa[0], ya + ha, pa[2]], renk, M.cephe(st), [[uo + b + (q - 1) / 3, v0 + f], [uo + b + t, v0 + f], [uo + b + t, v0 + f + hb / kh], [uo + b + (q - 1) / 3, v0 + f + ha / kh]]); pa = pb; ha = hb; } }
        // sarkan döşeme parçası ve donatı
        if (ay && hs(b * 9 + si + s, f * 3 + 1) > .86) o.ile(mat((xa + xb) / 2 + nxn * .4, yb + .1, (za + zb) / 2 + nzn * .4, Math.atan2(nxn, nzn), 1.0 + hs(b, f) * .5), () => { o.kutu(-bay * .4, -.14, 0, bay * .4, .14, 2.2, BETON, M.duvar); for (let q = -1; q <= 1; q++) o.boru([q * .5, 0, 2.2], [q * .5 + .2, -.3, 3.0], .025, 3, [.1, .05, .03], M.demir); });
      }
      // üstte kalan kolon kökü ve donatı
      if (h < kat && h > 0 && ay) { const [px, pz] = P(y, b), cx = px - nxn * .38, cz = pz - nzn * .38, ya = Y(h), hh = .4 + hs(b + si, h + s) * 1.8; o.kutu(cx - .26, ya, cz - .26, cx + .26, ya + hh, cz + .26, BETON, M.duvar, { yok: 'y' }); if (ay > 1 || hs(b, si) > .5) for (let q = 0; q < 3; q++) o.boru([cx + (q - 1) * .15, ya + hh, cz], [cx + (q - 1) * .3 + (hs(q, b) - .5) * .6, ya + hh + .5 + hs(b + q, si) * .9, cz + (hs(b, q + si) - .5) * .6], .028, 3, [.1, .05, .03], M.demir); }
    }
  });
  // döşemeler: kat kat, x boyunca birleşik şeritler
  const e = .07; for (let f = 1; f <= hmax; f++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (hc[i][j] < f) continue; let i1 = i; while (i1 < nx && hc[i1][j] >= f) i1++; const xa = x0 + i * bx + (i ? 0 : e), xb = x0 + i1 * bx - (i1 === nx ? e : 0), za = z0 + j * bz + (j ? 0 : e), zb = z0 + (j + 1) * bz - (j === nz - 1 ? e : 0), y = Y(f); let acik = !d && f === kat; if (d) for (let q = i; q < i1; q++) if (hc[q][j] === f) acik = true;
    if (acik || (d && !lo)) o.dort([xa, y, zb], [xb, y, zb], [xb, y, za], [xa, y, za], BETON, M.duvar);
    if (d && !lo) { o.dort([xa, y - .3, za], [xb, y - .3, za], [xb, y - .3, zb], [xa, y - .3, zb], TAVAN, M.duvar, 0, [.7, .7, .7, .7]);
      if (j === 0 || hc[i][j - 1] < f) o.dort([xb, y - .3, za], [xa, y - .3, za], [xa, y, za], [xb, y, za], BETON, M.duvar); if (j === nz - 1 || hc[i][j + 1] < f) o.dort([xa, y - .3, zb], [xb, y - .3, zb], [xb, y, zb], [xa, y, zb], BETON, M.duvar);
      o.dort([xa, y - .3, za], [xa, y - .3, zb], [xa, y, zb], [xa, y, za], BETON, M.duvar); o.dort([xb, y - .3, zb], [xb, y - .3, za], [xb, y, za], [xb, y, zb], BETON, M.duvar); }
    i = i1 - 1; }
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  if (d && d < 3) { const h = Y(hc[nx >> 1][nz >> 1]) + 1.5, w = Math.min(3.2, (x1 - x0) * .2), dd = Math.min(3.2, (z1 - z0) * .2); o.kutu(mx - w, 0, mz - dd, mx + w, h, mz + dd, [.16, .155, .15], M.duvar, { yok: 'y', ao: [.5, .9] }); }
  // çatı
  if (!d) {
    const H = Y(kat); for (const [a, b, c, dd] of [[x0, z0, x1, z0 + .3], [x0, z1 - .3, x1, z1], [x0, z0, x0 + .3, z1], [x1 - .3, z0, x1, z1]]) o.kutu(a, H, b, c, H + 1.0, dd, renk.map(v => v * .8), M.duvar, { yok: 'y' });
    if (!lo) { const n = 2 + (R() * 4 | 0); for (let q = 0; q < n; q++) { const x = lr(x0 + 3, x1 - 3, R()), z = lr(z0 + 3, z1 - 3, R()), w = .8 + R() * 1.4; R() < .3 ? o.silindir(x, H, z, w, w, 1.6 + R() * 1.5, 8, [.25, .24, .22], M.metal) : o.kutu(x - w, H, z - w * .7, x + w, H + .9 + R() * 1.2, z + w * .7, [.34, .34, .33], M.metal, { yok: 'y' }); }
      o.kutu(mx - 2.2, H, mz - 1.8, mx + 2.2, H + 2.8, mz + 1.8, renk.map(v => v * .9), M.duvar, { yok: 'y' }); }
    if (B.tac) { const t = B.tac, a = x0 + (x1 - x0) * .22, b = x1 - (x1 - x0) * .22, c = z0 + (z1 - z0) * .22, dd = z1 - (z1 - z0) * .22, Ht = H + t * kh, m = M.cephe(st), nb = Math.max(1, Math.round((b - a) / bay)), nd = Math.max(1, Math.round((dd - c) / bay));
      for (const [p, q, n] of [[[b, c], [a, c], nb], [[a, c], [a, dd], nd], [[a, dd], [b, dd], nb], [[b, dd], [b, c], nd]]) o.dort([p[0], H, p[1]], [q[0], H, q[1]], [q[0], Ht, q[1]], [p[0], Ht, p[1]], renk, m, [[u0 + 60, v0], [u0 + 60 + n, v0], [u0 + 60 + n, v0 + t], [u0 + 60, v0 + t]]);
      o.dort([a, Ht, dd], [b, Ht, dd], [b, Ht, c], [a, Ht, c], BETON, M.duvar); const an = 9 + hs(s, 77) * 14; o.silindir(mx, Ht, mz, .22, .06, an, 5, [.2, .2, .2], M.metal, 0); B.tepe = [mx, Ht + an, mz]; }
  }
  if (!d && !lo && ay) { const H = Y(kat), kc = renk.map(v => v * .7), kara = [.04, .04, .04];
    if (st === 1 || st === 2) yan.forEach(y => { for (let b = 0, ad = st === 2 ? 1 : 2; b <= y.nb; b += ad) { const [px, pz] = P(y, b); o.ile(mat(px, 0, pz, Math.atan2(y.dx, y.dz)), () => o.kutu(-.3, g0, -.07, 0, H, .07, st === 2 ? [.05, .055, .06] : kc, st === 2 ? M.metal : M.duvar, { yok: 'yX' })); } });
    if (B.neon) for (const [x, z, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x0, z1, -1, 1], [x1, z1, 1, 1]]) o.kutu(x + sx * .03 - .09, g0 + .4, z + sz * .03 - .09, x + sx * .03 + .09, H + .6, z + sz * .03 + .09, B.neon, M.isik(1), { yok: 'y' });
    if (B.catiT) { const y = yan[B.catiT % 4], w = Math.min(y.nb * y.bw * .7, 14), [px, pz] = P(y, y.nb * .15), rk = [[.95, .15, .25], [.15, .6, 1], [1, .7, .15], [.2, .95, .6], [.9, .3, .9]][B.catiT % 5];
      o.ile(mat(px, H + 1, pz, Math.atan2(y.dx, y.dz)), () => { for (let q = 0; q <= 3; q++) o.boru([.5, 0, w * q / 3], [.35, 3.4, w * q / 3], .05, 3, kara, M.metal); o.boru([1.6, 0, w * .5], [.4, 2.6, w * .5], .05, 3, kara, M.metal); o.dort([.3, .7, 0], [.3, .7, w], [.3, 3.4, w], [.3, 3.4, 0], rk, M.tabela(1.3, B.catiT * .13), [[0, 0], [w / 2.25, 0], [w / 2.25, 1.2], [0, 1.2]]); o.dort([.34, .7, w], [.34, .7, 0], [.34, 3.4, 0], [.34, 3.4, w], kara, M.duvar); }); }
    if (B.sus !== 0) yan.forEach((y, si) => { for (let b = 1; b < y.nb; b += 3) { const h = hs(b * 11 + si * 3 + s, 55); if (h > .34) continue; const [px, pz] = P(y, b), bo = 3 + h * 9, rk = [[.95, .2, .2], [.2, .7, 1], [1, .75, .2], [.3, 1, .6], [1, .35, .85]][(h * 71 | 0) % 5], uv = [[0, 0], [.7, 0], [.7, bo / 1.3], [0, bo / 1.3]];
      o.ile(mat(px, g0 + .3, pz, Math.atan2(y.dx, y.dz)), () => { o.kutu(-1.25, 0, -.09, -.25, bo, .09, kara, M.duvar); o.dort([-1.2, .08, .095], [-.3, .08, .095], [-.3, bo - .08, .095], [-1.2, bo - .08, .095], rk, M.tabela(1.1, h * 7), uv); o.dort([-.3, .08, -.095], [-1.2, .08, -.095], [-1.2, bo - .08, -.095], [-.3, bo - .08, -.095], rk, M.tabela(1.1, h * 7 + 1), uv); for (const q of [.3, .8]) o.kutu(-.25, bo * q, -.03, 0, bo * q + .06, .03, kara, M.metal); }); } });
    // çatı: su deposu, ek direkler (uyarı ışığı için B.direk)
    B.direk = []; const mxx = (x0 + x1) / 2, mzz = (z0 + z1) / 2; if (R() < .45) { const x = lr(x0 + 3, x1 - 3, R()), z = lr(z0 + 3, z1 - 3, R()); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.kutu(x + a * .9 - .07, H, z + b * .9 - .07, x + a * .9 + .07, H + 1.6, z + b * .9 + .07, kara, M.metal, { yok: 'yY' }); o.silindir(x, H + 1.6, z, 1.25, 1.25, 1.9, 8, [.22, .18, .14], M.metal); o.silindir(x, H + 3.5, z, 1.3, .1, .6, 8, [.18, .15, .12], M.metal, 0); }
    for (let q = 0, n = 1 + (R() * 2 | 0); q < n; q++) { const x = lr(x0 + 2, x1 - 2, R()), z = lr(z0 + 2, z1 - 2, R()), hh = 4 + R() * 7; o.silindir(x, H, z, .07, .03, hh, 4, kara, M.metal, 0); o.kutu(x - .5, H + hh * .6, z - .02, x + .5, H + hh * .6 + .04, z + .02, kara, M.metal); if (kat > 14) B.direk.push([x, H + hh, z]); } }
  // zemin kat: tabela ve tente
  if (!lo && B.sus !== 0 && hmax > 0) yan.forEach((y, si) => { for (let b = 0; b < y.nb; b++) { const h = hs(b * 3 + si * 7 + s, 91); if (h > .55 || !var_(si, b, 0)) continue; const [xa, za] = P(y, b + .12), nxn = -y.dz, nzn = y.dx, w = y.bw * .76, rk = [[.9, .16, .1], [.1, .5, .95], [.95, .7, .1], [.1, .8, .5], [.9, .25, .7], [.9, .9, .85]][(h * 97 | 0) % 6], ey = d && h < .2 ? .5 : 0;
    o.ile(mat(xa, g0 - 1.25, za, Math.atan2(y.dx, y.dz) - PI / 2 + PI / 2, 0, ey), () => { o.kutu(-.16, 0, 0, 0, .75, w, [.05, .05, .05], M.duvar); o.dort([-.17, .06, .05], [-.17, .06, w - .05], [-.17, .69, w - .05], [-.17, .69, .05], rk, M.tabela(1, h), [[0, 0], [w * .8, 0], [w * .8, 1], [0, 1]]); });
    if (h < .22) { const c = [[.5, .1, .08], [.1, .25, .12], [.12, .15, .4], [.45, .4, .3]][(h * 53 | 0) % 4].map(v => v * (d ? .35 : 1)); const [xb, zb] = P(y, b + .9); o.dort([xa, g0 - 1.3, za], [xb, g0 - 1.3, zb], [xb + nxn * 1.3, g0 - 2.0, zb + nzn * 1.3], [xa + nxn * 1.3, g0 - 2.0, za + nzn * 1.3], c, M.kumas); o.dort([xb, g0 - 1.3, zb], [xa, g0 - 1.3, za], [xa + nxn * 1.3, g0 - 2.0, za + nzn * 1.3], [xb + nxn * 1.3, g0 - 2.0, zb + nzn * 1.3], c.map(v => v * .6), M.kumas); } } });
  // enkaz eteği
  if (d && yigin) { const hm = d === 1 ? 1.5 : d === 2 ? 2.6 : 4.2, gen = d === 3 ? 6 : 4.2, kc = renk.map(v => v * .55 + .06), rc = (x, z, h) => { const t = fbm(x * .7, z * .7); return [lr(.10, kc[0], t), lr(.095, kc[1], t), lr(.09, kc[2], t)]; };
    const hf = (x, z) => { const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), di = Math.hypot(dx, dz), ic = Math.min(x - x0, x1 - x, z - z0, z1 - z); let h; if (di > 0) h = hm * (.3 + .9 * fbm(x * .23 + s, z * .23)) * Math.pow(Math.max(0, 1 - di / (gen * (.6 + .6 * gur(x * .16 + s, z * .16)))), 1.8); else h = d === 3 ? hm * (.6 + .8 * fbm(x * .2 + s, z * .2)) + Math.min(ic, 5) * .25 : hm * (.3 + .9 * fbm(x * .23 + s, z * .23)) * Math.max(0, 1 - ic / 1.5); return h + (h > .05 ? (gur(x * 1.9, z * 1.9) - .5) * .5 : 0) - .04; };
    const ad = lo ? 2.6 : ay > 1 ? 1.1 : 1.5, g = gen + 1; if (d === 3) o.izgara(x0 - g, z0 - g, x1 + g, z1 + g, Math.ceil((x1 - x0 + 2 * g) / ad), Math.ceil((z1 - z0 + 2 * g) / ad), hf, rc, M.toprak);
    else for (const [a, b, c, dd] of [[x0 - g, z0 - g, x1 + g, z0 + 1.5], [x0 - g, z1 - 1.5, x1 + g, z1 + g], [x0 - g, z0 + 1.5, x0 + 1.5, z1 - 1.5], [x1 - 1.5, z0 + 1.5, x1 + g, z1 - 1.5]]) o.izgara(a, b, c, dd, Math.ceil((c - a) / ad), Math.ceil((dd - b) / ad), hf, rc, M.toprak);
    // heyelanın üstünde beton parçaları, levhalar, donatı
    const n = Math.round(((x1 - x0) + (z1 - z0)) * 2 / (lo ? 5 : ay > 1 ? 1.1 : ay ? 1.8 : 3.2) * (d === 3 ? 1.6 : 1));
    for (let q = 0; q < n; q++) { const t = R() * 4 | 0, u = R(), di = d === 3 && R() < .5 ? -R() * Math.min(x1 - x0, z1 - z0) * .4 : R() * R() * gen * .9, x = t < 2 ? lr(x0, x1, u) : t === 2 ? x0 - di : x1 + di, z = t < 2 ? (t ? z1 + di : z0 - di) : lr(z0, z1, u), h = hf(x, z); if (h < -.02 && R() < .5) continue; const b = h > .2 && R() < .25, sz = b ? 1.2 + R() * 2.2 : h > .12 ? .25 + R() * R() * 1.5 : .1 + R() * .2;
      o.ile(mat(x, Math.max(h, 0) + sz * (b ? .1 : .22), z, R() * 6.3, (R() - .5) * (b ? .9 : 1.6), (R() - .5) * (b ? .7 : 1.6)), () => { b ? o.parca(0, 0, 0, sz, .28, sz * (.6 + R() * .5), R, R() < .5 ? BETON : kc, M.duvar, .12) : o.parca(0, 0, 0, sz, sz * (.5 + R() * .5), sz * (.6 + R() * .6), R, R() < .3 ? [.26, .11, .07] : kc.map(v => v * (.7 + R() * .6)), R() < .5 ? M.kaya : M.duvar); if (b && !lo && ay) for (let w = -1; w <= 1; w += 2) o.boru([sz * .5, 0, w * sz * .2], [sz * .5 + .5 + R() * .6, (R() - .3) * .6, w * sz * .2 + (R() - .5) * .5], .026, 3, [.1, .05, .03], M.demir); }); }
  }
}

// ---------------------------------------------------------------- araçlar (yerel eksen: z ileri, merkez yerde)
const RENK = [[.42, .04, .03], [.03, .08, .28], [.5, .5, .5], [.02, .02, .022], [.6, .58, .52], [.04, .16, .08], [.55, .32, .04], [.2, .22, .25]];
const teker = (o, x, z, r, w, lo, y = r) => { const sg = lo ? 6 : 10, b = o.n, c = [.022, .022, .022], m = M.duvar, jc = [.20, .20, .21]; for (let i = 0; i <= sg; i++) { const a = i / sg * 2 * PI; o.k(x - w, y + C(a) * r, z + S(a) * r, 0, C(a), S(a), c, m); o.k(x + w, y + C(a) * r, z + S(a) * r, 0, C(a), S(a), c, m); } for (let i = 0; i < sg; i++) { const q = b + i * 2; o.I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  for (const sx of [-1, 1]) { const cn = o.k(x + sx * (w + .01), y, z, sx, 0, 0, jc, M.metal), e = o.n; for (let i = 0; i <= sg; i++) { const a = i / sg * 2 * PI; o.k(x + sx * (w + .01), y + C(a) * r * .6, z + S(a) * r * .6, sx, 0, 0, jc, M.metal); o.k(x + sx * w, y + C(a) * r * .62, z + S(a) * r * .62, sx, 0, 0, c, m); o.k(x + sx * w, y + C(a) * r, z + S(a) * r, sx, 0, 0, c, m); }
    for (let i = 0; i < sg; i++) { const q = e + i * 3; sx > 0 ? o.I.push(cn, q, q + 3, q + 1, q + 2, q + 4, q + 4, q + 2, q + 5) : o.I.push(cn, q + 3, q, q + 1, q + 4, q + 2, q + 4, q + 5, q + 2); } } };
// tur: 0 otomobil, 1 kutu araç/minibüs, 2 polis; yn: yanmışlık 0..1; isik: far kanalı (0 = yok)
export function araba(o, R, tur = 0, yn = 0, lo = false, isik = 0) {
  const L = tur === 1 ? 5.2 : 4.5, W = tur === 1 ? .98 : .9, hb = tur === 1 ? .98 : .86, ht = tur === 1 ? 2.02 : 1.42, ri = R() * 8 | 0, kirik = yn > .5, c = tur === 2 ? [.75, .75, .75] : yn > .62 ? [.085, .07, .06] : RENK[ri], m = M.arac(yn), cm = M.cam(kirik ? 1 : 0), cc = [.03, .035, .04], kr = [.025, .025, .027], al = kirik ? .2 : .3, z0 = -L / 2, z1 = L / 2, t = .12, sd = R() * 900 | 0, ez = lo ? 0 : yn * .08;
  // hasarlı araçta köşeler oynar (aynı nokta hep aynı kayar: yüzeyler ayrılmaz)
  const g = (x, y, z) => ez ? [x + (hs(x * 40 + sd, y * 40 + z * 13) - .5) * ez * 2, y + (hs(x * 40 + z * 17, y * 40 + sd) - .5) * ez, z + (hs(z * 40 + sd, x * 40 + y * 23) - .5) * ez * 2] : [x, y, z];
  const A = [.6, .6, 1, 1], hn = hb - .1, ka = tur === 1 ? z0 + .1 : z0 + .8, kb = tur === 1 ? z1 - 1.25 : z1 - 1.3, ta = ka + (tur === 1 ? .05 : .5), tb = kb - (tur === 1 ? .45 : .7), wt = W * .78, W9 = W * .95;
  o.dort(g(-W, al, z1 - t), g(W, al, z1 - t), g(W9, hn, z1), g(-W9, hn, z1), c, m, 0, A); o.dort(g(W, al, z0 + t), g(-W, al, z0 + t), g(-W9, hb - .04, z0), g(W9, hb - .04, z0), c, m, 0, A);
  for (const sx of [-1, 1]) { const P = [[z1 - t, z1, hn], [kb, kb, hb], [ka, ka, hb], [z0 + t, z0, hb - .04]]; for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1], q = [g(sx * W, al, a[0]), g(sx * W, al, b[0]), g(sx * W9, b[2], b[1]), g(sx * W9, a[2], a[1])]; sx > 0 ? o.dort(q[0], q[1], q[2], q[3], c, m, 0, A) : o.dort(q[1], q[0], q[3], q[2], c, m, 0, A); } }
  const kap = kirik && !lo && R() < .3 ? .5 : 0; o.dort(g(-W9, hn + kap, z1), g(W9, hn + kap, z1), g(W9, hb, kb), g(-W9, hb, kb), c, m);
  if (kap) { o.dort(g(-W9, hn, z1), g(W9, hn, z1), g(W9, hb - .05, kb), g(-W9, hb - .05, kb), kr, M.duvar); o.dort(g(W9, hn + kap, z1), g(-W9, hn + kap, z1), g(-W9, hb, kb), g(W9, hb, kb), kr, M.duvar); }
  o.dort(g(-W9, hb, ka), g(W9, hb, ka), g(W9, hb - .04, z0), g(-W9, hb - .04, z0), c, m); if (!lo) o.dort(g(-W, al, z0 + t), g(W, al, z0 + t), g(W, al, z1 - t), g(-W, al, z1 - t), kr, M.duvar);
  // kabin: camlar, tavan, direkler
  o.dort(g(-W * .92, hb, kb), g(W * .92, hb, kb), g(wt, ht, tb), g(-wt, ht, tb), cc, cm); o.dort(g(W * .92, hb, ka), g(-W * .92, hb, ka), g(-wt, ht, ta), g(wt, ht, ta), cc, cm);
  o.dort(g(W * .92, hb, kb), g(W * .92, hb, ka), g(wt, ht, ta), g(wt, ht, tb), cc, cm); o.dort(g(-W * .92, hb, ka), g(-W * .92, hb, kb), g(-wt, ht, tb), g(-wt, ht, ta), cc, cm); o.dort(g(-wt, ht, tb), g(wt, ht, tb), g(wt, ht, ta), g(-wt, ht, ta), c, m);
  if (!lo) for (const sx of [-1, 1]) for (const [zb, zt, w] of [[kb, tb, .07], [(ka + kb) / 2 - .1, (ta + tb) / 2 - .12, .06], [ka, ta, .07]]) { const e = sx > 0 ? w : -w; o.dort(g(sx * W * .925, hb, zb + e), g(sx * W * .925, hb, zb - e), g(sx * wt * 1.006, ht, zt - e), g(sx * wt * 1.006, ht, zt + e), c, m); }
  // tekerler ve çamurluk boşlukları
  const r = tur === 1 ? .36 : .33, wy = kirik ? r * .74 : r;
  [[-1, z1 - .88], [1, z1 - .88], [-1, z0 + .82], [1, z0 + .82]].forEach(([sx, z], i) => { if (kirik && !lo && hs(sd, i) > .86) return; teker(o, sx * (W - .07), z, r, .11, lo, wy);
    if (!lo) { const x = sx * (W + .006), n = 6, cn = o.k(x, wy, z, sx, 0, 0, kr, M.duvar), e = o.n; for (let q = 0; q <= n; q++) { const a = q / n * PI; o.k(x, wy + S(a) * (r + .09), z + C(a) * (r + .09), sx, 0, 0, kr, M.duvar); } for (let q = 0; q < n; q++) sx > 0 ? o.I.push(cn, e + q + 1, e + q) : o.I.push(cn, e + q, e + q + 1); } });
  if (!lo) { o.kutu(-W * .99, al + .02, z1 - .1, W * .99, al + .27, z1 + .09, kr, M.duvar, { yok: 'z' }); o.kutu(-W * .99, al + .04, z0 - .09, W * .99, al + .29, z0 + .1, kr, M.duvar, { yok: 'Z' });
    o.dort(g(-W * .42, hn - .27, z1 - .028), g(W * .42, hn - .27, z1 - .028), g(W * .42, hn - .07, z1 + .008), g(-W * .42, hn - .07, z1 + .008), kr, M.duvar);
    const fm = isik ? M.isik(isik) : M.cam(kirik ? 1 : 0); for (const sx of [-1, 1]) { const x = sx * W * .7; o.dort(g(x - .19, hn - .25, z1 - .028), g(x + .19, hn - .25, z1 - .028), g(x + .19, hn - .08, z1 + .008), g(x - .19, hn - .08, z1 + .008), isik ? [1, .9, .7] : [.3, .3, .3], fm); o.dort(g(x + .2, hb - .26, z0 + .03), g(x - .2, hb - .26, z0 + .03), g(x - .2, hb - .1, z0 - .008), g(x + .2, hb - .1, z0 - .008), isik ? [1, .04, .02] : [.22, .02, .02], fm); o.kutu(sx * (W * .93 + .07) - .05, hb + .02, kb - .25, sx * (W * .93 + .07) + .05, hb + .14, kb - .12, c, m); }
    if (tur === 2) o.kutu(-.5, ht, tb - .55, .5, ht + .12, tb - .3, [.1, .2, .9], kirik ? M.duvar : M.isik(isik || 0, .5)); else if (ri === 6 && tur === 0 && !kirik) o.kutu(-.22, ht, tb - .5, .22, ht + .16, tb - .32, [1, .8, .2], isik ? M.isik(1) : M.duvar); }
}
export function otobus(o, R, yn = 0, lo = false, kamyon = false, isik = 0) {
  const L = kamyon ? 9 : 11.5, W = 1.25, H = kamyon ? 3.4 : 3.05, c = yn > .6 ? [.1, .085, .075] : kamyon ? [[.5, .5, .48], [.1, .2, .35], [.4, .12, .06]][R() * 3 | 0] : [[.75, .3, .03], [.05, .22, .5], [.6, .6, .58]][R() * 3 | 0], m = M.arac(yn), al = .38, z0 = -L / 2, z1 = L / 2, kirik = yn > .5, cm = isik && !kamyon ? M.isik(isik) : M.cam(kirik ? 1 : 0), cc = isik && !kamyon ? [.22, .24, .20] : [.03, .035, .04], kr = [.025, .025, .027];
  if (kamyon) { o.kutu(-W, al + .5, z0, W, H, z1 - 2.4, c, m, { ao: [.6, 1] }); o.kutu(-W * .96, al, z1 - 2.2, W * .96, 2.6, z1, [.5, .1, .06].map(v => yn > .6 ? .08 : v), m, { ao: [.6, 1] }); o.dort([-W * .9, 1.5, z1 + .01], [W * .9, 1.5, z1 + .01], [W * .9, 2.4, z1 + .01], [-W * .9, 2.4, z1 + .01], [.03, .035, .04], M.cam(kirik ? 1 : 0)); if (!lo) { o.kutu(-W, al, z0, W, al + .5, z1 - 2.4, kr, M.duvar, { yok: 'Y' }); o.kutu(-W, al + .02, z1 - .05, W, al + .4, z1 + .12, kr, M.duvar); } }
  else { o.kutu(-W, al, z0, W, H, z1, c, m, { ao: [.6, 1] }); for (const sx of [-1, 1]) { const x = sx * (W + .012); sx > 0 ? o.dort([x, 1.25, z1 - .5], [x, 1.25, z0 + .5], [x, 2.45, z0 + .5], [x, 2.45, z1 - .5], cc, cm) : o.dort([x, 1.25, z0 + .5], [x, 1.25, z1 - .5], [x, 2.45, z1 - .5], [x, 2.45, z0 + .5], cc, cm);
      if (!lo) { for (let z = z0 + 1.6; z < z1 - 1; z += 1.45) o.kutu(sx > 0 ? W + .012 : -W - .03, 1.25, z - .05, sx > 0 ? W + .03 : -W - .012, 2.45, z + .05, c, m, { yok: sx > 0 ? 'x' : 'X' }); o.kutu(sx > 0 ? W : -W - .02, al, z0 + .02, sx > 0 ? W + .02 : -W, al + .32, z1 - .02, kr, M.duvar, { yok: sx > 0 ? 'x' : 'X' }); } }
    o.dort([-W * .92, 1.1, z1 + .012], [W * .92, 1.1, z1 + .012], [W * .92, 2.6, z1 + .012], [-W * .92, 2.6, z1 + .012], cc, cm); o.dort([W * .92, 1.4, z0 - .012], [-W * .92, 1.4, z0 - .012], [-W * .92, 2.5, z0 - .012], [W * .92, 2.5, z0 - .012], cc, cm);
    if (!lo) { o.dort([-W * .7, 2.68, z1 + .014], [W * .7, 2.68, z1 + .014], [W * .7, 2.95, z1 + .014], [-W * .7, 2.95, z1 + .014], [1, .55, .1], isik ? M.isik(isik) : M.cam(1)); o.kutu(-W, al, z1 - .04, W, al + .36, z1 + .12, kr, M.duvar); o.kutu(-W, al, z0 - .12, W, al + .36, z0 + .04, kr, M.duvar); for (const sx of [-1, 1]) { o.dort([sx * W * .78 - .2, .62, z1 + .014], [sx * W * .78 + .2, .62, z1 + .014], [sx * W * .78 + .2, .82, z1 + .014], [sx * W * .78 - .2, .82, z1 + .014], isik ? [1, .9, .7] : [.3, .3, .3], isik ? M.isik(isik) : M.cam(1)); o.dort([sx * W * .8 + .15, .7, z0 - .014], [sx * W * .8 - .15, .7, z0 - .014], [sx * W * .8 - .15, 1.0, z0 - .014], [sx * W * .8 + .15, 1.0, z0 - .014], isik ? [1, .04, .02] : [.2, .02, .02], isik ? M.isik(isik) : M.cam(1)); } } }
  for (const z of kamyon ? [z1 - 1.2, z0 + 1.2, z0 + 2.4] : [z1 - 2.2, z0 + 2.6]) for (const x of [-W + .1, W - .1]) teker(o, x, z, .5, .16, lo, yn > .5 ? .38 : .5);
}
export function tank(o, R, yn = .7) {
  const c = [.09, .11, .07].map(v => v * (1 - yn * .5)), m = M.arac(yn * .8); o.kutu(-1.7, .5, -3.4, 1.7, 1.45, 3.4, c, m, { ao: [.6, 1] }); for (const sx of [-1, 1]) { o.kutu(sx * 1.75 - .35, 0, -3.6, sx * 1.75 + .35, 1.0, 3.6, [.03, .03, .03], M.demir); }
  o.ile(mat(0, 1.45, -.3, .5 + R()), () => { o.silindir(0, 0, 0, 1.5, 1.2, .85, 8, c, m); o.boru([0, .45, 1.2], [0, .2 + R() * .5, 6.2], .13, 6, c, m, .11); o.kutu(-.4, .85, -.6, .1, 1.15, 0, c, m); });
}

// ---------------------------------------------------------------- sokak eşyaları (yerel eksen)
// sokak lambası: d 0 dik, 1 eğik, 2 devrik; isik: kanal (0 sönük cam). Döndürür: armatürün yerel konumu
export function lamba(o, R, d = 0, isik = 0, lo = false, cift = false) {
  const c = [.07, .075, .08], m = M.metal, h = 8.2, sg = lo ? 4 : 6, eg = d === 1 ? .25 + R() * .5 : 0; o.silindir(0, 0, 0, .13, .09, d === 1 ? 3 : h, sg, c, m, 0, [.6, 1]);
  let ust = [0, h, 0]; if (d === 1) { ust = [S(eg) * (h - 3), 3 + C(eg) * (h - 3), 0]; o.boru([0, 3, 0], ust, .09, sg, c, m, .07); }
  const kol = sx => { const u = [ust[0] + sx * 1.9, ust[1] + .25, ust[2]]; o.boru(ust, u, .06, 4, c, m); o.kutu(u[0] - .45, u[1] - .12, u[2] - .17, u[0] + .45, u[1] + .06, u[2] + .17, c, m); o.dort([u[0] - .4, u[1] - .125, u[2] - .14], [u[0] + .4, u[1] - .125, u[2] - .14], [u[0] + .4, u[1] - .125, u[2] + .14], [u[0] - .4, u[1] - .125, u[2] + .14], [1, .78, .48], isik ? M.isik(isik, d === 1 ? .3 + R() * .6 : 0) : M.cam(1)); return u; };
  const u = kol(1); if (cift) kol(-1); return u;
}
export function trafik(o, R, d = 0, isik = 0) {
  const c = [.06, .06, .065], m = M.metal; o.silindir(0, 0, 0, .12, .1, 6.2, 6, c, m, 0, [.6, 1]); o.boru([0, 6, 0], [5.5, 6.3, 0], .08, 5, c, m);
  for (const x of [2.6, 5.2]) o.ile(mat(x, 5.2 - (d ? R() * .8 : 0), 0, 0, 0, d ? (R() - .5) * 1.4 : 0), () => { o.kutu(-.2, 0, -.14, .2, 1.15, .14, [.03, .03, .03], m); [[1, .05, .03], [1, .6, .05], [.1, 1, .3]].forEach((rk, i) => o.dort([-.11, .88 - i * .36, .145], [.11, .88 - i * .36, .145], [.11, 1.08 - i * .36, .145], [-.11, 1.08 - i * .36, .145], rk.map(v => v * (isik && i === 0 ? 1 : .08)), isik && i === 0 ? M.isik(isik) : M.cam(0))); });
}
// reklam panosu: gövde + iki ayak; yüz +z'ye bakar
export function pano(o, R, w = 9, h = 4.5, yuk = 7, d = 0, isik = 1) {
  const c = [.06, .06, .06], rk = [[.75, .12, .08], [.08, .35, .75], [.85, .6, .08], [.1, .6, .4], [.6, .15, .5]][R() * 5 | 0];
  for (const x of [-w * .3, w * .3]) { o.kutu(x - .16, 0, -.16, x + .16, yuk, .16, c, M.metal, { yok: 'y' }); o.boru([x, yuk * .5, -.1], [x, yuk + h * .5, -1.2], .05, 3, c, M.metal); }
  o.ile(mat(0, yuk, 0, 0, d ? -.1 - R() * .3 : 0, d ? (R() - .5) * .3 : 0), () => { o.kutu(-w / 2, 0, -.22, w / 2, h, -.02, c, M.metal); o.dort([-w / 2 + .15, .15, 0], [w / 2 - .15, .15, 0], [w / 2 - .15, h - .15, 0], [-w / 2 + .15, h - .15, 0], rk, M.tabela(isik, R()), [[0, 0], [w / h * 2, 0], [w / h * 2, 2], [0, 2]]); for (let x = -w / 2 + 1; x < w / 2; x += 2) o.boru([x, h, -.1], [x, h + .5, .7], .03, 3, c, M.metal); });
}
export function bariyer(o, R, n = 1) { for (let i = 0; i < n; i++) o.ile(mat(i * 2.1, 0, (R() - .5) * .3, (R() - .5) * .25), () => { const c = [.3, .29, .27]; o.dort([-1, 0, .3], [1, 0, .3], [1, .85, .1], [-1, .85, .1], c, M.duvar, 0, [.6, .6, 1, 1]); o.dort([1, 0, -.3], [-1, 0, -.3], [-1, .85, -.1], [1, .85, -.1], c, M.duvar, 0, [.6, .6, 1, 1]); o.dort([-1, .85, .1], [1, .85, .1], [1, .85, -.1], [-1, .85, -.1], c, M.duvar); o.dort([1, 0, .3], [1, 0, -.3], [1, .85, -.1], [1, .85, .1], c, M.duvar); o.dort([-1, 0, -.3], [-1, 0, .3], [-1, .85, .1], [-1, .85, -.1], c, M.duvar); }); }
// ağaç: olu = yanmış, çıplak; değilse koyu taç
export function agac(o, R, olu = 1, lo = false) {
  const c = olu ? [.035, .03, .027] : [.075, .06, .045], m = M.kaya, h = 2.6 + R() * 1.8, sg = lo ? 4 : 6; o.silindir(0, 0, 0, .3, .19, h, sg, c, m, 0, [.55, 1]);
  const tac = (q, s) => { for (let w = 0, n = lo ? 1 : 3; w < n; w++) { const z = (lo ? 1.9 : .95 + R() * .8) * s; o.kure(q[0] + (R() - .5) * 1.5 * s, q[1] + .2 + R() * .9 * s, q[2] + (R() - .5) * 1.5 * s, z * 1.2, z * .82, z * 1.2, R, [.020 + R() * .03, .05 + R() * .055, .016 + R() * .02], M.toprak, .34); } };
  const dal = (p, yon, uz, r, dr) => { const q = [p[0] + yon[0] * uz, p[1] + yon[1] * uz, p[2] + yon[2] * uz]; o.boru(p, q, r, lo ? 3 : 5, c, m, r * .62);
    if (dr > 0) { for (let i = 0, n = dr > 1 ? 3 : 2; i < n; i++) { const a = R() * 6.3, e = .5 + R() * .7; dal(q, [yon[0] * .5 + C(a) * e * .6, yon[1] * .55 + .32, yon[2] * .5 + S(a) * e * .6], uz * (.58 + R() * .22), r * .62, dr - 1); } if (!olu && dr === 1) tac(q, 1); }
    else if (olu) { if (!lo) for (let i = 0; i < 2; i++) o.boru(q, [q[0] + (R() - .5) * 1.1, q[1] + .3 + R() * .7, q[2] + (R() - .5) * 1.1], r * .5, 3, c, m, .012); } else tac(q, .85); };
  for (let i = 0, n = lo ? 3 : 4; i < n; i++) { const a = i * 6.283 / n + R(); dal([0, h - .15, 0], [C(a) * .55, .78, S(a) * .55], 1.4 + R(), .16, lo ? 1 : olu ? 2 : 1); }
}
// çadır (tahliye merkezi)
export function cadir(o, R, yik = 0) { const c = [.085, .10, .07].map(v => v * (.7 + R() * .6)), w = 1.9, l = 3, h = 2.2 - yik * 1.2; for (const z of [-l, l]) o.boru([0, 0, z], [0, h + .25, z], .04, 4, [.05, .05, .05], M.metal); o.dort([-w, 0, -l], [-w, 0, l], [0, h, l], [0, h, -l], c, M.kumas); o.dort([w, 0, l], [w, 0, -l], [0, h, -l], [0, h, l], c, M.kumas); o.dort([0, h, -l], [0, h, l], [-w, 0, l], [-w, 0, -l], c.map(v => v * .5), M.kumas); o.dort([0, h, l], [0, h, -l], [w, 0, -l], [w, 0, l], c.map(v => v * .5), M.kumas); o.ucgen([-w, 0, l], [w, 0, l], [0, h, l], c.map(v => v * .7), M.kumas); }

// kaldırım eşyası: 0 bank, 1 çöp kutusu, 2 yangın musluğu, 3 durak, 4 büfe, 5 levha, 6 baba
export function esya(o, R, tur, yik = 0) {
  const m = [.06, .065, .07], ah = [.16, .10, .06], cc = [.03, .035, .04];
  if (tur === 0) { o.kutu(-.9, .4, -.22, .9, .46, .22, ah, M.duvar); o.kutu(-.9, .46, -.26, .9, .95, -.2, ah, M.duvar); for (const x of [-.75, .75]) o.kutu(x - .04, 0, -.2, x + .04, .4, .2, m, M.metal, { yok: 'y' }); }
  else if (tur === 1) o.silindir(0, 0, 0, .26, .3, .85, 7, [.05, .09, .06], M.metal, 1, [.6, 1]);
  else if (tur === 2) { o.silindir(0, 0, 0, .13, .11, .62, 6, [.5, .07, .04], M.arac(yik * .6), 1, [.6, 1]); o.kutu(-.2, .36, -.06, .2, .48, .06, [.5, .07, .04], M.arac(yik * .6)); }
  else if (tur === 3) { for (const x of [-1.7, 1.7]) o.kutu(x - .05, 0, -.05, x + .05, 2.4, .05, m, M.metal, { yok: 'y' }); o.kutu(-1.9, 2.4, -.7, 1.9, 2.5, .5, m, M.metal); o.dort([-1.7, .3, -.06], [1.7, .3, -.06], [1.7, 2.3, -.06], [-1.7, 2.3, -.06], cc, M.cam(yik ? 1 : 0)); o.dort([1.7, .3, -.07], [-1.7, .3, -.07], [-1.7, 2.3, -.07], [1.7, 2.3, -.07], cc, M.cam(yik ? 1 : 0)); o.kutu(-1.2, .42, .1, 1.2, .48, .42, ah, M.duvar); }
  else if (tur === 4) { o.kutu(-1.1, 0, -.9, 1.1, 2.3, .9, [.10, .18, .12], M.arac(yik * .7), { ao: [.6, 1] }); o.kutu(-1.3, 2.3, -1.1, 1.3, 2.45, 1.3, [.08, .08, .08], M.metal); o.dort([-.9, 1.0, .905], [.9, 1.0, .905], [.9, 2.0, .905], [-.9, 2.0, .905], cc, M.cam(yik ? 1 : 0)); }
  else if (tur === 5) { o.silindir(0, 0, 0, .035, .035, 2.6, 4, m, M.metal, 0); o.kutu(-.3, 2.1, .035, .3, 2.7, .05, [.55, .08, .05], M.arac(yik * .5)); }
  else o.silindir(0, 0, 0, .09, .08, .8, 6, m, M.metal, 1, [.6, 1]);
}
