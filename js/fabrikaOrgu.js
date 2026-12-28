// Fabrika mekânının örgü kurucusu: uber'in beklediği köşe verisini (position, normal, aC, aM, aU) büyüyen tamponlara yazar.
// Her Orgu'nun bir ikizi (h) olur: yalnız iri parçaları, daha az dilimle alır; gölge ve yansıma geçişleri onu çizer (geometry.userData.hafif).
import * as T from 'three';
const { PI, sin, cos, sqrt, hypot, max, min } = Math;
export const rast = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const _m = new T.Matrix4(), _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
export class Orgu {
  constructor(ikiz = 1, esik = 1.5) {
    this.n = 0; this.k = 0; this.cap = 0; this.ic = 0; this.m = new T.Matrix4(); this.yigin = []; this.esik = esik; this.g0 = .7; this.boy = 0;
    this.C = [.3, .3, .3]; this.M = [1, .6, 0, 2 / 15]; this.U = [0, 0]; this.h = ikiz ? new Orgu(0) : null; if (this.h) this.h.m = this.m; this.buyu(512, 1024);
  }
  buyu(nv, ni) {
    if (nv > this.cap) { const c = max(nv, this.cap * 2), f = (a, s) => { const b = new Float32Array(c * s); if (a) b.set(a.subarray(0, this.n * s)); return b; }; this.P = f(this.P, 3); this.N = f(this.N, 3); this.Cc = f(this.Cc, 4); this.Mm = f(this.Mm, 4); this.Uu = f(this.Uu, 2); this.cap = c; }
    if (ni > this.ic) { const c = max(ni, this.ic * 2), b = new Uint32Array(c); if (this.I) b.set(this.I.subarray(0, this.k)); this.I = b; this.ic = c; }
  }
  // gereç: c doğrusal renk, pr pürüz, mt metal, id uber gereç kimliği, em ışıma katsayısı
  mat(c, pr = .6, mt = 1, id = 2, em = 0) { this.C = [sqrt(c[0]), sqrt(c[1]), sqrt(c[2])]; this.M = [mt * (this.mk ?? 1), Math.max(pr, this.pm ?? 0), em, (this.kim?.[id] ?? id) / 15]; this.U = [0, 0]; if (this.h) { this.h.C = this.C; this.h.M = this.M; this.h.U = this.U; } return this; }
  // ışık örgüsü için: renk, güç (HDR çarpanı), küme, tür, evre
  isik(c, guc, grup = 0, tip = 0, faz = 0) { const l = max(c[0], c[1], c[2]) || 1; this.C = [sqrt(c[0] / l), sqrt(c[1] / l), sqrt(c[2] / l)]; this.A = guc * l; this.M = [grup, tip, faz, 0]; this.g0 = 1; return this; }
  des(u, v) { this.U = [u / 64, v / 64]; if (this.h) this.h.U = this.U; return this; }
  yer(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s, s)); return this; }
  carp(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.m.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, s, s))); return this; }
  it() { this.yigin.push(this.m.clone()); return this; }
  cek() { this.m.copy(this.yigin.pop()); return this; }
  olcek() { const e = this.m.elements; return hypot(e[0], e[1], e[2]); }
  v(x, y, z, nx, ny, nz, ao = 1, u, w) {
    if (this.n >= this.cap) this.buyu(this.n + 1, 0); const e = this.m.elements, i = this.n++, a = i * 3, b = i * 4;
    this.P[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; this.P[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; this.P[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const X = e[0] * nx + e[4] * ny + e[8] * nz, Y = e[1] * nx + e[5] * ny + e[9] * nz, Z = e[2] * nx + e[6] * ny + e[10] * nz, l = 1 / (hypot(X, Y, Z) || 1); this.N[a] = X * l; this.N[a + 1] = Y * l; this.N[a + 2] = Z * l;
    this.Cc[b] = this.C[0]; this.Cc[b + 1] = this.C[1]; this.Cc[b + 2] = this.C[2]; this.Cc[b + 3] = (this.A ?? 1) * ao; this.Mm[b] = this.M[0]; this.Mm[b + 1] = this.M[1]; this.Mm[b + 2] = this.M[2]; this.Mm[b + 3] = this.M[3];
    this.Uu[i * 2] = u ?? this.U[0]; this.Uu[i * 2 + 1] = w ?? this.U[1]; return i;
  }
  t(a, b, c) { if (this.k + 3 > this.ic) this.buyu(0, this.k + 3); this.I[this.k++] = a; this.I[this.k++] = b; this.I[this.k++] = c; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  iri(a, b, c) { if (!this.h) return null; const s = this.olcek(), L = [a, b, c].sort((x, y) => y - x); return L[0] * s >= this.esik && L[1] * s >= .2 ? this.h : null; }
  // dört köşeli düz yüz (normal tarafından bakınca saat yönünün tersine)
  dort(p0, p1, p2, p3, ao = [1, 1, 1, 1]) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const a = this.v(p0[0], p0[1], p0[2], nx, ny, nz, ao[0], this.boy ? 0 : undefined, this.boy ? 0 : undefined), b = this.v(p1[0], p1[1], p1[2], nx, ny, nz, ao[1], this.boy ? 1 : undefined, this.boy ? 0 : undefined), c = this.v(p2[0], p2[1], p2[2], nx, ny, nz, ao[2], this.boy ? 1 : undefined, this.boy ? 1 : undefined), d = this.v(p3[0], p3[1], p3[2], nx, ny, nz, ao[3], this.boy ? 0 : undefined, this.boy ? 1 : undefined); this.q(a, b, c, d); return this;
  }
  // dışarı yönü verilen dört köşeli yüz: sıra ters ise çevrilir
  yuz(p, o, ao = [1, 1, 1, 1]) { const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1], vz = p[3][2] - p[0][2]; return (uy * vz - uz * vy) * o[0] + (uz * vx - ux * vz) * o[1] + (ux * vy - uy * vx) * o[2] >= 0 ? this.dort(p[0], p[1], p[2], p[3], ao) : this.dort(p[0], p[3], p[2], p[1], [ao[0], ao[3], ao[2], ao[1]]); }
  // eksenlere dik kutu: merkez ve tam boyutlar. alt = 0 ise alt yüz yazılmaz
  kutu(x, y, z, sx, sy, sz, alt = 0, ust = 1) {
    const H = this.iri(sx, sy, sz), a = sx / 2, b = sy / 2, c = sz / 2, g = this.g0, x0 = x - a, x1 = x + a, y0 = y - b, y1 = y + b, z0 = z - c, z1 = z + c, A = [g, g, 1, 1];
    this.dort([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], A); this.dort([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], A);
    this.dort([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], A); this.dort([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], A);
    if (ust) this.dort([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (alt) this.dort([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [g, g, g, g]);
    if (H) H.kutu(x, y, z, sx, sy, sz, alt, ust); return this;
  }
  // iki nokta arasında dikdörtgen kesitli kiriş
  kiris(a, b, w, h = w, up = [0, 1, 0]) {
    const H = this.iri(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), w, h); let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    if (Math.abs(dx * up[0] + dy * up[1] + dz * up[2]) > .98) up = [1, 0, 0]; let sx = up[1] * dz - up[2] * dy, sy = up[2] * dx - up[0] * dz, sz = up[0] * dy - up[1] * dx; const sl = hypot(sx, sy, sz); sx *= w / 2 / sl; sy *= w / 2 / sl; sz *= w / 2 / sl;
    let ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx; const ul = hypot(ux, uy, uz); ux *= h / 2 / ul; uy *= h / 2 / ul; uz *= h / 2 / ul;
    const P = (p, i, j) => [p[0] + i * sx + j * ux, p[1] + i * sy + j * uy, p[2] + i * sz + j * uz], g = this.g0, G = j => j < 0 ? g : 1, F = (q, o) => this.yuz(q.map(([p, i, j]) => P(p, i, j)), o, q.map(([, , j]) => G(j)));
    F([[a, 1, 1], [b, 1, 1], [b, -1, 1], [a, -1, 1]], [ux, uy, uz]); F([[a, 1, -1], [b, 1, -1], [b, -1, -1], [a, -1, -1]], [-ux, -uy, -uz]); F([[a, 1, -1], [b, 1, -1], [b, 1, 1], [a, 1, 1]], [sx, sy, sz]); F([[a, -1, -1], [b, -1, -1], [b, -1, 1], [a, -1, 1]], [-sx, -sy, -sz]);
    F([[b, 1, -1], [b, -1, -1], [b, -1, 1], [b, 1, 1]], [dx, dy, dz]); F([[a, 1, -1], [a, -1, -1], [a, -1, 1], [a, 1, 1]], [-dx, -dy, -dz]);
    if (H) H.kiris(a, b, w, h, up); return this;
  }
  // iki nokta arasında silindir/koni: kap 1 = a ucu kapalı, 2 = b ucu, 3 = ikisi
  sil2(a, b, r0, r1 = r0, n = 10, kap = 3) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = hypot(dx, dy, dz) || 1, H = this.iri(l, 2 * max(r0, r1), 2 * max(r0, r1)); dx /= l; dy /= l; dz /= l;
    let px = Math.abs(dy) > .9 ? 1 : 0, py = Math.abs(dy) > .9 ? 0 : 1, pz = 0, sx = py * dz - pz * dy, sy = pz * dx - px * dz, sz = px * dy - py * dx; const sl = hypot(sx, sy, sz); sx /= sl; sy /= sl; sz /= sl; const ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx;
    const e = (r0 - r1) / l, g = this.g0, i0 = this.n, by = this.boy;
    for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, c = cos(t), s = sin(t), ox = c * sx + s * ux, oy = c * sy + s * uy, oz = c * sz + s * uz; this.v(a[0] + ox * r0, a[1] + oy * r0, a[2] + oz * r0, ox + dx * e, oy + dy * e, oz + dz * e, dy > .5 ? g : 1, by ? 0 : undefined, by ? i / n : undefined); this.v(b[0] + ox * r1, b[1] + oy * r1, b[2] + oz * r1, ox + dx * e, oy + dy * e, oz + dz * e, dy < -.5 ? g : 1, by ? 1 : undefined, by ? i / n : undefined); }
    for (let i = 0; i < n; i++) { const j = i0 + i * 2; this.q(j, j + 2, j + 3, j + 1); }
    for (const [on, p, r, sg] of [[kap & 1, a, r0, -1], [kap & 2, b, r1, 1]]) if (on && r > 0) { const c0 = this.v(p[0], p[1], p[2], dx * sg, dy * sg, dz * sg), j0 = this.n; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, c = cos(t), s = sin(t); this.v(p[0] + (c * sx + s * ux) * r, p[1] + (c * sy + s * uy) * r, p[2] + (c * sz + s * uz) * r, dx * sg, dy * sg, dz * sg); } for (let i = 0; i < n; i++) sg > 0 ? this.t(c0, j0 + i, j0 + i + 1) : this.t(c0, j0 + i + 1, j0 + i); }
    if (H) H.sil2(a, b, r0, r1, max(5, n >> 1), kap); return this;
  }
  sil(x, y, z, r, h, n = 10, r1 = r, kap = 2) { return this.sil2([x, y, z], [x, y + h, z], r, r1, n, kap); }
  // çoklu çizgi boyunca boru
  boru(pts, r, n = 6, kap = 0) {
    const m = pts.length, H = this.h && (typeof r === 'function' ? r(.5) : r) * 2 * this.olcek() >= .2 ? this.h : null, i0 = this.n, uc = [[], []]; let nx = 0, ny = 0, nz = 0, ilk = true;
    for (let i = 0; i < m; i++) {
      const a = pts[max(0, i - 1)], b = pts[min(m - 1, i + 1)], p = pts[i]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (ilk) { const q = Math.abs(ty) > .9 ? [1, 0, 0] : [0, 1, 0]; nx = q[1] * tz - q[2] * ty; ny = q[2] * tx - q[0] * tz; nz = q[0] * ty - q[1] * tx; ilk = false; }
      const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; const nl = hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, rr = typeof r === 'function' ? r(i / (m - 1)) : r;
      for (let j = 0; j <= n; j++) { const t = j / n * 2 * PI, c = cos(t), s = sin(t), ox = c * nx + s * bx, oy = c * ny + s * by, oz = c * nz + s * bz; this.v(p[0] + ox * rr, p[1] + oy * rr, p[2] + oz * rr, ox, oy, oz, 1, this.boy ? i / (m - 1) : undefined, this.boy ? j / n : undefined); if (kap && (!i || i === m - 1)) uc[i ? 1 : 0].push([p[0] + ox * rr, p[1] + oy * rr, p[2] + oz * rr]); }
    }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i0 + i * (n + 1) + j, b = a + n + 1; this.q(a, a + 1, b + 1, b); }
    if (kap) for (const [p, o, sg, L] of [[pts[0], pts[1], -1, uc[0]], [pts[m - 1], pts[m - 2], 1, uc[1]]]) { const tx = p[0] - o[0], ty = p[1] - o[1], tz = p[2] - o[2], c0 = this.v(p[0], p[1], p[2], tx, ty, tz), j0 = this.n; for (const q of L) this.v(q[0], q[1], q[2], tx, ty, tz); for (let j = 0; j < n; j++) sg > 0 ? this.t(c0, j0 + j, j0 + j + 1) : this.t(c0, j0 + j + 1, j0 + j); }
    if (H) H.boru(pts, r, max(4, n >> 1), kap); return this;
  }
  // dönel yüzey: pr = [[r, y], …] alttan üste; a0…a1 yay
  torna(x, y, z, pr, n = 16, a0 = 0, a1 = 2 * PI) {
    const m = pr.length, i0 = this.n; let R = 0, Y0 = 1e9, Y1 = -1e9; for (const [r, yy] of pr) { R = max(R, r); Y0 = min(Y0, yy); Y1 = max(Y1, yy); } const H = this.iri(2 * R, Y1 - Y0, 2 * R);
    for (let i = 0; i < m; i++) { const a = pr[max(0, i - 1)], b = pr[min(m - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l, ao = this.g0 + (1 - this.g0) * min(1, (pr[i][1] - Y0) / max(.01, (Y1 - Y0) * .35));
      for (let j = 0; j <= n; j++) { const t = a0 + (a1 - a0) * j / n, c = cos(t), s = sin(t); this.v(x + c * pr[i][0], y + pr[i][1], z + s * pr[i][0], c * nr, ny, s * nr, ao, this.boy ? i / (m - 1) : undefined, this.boy ? j / n : undefined); } }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i0 + i * (n + 1) + j, b = a + n + 1; this.q(a, b, b + 1, a + 1); }
    if (H) H.torna(x, y, z, pr, max(6, n >> 1), a0, a1); return this;
  }
  // xz düzleminde simit (ya da yayı)
  halka(x, y, z, R, r, n = 24, m = 6, a0 = 0, a1 = 2 * PI) {
    const i0 = this.n, H = this.iri(2 * R, 2 * r, 2 * R);
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, c = cos(t), s = sin(t); for (let j = 0; j <= m; j++) { const u = j / m * 2 * PI, cu = cos(u), su = sin(u); this.v(x + c * (R + r * cu), y + r * su, z + s * (R + r * cu), c * cu, su, s * cu, su < -.3 ? this.g0 : 1); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i0 + i * (m + 1) + j, b = a + m + 1; this.q(a, a + 1, b + 1, b); }
    if (H) H.halka(x, y, z, R, r, max(8, n >> 1), max(3, m >> 1), a0, a1); return this;
  }
  // yukarı (ya da aşağı) bakan disk / halka levha
  disk(x, y, z, r, n = 16, r0 = 0, asagi = 0, a0 = 0, a1 = 2 * PI) {
    const i0 = this.n, ny = asagi ? -1 : 1, H = this.iri(2 * r, 2 * r, .3); for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, c = cos(t), s = sin(t); this.v(x + c * r0, y, z + s * r0, 0, ny, 0, 1, this.boy ? 0 : undefined, this.boy ? i / n : undefined); this.v(x + c * r, y, z + s * r, 0, ny, 0, 1, this.boy ? 1 : undefined, this.boy ? i / n : undefined); }
    for (let i = 0; i < n; i++) { const a = i0 + i * 2; asagi ? this.q(a, a + 1, a + 3, a + 2) : this.q(a, a + 2, a + 3, a + 1); }
    if (H) H.disk(x, y, z, r, max(8, n >> 1), r0, asagi, a0, a1); return this;
  }
  // çokgen dikme: pts = [[x, z], …]; üst ve yan yüzler (alt isteğe bağlı)
  prizma(pts, y0, y1, ust = 1, alt = 0, yan = 1) {
    let al = 0; const m = pts.length; for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m]; al += a[0] * b[1] - b[0] * a[1]; } const P = al > 0 ? pts : [...pts].reverse(); // xz'de saat yönünün tersine
    let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; for (const p of P) { X0 = min(X0, p[0]); X1 = max(X1, p[0]); Z0 = min(Z0, p[1]); Z1 = max(Z1, p[1]); } const H = this.iri(X1 - X0, max(y1 - y0, .25), Z1 - Z0), g = this.g0;
    if (yan) for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; this.dort([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]], [g, 1, 1, g]); }
    if (ust || alt) { const tr = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), []); for (const [yy, ny, on] of [[y1, 1, ust], [y0, -1, alt]]) if (on) { const j0 = this.n; for (const p of P) this.v(p[0], yy, p[1], 0, ny, 0, ny > 0 ? 1 : g); for (const f of tr) ny > 0 ? this.t(j0 + f[0], j0 + f[2], j0 + f[1]) : this.t(j0 + f[0], j0 + f[1], j0 + f[2]); } }
    if (H) H.prizma(pts, y0, y1, ust, alt, yan); return this;
  }
  // hazır köşe verisi (yerel uzayda), geçerli dönüşümle eklenir
  ham(P, N, C, M, U, I) { const nv = P.length / 3, i0 = this.n; this.buyu(this.n + nv, this.k + I.length); const c = this.C, mm = this.M, a = this.A, u = this.U; for (let i = 0; i < nv; i++) { this.C = [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]]; this.A = C[i * 4 + 3]; this.M = [M[i * 4], M[i * 4 + 1], M[i * 4 + 2], M[i * 4 + 3]]; this.v(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], 1, U[i * 2], U[i * 2 + 1]); } for (let i = 0; i < I.length; i++) this.I[this.k++] = i0 + I[i]; this.C = c; this.M = mm; this.A = a; this.U = u; return this; }
  geo(ikizsiz) {
    const g = new T.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(a.slice(0, this.n * s), s)); at('position', this.P, 3); at('normal', this.N, 3); at('aC', this.Cc, 4); at('aM', this.Mm, 4); at('aU', this.Uu, 2);
    g.setIndex(new T.BufferAttribute(this.n > 65535 ? this.I.slice(0, this.k) : Uint16Array.from(this.I.subarray(0, this.k)), 1)); g.computeBoundingSphere(); if (this.h && !ikizsiz && this.h.k) g.userData.hafif = this.h.geo(1); return g;
  }
}
