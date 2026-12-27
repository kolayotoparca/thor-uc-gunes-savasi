// SDF heykeltıraş kütüphanesi: işaretli mesafe alanlarından ağ üretir, sadeleştirir, kemiklere bağlar.
import { MeshoptSimplifier } from 'meshoptimizer/meshopt_simplifier.module.js';
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
export const { abs, min, max, sqrt, sin, cos, atan2, hypot, PI, floor, pow, sign, round, exp } = Math;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const fract = x => x - floor(x);
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const sphere = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const px = x - cx, py = y - cy, pz = z - cz;
  const k0 = hypot(px / rx, py / ry, pz / rz), k1 = hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
export const cone = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  const t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
  return hypot(px - ux * t, py - uy * t, pz - uz * t) - mix(r1, r2, t);
};
export const box = (x, y, z, cx, cy, cz, hx, hy, hz, r = 0) => {
  const qx = abs(x - cx) - hx + r, qy = abs(y - cy) - hy + r, qz = abs(z - cz) - hz + r;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
// y ekseninde silindir
export const cyl = (x, y, z, cx, cy, cz, r, h, rd = 0) => {
  const dx = hypot(x - cx, z - cz) - r + rd, dy = abs(y - cy) - h + rd;
  return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - rd;
};
export const torus = (x, y, z, cx, cy, cz, R, r) => hypot(hypot(x - cx, z - cz) - R, y - cy) - r;
export const rot2 = (a, b, t) => { const c = cos(t), s = sin(t); return [a * c - b * s, a * s + b * c]; };
const hs = (x, y, z) => { let n = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export const vnoise = (x, y, z) => {
  const ix = floor(x), iy = floor(y), iz = floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = mix;
  return l(l(l(hs(ix, iy, iz), hs(ix + 1, iy, iz), fx), l(hs(ix, iy + 1, iz), hs(ix + 1, iy + 1, iz), fx), fy),
    l(l(hs(ix, iy, iz + 1), hs(ix + 1, iy, iz + 1), fx), l(hs(ix, iy + 1, iz + 1), hs(ix + 1, iy + 1, iz + 1), fx), fy), fz) * 2 - 1;
};
export const fbm = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y, z); x *= 2.03; y *= 2.01; z *= 2.02; a *= .5; } return s; };
export const cell3 = (x, y, z) => { // en yakın iki hücre uzaklığı + kimlik
  const ix = floor(x), iy = floor(y), iz = floor(z); let a = 9, b = 9, id = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const X = ix + i, Y = iy + j, Z = iz + k;
    const d = hypot(X + hs(X, Y, Z) - x, Y + hs(X + 57, Y, Z) - y, Z + hs(X, Y + 91, Z) - z);
    if (d < a) { b = a; a = d; id = hs(X + 7, Y + 3, Z + 11); } else if (d < b) b = d;
  } return [a, b, id];
};

