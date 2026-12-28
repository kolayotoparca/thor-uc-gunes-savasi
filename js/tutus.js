// Thor'un gövde dinamiği: silahı taşıma biçimleri, sapta kayan el, silahın ağırlığı, elde oyun, nefes, ağırlık aktarma, yere çakılı ayak, fren
// Tutuş yalnız üst gövde kanallarını yönetir; yaylı çözüm sayesinde balta elin ardından ağır ağır gelir ve hız değişince salınır
import * as T from 'three'; import { kolOrta } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, R = Math.random, cl = T.MathUtils.clamp, mix = T.MathUtils.lerp, damp = T.MathUtils.damp, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(S(a), C(a)), sec = L => L[Math.floor(R() * L.length)];
// R sağ el, W sapın yönü (elden başa), kay: elin sap üstündeki yeri (+ başa yakın, metre), d: sol elin sağ elden uzaklığı (sap boyunca), L: sol el (d yoksa)
// c göğüs, n baş, s bel, h kalça ekleri; sw: yürürken kol salınımının payı
export const TUTUS = {
  // sakin
  el: { R: [-.33, -.45, .05], W: [.22, -.10, .97], kay: .12, L: [.31, -.43, .05], sw: 1, eR: .35 },                         // başına yakın, ucu ileri; sapın kuyruğu pelerinden dışarı bakar: yol yürüyen adamın tutuşu
  sark: { R: [-.33, -.44, .06], W: [.06, -.62, .78], kay: .06, L: [.31, -.43, .05], sw: .8, eR: .35 },                       // başı öne ve aşağı sarkar: bilek sapa dik kalır, kırılmaz
  omuz: { R: [-.18, -.03, .27], W: [-.24, .66, -.71], kay: -.10, L: [.30, -.43, .06], sw: .12, eR: .28, c: [-.03, .05, .02], n: [0, -.04, -.03] }, // omza yaslı; sap dışa açılır: baş miğferin ardına değil omzun dışına düşer
  yer: { R: [-.27, -.22, .25], W: [-.03, -1, .05], P: [-.27, 1.06, .27], kay: -.28, L: [.31, -.44, .04], sw: 0, eR: .30, eL: .32, c: [.03, 0, 0], n: [.03, 0, 0], h: [0, -.008, .01, .02], yerde: 1 }, // asa gibi: başı yerde, sağ el alt sargıda, dirsek gevşek, sol kol serbest. P ve W gövdeye göre değil yere göre (kök uzayı): el ve sap yerinden oynamaz
  kol: { R: [-.19, -.42, .17], W: [.96, .16, .18], kay: -.05, d: .37, sw: .15, eR: .35, eL: .35, c: [.02, 0, 0] },              // iki elde, uylukların önünde
  dirsek: { R: [-.10, -.10, .30], W: [.62, .66, -.10], kay: .10, L: [.19, .03, .27], g: .2, sw: .1, eR: .3, eL: .3, c: [-.02, -.05, 0] }, // göğsünde, dirseğinin içine yatmış
  // tetikte
  hazir: { R: [-.30, -.24, .23], W: [-.33, .56, .76], kay: 0, L: [.30, -.13, .28], sw: .7, c: [.01, -.06, 0], n: [0, .09, 0], h: [0, -.014, 0, .01, -.04] },   // baş göğüs hizasında ve dışarıda: yüzü örtmez; gövde hafif yan, dizler kilitli değil
  iki: { R: [-.13, -.27, .28], W: [-.26, .80, .54], kay: -.10, d: .24, sw: .25, eR: .5, eL: .4, c: [.03, -.14, 0], n: [0, .16, 0], h: [0, -.02, 0, .02] },
  kuyruk: { R: [-.35, -.33, -.05], W: [-.30, -.18, -.93], kay: -.04, L: [.25, -.10, .34], sw: .3, eR: .4, c: [.05, -.26, 0], s: [.03, -.10, 0], n: [-.02, .34, 0], h: [0, -.035, 0, .03, -.10] },
  yuksek: { R: [-.23, .15, .13], W: [.05, .72, -.69], kay: .03, d: -.24, sw: .2, eR: .75, eL: .5, c: [-.03, -.20, 0], s: [0, -.06, 0], n: [.02, .26, 0], h: [0, -.02, 0, 0, -.06] },
  yan: { R: [-.36, -.28, .20], W: [-.62, .10, .78], kay: .02, L: [.24, -.18, .30], sw: .5, eR: .6, c: [.05, .06, .02], h: [0, -.03, 0, .03] },
  // yürürken ve koşarken (hareket tutuşlarında sol kol yürüyüşün kendi salınımını yapar; eR: dirsek gövdeye yakın). Baş ve sap bacağın, eteğin, pelerinin dışında kalır
  yur: { R: [-.385, -.365, .04], W: [-.03, .22, .975], kay: .25, sw: .42, eR: -.8 },                                         // yanda, denge yerinden: baş önde, bacağın dışında ve hafif yukarıda; kuyruğu pelerinin dışından geçer
  yurOmuz: { R: [-.18, -.03, .27], W: [-.24, .66, -.71], kay: -.10, sw: .10, eR: .1, c: [-.02, .04, .02] },                    // omzunda
  kosKuy: { R: [-.34, -.35, -.09], W: [-.14, -.62, -.77], kay: -.30, sw: .36, eR: -.6, c: [.04, -.10, 0], n: [0, .10, 0] },   // sapın ucundan: baş geride, alçakta ve dışarıda sürüklenir, vuruşa hazır
  kos: { R: [-.34, -.34, -.07], W: [-.16, -.50, -.85], kay: -.26, sw: .36, eR: -.6, c: [.03, -.08, 0], n: [0, .08, 0] },      // aynı taşıyış, baş biraz daha yukarıda
  kosIki: { R: [-.17, -.06, .25], W: [.50, .74, .30], kay: -.04, d: .25, sw: .28, eR: .2, eL: .2 },                           // iki elde, göğsün önünde çapraz
  kosOmuz: { R: [-.20, .02, .25], W: [-.24, .65, -.72], kay: -.06, sw: .14, eR: .1 },
  // yaralı
  surt: { R: [-.35, -.47, -.04], W: [-.12, -.90, -.42], kay: -.20, L: [.10, -.30, .16], g: 0, sw: .35, eR: .3, eL: .3, s: [.12, 0, .04], c: [.16, .06, .05], n: [-.12, 0, -.05], h: [0, -.05, 0, .07] },
};
const SAKIN = ['el', 'omuz', 'yer', 'kol', 'dirsek', 'sark'], TET = ['iki', 'kuyruk', 'yuksek', 'yan', 'hazir'], SON = { 1: ['kuyruk', 'yan', 'yuksek'], 2: ['yuksek', 'hazir', 'iki'], 3: ['iki', 'yan'], 4: ['iki', 'hazir'], 5: ['iki', 'yer'], 6: ['iki', 'kuyruk'], 7: ['yuksek', 'yan'] };
const _a = V(), _b = V(), _c = V(), _q = new T.Quaternion(), _g = V(), N3 = [0, 0, 0], KO = [0, 0, 0, 0], YUR = ['yur', 'yurOmuz'], BAS = .775; // BAS: kavrama noktasından başın yere değdiği uca (silah 1.2 ölçekli)
// göğsün kök uzayındaki yeri ve dönüşü: solveHero'daki kalça, bel, göğüs zinciri
const _e = new T.Euler(), _qh = new T.Quaternion(), _qc = new T.Quaternion(), _pc = V(), _ps = V();
const gogus = (r, p) => { _qh.setFromEuler(_e.set(p[3], p[4], p[5], 'YXZ')); _ps.copy(r.R.spine).sub(r.R.hips).applyQuaternion(_qh); _qc.setFromEuler(_e.set(p[6], p[7], p[8], 'YXZ')).premultiply(_qh); _pc.copy(r.R.chest).sub(r.R.spine).applyQuaternion(_qc).add(_ps); _pc.x += p[0]; _pc.y += 1 + p[1]; _pc.z += p[2]; _qc.multiply(_q.setFromEuler(_e.set(p[9], p[10], p[11], 'YXZ'))).invert(); }; // _pc göğsün yeri, _qc dönüşünün tersi
// elde oyun: süre, işlev(t 0..1, tutuş kopyası, durum)
const OYUN = {
  // baltayı elinde bir tur çevirir
  cevir: { d: .95, sv: 1, f(k, p, t) { p.R = [-.33, -.24, .27]; p.W = [.05, .35, .93]; p.kay = .02; p.eR = .7; t.don = -6.2832 * 2 * ss(.12, .88, k); p.n = [.10 * S(k * 3.14), -.14 * S(k * 3.14), 0]; if (k > .12 && !t.o1) { t.o1 = 1; t.ses('whoosh', .5); } if (k > .55 && !t.o2) { t.o2 = 1; t.ses('whoosh', .4); } } },
  // havaya atar, bir tur döner, sapından yakalar
  at: { d: 1.15, sv: 1, f(k, p, t) { p.W = [.05, .55, .83]; p.kay = .02; p.R = k < .22 ? [-.31, -.34, .27] : k < .74 ? [-.31, -.10, .30] : [-.31, -.27, .28]; const u = cl((k - .24) / .50, 0, 1); t.hop = 4 * u * (1 - u) * .62; t.don = -6.2832 * u; p.k = u > 0 && u < 1 ? .15 : undefined; p.n = [-.24 * S(Math.PI * ss(.15, .85, k)), -.12, 0]; if (u > 0 && !t.o1) { t.o1 = 1; t.ses('whoosh', .45); } if (u >= 1 && !t.o2) { t.o2 = 1; t.ses('catch', .5); t.wv.x += 3.2; t.rv.y -= .9; } } },
  // ağzına bakar, başparmağıyla yoklar
  bak: { d: 3.2, f(k, p) { const e = S(Math.PI * cl(k * 1.15, 0, 1)); p.R = [-.17, -.14, .33]; p.W = [.50, .80, .33]; p.kay = -.02; p.L = [.13 + .03 * S(k * 9), .11 + .05 * S(k * 5), .40]; p.g = .1; p.eL = .7; p.n = [.20 * e, -.22 * e + .10 * S(k * 6), .06 * e]; p.c = [.04, 0, 0]; } },
  // boynunu ve omuzlarını açar
  omuz: { d: 2.4, sv: 1, f(k, p) { const w = k * 6.2832; p.n = [.22 * S(w), .10 * S(w * .5), .26 * C(w) * S(Math.PI * k)]; p.c = [-.06 * S(Math.PI * k), .08 * S(w), 0]; p.ro = .05 * Math.max(0, S(w - .6)); p.lo = .05 * Math.max(0, S(w + 2.2)); } },
  // sol eliyle bilekliğini sıkar
  kolluk: { d: 2.2, f(k, p) { p.R = [-.13, -.17, .34]; p.W = [-.30, .78, .55]; p.kay = .05; p.L = [-.05 + .015 * S(k * 26) * ss(.25, .4, k) * ss(.8, .7, k), -.19, .30]; p.eL = .8; p.k = .9; p.n = [.24 * S(Math.PI * k), -.16, 0]; } },
  // alnındaki teri siler
  ter: { d: 1.8, f(k, p) { const e = S(Math.PI * k); p.L = [mix(.26, -.02, ss(.25, .65, k)), .30, .22]; p.eL = .95; p.k = .7; p.n = [.10 * e, .12 - .26 * ss(.25, .65, k), .05]; p.c = [.03, 0, 0]; } },
  // sol yumruğunu açıp kapar, avucundaki kıvılcıma bakar
  yumruk: { d: 2.0, f(k, p, t) { p.L = [.17, -.10, .36]; p.Lq = [-.5, .3, 1.1]; p.eL = .55; p.k = .25 + 1.0 * Math.max(0, S(k * 12)); p.n = [.20 * S(Math.PI * k), .20 * S(Math.PI * k), 0]; if (k > .35 && k < .75 && R() < .3) t.kiv = 1; } },
};
export class Tutus {
  constructor(h) { this.h = h; this.r = V(-.3, -.17, .22); this.w = V(-.25, .62, .55).normalize(); this.l = V(.3, -.17, .2); this.rv = V(); this.wv = V(); this.lv = V(); this.k = {}; for (const [k, v] of Object.entries({ kay: 0, g: 0, eR: .5, eL: .5, kf: .5, kr: .8, lx: 0, ly: 0, lz: 0 })) this.k[k] = v; this.add = new Float32Array(15); this.ad = 'hazir'; this.sn = 0; this.oy = null; this.ot = 0; this.os = 5; this.don = this.hop = 0; this.on = 0; this.ef = 0; this.nf = 0; this.ag = 0; this.ax = 0; this.at = 3; this.yn = 1; this.gz = V(); this.gt = 0; this.ay = null; this.fr = 0; this.la = V(); this.hz = 0; this.yg = 0; this.py = h.yaw || 0; this.bek = 0; }
  ses(n, v) { this.h.G.audio.play(n, this.h.pos, v); }
  sec(ad, sn = 6) { if (TUTUS[ad]) { this.ad = ad; this.sn = sn; } }
  oyna(k) { if (OYUN[k]) { this.oy = k; this.ot = 0; this.o1 = this.o2 = 0; } }
  // saldırı bitince: baltanın kaldığı yana göre yeni bekleyiş
  bitti(c) { this.sec(sec(SON[c] || TET), 2.5 + R() * 3.5); }
  // bu karede hangi tutuş
  karar(m, dt) {
    const h = this.h, G = h.G; this.sn -= dt; if (h.tutK && TUTUS[h.tutK] && !(m.kos && m.sinema)) { this.ad = h.tutK; this.sn = .3; return; } /* ara sahnede yürürken yürüyüş taşıyışı */ const yar = h.hp < h.maxHp * .28 && !h.odin && !(h.god > 0), tet = h.tet > .35, hiz = m.v;
    if (hiz > (this.ad.startsWith('kos') ? 2.6 : 3.4)) { /* diz yükselmeden koşu taşıyışına geçer: baş bacağın yolundan çekilir */ const L = tet ? ['kosIki', 'kosKuy', 'kos'] : ['kosKuy', 'kos', 'kosKuy']; if (!this.ad.startsWith('kos') || this.sn < 0) this.sec(sec(L), 7 + R() * 8); return; }
    if (this.ad.startsWith('kos')) this.sn = -1; if (yar && !tet) { this.ad = 'surt'; return; }
    if (tet) { this.bek = 0; if (!TET.includes(this.ad) || this.sn < 0) this.sec(sec(TET.filter(k => k !== this.ad)), 3.5 + R() * 4.5); return; }
    this.bek += dt; if (hiz > .5) { /* yürürken: omzundaysa omzunda kalır, yoksa yanda taşır */ if (!YUR.includes(this.ad) || this.sn < 0 && !m.sinema) this.sec(this.ad === 'omuz' || this.ad === 'kosOmuz' || YUR.includes(this.ad) && R() < .3 ? 'yurOmuz' : 'yur', 9 + R() * 9); return; }
    if (!SAKIN.includes(this.ad)) { if (this.bek > 2.2) this.sec(sec(['el', 'omuz']), 5 + R() * 4); else if (!TET.includes(this.ad)) this.sec('hazir', 2); } else if (this.sn < 0) this.sec(sec(SAKIN.filter(k => k !== this.ad)), 7 + R() * 8);
  }
  // m: { v: hız, kos: 0..1, sinema } ; out: örneklenmiş poz
  uygula(out, m, dt) {
    const h = this.h, G = h.G, mk = this.k; if (h.ms !== 'hand' || !h.mace.visible && !h.tutK) { this.on = 0; this.oy = null; this.don = this.hop = 0; mk.kay = damp(mk.kay, 0, 14, dt); return; }
    if (!this.on) { const b = h.bl.out; this.r.set(b[15], b[16], b[17]); this.w.set(b[18], b[19], b[20]).normalize(); this.l.set(b[21], b[22], b[23]); this.rv.set(0, 0, 0); this.wv.set(0, 0, 0); this.lv.set(0, 0, 0); mk.g = b[27]; mk.eR = b[28]; mk.eL = b[29]; mk.kf = b[40]; mk.kr = b[43]; mk.lx = b[24]; mk.ly = b[25]; mk.lz = b[26]; this.add.fill(0); this.on = 1; }
    this.karar(m, dt); const P = TUTUS[this.ad]; let p = P;
    // elde oyun yalnız sakinken; dövüşte ara sıra tek bir çevirme
    this.os -= dt; if (!this.oy && this.os < 0 && !m.sinema) { const sak = h.tet < .15 && m.v < .5; if (sak && this.bek > 3 && !P.yerde && this.ad !== 'surt') this.oyna(sec(h.hp < h.maxHp * .5 ? ['ter', 'omuz', 'kolluk'] : ['cevir', 'at', 'bak', 'omuz', 'kolluk', 'yumruk'])); else if (h.tet > .6 && m.v < 3 && (h.ykD ?? 9) > 5 && R() < .5) this.oyna('cevir'); this.os = sak ? 5 + R() * 7 : 6 + R() * 6; }
    this.don = this.hop = 0; if (this.oy) { const o = OYUN[this.oy]; this.ot += dt; if (this.ot >= o.d || m.v > 4.6 && !o.sv) this.oy = null; else { p = { ...P }; if (o.sv && this.oy !== 'omuz') { p.d = undefined; p.L = P.L || [.30, -.30, .14]; p.g = 0; } else if (!o.sv) { p.d = undefined; p.g = 0; } o.f(this.ot / o.d, p, this); if (this.kiv) { this.kiv = 0; const e = h.rig.world('handL', V(.02, -.06, .02)); G.fx.bolt(e, _a.set(e.x + (R() - .5) * .22, e.y + .10 + R() * .16, e.z + (R() - .5) * .22).clone(), { w: .008, k: 5, seg: 8, jag: .3, life: .10 }); } } }
    const sw = p.sw ?? .5, yur = m.kos, ko = yur ? kolOrta(-1, m.v, m.u, KO) : KO; // yürüyüşün kol salınımı: ortasından sapması, tutuşun izin verdiği kadar (silah kolu boş koldan az sallanır)
    const ox = yur ? (out[15] - ko[0]) * sw : 0, oy = yur ? (out[16] - ko[1]) * sw : 0, oz = yur ? (out[17] - ko[2]) * sw : 0;
    // balta yerdeyken elin yüksekliği başın zemine değdiği yerdir
    const tr = _a.set(p.R[0] + ox, p.R[1] + oy, p.R[2] + oz); const tw = _b.set(...p.W); if (yur) { /* sap kolun salınımıyla hafifçe öne arkaya yatar */ const a = (Math.atan2(out[19], out[20]) - ko[3]) * sw * .6, c = C(a), s = S(a), y = tw.y; tw.y = y * c + tw.z * s; tw.z = tw.z * c - y * s; tw.y += (out[1] + .04 + .02 * m.run) * (1.4 + 2.2 * m.run) * Math.sign(tw.z || 1); /* adımın ağırlığı: gövde çökerken baş hafifçe düşer */ } tw.normalize(); if (p.yerde && p.P) { gogus(h.rig, out); tr.set(...p.P).sub(_pc).applyQuaternion(_qc); tw.applyQuaternion(_qc); } // yere dayalı silah: hedef kök uzayında verilir
    // gövdenin ivmesi silahı geride bırakır (kütle)
    const l = this.la, K = 95, D = 15.5; const st = Math.max(1, Math.ceil(dt / .009)), e = dt / st, kw = p.yerde ? 220 : 58, dw = p.yerde ? 26 : 10.5; for (let i = 0; i < st; i++) {
      for (const [q, v, t] of [[this.r, this.rv, tr]]) { v.x += ((t.x - q.x) * K - v.x * D - l.x * .55) * e; v.y += ((t.y - q.y) * K - v.y * D - l.y * .35) * e; v.z += ((t.z - q.z) * K - v.z * D - l.z * .55) * e; q.addScaledVector(v, e); }
      const w = this.w, o = this.wv, dt1 = cl(w.dot(tw), -1, 1); _c.crossVectors(w, tw); const s = _c.length(), an = Math.atan2(s, dt1); if (s < 1e-3) _c.set(-1, 0, .2); _c.normalize(); if (dt1 < -.55) { /* tam ters yöne dönerken gövdenin içinden değil, dışından dolaşır */ _c.set(-1, .15, .1).addScaledVector(w, -w.dot(_c.set(-1, .15, .1))).normalize(); if (_g.crossVectors(_c, w).dot(tw) < -.2) _c.negate(); }
      o.x += (_c.x * an * kw - o.x * dw - (w.y * l.z - w.z * l.y) * 1.3) * e; o.y += (_c.y * an * kw - o.y * dw - (w.z * l.x - w.x * l.z) * 1.3) * e; o.z += (_c.z * an * kw - o.z * dw - (w.x * l.y - w.y * l.x) * 1.3) * e; o.clampLength(0, 16); const a = o.length() * e; if (a > 1e-6) w.applyQuaternion(_q.setFromAxisAngle(_g.copy(o).normalize(), a)).normalize();
    }
    // omza yaslanan balta omzun içinden geçmez
    if (this.ad === 'omuz' || this.ad === 'kosOmuz') { const k = (0 - this.r.z) / Math.min(-.05, this.w.z), y = this.r.y + this.w.y * k; if (y < .235) this.r.y += (.235 - y) * .5; }
    const ser = yur && p.d === undefined; /* hareket ederken boş sol kol yürüyüşe uyar */ for (const [k, v] of [['kay', p.kay ?? 0], ['g', p.d !== undefined ? 1 : p.g ?? 0], ['eR', p.eR ?? .5], ['eL', ser ? out[29] : p.eL ?? .5], ['kf', ser ? out[40] : p.k ?? .5], ['kr', this.hop > .02 ? .25 : .85], ['lx', (p.Lq || N3)[0]], ['ly', (p.Lq || N3)[1]], ['lz', (p.Lq || N3)[2]]]) mk[k] = damp(mk[k], v, k === 'kr' ? 26 : 8, dt);
    out[15] = this.r.x; out[16] = this.r.y; out[17] = this.r.z; out[18] = this.w.x; out[19] = this.w.y; out[20] = this.w.z;
    // sol el: sapın üstünde ya da serbest
    const tl = _a; if (p.d !== undefined) tl.copy(this.r).addScaledVector(this.w, p.d); else if (p.L && !yur) tl.set(...p.L); else tl.set(out[21], out[22], out[23]);
    const kl = p.d !== undefined ? 340 : 120, dl = p.d !== undefined ? 34 : 17; for (let i = 0; i < st; i++) { const v = this.lv, q = this.l; v.x += ((tl.x - q.x) * kl - v.x * dl - l.x * .4) * e; v.y += ((tl.y - q.y) * kl - v.y * dl) * e; v.z += ((tl.z - q.z) * kl - v.z * dl - l.z * .4) * e; q.addScaledVector(v, e); }
    out[21] = this.l.x; out[22] = this.l.y; out[23] = this.l.z; out[24] = mk.lx; out[25] = mk.ly; out[26] = mk.lz; out[27] = mk.g; out[28] = mk.eR; out[29] = mk.eL; out[40] = mk.kf; out[43] = mk.kr;
    const A = this.add, H = p.h || [], c = p.c || N3, s = p.s || N3, n = p.n || N3, q = yur ? .6 : 1; [H[0] || 0, H[1] || 0, H[2] || 0, H[3] || 0, H[4] || 0, H[5] || 0, ...s, ...c, ...n].forEach((v, i) => { A[i] = damp(A[i], v * q, 7, dt); out[i] += A[i]; });
    if (p.ro) out[16] += p.ro; if (p.lo) out[22] += p.lo;
  }
  // tutuş yönetmediği durumlarda el sapın üstündeki yerine döner
  birak(dt) { if (this.on) { this.on = 0; this.oy = null; } this.don = 0; this.hop = 0; this.k.kay = damp(this.k.kay, 0, 24, dt); }
  // gövde: ivme, nefes, ağırlık aktarma, bakınma, fren, yere çakılı ayaklar. op: çizilecek poz
  govde(op, m, dt) {
    const h = this.h, G = h.G, iv = 1 / Math.max(dt, .001), t = G.time; const ax = (h.vel.x - this.ovx || 0) * iv, az = (h.vel.z - this.ovz || 0) * iv; this.ovx = h.vel.x; this.ovz = h.vel.z; const c = C(-h.yaw), s = S(-h.yaw), dy = wrap(h.yaw - this.py) * iv; this.py = h.yaw; const lx = ax * c + az * s, lz = -ax * s + az * c;
    this.la.x = damp(this.la.x, cl(lx + dy * 2.2, -26, 26), 16, dt); this.la.z = damp(this.la.z, cl(lz, -26, 26), 16, dt); this.la.y = damp(this.la.y, m.kos ? S(h.ph * 12.566) * 9 * m.run : 0, 20, dt);
    // yorgunluk: vuruş, koşu ve yara nefesi hızlandırır
    const yuk = ['attack', 'heavy', 'spin', 'hit', 'dash', 'kaldir'].includes(h.st) ? .55 : h.boostG ? .22 : -.10; this.ef = cl(this.ef + yuk * dt, 0, 1); const yo = Math.max(this.ef, h.hp < h.maxHp * .3 ? .85 : 0); this.nf += dt * mix(1.45, 4.2, yo); const n = S(this.nf), am = mix(.010, .040, yo) * (m.kos ? .5 : 1); if (m.serbest) { op[9] += n * am - yo * .03; op[6] += .05 * yo; op[12] -= n * am * .7; op[16] += n * am * .45; op[22] += n * am * .45; op[1] += n * am * .25 - .012 * yo; }
    // ağırlık bir bacaktan ötekine geçer, boştaki diz gevşer
    if (m.dur) { this.at -= dt; if (this.at < 0) { this.at = 3.5 + R() * 5; this.yn = R() < .22 ? 0 : -Math.sign(this.yn || (R() < .5 ? 1 : -1)); } const y = h.tet > .4 ? this.yn * .45 : this.yn; this.ag = damp(this.ag, y, 1.9, dt); } else this.ag = damp(this.ag, 0, 6, dt); if (Math.abs(this.ag) > .003) { const a = this.ag, e = Math.abs(a); op[0] += a * .040; op[1] -= e * .010; op[5] += a * .050; op[8] -= a * .045; op[11] -= a * .020; op[14] += a * .012; op[4] += a * .05; }
    // küçük, düzensiz canlılık: hiçbir an donuk değil
    if (m.serbest) { const f = (a, b) => S(t * a) * .6 + S(t * b + 1.7) * .4; op[13] += f(.53, 1.27) * .030; op[12] += f(.41, .97) * .018; op[14] += f(.37, .83) * .014; op[10] += f(.31, .71) * .016; }
    // çevreye bakınma: baş önce, göğüs ardından
    this.gt -= dt; if (this.gt < 0) { this.gt = R() < .3 ? .6 + R() * .6 : 1.6 + R() * 3; const b = R() < .35; this.gz.set(b ? 0 : (R() * 2 - 1) * .62, b ? 0 : (R() * 2 - 1.2) * .13, 0); } const bk = m.dur && !m.sinema && h.tet < .2 && !h.bak && !this.oy ? 1 : 0; this.gy = damp(this.gy || 0, this.gz.x * bk, 6.5, dt); this.gp = damp(this.gp || 0, this.gz.y * bk, 6.5, dt); this.gc = damp(this.gc || 0, this.gy, 2.2, dt); op[13] += this.gy; op[12] += this.gp; op[10] += this.gc * .22;
    // fren: tuş bırakılınca ya da ters yöne basılınca gövde geriye yatar, öndeki ayak yeri tutar
    const v = m.v, dn = m.ters, fr = m.yerde && (m.kesik || dn) && v > 2.6 && (this.hz > 5.6 || this.fr > .05) ? 1 : 0; this.hz = Math.max(v, this.hz - dt * 14); this.fr = damp(this.fr, fr, fr ? 17 : 9, dt); if (this.fr > .02) { const k = this.fr, a = (i, x) => { op[i] += (x - op[i]) * k; }; op[3] -= .20 * k; op[1] -= .075 * k; op[2] -= .05 * k; op[6] += .10 * k; op[9] += .08 * k; op[12] += .05 * k; a(30, -.15); a(31, .09); a(32, -.16); a(33, -.35); a(34, -.45); a(35, .14); a(36, .10); a(37, .40); a(38, .22); a(39, .25); if (k > .4 && R() < .7) { const p = h.rig.world('footL'); p.y = .05; G.fx.smoke(p, 1, 2, [.5, .46, .40], { size: .6, life: .7, up: .4 }); } }
    this.ayak(op, m, dt); this.pin(op, dt);
  }
  // duran gövdenin ayakları yere çakılıdır; gövde uzaklaşınca ya da dönünce adım atıp yerini bulur
  ayak(op, m, dt) {
    const h = this.h, o = h.bl.out, Y = h.yaw + (h.yo || 0), c = C(Y), s = S(Y), dun = (x, z) => [h.pos.x + x * c + z * s, h.pos.z - x * s + z * c]; if (!m.dur || this.fr > .25) { this.ay = null; if (m.yerde) this.sonA = [30, 35].map(i => { const [x, z] = dun(op[i], op[i + 2]); return { x, z, y: op[i + 1], a: op[i + 4] + Y }; }); return; }
    if (!this.ay) { const z = this.sonA; this.ay = [30, 35].map((i, k) => { const [x, zz] = dun(op[i], op[i + 2]), q = z && Math.hypot(z[k].x - x, z[k].z - zz) < .9 ? z[k] : { x, z: zz, y: .09, a: op[i + 4] + Y }; return { x: q.x, z: q.z, a: q.a, t: q.y > .13 ? .35 : 1, d: .24, f: { ...q }, y0: Math.max(0, q.y - .09) }; }); this.ilk = .7; }
    this.ilk -= dt; const A = this.ay; [30, 35].forEach((i, k) => {
      const f = A[k], g = A[1 - k], [hx, hz] = dun(op[i], op[i + 2]), ha = op[i + 4] + Y, er = Math.hypot(hx - f.x, hz - f.z), da = Math.abs(wrap(ha - f.a)); let y = 0, pt = 0;
      if (f.t >= 1) { const es = this.ilk > 0 ? .055 : .13; if ((er > es || da > .42) && (g.t >= 1 || er > .55)) { f.t = 0; f.d = cl(.20 + er * .16, .20, .32); f.f = { x: f.x, z: f.z, a: f.a }; f.y0 = 0; } }
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.d); const e = ss(0, 1, f.t); f.x = mix(f.f.x, hx, e); f.z = mix(f.f.z, hz, e); f.a = f.f.a + wrap(ha - f.f.a) * e; y = S(Math.PI * f.t) * cl(.035 + er * .10, .03, .11) + f.y0 * (1 - e); pt = -.45 * S(Math.PI * f.t) * (1 - f.t) * 1.6; if (f.t >= 1 && er > .10 && !m.sinema) this.ses('step', .22); }
      const dx = f.x - h.pos.x, dz = f.z - h.pos.z; op[i] = dx * c - dz * s; op[i + 2] = dx * s + dz * c; op[i + 1] = o[i + 1] + y; op[i + 3] += pt; op[i + 4] = wrap(f.a - Y); // kalça havadaki ayağa göre hafifçe alçalır
    }); const f = A.find(q => q.t < 1); if (f) op[1] -= .010 * S(Math.PI * f.t); for (const i of [30, 32, 35, 37]) o[i] = op[i];
  }
  // yere dayalı silah: nefes ve ağırlık aktarma gövdeyi oynatır ama el ve sap kök uzayında çakılı kalır; baş yerde kaymaz, el sapta kaymaz
  pin(op, dt) { const p = TUTUS[this.ad], on = this.on && p.yerde && p.P && !this.oy; if (!on) { if (this.pk > .01 && this.kd !== undefined) this.k.kay = this.kd; this.pk = 0; return; } /* bırakırken el sapta olduğu yerde kalır, kaymaz */ this.pk = damp(this.pk || 0, 1, 5, dt); if (this.pk < .01) return; const k = this.pk; gogus(this.h.rig, op); _a.set(...p.P).sub(_c.set(-.052, -.047, 0).applyQuaternion(this.h.rig.mq.handR)).sub(_pc).applyQuaternion(_qc); /* P sapın eldeki noktası: bilek dönse de sap yerinde kalır */ _b.set(...p.W).normalize().applyQuaternion(_qc); op[15] += (_a.x - op[15]) * k; op[16] += (_a.y - op[16]) * k; op[17] += (_a.z - op[17]) * k; op[18] += (_b.x - op[18]) * k; op[19] += (_b.y - op[19]) * k; op[20] += (_b.z - op[20]) * k; }
  // elde duran baltanın yeri: sap boyunca kayma, elde dönme, havaya atma
  silah(M) { const q = M.quaternion; let K = this.k.kay; if (this.don) q.multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), this.don)); if (this.pk > .01) { const dy = _a.set(0, 0, 1).applyQuaternion(q).y; if (dy < -.5) this.kd = K += (BAS + (M.position.y - this.h.pos.y) / dy - K) * this.pk; } /* yere dayalıyken baş tam zemine oturur, el sap boyunca yerini bulur */ if (Math.abs(K) > .001) M.position.addScaledVector(_a.set(0, 0, 1).applyQuaternion(q), -K); if (this.hop) M.position.y += this.hop; }
}
