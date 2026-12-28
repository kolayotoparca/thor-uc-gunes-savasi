// GÖREV 7 — Kırılmış Köprü: Sentinel üretim merkezi (Boşluk Boyutu). Thor ve Loki gemiyi izleyip tesise iner; Tyr bağlantıdan planı verir;
// üretim hatları, üç enerji çekirdeği, cadı muhafızları, kırık köprü, komuta merkezinde Viktor'un hologramı, Heimdall'ın alarmı.
// YAN GÖREV 4 — Heimdall'ın Göremediği Yer bu dosyada kayıtlıdır (ışığı S.N.yan4'te).
// Aşamalar (s.as): 1 açılış · 2 ilk çatışma + Tyr'ın talimatı · 3-5 hatlar · 6-8 çekirdekler · 9 cadı muhafızları · 10 köprü geçildi
import * as T from 'three';
import { V, S, C, R, vr, cl, PI, run, CYAN, EMB, temizle, isikMat } from './kit.js';
import { MAGE, LM } from './fx.js'; import { hedefKoy } from './hedef.js'; import { cadiGerek } from './cadi.js';
import { gBasla, gKart, gTamam, hedefler, bekle, yoldas, uzak, soz, adla, kesifKoy, yanKoy, yanKaydet, yanBitti, havuz, bifrost, telef } from './gortak.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), MOR = [.62, .16, 1.5], KIZIL = [2.6, .22, .10], sustu = s => !s.sub.length && s.st <= 0, yum = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); };
const AD = { muhafiz: 'Cadı Muhafızı', cadi_b: 'Cadı', cadi_k: 'Örücü Cadı', cadi_c: 'Çağırıcı Cadı' };

// ================================================================= DÖVÜŞ EKLERİ (MEKANIK-API gelince yalnız bu bölüm uyarlanır)
// hedef: vurulup yıkılan görev hedefi (denetim düğümü, enerji çekirdeği) = hedef.js'in Hedef'i + setin görüntüsünün üstünde dönen enerji kafesi:
// kilitliyken soluk (vurulmaz), açıkken parlak. e.dead olunca biter; e.ac() kilidi açar; e.sil() sahneden kaldırır.
const KAFES = 'float n=gn(vec2(vU.x*26.+uTime*1.7,vU.y*5.-uTime*.6));gl_FragColor=vec4(uC*(.22+1.5*n*n)*(.45+1.3*pow(max(1.-vF,0.),2.))*uK,1.);';
function hedef(G, p, o = {}) {
  const rad = o.rad || 1.7, kr = o.kr || rad * 1.3, m = isikMat(G, KAFES, 'uniform vec3 uC;'); m.uniforms.uC = { value: new T.Vector3(...(o.c || EMB)) };
  const g = new T.Group(), hg = new T.TorusGeometry(kr, .07, 6, 44), cg = new T.IcosahedronGeometry(kr * .32, 1), kat = x => { x.frustumCulled = false; x.renderOrder = 4; g.add(x); return x; };
  const Hl = [0, 1, 2].map(i => { const x = kat(new T.Mesh(hg, m)); x.rotation.set(i * 1.05, i * 2.1, 0); return x; }), ck = kat(new T.Mesh(cg, m)); g.position.set(p.x, o.ky ?? rad * 1.3, p.z); G.eng.fx.add(g); let t = R() * 6, k = 0;
  const e = hedefKoy(G, { p: V(p.x, 0, p.z), r: rad, h: o.h || rad * 2.6, hp: o.hp || 500, ad: o.ad || 'Hedef', bar: true, kapali: !!o.kilitli, renk: o.c || EMB, sc: 160, halka: false, can: o.can || 0,
    tik: (dt, q) => { t += dt; Hl.forEach((x, i) => { x.rotation.x += dt * (.7 + i * .4); x.rotation.y += dt * (1.1 - i * .3); }); ck.scale.setScalar(1 + .14 * S(t * 5)); k += ((q.untouch ? .38 : 1) - k) * Math.min(1, dt * 4); m.uniforms.uK.value = k * (1 + 1.5 * q.hitF); },
    ol: () => { g.visible = false; } });
  const sil0 = e.sil.bind(e); e.sil = () => { G.eng.fx.remove(g); hg.dispose(); cg.dispose(); m.dispose(); sil0(); }; return e;
}
// Viktor'un dev hologramı: boss.js'in hologram kipi (MEKANIK-API §7a). holoBit görüntüyü hemen kaldırır (b.kill her şeyi geri alır).
const holoAc = (G, p, yaw) => G.boss.hologram(V(p.x, 0, p.z), { s: 3, yaw, poz: 'kol' });
const holoBit = G => { const b = G.boss; if (b && b.holo) b.kill(); };

