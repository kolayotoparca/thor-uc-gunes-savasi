// Beden dili: konuşurken ve dinlerken oynanan jestler. Thor ile öbür kahramanlar aynı iskeleti ve aynı pozu kullandığı için ortaktır
// Poz kanalları: h 0-5, s 6-8, c 9-11, n 12-14, R 15-17, W 18-20, L 21-23, Lq 24-26, g 27, eR 28, eL 29, k 40, kr 43
import * as T from 'three';
const S = Math.sin, PI = Math.PI, cl = T.MathUtils.clamp, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// el: [x, y, z] sol el için yazılır, sağ ele aynalanır; q: elin dönüşü; y: parmak kıvrımı; iki: iki el birden
const J = {
  basSalla: { d: 1.1, f: (k, f, w) => { f[12] += .17 * S(k * PI * 4) * S(PI * k) * w + .03 * w; } },
  hayir: { d: 1.3, f: (k, f, w) => { f[13] += .26 * S(k * PI * 4) * S(PI * k) * w; f[12] += .05 * w; } },
  basEg: { d: 2.6, f: (k, f, w) => { f[12] += .40 * w; f[9] += .10 * w; f[1] -= .008 * w; } },
  irkil: { d: .8, gir: .06, f: (k, f, w) => { const e = Math.exp(-k * 3.2) * w; f[9] -= .16 * e; f[12] -= .18 * e; f[2] -= .05 * e; f[16] += .06 * e; f[22] += .08 * e; } },
  elKaldir: { d: 1.7, el: [.27, .10, .33], q: [-.9, .2, .3], y: .10, e: .55, f: (k, f, w) => { f[13] -= .04 * w; } },
  elUzat: { d: 1.8, el: [.15, -.06, .47], q: [.2, .4, 1.3], y: .18, e: .35, f: (k, f, w) => { f[9] += .07 * w; f[6] += .04 * w; } },
  omuzSilk: { d: 1.35, iki: 1, el: [.34, -.20, .25], q: [.1, .5, 1.35], y: .15, e: .75, f: (k, f, w) => { const e = S(PI * ss(0, .8, k)) * w; f[16] += .05 * e; f[22] += .05 * e; f[14] += .14 * e; f[12] -= .03 * e; } },
  kolKavustur: { d: 3.6, iki: 1, cap: 1, el: [-.055, -.10, .235], q: [0, -.3, .6], y: .7, e: .75, f: (k, f, w) => { f[9] -= .05 * w; f[12] += .03 * w; } },
  isaret: { d: 1.7, el: [.20, .05, .52], q: [-.1, .1, .2], y: .85, e: .3, f: (k, f, w) => { f[10] -= .10 * w; f[9] += .04 * w; } },
  yumruk: { d: 1.8, el: [.20, -.07, .33], q: [-.3, .2, .9], y: 1.25, e: .55, f: (k, f, w, t) => { f[21] += .004 * S(t * 47) * w; f[22] += .004 * S(t * 53) * w; f[9] += .06 * w; f[12] += .06 * w; } },
  gogseEl: { d: 2.4, el: [-.035, .015, .225], q: [0, -.6, .4], y: .28, e: .7, f: (k, f, w) => { f[12] += .08 * w; } },
  dusun: { d: 2.8, el: [.045, .175, .235], q: [-.6, -.2, .9], y: .8, e: .45, f: (k, f, w) => { f[12] += .10 * w; f[14] += .07 * w; f[13] += .06 * S(k * 5) * w; } },
};
export const JESTLER = Object.keys(J);
export class Jest {
  constructor() { this.l = []; this.w = 0; }
  // sag: sağ elle (eli boş olanlar); d: süreyi uzat
  oyna(ad, o = {}) { const j = J[ad]; if (!j) return false; for (const x of this.l) x.bit = Math.min(x.bit, x.t + .35); this.l.push({ j, t: 0, d: Math.max(j.d, o.d || 0), bit: 1e9, sag: !!o.sag, g: o.g ?? 1 }); if (this.l.length > 3) this.l.shift(); return true; }
  sus() { for (const x of this.l) x.bit = Math.min(x.bit, x.t + .3); }
  uygula(f, dt, t = 0, tek = false) {
    for (const x of this.l) {
      x.t += dt; const j = x.j, son = Math.min(x.d, x.bit), w = ss(0, j.gir || .30, x.t) * (1 - ss(son - .42, son, x.t)) * x.g, k = cl(x.t / x.d, 0, 1); if (w > 0) {
        if (j.el) { const nef = .008 * S(t * 2.3 + x.d), kol = (o, m, qo) => { f[o] += (m * j.el[0] - f[o]) * w; f[o + 1] += (j.el[1] + nef - f[o + 1]) * w; f[o + 2] += (j.el[2] - f[o + 2]) * w; }, sag = x.sag && !tek;
          if (!sag || j.iki) { kol(21, 1); for (let i = 0; i < 3; i++) f[24 + i] += (j.q[i] - f[24 + i]) * w; f[27] *= 1 - w; f[29] += (j.e - f[29]) * w; f[40] += (j.y - f[40]) * w; }
          if ((sag || j.iki) && !tek) { if (j.cap) { f[15] += (.06 - f[15]) * w; f[16] += (-.15 - f[16]) * w; f[17] += (.27 - f[17]) * w; } else kol(15, -1); const W = [.35, .55, .65]; for (let i = 0; i < 3; i++) f[18 + i] += (W[i] - f[18 + i]) * w; f[28] += (j.e - f[28]) * w; f[43] += (j.y - f[43]) * w; } }
        j.f(k, f, w, t);
      }
    } this.l = this.l.filter(x => x.t < Math.min(x.d, x.bit));
  }
}