// ---- yüzey ağları (surface nets) + Newton izdüşümü
export function polygonize(f, bb, h, name = '') {
  const [x0, y0, z0, x1, y1, z1] = bb, nx = Math.ceil((x1 - x0) / h) + 2, ny = Math.ceil((y1 - y0) / h) + 2, nz = Math.ceil((z1 - z0) / h) + 2;
  if (nx * ny * nz > 9e7) throw Error(name + ' ızgara çok büyük ' + nx * ny * nz);
  const g = new Float32Array(nx * ny * nz).fill(1e3), ox = x0 - h / 2, oy = y0 - h / 2, oz = z0 - h / 2, B = 6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(ox + (i + B / 2) * h, oy + (j + B / 2) * h, oz + (k + B / 2) * h);
    if (abs(d) > h * (B * .87 + 1) * 1.9) { if (d < 0) for (let c = k; c < min(k + B, nz); c++) for (let b = j; b < min(j + B, ny); b++) for (let a = i; a < min(i + B, nx); a++) g[a + nx * (b + ny * c)] = -1e3; continue; }
    for (let c = k; c < min(k + B, nz); c++) for (let b = j; b < min(j + B, ny); b++) for (let a = i; a < min(i + B, nx); a++)
      g[a + nx * (b + ny * c)] = f(ox + a * h, oy + b * h, oz + c * h);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[(i + (q & 1)) + nx * ((j + ((q >> 1) & 1)) + ny * (k + (q >> 2)))]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = clamp(v[a] / (v[a] - v[b]), 0, 1);
      sx += mix(a & 1, b & 1, t); sy += mix((a >> 1) & 1, (b >> 1) & 1, t); sz += mix(a >> 2, b >> 2, t); n++;
    }
    vid[i + nx * (j + ny * k)] = pos.length / 3; pos.push(ox + (i + sx / n) * h, oy + (j + sy / n) * h, oz + (k + sz / n) * h);
  }
  const V = (i, j, k) => vid[i + nx * (j + ny * k)], quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[i + nx * (j + ny * k)] < 0;
    if (s !== g[i + 1 + nx * (j + ny * k)] < 0) quad(V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k), s);
    if (s !== g[i + nx * (j + 1 + ny * k)] < 0) quad(V(i - 1, j, k - 1), V(i - 1, j, k), V(i, j, k), V(i, j, k - 1), s);
    if (s !== g[i + nx * (j + ny * (k + 1))] < 0) quad(V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k), s);
  }
  const P = new Float32Array(pos), e = h * .3, N = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2], gx, gy, gz;
    for (let it = 0; it < 3; it++) {
      const d = f(x, y, z);
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      const l2 = (gx * gx + gy * gy + gz * gz) / (4 * e * e); if (l2 < 1e-4) break;
      if (it < 2) { let s = d / l2 / (2 * e); const q = abs(s) * hypot(gx, gy, gz); if (q > h * .7) s *= h * .7 / q; x -= gx * s; y -= gy * s; z -= gz * s; }
    }
    const l = hypot(gx, gy, gz) || 1; P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l;
  }
  return { P, N, I: new Uint32Array(idx) };
}