// ================================================================= YOL BULUCU
// Güvertelerin dışı boşluktur (yüksek engeller): işaret oku iki nokta arasındaki düz çizgiyi değil, yürünebilir yolu gösterir.
// Haritanın engelleri 2 m'lik bir ızgaraya işlenir; rota(hero, hedef) → o an gösterilecek nokta; bos(p, r, ac) → p çevresinde doğma yeri.
export function yolKur(G) {
  const R0 = G.world.def.R || 150, a = 2, n = Math.ceil(2 * R0 / a), dolu = new Uint8Array(n * n), ix = x => cl(Math.floor((x + R0) / a), 0, n - 1), mx = i => -R0 + (i + .5) * a;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(mx(i), mx(j)) > R0 - 2) dolu[j * n + i] = 1;
  for (const c of G.world.cols || []) { if ((c.h ?? 9) < .8) continue; const r = c.r + .6; for (let j = ix(c.z - r); j <= ix(c.z + r); j++) for (let i = ix(c.x - r); i <= ix(c.x + r); i++) if (Math.hypot(mx(i) - c.x, mx(j) - c.z) < r) dolu[j * n + i] = 1; }
  const bos = (i, j) => i >= 0 && j >= 0 && i < n && j < n && !dolu[j * n + i];
  const yakin = (x, z, m = 7) => { const i0 = ix(x), j0 = ix(z); if (bos(i0, j0)) return [i0, j0]; for (let r = 1; r <= m; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) if ((Math.abs(i - i0) === r || Math.abs(j - j0) === r) && bos(i, j)) return [i, j]; return null; };
  const gor = (ax, az, bx, bz) => { const m = Math.ceil(Math.hypot(bx - ax, bz - az) / (a * .45)); for (let k = 1; k < m; k++) { const t = k / m; if (!bos(ix(ax + (bx - ax) * t), ix(az + (bz - az) * t))) return false; } return true; };
  const KOM = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
  const bul = (p, q) => {
    const s = yakin(p.x, p.z), e = yakin(q.x, q.z); if (!s || !e) return null; const g = new Float32Array(n * n).fill(1e9), on = new Int32Array(n * n).fill(-1), kap = new Uint8Array(n * n), A = [], si = s[1] * n + s[0], ei = e[1] * n + e[0]; g[si] = 0; A.push([0, si]);
    while (A.length) { let m = 0; for (let k = 1; k < A.length; k++) if (A[k][0] < A[m][0]) m = k; const cur = A[m][1]; A[m] = A[A.length - 1]; A.pop(); if (cur === ei) break; if (kap[cur]) continue; kap[cur] = 1; const ci = cur % n, cj = (cur / n) | 0;
      for (const [di, dj, w] of KOM) { const i = ci + di, j = cj + dj; if (!bos(i, j) || di && dj && (!bos(ci + di, cj) || !bos(ci, cj + dj))) continue; const k = j * n + i, ng = g[cur] + w; if (ng < g[k]) { g[k] = ng; on[k] = cur; A.push([ng + Math.hypot(i - e[0], j - e[1]), k]); } } }
    if (ei !== si && on[ei] < 0) return null; const P = []; for (let k = ei; k >= 0; k = on[k]) { P.push([mx(k % n), mx((k / n) | 0)]); if (k === si) break; } return P.reverse();
  };
  let P = null, hd = null, zt = -1; const cikti = V();
  return {
    rota(hp, q) { if (hd !== q || G.time > zt) { hd = q; zt = G.time + 2.5; P = gor(hp.x, hp.z, q.x, q.z) ? null : bul(hp, q); } if (!P || gor(hp.x, hp.z, q.x, q.z)) return q; const o = bos(ix(hp.x), ix(hp.z)) ? [hp.x, hp.z] : P[0]; let k = Math.min(1, P.length - 1); for (let i = P.length - 1; i > k; i--) if (gor(o[0], o[1], P[i][0], P[i][1])) { k = i; break; }
      while (k < P.length - 1 && Math.hypot(P[k][0] - hp.x, P[k][1] - hp.z) < 4) k++; /* engelin dibinde sıkışana da en az dört metre ötede bir nokta gösterilir */ return cikti.set(P[k][0], 0, P[k][1]); },
    bos(p, r, ac) { for (let k = 0; k < 10; k++) { const an = ac + k * .7, rr = r * (1 - .06 * k), x = p.x + S(an) * rr, z = p.z + C(an) * rr, i = ix(x), j = ix(z); if (bos(i, j) && bos(i + 1, j) && bos(i - 1, j) && bos(i, j + 1) && bos(i, j - 1)) return V(x, 0, z); } const y = yakin(p.x + S(ac) * r, p.z + C(ac) * r, 12); return y ? V(mx(y[0]), 0, mx(y[1])) : V(p.x, 0, p.z); }
  };
}

