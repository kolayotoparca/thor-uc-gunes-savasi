// Gölge Boyutu ile laboratuvarın ortak yapı takımı: ağ örücü, gürültü, boşlukta asılı kara kurucu, ışıklı malzemeler, büyü simgesi dokuları
import * as T from 'three';
import { bakePass } from './materials.js';
import { NOISE } from './glsl.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = s => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
const hs = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hs(i, j, 0) * (1 - f) + hs(i + 1, j, 0) * f) * (1 - g) + (hs(i, j + 1, 0) * (1 - f) + hs(i + 1, j + 1, 0) * f) * g; };
export const vn3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let f = x - i, g = y - j, h = z - k; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h); const a = (q, r) => hs(i, j + q, k + r) * (1 - f) + hs(i + 1, j + q, k + r) * f; return (a(0, 0) * (1 - g) + a(1, 0) * g) * (1 - h) + (a(0, 1) * (1 - g) + a(1, 1) * g) * h; };
export const fbm = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= .5; } return s; };
export const fbm3 = (x, y, z, o = 3) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * vn3(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.3; z = z * 2.03 + 5.9; a *= .5; } return s; };
const _m = new T.Matrix4(), _e = new T.Euler(), _v = new T.Vector3(), _n = new T.Vector3(), _q = new T.Quaternion(), _Y = new T.Vector3(0, 1, 0);
const IKO = {};
function iko(d) { // birim küre: yirmi yüzlünün d kez bölünmüşü
  if (IKO[d]) return IKO[d]; let P, F;
  if (!d) { const t = (1 + Math.sqrt(5)) / 2; P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(v => v / l); }); F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; }
  else { const b = iko(d - 1); P = b.P.slice(); F = []; const c = new Map(), mid = (i, j) => { const k = i < j ? i * 1e6 + j : j * 1e6 + i; let v = c.get(k); if (v == null) { const a = P[i], q = P[j], m = [a[0] + q[0], a[1] + q[1], a[2] + q[2]], l = Math.hypot(...m); v = P.push(m.map(x => x / l)) - 1; c.set(k, v); } return v; }; for (const [a, b2, c2] of b.F) { const x = mid(a, b2), y = mid(b2, c2), z = mid(c2, a); F.push([a, x, z], [b2, y, x], [c2, z, y], [x, y, z]); } }
  return IKO[d] = { P, F };
}
// Ağ örücü: köşeler `uber` malzemesinin beklediği niteliklerle birikir (konum, normal, aC, aM, aU). Dönüşüm yığını yerel parçaları yerine koyar.
export class Org {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.U = []; this.I = []; this.m = new T.Matrix4(); this.st = []; this.nm = new T.Matrix3(); this.uv = null; this.yer = null; this.ton = 0; this.mal([.3, .3, .3]); }
  get n() { return this.P.length / 3; } get ucgen() { return this.I.length / 3; }
  // malzeme: renk (doğrusal), kimlik (uber), pürüz, metal, ışıma
  mal(c, id = 5, r = .9, mt = 0, e = 0) { this.c = c; this.id = id; this.r = r; this.mt = mt; this.e = e; this.uv = null; return this; }
  des(f) { this.uv = f; return this; } // desen eşlemi: (x,y,z,nx,ny,nz) yerel -> [u,v]
  sakla() { this.st.push(this.m.clone()); return this; } geri() { this.m = this.st.pop(); return this; } sifir() { this.m.identity(); this.st.length = 0; return this; }
  it(x, y, z) { this.m.multiply(_m.makeTranslation(x, y, z)); return this; }
  don(x, y, z) { this.m.multiply(_m.makeRotationFromEuler(_e.set(x, y, z, 'YXZ'))); return this; }
  olc(x, y = x, z = x) { this.m.multiply(_m.makeScale(x, y, z)); return this; }
  yon(x, y, z, roll = 0) { _q.setFromUnitVectors(_Y, _v.set(x, y, z).normalize()); this.m.multiply(_m.makeRotationFromQuaternion(_q)); if (roll) this.m.multiply(_m.makeRotationY(roll)); return this; } // yerel +Y bu yöne bakar
  hz() { this.nm.getNormalMatrix(this.m); }
  k(x, y, z, nx, ny, nz, ao = 1, u = 0, v = 0, c = this.c, e = this.e) {
    if (this.uv) [u, v] = this.uv(x, y, z, nx, ny, nz); _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
    if (this.yer != null) ao *= .5 + .5 * ss(this.yer, this.yer + 1.2, _v.y); if (this.id === 4) ao = Math.min(ao, .9); /* kesme taşta tam açık köşe metal aşınması gibi parlar */ let t = 1; if (this.ton) t = 1 + this.ton * (vn3(_v.x * .9, _v.y * .9, _v.z * .9) - .5) * 2;
    this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z); this.C.push(Math.sqrt(c[0] * t), Math.sqrt(c[1] * t), Math.sqrt(c[2] * t), ao); this.M.push(this.mt, this.r, e, this.id / 15); this.U.push(u / 64, v / 64); return this.P.length / 3 - 1;
  }
  // sarım yönü köşe normallerine göre kendiliğinden düzelir
  q(a, b, c, d) { const P = this.P, N = this.N, ux = P[c * 3] - P[a * 3], uy = P[c * 3 + 1] - P[a * 3 + 1], uz = P[c * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[b * 3], vy = P[d * 3 + 1] - P[b * 3 + 1], vz = P[d * 3 + 2] - P[b * 3 + 2]; const s = (uy * vz - uz * vy) * (N[a * 3] + N[c * 3]) + (uz * vx - ux * vz) * (N[a * 3 + 1] + N[c * 3 + 1]) + (ux * vy - uy * vx) * (N[a * 3 + 2] + N[c * 3 + 2]); if (s >= 0) this.I.push(a, b, c, a, c, d); else this.I.push(a, c, b, a, d, c); return this; }
  t(a, b, c) { const P = this.P, N = this.N, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; const s = (uy * vz - uz * vy) * (N[a * 3] + N[b * 3] + N[c * 3]) + (uz * vx - ux * vz) * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + (ux * vy - uy * vx) * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]); if (s >= 0) this.I.push(a, b, c); else this.I.push(a, c, b); return this; }
  // düz dörtgen (köşeler önden bakınca saat yönünün tersine)
  dort(a, b, c, d, ao) { this.hz(); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i = this.k(a[0], a[1], a[2], nx, ny, nz, ao ? ao[0] : 1, a[3], a[4]); this.k(b[0], b[1], b[2], nx, ny, nz, ao ? ao[1] : 1, b[3], b[4]); this.k(c[0], c[1], c[2], nx, ny, nz, ao ? ao[2] : 1, c[3], c[4]); this.k(d[0], d[1], d[2], nx, ny, nz, ao ? ao[3] : 1, d[3], d[4]); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  // kutu: tabanı y=0 (orta: ortalanmış); t/tx/tz üstün daralması, kx/kz üstün kayması, ab taban gölgesi
  kutu(w, h, d, o = {}) { const tx = (o.t ?? 1) * (o.tx ?? 1), tz = (o.t ?? 1) * (o.tz ?? 1), y0 = o.orta ? -h / 2 : 0, y1 = y0 + h, a = w / 2, b = d / 2, ab = o.ab ?? .78, kx = o.kx || 0, kz = o.kz || 0, A = [-a, y0, b], B = [a, y0, b], Cc = [a, y0, -b], D = [-a, y0, -b], E = [-a * tx + kx, y1, b * tz + kz], F = [a * tx + kx, y1, b * tz + kz], G = [a * tx + kx, y1, -b * tz + kz], H = [-a * tx + kx, y1, -b * tz + kz], s = [ab, ab, 1, 1];
    this.dort(A, B, F, E, s).dort(B, Cc, G, F, s).dort(Cc, D, H, G, s).dort(D, A, E, H, s); if (o.ust !== 0) this.dort(E, F, G, H); if (o.alt) this.dort(D, Cc, B, A, [ab, ab, ab, ab]); return this; }
  // kesik koni: y=0'da r0, y=h'de r1
  sil(r0, r1, h, n = 10, o = {}) { this.hz(); const sl = Math.hypot(h, r0 - r1) || 1, ny = (r0 - r1) / sl, nr = h / sl, us = o.us ?? 0, vs = o.vs ?? 0, ab = o.ab ?? .8, i0 = this.n, y0 = o.orta ? -h / 2 : 0, u0 = o.u0 || 0, v0 = o.v0 || 0;
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = C(a), s = S(a); this.k(c * r0, y0, s * r0, c * nr, ny, s * nr, ab, i / n * us + u0, v0); this.k(c * r1, y0 + h, s * r1, c * nr, ny, s * nr, 1, i / n * us + u0, v0 + vs); }
    for (let i = 0; i < n; i++) { const a = i0 + i * 2; if (r1 > 1e-4 && r0 > 1e-4) this.q(a, a + 2, a + 3, a + 1); else if (r1 <= 1e-4) this.t(a, a + 2, a + 1); else this.t(a + 1, a + 2, a + 3); }
    for (const [on, r, y, sn] of [[o.ust !== 0 && r1 > 1e-4, r1, y0 + h, 1], [o.alt && r0 > 1e-4, r0, y0, -1]]) if (on) { const c0 = this.k(0, y, 0, 0, sn, 0, sn > 0 ? 1 : ab); for (let i = 0; i <= n; i++) { const a = i / n * TAU; this.k(C(a) * r, y, S(a) * r, 0, sn, 0, sn > 0 ? 1 : ab); } for (let i = 0; i < n; i++) this.t(c0, c0 + 1 + i, c0 + 2 + i); }
    return this; }
  // torna: kesit [[r,y,ao?],…] dıştan yukarı doğru
  torna(pr, n = 16, o = {}) { this.hz(); const us = o.us ?? 0, vs = o.vs ?? 0; let L = 0;
    for (let j = 0; j < pr.length - 1; j++) { const [ra, ya] = pr[j], [rb, yb] = pr[j + 1], dl = Math.hypot(rb - ra, yb - ya) || 1e-6, nr = (yb - ya) / dl, ny = -(rb - ra) / dl, i0 = this.n, aa = pr[j][2] ?? 1, ab = pr[j + 1][2] ?? 1;
      for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = C(a), s = S(a); this.k(c * ra, ya, s * ra, c * nr, ny, s * nr, aa, i / n * us, L * vs); this.k(c * rb, yb, s * rb, c * nr, ny, s * nr, ab, i / n * us, (L + dl) * vs); }
      for (let i = 0; i < n; i++) { const a = i0 + i * 2; if (ra > 1e-4 && rb > 1e-4) this.q(a, a + 2, a + 3, a + 1); else if (rb <= 1e-4) this.t(a, a + 2, a + 1); else this.t(a + 1, a + 2, a + 3); } L += dl; } return this; }
  // kapalı kesiti [[r,y],…] (saat yönünün tersine: r sağa, y yukarı) a0…a1 yayı boyunca süpürür; f(a) yarıçap çarpanı
  sarim(ks, n, a0 = 0, a1 = TAU, o = {}) { this.hz(); const m = ks.length, us = o.us ?? 0, vs = o.vs ?? 0, f = o.f || (() => 1); let L = 0;
    for (let j = 0; j < (o.acik ? m - 1 : m); j++) { const [ra, ya] = ks[j], [rb, yb] = ks[(j + 1) % m], dl = Math.hypot(rb - ra, yb - ya) || 1e-6, nr = (yb - ya) / dl, ny = -(rb - ra) / dl, i0 = this.n, aa = ks[j][2] ?? 1, ab = ks[(j + 1) % m][2] ?? 1;
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = C(a), s = S(a), k = f(a); this.k(c * ra * k, ya, s * ra * k, c * nr, ny, s * nr, aa, a * (ra + rb) * .5 * us, L * vs); this.k(c * rb * k, yb, s * rb * k, c * nr, ny, s * nr, ab, a * (ra + rb) * .5 * us, (L + dl) * vs); }
      for (let i = 0; i < n; i++) { const a = i0 + i * 2; this.q(a, a + 2, a + 3, a + 1); } L += dl; }
    if (o.kapak) for (const [a, sn] of [[a0, -1], [a1, 1]]) { const c = C(a), s = S(a), k = f(a), i0 = this.n; for (const [r, y] of ks) this.k(c * r * k, y, s * r * k, -s * sn, 0, c * sn, .9); for (let j = 1; j < m - 1; j++) this.t(i0, i0 + j, i0 + j + 1); }
    return this; }
  // eğri boyunca boru: pts [[x,y,z],…], r sayı ya da t -> yarıçap
  boru(pts, r, n = 6, o = {}) { this.hz(); const m = pts.length, i0 = this.n, tg = [], rf = typeof r === 'function' ? r : () => r; let nx, ny = 0, nz, L = 0;
    for (let i = 0; i < m; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; tg.push([x / l, y / l, z / l]); }
    if (Math.abs(tg[0][1]) < .9) { nx = -tg[0][2]; nz = tg[0][0]; } else { nx = 1; nz = 0; }
    for (let i = 0; i < m; i++) { const t = tg[i], p = pts[i], d = nx * t[0] + ny * t[1] + nz * t[2]; nx -= t[0] * d; ny -= t[1] * d; nz -= t[2] * d; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const bx = t[1] * nz - t[2] * ny, by = t[2] * nx - t[0] * nz, bz = t[0] * ny - t[1] * nx, rr = rf(i / (m - 1)); if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      for (let j = 0; j <= n; j++) { const a = j / n * TAU, c = C(a), s = S(a), ox = nx * c + bx * s, oy = ny * c + by * s, oz = nz * c + bz * s; this.k(p[0] + ox * rr, p[1] + oy * rr, p[2] + oz * rr, ox, oy, oz, o.ao ? o.ao(i / (m - 1)) : 1, j / n * (o.us || 0), L * (o.vs || 0)); } }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i0 + i * (n + 1) + j, b = a + n + 1; this.q(a, a + 1, b + 1, b); } return this; }
  // gürültüyle bozulmuş küre: kaya, moloz, kristal. duz: yüzeyli (keskin), sivri: tepeye doğru uzar
  kaya(o = {}) { this.hz(); const { r = 1, d = 2, sd = 0, amp = .35, f = 1.3, s = [1, 1, 1], duz = 0, sivri = 0 } = o, b = iko(d), Q = [], A = [];
    for (const p of b.P) { const n1 = fbm3(p[0] * f + sd, p[1] * f + sd * .37, p[2] * f - sd * .61), n2 = vn3(p[0] * f * 3.1 + sd, p[1] * f * 3.1, p[2] * f * 3.1); let k = 1 + amp * (n1 * 2 - 1) * 1.5 + amp * .3 * (n2 * 2 - 1); if (sivri) k *= 1 + sivri * Math.max(0, p[1]) ** 3; Q.push([p[0] * r * k * s[0], p[1] * r * k * s[1], p[2] * r * k * s[2]]); A.push(cl(.66 + (n1 - .5) * 1.5 + (n2 - .5) * .35, .3, 1)); }
    if (duz) { for (const [a, b2, c] of b.F) { const p = Q[a], q = Q[b2], w = Q[c]; this.dort3(p, q, w, (A[a] + A[b2] + A[c]) / 3); } return this; }
    const Nn = Q.map(() => [0, 0, 0]); for (const [a, b2, c] of b.F) { const p = Q[a], q = Q[b2], w = Q[c], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = w[0] - p[0], vy = w[1] - p[1], vz = w[2] - p[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const i of [a, b2, c]) { Nn[i][0] += n[0]; Nn[i][1] += n[1]; Nn[i][2] += n[2]; } }
    const i0 = this.n; Q.forEach((p, i) => { const n = Nn[i], l = Math.hypot(...n) || 1; this.k(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, A[i]); }); for (const [a, b2, c] of b.F) this.I.push(i0 + a, i0 + b2, i0 + c); return this; }
  dort3(p, q, w, ao = 1) { const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = w[0] - p[0], vy = w[1] - p[1], vz = w[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i = this.k(p[0], p[1], p[2], nx, ny, nz, ao); this.k(q[0], q[1], q[2], nx, ny, nz, ao); this.k(w[0], w[1], w[2], nx, ny, nz, ao); this.t(i, i + 1, i + 2); return this; }
  // parametrik yüzey: f(u,v,i,j) -> [x,y,z,ao?,renk?,ışıma?]; sar: u yönünde kapalı; ters: normali çevir
  ag(nu, nv, f, o = {}) { this.hz(); const i0 = this.n, Q = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) Q.push(f(i / nu, j / nv, i, j));
    const g = (i, j) => Q[cl(j, 0, nv) * W + (o.sar ? (i + nu) % nu : cl(i, 0, nu))], tr = o.ters ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = Q[j * W + i], a = g(i + 1, j), b = g(i - 1, j), c = g(i, j + 1), d = g(i, j - 1), ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = (Math.hypot(nx, ny, nz) || 1) * tr; this.k(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[3] ?? 1, i / nu * (o.us || 0), j / nv * (o.vs || 0), p[4] || this.c, p[5] ?? this.e); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * W + i; this.q(a, a + 1, a + W + 1, a + W); } return this; }
  // yatay halka/daire (y=0, yukarı bakar)
  disk(r0, r1, n = 24, o = {}) { this.hz(); const i0 = this.n, us = o.us ?? 0, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = C(a), s = S(a); this.k(c * r0, 0, s * r0, 0, 1, 0, o.ao0 ?? 1, c * r0 * us, s * r0 * us); this.k(c * r1, 0, s * r1, 0, 1, 0, o.ao1 ?? 1, c * r1 * us, s * r1 * us); } for (let i = 0; i < n; i++) { const a = i0 + i * 2; if (r0 > 1e-4) this.q(a, a + 1, a + 3, a + 2); else this.t(a, a + 1, a + 3); } return this; }
  // zincir: a'dan b'ye sarkan baklalar (bk: bakla boyu)
  zincir(a, b, sark = 1, bk = .36, yan = 4) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round((L + sark * 1.2) / (bk * .74))), R = bk * .3, lp = [...Array(7)].map((_, i) => [C(i / 6 * TAU) * R, S(i / 6 * TAU) * R * 1.75, 0]); let pp = a;
    for (let i = 1; i <= n; i++) { const t = i / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sark * 4 * t * (1 - t), lerp(a[2], b[2], t)]; this.sakla().it((p[0] + pp[0]) / 2, (p[1] + pp[1]) / 2, (p[2] + pp[2]) / 2).yon(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2], (i & 1) * PI / 2 + .3).boru(lp, bk * .085, yan).geri(); pp = p; } return this; }
  // kuru ağaç: dallanan, incelen borular
  agac(sd, o = {}) { const R = rng(sd), nr = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, dal = (p, d, len, r, k) => { const pts = [p], sg = k > 1 ? 4 : 3; let q = p, dd = d; for (let i = 0; i < sg; i++) { dd = nr([dd[0] + (R() - .5) * .55, dd[1] + (R() - .5) * .4 + (k < 2 ? -.1 : .06), dd[2] + (R() - .5) * .55]); q = [q[0] + dd[0] * len / sg, q[1] + dd[1] * len / sg, q[2] + dd[2] * len / sg]; pts.push(q); }
      this.boru(pts, t => r * (1 - .5 * t) * (k === (o.k ?? 3) ? 1 + .7 * (1 - t) ** 4 : 1), k > 1 ? 6 : 4, { ao: t => k === (o.k ?? 3) ? .55 + .45 * t : 1 }); if (k > 0) { const nc = k > 1 ? 3 : 2; for (let i = 0; i < nc; i++) { const a = R() * TAU, e = .45 + R() * .65, u = nr(Math.abs(dd[1]) < .9 ? [-dd[2], 0, dd[0]] : [1, 0, 0]), w = [dd[1] * u[2] - dd[2] * u[1], dd[2] * u[0] - dd[0] * u[2], dd[0] * u[1] - dd[1] * u[0]], ce = C(e), se = S(e), nd = nr([dd[0] * ce + (u[0] * C(a) + w[0] * S(a)) * se, dd[1] * ce + (u[1] * C(a) + w[1] * S(a)) * se + .12, dd[2] * ce + (u[2] * C(a) + w[2] * S(a)) * se]), at = pts[Math.min(sg, sg - 1 + (i === 0 ? 1 : Math.round(R())))]; dal(at, nd, len * (.58 + R() * .22), r * .5, k - 1); } } };
    dal([0, -.3, 0], [(R() - .5) * .2, 1, (R() - .5) * .2], o.boy || 3.4, o.r || .3, o.k ?? 3); return this; }
  geo() { const g = new T.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s)); at('position', this.P, 3); at('normal', this.N, 3); at('aC', this.C, 4); at('aM', this.M, 4); at('aU', this.U, 2); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
