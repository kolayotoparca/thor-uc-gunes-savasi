// Loki'nin savaş aklı: yol arkadaşı Loki (gortak.js yoldas) dövüşte boş durmaz. Konum alır, hedef seçer, yeteneklerini bekleme süreleriyle sırayla kullanır.
// Yetenekler: zümrüt hançer (uzaktan tek hedef; her üçüncü atış yelpaze), büyü kalkanı (Thor'u saran, belirli hasarı emen yeşil-altın kabuk),
// suretler (düşmanı üstüne çeken yanılsamalar), bağ halkası (alan: yerine bağlar, en yakın ikisini sersemletir), çift hançer (dibine gireni biçer, sonra ışınlanır),
// çatının büyüleri (L.buyu: sasirt / bagla / cevir, uygun anda) ve birleşik vuruş (hançerin işaretlediği hedefe Thor ağır vurunca yıldırım yakındakilere sıçrar).
// Geri çekilir: görev kendi L.buyu / L.isinla çağrısını yapınca, ara sahnede, çarpışmada (G.clash), L.dur / L.git kipinde, Loki gizliyken, model yokken (vekil).
// Görev için: L.savas = false (hepsini kapatır), e.lokiYok = true (o düşmana dokunmaz). Sayılar LOKI'de; ölçüm L.sv.hs = { h: verdiği hasar, em: kalkanın emdiği, n: { yetenek: kaç kez } }.
// Boss'a karşı: hançer (hasar x LOKI.boss.dm, aşama eşiğinin üstünde kalır), açık bırakma (boss'un kendi sasirt kancası + iz), suretle bir saldırısını boşa harcatma,
// ağır darbeden hemen önce Thor'a kalkan, çağırdığı küçüklere sasirt / bagla; cevir ve çift hançer boss'a uygulanmaz, darbe alanından ışınlanarak çıkar.
// Denge kuralı: boss'u ve iri düşmanı öldürmez (canı %10'un altına indirmez); yalnız kuzgunu ve muhafızı bitirir. Uyarlanan'a hasar vermez (uyumunu bozmasın).
import * as T from 'three'; import { pose } from './rig.js'; import { PO } from './allies.js'; import { isikMat } from './kit.js'; import { MAGE, LM, CYAN, LC } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, R = Math.random, vr = f => (R() * 2 - 1) * f, cl = T.MathUtils.clamp, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(S(a), C(a)), uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ALT = [1.9, 1.25, .38], YA = [1.05, 1.95, .50], QY = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), _v = V(), _w = V();
// denge sayıları: cd bekleme (sn), dm hasar. Zorluk: kalkanın emdiği ve bekleme süreleri ZK ile ölçeklenir (çırakta cömert, efsanede cimri)
export const LOKI = { hancer: { cd: 1.5, dm: 16, men: 30 }, yelpaze: { her: 3, dm: 10 }, kalkan: { cd: 36, sn: 6, em: 52, can: .4, agir: .2 }, suret: { cd: 30, sn: 7 }, halka: { cd: 22, r: 6.5, bag: 4, ser: 1.4, dm: 6 }, sasirt: { cd: 15 }, bagla: { cd: 16 }, cevir: { cd: 55, sn: 9 }, yakin: { cd: 6, dm: 10 }, isin: { cd: 4.5 }, birlesik: { cd: 5, dm: 16, zincir: 14, esik: 18 }, taban: .1, ufak: 100,
  // boss'a karşı: hasar çarpanı, açık bırakma (boss'un kendi sasirt kancası: kısa sendeleme / sersemleme) beklemesi ve süresi, boss'tan uzak durma payı
  boss: { dm: .6, hancerCd: 1.45 /* boss dövüşünde hançer seyrek */, acik: { cd: 60, sn: 1 }, uzak: 9.5, suret: 55 /* boss'a suret beklemesi */, kalkanCd: 2.2, kalkanEm: .5 /* boss dövüşünde kalkan seyrek ve ince */, ara: 14 /* büyük büyüler arası */, bir: 12 /* boss'ta birleşik vuruş beklemesi */ } };