// ================================================================= GÖREV 7
export function* g07(G, s) {
  const h = G.hero, fx = G.fx, tl = G.tulip, H = hedefler(G, s, 'g07'), NS = []; let St = null, L = null, eng = null;
  try {
    const a = yield* gBasla(G, s, 'g07', { kart: false }); St = G.world.w.set; const N = St.N, vx = N.varis.x, vz = N.varis.z;
    const KP = [].concat(N.kopru), K0 = KP[0], K1 = KP[KP.length - 1], kd = V(K1.x - K0.x, 0, K1.z - K0.z).normalize(), ks = V(kd.z, 0, -kd.x), ky = Math.atan2(kd.x, kd.z);
    const ic = V(-vx, 0, -vz).normalize(), GP = V(vx + ic.x * 24, 0, vz + ic.z * 24), INIS = V((K1.x + N.komuta.x) / 2, 0, (K1.z + N.komuta.z) / 2), ISK = V(N.komuta.x + kd.x * 46, 92, N.komuta.z + kd.z * 46);
    let kuzYok = a >= 6, zayif = a >= 7, kapali = a < 9, lt = 8, kt = 0;
    yield* cadiGerek(G, ['muhafiz', 'cadi_b', 'cadi_k', 'cadi_c'], 12);
    St.sifirla?.(); if (G.gel.yan.y4 === 1) St.gizliKapi.goster(1);   // set önceki oynanıştan kalan hâlini bırakır (duran hatlar, patlamış çekirdekler)
    const Yl = yolKur(G), rota = p => { const dy = uz(h.pos, N.yan4); return dy < 44 && uz(p, N.yan4) > 44 ? (dy < 13.5 && uz(h.pos, IS4[1]) > 4 ? IS4[1] : IS4[0]) : Yl.rota(h.pos, p); };   // parçadan dönüş: önce iskele ağzı, sonra iskelenin ana güverte ucu
    L = yoldas(G, 'loki'); uzak(G, ['Tyr', 'Heimdall']);
    kesifKoy(G, 'sema_2', N.kesif[0]); kesifKoy(G, 'sema_3', N.kesif[1]); kesifKoy(G, 'varyant_4411', N.kesif[2]);
    yanKaydet('y4', yan4); const YB = yanKoy(G, s, 'y4', N.yan4);   // gyan.js'in yer tutucusu sonradan yüklenip bu kaydı ezmesin diye görev başında yinelenir
    // Parçaya yürünen tek yol batı iskelesidir (setin 'iskele4' şeridi: ana güverte ucu, parça ucu); çatının altın oku boşluğun üstünden düz gösterir, yol bulucunun
    // ızgarası 3 m'lik iskeleyi seçemez. Işık açıkken iskele altın halkalarla işaretlenir.
    const IS4 = [V(-78, 0, -58), V(-103, 0, -25)], ALTIN = [1.9, 1.2, .38]; let yt = 0;
    // ---- cadıların köprüdeki mührü: mor perde. Muhafızlar yenilene dek geçit vermez
    const engelKur = () => { const m = isikMat(G, 'float n=gn(vec2(vU.x*9.,vU.y*15.-uTime*.9)),b=smoothstep(0.,.08,vU.x)*smoothstep(1.,.92,vU.x)*smoothstep(1.,.2,vU.y);gl_FragColor=vec4(vec3(.62,.16,1.5)*(.08+.95*n*n*n)*b*uK,1.);'), ge = new T.PlaneGeometry(22, 13), x = new T.Mesh(ge, m); x.position.set(K0.x + kd.x * 4, 6.5, K0.z + kd.z * 4); x.rotation.y = ky; x.frustumCulled = false; x.renderOrder = 4; m.uniforms.uK.value = 1; G.eng.fx.add(x); return { m, k: v => { m.uniforms.uK.value = v; }, sil() { G.eng.fx.remove(x); ge.dispose(); m.dispose(); } }; };
    if (kapali) eng = engelKur();
    const zor = () => 1.5 * (zayif ? .72 : 1);
    const cik = (k, p, r, ac, o = {}) => { const q = Yl.bos(p, r, ac); return G.spawn(k, q.x, q.z, { hp: (o.hp || 1) * zor(), del: o.del, s: o.s }); };
    const kuz = (p, n) => { if (!kuzYok) for (let j = 0; j < n; j++) G.spawnDrone(p.x + vr(16), 14 + R() * 7, p.z + vr(16), .3 + j * .3); };
    // her karede: Loki'nin büyü yardımı, köprü mührünün itişi, cadı adları
    const tik = dt => {
      if (G.cine || G.over) return;
      if ((lt -= dt) < 0) { const e = G.foes.filter(f => f.d?.sp && !f.dead && !f.untouch && !f.cevrik && f.st !== 'drop' && f.st !== 'stun' && uz(f.pos, L.a.pos) < 22).sort((p, q) => uz(p.pos, h.pos) - uz(q.pos, h.pos))[0]; if (e && L.buyu(e, R() < .5 ? 'sasirt' : 'bagla')) lt = 13 + R() * 5; else lt = 2; }
      kt -= dt; if (kapali) { const u = (h.pos.x - K0.x) * kd.x + (h.pos.z - K0.z) * kd.z; if (u > 2.5 && u < 60) { h.pos.addScaledVector(kd, 2.5 - u); h.vel.addScaledVector(kd, -Math.max(0, h.vel.dot(kd)) - 3); if (kt < 0) { kt = 2.4; const q = V(h.pos.x, h.pos.y + 1.2, h.pos.z); fx.burst(q, 2.2, MOR, .4, .9); fx.ring(V(h.pos.x, .1, h.pos.z), 4, MOR, .7); G.audio.play('hex', q, .6); G.ui.toast('Cadı mührü yolu kapatıyor', 1.8); } } }
      for (const f of G.foes) if (AD[f.type] && f.name !== AD[f.type]) adla(f, AD[f.type]);
      if (YB && YB.etkin && !YB.sil) { const dy = uz(h.pos, YB.p); if (dy > 13.5 && dy < 130 && (yt -= dt) < 0) { yt = 1.1; for (let k = 0; k < 6; k++) fx.ring(V(IS4[0].x + (IS4[1].x - IS4[0].x) * k / 5, .08, IS4[0].z + (IS4[1].z - IS4[0].z) * k / 5), 1.2, ALTIN, 1.2); } }
    };
    const patlat = (p, k = 1) => { const q = V(p.x, 2.2, p.z); fx.boom(q, 1.6 * k); fx.shock(q, 1.2 * k); fx.ring(V(p.x, .1, p.z), 9 * k, EMB, .8); fx.sparks(q, 40, 16, EMB, { up: 6 }); fx.smoke(V(p.x, .5, p.z), 12, 4, [.08, .07, .07], { size: 2.6, life: 2.6, up: 3 }); fx.light(q, [1, .5, .2], 900, .6, 60); fx.decal(p.x, p.z, 5 * k, 1); G.audio.play('boomBig', q); G.cam.shake(.7 * k); };
    const yerles = p => { h.pos.set(p.x, 0, p.z); G.world.collide(h.pos, .8); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.yaw = G.cam.yaw = Math.atan2(-h.pos.x, -h.pos.z); L.isinla(V(h.pos.x + 1.8, 0, h.pos.z - 1.6), true); };

    // ================= AÇILIŞ (acilis: sözsüz) — gemi boşlukta süzülür, Thor yıldırımla iner, Loki yanında belirir, tesis önlerine serilir
    if (a < 1) {
      s.cut(true); s.music('m_fabrika'); h.show(false); h.pos.set(vx, 0, vz); h.yaw = Math.atan2(ic.x, ic.z); L.dur(V(vx + 2.2, 0, vz - .8), h.yaw); L.a.vis = false;
      tl.show(V(vx + 26, 52, vz - 78), V(0, 12, 60)); tl.kp = .11; tl.tp.copy(ISK); tl.ch = .25; tl.to = .2;
      s.shot({ p: [V(vx - 36, 26, vz - 104), V(vx - 20, 20, vz - 64)], l: () => tl.pos.clone(), fov: [54, 44], d: 7.5, ease: 'lin', ap: 0 }); G.fade(0, .7);
      yield 1.5; gKart(G, s, 'g07'); yield 4.6;
      s.shot({ p: [V(vx - 7.5, 1.3, vz + 9), V(vx - 5.6, 1.7, vz + 7.4)], l: (k, t) => V(vx, Math.max(1.35, 30 - t * 34), vz), fov: [52, 42], d: 4.5 });
      yield* s.descend(V(vx, 0, vz), Math.atan2(ic.x, ic.z), 70, 1);
      h.show(true); h.pos.set(vx, 0, vz); h.gr = true; h.cc = 'hland'; h.cbd = .04; if (!s.sk) { G.audio.play('impact'); fx.shock(V(vx, .5, vz), 1.3); fx.ring(V(vx, .05, vz), 7, CYAN, .7); G.cam.shake(.5); }
      yield 1; h.cbd = undefined; h.cc = 'look'; L.a.vis = true; L.isinla(V(vx + 2.2, 0, vz - .8)); L.a.yaw = h.yaw; L.a.look = V(0, 8, 0);
      yield 1.1;
      s.shot({ p: [V(vx - 2.5, 2.4, vz - 7.5), V(vx - 12, 27, vz - 3)], l: [V(ic.x * 40 + vx, 3, ic.z * 40 + vz), V(0, 0, 0)], fov: [46, 60], d: 7.5, ap: 0 }); h.bak = V(0, 6, 0);
      yield 6.6;
      s.shot({ p: [V(vx + 1.1 + ic.x * 4.4, 1.5, vz - .4 + ic.z * 4.4), V(vx + 1.1 + ic.x * 3.7, 1.55, vz - .4 + ic.z * 3.7)], l: V(vx + 1.1, 1.52, vz - .4), fov: [37, 33], d: 4, ap: .5 }); h.duygu = 'azim'; L.a.duy?.('alay', .7);
      yield 2.8;
      h.show(true); h.pos.set(vx, 0, vz); h.gr = true; h.cbd = undefined; h.cc = 'look'; h.duygu = null; h.bak = null; L.a.vis = true; L.a.look = null; L.a.duy?.('notr', .5); L.izle();
      s.cut(false, .9); s.as(1);
    } else {
      // yeniden deneme: önceki aşamaların bıraktıkları
      tl.show(ISK, N.komuta); for (let j = 0; j < Math.min(3, a - 2); j++) St.hat[j].durdur(); for (let j = 0; j < Math.min(3, a - 5); j++) St.cekirdek[j].patlat(true);   // anında: yeniden denemede patlama gösterisi yinelenmez
      yerles(a < 2 ? N.varis : a < 3 ? GP : a < 6 ? V(N.hat[a - 3].x - ic.x * 6, 0, N.hat[a - 3].z - ic.z * 6) : a < 9 ? V(N.cekirdek[a - 6].x * .9, 0, N.cekirdek[a - 6].z - 7) : a < 10 ? V(K0.x - kd.x * 7, 0, K0.z - kd.z * 7) : INIS);
      s.music('m_fabrika'); G.fade(0, 1);
    }

    // ================= İLK ÇATIŞMA + iletisim: tesise girerken ilk düşmanlar düşer, Tyr bağlanır; talimattan sonra hedefler açılır
    if (a < 2) {
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, GP) < 9; }, { isaret: () => rota(GP), ipucu: 'Tesise gir' });
      yield* s.wave(['tepe', 'tepe', 'kuz', 'kuz', 'kuz', 'siper', 'kuz', 'tepe', 'kuz'], { max: 3, tok: 2, hp: 1.3, mus: 'm_savas', yer: [GP.x + ic.x * 16, GP.z + ic.z * 16, 16], soz: [[1.6, 'g07', 'iletisim']], her: tik });
      yield* bekle(G, s, () => sustu(s)); G.drop(h.pos.clone().add(V(0, 3, 3)), 5); s.music('m_fabrika'); s.as(2);
    }
    const asm = s.as() || 2;

    // ================= HEDEF 1 — üretim hatları: her hattın denetim düğümü yıkılana dek hat yeni Sentinel sürer
    if (asm < 5) {
      H.ac(0); G.maxTok = 3; if (asm > 2) H.say(`${asm - 2} / 3`);
      for (let i = Math.max(0, asm - 2); i < 3; i++) {
        const p = N.hat[i], d = hedef(G, p, { hp: 380 + i * 70, ad: 'Hat Denetim Düğümü', c: EMB }), M = [], uret = [['tepe'], ['tepe', 'siper'], ['bicer', 'tepe']][i]; NS.push(d); let acik = false, sp = 10;
        yield* bekle(G, s, dt => {
          tik(dt); const u = uz(h.pos, p);
          if (!acik && u < 30) { acik = true; s.music('m_savas'); G.ui.boss(d); [['tepe', 'tepe'], ['siper', 'havan'], ['bicer', 'tepe', 'avci']][i].forEach((k, j) => M.push(cik(k, p, 9 + j * 3, i * 2 + j * 2.1, { del: j * .5 }))); kuz(p, 2 + i); }
          if (acik && !d.dead && (sp -= dt) < 0 && uret.length && M.filter(e => !e.dead).length < 3) { sp = 13; M.push(cik(uret.shift(), p, 6, R() * 6.28, { hp: .8 })); fx.burst(V(p.x, 3, p.z), 3, EMB, .5, 1); G.audio.play('horn', p, .35); G.ui.toast('Hat yeni bir Sentinel sürdü', 1.8); }
          if (u < 13) G.goal = null; return d.dead;
        }, { isaret: () => uz(h.pos, p) >= 13 ? rota(p) : null, yan: ['y4'] });
        G.ui.boss(null); St.hat[i].durdur(); patlat(p, .8); for (const e of M) if (!e.dead) e.stun?.(3.2); G.ui.toast('Hat durdu', 2); H.say(`${i + 1} / 3`); G.drop(V(p.x, 3, p.z - 3), 4); d.sil(); s.music('m_fabrika'); s.as(3 + i);
      }
      H.tamam(0);
      G.goal = rota(N.cekirdek[0]).clone().setY(2); yield* havuz(G, s, ['Thor', 'Loki']); G.goal = null;   // sakin an: iki kardeşin atışması, yürürken
    }

    // ================= HEDEF 2 — üç enerji çekirdeği: muhafızları düşmeden kalkanı inmez; her patlama savaşı değiştirir
    if (asm < 8) {
      H.ac(1); G.maxTok = 3; if (asm > 5) H.say(`${asm - 5} / 3`);
      for (let i = Math.max(0, asm - 5); i < 3; i++) {
        const p = N.cekirdek[i], d = hedef(G, p, { hp: 540 + i * 60, ad: 'Enerji Çekirdeği', c: CYAN, kilitli: true, rad: 3.1, h: 8.4, ky: 6.2, kr: 3 }), M = []; NS.push(d); let acik = false, dustu = false, t = 0;
        yield* bekle(G, s, dt => {
          tik(dt); const u = uz(h.pos, p);
          if (!acik && u < 32) { acik = true; s.music('m_savas'); [['siper', 'tepe', 'havan'], ['uyar', 'bicer'], ['uyar', 'cadi_k', 'muhafiz', 'muhafiz', 'muhafiz']][i].forEach((k, j) => M.push(cik(k, p, 8 + j * 2.5, i * 1.7 + j * 1.5, { del: j * .45 }))); kuz(p, 3); G.ui.toast('Muhafızları yen: çekirdeğin kalkanı düşsün', 3); }
          if (acik && !dustu && ((t += dt) > 150 || M.every(e => e.dead))) { dustu = true; d.ac(true); G.ui.boss(d); const q = V(p.x, 2.2, p.z); fx.burst(q, 4, CYAN, .5, 1); fx.ring(V(p.x, .1, p.z), 6, CYAN, .8); G.audio.play('ready', q); G.ui.toast('Kalkan düştü', 2); }
          St.cekirdek[i].guc(dustu ? .55 + .45 * S(G.time * 9) : 1);
          if (u < 14) G.goal = null; return d.dead;
        }, { isaret: () => uz(h.pos, p) >= 14 ? rota(p) : null, yan: ['y4'] });
        // çekirdek aşırı yüklenir: kısa bir kaçış payı, sonra patlama
        G.ui.boss(null); G.ui.toast('Çekirdek patlıyor: uzaklaş', 1.8); G.audio.play('rumble', p, .8); let pt = 0, rz = 0;
        yield* bekle(G, s, dt => { tik(dt); pt += dt; if ((rz -= dt) < 0) { rz = .3; fx.ring(V(p.x, .1, p.z), 9, KIZIL, .35); fx.sparks(V(p.x, 2.2, p.z), 8, 10, CYAN); } St.cekirdek[i].guc(1 + pt); return pt > 1.7; });
        St.cekirdek[i].patlat(); patlat(p, 1.3); d.sil(); if (uz(h.pos, p) < 9 && h.pos.y < 6) h.hurt(12, V(p.x, 1, p.z), { big: true, unblock: true });
        for (const f of [...G.foes]) if (f.d?.sp && !f.dead && uz(f.pos, p) < 16) f.hit(160, f.aim(V()), { kind: 'l', poise: 260, dir: V(f.pos.x - p.x, 0, f.pos.z - p.z).normalize() });
        if (i === 0) { kuzYok = true; for (const f of G.foes) if (f.type === 'kuzgun' && !f.dead) f.stun?.(1); G.ui.toast('Enerji düştü: Kuzgunlar devre dışı', 3); }
        else if (i === 1) { zayif = true; for (const f of G.foes) if (f.d?.sp && !f.dead) f.stun?.(5); G.ui.toast('Zırh alanı çöktü: Sentineller zayıfladı', 3); }
        else { for (const f of [...G.foes]) if (f.d?.sp && !f.dead && !f.untouch && !AD[f.type]) { try { f.hit(f.hp + 1e5, f.aim(V()), { kind: 'l', poise: 999, dir: V(0, 0, 1) }); } catch { } } G.ui.toast('Ana enerji bağlantısı kesildi', 3.2); for (let j = 0; j < 3; j++) St.hat[j].durdur(); }
        H.say(`${i + 1} / 3`); G.drop(V(p.x, 3, p.z - 4), 5); s.music('m_fabrika'); s.as(6 + i);
      }
      H.tamam(1);
    }

    // ================= HEDEF 3 — cadı muhafızları: köprünün başındaki mührü tutanlar
    if (asm < 9) {
      const kb = V(K0.x - kd.x * 12, 0, K0.z - kd.z * 12); H.ac(2);
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, kb) < 24; }, { isaret: () => rota(kb) });
      yield* s.wave(['muhafiz', 'muhafiz', 'cadi_b', 'muhafiz', 'muhafiz', 'cadi_k', 'muhafiz', 'cadi_c', 'muhafiz', 'muhafiz', 'cadi_b'], { max: 4, tok: 2, hp: 1.5, mus: 'm_cadi', yer: [kb.x, kb.z, 14], her: tik });
      G.ui.toast('Mühür ikinci halkayı çağırıyor', 2.4); if (eng) { const q = V(K0.x + kd.x * 4, 5, K0.z + kd.z * 4); fx.burst(q, 6, MOR, .6, 1.1); G.audio.play('hex', q, .8); }
      yield* s.wave(['cadi_c', 'muhafiz', 'muhafiz', 'cadi_b', 'muhafiz', 'cadi_k', 'muhafiz', 'muhafiz', 'cadi_b'], { max: 4.5, tok: 3, hp: 1.7, mus: false, yer: [kb.x, kb.z, 14], her: tik });
      H.tamam(2); G.drop(h.pos.clone().add(V(0, 3, 3)), 6); s.as(9);
    }

    // ================= HEDEF 4 — kırık köprü: Loki mührü çözer, Thor boşluğun üstünden uçar
    if ((s.as() || 0) < 10) {
      H.ac(3); s.again = false; s.cut(true); s.music('m_fabrika'); temizle(G, null);
      h.show(true); h.pos.set(K0.x - kd.x * 3.2, 0, K0.z - kd.z * 3.2); h.yaw = ky; h.gr = true; h.cc = 'look'; L.dur(V(h.pos.x + ks.x * 2 - kd.x * .6, 0, h.pos.z + ks.z * 2 - kd.z * .6), ky); const mh = V(K0.x + kd.x * 4, 4, K0.z + kd.z * 4);
      if (eng) {
        s.shot({ p: [V(K0.x - kd.x * 8 - ks.x * 5, 1.5, K0.z - kd.z * 8 - ks.z * 5), V(K0.x - kd.x * 7 - ks.x * 4, 1.7, K0.z - kd.z * 7 - ks.z * 4)], l: V(K0.x + kd.x + ks.x, 3, K0.z + kd.z + ks.z), fov: [50, 46], d: 4 }); h.bak = mh;   // bakış perdeyle ikili arasına: büyüyü yapan Loki kadrajın kenarında kesiliyordu
        yield .7; L.buyu(mh, 'ac', { r: 2.3, n: V(-kd.x, 0, -kd.z) }); const e0 = eng; yield run(2.6, t => e0.k(1 - yum((t - .9) / 1.6)));   // şeritler perdeye varır, üç kilit halkası oturur; perde kilit açılırken söner (seidr.js)
        if (!s.sk) { fx.burst(mh, 6, MOR, .6, 1.2); fx.sparks(mh, 40, 14, MOR, { up: 4 }); G.audio.play('vanish', mh); }
      }
      eng?.sil(); eng = null; kapali = false;
      s.shot({ p: [V(K0.x - ks.x * 3, 3, K0.z), V((K0.x + K1.x) / 2 - ks.x * 6, 11, (K0.z + K1.z) / 2)], l: [V(K1.x, 2, K1.z), V(N.komuta.x, 12, N.komuta.z)], fov: [52, 46], d: 5.5, ap: 0 }); h.bak = V(N.komuta.x, 8, N.komuta.z);
      yield 4.8; h.bak = null; L.a.look = null; L.izle(); s.cut(false, .9);
      // geçiş: boşluğun üstünde üç rüzgâr halkası, karşı yakada bir Avcı Sentinel; varınca (havada da olsa) komuta merkezi sahnesi başlar
      const ara = uz(K0, K1), HL = [.2, .5, .8].map(k => V(K0.x + kd.x * ara * k, 7 + 5 * S(k * PI), K0.z + kd.z * ara * k)); let hz = 0;
      G.spawn('avci', K1.x, K1.z - kd.z * 1.5, { hp: .7 * zor(), del: 2 });
      s.ipucu('[jump] iki kez: uç. [dash] basılı tut: hızlan. [sink]: alçal', 9);
      yield* bekle(G, s, dt => { tik(dt); h.storm = Math.max(45, h.storm); if ((hz -= dt) < 0) { hz = .6; for (const q of HL) if (!q.g) fx.ring(q, 5, CYAN, 1.05, kd); } for (const q of HL) if (!q.g && V(h.pos.x, h.pos.y + 1.1, h.pos.z).distanceTo(q) < 5) { q.g = 1; G.audio.play('ready', null, .7); fx.shock(q, .7); h.storm = 100; } return (h.pos.x - K0.x) * kd.x + (h.pos.z - K0.z) * kd.z > ara - 4 && uz(h.pos, K1) < 14; }, { isaret: K1, r: 3 });
      // karşı yaka: komuta güvertesi (son keşif burada); merkeze yaklaşınca hologram sahnesi başlar
      yield* bekle(G, s, dt => { tik(dt); return uz(h.pos, N.komuta) < 6.5; }, { isaret: () => rota(N.komuta) });
      H.tamam(3); s.as(10);
    }

    // ================= KOMUTA MERKEZİ (komuta_merkezi) + HEIMDALL'IN ALARMI (heimdall_alarm) + Asgard'a dönüş
    {
      const kc = N.komuta, hp = N.holo, d = V(hp.x - kc.x, 0, hp.z - kc.z).normalize(), r = V(d.z, 0, -d.x), yw = Math.atan2(d.x, d.z), at = (f, y, sg) => V(kc.x + d.x * f + r.x * sg, y, kc.z + d.z * f + r.z * sg); let b = null;
      const kapat = () => { G.haunt = null; holoBit(G); St.holo.ac(false); };
      s.again = false; s.cut(true); temizle(G, null); for (const x of NS) x.sil(); NS.length = 0; H.kapat(); s.music('m_fabrika');
      h.show(true); h.pos.copy(at(-1, 0, -1.1)); h.yaw = yw; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.bak = V(hp.x, 5, hp.z); L.dur(at(-1.7, 0, 1.4), yw); L.a.look = V(hp.x, 5, hp.z);
      // içeri bakış: karanlık komuta merkezi, sönük projektör
      s.shot({ p: [at(-10, 1.3, 3.4), at(-6.5, 1.5, 2.6)], l: [V(hp.x, 2, hp.z), V(hp.x, 4.5, hp.z)], fov: [50, 45], d: 5 }); G.fade(0, 1);
      yield 2.4;
      // projektör yanar, dev siluet belirir
      St.holo.ac(true); b = holoAc(G, hp, yw + PI);
      if (!s.sk) { G.audio.play('hex', hp, .9); G.audio.play('rumble', null, .5); fx.light(V(hp.x, 4, hp.z), LM, 600, 1.2, 60); }
      s.shot({ p: [at(-5.5, .9, -4.2), at(-4.6, 1.1, -3.5)], l: [V(hp.x, 3, hp.z), V(hp.x, 6.6, hp.z)], fov: [58, 52], d: 5 });
      yield 2.8;
      const K = s.sahne({ kisi: { Loki: L.a, Viktor: b },
        genis: Kx => Kx.an === 'heimdall_alarm' ? { p: [at(4.6, 1.2, 2.2), at(3.8, 1.3, 1.8)], l: at(-1.3, 1.5, 0), fov: [44, 40] } : { p: [at(-6.2, 1.0, 3.6), at(-5.4, 1.2, 3.1)], l: [V(hp.x, 5.2, hp.z), V(hp.x, 6, hp.z)], fov: [56, 52] },
        on: {
          'komuta_merkezi#2': () => { b.jest?.('konus', .8); }, 'komuta_merkezi#4': () => { b.jest?.('dur', 1); }, 'komuta_merkezi#6': () => { b.jest?.('konus', .8); }, 'komuta_merkezi#8': () => { b.jest?.('kol', 1); },
          // hologram kapanır, Loki ekrana bakar
          'komuta_merkezi#9': function* () { s.shot({ p: [at(-7, 1.6, -4.8), at(-6.4, 1.7, -4.2)], l: V(hp.x, 4, hp.z), fov: [54, 50], d: 3 }); b.holoKapat(); yield 1.5; kapat(); if (!s.sk) fx.burst(V(hp.x, 4, hp.z), 5, MAGE, .5, 1); L.a.look = V(hp.x, 2.4, hp.z); h.bak = V(hp.x, 2.4, hp.z); yield 1; },
          // tam o sırada Heimdall bağlanır: alarm
          'heimdall_alarm': () => { let z = 0; s.music('m_kusatma'); if (!s.sk) { G.audio.play('horn', null, .7); G.cam.shake(.35); } G.haunt = dt => { if ((z -= dt) < 0) { z = .9; fx.light(at(0, 5, 0), [1, .12, .06], 520, .5, 50); fx.light(at(-6, 4, 0), [1, .12, .06], 300, .5, 40); } }; }
        } });
      yield* s.oyna('g07', 'komuta_merkezi', K); kapat();
      yield* s.oyna('g07', 'heimdall_alarm', K); s.bit(K); G.haunt = null;
      // dönüş: Thor çekici kaldırır, Bifröst ikisini birden alır
      h.cc = 'call'; h.go('cine'); /* klip baştan oynar: toplanır, çekici göğe kaldırır (eskiden süre dolmuş olduğundan hiç kalkmıyordu) */ if (!s.sk) { G.audio.play('thunder', null, .7); fx.bolt(V(h.pos.x, 30, h.pos.z), V(h.pos.x, 2.4, h.pos.z), { w: .12, k: 8, seg: 40, jag: .1, life: .3, br: 3 }); }
      s.shot({ p: [at(3.6, 1.1, -3.2), at(3.0, 1.2, -2.6)], l: at(-1.2, 2.2, 0), fov: [42, 46], d: 2 }); yield 1.1;
      yield* bifrost(G, s, undefined, { kim: [L.a], p: h.pos.clone(), yaw: h.yaw, tunel: false, inis: false, bekle: 1 });
      s.cut(false, 0); G.fd = 1; G.fade(1, 9); G.ui.hud(false);
    }
    yield* gTamam(G, s, 'g07');
  } finally { for (const x of NS) x.sil(); eng?.sil(); holoBit(G); try { St?.holo.ac(false); } catch { } tl.kp = 1.2; tl.hide(); G.ui.boss(null); telef(G); }
}