// ---- saç/kürk telleri: yüzeyden büyüyen, çarpışan, uca doğru incelen şeritler
export const grad = (f, x, y, z, e = .0015) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
export const onto = (f, x, y, z, it = 8) => { for (let i = 0; i < it; i++) { const d = f(x, y, z), g = grad(f, x, y, z); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } return [x, y, z]; };
export const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* tel: {p:[x,y,z], d:[..], len, w, k(parça), g(yerçekimi), col:f|null, off, c:[r,g,b], tip, n:f, bend:(x,y,z,t)=>[..]} */
export function addStrands(out, p, bones, name, opt_ = {}) {
  const L = p.strands(); let nv = 0, nt = 0, ns = 0;
  for (const s of L) {
    let [x, y, z] = s.p, d = [...s.d]; const K = s.k || 4, h = s.len / K, pts = [];
    for (let i = 0; i <= K; i++) { let n = s.col ? grad(s.col, x, y, z) : s.nn || [0, 1, 0]; if (s.col && i) { const q = s.col(x, y, z), o = s.off * (.4 + .6 * i / K); if (q < o) { x += n[0] * (o - q); y += n[1] * (o - q); z += n[2] * (o - q); } } pts.push([x, y, z, n[0], n[1], n[2]]);
      d[1] -= (s.g || 0) / K; if (s.bend) { const b = s.bend(x, y, z, i / K); d[0] += b[0]; d[1] += b[1]; d[2] += b[2]; } const l = hypot(...d) || 1; x += d[0] / l * h; y += d[1] / l * h; z += d[2] / l * h; d = d.map(v => v / l); }
    const base = out.P.length / 3, i0 = out.I.length, fk = out.F && p.ifade ? p.ifade(-1, s.p[0], s.p[1], s.p[2], s) : null;
    for (let i = 0; i <= K; i++) { const a = pts[max(0, i - 1)], b = pts[min(K, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = pts[i], tl = hypot(...t) || 1; let nx = c[3], ny = c[4], nz = c[5]; const td = (nx * t[0] + ny * t[1] + nz * t[2]) / tl / tl; nx -= t[0] * td; ny -= t[1] * td; nz -= t[2] * td; const nl = hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; let sx = (t[1] * nz - t[2] * ny) / tl, sy = (t[2] * nx - t[0] * nz) / tl, sz = (t[0] * ny - t[1] * nx) / tl; if (s.tw) { const c1 = cos(s.tw), s1 = sin(s.tw); [sx, sy, sz, nx, ny, nz] = [sx * c1 + nx * s1, sy * c1 + ny * s1, sz * c1 + nz * s1, nx * c1 - sx * s1, ny * c1 - sy * s1, nz * c1 - sz * s1]; }
      const f = i / K, w = s.w * (i === K ? 0 : (1 - f * f * .55)), tip = s.tip || s.c, side = i === K ? [0] : [-1, 1];
      for (const q of side) { if (out.F) out.F.id.push(!fk ? 0 : fk[2] ? out.F.row(...fk[2](f, i)) : out.F.row(fk[0], fk[1])); const X = c[0] + sx * w * q, Y = c[1] + sy * w * q, Z = c[2] + sz * w * q; out.P.push(X, Y, Z); const mx = c[3] * .75 + nx * .25 + sx * q * .55, my = c[4] * .75 + ny * .25 + sy * q * .55, mz = c[5] * .75 + nz * .25 + sz * q * .55, ml = hypot(mx, my, mz) || 1; out.N.push(mx / ml, my / ml, mz / ml);
        for (let e = 0; e < 3; e++) out.C.push(sqrt(clamp(mix(s.c[e], tip[e], f), 0, 1))); out.C.push(mix(s.ao ?? .35, 1, min(1, f * 1.5))); out.M.push(0, s.r ?? .5, 0, (p.id ?? 3) / 15); if (p.kart) out.U.push(side.length < 2 ? .5 : q < 0 ? .03 : .97, (ns % 30) * 2 + min(f, .995)); else out.U.push(0, 0);
        if (bones) { let wq = p.w(X, Y, Z, f, s); if (typeof wq === 'string') wq = [[wq, 1]]; wq = wq.map(([b, v]) => [bones[b].i, v]).sort((a, b) => b[1] - a[1]).slice(0, 4); const S = wq.reduce((a, b) => a + b[1], 0); wq = wq.map(([b, v]) => [b, round(v / S * 255)]); wq[0][1] += 255 - wq.reduce((a, b) => a + b[1], 0); for (let e = 0; e < 4; e++) { out.J.push(wq[e] ? wq[e][0] : 0); out.W.push(wq[e] ? wq[e][1] : 0); } } nv++; } }
    for (let i = 0; i < K; i++) { const a = base + i * 2; if (i < K - 1) { out.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); nt += 4; } else { out.I.push(a, a + 1, a + 2, a, a + 2, a + 1); nt += 2; } }
    if (++ns % (opt_.lod < .2 ? 7 : 5) < 2) for (let i = i0; i < out.I.length; i++) out.L.push(out.I[i]);
  } console.log(`  ${name}/${p.name}: ${L.length} tel, ${nt} üçgen, ${nv} köşe`);
}
const segd = (x, y, z, a, b) => cone(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], 0, 0);
/* parts: {name,f,bb,h,mat(x,y,z,nx,ny,nz)->{c,m,r,e,d}, w: rigid bone | {bones:[..],k}, err, keep}
   bones: {name:{i,p:[x,y,z],q:[x,y,z] (uç)}} */
