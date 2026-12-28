// Üretim hattındaki yarım Sentineller: pişmiş `tepegoz` örgüsü (bağlanma duruşu) kemik ağırlıklarına göre gövde, baş, kol ve
// bacaklara bölünür; kesik ağızlar koyu bir tıkaçla kapatılır, parçalar çalışırken sadeleştirilir.
import * as T from 'three'; import { sade } from './engine.js';
const kume = n => n === 'eye' ? 1 : /^(upArm|fore|hand|claw)/.test(n) ? (n.endsWith('L') ? 2 : 3) : /^(thigh|shin|foot)/.test(n) ? (n.endsWith('L') ? 4 : 5) : 0;
// köşeleri ızgarada kümeleyerek kaba örgü (uzak sıralar, gölge, yansıma)
export function kaba(p, h) {
  const P = p.P, n = P.length / 3, C0 = new Map(), id = new Int32Array(n), rep = [], S0 = new Set(), I = p.I, L = [];
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] / h) * 4e6 + Math.round(P[i * 3 + 1] / h) * 2e3 + Math.round(P[i * 3 + 2] / h); let c = C0.get(k); if (c === undefined) { C0.set(k, c = rep.length); rep.push(i); } id[i] = c; }
  for (let i = 0; i < I.length; i += 3) { const a = id[I[i]], b = id[I[i + 1]], c = id[I[i + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (S0.has(k)) continue; S0.add(k); L.push(a, b, c); }
  const al = (A, s) => { const o = new Float32Array(rep.length * s); rep.forEach((r, i) => { for (let k = 0; k < s; k++) o[i * s + k] = A[r * s + k]; }); return o; };
  return { P: al(p.P, 3), N: al(p.N, 3), C: al(p.C, 4), M: al(p.M, 4), U: al(p.U, 2), I: Uint32Array.from(L) };
}
const sikistir = (A, I) => { const n = A.P.length / 3, map = new Int32Array(n).fill(-1), vs = []; const J = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { const v = I[i]; if (map[v] < 0) { map[v] = vs.length; vs.push(v); } J[i] = map[v]; } const al = (a, s) => { const o = new Float32Array(vs.length * s); vs.forEach((r, i) => { for (let k = 0; k < s; k++) o[i * s + k] = a[r * s + k]; }); return o; }; return { P: al(A.P, 3), N: al(A.N, 3), C: al(A.C, 4), M: al(A.M, 4), U: al(A.U, 2), I: J }; };
// → [gövde, baş, kolL, kolR, bacakL, bacakR]: her biri { P, N, C, M, U, I } (Float32, uber düzeni), oran: üçgen oranı (hafif örgüye göre)
export function govdeParcalari(A, oran) {
  const g0 = A.geo.tepegoz, B = A.bones.tepegoz.map(b => b[0]), src = (g0.userData.hafif || g0).index.array, at = g0.attributes, J = at.skinIndex.array, Wt = at.skinWeight.array, nv = at.position.count;
  const vk = new Uint8Array(nv); for (let i = 0; i < nv; i++) { let k = 0; for (let j = 1; j < 4; j++) if (Wt[i * 4 + j] > Wt[i * 4 + k]) k = j; vk[i] = kume(B[J[i * 4 + k]]); }
  const T6 = [[], [], [], [], [], []]; for (let t = 0; t < src.length; t += 3) { const a = vk[src[t]], b = vk[src[t + 1]], c = vk[src[t + 2]]; T6[a === b || a === c ? a : b === c ? b : a].push(src[t], src[t + 1], src[t + 2]); }
  const hep = { P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), C: new Float32Array(nv * 4), M: new Float32Array(nv * 4), U: new Float32Array(nv * 2) };
  for (let i = 0; i < nv; i++) { hep.P[i * 3] = at.position.getX(i); hep.P[i * 3 + 1] = at.position.getY(i); hep.P[i * 3 + 2] = at.position.getZ(i); hep.N[i * 3] = at.normal.getX(i); hep.N[i * 3 + 1] = at.normal.getY(i); hep.N[i * 3 + 2] = at.normal.getZ(i); hep.C[i * 4] = at.aC.getX(i); hep.C[i * 4 + 1] = at.aC.getY(i); hep.C[i * 4 + 2] = at.aC.getZ(i); hep.C[i * 4 + 3] = at.aC.getW(i); hep.M[i * 4] = at.aM.getX(i); hep.M[i * 4 + 1] = at.aM.getY(i); hep.M[i * 4 + 2] = at.aM.getZ(i); hep.M[i * 4 + 3] = at.aM.getW(i); hep.U[i * 2] = at.aU.getX(i); hep.U[i * 2 + 1] = at.aU.getY(i); }
  return T6.map(I0 => {
    let p = sikistir(hep, I0); const n = p.P.length / 3, P = p.P;
    // sadeleştir (kesik kenarlar ve dikişler yerinde kalır)
    if (oran < .98) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.P, 3)); g.setAttribute('normal', new T.BufferAttribute(p.N, 3)); g.setAttribute('aC', new T.BufferAttribute(p.C, 4)); g.setAttribute('aM', new T.BufferAttribute(p.M, 4)); g.setIndex(new T.BufferAttribute(p.I, 1)); p = sikistir(p, sade(g, oran)); }
    // açık kenar halkaları: konuma göre kaynaştırılmış köşelerle bul, ortasına bir köşe koyup yelpazeyle kapat
    const kn = new Map(), kim = new Int32Array(p.P.length / 3); for (let i = 0; i < kim.length; i++) { const k = p.P[i * 3].toFixed(4) + ',' + p.P[i * 3 + 1].toFixed(4) + ',' + p.P[i * 3 + 2].toFixed(4); let c = kn.get(k); if (c === undefined) kn.set(k, c = i); kim[i] = c; }
    const E = new Map(), I = p.I, nn = kim.length; for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = kim[I[t + k]], b = kim[I[t + (k + 1) % 3]]; E.set(a * nn + b, 1); }
    const sonra = new Map(); for (const y of E.keys()) { const a = Math.floor(y / nn), b = y % nn; if (!E.has(b * nn + a)) sonra.set(a, b); }
    const eP = [], eN = [], eC = [], eM = [], eU = [], eI = [], gor = new Set(); let ek = nn;
    for (const a0 of sonra.keys()) { if (gor.has(a0)) continue; const hl = []; let a = a0, g = 0; while (a !== undefined && !gor.has(a) && g++ < 4000) { gor.add(a); hl.push(a); a = sonra.get(a); } if (hl.length < 3 || a !== a0) continue;
      let cx = 0, cy = 0, cz = 0; for (const v of hl) { cx += p.P[v * 3]; cy += p.P[v * 3 + 1]; cz += p.P[v * 3 + 2]; } cx /= hl.length; cy /= hl.length; cz /= hl.length; let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < hl.length; i++) { const u = hl[i], w = hl[(i + 1) % hl.length], ax = p.P[w * 3] - cx, ay = p.P[w * 3 + 1] - cy, az = p.P[w * 3 + 2] - cz, bx = p.P[u * 3] - cx, by = p.P[u * 3 + 1] - cy, bz = p.P[u * 3 + 2] - cz; nx += ay * bz - az * by; ny += az * bx - ax * bz; nz += ax * by - ay * bx; } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const kos = (x, y, z, ao, em) => { eP.push(x, y, z); eN.push(nx, ny, nz); eC.push(.30, .26, .24, ao); eM.push(1, .5, em, 2 / 15); eU.push(0, 0); return ek++; }, c0 = kos(cx - nx * .12, cy - ny * .12, cz - nz * .12, .35, .10), j0 = ek; for (const v of hl) kos(p.P[v * 3], p.P[v * 3 + 1], p.P[v * 3 + 2], .8, 0);
      for (let i = 0; i < hl.length; i++) eI.push(c0, j0 + (i + 1) % hl.length, j0 + i); }
    const bir = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }, I2 = new Uint32Array(I.length + eI.length); I2.set(I); I2.set(eI, I.length);
    return { P: bir(p.P, eP), N: bir(p.N, eN), C: bir(p.C, eC), M: bir(p.M, eM), U: bir(p.U, eU), I: I2, ana: I.length };
  });
}