// ================================================================= YAN GÖREV 4 — Heimdall'ın Göremediği Yer
// giris (sözsüz): Heimdall'ın bakışının ulaşmadığı parça; Thor üç enerji kalıntısını inceler (gorus: Heimdall bağlantıdan); kalıntılar Viktor'un
// gizli enerji kapısını açığa çıkarır (kapi).
function* yan4(G, s, Y) {
  const h = G.hero, fx = G.fx, St = G.world.w.set, p0 = Y.p, uzk = G.uzak ? [...G.uzak] : null, ob = 'Heimdall\'ın Göremediği Yer';
  const ds = V(p0.x, 0, p0.z).normalize(), yn = V(ds.z, 0, -ds.x), kp = V(p0.x - 5, 0, p0.z), ky = 4.9;   // setin geçidi: ışığın 5 m batısında, 4,9 m yukarıda, +x'e bakar (SET-NOTLARI)
  const IZ = [[-7, 5], [-1.5, -8], [1, 8]].map(([f, g]) => { const q = V(p0.x + ds.x * f + yn.x * g, 0, p0.z + ds.z * f + yn.z * g); G.world.collide(q, 1); return q; }), bit = [0, 0, 0]; let t = 0, z = 0, kk = 0, acik = false;
  // kalıntılar: boşlukta asılı yeşil-beyaz tozlar; incelenen kalıntı kapıya doğru akar
  const toz = dt => { t += dt; z -= dt; IZ.forEach((q, i) => { if (R() < (bit[i] ? .25 : .8)) { const a = R() * 6.28, r = R() * 1.3; fx.p(3, q.x + S(a) * r, .2 + R() * 2.6, q.z + C(a) * r, bit[i] ? (kp.x - q.x) * .25 : 0, .5 + R(), bit[i] ? (kp.z - q.z) * .25 : 0, 1.6, .06, .01, .2, -.2, bit[i] ? MAGE : [.9, 1.6, 1.2]); } }); if (z < 0) { z = 1.3; IZ.forEach((q, i) => { if (!bit[i]) { fx.ring(V(q.x, .08, q.z), 1.7, MAGE, .9); fx.light(V(q.x, 1.4, q.z), LM, 120, 1.3, 16); } }); if (kk > 0) fx.light(V(kp.x, ky, kp.z), LM, 300 * kk, 1.3, 30); }
    if (kk > 0 && R() < kk) { const a = R() * 6.28; fx.p(3, kp.x + S(a) * 1.4 * R(), R() * 6, kp.z + C(a) * 1.4 * R(), 0, 2.4, 0, 1, .07, .01, 0, 0, MAGE); } };
  try {
    uzak(G, ['Heimdall', 'Tyr']);
    // giris: sözsüz bakış
    s.again = false; s.cut(true); h.cc = 'look'; h.bak = V(kp.x, ky, kp.z);
    s.shot({ p: [V(p0.x - ds.x * 13 + yn.x * 7, 5.5, p0.z - ds.z * 13 + yn.z * 7), V(p0.x - ds.x * 9 - yn.x * 6, 2.2, p0.z - ds.z * 9 - yn.z * 6)], l: [V(p0.x, 1.5, p0.z), V(kp.x, ky - 1, kp.z)], fov: [52, 46], d: 6, ap: 0 });
    if (!s.sk) { G.ui.chapter('Yan Görev 4', ob, 'Gerçeklikler Arasındaki Boşluk'); G.audio.play('gong', null, .5); }
    yield run(4.6, (tt, dt) => toz(dt)); h.bak = null; s.cut(false, .8);
    // üç kalıntı: yanına varınca çekiç kalıntıyı çözer
    for (let n = 0; n < 3; n++) {
      s.obj(ob, `${n ? '' : 'Heimdall\'ın görüşü buraya ulaşmıyor. '}Enerji kalıntılarını incele: ${n} / 3`); let i = -1;
      yield* bekle(G, s, dt => { toz(dt); i = IZ.findIndex((q, j) => !bit[j] && uz(h.pos, q) < 1.9 && h.pos.y < 2.5); return i >= 0; }, { isaret: () => IZ.filter((q, j) => !bit[j]).sort((p, q) => uz(p, h.pos) - uz(q, h.pos))[0], r: 1.8 });
      const q = IZ[i], el = V(q.x, 1.2, q.z); bit[i] = 1; fx.bolt(V(h.pos.x, h.pos.y + 1.2, h.pos.z), el, { w: .05, k: 5, seg: 24, jag: .08, life: .4 }); fx.burst(el, 2.4, MAGE, .5, 1); fx.sparks(el, 24, 9, MAGE, { up: 4 }); fx.bolt(el, V(kp.x, ky, kp.z), { w: .06, k: 6, c: MAGE, seg: 40, jag: .06, life: .9 }); G.audio.play('hex', el, .8); G.audio.play('ready', null, .5); G.cam.shake(.2);
      if (n === 0) soz(G, s, 'y4', 'gorus');   // Thor araştırırken Heimdall bağlantıdan konuşur
    }
    s.obj(ob, 'Kalıntılar bir yeri gösteriyor'); yield* bekle(G, s, dt => { toz(dt); return sustu(s); });
    // kapi: gizli enerji kapısı açığa çıkar
    s.again = false; s.cut(true); s.obj(); acik = true;
    h.pos.set(kp.x - ds.x * 7, 0, kp.z - ds.z * 7); G.world.collide(h.pos, .8); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.yaw = Math.atan2(kp.x - h.pos.x, kp.z - h.pos.z); h.cc = 'look'; h.bak = V(kp.x, ky, kp.z);
    for (const L of G.yol || []) L.dur(V(h.pos.x - yn.x * 2.2 - ds.x, 0, h.pos.z - yn.z * 2.2 - ds.z), h.yaw);   // kameranın öbür yanında: başı kapının önünü örtüyordu
    s.shot({ p: [V(h.pos.x - ds.x * 4.4 + yn.x * 1.1, 1.7, h.pos.z - ds.z * 4.4 + yn.z * 1.1), V(h.pos.x - ds.x * 3.6 + yn.x * .95, 1.8, h.pos.z - ds.z * 3.6 + yn.z * .95)], l: V(kp.x, ky - 1.1, kp.z), fov: [50, 44], d: 4 });   // Thor'un omzunun üstünden (eski yerinde Thor kadraj dışında kalıyordu)
    if (!s.sk) { G.audio.play('rumble', null, .7); G.cam.shake(.4); for (const q of IZ) fx.bolt(V(q.x, 1.2, q.z), V(kp.x, ky, kp.z), { w: .07, k: 7, c: MAGE, seg: 40, jag: .08, life: 1.1 }); }
    yield run(3, (tt, dt) => { kk = yum(tt / 2.6); St.gizliKapi.goster(kk); toz(dt); }); kk = 1; St.gizliKapi.goster(1);
    const K = s.sahne({ nesne: { kapi: { p: [V(kp.x - ds.x * 5 - yn.x * 2, 1.4, kp.z - ds.z * 5 - yn.z * 2), V(kp.x - ds.x * 3.6 - yn.x * 1.4, 1.8, kp.z - ds.z * 3.6 - yn.z * 1.4)], l: V(kp.x, ky, kp.z), fov: [46, 40] } } });
    G.haunt = dt => toz(dt); yield* s.oyna('y4', 'kapi', K); s.bit(K); G.haunt = null;
    for (const L of G.yol || []) L.izle(); s.cut(false, .8);
    yanBitti(G, 'y4');
  } finally { G.haunt = null; uzak(G, uzk); s.obj(); if (!acik) St.gizliKapi.goster(0); }
}
yanKaydet('y4', yan4);