const SCALE = { kahraman: .62, thor: .36, morvane: .40, 'çekiç': .42, 'gürz': .4, 'tepegöz': .55, zifir: .45, bazalt: .35, kaya0: .45, kaya1: .45, kaya2: .45, 'lale yaprağı': .5, 'lale gövdesi': .5, havan: .5, siper: .4, 'lale kilidi': .5, 'usturlap yayı': .7, 'kırık sütun': .6, 'dikilitaş': .5 };
export function buildMesh(name, parts, bones, opt = {}) {
  const all = parts.filter(p => p.f).map(p => ({ f: p.f, bb: p.bb })), aoD = opt.ao || .02, out = { P: [], N: [], C: [], M: [], U: [], J: [], W: [], I: [], L: [] }, FY = parts.find(p => p.yuzH)?.yuzH;
  if (FY) out.F = { id: [], n: 0, D: [], map: new Map(), row(key, d) { if (key === undefined || !d) return 0; let r = this.map.get(key); if (r === undefined) { r = ++this.n; this.map.set(key, r); for (let q = 0; q < 72; q++) this.D.push(d[q]); } return r; } };
  const world = (x, y, z) => { let d = 9e9; for (const a of all) { const b = a.bb, q = max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5]); if (q < d) { const v = q > aoD * 12 ? q : a.f(x, y, z); if (v < d) d = v; } } return d; };
  for (const p of parts) {
    if (p.strands) { addStrands(out, p, bones, name, opt); continue; }
    const t0 = Date.now(), m = p.mesh ? p.mesh() : polygonize(p.f, p.bb, p.h, p.name), n = m.P.length / 3, usd = p.mesh ? new Uint8Array(n) : null; if (usd) for (const o of m.I) usd[o] = 1;
    if (!n) { console.warn('  boş parça', p.name); continue; }
    const uv = new Float32Array(n * 2), col = new Float32Array(n * 8), at = new Float32Array(n * 7);
    for (let i = 0; i < n; i++) {
      if (usd && !usd[i]) continue; const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], a = m.N[i * 3], b = m.N[i * 3 + 1], c = m.N[i * 3 + 2], q = p.mat(x, y, z, a, b, c, i);
      let occ = 0, wt = 1; for (let s = 1; s < 6; s++) { const l = aoD * s * s * .45; occ += wt * max(0, l - world(x + a * l, y + b * l, z + c * l)) / l; wt *= .72; }
      const ao = clamp(1 - occ * .42, .06, 1); col.set([q.c[0], q.c[1], q.c[2], ao, q.m ?? 0, q.r ?? .6, q.e ?? 0, q.d ?? 0], i * 8);
      if (q.uv) uv.set(q.uv, i * 2);
      const yr = p.yuzH?.satir(i); at.set([a * .5, b * .5, c * .5, q.c[0] + q.c[1] + q.c[2], (q.e ?? 0) * 1.2 + (yr ? yr[7] * 90 : 0), (q.m ?? 0) * .5 + (yr ? yr[1] * 30 + yr[13] * 30 : 0), ao * .4], i * 7);
    }
    const tgt = p.raw ? m.I.length : max(300, floor(m.I.length * (p.keep ?? .25) * (SCALE[name] || 1) / 3) * 3);
    const [si, err] = p.raw ? [m.I, 0] : MeshoptSimplifier.simplifyWithAttributes(m.I, m.P, 3, at, 7, [.6, .6, .6, p.cw ?? .12, 1, .4, .25], null, tgt, (p.err ?? .004) * 2.5, []);
    const remap = new Int32Array(n).fill(-1), base = out.P.length / 3; let c = 0;
    for (const o of si) if (remap[o] < 0) {
      remap[o] = c++; const x = m.P[o * 3], y = m.P[o * 3 + 1], z = m.P[o * 3 + 2]; out.P.push(x, y, z); out.N.push(m.N[o * 3], m.N[o * 3 + 1], m.N[o * 3 + 2]);
      for (let q = 0; q < 4; q++) out.C.push(q < 3 ? sqrt(clamp(col[o * 8 + q], 0, 1)) : col[o * 8 + 3]);
      out.M.push(col[o * 8 + 4], col[o * 8 + 5], col[o * 8 + 6], col[o * 8 + 7] / 15); out.U.push(uv[o * 2], uv[o * 2 + 1]);
      if (out.F) out.F.id.push(p.ifade ? out.F.row(...p.ifade(o, x, y, z)) : 0);
      if (bones) {
        let w; const wf = typeof p.w === 'function' ? p.w(x, y, z, o) : p.w;
        if (typeof wf === 'string') w = [[bones[wf].i, 1]];
        else if (Array.isArray(wf)) w = wf.map(([b, v]) => [bones[b].i, v]);
        else w = wf.bones.map(b => [bones[b].i, 1 / pow(max(segd(x, y, z, bones[b].p, bones[b].q) - (bones[b].r || 0), .004), wf.k || 4)]);
        w.sort((a, b) => b[1] - a[1]); w = w.slice(0, 4); const s = w.reduce((a, b) => a + b[1], 0); let rem = 255;
        w = w.map(([b, v]) => [b, round(v / s * 255)]); w[0][1] += rem - w.reduce((a, b) => a + b[1], 0);
        for (let q = 0; q < 4; q++) { out.J.push(w[q] ? w[q][0] : 0); out.W.push(w[q] ? w[q][1] : 0); }
      }
    }
    for (const o of si) out.I.push(base + remap[o]);
    if (opt.lod) { const t2 = max(90, floor(si.length * opt.lod / 3) * 3), [s2] = MeshoptSimplifier.simplifyWithAttributes(si, m.P, 3, at, 7, [.3, .3, .3, .05, .5, .2, .1], null, t2, .06, []); for (const o of s2) out.L.push(base + remap[o]); }
    console.log(`  ${name}/${p.name}: ${m.I.length / 3 | 0} -> ${si.length / 3} üçgen, ${c} köşe, ${Date.now() - t0}ms`);
  }
  if (out.F) out.F = { id: out.F.id, n: out.F.n, D: Float32Array.from(out.F.D) };
  console.log(`${name}: ${out.I.length / 3} üçgen, ${out.P.length / 3} köşe${out.L.length ? ', hafif ' + out.L.length / 3 : ''}`);
  return out;
}
// ---- paketleme
export function pack(meshes, extra) {
  const head = { meshes: {}, extra: {} }, bufs = []; let off = 0;
  const add = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - off % 4) % 4; if (pad) { bufs.push(new Uint8Array(pad)); off += pad; } const o = off; bufs.push(u); off += u.length; return [o, a.length]; };
  for (const [k, m] of Object.entries(meshes)) {
    let lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < m.P.length; i++) { lo[i % 3] = min(lo[i % 3], m.P[i]); hi[i % 3] = max(hi[i % 3], m.P[i]); }
    const s = hi.map((h, i) => (h - lo[i]) || 1), P = new Uint16Array(m.P.length / 3 * 4), N = new Int8Array(m.P.length / 3 * 4);
    for (let i = 0; i < m.P.length / 3; i++) for (let a = 0; a < 3; a++) { P[i * 4 + a] = round((m.P[i * 3 + a] - lo[a]) / s[a] * 65535); N[i * 4 + a] = round(clamp(m.N[i * 3 + a], -1, 1) * 127); }
    const u8 = a => Uint8Array.from(a, v => round(clamp(v, 0, 1) * 255)), h = head.meshes[k] = { lo, s, n: P.length / 4, P: add(P), N: add(N), C: add(u8(m.C)), M: add(u8(m.M)), U: add(Uint16Array.from(m.U, v => round(clamp(v * 1024, 0, 65535)))) };
    if (m.J.length) { h.J = add(Uint8Array.from(m.J)); h.W = add(Uint8Array.from(m.W)); }
    h.I32 = h.n > 65535; h.I = add(h.I32 ? Uint32Array.from(m.I) : Uint16Array.from(m.I)); if (m.L?.length) h.L = add(h.I32 ? Uint32Array.from(m.L) : Uint16Array.from(m.L)); if (m.L2?.length) h.L2 = add(h.I32 ? Uint32Array.from(m.L2) : Uint16Array.from(m.L2)); if (m.bones) h.bones = m.bones;
    if (m.F?.n) { const n = m.F.n, D = m.F.D, sP = new Array(12).fill(1e-6), sN = new Array(12).fill(1e-6); for (let i = 0; i < n * 72; i++) { const c = floor((i % 72) / 6), q = i % 6; if (q < 3) sP[c] = max(sP[c], abs(D[i])); else sN[c] = max(sN[c], abs(D[i])); } const E = new Uint8Array(n * 72); for (let i = 0; i < n * 72; i++) { const c = floor((i % 72) / 6); E[i] = 128 + round(D[i] / (i % 6 < 3 ? sP[c] : sN[c]) * 127); } h.F = add(Uint16Array.from(m.F.id)); h.D = add(E); h.FR = n; h.sP = sP.map(v => +v.toFixed(6)); h.sN = sN.map(v => +v.toFixed(4)); }
  }
  for (const [k, a] of Object.entries(extra || {})) head.extra[k] = add(a);
  const js = new TextEncoder().encode(JSON.stringify(head)), pad = (4 - (js.length + 4) % 4) % 4, tot = new Uint8Array(4 + js.length + pad + off);
  new DataView(tot.buffer).setUint32(0, js.length + pad, true); tot.set(js, 4); tot.fill(32, 4 + js.length, 4 + js.length + pad); let o = 4 + js.length + pad; for (const b of bufs) { tot.set(b, o); o += b.length; }
  return tot;
}
