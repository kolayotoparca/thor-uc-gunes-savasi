// Loki'nin paltosu, pelerini ve saçı: modelde kumaş kemiği yok, hareket köşe gölgelendiricisinde yordamsal verilir (yalnız Loki'nin malzemesi;
// uniform'lar sıfırken ağ olduğu gibi kalır, öbür dostlar etkilenmez). Kök (bel, omuz) sabit, uçlar en çok oynar; etek dışa açılır, pelerin omuzdan geriye savrulur.
// kumasKur(mat, geo): Ally kurulurken (allies.js). kumasAdim(a, dt, [açılma, savrulma, dalga]): her kare (seidr.js); yaylı geçiş, ani sıçrama yok.
import * as T from 'three';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
// aK: (ağırlık 0..1, tür: 1 etek, 2 pelerin, 3 saç). Ölçüler kalça yüksekliğine (1) göre; renk ve kemik ağırlığından seçilir
function kumasOz(g, B) {
  if (g.attributes.aK) return g.userData.km; const at = g.attributes, P = at.position, Cc = at.aC, M = at.aM, SI = at.skinIndex, SW = at.skinWeight, n = P.count, K = new Float32Array(n * 2), pr = new Uint8Array(n), rk = new Int32Array(n);
  for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = SW.getComponent(i, k); if (x > w) { w = x; b = SI.getComponent(i, k); } } pr[i] = b; rk[i] = Math.round(Cc.getX(i) * 255) << 16 | Math.round(Cc.getY(i) * 255) << 8 | Math.round(Cc.getZ(i) * 255); }
  const cok = f => { let r = 0, g2 = 0, b = 0, k = 0; for (let i = 0; i < n; i++) if (f(i)) { r += rk[i] >> 16; g2 += rk[i] >> 8 & 255; b += rk[i] & 255; k++; } return k ? [r / k, g2 / k, b / k] : [-999, 0, 0]; }, yk = (i, c, t = 22) => Math.abs((rk[i] >> 16) - c[0]) < t && Math.abs((rk[i] >> 8 & 255) - c[1]) < t && Math.abs((rk[i] & 255) - c[2]) < t, govde = i => pr[i] < 3, kaba = (i, v) => Math.abs(M.getY(i) - v) < .06;
  const hy = B?.[4]?.[2]?.[1] ?? 1.55, km = { py: 1.45, pz: -.11, ky: .93, hy: hy + .09, hz: -.07, n: [0, 0, 0] };
  // pelerin: sırtın gerisinde, gövdeye bağlı tek renk parça
  const cP = cok(i => govde(i) && P.getZ(i) < -.095 && kaba(i, .8) && P.getY(i) > .05); let y1 = -1e9, y0 = 1e9; const pel = i => yk(i, cP) && kaba(i, .8) && P.getZ(i) < -.08 && govde(i);
  for (let i = 0; i < n; i++) if (pel(i)) { const y = P.getY(i); if (y > y1) y1 = y; if (y < y0) y0 = y; }
  if (y1 > y0) { let sz = 0, sn = 0; for (let i = 0; i < n; i++) if (pel(i)) { const y = P.getY(i); if (y > y1 - .07) { sz += P.getZ(i); sn++; } K[i * 2] = cl((y1 - .03 - y) / (y1 - y0)) ** .9; K[i * 2 + 1] = 2; km.n[1]++; } km.py = y1 - .03; km.pz = sn ? sz / sn : -.11; }
  // etek: kemerin altında, kalçaya bağlı palto kumaşı
  const cK = cok(i => pr[i] === 0 && !K[i * 2 + 1] && kaba(i, .7) && P.getY(i) > .45 && P.getY(i) < .88 && Math.hypot(P.getX(i), P.getZ(i)) > .13);
  for (let i = 0; i < n; i++) if (yk(i, cK) && kaba(i, .7) && !K[i * 2 + 1] && P.getY(i) < km.ky && (pr[i] === 0 || pr[i] === 9 || pr[i] === 17)) { K[i * 2] = cl((km.ky - P.getY(i)) / .45); K[i * 2 + 1] = 1; km.n[0]++; }
  // saç: başın arkasından sarkan tutamlar
  const cS = cok(i => pr[i] === 4 && P.getZ(i) < -.07 && P.getY(i) < hy + .06 && P.getY(i) > hy - .12);
  for (let i = 0; i < n; i++) if (yk(i, cS, 30) && pr[i] === 4 && P.getZ(i) < -.03 && P.getY(i) < km.hy) { K[i * 2] = cl((km.hy - P.getY(i)) / .2) * cl((-P.getZ(i) - .03) / .07); K[i * 2 + 1] = 3; km.n[2]++; }
  // kumaşın üstündeki süsler (sırma, toka) en yakın kumaş köşesiyle birlikte oynar
  { const h = .024, G2 = new Map(), an = (x, y, z) => (Math.floor(x / h) * 73856093 ^ Math.floor(y / h) * 19349663 ^ Math.floor(z / h) * 83492791) | 0; for (let i = 0; i < n; i++) { const t = K[i * 2 + 1]; if (t !== 1 && t !== 2) continue; const k = an(P.getX(i), P.getY(i), P.getZ(i)); let L = G2.get(k); if (!L) G2.set(k, L = []); L.push(i); }
    for (let i = 0; i < n; i++) { if (K[i * 2 + 1] || !govde(i) || P.getY(i) > km.py + .05) continue; const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let en = -1, ed = h * h;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const L = G2.get(an(x + a * h, y + b * h, z + c * h)); if (L) for (const j of L) { const d = (P.getX(j) - x) ** 2 + (P.getY(j) - y) ** 2 + (P.getZ(j) - z) ** 2; if (d < ed) { ed = d; en = j; } } }
      if (en >= 0) { K[i * 2] = -K[en * 2] - 1e-4; K[i * 2 + 1] = -K[en * 2 + 1]; } }
    for (let i = 0; i < n * 2; i++) if (K[i] < 0) K[i] = -K[i]; }
  g.setAttribute('aK', new T.BufferAttribute(K, 2)); return g.userData.km = km;
}
const BILDIRIM = 'attribute vec2 aK;uniform vec4 uKm,uKp;uniform float uKf;\n', HAREKET = `
  if(aK.x>0.){float w=aK.x,kt=uKf;
    if(aK.y<1.5){vec2 rd=normalize(transformed.xz+1e-5);float L=max(0.,uKp.z-transformed.y),bk=max(0.,-rd.y);
      float ph=max(-.06,w*(uKm.x*.40+uKm.y*(.50*bk-.05)+uKm.z*.075*sin(atan(rd.x,rd.y)*3.+transformed.y*9.-kt*6.)));transformed.xz+=rd*sin(ph)*L;transformed.y+=(1.-cos(ph))*L;}
    else if(aK.y<2.5){vec2 d=transformed.yz-uKp.xy;float al=max(-.03,w*sqrt(w)*(uKm.y*.62+uKm.x*.10)+w*uKm.z*.16*sin(w*6.5-kt*6.+transformed.x*4.)),c=cos(al),s=sin(al);   // uca doğru artan açı: omuzda yatık, etekte savruk
      transformed.yz=uKp.xy+vec2(d.x*c-d.y*s,d.x*s+d.y*c);transformed.x*=1.+w*(uKm.x*.18+uKm.z*.035*sin(w*9.-kt*7.));}
    else{vec2 d=transformed.yz-vec2(uKp.w,-.07);float al=w*(uKm.y*.20+uKm.z*.04*sin(kt*7.+transformed.x*20.)),c=cos(al),s=sin(al);transformed.yz=vec2(uKp.w,-.07)+vec2(d.x*c-d.y*s,d.x*s+d.y*c);}}`;