const ZK = { cirak: 1.25, bekci: 1, efsane: .8 };
// ---------------------------------------------------------------- duruşlar (göğüs uzayı; sağ el eksi x). haz: dövüş duruşu, ger/at: hançer atışı, kl: kalkan, sr: suret, hk: halka, b: çift hançer
const HZ = { h: [0, -.10, .01, .06, -.38, 0], s: [.08, .12, 0], c: [.06, .18, 0], n: [-.08, .10, 0], R: [-.30, -.27, .13], W: [-.10, .22, .97], L: [.15, .0, .40], Lq: [0, 0, 0], g: 0, eR: .5, eL: .55, FR: [-.21, .09, -.24, 0, -.65], FL: [.15, .09, .21, 0, .08], k: .95, sl: .95, tR: 0, tL: 0 }, DK = { FR: [-.14, .09, -.06, 0, -.3], FL: [.14, .09, .06, 0, .25] };
const P = {
  haz: pose(HZ),
  ger: pose({ ...HZ, h: [0, -.07, -.04, -.02, -.62, 0], s: [-.02, -.18, 0], c: [-.06, -.34, 0], n: [.02, .55, 0], R: [-.36, .20, -.10], W: [-.2, .55, -.8], L: [.16, .02, .44], eR: .7, FR: [-.19, .09, -.26, 0, -.75], FL: [.13, .09, .20, 0, .05] }),
  at: pose({ ...HZ, h: [0, -.10, .10, .10, .18, 0], s: [.10, .16, 0], c: [.10, .36, 0], n: [-.04, -.30, 0], R: [-.06, .06, .56], W: [0, .05, 1], L: [.30, -.24, -.02], eR: .2, FR: [-.19, .10, -.30, -.3, -.4], FL: [.14, .09, .34, 0, .05], tR: .5 }),
  kl0: pose({ ...HZ, ...DK, h: [0, -.05, 0, 0, 0, 0], s: [.03, 0, 0], c: [.04, 0, 0], n: [.10, 0, 0], R: [-.07, -.04, .28], W: [0, 1, .1], L: [.07, -.04, .28], eR: .6, eL: .6, k: .2, sl: .2 }),
  kl1: pose({ ...HZ, ...DK, h: [0, -.03, .02, -.04, 0, 0], s: [-.02, 0, 0], c: [-.10, 0, 0], n: [-.16, 0, 0], R: [-.24, .22, .42], W: [0, .9, .45], L: [.24, .22, .42], eR: .3, eL: .3, k: .05, sl: .05 }),
  sr0: pose({ ...HZ, ...DK, h: [0, -.06, 0, .04, 0, 0], s: [.06, 0, 0], c: [.08, 0, 0], n: [.26, 0, 0], R: [.06, -.06, .25], W: [.4, .8, .3], L: [-.06, -.10, .24], eR: .7, eL: .7 }),
  sr1: pose({ ...HZ, ...DK, h: [0, -.02, .02, -.05, 0, 0], s: [-.04, 0, 0], c: [-.12, 0, 0], n: [-.12, 0, 0], R: [-.52, .02, .10], W: [-.6, .5, .6], L: [.52, .02, .10], eR: .2, eL: .2, k: .1, sl: .1 }),
  hk0: pose({ ...HZ, h: [0, -.02, 0, -.05, -.15, 0], c: [-.10, -.10, 0], n: [-.25, 0, 0], R: [-.18, .50, .10], W: [0, 1, .05], L: [.26, -.14, .22], eR: .2 }),
  hk1: pose({ ...HZ, h: [0, -.26, .06, .30, 0, 0], s: [.22, 0, 0], c: [.24, .08, 0], n: [-.30, 0, 0], R: [-.10, -.36, .44], W: [0, -.85, .5], L: [.32, -.18, .12], FR: [-.19, .09, -.30, -.35, -.5], FL: [.15, .09, .30, 0, .1], tR: .6 }),
  b0: pose({ ...HZ, h: [0, -.10, -.02, .04, -.55, 0], c: [.04, -.36, 0], n: [0, .5, 0], R: [-.46, .06, 0], W: [-.8, .25, .5], L: [.18, 0, .36] }),
  b1: pose({ ...HZ, h: [.02, -.12, .14, .10, .35, 0], s: [.10, .2, 0], c: [.08, .5, 0], n: [0, -.45, 0], R: [.20, -.04, .42], W: [.85, .1, .5], L: [.30, -.16, .02], FL: [.14, .09, .36, 0, 0] }),
  b2: pose({ ...HZ, h: [0, -.12, .20, .12, -.25, 0], c: [.10, -.30, 0], n: [0, .3, 0], R: [-.34, -.10, .05], W: [-.5, .3, .8], L: [.02, .02, .58], eL: .1, FL: [.14, .09, .44, 0, 0] }),
}; for (const k in P) { P[k].len = 1e9; P[k].id = 'lk_' + k; }
// ---------------------------------------------------------------- kaynaklar: hançer örgüsü, Thor'un kabuğu, yer mühürleri, suret havuzu, arayüz satırı. Bir kez kurulur; G.clear'dan sonra da durur
const hancerGeo = () => {
  const p = [], u = [], uc = (a, b, c, k) => { p.push(...a, ...b, ...c); for (const q of [a, b, c]) u.push(k, cl(q[2], 0, 1)); }, halka = (z, w, t) => [[w, 0, z], [0, t, z], [-w, 0, z], [0, -t, z]];
  const A = halka(0, .05, .022), B = halka(.2, .085, .03), tip = [0, 0, 1], dip = [0, 0, -.36]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; uc(A[i], A[j], B[j], .1); uc(A[i], B[j], B[i], .1); uc(B[i], B[j], tip, .1); }
  const G0 = [[.24, 0, 0], [-.24, 0, 0]], G1 = halka(0, 0, .05).filter((_, i) => i % 2), G2 = [[0, 0, .05], [0, 0, -.05]]; for (const a of G0) for (const b of G1) for (const c of G2) uc(a, b, c, .6);   // siper: yassı sekizyüzlü
  const H = halka(-.02, .03, .03); for (let i = 0; i < 4; i++) uc(H[i], H[(i + 1) % 4], dip, .9);                                                                                              // kabza
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
};
const HFRAG = 'float e=pow(1.-vF,1.5),b=step(vU.x,.3),uc=smoothstep(0.,.9,vU.y);vec3 c=mix(vec3(1.7,1.05,.26),vec3(.16,1.6,.50),b*(.35+.65*uc))*(.30+1.15*e+.45*b*uc);c*=.85+.15*sin(uTime*23.+vU.y*9.);gl_FragColor=vec4(c*uK,1.);';
function kaynak(G) {
  if (G.lkK) return G.lkK; const g = hancerGeo(), K = G.lkK = { han: [], sur: [], kal: null, kab: G.fx.shell(YA), muh: [G.fx.sigil(YA), G.fx.sigil(MAGE)], el: null, pip: [], yz: null };
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(g, isikMat(G, HFRAG)); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; G.eng.fx.add(m); K.han.push(m); }
  if (typeof document !== 'undefined') { const b = document.querySelector('#stat .bars'); if (b) { const e = K.el = document.createElement('div'); e.id = 'lk'; e.className = 'no'; e.innerHTML = '<b>Loki</b>' + ['kalkan', 'suret', 'halka', 'buyu'].map(k => `<i data-k="${k}"></i>`).join('') + '<em></em>'; b.prepend(e); K.pip = [...e.querySelectorAll('i')]; K.yz = e.querySelector('em'); } }
  return K;
}
// Thor'un aldığı hasarın önüne kalkan: hero.hurt bir kez sarılır, kalkan yokken olduğu gibi geçer (çarpanlar hero.hurt ile aynı)
function kalkanKanca(G) {
  const h = G.hero; if (h.lkH) return; const eski = h.lkH = h.hurt;
  h.hurt = function (d, from, o = {}) {
    const k = G.lkK?.kal; if (!k || k.hp <= 0 || k.kir || this.inv > 0 || from && this.st === 'dash' && this.t < .32 || this.st === 'dead' || G.cine || this.st === 'ult' || this.st === 'blink' || this.st === 'clash' && !o.force || this.st === 'shield' && !o.unblock) return eski.call(this, d, from, o);
    const m = G.diff.dmg * (G.mercy || 1) * (this.god > 0 ? .5 : 1) * (this.odin ? .72 : 1) * (1 - .035 * (G.gel?.sv.zir || 0)), e = d * m; if (!(e > 0)) return eski.call(this, d, from, o);
    if (e <= k.hp) { k.em(e, from, false); this.inv = Math.max(this.inv, .22); return false; }   // tümü emildi: can da duruş da bozulmaz
    const kalan = (e - k.hp) / m; k.em(k.hp, from, true); return eski.call(this, kalan, from, o);
  };
}