// ---- boşlukta asılı kara: sdf(x,z) < 0 olan yer düz zemin (y=0); kenar çizgileri uçurum eteği ve engeller için döner
export function kara(sdf, x0, z0, x1, z1, h, ad = 1.6) {
  const nx = Math.ceil((x1 - x0) / h), nz = Math.ceil((z1 - z0) / h), W = nx + 1, D = new Float32Array(W * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) D[j * W + i] = sdf(x0 + i * h, z0 + j * h);
  const P = [], I = [], vm = new Map(), seg = new Map(), dug = (i, j) => { const k = j * W + i; let v = vm.get(k); if (v == null) { v = P.length / 3; P.push(x0 + i * h, 0, z0 + j * h); vm.set(k, v); } return v; };
  const kes = (i, j, i2, j2) => { const a = j * W + i, b = j2 * W + i2, k = -(Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1)) - 1; let v = vm.get(k); if (v == null) { const t = D[a] / (D[a] - D[b]); v = P.length / 3; P.push(x0 + (i + (i2 - i) * t) * h, 0, z0 + (j + (j2 - j) * t) * h); vm.set(k, v); } return v; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], ic = c.map(([a, b]) => D[b * W + a] < 0); if (!(ic[0] || ic[1] || ic[2] || ic[3])) continue; const pl = [], tp = [];
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) & 3; if (ic[k]) { pl.push(dug(c[k][0], c[k][1])); tp.push(0); } if (ic[k] !== ic[k2]) { pl.push(kes(c[k][0], c[k][1], c[k2][0], c[k2][1])); tp.push(ic[k] ? 1 : 2); } }
    for (let k = 1; k < pl.length - 1; k++) I.push(pl[0], pl[k], pl[k + 1]); for (let k = 0; k < pl.length; k++) if (tp[k] === 1 && tp[(k + 1) % pl.length] === 2) seg.set(pl[k], pl[(k + 1) % pl.length]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); g.computeBoundingSphere();
  const loops = [], done = new Set(); for (const s of seg.keys()) { if (done.has(s)) continue; const lp = []; let v = s, n = 0; while (v != null && !done.has(v) && n++ < 2e5) { done.add(v); lp.push([P[v * 3], P[v * 3 + 2]]); v = seg.get(v); } if (lp.length < 6) continue;
    let L = 0; const cum = [0]; for (let i = 0; i < lp.length; i++) { const a = lp[i], b = lp[(i + 1) % lp.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(L); } const m = Math.max(8, Math.round(L / ad)), out = []; let k = 0;
    for (let i = 0; i < m; i++) { const s2 = i / m * L; while (cum[k + 1] < s2) k++; const a = lp[k], b = lp[(k + 1) % lp.length], t = (s2 - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]), x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), e = .5; let gx = sdf(x + e, z) - sdf(x - e, z), gz = sdf(x, z + e) - sdf(x, z - e); const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl; let ic = 0; for (let q = 1; q <= 18; q += 1.5) ic = Math.max(ic, -sdf(x - gx * q, z - gz * q)); out.push({ x, z, nx: gx, nz: gz, ic }); }
    out.L = L; loops.push(out); }
  return { geo: g, loops };
}
// uçurum eteği: kenar çizgisinden aşağı incelen kaya duvarı + kenarda kabaran dudak. O'nun geçerli malzemesiyle örülür
export function etek(O, lp, o = {}) { const n = lp.length, m = o.m || 9, sd = o.sd || 0, dd = o.dudak ?? .5, H = o.H || (ic => 5 + 2.3 * ic), a = lp[1], b = lp[n - 1], ters = (a.z - b.z) * lp[0].nx - (a.x - b.x) * lp[0].nz < 0, c0 = O.c;
  O.ag(n, m + 3, (u, v, i, j) => { const p = lp[i % n], L = dd * (.2 + 1.1 * vn(p.x * .35 + sd, p.z * .35)) + dd * 3.2 * ss(.74, .92, vn(p.x * .8 + 7, p.z * .8 + sd)); if (j === 0) return [p.x - p.nx * 1., -.2, p.z - p.nz * 1., 1]; if (j === 1) return [p.x - p.nx * .3, L, p.z - p.nz * .3, 1]; if (j === 2) return [p.x + p.nx * .45, L * .8, p.z + p.nz * .45, 1];
    const t = (j - 3) / m, W = Math.min(p.ic * .85, 17) * (o.genis ?? 1), bl = t ? 2.6 * (fbm3(p.x * .11 + sd, t * 2.4, p.z * .11) - .42) * S(Math.min(1, t * 1.6) * PI * .5) + .7 * (vn(t * 9 + vn(p.x * .2, p.z * .2) * 4, sd + 3) - .5) : 0, off = .95 + bl - W * Math.pow(t, 1.45), hh = H(p.ic), k = .75 + .5 * vn(p.x * .05 + 9, p.z * .05 + t * 2); return [p.x + p.nx * off, -.45 - hh * t * (1 + .15 * (vn(p.x * .3, p.z * .3 + sd) - .5)), p.z + p.nz * off, .92 - .5 * t, [c0[0] * k, c0[1] * k, c0[2] * k]]; }, { sar: 1, ters }); return O; }