export function kumasKur(m, g, B) {
  const km = kumasOz(g, B); if (g.userData.lod && g.userData.lod !== g) kumasOz(g.userData.lod, B); const u = m.userData.u, f = m.onBeforeCompile, ky = m.customProgramCacheKey();
  u.uKm = { value: new T.Vector4() }; u.uKf = { value: 0 }; u.uKp = { value: new T.Vector4(km.py, km.pz, km.ky, km.hy) };
  m.onBeforeCompile = s => { f(s); s.uniforms.uKm = u.uKm; s.uniforms.uKf = u.uKf; s.uniforms.uKp = u.uKp; const A = '#include <skinning_vertex>'; if (!s.vertexShader.includes(A)) return; s.vertexShader = BILDIRIM + s.vertexShader.replace(A, HAREKET + '\n' + A); };
  m.customProgramCacheKey = () => ky + 'Km'; return m;
}
// yaylı geçiş: hedef (açılma, savrulma, dalga) birden değişse de kumaş taşarak oturur
export function kumasAdim(a, dt, h0, h1, h2) {
  const u = a.mat?.userData.u; if (!u?.uKm) return; const s = a._km || (a._km = { x: [0, 0, 0], v: [0, 0, 0] }), H = [h0, h1, h2], n = Math.min(4, Math.max(1, Math.ceil(dt / .012))), h = Math.min(dt, .05) / n;
  for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) { s.v[i] += (72 * (H[i] - s.x[i]) - 9.5 * s.v[i]) * h; s.x[i] += s.v[i] * h; }
  u.uKm.value.set(s.x[0], s.x[1], Math.max(0, s.x[2]), 0); u.uKf.value += dt * (1 + 1.2 * Math.max(0, s.x[2]));
}