export function lokiSavasKur(G, L) {
  const a = L.a; if (!a || a.sahte || L.sv || L.k !== 'loki') return L;   // vekil (model yok): özerk davranış yok
  const h = G.hero, fx = G.fx, K = kaynak(G), t0 = L.tik, b0 = L.buyu, i0 = L.isinla, br0 = L.birak, u0 = a.update;
  const cd = { hancer: 1, kalkan: 0, suret: 8, halka: 5, sasirt: 2, bagla: 4, cevir: 18, yakin: 0, isin: 0, buyuk: 0, bir: 0, acik: 14, bsuret: 20 }, zk = () => ZK[G.diffK] || 1, dusuk = () => G.eng.qk === 'dusuk';
  const mesgul = () => !!G.sdr?.mesgul?.(L) /* seidr.js: büyü jesti sürüyor */, ses = (n, p, k) => G.audio.play(n, p, k), don = (y, dt, k = 6) => { a.yaw += cl(wrap(y - a.yaw), -k * dt, k * dt); }, yon = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), gogus = () => V(a.pos.x, a.pos.y + 1.35, a.pos.z), elN = (n = 'handR', u = 0) => a.rig.world(n, V(0, -.03, .06 + u));
  const bak = v => { a.look = sv.lk = v; };
  const yaz = (t, p) => { G.ui.pop(t, p || V(a.pos.x, a.pos.y + 2.1, a.pos.z), 'lg'); sv.yzS = t; sv.yzT = 2.6; };
  // ---- düşman okuma
  const canli = e => !e.dead && !e.free && !e.untouch && !e.cevrik && !e.kopya && !e.dost && !e.pasif && !e.uyku && !e.lokiYok && !(e.t < 0) && e.st !== 'drop' && e.st !== 'kalk' && (e.d?.sp || e.type === 'kuzgun');
  const yerde = e => !!e.d?.sp && !e.flyer && !e.d.hv, ufak = e => e.type === 'kuzgun' || !e.boss && e.maxHp <= LOKI.ufak * G.diff.hp, uzakci = e => !!(e.flyer || e.d?.far || 'halk' in e && !e.halk), taban = e => { if (ufak(e)) return 0; let t = LOKI.taban; if (e.boss) { const l = e.lim?.[e.li]?.[0]; if (l > 0) t = Math.max(t, l + .004); if (e.ozel && e.yariO === 0 && e.hp > e.maxHp * .5) t = Math.max(t, .504); } return t; } /* boss: sıradaki aşama eşiğinin (cadı lim, Sentinel yarı can) altına Loki indirmez */, tabanda = e => !ufak(e) && e.hp <= e.maxHp * taban(e) + 12;
  const arkada = e => { const x = e.pos.x - h.pos.x, z = e.pos.z - h.pos.z, d = Math.hypot(x, z) || 1; return d < 13 && (x * S(h.yaw) + z * C(h.yaw)) / d < -.25; };
  const vuracak = e => e.st === 'atk' && (!!e.tehdit?.(h) || ['laser', 'mortar', 'tara', 'bombard', 'avuc', 'capraz'].includes(e.at) && e.A && e.t < e.A.hit - .25);
  const agir = e => { if (e.st !== 'atk') return false; if (e.vz) { for (const v of e.vz) { const d = (v.t - e.t) / (e.hz || 1), q = v.p || e.pos; if (d > .3 && d < 1 && Math.hypot(h.pos.x - q.x, h.pos.z - q.z) < v.r + 1.5) return true; } return false; } const d = e.A ? e.A.hit - e.t : -1, q = e.ap || e.pos; return d > .3 && d < 1 && ['slam', 'sweep', 'back', 'stomp', 'leap', 'sarsinti', 'atil', 'dalis', 'seri'].includes(e.at) && uz(q, h.pos) < 7.5 * (e.s || 1); };
  // hançerin saplanacağı yer: devde gövdenin Loki'ye bakan yüzü (göz değil: göz vuruşu Thor'un işi), ötekilerde nişan noktası
  const nokta = (e, p = a.pos) => e.rig && (e.rad || 0) > 1 ? e.near(V(p.x, e.pos.y + 2.1 * (e.s || 1), p.z), V()) : e.aim(V());
  // ---- hasar: Loki'nin vuruşu. İri düşmanda can tabanı (öldüren darbe Thor'un), sayı yeşil yazılır, Thor'un hasar sayacına karışmaz
  const vur = (e, dm, p, dir, poise) => {
    if (!e || e.dead || e.free || e.untouch || e.cevrik || typeof e.hit !== 'function' || e.type === 'uyar') return 0; const tb = taban(e); if (tb && e.hp <= e.maxHp * tb + 1) return 0; if (e.boss) dm *= LOKI.boss.dm;
    if (e.rig && (e.rad || 0) > 1) { const g = e.aim(_v); if (g.distanceTo(p) < 2 * e.s) p = V(p.x, g.y - 2.05 * e.s, p.z); }   // göz vuruşu Thor'un işi: hasar noktası gözün altında kalır
    const st = G.stat, d0 = st.dealt, ui = G.ui, dg = ui.dmg, f0 = e.floor; let v = 0; if (tb) e.floor = Math.max(f0 || 0, tb); ui.dmg = (x, q) => { if (x >= 1) ui.num(Math.round(x), q, 'lk'); };
    try { e.hit(dm * (e.type === 'kuzgun' ? 2 : 1), p, { kind: 'l', poise: poise ?? dm * .6, dir }); } finally { ui.dmg = dg; if (tb) e.floor = f0; v = st.dealt - d0; st.dealt = d0; } sv.hs.h += v; e.lkHp = e.hp; return v;
  };
  const say = k => { sv.hs.n[k] = (sv.hs.n[k] || 0) + 1; };
  // ---- iş (yetenek) yürütücüsü: adim = [[an, işlev], …]; her: her karede; son: toplam süre
  const basla = (ad, e, son, adim, her) => { sv.is = { ad, e, t: 0, i: 0, son, adim, her }; a.v = 0; sv.gid = false; say(ad); }, bitir = () => { sv.is = null; sv.gz = .35 + R() * .5; if (sv.st === 'savas' && a.p !== P.haz) a.set(P.haz, .35); };
  const bossVar = () => sv.D.some(e => e.boss), buyuk = (k, c) => { const b = bossVar(); cd[k] = c / (k === 'kalkan' ? zk() / (b ? LOKI.boss.kalkanCd : 1) : 1) * (.9 + R() * .25); if (k !== 'kalkan') cd.buyuk = b ? LOKI.boss.ara : 4.5; };

  // ================================================================= hançer
  const hancerAt = (e, n) => {
    const o = elN('handR', .3), L0 = sv.D.filter(f => f !== e && f.type !== 'uyar' && !tabanda(f) && uz(f.pos, a.pos) < LOKI.hancer.men).sort((p, q) => uz(p.pos, e.pos) - uz(q.pos, e.pos)), H = n > 1 ? [e, L0[0] || e, L0[1] || e] : [e];
    H.forEach((f, i) => { const m = K.han.find((x, j) => j > 1 && !x.visible); if (!m) return; const q = nokta(f), d = V().subVectors(q, o).normalize(); if (n > 1) d.applyAxisAngle(V(0, 1, 0), (i - 1) * .34).add(V(0, .12, 0)).normalize();
      m.visible = true; m.scale.setScalar(.8); m.material.uniforms.uK.value = 1.7; sv.ok.push({ m, p: o.clone(), q: o.clone(), v: d.multiplyScalar(n > 1 ? 30 : 38), e: f, t: -i * .05, dm: n > 1 ? LOKI.yelpaze.dm : LOKI.hancer.dm, hz: n > 1 ? 30 : 38, g: n > 1 }); });
    fx.glow(o, .5, YA, .14, 1.3); fx.sparks(o, 6, 5, YA); ses('throw', o, .7); sv.elK[0] = -.25;   // sağ eldeki hançer gitti: az sonra yenisi belirir
  };
  const hancer = e => { const n = ++sv.hn % LOKI.yelpaze.her === 0 ? 3 : 1; cd.hancer = LOKI.hancer.cd * (bossVar() ? LOKI.boss.hancerCd : 1) * (.85 + R() * .4) + (n > 1 ? .5 : 0);
    basla(n > 1 ? 'yelpaze' : 'hancer', e, .64, [[0, () => { a.set(P.ger, .14); sv.elP = 2.4; }], [.21, () => a.set(P.at, .07)], [.27, () => { if (canli(e)) hancerAt(e, n); }], [.47, () => a.set(P.haz, .32)]]); };
  const okTik = dt => {
    for (let i = sv.ok.length; i--;) { const o = sv.ok[i], e = o.e; o.t += dt; if (o.t < 0) continue; const q = e && !e.dead && !e.free ? nokta(e, o.p) : null; let vurdu = false;
      if (q) { const d = _w.subVectors(q, o.p), l = d.length(); if (l < o.hz * dt + (e.flyer ? .9 : .45)) vurdu = true; else o.v.lerp(d.multiplyScalar(o.hz / l), Math.min(1, dt * (5 + o.t * 30))).setLength(o.hz); }
      if (vurdu) { const dir = o.v.clone().setY(0).normalize(), v = vur(e, o.dm, q, dir); fx.sparks(q, 10, 8, YA, { dir: dir.clone().negate(), cone: .9 }); fx.glow(q, .8, MAGE, .16, 1.7); fx.ring(q, 1.1, YA, .3, dir); fx.light(q, LM, 34, .2, 9); ses(v ? 'sapla' : 'clang', q, .5); if (v) izle(e); }
      else { o.p.addScaledVector(o.v, dt); const m = o.m; m.position.copy(o.p); m.lookAt(_v.copy(o.p).add(o.v)); m.rotateZ(o.t * 26); fx.bolt(o.q, o.p, { w: .05, k: 3.4, c: MAGE, seg: 2, jag: 0, life: .2, re: 9 }); o.q.copy(o.p); fx.p(3, o.p.x, o.p.y, o.p.z, vr(.6), vr(.6), vr(.6), .4, .07, .01, 1, 0, R() < .5 ? YA : ALT); fx.p(2, o.p.x, o.p.y, o.p.z, 0, 0, 0, .07, .3, .1, 0, 0, YA); }
      if (vurdu || o.t > 1.5 || o.p.y < .04) { if (!vurdu) fx.sparks(o.p, 5, 4, MAGE); o.m.visible = false; sv.ok.splice(i, 1); } }
  };
  // ---- birleşik vuruş: hançerin izi 6 sn durur; Thor o hedefe ağır vurursa iz patlar, yıldırım en yakın iki düşmana sıçrar
  const izle = e => { if (!sv.iz.includes(e)) sv.iz.push(e); e.lkIz = G.time + 6; e.lkHp = e.hp; };
  const izTik = dt => {
    for (let i = sv.iz.length; i--;) { const e = sv.iz[i]; if (e.dead || e.free || G.time > e.lkIz) { sv.iz.splice(i, 1); continue; } const d = (e.lkHp ?? e.hp) - e.hp; e.lkHp = e.hp;
      if ((e.lkZ = (e.lkZ || 0) - dt) < 0) { e.lkZ = .55; const q = e.aim(V()), n = V().subVectors(G.eng.cam.position, q).normalize(); fx.ring(q, .9 * Math.max(1, e.rad || 1), ALT, .5, n); fx.glow(q, .5, ALT, .3, 1.2); }
      if (d >= LOKI.birlesik.esik && cd.bir <= 0 && !G.cine) { cd.bir = e.boss ? LOKI.boss.bir : LOKI.birlesik.cd; sv.iz.splice(i, 1); e.lkIz = 0; const q = e.aim(V()), Y = sv.D.filter(f => f !== e && uz(f.pos, e.pos) < 14).sort((p, r) => uz(p.pos, e.pos) - uz(r.pos, e.pos)).slice(0, 2);
        fx.burst(q, 2.4 * Math.max(1, e.rad || 1), YA, .4, .9); fx.sparks(q, 24, 12, ALT, { up: 3 }); fx.light(q, LM, 260, .35, 22); ses('crack', q, .8); ses('hex', q, .6); G.ui.pop('Birleşik vuruş', V(q.x, q.y + .8, q.z), 'lg'); say('birlesik'); vur(e, LOKI.birlesik.dm, q, V(0, 0, 1), 30);
        for (const f of Y) { const r = nokta(f, e.pos); fx.bolt(q, r, { w: .06, k: 6, c: CYAN, seg: 32, jag: .11, br: 2, life: .34 }); fx.bolt(q, r, { w: .03, k: 5, c: MAGE, seg: 32, jag: .16, life: .42 }); fx.burst(r, 1.5, MAGE, .3, .8); vur(f, LOKI.birlesik.zincir, r, V(f.pos.x - e.pos.x, 0, f.pos.z - e.pos.z).normalize(), 24); } } }
  };

  // ================================================================= büyü kalkanı
  const kalkanAc = () => {
    const em = LOKI.kalkan.em * zk() * (bossVar() ? LOKI.boss.kalkanEm : 1), c = V(h.pos.x, h.pos.y + 1.05, h.pos.z), o = elN('handL'), k = K.kal = sv.kal = { hp: em, max: em, t: 0, sn: LOKI.kalkan.sn, kir: 0, vk: 0, n: V(0, 0, 1),
      em(e, from, kirildi) { k.hp -= e; sv.hs.em += e; k.vk = 1; const q = V(h.pos.x, h.pos.y + 1.05, h.pos.z); if (from) k.n.subVectors(from, q).normalize(); else k.n.set(S(h.yaw), .2, C(h.yaw)).normalize(); const p = q.clone().addScaledVector(k.n, 1.5);
        fx.sparks(p, 14, 9, YA, { dir: k.n, cone: 1 }); fx.light(p, LM, 150, .22, 14); ses('block', p, .7); G.ui.num(Math.round(e), V(p.x, p.y + .5, p.z), 'lk'); if (kirildi || k.hp <= .5) { k.hp = 0; k.kir = .4; fx.burst(q, 3.4, YA, .45, 1); fx.sparks(q, 34, 13, ALT, { up: 3 }); fx.ring(V(q.x, .08, q.z), 4, YA, .5); ses('break', q, .8); G.ui.pop('Kalkan kırıldı', V(q.x, q.y + 1.3, q.z), 'lg'); } } };
    fx.bolt(o, c, { w: .07, k: 6, c: YA, seg: 32, jag: .07, br: 1, life: .5 }); fx.bolt(elN('handR'), c, { w: .05, k: 5, c: MAGE, seg: 32, jag: .1, life: .5 }); fx.burst(c, 2.6, YA, .5, .8); fx.ring(V(c.x, .08, c.z), 3.2, YA, .7); fx.light(c, LM, 280, .5, 22); fx.sparks(c, 20, 8, ALT, { up: 3 }); ses('shieldUp', c, .9); ses('hex', o, .7); yaz('Büyü kalkanı', V(c.x, c.y + 1.4, c.z));
  };
  const kalkan = () => { buyuk('kalkan', LOKI.kalkan.cd); basla('kalkan', null, .95, [[0, () => { a.set(P.kl0, .13); sv.elP = 2.2; ses('charge', gogus(), .4); }], [.2, () => a.set(P.kl1, .09)], [.26, kalkanAc], [.7, () => a.set(P.haz, .35)]], dt => { don(yon(a.pos, h.pos), dt, 9); bak(V(h.pos.x, h.pos.y + 1.4, h.pos.z)); }); };
  const kalkanTik = (dt, oyun) => {
    const k = sv.kal, kb = K.kab, mu = K.muh[0], hp = typeof document !== 'undefined' ? document.getElementById('hp') : null; if (!k) { if (kb.m.visible) kb.set(kb.m.position, 1, 0); if (mu.m.visible) mu.set(mu.m.position, QY, 1, 0); if (sv.hpC) { sv.hpC = false; hp?.classList.remove('lk'); } return; }
    if (!oyun) { K.kal = sv.kal = null; return; } k.t += dt; if (k.kir) { k.kir -= dt; if (k.kir <= 0) { K.kal = sv.kal = null; return; } } else if (k.t >= k.sn) { k.kir = .4; k.hp = 0; ses('vanish', h.pos, .5); fx.ring(V(h.pos.x, .08, h.pos.z), 3, YA, .5); }
    const c = _v.set(h.pos.x, h.pos.y + 1.05, h.pos.z), ac = ss(0, .28, k.t), son = k.kir ? k.kir / .4 : 1, tit = !k.kir && k.sn - k.t < 1.3 ? .55 + .45 * S(G.time * 26) : 1, u = kb.u; k.vk *= Math.exp(-dt * 6);
    kb.set(c, 1.5 * (.55 + .45 * ac) * (k.kir ? 1 + (1 - son) * .5 : 1), (.22 + .10 * (k.hp / k.max) + .05 * S(G.time * 5) + k.vk * .6 + (1 - ss(0, .5, k.t)) * .5) * ac * son * tit)   /* içindeki Thor seçilsin: kabuk ince, açılışta ve darbede parlar */; u.uH.value[0].set(k.n.x, k.n.y, k.n.z, k.vk); u.uHC.value[0].set(1.6, 1.2, .5); u.uImp.value = k.vk; u.uAx.value.set(0, 1, 0);
    mu.set(V(h.pos.x, h.pos.y + .07, h.pos.z), QY, 2.1, h.gr && !h.flying ? .8 * ac * son * tit : 0); if (R() < dt * 16 * fx.k) { const q = R() * 6.28; fx.p(3, h.pos.x + S(q) * 1.2, h.pos.y + .2 + R() * .6, h.pos.z + C(q) * 1.2, 0, 1.6 + R(), 0, .7, .06, .01, 0, 0, R() < .6 ? YA : ALT); }
    if (!sv.hpC) { sv.hpC = true; hp?.classList.add('lk'); }
  };

  // ================================================================= suretler: düşmanı üstüne çeken yanılsamalar (e.hedefNesne)
  const suretKur = n => { while (K.sur.length < n) { let c; try { c = G.allies.add('loki'); } catch (e) { console.error('suret', e); return false; } const l = G.allies.l, i = l.indexOf(c); if (i >= 0) l.splice(i, 1); c.vis = false; c.rig.root.visible = false; c.ad = ''; c.gecir = true; c.hi(false); const u = c.mat.userData.u; u.uRimC.value.set(.10, .62, .24); u.uTint.value.set(.70, 1.15, .80); K.sur.push({ a: c, on: false, E: [] }); } return true; };
  const uygunS = e => canli(e) && yerde(e) && !e.boss && !e.hedefNesne && e.st !== 'stun', uygunB = e => canli(e) && yerde(e) && !!e.boss && !e.hedefNesne && e.st === 'walk' && !e.gm;
  const suretDagit = (s, vuruldu) => { if (!s.on) return; s.on = false; s.N.dead = true; for (const e of s.E) if (e.hedefNesne === s.N) e.hedefNesne = null; s.E.length = 0; const c = s.a, q = V(c.pos.x, 1.1, c.pos.z); c.vis = false; c.rig.root.visible = false; fx.burst(q, 1.5, MAGE, .4, .8); fx.sparks(q, vuruldu ? 22 : 10, vuruldu ? 9 : 4, MAGE, { up: 2 }); fx.smoke(V(q.x, .2, q.z), 5, 1.6, [.10, .24, .14], { size: .9, life: 1, h: 1.6 }); ses('vanish', q, vuruldu ? .7 : .35); };
  const suretCik = (n, yer) => {
    if (!yer.length || !suretKur(n)) return; let ilk = true;
    for (let i = 0; i < n; i++) { const s = K.sur[i], c = s.a, e = yer[i % yer.length]; if (s.on || !e) continue; const dy = yon(h.pos, e.pos), yn = ((i + (i >= yer.length ? 1 : 0)) % 2 ? -1 : 1) * sv.yan, d = (e.rad || .5) + 4.6 + vr(.6), g = vr(1.2), p = V(e.pos.x + C(dy) * yn * d + S(dy) * g, 0, e.pos.z - S(dy) * yn * d + C(dy) * g); G.world.collide(p, .6);
      c.at(p.x, p.z, yon(p, e.pos), [PO.dur2, PO.dur3, PO.dur][i % 3]); c.vis = true; c.look = null; c.v = 0; s.on = true; s.t = 0; s.sn = (e.boss ? 5 : LOKI.suret.sn) + i * .4; s.can = e.boss ? 1 : 2; s.sars = 0; s.jt = .4 + i * .5; s.N = { pos: c.pos, rad: .55, hp: 1, dead: false, free: false, suret: true, aim: v => v.set(c.pos.x, 1.3, c.pos.z), hasar: (d, kim, q) => { s.can--; s.sars = .35; fx.sparks(q || V(c.pos.x, 1.2, c.pos.z), 12, 7, MAGE); if (s.can <= 0) suretDagit(s, true); } };
      const q = V(p.x, 1.1, p.z); fx.bolt(gogus(), q, { w: .02, k: 3, c: MAGE, seg: 16, jag: .025, life: .3 }); fx.burst(q, 1.6, MAGE, .45, .8); fx.sparks(q, 14, 5, YA, { up: 3 }); fx.ring(V(p.x, .07, p.z), 1.7, MAGE, .7); fx.light(q, LM, 90, .4, 14); if (ilk) { ilk = false; ses('vanish', q, .8); } if (!e.hedefNesne) { e.hedefNesne = s.N; s.E.push(e); } }
    // her düşman en yakın surete (suret başına en çok iki): Thor'a en yakın olanlar önce
    for (const e of yer.slice(0, n * 2)) { if (e.hedefNesne || e.boss) continue; const s = K.sur.filter(x => x.on && x.E.length < 2).sort((p, q) => uz(p.a.pos, e.pos) - uz(q.a.pos, e.pos))[0]; if (s) { e.hedefNesne = s.N; s.E.push(e); } }
    yaz('Suretler');
  };
  const suretler = yer => { buyuk('suret', LOKI.suret.cd); const n = Math.min(dusuk() ? 2 : 3, Math.max(2, yer.length)); basla('suret', null, 1.0, [[0, () => { a.set(P.sr0, .2); fx.glow(gogus(), 1.2, MAGE, .4, 1.4); ses('hex', gogus(), .6); }], [.38, () => { a.set(P.sr1, .1); suretCik(n, yer.filter(e => uygunS(e) || uygunB(e))); }], [.8, () => a.set(P.haz, .35)]]); };
  const suretTik = (dt, oyun) => {
    K.sur.forEach((s, i) => { if (!s.on) return; const c = s.a; if (!oyun) return suretDagit(s); s.t += dt; s.sars = Math.max(0, s.sars - dt); s.E = s.E.filter(e => !e.dead && !e.free && e.hedefNesne === s.N); if (s.t > s.sn || s.t > 1.5 && !s.E.length) return suretDagit(s);
      const e = s.E[0]; if (e) { c.yaw += cl(wrap(yon(c.pos, e.pos) - c.yaw), -4 * dt, 4 * dt); c.look = e.aim(V()); } if ((s.jt -= dt) < 0) { s.jt = 1.7 + R() * 1.4; c.jest.oyna(['omuzSilk', 'elKaldir', 'isaret', 'kolKavustur', 'basSalla'][R() * 5 | 0], { sag: R() < .5 }); }
      c.mat.userData.u.uGhost.value = cl(.26 + .09 * S(G.time * 11 + i * 2) + (1 - ss(0, .3, s.t)) * .6 + ss(s.sn - .5, s.sn, s.t) * .6 + s.sars * 1.2 * (R() < .5 ? 1 : 0), 0, .95);
      if (R() < dt * 9 * fx.k) { const q = R() * 6.28; fx.p(3, c.pos.x + S(q) * .45, .2 + R() * 1.7, c.pos.z + C(q) * .45, 0, .7 + R(), 0, .7, .05, .01, 0, 0, MAGE); } c.update(dt); });
  };

  // ================================================================= bağ halkası: alan büyüsü
  const halkaPatla = p => {
    const r = LOKI.halka.r, o = elN('handR', .3), q = V(p.x, .1, p.z), E = sv.D.filter(e => yerde(e) && uz(e.pos, p) < r + (e.rad || .5)).sort((x, y) => uz(x.pos, h.pos) - uz(y.pos, h.pos)); sv.hl.pt = 0;
    fx.bolt(o, q, { w: .08, k: 7, c: YA, seg: 32, jag: .08, br: 2, life: .5 }); fx.ring(q, r, YA, .7); fx.ring(q, r * .62, MAGE, .55); fx.burst(V(p.x, .8, p.z), r * .9, MAGE, .5, .6); fx.shock(V(p.x, .6, p.z), .6); fx.light(V(p.x, 1.5, p.z), LM, 420, .5, 30); for (let i = 0; i < 10; i++) { const y = i / 10 * 6.283; fx.sparks(V(p.x + S(y) * r, .15, p.z + C(y) * r), 6, 5, YA, { up: 4 }); }
    ses('hex', q, .9); ses('boom', q, .5); G.cam.shake(.22); yaz('Bağ halkası', V(p.x, 2.2, p.z));
    let ns = 0; E.forEach(e => { if (!e.boss) { if (ns < 2 && e.st !== 'stun') { ns++; e.sasirt?.(LOKI.halka.ser); } e.bagla?.(LOKI.halka.bag); } vur(e, LOKI.halka.dm, nokta(e, p), V(e.pos.x - p.x, 0, e.pos.z - p.z).normalize(), 20); });
  };
  const halka = c => { buyuk('halka', LOKI.halka.cd); const p = V(c.x, 0, c.z); basla('halka', null, 1.25, [[0, () => { a.set(P.hk0, .2); sv.hl = { p, t: 0, pt: -1 }; sv.elP = 2.6; ses('charge', gogus(), .5); }], [.55, () => a.set(P.hk1, .1)], [.68, () => halkaPatla(p)], [1.02, () => a.set(P.haz, .4)]], dt => { don(yon(a.pos, p), dt, 8); bak(V(p.x, .6, p.z)); }); };
  const halkaTik = (dt, oyun) => { const hl = sv.hl, m = K.muh[1]; if (!hl || !oyun) { if (m.m.visible) m.set(m.m.position, QY, 1, 0); sv.hl = null; return; } hl.t += dt; const r = LOKI.halka.r; if (hl.pt >= 0) hl.pt += dt; const k = hl.pt < 0 ? ss(0, .55, hl.t) * .42 : .8 * (1 - ss(0, .9, hl.pt)); m.set(V(hl.p.x, .08, hl.p.z), QY, r * (hl.pt < 0 ? .45 + .55 * ss(0, .65, hl.t) : 1), k, hl.pt < 0 ? ss(0, .7, hl.t) * 1.2 : 1.2); if (hl.pt < 0 && R() < dt * 30 * fx.k) { const o = elN('handR', .3); fx.p(3, o.x + vr(.5), o.y + vr(.5), o.z + vr(.5), 0, 1, 0, .4, .05, .01, 0, 0, YA); } if (hl.pt > .9 || hl.pt < 0 && hl.t > 2) sv.hl = null; };

  // ================================================================= çift hançer: dibine giren düşmana iki darbe, ardından ışınlanır
  const bicak = e => { cd.yakin = LOKI.yakin.cd * (.9 + R() * .3); const dr = () => V(e.pos.x - a.pos.x, 0, e.pos.z - a.pos.z).normalize(), kes = (el, ses_) => { if (!canli(e)) return; const d = dr(), q = e.near(elN(el, .3), V()); const v = vur(e, LOKI.yakin.dm, q, d, 14); fx.vurus(q, d, .22, { c: YA, i: .8 }); fx.sparks(q, 12, 8, YA, { dir: d.clone().negate(), cone: 1 }); fx.light(q, LM, 45, .18, 9); ses(v ? ses_ : 'clang', q, .6); if (v) izle(e); };
    basla('bicak', e, .86, [[0, () => { a.set(P.b0, .1); sv.elP = 2.4; ses('whoosh', gogus(), .5); }], [.12, () => { a.set(P.b1, .08); sv.atil = .5; }], [.2, () => kes('handR', 'hit')], [.34, () => a.set(P.b2, .08)], [.43, () => kes('handL', 'sapla')], [.62, () => { a.set(P.haz, .25); kac(); }]], dt => { if (canli(e)) don(yon(a.pos, e.pos), dt, 12); if (sv.atil > 0 && canli(e)) { const g = Math.min(sv.atil, dt * 6), u = uz(a.pos, e.pos) - (e.rad || .5) - .9; if (u > 0) { const k = Math.min(g, u); a.pos.x += S(a.yaw) * k; a.pos.z += C(a.yaw) * k; } sv.atil -= g; } const sy = sv.is.t; if (sy > .12 && sy < .5 && !dusuk()) for (const n of ['handR', 'handL']) { const q = elN(n, .34); fx.p(2, q.x, q.y, q.z, 0, 0, 0, .14, .3, .06, 0, 0, YA); } }); };
  // güvenli yere ışınlan: seçilmiş yere (Thor'un çaprazı), yeşil ışıltıyla
  const kac = () => { if (cd.isin > 0) return false; cd.isin = LOKI.isin.cd; yerSec(sv.D); sv.ic = true; try { i0(sv.yer.clone()); } finally { sv.ic = false; } sv.gid = false; say('isin'); return true; };

  // ================================================================= çatının büyüleri (görüntü ve etki gortak.js buyu'da)
  const buyuAt = (e, tip, sn) => { buyuk(tip, LOKI[tip].cd); basla(tip, e, 3, [[0, () => { sv.elP = 0; if (a.p?.id?.startsWith('lk_')) a.set(PO.dur, .3); sv.ic = true; let r; try { r = b0(e, tip, sn); } finally { sv.ic = false; } if (r) yaz({ sasirt: 'Şaşırtma', bagla: 'Bağlama', cevir: 'Yön değiştirme' }[tip]); else { cd[tip] = 3; sv.is.son = .2; } }]], () => { const is = sv.is; if (is.t > .5 && !mesgul()) is.son = Math.min(is.son, is.t); }); };

  const acik = e => { cd.acik = LOKI.boss.acik.cd * (.9 + R() * .25); cd.buyuk = 4.5; basla('acik', e, 3, [[0, () => { sv.elP = 0; if (a.p?.id?.startsWith('lk_')) a.set(PO.dur, .3); sv.ic = true; let r; try { r = b0(e, 'sasirt', LOKI.boss.acik.sn); } finally { sv.ic = false; } if (r) { yaz('Açık bıraktı'); izle(e); } else { cd.acik = 4; sv.is.son = .2; } }]], () => { const is = sv.is; if (is.t > .5 && !mesgul()) is.son = Math.min(is.son, is.t); }); };

  // ================================================================= konum: Thor'un çaprazında (tehdidin ters yanında), düşmana mesafeli, Thor'un vuruş hattının dışında
  const yerSec = D => {
    const q = h.pos, p = sv.yer; let mx = 0, mz = 0, w = 0; for (const e of D) { const d = uz(e.pos, q); if (d > 26) continue; const k = 1 / (3 + d); mx += (e.pos.x - q.x) * k; mz += (e.pos.z - q.z) * k; w += k; }
    const ty = w && Math.hypot(mx, mz) / w > 1.5 ? Math.atan2(mx, mz) : h.yaw, ky = wrap(yon(q, a.pos) - ty); if (Math.abs(ky) > .3 && Math.abs(ky) < 2.9) sv.yan = ky > 0 ? 1 : -1;   // bulunduğu yanda kalır: Thor'un önünden geçmez
    let y = ty + sv.yan * 2.2; const hy = wrap(y - h.yaw); if (Math.abs(hy) < .8) y = h.yaw + (hy >= 0 ? 1 : -1) * 1.25;   // Thor'un baktığı koniye girmez
    p.set(q.x + S(y) * 5, 0, q.z + C(y) * 5);
    for (let i = 0; i < 2; i++) for (const e of D) { if (e.flyer) continue; const m = (e.rad || .5) + (e.boss ? LOKI.boss.uzak : uzakci(e) ? 5 : 7), dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz) || .01; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
    const d = uz(p, q); if (d > 11) { p.x = q.x + (p.x - q.x) * 11 / d; p.z = q.z + (p.z - q.z) * 11 / d; } else if (d < 2.4) { p.x = q.x + S(y) * 2.4; p.z = q.z + C(y) * 2.4; } G.world.collide(p, .6);
  };
  const yuru = (dt, hd) => {
    if ((sv.yt -= dt) <= 0) { sv.yt = .4; yerSec(sv.D); } const d = uz(a.pos, sv.yer);
    if (sv.gid ? d > .7 : d > 2.4) { sv.gid = true; const y = yon(a.pos, sv.yer), f = Math.abs(wrap(y - a.yaw)); don(y, dt, 8); a.v = Math.min(6.6, 1.5 + d * 1.5) * (f > 1.3 ? .3 : 1); bak(null); }
    else { sv.gid = false; a.v = 0; if (hd) { don(yon(a.pos, hd.pos), dt, 5); bak(hd.aim(V())); } else bak(null); }
    G.world.collide(a.pos, .45);
  };

  // ================================================================= karar: önce Thor'un canı, sonra dibindeki tehdit, sonra kalabalık, en son hançer
  const hedefSec = D => { let b = null, bs = -1e9; for (const e of D) { const dl = uz(e.pos, a.pos), dh = uz(e.pos, h.pos); if (dl > LOKI.hancer.men || e.type === 'uyar' || tabanda(e)) continue; let s = 40 - dl * .8 - dh * .5; if (arkada(e)) s += 28; if (uzakci(e)) s += 22; if (e.hp < e.maxHp * .35) s += 14; if (e === G.lock) s += 8; if (e === sv.hd) s += 6; if (e.st === 'stun') s -= 10; if (e.boss) s -= 12; if (s > bs) { bs = s; b = e; } } return b; };
  const karar = D => {
    const hk = h.hp / h.maxHp, Y = D.filter(yerde), yk = Y.filter(e => uz(e.pos, h.pos) < 18), agirH = sv.hk.reduce((s, x) => s + x[1], 0) > h.maxHp * LOKI.kalkan.agir;
    // 1) kalkan: Thor'un canı azaldıysa ya da son üç saniyede ağır hasar aldıysa
    const B = D.filter(e => e.boss).sort((p, q) => uz(p.pos, h.pos) - uz(q.pos, h.pos))[0];
    if (cd.kalkan <= 0 && !sv.kal && (hk < LOKI.kalkan.can || agirH && hk < .8 || B && agir(B) && (hk < .5 || B.isT === 'k' && hk < .8)) && D.some(e => uz(e.pos, h.pos) < 26)) return kalkan();   // boss'un ağır darbesi inmeden hemen önce de
    if (B && B.st === 'atk' && uz(B.ap || B.pos, a.pos) < (B.rad || .5) + 6 && kac()) return;   // boss'un darbe alanından çıkar
    // 2) dibine giren: çift hançer, olmuyorsa ışınlan
    const yk1 = Y.filter(e => uz(e.pos, a.pos) < (e.rad || .5) + 2.6).sort((p, q) => uz(p.pos, a.pos) - uz(q.pos, a.pos))[0]; if (yk1) { if (cd.yakin <= 0 && yk1.type !== 'uyar' && !tabanda(yk1) && !yk1.boss) return bicak(yk1); if (kac()) return; }
    if (cd.buyuk <= 0) {
      // boss: saldırılar arasında açık bırakır (özel saldırı, aşama geçişi, görüntü oyunu sırasında değil); suretle bir saldırısını boşa harcatır
      if (B && B.st === 'walk' && !B.gm && !tabanda(B) && uz(B.pos, a.pos) < 30) { if (cd.acik <= 0 && typeof B.sasirt === 'function' && uz(B.pos, h.pos) < 13) return acik(B); if (cd.suret <= 0 && cd.bsuret <= 0 && uygunB(B) && uz(B.pos, h.pos) < 16 && hk < .55) { cd.bsuret = LOKI.boss.suret; return suretler([B, ...yk.filter(uygunS)]); } }
      // 3) şaşırtma: darbesi inmek üzere olan ya da uzaktan ateş hazırlayan, Thor zordayken
      if (cd.sasirt <= 0) { const e = D.filter(e => e.type !== 'kuzgun' && vuracak(e) && (hk < .7 || h.st === 'down' || h.st === 'hit' || arkada(e) || uzakci(e)) && !e.boss && uz(e.pos, a.pos) < 30)[0]; if (e) return buyuAt(e, 'sasirt'); }
      // 4) suretler: Thor kuşatılıyorsa
      if (cd.suret <= 0) { const U = yk.filter(uygunS); if (U.length >= 3 || U.length >= 2 && hk < .55) return suretler(U.sort((p, q) => uz(p.pos, h.pos) - uz(q.pos, h.pos))); }
      // 5) bağ halkası: birbirine yakın en az iki düşman
      if (cd.halka <= 0 && !B) { let b = null, bn = 1;   /* boss dövüşünde toplu sersemletme yok */ for (const e of Y) { if (uz(e.pos, a.pos) > 26 || uz(e.pos, h.pos) < 2.5) continue; const n = Y.filter(f => uz(f.pos, e.pos) < LOKI.halka.r - 1).length; if (n > bn) { bn = n; b = e; } } if (b && (bn >= 3 || uz(b.pos, h.pos) < 12)) { const Q = Y.filter(f => uz(f.pos, b.pos) < LOKI.halka.r - 1), c = V(); for (const f of Q) c.add(f.pos); return halka(c.multiplyScalar(1 / Q.length)); } }
      // 6) yön değiştirme: kalabalıkta, Thor'un uğraşmadığı sağlam bir Sentinel
      if (cd.cevir <= 0 && !B && Y.filter(e => !e.boss).length >= 3) { const e = Y.filter(e => !e.boss && !e.ozel && e !== G.lock && e.maxHp <= 600 * G.diff.hp && e.maxHp > LOKI.ufak * G.diff.hp && e.hp > e.maxHp * .55 && ['walk', 'atk'].includes(e.st) && typeof e.cevir === 'function' && uz(e.pos, h.pos) > 5 && uz(e.pos, a.pos) < 30).sort((p, q) => uz(q.pos, h.pos) - uz(p.pos, h.pos))[0]; if (e) return buyuAt(e, 'cevir', LOKI.cevir.sn); }
      // 7) bağlama: Thor'un arkasından yaklaşan
      if (cd.bagla <= 0 && Y.length >= 2) { const e = Y.filter(e => !e.boss && e !== G.lock && e.st === 'walk' && !(e.bagT > 0) && uz(e.pos, h.pos) > 4.5 && uz(e.pos, h.pos) < 16 && uz(e.pos, a.pos) < 30).sort((p, q) => (arkada(q) ? 1 : 0) - (arkada(p) ? 1 : 0) || uz(p.pos, h.pos) - uz(q.pos, h.pos))[0]; if (e && (arkada(e) || Y.length >= 3)) return buyuAt(e, 'bagla'); }
    }
    // 8) hançer
    if (cd.hancer <= 0) { const e = sv.hd = hedefSec(D); if (e) return hancer(e); cd.hancer = .5; }
  };

  // ================================================================= durum
  const sv = L.sv = { L, cd, st: 'izle', is: null, gz: 0, kt: 0, yt: 0, ara: 0, yan: 1, gid: false, yer: V(), D: [], ok: [], iz: [], kal: null, hl: null, hd: null, hn: 0, hk: [], hpL: h.hp, elK: [0, 0], elP: 0, atil: 0, ic: false, hpC: false, yzT: 0, at: 0, hs: { h: 0, em: 0, n: {} }, P, yap: { hancer, kalkan, suretler, halka, bicak, buyu: buyuAt, kac, acik } /* sınama ve görev için: L.sv.yap.kalkan() gibi elle tetikleme (dövüş kipindeyken) */,
    // görev kendi büyüsünü / ışınlanmasını yaptı: sn boyunca yol ver
    yolVer(sn) { sv.ara = Math.max(sv.ara, sn); sv.cik(); },
    gir() { sv.st = 'savas'; sv.gz = .4; sv.yt = 0; if (G.time - sv.at > 20) { cd.hancer = Math.max(cd.hancer, .8); cd.suret = Math.max(cd.suret, 6); cd.halka = Math.max(cd.halka, 4); cd.bagla = Math.max(cd.bagla, 3); cd.cevir = Math.max(cd.cevir, 14); cd.acik = Math.max(cd.acik, 14); cd.bsuret = Math.max(cd.bsuret, 20); } a.set(P.haz, .4); },
    cik() { if (sv.st !== 'savas') return; sv.st = 'izle'; sv.is = null; sv.gid = false; sv.at = G.time; sv.hd = null; if (a.look && a.look === sv.lk) a.look = null; sv.lk = null; if (a.p?.id?.startsWith('lk_')) a.set(PO.dur, .6); },
    // kipten bağımsız yaşayanlar: uçan hançer, kalkan, suretler, halka mührü, izler, eldeki hançerler, arayüz
    arka(dt, oyun) {
      for (const k in cd) if (cd[k] > 0) cd[k] -= dt; const d = sv.hpL - h.hp; sv.hpL = h.hp; if (d > 0) sv.hk.push([G.time, d]); while (sv.hk.length && G.time - sv.hk[0][0] > 3) sv.hk.shift();
      if (!oyun) { for (const o of sv.ok) o.m.visible = false; sv.ok.length = 0; sv.iz.length = 0; } else { okTik(dt); izTik(dt); } kalkanTik(dt, oyun); suretTik(dt, oyun); halkaTik(dt, oyun);
      if (K.el && (sv.at2 = (sv.at2 || 0) - dt) < 0) { sv.at2 = .12; const gor = oyun && sv.st === 'savas' || !!sv.kal; K.el.classList.toggle('no', !gor); if (gor) { const B = [[sv.kal ? 1 : 1 - cd.kalkan / (LOKI.kalkan.cd / zk()), !!sv.kal], [1 - cd.suret / LOKI.suret.cd, K.sur.some(s => s.on)], [1 - cd.halka / LOKI.halka.cd, !!sv.hl], [1 - Math.min(cd.sasirt / LOKI.sasirt.cd, cd.bagla / LOKI.bagla.cd), false]]; K.pip.forEach((e, i) => { e.style.setProperty('--k', cl(B[i][0], 0, 1).toFixed(2)); e.classList.toggle('on', B[i][1]); }); const t = (sv.yzT -= .12) > (sv.kal ? 1.4 : 0) ? sv.yzS : sv.kal ? `Kalkan ${Math.ceil(sv.kal.hp)}` : ''; if (t !== sv.yzE) K.yz.textContent = sv.yzE = t; } }
    },
    // eldeki hançerler: Loki'nin iskeleti çözüldükten hemen sonra (a.update sarmalı) ellere oturur
    eller(dt) { const ac = sv.st === 'savas' && a.vis && !G.cine ? 1 : 0; sv.elP = Math.max(0, sv.elP - dt * 3);
      for (let i = 0; i < 2; i++) { const m = K.han[i], n = i ? 'handL' : 'handR'; sv.elK[i] += ((sv.is && ['sasirt', 'bagla', 'cevir', 'kalkan', 'suret'].includes(sv.is.ad) ? 0 : ac) - sv.elK[i]) * Math.min(1, dt * (ac ? 5 : 9)); const k = Math.max(0, sv.elK[i]); m.visible = k > .02; if (!m.visible) continue; const p = a.rig.world(n, _v.set(0, -.035, .02)), u = a.rig.world(n, _w.set(0, -.035, i ? -.4 : .4)); m.position.copy(p); m.lookAt(u); m.scale.setScalar(.4 * (.6 + .4 * k)); m.material.uniforms.uK.value = k * (.9 + (i ? 0 : sv.elP * .5)); } },
    // her karede (L.tik sarmalı). true: bu karede Loki'yi savaş aklı sürdü; false: çatının izleme davranışı sürer
    tik(dt) {
      if (L.bitti) return false; if (!G.allies.l.includes(a)) { sv.sil(); return false; }   // G.allies.clear() ile gitti
      const oyun = !G.cine && G.state === 'play' && !G.over; sv.arka(dt, oyun); if (sv.ara > 0) sv.ara -= dt;
      if (!(oyun && L.savas !== false && L.mod === 'izle' && a.vis && !G.clash && h.st !== 'dead' && h.st !== 'clash' && sv.ara <= 0) || mesgul() && !sv.is) { sv.cik(); return false; }
      const D = sv.D = G.foes.filter(e => canli(e) && (uz(e.pos, h.pos) < 34 || uz(e.pos, a.pos) < 22)); if (!D.length) { sv.cik(); return false; } if (sv.st !== 'savas') sv.gir();
      if (uz(a.pos, h.pos) > 27 && !sv.is) { cd.isin = 0; kac(); }
      const is = sv.is; if (is) { is.t += dt; a.v = 0; if (is.e && !is.her) { if (canli(is.e)) { don(yon(a.pos, is.e.pos), dt, 10); bak(is.e.aim(V())); } } while (sv.is === is && is.i < is.adim.length && is.t >= is.adim[is.i][0]) is.adim[is.i++][1](); if (sv.is === is) { is.her?.(dt); if (is.t >= is.son) bitir(); } G.world.collide(a.pos, .45); return true; }
      if ((sv.gz -= dt) <= 0 && (sv.kt -= dt) <= 0) { sv.kt = .2; karar(D); if (sv.is) return true; }
      yuru(dt, sv.hd && canli(sv.hd) ? sv.hd : D.slice().sort((p, q) => uz(p.pos, a.pos) - uz(q.pos, a.pos))[0]); if (a.p !== P.haz && !a.p?.id?.startsWith('lk_') && sv.gz <= 0) a.set(P.haz, .4);
      return true;
    },
    // sahneden çıkış: suretler, kalkan, hançerler, sarmallar kalkar (L.birak ve G.allies.clear yolu)
    sil() { if (sv.bitti) return; sv.bitti = true; sv.cik(); for (const o of sv.ok) o.m.visible = false; sv.ok.length = 0; for (const m of K.han) m.visible = false; for (const s of K.sur) { if (s.on) { s.on = false; s.N.dead = true; for (const e of s.E) if (e.hedefNesne === s.N) e.hedefNesne = null; } G.eng.scene.remove(s.a.rig.root); const c = s.a, son = () => { try { c.free(); } catch { } }; G.derle ? G.derle.then(son) : son(); } K.sur.length = 0;
      K.kal = sv.kal = null; sv.hl = null; kalkanTik(0, false); halkaTik(0, false); K.el?.classList.add('no'); if (a.update !== u0) delete a.update; L.tik = t0; L.buyu = b0; L.isinla = i0; L.birak = br0; }
  };
  kalkanKanca(G); L.savas = L.savas ?? true;
  a.update = function (dt) { u0.call(this, dt); if (!sv.bitti) sv.eller(dt); };
  L.tik = dt => { if (!sv.tik(dt)) t0(dt); };
  L.buyu = (hd, tip, sn) => { if (!sv.ic) { sv.yolVer(2.6); if (hd && typeof hd.hit === 'function') { cd.sasirt = Math.max(cd.sasirt, LOKI.sasirt.cd); cd.bagla = Math.max(cd.bagla, LOKI.bagla.cd); cd.buyuk = Math.max(cd.buyuk, 4.5); } } return b0(hd, tip, sn); };
  L.isinla = (p, sessiz) => { if (!sv.ic) sv.yolVer(1.2); return i0(p, sessiz); };
  L.birak = sessiz => { sv.sil(); return br0(sessiz); };
  return L;
}
