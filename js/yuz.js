// Yüz: 12 kas kanalı; göz kırpma, bakış sıçraması, duygu ve cümleden çıkan dudak senkronu
// kanallar: 0 çene 1 kırpma 2 gülümseme 3 hüzün 4 öfke 5 büzme 6 diş 7 dudak kapama 8 kısık göz 9 kaş kaldırma 10 bakış yatay 11 bakış dikey (aşağı +)
const R = Math.random, cl = (v, a, b) => Math.max(a, Math.min(b, v)), S = Math.sin;
const V = { a: [.40, .10, 0], â: [.40, .10, 0], e: [.25, .30, 0], ı: [.13, .22, 0], i: [.11, .36, 0], î: [.11, .36, 0], o: [.27, 0, .55], ö: [.22, 0, .62], u: [.12, 0, .78], ü: [.10, 0, .82], m: [0, 0, 0, .8], b: [.01, 0, 0, .8], p: [0, 0, 0, .85], f: [.05, .26, 0, .28], v: [.05, .22, 0, .28], w: [.08, 0, .7], s: [.05, .32, 0], z: [.05, .30, 0], c: [.07, .20, .20], ç: [.07, .16, .28], ş: [.06, .10, .40], j: [.06, .10, .38], l: [.15, .12, 0], n: [.10, .10, 0], t: [.07, .14, 0], d: [.09, .12, 0], r: [.12, .08, .08], k: [.15, .08, 0], g: [.14, .06, 0], ğ: [.16, .04, 0], h: [.20, .04, 0], y: [.10, .24, 0] };
const VOW = /[aâeıiîoöuü]/;
export const DUYGU = {
  notr: {}, sevinc: { 2: .42, 8: .34, 9: .12 }, gulus: { 2: .52, 8: .45, 0: .10, 6: .18, 9: .15 }, huzur: { 1: 1, 2: .34, 3: .22, 8: .1 }, huzun: { 3: .85, 8: .18, 7: .18 }, ofke: { 4: .85, 8: .38, 7: .22 }, bagir: { 0: .62, 6: .62, 4: .9, 8: .30 }, haykir: { 0: .96, 6: .72, 4: 1, 8: .60 }, aci: { 8: .8, 4: .55, 6: .55, 0: .18, 3: .4 }, korku: { 9: .85, 3: .55, 0: .07 }, saskin: { 9: .9, 0: .14 }, gurur: { 9: .25, 2: .18, 8: .18 }, yorgun: { 1: .30, 3: .35, 0: .05 }, duygulu: { 3: .62, 2: .28, 8: .26 }, boyun: { 1: .55, 3: .7, 7: .3 }, azim: { 4: .45, 8: .30, 7: .16 }, alay: { 2: .36, 9: .36, 8: .30, 4: .08 }, sefkat: { 2: .30, 3: .30, 8: .26, 9: .08 }, fisilti: { 8: .22, 9: .14, 0: .03 },
};
import * as T3 from 'three'; const _b = new T3.Vector3(), _q = new T3.Quaternion(), _u = new T3.Vector3(0, 1, 0);
// göz açısı: hedefin başa göre yönü (başın dönemediği kalan açıyı gözler tamamlar)
export const bakis = (r, yaw, t, ks = 1) => { const M = r.root.matrixWorld.elements, h = r.mp.head; _b.set(h.x, h.y + .09, h.z + .07).applyMatrix4(r.root.matrixWorld); _b.set(t.x - _b.x, t.y - _b.y, t.z - _b.z).applyAxisAngle(_u, -yaw).applyQuaternion(_q.copy(r.mq.head).invert()); const y = Math.atan2(_b.x, Math.max(.05, _b.z)), p = Math.atan2(-_b.y, Math.hypot(_b.x, _b.z)); return { x: y / .40, y: p / .40 }; };
export class Yuz {
  constructor(mat) { this.u = mat.userData.u?.uF?.value || new Float32Array(12); this.w = new Float32Array(12); this.duygu = 'notr'; this.k = 1; this.bt = 1 + R() * 3; this.b = 0; this.st = 0; this.gx = this.gy = 0; this.hx = this.hy = 0; this.q = null; this.qt = 0; this.sev = 0; this.sd = R() * 50; this.t = 0; this.an = null; this.at = 0; this.tw = 0; }
  bagla(mat) { this.u = mat.userData.u?.uF?.value || this.u; }
  duy(d, k = 1) { this.duygu = DUYGU[d] ? d : 'notr'; this.k = k; return this; }
  // anlık ifade: darbe, haykırış
  an_(d, t = .4) { this.an = DUYGU[d]; this.at = t; this.aT = t; }
  // cümleyi ağız şekillerine çevir. Ses kaydı varsa süreyi kayıt belirler: harfler yalnız biçim verir, ses sürdükçe akar, kesilince ağız kapanır
  konus(t, dur, lev) { const q = [], s = t.toLocaleLowerCase('tr'); let n = 0; for (const c of s) { if (lev && !V[c]) continue; if (c === ' ') { q.push([null, .55]); n += .55; } else if (/[,;:]/.test(c)) { q.push([null, 2.2]); n += 2.2; } else if (/[.!?…]/.test(c)) { q.push([null, 1.6]); n += 1.6; } else if (V[c]) { const w = VOW.test(c) ? 1.15 : .62; q.push([V[c], w, VOW.test(c)]); n += w; } } const u = lev ? .1 : Math.min(.085, Math.max(.2, dur - .35) / Math.max(1, n)); let a = 0; this.q = q.map(([v, w, o]) => { const r = [a, a + w * u, v, o]; a += w * u; return r; }); this.qt = 0; this.qe = a; this.lev = lev || null; this.qs = dur + 4; this.gur = /!/.test(t) ? 1.35 : 1; }
  sus() { this.q = null; }
  get konusuyor() { return !!this.q && (!!this.lev || this.qt < this.qe); }
  update(dt, look) {
    this.t += dt; const w = this.w, T = this.T || (this.T = new Float32Array(12)), D = DUYGU[this.duygu], t = this.t + this.sd; T.fill(0); for (const i in D) T[i] = D[i] * this.k;
    if (this.at > 0) { this.at -= dt; const e = Math.min(1, this.at / this.aT * 2.2); for (let i = 0; i < 10; i++) T[i] = T[i] * (1 - e) + (this.an[i] || 0) * e; }
    // canlılık: durağan yüz bile hiç donmaz
    T[2] += .025 * S(t * .7) + .02 * S(t * 1.9 + 1); T[9] += .05 * Math.max(0, S(t * .43) - .55); T[4] += .04 * Math.max(0, S(t * .31 + 2) - .5); T[7] += .05 * Math.max(0, S(t * .53 + 4) - .6);
    // dudaklar
    let r0 = 11, talk = 0; if (this.q) { const L = this.lev ? this.lev() : 1, ses = L > .05; if (!this.lev || ses) this.qt += dt; if (this.lev && this.qe && this.qt >= this.qe) this.qt %= this.qe; if (this.lev ? L < 0 || (this.qs -= dt) < 0 : this.qt > this.qe + .12) this.q = null; else { talk = 1; r0 = 24; let c = null; if (ses) for (const s of this.q) if (this.qt + .035 >= s[0] && this.qt + .035 < s[1]) { c = s; break; } const g = this.lev ? cl(L * 1.5, .05, 1.35) : (.82 + .22 * S(t * 5.1)) * this.gur; const a = c?.[2], m = 1 - .55 * Math.min(1, T[1]); if (a) { T[0] = T[0] * .35 + a[0] * g; T[6] = T[6] * .4 + a[1] * (.7 + .3 * g); T[5] += a[2]; T[7] = a[3] || 0; T[2] *= .72; if (c[3] && R() < dt * 2.2) this.tw = 1; } else { T[0] *= .3; T[7] *= .4; } T[0] *= m > 0 ? 1 : 1; } } this.talk = talk; this.tw *= Math.exp(-dt * 3.2); T[9] += this.tw * .30; T[3] += this.tw * .12;
    // göz kırpma
    if (T[1] < .8) { this.bt -= dt; if (this.bt < 0) { this.b = .001; this.bt = (R() < .16 ? .28 : 1.6 + R() * 3.6) * (talk ? .8 : 1); } } if (this.b > 0) { this.b += dt; const x = this.b; const k = x < .065 ? x / .065 : x < .10 ? 1 : Math.max(0, 1 - (x - .10) / .13); if (x > .24) this.b = 0; this.bk = k; } else this.bk = 0;
    // bakış: hedefe kilitli, ama küçük sıçramalarla
    this.st -= dt; if (this.st < 0) { this.st = .35 + R() * 1.5; const a = R() < .16 && !look?.sabit ? .34 : .09; this.hx = (R() * 2 - 1) * a; this.hy = (R() * 2 - 1) * a * .5; if (a > .2 && R() < .5 && !this.b) this.b = .001; } const gx = cl((look?.x || 0) + this.hx, -.8, .8), gy = cl((look?.y || 0) + this.hy, -.55, .7), ks = 1 - Math.exp(-dt * 38); this.gx += (gx - this.gx) * ks; this.gy += (gy - this.gy) * ks;
    for (let i = 0; i < 10; i++) { const r = i === 0 || i >= 5 && i <= 7 ? r0 : i === 1 ? 7 : 6; w[i] += (T[i] - w[i]) * (1 - Math.exp(-dt * r)); }
    const u = this.u; for (let i = 0; i < 10; i++) u[i] = w[i]; u[1] = Math.max(cl(w[1], 0, 1), this.bk); u[10] = this.gx; u[11] = this.gy; if (u[1] > .6) u[8] *= .5;
  }
  sifirla() { this.q = null; this.at = 0; this.duygu = 'notr'; this.w.fill(0); this.u.fill(0); }
}
