// SENTINEL ÜRETİM MERKEZİ — Boşluk Boyutu (harita 11, notlar/TASARIM.md §1). Bütün örgü çalışırken üretilir.
// Yürünen her yer y = 0'daki güvertelerdir (zemin gereci, düzlem yansıması); güvertelerin dışı gerçek boşluktur. Kenar boyunca alçak
// engeller (h 1.2: yürüyen geçemez, kamera ve uçan takılmaz, boşluğa inen geri itilir), 5 m açıkta yüksek engeller durur.
// Kırık köprünün ağzında yalnız alçak engel vardır: yürüyerek geçilmez, uçarak geçilir.
import * as T from 'three'; import { uber } from './materials.js'; import { Orgu, rast } from './fabrikaOrgu.js'; import { isikMat, huzmeMat, boslukMat, gecitMat } from './fabrikaIsik.js'; import { donat, RAY, ASKI, ADIM } from './fabrikaParca.js'; import { govdeParcalari, kaba } from './fabrikaGovde.js';
const { PI, sin, cos, sqrt, hypot, max, min, abs, floor, ceil, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const DEF = { fabrika: { name: 'Sentinel Üretim Merkezi', R: 150, sunDir: [-.30, .40, .87], sunC: [.70, .80, 1], sunI: 2.6, zen: [.004, .005, .012], hor: [.016, .019, .042], sunG: [.20, .22, .42], cs: [.20, .24, .46], ca: [.006, .008, .018], amb: [.14, .16, .22], fogC: [.012, .016, .032], fogS: [.10, .14, .26], fog: [.0030, .03], cov: .42, den: .8, eye: 3600, envK: 3.4, expM: 1.3,
  ground: { kind: 'fabrika', a: [.012, .013, .016], b: [.060, .066, .076], em: [1.3, .34, .065], wet: .85, tile: 16, env: 1, edge: 1e4, zm: [0, 0, .25, 0], zc: [.03, .03, .035] }, lift: [.002, .003, .008], gain: [1.02, 1.0, 1.03], sat: 1.1, pat: [.30, 1.9, 1.5], refl: 1, rain: 0, stars: .9, snd: 'void', sis: [.34, .30, .26] } };
// güverte sacı: 4 m'lik levhalar; baklava desenli, düz ve altından kor sızan ızgaralı türler
export const ZEMIN = { fabrika: `vec4 F(vec2 u){vec2 p=u*4.,ci=mod(floor(p),4.),f=fract(p),e=abs(f-.5);float tip=h21(ci+2.3),r1=h21(ci+7.1),d=max(e.x,e.y),derz=smoothstep(.482,.494,d),n=tf(u,8.,5),n2=tf(u+.37,32.,3),h=1.3,em=0.,ton=.42+.34*(r1-.5)+.24*(n-.5),ust=0.;
  vec2 e2=abs(fract(p*2.)-.5);float ic=smoothstep(.472,.490,max(e2.x,e2.y))*(1.-derz),civ=smoothstep(.020,.010,length(e-.44));
  if(tip<.60){vec2 q=u*128.,qi=floor(q),l=fract(q)-.5;l=mod(qi.x+qi.y,2.)>.5?vec2(l.x+l.y,l.x-l.y):vec2(l.x-l.y,l.x+l.y);float bk=smoothstep(.30,.15,length(l*vec2(.62,2.3)))*smoothstep(.44,.41,d);h+=bk*.55;ton+=bk*.12;ust=bk;}
  else if(tip<.86){h+=smoothstep(.02,0.,abs(f.x-.5))*.35+(n2-.5)*.2;ton-=.05;}
  else{float cer=smoothstep(.41,.38,d),ac=smoothstep(.24,.16,abs(fract(f.y*14.)-.5))*cer*(1.-smoothstep(.05,.03,abs(fract(f.x*4.)-.5)));h-=ac*1.1;em=ac*(.30+.70*n);ton-=.14*cer;ust=1.-ac;}
  h+=civ*.5-derz*.9-ic*.3+(n-.5)*.22;ton-=.22*derz;float wet=clamp(.92-.5*ust+.3*derz-.25*smoothstep(.55,.75,n2),0.,1.);return vec4(h*.04,wet,clamp(ton,0.,1.),em);}` };

// ---------------------------------------------------------------- yerleşim (x doğu-batı, z kuzey; her şey y = 0'da yürünür)
const dik = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const daire = (cx, cz, r, n = 40) => [...Array(n)].map((_, i) => [cx + cos(i / n * 2 * PI) * r, cz + sin(i / n * 2 * PI) * r]);
const serit = (ax, az, bx, bz, w) => { const dx = bx - ax, dz = bz - az, l = hypot(dx, dz), nx = -dz / l * w / 2, nz = dx / l * w / 2; return [[ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz], [ax + nx, az + nz]]; };
const icte = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const YER = {
  varis: [0, -112], hat: [[-40, -62], [40, -40], [0, -12]], cekirdek: [[-72, 30], [72, 30], [0, 56]], kopru: [[0, 79], [0, 98]], komuta: [0, 120], holo: [0, 132], yan4: [-112, -18], kesif: [[-71, -66], [69, -1], [17.6, 138.4]],
  // üretim hatları: a girişi (gövde dökümhanesi), b çıkışı; bak gövdelerin baktığı yön
  hatlar: [{ a: [-10, -84], b: [-69.5, -84], bak: 0 }, { a: [62, -70], b: [62, -10.5], bak: -PI / 2 }, { a: [-29.75, 12], b: [29.75, 12], bak: PI, bos: [23.75, 35.75] }],
  kuyu: [dik(-12, -70, 16, -52), dik(-44, -34, -24, -14), dik(26, -14, 44, 2)],
  kanal: [dik(16.7, -61.7, 56, -60.3), dik(-10.7, -77.4, -9.3, -70.7), dik(7.3, -51.3, 8.7, 4)]
};
const ANA = [[-66, -100], [40, -100], [76, -80], [76, -4], [48, 26], [-48, 26], [-60, 12], [-60, -40], [-80, -52], [-80, -92]];
const PARCA = [[-101, -22], [-104, -11], [-112, -6.5], [-121, -9], [-125, -17], [-122.5, -27], [-114, -30.5], [-105, -28]];
// güverteler: p çevre, d delikler (kuyu: korkuluklu boşluk, kanal: ızgarayla örtülü, yürünür)
const GUVERTE = [
  { ad: 'ana', p: ANA, d: YER.kuyu, kn: YER.kanal }, { ad: 'rihtim', p: dik(-24, -136, 24, -99) },
  { ad: 'cekW', p: daire(-72, 30, 22) }, { ad: 'cekE', p: daire(72, 30, 22) }, { ad: 'cekN', p: daire(0, 56, 21) },
  { ad: 'gW', p: serit(-57, 4, -67, 17, 10) }, { ad: 'gN', p: dik(-5, 25, 5, 37) }, { ad: 'gWN', p: serit(-54, 36.5, -17, 49.8, 5) }, { ad: 'gEN', p: serit(54, 36.5, 17, 49.8, 5) },
  { ad: 'kopruG', p: dik(-3.5, 75, 3.5, 84.5) }, { ad: 'kopruK', p: dik(-3.5, 92.5, 3.5, 100) }, { ad: 'komuta', p: daire(0, 124, 26, 48) },
  { ad: 'iskele4', p: serit(-78, -58, -103.6, -24.2, 3) }, { ad: 'parca', p: PARCA }
];
const KORIDOR = [dik(-3.5, 84.5, 3.5, 92.5)]; // kırık açıklık: boşluk ama uçuşa açık
const ustunde = (x, z) => { for (const g of GUVERTE) if (icte(g.p, x, z)) { let dl = false; for (const d of g.d || []) if (icte(d, x, z)) { dl = true; break; } if (!dl) return true; } return false; };
const icinde = (x, z) => ustunde(x, z) || KORIDOR.some(k => icte(k, x, z));
const KENAR = []; for (const g of GUVERTE) for (const [P, t] of [[g.p, 0], ...(g.d || []).map(d => [d, 1])]) for (let i = 0; i < P.length; i++) KENAR.push([P[i][0], P[i][1], P[(i + 1) % P.length][0], P[(i + 1) % P.length][1], t, g.ad]);
const ISK4 = GUVERTE.find(g => g.ad === 'iskele4').p; // parçaya giden iskele: ağızları korkuluk döngüsünde açılır
for (const P of KORIDOR) for (let i = 0; i < P.length; i++) KENAR.push([P[i][0], P[i][1], P[(i + 1) % P.length][0], P[(i + 1) % P.length][1], 2]);
// boşluktaki bir noktanın en yakın güverteye uzaklığı
const uzak = (x, z) => { let m = 1e9; for (const [ax, az, bx, bz] of KENAR) { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = hypot(x - ax - dx * t, z - az - dz * t); if (d < m) m = d; } return m; };

export function kur(W, grup, kayit, def) {
  const e = W.e, R = rast(1107), kal = { dusuk: 0, orta: 1, yuksek: 2 }[e.qk] ?? 3, cols = kayit.cols, uG = new Float32Array(16).fill(1);
  const N = { varis: V(YER.varis[0], 0, YER.varis[1]), hat: YER.hat.map(p => V(p[0], 0, p[1])), cekirdek: YER.cekirdek.map(p => V(p[0], 0, p[1])), kopru: YER.kopru.map(p => V(p[0], 0, p[1])), komuta: V(YER.komuta[0], 0, YER.komuta[1]), holo: V(YER.holo[0], 0, YER.holo[1]), yan4: V(YER.yan4[0], 0, YER.yan4[1]), kesif: YER.kesif.map(p => V(p[0], 0, p[1])) };
  // ---- zemin: dünyanın düz dairesi yerine güvertelerin kendi biçimi (aynı zemin gereci: yansıma, çıkartma, ıslaklık çalışır)
  { const P = [], I = []; for (const g of GUVERTE) { const dl = [...(g.d || []), ...(g.kn || [])], hep = [g.p, ...dl].flat(), tr = T.ShapeUtils.triangulateShape(g.p.map(p => new T.Vector2(p[0], p[1])), dl.map(d => d.map(p => new T.Vector2(p[0], p[1])))), i0 = P.length / 3; for (const p of hep) P.push(p[0], 0, p[1]);
      for (const f of tr) { const a = hep[f[0]], b = hep[f[1]], c = hep[f[2]], ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); ny >= 0 ? I.push(i0 + f[0], i0 + f[1], i0 + f[2]) : I.push(i0 + f[0], i0 + f[2], i0 + f[1]); } }
    const zg = new T.BufferGeometry(), n = P.length / 3; zg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); zg.setAttribute('normal', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => i % 3 === 1 ? 1 : 0), 3)); zg.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2)); zg.setIndex(I); zg.computeBoundingSphere();
    const yer = grup.children.find(c => c.isMesh && c.material === kayit.gm); if (yer) { yer.geometry.dispose(); yer.geometry = zg; } }
  // ---- kurucular: 80 m'lik bölgeler (kırpma için), ışık ve hüzme örgüleri, uzak arka plan
  const BOL = new Map(), bolge = (x, z) => { const k = floor((x + 240) / 80) + 16 * floor((z + 240) / 80); let o = BOL.get(k); if (!o) { BOL.set(k, o = new Orgu(1)); o.mk = .4; o.pm = .7; o.A = o.h.A = .9; o.kim = o.h.kim = { 2: 14, 13: 14, 4: 14 }; } o.yer(); return o; };
  const L = new Orgu(0), H = new Orgu(0), UZ = new Orgu(0); H.boy = 1; H.g0 = 1; UZ.A = .9; UZ.mk = .5; UZ.kim = { 4: 14, 13: 14 };
  const C = { celik: [.105, .112, .128], koyu: [.048, .052, .062], acik: [.20, .21, .23], sari: [.48, .31, .04], kizil: [.34, .05, .035], pas: [.17, .095, .06], turuncu: [.42, .15, .035] };
  const ISI = { kor: [1, .36, .08], sicak: [1, .62, .30], beyaz: [.75, .86, 1], kizil: [1, .06, .03], enerji: [.18, 1, .78], mor: [.55, .25, 1] };
  // ---- kenarlar: korkuluk, eşik, ışık şeridi, etek; boşluk engelleri
  const engel = (x, z, r, h = 60, g = 'bosluk') => cols.push({ x, z, r, h, g }); let ek = 0;
  for (const [ax, az, bx, bz, tip, ad] of KENAR) {
    const len = hypot(bx - ax, bz - az), np = max(1, ceil(len / 3.9)), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let i = 0; i < np; i++) {
      const t0 = i / np * len, t1 = (i + 1) / np * len, mx = ax + dx * (t0 + t1) / 2, mz = az + dz * (t0 + t1) / 2; let s = 0; for (const q of [1, -1]) if (!icinde(mx - dz * q * .5, mz + dx * q * .5) && icinde(mx + dz * q * .5, mz - dx * q * .5)) s = q; if (!s) continue;
      const nx = -dz * s, nz = dx * s; // boşluğa bakan yön
      // geçit ağzı: karar panelin orta noktasına göre verildiği için 3 m'lik iskelenin (iskele4) parçadaki ağzını iki komşu panel bütünüyle kapatıyordu.
      // Panelin, dışı iskeleye (iskelenin kendi kenarında: bir güverteye) açılan en az 1 m'lik kesimi korkuluksuz ve engelsiz kalır; kalan parçalar ayrı ayrı örülür.
      // Yalnız bu iskelenin iki ağzını etkiler: öbür bütün paneller PR = [[t0, t1]] ile eskisi gibi örülür.
      const agiz = ad === 'iskele4' ? icinde : (x, z) => icte(ISK4, x, z), PR = []; { let pa = t0, ob = -1; const n = ceil((t1 - t0) / .1);
        for (let k = 0; k <= n; k++) { const tt = t0 + (t1 - t0) * k / n, ac = agiz(ax + dx * tt + nx * .15, az + dz * tt + nz * .15); if (ac && ob < 0) ob = tt; if (ob >= 0 && (!ac || k === n)) { const oe = ac ? t1 : tt; if (oe - ob >= 1) { if (ob - pa > .3) PR.push([pa, ob]); pa = oe; } ob = -1; } }
        if (t1 - pa > .3) PR.push([pa, t1]); }
      const dst = !tip && (ek++) % 3 === 0; // her üç panelde bir destek ve ışık (sayaç panel başına bir kez artar)
      for (const [u0, u1] of PR) {
      for (let t = u0 + min(.6, (u1 - u0) / 2); t < u1 + .01;) { const px = ax + dx * t, pz = az + dz * t; let k = 0; for (const [r, ad] of [[4.85, 3.2], [3, 2.6], [2.2, 2], [1.5, 1.5], [1, 1.1], [.6, .7]]) { const cx = px + nx * (r - .35), cz = pz + nz * (r - .35); if (uzak(cx, cz) >= r - .5 || r < .7) { engel(cx, cz, r, 1.2, 'korkuluk'); k = ad; break; } } t += k; }
      if (tip === 2) continue;
      const o = bolge(mx, mz), p0 = [ax + dx * u0, az + dz * u0], p1 = [ax + dx * u1, az + dz * u1], ic = (p, d, y) => [p[0] - nx * d, y, p[1] - nz * d];
      o.mat(C.sari, .55, .3, 14).kiris(ic(p0, .16, .11), ic(p1, .16, .11), .30, .22); o.mat(C.koyu, .5, 1, 13); o.kiris(ic(p0, .12, 1.12), ic(p1, .12, 1.12), .07, .07).kiris(ic(p0, .12, .62), ic(p1, .12, .62), .05, .05).kiris(ic(p0, .12, .22), ic(p0, .12, 1.12), .08, .08); if (u1 < t1 - .01) o.kiris(ic(p1, .12, .22), ic(p1, .12, 1.12), .08, .08); // ağızda biten parçanın uç dikmesi
      o.mat(C.koyu, .7, 1, 2).yuz([[p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p1[0], -1.7, p1[1]], [p0[0], -1.7, p0[1]]], [nx, 0, nz]).yuz([[p0[0], -1.7, p0[1]], [p1[0], -1.7, p1[1]], [p1[0] - nx * 1.2, -2.6, p1[1] - nz * 1.2], [p0[0] - nx * 1.2, -2.6, p0[1] - nz * 1.2]], [nx, -1, nz]);
      L.isik(ISI.kor, 1.5, 0).yuz([ic(p0, .32, .10), ic(p1, .32, .10), ic(p1, .32, .17), ic(p0, .32, .17)], [-nx, 0, -nz]);
      if (!tip) { o.mat(C.pas, .5, 1, 2).boru([[p0[0] + nx * .32, -1.15, p0[1] + nz * .32], [p1[0] + nx * .32, -1.15, p1[1] + nz * .32]], .2, 5); if (dst && u0 === PR[0][0]) { o.mat(C.koyu, .7, 1, 2).kiris([p0[0] - nx * .4, -2.4, p0[1] - nz * .4], [p0[0] - nx * 4.2, -9.5, p0[1] - nz * 4.2], .5, 1.3).kiris([p0[0] + nx * .5, -.2, p0[1] + nz * .5], [p0[0] + nx * .5, -3.6, p0[1] + nz * .5], .3, .3); L.isik(ek % 2 ? ISI.kizil : ISI.beyaz, 5, 0, ek % 2 ? 1 : 0, ek * .37).kutu(p0[0] + nx * .5, -3.7, p0[1] + nz * .5, .16, .16, .16); } }
      }
    }
  }
  engel(0, 88.5, 5.5, 1.2, 'acik'); // kırık açıklık: yürüyen geçemez, uçan geçer
  // boşluğun içi: iri engellerle doldurulur (doğma yeri aramaları boşluğa nokta vermesin)
  { const A = []; for (let x = -154; x <= 154; x += 7) for (let z = -154; z <= 154; z += 7) if (hypot(x, z) < 157 && !icinde(x, z)) { const d = uzak(x, z); if (d > 8) A.push([x, z, d]); } A.sort((a, b) => b[2] - a[2]); const D = [];
    for (const [x, z, d] of A) { if (D.some(c => hypot(x - c[0], z - c[1]) < c[2] * .8)) continue; const r = min(d - 5, 22); D.push([x, z, r]); engel(x, z, r); } }

  // ---- donatı
  const Y = donat({ bolge, L, H, UZ, C, ISI, R, engel, YER, kal }), fxs = W.fx, own = [];
  const mat = uber(e, { scale: 1.1, nk: .3, em: 6, pat: def.pat, patE: 2.2, occ: .85, fill: [.30, .34, .44], rim: [.012, .016, .026] });
  for (const o of BOL.values()) { if (!o.k) continue; const m = new T.Mesh(o.geo(), mat); m.castShadow = m.receiveShadow = true; grup.add(m); }
  { const m = new T.Mesh(UZ.geo(), uber(e, { scale: .12, nk: .5, em: 7, fill: [.22, .26, .36], rim: [.02, .03, .05] })); m.userData.noRefl = true; m.frustumCulled = false; grup.add(m); }
  const lm = new T.Mesh(L.geo(), isikMat(e, uG)); lm.frustumCulled = false; grup.add(lm);
  const hm = new T.Mesh(H.geo(), huzmeMat(e, uG)); hm.frustumCulled = false; hm.renderOrder = 4; hm.userData.noRefl = true; grup.add(hm);
  const gok = new T.Mesh(new T.SphereGeometry(2000, 48, 24), boslukMat(e, def.sunDir)); gok.renderOrder = -8; gok.frustumCulled = false; grup.add(gok);
  const gm = gecitMat(e), gecit = new T.Mesh(new T.CircleGeometry(Y.kapi.r, 48), gm); gecit.position.set(...Y.kapi.p); gecit.rotation.y = PI / 2; grup.add(gecit);

  // ---- Sentinel gövdeleri: aşama aşama (yalnız gövde, +bacak, +kol, tam), askılı; raflardaki kollar, bacaklar, banttaki başlar, uzak sıralar
  const prc = govdeParcalari(W.A, [.2, .3, .42, .6][kal]), PIV = RAY - ASKI;
  const aski = o => { o.yer(); o.mat(C.celik, .5, 1, 13).kiris([-2.6, 7.8, -.1], [2.6, 7.8, -.1], .3, .36); for (const s of [-1, 1]) o.kiris([s * 2.35, 7.75, -.1], [s * 2.35, 6.6, -.1], .22, .3).kutu(s * 2.35, 6.5, -.1, 1.0, .3, 1.4, 1); o.kiris([0, 7.9, -.1], [0, PIV - .5, -.1], .22, .22); o.mat(C.sari, .5, .4, 14).kutu(0, PIV - .15, -.1, 1.7, .7, 1.6, 1); o.mat(C.koyu, .5, 1, 13); for (const s of [-1, 1]) o.sil2([-.6, PIV + .25, -.1 + s * .55], [.6, PIV + .25, -.1 + s * .55], .22, .22, 8, 3); };
  const orgu = (ids, ek) => { const o = new Orgu(0); for (const k of ids) { const p = prc[k]; o.ham(p.P, p.N, p.C, p.M, p.U, ids.length > 5 ? p.I.subarray(0, p.ana) : p.I); } if (ek) ek(o); return o; };
  const geoK = (o, h) => { const g = o.geo(); if (h) { const k = kaba({ P: o.P.subarray(0, o.n * 3), N: o.N.subarray(0, o.n * 3), C: o.Cc.subarray(0, o.n * 4), M: o.Mm.subarray(0, o.n * 4), U: o.Uu.subarray(0, o.n * 2), I: o.I.subarray(0, o.k) }, h), q = new Orgu(0); q.ham(k.P, k.N, k.C, k.M, k.U, k.I); g.userData.hafif = q.geo(); } return g; };
  const gmat = (em, isi, pe = .3) => { const m = uber(e, { scale: .35, em, patE: pe, pat: [2.2, .42, .08], rim: [.04, .05, .07], fill: [.32, .32, .36], occ: .85, htC: [3.4, .7, .14] }); m.userData.u.uHeat.value = isi; return m; };
  const inst = (g, m, n, golge = 1, yans = 1) => { const im = new T.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = !!golge; im.receiveShadow = true; if (!yans) im.userData.noRefl = true; const o = new T.Object3D(); o.position.set(0, -9e3, 0); o.updateMatrix(); for (let i = 0; i < n; i++) im.setMatrixAt(i, o.matrix); grup.add(im); return im; };
  const ASAMA = [0, 0, 1, 1, 2, 2, 3], GV = [[[0], .55, 6], [[0, 4, 5], .2, 6], [[0, 4, 5, 2, 3], 0, 6], [[0, 1, 2, 3, 4, 5], 0, 3]].map(([ids, isi, n], k) => inst(geoK(orgu(ids, aski), .34), gmat(k === 3 ? 5 : .25, isi, k === 3 ? 1.3 : .3), n));
  const ort = (p, ust) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.P.length; i += 3) { x0 = min(x0, p.P[i]); x1 = max(x1, p.P[i]); y0 = min(y0, p.P[i + 1]); y1 = max(y1, p.P[i + 1]); z0 = min(z0, p.P[i + 2]); z1 = max(z1, p.P[i + 2]); } let sx = 0, sz = 0, n = 0; for (let i = 0; i < p.P.length; i += 3) if (ust ? p.P[i + 1] > y1 - .7 : p.P[i + 1] < y0 + .7) { sx += p.P[i]; sz += p.P[i + 2]; n++; } return [sx / n, ust ? y1 : y0, sz / n, (x0 + x1) / 2, (z0 + z1) / 2]; };
  const tekG = (k, ust, h) => { const p = prc[k], c = ort(p, ust), o = new Orgu(0); o.yer(-(ust === 2 ? c[3] : c[0]), -c[1], -(ust === 2 ? c[4] : c[2])); o.ham(p.P, p.N, p.C, p.M, p.U, p.I); return geoK(o, h); };
  const soguk = gmat(.25, 0), kolM = inst(tekG(2, 1, .4), soguk, Y.kolAski.length, 1, 0), bacM = inst(tekG(4, 0, .4), soguk, Y.bacakAski.length, 1, 0), basM = inst(tekG(1, 2 * 0, .4), soguk, Y.kafa.length, 0, 0);
  const o3 = new T.Object3D(), koy = (im, i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz, 'YXZ'); o3.scale.setScalar(s); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); };
  Y.kolAski.forEach((k, i) => koy(kolM, i, k.p[0], k.p[1], k.p[2], k.ry)); Y.bacakAski.forEach((k, i) => koy(bacM, i, k.p[0], k.p[1], k.p[2], k.ry));
  { const sr = Y.sira.filter((q, i) => !q.uzak || kal > 0 || i % 2 === 0), o = orgu([0, 1, 2, 3, 4, 5]), k = kaba({ P: o.P.subarray(0, o.n * 3), N: o.N.subarray(0, o.n * 3), C: o.Cc.subarray(0, o.n * 4), M: o.Mm.subarray(0, o.n * 4), U: o.Uu.subarray(0, o.n * 2), I: o.I.subarray(0, o.k) }, [.5, .42, .34, .28][kal]), q = new Orgu(0); q.ham(k.P, k.N, k.C, k.M, k.U, k.I); const im = inst(q.geo(), gmat(7, 0, 1.5), sr.length, 0, 0); im.receiveShadow = false; sr.forEach((s, i) => koy(im, i, s.p[0], s.p[1], s.p[2], s.ry, s.s)); }

  // ---- hareketli makine parçaları: tek birim kiriş (sekizgen kesit), örnek matrisleriyle
  const KP = 6, nKol = Y.kol.length, iPres = nKol * KP, iKafes = iPres + Y.pres.length, nHar = iKafes + Y.kafes.length * 3;
  const hr = (() => { const o = new Orgu(0); o.mat([.72, .72, .72], .5, .9, 13).prizma([[.5, .28], [.28, .5], [-.28, .5], [-.5, .28], [-.5, -.28], [-.28, -.5], [.28, -.5], [.5, -.28]], 0, 1, 1, 1); return inst(o.geo(), uber(e, { scale: .9, nk: .6, em: 6, occ: .85, fill: [.30, .34, .44] }), nHar); })(), HA = hr.instanceMatrix.array, renk = new T.Color();
  const yaz = (i, px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) => { const o = i * 16; HA[o] = ax; HA[o + 1] = ay; HA[o + 2] = az; HA[o + 3] = 0; HA[o + 4] = bx; HA[o + 5] = by; HA[o + 6] = bz; HA[o + 7] = 0; HA[o + 8] = cx; HA[o + 9] = cy; HA[o + 10] = cz; HA[o + 11] = 0; HA[o + 12] = px; HA[o + 13] = py; HA[o + 14] = pz; HA[o + 15] = 1; };
  // u yönünde uzanan kiriş: r yatay sağ yön (birim), en ve kalınlık
  const kirisYaz = (i, px, py, pz, ux, uy, uz, len, rx, rz, w, d) => yaz(i, px, py, pz, rx * w, 0, rz * w, ux * len, uy * len, uz * len, -rz * uy * d, (rz * ux - rx * uz) * d, rx * uy * d);
  for (let i = 0; i < nHar; i++) hr.setColorAt(i, renk.setRGB(.10, .105, .12)); for (let i = 0; i < nKol; i++) { for (const k of [2, 4]) hr.setColorAt(i * KP + k, renk.setRGB(.62, .22, .04)); hr.setColorAt(i * KP + 5, renk.setRGB(.5, .5, .55)); } for (let i = 0; i < Y.pres.length; i++) hr.setColorAt(iPres + i, renk.setRGB(.16, .165, .18));
  const L1 = 3.7, L2 = 3.3, kolCiz = (i, k, tx, ty, tz) => { const b = k.b, sx = b[0], sy = b[1] + .55, sz = b[2], dx = tx - sx, dz = tz - sz, r = hypot(dx, dz) || 1e-3, dy = ty - sy, D = max(1.2, min(L1 + L2 - .05, hypot(r, dy))), a0 = atan2(dy, r), a1 = Math.acos(max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), el = a0 + a1, fx_ = dx / r, fz = dz / r, rx = fz, rz = -fx_;
    const u1x = fx_ * cos(el), u1y = sin(el), u1z = fz * cos(el), ex = sx + u1x * L1, ey = sy + u1y * L1, ez = sz + u1z * L1, px = sx + fx_ * cos(a0) * D, py = sy + sin(a0) * D, pz = sz + fz * cos(a0) * D, u2x = (px - ex) / L2, u2y = (py - ey) / L2, u2z = (pz - ez) / L2, o = i * KP;
    kirisYaz(o, b[0], b[1], b[2], 0, 1, 0, .55, rx, rz, 1.15, 1.15); kirisYaz(o + 1, sx - u1x * .4, sy - u1y * .4, sz - u1z * .4, u1x, u1y, u1z, .8, rx, rz, .95, .8); kirisYaz(o + 2, sx, sy, sz, u1x, u1y, u1z, L1, rx, rz, .5, .46); kirisYaz(o + 3, ex - u2x * .35, ey - u2y * .35, ez - u2z * .35, u2x, u2y, u2z, .7, rx, rz, .72, .6); kirisYaz(o + 4, ex, ey, ez, u2x, u2y, u2z, L2, rx, rz, .36, .34); kirisYaz(o + 5, px - u2x * .1, py - u2y * .1, pz - u2z * .1, u2x, u2y, u2z, .75, rx, rz, .16, .16); k.uc = [px + u2x * .65, py + u2y * .65, pz + u2z * .65]; };
  // çekirdek kafesi: kaburgalar (patlamada savrulur)
  const KF = Y.kafes.flatMap((k, q) => [0, 1, 2].map(j => { const a = k.pts[j], b = k.pts[j + 1], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return { i: iKafes + q * 3 + j, c: k.c, p: a, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], l, r: [-sin(k.a), cos(k.a)], a: k.a, v: null }; }));
  const kafesCiz = k => kirisYaz(k.i, k.p[0], k.p[1], k.p[2], k.u[0], k.u[1], k.u[2], k.l, k.r[0], k.r[1], .34, .24);
  // halkalar ve drone'lar
  const hk = (() => { const o = new Orgu(0); o.mat([.5, .52, .56], .3, 1, 13).halka(0, 0, 0, 1, .045, 40, 6); return inst(o.geo(), uber(e, { scale: 1, em: 6, rim: [.05, .3, .24], fill: [.03, .04, .045] }), Y.halka.length, 0, 1); })();
  const DR = [[2, -61, 30, 20, 13, .16, 0], [2, -61, 34, 23, 18, -.12, 2], [-40, -84, 34, 9, 17.5, .2, 1], [62, -40, 9, 34, 18, .18, 3], [0, 12, 34, 9, 17, -.2, 4], [0, -116, 20, 14, 10, .25, 5], [0, 56, 26, 26, 21, .1, 0], [-72, 30, 27, 27, 19, -.11, 2], [72, 30, 27, 27, 19, .12, 4], [0, 124, 30, 30, 22, -.09, 1], [-100, -30, 26, 34, 12, .1, 3], [0, 88, 12, 22, 9, .22, 2]].slice(0, kal ? 12 : 7);
  const dm = (() => { const o = new Orgu(0); Y.droneOrgu(o); return inst(o.geo(), mat, DR.length, 0, 0); })();
  // çekirdek patlayınca görünen yanık ve enkaz
  const yanik = Y.cek.map((c, i) => { const o = new Orgu(0), rr = rast(31 + i), n = 22, pts = [...Array(n)].map((_, k) => { const a = k / n * 2 * PI, r = (k % 2 ? 6.5 : 10.5) + rr() * 3; return [cos(a) * r, sin(a) * r]; }); o.yer(c.p[0], 0, c.p[2]); o.mat([.006, .006, .007], .95, 0, 14).prizma(pts, .012, .022, 1, 0, 0);
    for (let k = 0; k < 16; k++) { const a = rr() * 6.28, r = 3.5 + rr() * 11, s = .3 + rr() * .9; o.it().carp(cos(a) * r, s * .2, sin(a) * r, rr() * 6, 1, rr() - .5, rr() - .5); o.mat([.02, .02, .022], .8, .8, 2, k % 3 ? 0 : .5).kutu(0, 0, 0, s * 2.2, s * .5, s * 1.3, 1); o.cek(); } const m = new T.Mesh(o.geo(), uber(e, { scale: .6, em: 5, occ: .85 })); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -4; m.visible = false; m.receiveShadow = true; m.userData.noRefl = true; grup.add(m); return m; });

  // ---- durum ve canlandırma
  const HT = Y.hatlar.map((h, i) => { const hd = YER.hatlar[i], dx = cos(h.ry), dz = -sin(h.ry), fx_ = h.on * sin(h.ry), fz = h.on * cos(h.ry); return { i, dx, dz, th: atan2(fx_, fz), t: i * 3.1, s: 0, v: 0, phi: 0, om: 0, dur: false, kes: -1, kir: 0, duman: 0, a: hd.a, kol: Y.kol.filter(k => k.hat === i), kaf: Y.kafa.map((k, q) => ({ ...k, q })).filter(k => k.hat === i), mer: [(hd.a[0] + hd.b[0]) / 2, 0, (hd.a[1] + hd.b[1]) / 2], g: 1 }; });
  const CK = Y.cek.map((c, i) => ({ i, p: c.p, tank: c.tank, k: 1, kc: 1, pat: -1, olu: false, ac: 0, duman: 0 }));
  const govdeYaz = (im, idx, px, py, pz, th, phi) => { const A = im.instanceMatrix.array, o = idx * 16, c = cos(phi), s = sin(phi), ct = cos(th), st = sin(th), tx = s * PIV, ty = PIV - c * PIV; A[o] = c * ct; A[o + 1] = s; A[o + 2] = -c * st; A[o + 3] = 0; A[o + 4] = -s * ct; A[o + 5] = c; A[o + 6] = s * st; A[o + 7] = 0; A[o + 8] = st; A[o + 9] = 0; A[o + 10] = ct; A[o + 11] = 0; A[o + 12] = px + tx * ct; A[o + 13] = py + ty; A[o + 14] = pz - tx * st; A[o + 15] = 1; };
  const hatCiz = h => { for (let j = 0; j < 7; j++) { const st = ASAMA[j], d = ADIM * j + h.s; govdeYaz(GV[st], st === 3 ? h.i : h.i * 2 + (j & 1), h.a[0] + h.dx * d, ASKI, h.a[1] + h.dz * d, h.th, h.phi * (1 + .15 * sin(j * 2.1))); } };
  const kafaCiz = h => { for (const k of h.kaf) { const t = k.t0 + ((k.t - k.t0 + h.kt) % (k.t1 - k.t0)); koy(basM, k.q, h.a[0] + h.dx * t + (k.p[0] - h.a[0] - h.dx * k.t), k.p[1], h.a[1] + h.dz * t + (k.p[2] - h.a[1] - h.dz * k.t), k.ry); } };
  const kolHedef = (h, k, t) => { const g = h.g, w = h.s > 0 ? 1 - min(1, sin(PI * h.s / ADIM) * 1.6) : 1, q = g * w, sl = sin(t * .9 + k.f) * .9, wx = k.h[0] + h.dx * sl, wy = k.h[1] + cos(t * 1.27 + k.f * 2) * .8, wz = k.h[2] + h.dz * sl, mx = k.b[0] + (k.h[0] - k.b[0]) * .5, mz = k.b[2] + (k.h[2] - k.b[2]) * .5, my = 1.7 + 4.4 * g; return [mx + (wx - mx) * q, my + (wy - my) * q, mz + (wz - mz) * q]; };
  for (const h of HT) { h.kt = 0; hatCiz(h); kafaCiz(h); h.kol.forEach(k => { k.q = Y.kol.indexOf(k); kolCiz(k.q, k, ...kolHedef(h, k, 0)); }); } KF.forEach(kafesCiz); Y.pres.forEach((p, i) => kirisYaz(iPres + i, p.p[0], 4.4, p.p[1], 0, 1, 0, 2.1, cos(p.ry), -sin(p.ry), 3.5, 2.7));
  for (const m of [...GV, kolM, bacM, basM, hr, hk, dm]) m.instanceMatrix.needsUpdate = true; hr.instanceColor.needsUpdate = true;
  const isiklar = [0, 1, 2].map(() => ({ p: V(), c: [1, 1, 1], k: 0, life: 0, t: 0, dist: 26, em: null, hedef: null })), _p = V(), _c = [0, 0, 0];
  const holo = { k: 0, h: 0 }, kapi = { k: 0, h: 0 }; let zmn = 0, sec = 0, parT = 0;
  uG[9] = 0; uG[7] = .14; uG[8] = .22; uG[14] = 0; uG[10] = uG[11] = uG[12] = 0;
  const yakin = (p, hp, d) => (p[0] - hp.x) ** 2 + (p[2] - hp.z) ** 2 < d * d, P3 = p => _p.set(p[0], p[1], p[2]);

  const S = { N, uG, yer: YER,
    hat: HT.map(h => ({ p: N.hat[h.i], get durdu() { return h.dur; }, durdur() { if (h.dur) return; h.dur = true; h.kes = 0; h.om += (h.v > .2 ? 1.2 : .5) * (R() < .5 ? -1 : 1); if (grup.visible) { const p = N.hat[h.i]; fxs.boom(_p.set(p.x, 2.4, p.z), .9, [3.2, .78, .2]); fxs.sparks(_p, 40, 14, [3.2, 1.2, .3], { up: .6, life: 1.1 }); } }, calistir() { h.dur = false; h.kes = -1; h.g = 1; uG[1 + h.i] = 1; uG[10 + h.i] = 0; } })),
    cekirdek: CK.map(c => ({ p: N.cekirdek[c.i], get patladi() { return c.olu || c.pat >= 0; }, get k() { return c.k; }, guc(k) { c.k = max(0, min(1, k)); }, patlat(aninda) { if (c.olu || c.pat >= 0) return; if (aninda) { /* gösterisiz: yanık zemin, sönük çekirdek, kafes kirişleri yere saçılmış (yeniden denemede) */ c.olu = true; c.ac = 1; yanik[c.i].visible = true; for (const q of KF) if (q.c === c.i) { const a = q.a + (R() - .5) * .7, d = 5 + R() * 9, g = R() * 6, ux = cos(g * .7), uz = sin(g * .7); q.v = [q.p[0] + cos(a) * d, .14, q.p[2] + sin(a) * d, 0, 0, 0, g, 0, 1]; kirisYaz(q.i, q.v[0], .14, q.v[2], ux, 0, uz, q.l, -uz, ux, .34, .24); } hr.instanceMatrix.needsUpdate = true; return; } c.pat = 0; c.ac = 0; }, onar() { c.olu = false; c.pat = -1; c.k = c.kc = 1; yanik[c.i].visible = false; for (const k of KF) if (k.c === c.i) { k.v = null; kafesCiz(k); } hr.instanceMatrix.needsUpdate = true; } })),
    holo: { p: N.holo, get acik() { return holo.h > .5; }, ac(on) { holo.h = on ? 1 : 0; } },
    gizliKapi: { p: N.yan4, get k() { return kapi.h; }, goster(k) { kapi.h = max(0, min(1, +k || 0)); } },
    sifirla() { for (const h of S.hat) h.calistir(); for (const c of S.cekirdek) c.onar(); holo.h = holo.k = 0; kapi.h = kapi.k = 0; },
    tick(dt, hp, fx, G) {
      dt = min(dt, .05); if (!(dt > 0)) return; zmn += dt; const t = zmn;
      // üretim hatları: çalış → bir adım kay → çalış; durdurulunca sallanarak durur, ışıkları titreyip söner
      for (const h of HT) {
        const es = h.s; if (!h.dur) { h.t += dt; const u = (h.t % 9.4) / 9.4, m = max(0, (u - .62) / .38); h.s = m > 0 ? ADIM * m * m * m * (m * (m * 6 - 15) + 10) : 0; h.kt += dt * .5; } else if (h.v > .01 && h.s > 0 && h.s < ADIM) h.s = min(ADIM, h.s + h.v * dt * Math.exp(-(h.kes) * 5));
        let v = (h.s - es) / dt; if (h.s < es) v = 0; const ivme = (v - h.v) / dt; h.v = v; h.om += (-1.7 * h.phi - .32 * h.om - max(-6, min(6, ivme)) * .13) * dt; h.phi += h.om * dt;
        if (h.kes >= 0) { h.kes += dt; const k = h.kes; h.g = max(0, 1 - k / 1.5); uG[1 + h.i] = k < 1.6 ? max(0, 1 - k / 1.6) * (Math.sin(k * 61) * Math.sin(k * 23.7) > -.2 ? 1 : .15) : 0; uG[10 + h.i] = min(1, max(0, k - .8)); if (k < 2.6 && fx && (h.kir -= dt) < 0) { h.kir = .09; const q = R() * 59.5, s = R() < .5 ? -1 : 1; fx.sparks(_p.set(h.a[0] + h.dx * q - h.dz * s * 3, 12.6, h.a[1] + h.dz * q + h.dx * s * 3), 9, 7, [3.2, 1.4, .4], { up: -.2, life: .9 }); } if (k > 3 && Math.abs(h.phi) < .002 && Math.abs(h.om) < .002) { h.kes = -2; h.phi = h.om = 0; } }
        const oynar = v !== 0 || Math.abs(h.phi) > 1e-4 || Math.abs(h.om) > 1e-4 || h.s !== es; if (oynar) { hatCiz(h); for (const m of GV) m.instanceMatrix.needsUpdate = true; }
        if (h.g > 0 || h.kes > 0) { if (yakin(h.mer, hp, 130)) { for (const k of h.kol) kolCiz(k.q, k, ...kolHedef(h, k, t)); hr.instanceMatrix.needsUpdate = true; if (!h.dur) { kafaCiz(h); basM.instanceMatrix.needsUpdate = true; } } }
        if (h.dur && fx && yakin(N.hat[h.i].toArray(), hp, 70) && (h.duman -= dt) < 0) { h.duman = .28; const p = N.hat[h.i]; fx.smoke(_p.set(p.x, 3.4, p.z), 1, 1.2, [.07, .065, .06], { size: 1.5, life: 3.2, up: 1.6 }); if (R() < .22) fx.sparks(_p.set(p.x, 3 + R(), p.z), 6, 5, [3.2, 1.2, .3], { up: .5, life: .6 }); }
      }
      // presler
      Y.pres.forEach((p, i) => { const h = HT[p.hat]; if (h.dur && h.g <= 0) return; const u = (t * .32 + p.f) % 1, y = h.dur ? p.y ?? 4.4 : u < .1 ? 4.4 - 2.9 * (u / .1) ** 2 : u < .2 ? 1.5 : 1.5 + 2.9 * (1 - (1 - (u - .2) / .8) ** 2); if (!h.dur && fx && (p.u ?? 1) < .1 && u >= .1 && yakin([p.p[0], 0, p.p[1]], hp, 60)) { fx.sparks(_p.set(p.p[0], 1.3, p.p[1]), 16, 8, [3.2, 1.3, .35], { up: .5, life: .7 }); fx.light(_p, [1, .5, .2], 90, .25, 18); } p.u = u; p.y = y; kirisYaz(iPres + i, p.p[0], y, p.p[1], 0, 1, 0, 2.1, cos(p.ry), -sin(p.ry), 3.5, 2.7); hr.instanceMatrix.needsUpdate = true; });
      // çekirdekler: güç, halkalar, patlama zinciri
      for (const c of CK) {
        const g = 4 + c.i; if (c.pat >= 0) { const k = c.pat; c.pat += dt; const P = _p.set(c.p[0], c.p[1], c.p[2]);
          if (!c.ac) { c.ac = 1; uG[g] = 3.5; if (fx) { fx.boom(P, 2.4, [.6, 3, 2.4]); fx.shock(P, 1.4); fx.burst(P, 16, [.5, 2.6, 2.1], .7, 1.5); G?.eng && G.eng.G.uWhite.value.set(.6, 1, .9, .32); } for (const q of KF) if (q.c === c.i) { const a = q.a + (R() - .5) * .7, sp = 7 + R() * 9; q.v = [q.p[0], q.p[1], q.p[2], cos(a) * sp + (R() - .5) * 4, 5 + R() * 9, sin(a) * sp + (R() - .5) * 4, R() * 6, (R() - .5) * 8, 0]; } }
          for (let j = 0; j < c.tank.length; j++) if (k < .4 + j * .3 && c.pat >= .4 + j * .3 && fx) { const q = c.tank[j]; fx.boom(_p.set(q[0], q[1], q[2]), 1.25, [3.2, .78, .2]); fx.debris?.(_p, 5, 9, .3, 1); }
          if (k < 1.75 && c.pat >= 1.75 && fx) { fx.boom(P, 3, [3.2, .9, .25]); fx.shock(P, 2); fx.smoke(P, 14, 6, [.05, .05, .055], { size: 5, life: 5, up: 3, r: 4 }); fx.decal?.(c.p[0], c.p[2], 9, 1); yanik[c.i].visible = true; }
          uG[g] = k < .22 ? 3.5 : k < 1.75 ? -(1.5 + sin(k * 40)) : -1; if (c.pat > 4) { c.pat = -1; c.olu = true; } }
        else if (c.olu) { uG[g] = -(.55 + .3 * sin(t * 1.3 + c.i)); if (fx && yakin(c.p, hp, 80) && (c.duman -= dt) < 0) { c.duman = .22; fx.smoke(_p.set(c.p[0] + (R() - .5) * 2, 7, c.p[2] + (R() - .5) * 2), 1, 1.5, [.05, .05, .055], { size: 2.4, life: 4.5, up: 2.2 }); if (R() < .3) fx.embers(_p, 3, 2, [3.2, .7, .16], { up: 2, life: 1.6 }); } }
        else { c.kc += (c.k - c.kc) * min(1, dt * 3); uG[g] = (.08 + .92 * c.kc * c.kc) * (.9 + .1 * sin(t * 2.3 + c.i * 2)); }
        c.aci = (c.aci || 0) + dt * (c.olu || c.pat >= 0 ? 0 : .5 + 1.6 * c.kc);
      }
      Y.halka.forEach((q, i) => { const c = CK[q.c], s = c.olu || c.pat >= 0 ? 0 : q.R; koy(hk, i, c.p[0], c.p[1], c.p[2], c.aci * (q.k % 2 ? -1.3 : 1) + q.k, s, .5 + q.k * .9 + sin(c.aci * .31 + q.k) * .5, q.k * 1.1 + c.aci * .23); }); hk.instanceMatrix.needsUpdate = true;
      let kf = false; for (const q of KF) if (q.v && q.v[8] < 1) { const v = q.v; kf = true; v[4] -= 22 * dt; v[0] += v[3] * dt; v[1] += v[4] * dt; v[2] += v[5] * dt; v[6] += v[7] * dt; if (v[1] < .14) { v[1] = .14; if (Math.abs(v[4]) < 3) { v[8] = 1; v[4] = 0; } else { v[4] *= -.3; v[3] *= .5; v[5] *= .5; v[7] *= .4; } } const a = v[6], yat = v[8] ? 0 : sin(a) * .9, ch = Math.sqrt(1 - yat * yat), ux = cos(a * .7) * ch, uz = sin(a * .7) * ch; kirisYaz(q.i, v[0], v[1], v[2], ux, yat, uz, q.l, -uz / (ch || 1), ux / (ch || 1), .34, .24); } if (kf) hr.instanceMatrix.needsUpdate = true;
      // hologram ve gizli kapı
      holo.k += (holo.h - holo.k) * min(1, dt * 3.2); uG[9] = holo.k * (.92 + .08 * sin(t * 37)); uG[7] = .14 + .86 * holo.k; kapi.k += (kapi.h - kapi.k) * min(1, dt * 1.6); uG[8] = .22 + 1.2 * kapi.k; uG[14] = kapi.k; gm.uniforms.uK.value = kapi.k;
      // drone'lar
      DR.forEach((d, i) => { const a = t * d[5] + d[6], x = d[0] + cos(a) * d[2], z = d[1] + sin(a) * d[3]; koy(dm, i, x, d[4] + sin(t * .7 + i) * 1.2, z, atan2(-sin(a) * d[2] * d[5], cos(a) * d[3] * d[5]), 1.5, 0, sin(t * .9 + i) * .12); }); dm.instanceMatrix.needsUpdate = true;
      if (!fx) return;
      // en yakın ışık kaynakları gerçek ışık olur (üç yuva); kümesi sönen kaynak söner
      if ((sec -= dt) < 0) { sec = .3; const A = Y.isik.map(q => { const g = max(0, uG[q.g]); return g <= .02 || !yakin(q.p, hp, 62) ? null : [q, q.k * min(1, g) / ((q.p[0] - hp.x) ** 2 + (q.p[2] - hp.z) ** 2 + 60)]; }).filter(q => q).sort((a, b) => b[1] - a[1]).slice(0, 3).map(q => q[0]), yeni = A.filter(q => !isiklar.some(l => l.em === q)); for (const l of isiklar) l.hedef = A.includes(l.em) ? l.em : yeni.shift() || null; }
      for (const l of isiklar) { const ayni = l.hedef === l.em, hd = ayni && l.em ? l.em.k * min(1.2, max(0, uG[l.em.g])) * (.92 + .08 * sin(t * 9 + l.em.p[0])) : 0; l.k += (hd - l.k) * min(1, dt * 5); if (!ayni && l.k < 1) { l.em = l.hedef; if (l.em) { l.p.set(...l.em.p); l.c = l.em.c; l.dist = l.em.d; } } if (l.em && l.k > .5 && !fx.lights.includes(l)) fx.lights.push(l); }
      // kıvılcım, duman, buhar: yalnız yakındakiler, seyrek
      if ((parT -= dt) < 0) { parT = .07;
        for (const h of HT) if (!h.dur && h.s === 0 && yakin(h.mer, hp, 75)) { const k = h.kol[floor(R() * h.kol.length)]; if (k.uc && R() < .8) { fx.sparks(P3(k.uc), 5, 5.5, [2.2, 1.6, 1.1], { up: .2, life: .5 }); fx.glow(_p, .9 + R(), [.8, 1.1, 2], .09, 1.2); if (R() < .3) fx.light(_p, [.6, .8, 1], 55, .12, 14); } }
        const a = Y.ark[floor(R() * Y.ark.length)]; if (yakin(a.p, hp, 70)) { if (a.tip === 'dokum') { fx.sparks(P3(a.p), 4, 6, [3.2, 1.2, .3], { up: .3, life: .9 }); if (R() < .3) fx.embers(_p, 2, 1.5, [3.2, .7, .16], { up: 1.5, life: 1.5 }); } else if (R() < .12) { fx.sparks(P3(a.p), 14, 7, [1.6, 1.8, 2.6], { up: .4, life: .7 }); fx.light(_p, [.5, .7, 1], 80, .15, 14); } }
        const d = Y.duman[floor(R() * Y.duman.length)]; if (yakin(d.p, hp, d.kor ? 60 : 110) && (d.g === undefined || uG[d.g] > .3) && R() < .5) fx.smoke(_p.set(d.p[0] + (R() - .5) * d.r, d.p[1], d.p[2] + (R() - .5) * d.r), 1, 1, d.kor ? [.10, .06, .045] : [.16, .17, .19], { size: 1.6 + d.r * .5, life: 4 + d.k * 2, up: 1.6 + d.k });
        if (holo.k > .5 && yakin([N.holo.x, 0, N.holo.z], hp, 60)) fx.embers(_p.set(N.holo.x, .3, N.holo.z), 2, 4.2, [.4, 2.4, 1.9], { up: 2.6, life: 2.2 });
        if (kapi.k > .1 && yakin([N.yan4.x, 0, N.yan4.z], hp, 60) && R() < kapi.k) fx.embers(_p.set(Y.kapi.p[0] + 1.5, Y.kapi.p[1], Y.kapi.p[2]), 2, 4, [.4, 2.2, 1.8], { up: .3, life: 1.6 });
      }
    } };
  return S;
}