// kenar engelleri: karaya 1 m giren daire zinciri (her yükseklikte geçilmez)
export function kiyi(loops, sdf, o = {}) { const r = o.r ?? 4.5, off = o.off ?? 3.5, ad = o.ad ?? 6, out = []; for (const lp of loops) { const Q = lp.map(p => [p.x + p.nx * off, p.z + p.nz * off]); let acc = ad; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc >= ad) { acc = 0; const d = sdf(a[0], a[1]); out.push({ x: a[0], z: a[1], r: d < off - .4 ? Math.max(1, d + r - off) : r, h: 1e3, g: 'ucurum' }); } } } return out; }
// boşluğu örten daireler (h = -1: kimseyi durdurmaz; düşman doğma yeri seçiminde "dolu" sayılır)
export function bosluk(sdf, R, es = 5.5) { const h = 3, pts = []; for (let z = -R; z <= R; z += h) for (let x = -R; x <= R; x += h) { if (x * x + z * z > R * R) continue; const d = sdf(x, z); if (d > es) pts.push([x, z, d, 0]); } pts.sort((a, b) => b[2] - a[2]); const out = []; for (const p of pts) { if (p[3]) continue; const r = Math.min(p[2] - 1, 42); out.push({ x: p[0], z: p[1], r, h: -1, g: 'bosluk' }); const rr = (r + 2.6) ** 2; for (const q of pts) if (!q[3] && (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < rr) q[3] = 1; } return out; }
// ---- ışıklı malzeme: ana sahnede çizilir (derinlik sınanır, yazılmaz); toplamalı ya da (ort) önceden çarpılmış örtülü
const VS = `varying vec2 vUv;varying vec3 vW,vL,vN,vR;varying vec4 vK;attribute vec4 aK;attribute vec3 aR;
varying vec3 vIC;void main(){vUv=uv;vL=position;vK=aK;vR=aR;vIC=vec3(1.);vec4 w=vec4(position,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
#ifdef USE_INSTANCING_COLOR
vIC=instanceColor;
#endif
w=modelMatrix*w;vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export function isik(eng, fs, uni = {}, o = {}) { return new T.ShaderMaterial({ transparent: !o.kati, depthWrite: !!o.kati, depthTest: o.derin !== 0, side: o.side ?? T.DoubleSide, blending: o.kati ? T.NoBlending : T.CustomBlending, blendSrc: T.OneFactor, blendDst: o.ort ? T.OneMinusSrcAlphaFactor : T.OneFactor, uniforms: { uTime: eng.shared.uTime, uCam: eng.shared.uCam, ...uni }, vertexShader: o.vs || VS, fragmentShader: NOISE + 'varying vec2 vUv;varying vec3 vW,vL,vN,vR,vIC;varying vec4 vK;uniform float uTime;uniform vec3 uCam;' + fs, polygonOffset: !!o.ofs, polygonOffsetFactor: -(o.ofs || 0), polygonOffsetUnits: -(o.ofs || 0) * 4 }); }
// kameraya dönük ışık pulları (tek çizim): L [[x,y,z,boy,r,g,b,tohum],…]; anim: köşe gölgelendiricisinde c (merkez), sz, sd ile oynayan GLSL
export function pul(eng, L, fs, o = {}) { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const iP = new Float32Array(L.length * 4), iC = new Float32Array(L.length * 4); L.forEach((l, i) => { iP.set(l.slice(0, 4), i * 4); iC.set(l.slice(4, 8), i * 4); }); g.setAttribute('iP', new T.InstancedBufferAttribute(iP, 4)); g.setAttribute('iC', new T.InstancedBufferAttribute(iC, 4)); g.instanceCount = L.length;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: o.ort ? T.OneMinusSrcAlphaFactor : T.OneFactor, uniforms: { uTime: eng.shared.uTime, uCam: eng.shared.uCam, uK: { value: 1 }, ...(o.uni || {}) }, vertexShader: `attribute vec4 iP,iC;varying vec2 vQ;varying vec4 vC;uniform float uTime,uK;uniform vec3 uCam;void main(){vec3 c=iP.xyz;float sz=iP.w,sd=iC.w;${o.anim || ''}vec4 m=viewMatrix*modelMatrix*vec4(c,1.);m.xy+=position.xy*sz*vec2(${o.en || '1.'},1.);m.y+=sz*${o.kaldir || '0.'};vQ=position.xy*2.;vC=iC;gl_Position=projectionMatrix*m;}`, fragmentShader: NOISE + 'varying vec2 vQ;varying vec4 vC;uniform float uTime,uK;' + fs })); m.frustumCulled = false; m.userData.noRefl = !o.yansi; return m; }
export const ALEV = `void main(){vec2 q=vQ;float t=uTime*1.6+vC.w*20.,y=q.y*.5+.5;float n=fb(vec2(q.x*1.5+vC.w*7.,q.y*1.2-t)),n2=vn(vec2(q.x*4.+3.,q.y*2.5-t*1.7));float w=mix(.62,.05,pow(y,.8));float x=abs(q.x+(n-.5)*.7*y);float v=smoothstep(w,w*.25,x)*smoothstep(0.,.12,y)*smoothstep(1.,.35,y+(n2-.5)*.5);vec3 c=mix(vC.rgb,vec3(1.),smoothstep(.6,1.,v)*.55)*v*(.35+v)*3.3*uK;gl_FragColor=vec4(c,0.);}`;
export const NOKTA = `void main(){float d=length(vQ);float v=exp(-d*d*7.)*1.4+.22*exp(-d*2.6);v*=smoothstep(1.,.6,d);gl_FragColor=vec4(vC.rgb*v*(.55+.45*sin(uTime*2.3+vC.w*40.))*uK,0.);}`;
// haritaya bağlı kalıcı ışıklar: harita gizliyken söner; fx listesinden düşerse yeniden eklenir
// (harita gizlenince `life` sıfırdan büyük görünür: efekt düzeni ışığı kendiliğinden listeden atar, öbür haritaların ışık sırası dolmaz)
export const isikYap = (grup, n) => [...Array(n)].map(() => ({ p: V(0, -99, 0), c: [1, 1, 1], kk: 0, t: 0, dist: 26, get life() { return grup.visible ? 0 : 1e-6; }, get k() { return grup.visible ? this.kk : 0; }, set k(v) { this.kk = v; } }));
export const isikTut = (fx, L) => { for (const l of L) if (!fx.lights.includes(l)) fx.lights.push(l); };
// boşluktaki yatay sis katmanları: efekt sahnesinde çizilir ki sahne derinliğiyle yumuşasın (uçuruma sert çizgiyle değmez). Harita ya da dünya gizliyken görünmez.
export function sisKat(eng, grup, kok, L, renk, es = [.5, .82]) { const ms = L.map(([x, y, z, boy]) => { const m = new T.Mesh(new T.PlaneGeometry(boy, boy).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...eng.pick('uTime', 'tDepth', 'uRes', 'uNF', 'uUseD'), uC: { value: new T.Vector3(...renk) } },
    vertexShader: 'varying vec3 vW;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vZ=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: NOISE + `uniform sampler2D tDepth;uniform vec2 uRes,uNF;uniform float uUseD,uTime;uniform vec3 uC;varying vec3 vW;varying float vZ;void main(){float sd=1e5;if(uUseD>.5){float d=texture2D(tDepth,gl_FragCoord.xy/uRes).r;sd=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}float yum=smoothstep(0.,14.,sd-vZ);if(yum<=0.)discard;vec2 p=vW.xz*.019+vW.y*.3;float t=uTime*.012,n=fb(p+vec2(t,t*.7)+fb(p*1.9-t)*.6);float a=smoothstep(${es[0].toFixed(2)},${es[1].toFixed(2)},n)*.42*yum*smoothstep(${(boy * .49).toFixed(1)},${(boy * .29).toFixed(1)},length(vW.xz-vec2(${x.toFixed(1)},${z.toFixed(1)})))*smoothstep(900.,300.,vZ);gl_FragColor=vec4(uC*a,a*.5);}` })); m.position.set(x, y, z); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; eng.fx.add(m); return m; });
  eng.hooks.push(() => { const v = grup.visible && kok.visible; for (const m of ms) m.visible = v; }); return ms; }
// ---- büyü simgeleri: özgün bir harf takımı ve dört büyük daire düzeni. Uzaklık alanı olarak pişer (yakından da keskin kalır).
const HARF = `float sg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
vec2 kn(float k){return vec2((mod(k,3.)-1.)*.26,(floor(k/3.)-1.5)*.24);}
float harf(vec2 p,float id){float d=9.,h0=h21(vec2(id,1.7));if(h0<.72){float x=(floor(h0*4.16)-1.)*.26;d=sg(p,vec2(x,-.36),vec2(x,.36));}
 for(int i=0;i<3;i++){float a=floor(h21(vec2(id,float(i)*3.1+5.))*11.99),b=floor(h21(vec2(id,float(i)*7.3+9.))*11.99);if(a!=b)d=min(d,sg(p,kn(a),kn(b)));}
 float h1=h21(vec2(id,23.));if(h1<.45)d=min(d,abs(length(p-kn(floor(h1*26.6)))-.085));float h2=h21(vec2(id,31.));if(h2<.4)d=min(d,length(p-kn(floor(h2*29.9)))-.025);
 float h3=h21(vec2(id,41.));if(h3<.3)d=min(d,max(abs(length(p-vec2(0.,.1))-.3),.1-p.y));return d;}`;
export function simge(eng) {
  if (eng.golgeSimge) return eng.golgeSimge; const kl = { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping };
  const cember = bakePass(eng, HARF + `float yil(vec2 q,float n,float k,float R){float d=9.;for(int i=0;i<9;i++){if(float(i)>=n)break;float a=6.28318*float(i)/n,b=6.28318*(float(i)+k)/n;d=min(d,sg(q,R*vec2(sin(a),cos(a)),R*vec2(sin(b),cos(b))));}return d;}
   float daire(vec2 q,float tp){float r=length(q),a=atan(q.x,q.y)+3.14159,d=9.;float n=tp<.5?7.:tp<1.5?5.:tp<2.5?8.:6.,k=tp<.5?3.:tp<1.5?2.:tp<2.5?3.:2.,N=tp<.5?28.:tp<1.5?20.:tp<2.5?32.:24.,ri=tp<.5?.40:tp<1.5?.46:tp<2.5?.36:.42;
    d=min(d,abs(abs(r-.93)-.022));d=min(d,abs(r-.74));float c=a/6.28318*N;vec2 g=vec2(fract(c)-.5,(r-.835)/.15);if(abs(g.y)<.5)d=min(d,harf(g*.92,floor(c)+tp*37.)*.15);
    float t=abs(fract(a/6.28318*N*3.)-.5)/(N*3.)*6.28318*r;if(abs(r-.93)<.022)d=min(d,t);float ds=r<ri?9.:yil(q,n,k,.74);
    for(int i=0;i<9;i++){if(float(i)>=n)break;float b=6.28318*float(i)/n;vec2 c2=.74*vec2(sin(b),cos(b));float rr=length(q-c2);if(rr<.082){ds=9.;d=min(d,harf((q-c2)/.13,float(i)+tp*13.+7.)*.13);}d=min(d,abs(rr-.082));}
    d=min(d,ds);d=min(d,abs(r-ri));d=min(d,abs(r-ri*.7));float N2=floor(N*.4);c=a/6.28318*N2;g=vec2(fract(c)-.5,(r-ri*.85)/(ri*.3));if(abs(g.y)<.5)d=min(d,harf(g*.92,floor(c)+tp*91.+50.)*ri*.3);
    d=min(d,yil(q,tp<1.5?3.:4.,1.,ri*.7));d=min(d,abs(r-.09));d=min(d,harf(q/.14,tp*5.+3.)*.14);return d;}
   float E(float d){return clamp(1.-d/.03,0.,1.);}void main(){vec2 q=vUv*2.-1.;gl_FragColor=vec4(E(daire(q,0.)),E(daire(q,1.)),E(daire(q,2.)),E(daire(q,3.)));}`, 2048, kl);
  // R: harf satırları (16x8), G: ekran yazısı (çubuk satırları), B: tebeşir pütürü, A: tek büyük mühür harfi
  const yazi = bakePass(eng, HARF + `void main(){vec2 c=vUv*vec2(16.,8.);float d=harf((fract(c)-.5)*1.05,floor(c.x)+floor(c.y)*16.+200.);float ro=floor(vUv.y*28.),x=vUv.x,w=h21(vec2(floor(x*22.+ro*3.1),ro));float G=step(.3,w)*step(abs(fract(vUv.y*28.)-.5),.26)*step(x,.2+.75*h21(vec2(ro,7.)))*step(.04,x)*step(.25,h21(vec2(ro,3.)));
   vec2 q=vUv*2.-1.;float r=length(q);float dm=min(min(abs(r-.9),abs(r-.78)),harf(q/1.3,77.)*1.3);gl_FragColor=vec4(clamp(1.-d/.14,0.,1.),G,tf(vUv,8.,5),clamp(1.-dm/.09,0.,1.));}`, 1024);
  return eng.golgeSimge = { cember, yazi };
}
export const SIMGE_FS = `uniform sampler2D tS,tY;uniform float uG[24];void main(){float ch=vK.x,v,g=uG[int(vK.y+.5)],ic=vK.z;vec2 q=vUv*2.-1.;float r=length(q),an=atan(q.x,q.y);
 if(ch>6.5){gl_FragColor=vec4(vR*exp(-r*r*3.2)*smoothstep(1.,.7,r)*g,0.);return;}
 if(ch>5.5){float kn=max(abs(q.x),abs(q.y)),tx=texture2D(tY,vec2(vUv.x,fract(vUv.y*.6+floor(uTime*.5+vK.w*7.)*.37))).g;gl_FragColor=vec4(vR*(tx*1.5+.12+.3*smoothstep(.9,1.,kn))*(.7+.3*sin(vUv.y*120.-uTime*5.))*g,0.);return;}
 if(ch<3.5){vec4 t=texture2D(tS,vUv);v=(ch<.5?t.r:ch<1.5?t.g:ch<2.5?t.b:t.a)*step(vK.w,r);}else if(ch<4.5){v=texture2D(tY,vec2(vUv.x,(vK.w+.5+(vUv.y-.5)*.86)/8.)).r;r=vUv.x*3.;an=0.;}else v=texture2D(tY,vUv).a;
 float la=ic>0.?mix(.74,.87,ic):mix(.74,.40,-ic),ip=clamp(ic,0.,1.);float core=smoothstep(mix(.90,.955,ip),mix(.97,.995,ip),v),line=smoothstep(la,la+mix(.16,.095,ip),v),glow=v*v*v;float ak=.62+.38*sin(an*3.+r*9.-uTime*1.2+vK.y*2.);
 gl_FragColor=vec4((vR*(glow*.16+line*1.3*ak)+vec3(1.,.93,1.)*core*1.3*ak)*g,0.);}`;
// yer simgeleri: tek ağda birçok dörtgen. aK = (kanal 0-3 daire | 4 harf satırı | 5 tek mühür | 6 ekran | 7 yumuşak ışık lekesi, parlaklık yuvası, incelik, satır ya da iç boşluk), aR = renk
export class SimgeAgi { // yer simgelerini toplayıp tek ağ yapar
  constructor() { this.P = []; this.U = []; this.K = []; this.R = []; this.I = []; this.G = new Float32Array(24).fill(1); this.ng = 1; }
  yuva(k = 1) { this.G[this.ng] = k; return this.ng++; }
  // yatay dörtgen: merkez, yarı boylar, dönüş; kanal, yuva, renk
  ek(x, y, z, hx, hz, ry, ch, yv, c, o = {}) { const i = this.P.length / 3, cs = C(ry), sn = S(ry), ex = o.dik === 2 ? [0, 1, 0] : [cs, 0, sn], ez = o.dik === 2 ? [cs, 0, sn] : o.dik ? [0, 1, 0] : [-sn, 0, cs]; /* dik 1: duvarda, 2: duvarda yukarı akan satır */ for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.P.push(x + ex[0] * a * hx + ez[0] * b * hz, y + ex[1] * a * hx + ez[1] * b * hz, z + ex[2] * a * hx + ez[2] * b * hz); this.U.push((a + 1) / 2 * (o.ut || 1), (b + 1) / 2); this.K.push(ch, yv, o.ince || 0, o.satir || 0); this.R.push(c[0], c[1], c[2]); } this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  ag(eng, o = {}) { const g = new T.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s)); at('position', this.P, 3); at('uv', this.U, 2); at('aK', this.K, 4); at('aR', this.R, 3); g.setIndex(this.I); g.computeBoundingSphere(); const s = simge(eng); s.yazi.wrapS = T.RepeatWrapping; const m = new T.Mesh(g, isik(eng, SIMGE_FS, { tS: { value: s.cember }, tY: { value: s.yazi }, uG: { value: this.G } }, { ofs: 2, ...o })); m.userData.noRefl = true; m.renderOrder = 1; return m; }
}
