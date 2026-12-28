// Thor'un vuruşları: yere basan ayaklar (açık) + yeniden yazılmış sallama klipleri (KAPALI: görüntüyle doğrulanmadı, eski klipler oynar)
// Süreler, isabet pencereleri ve ilerleme çizelgeleri rig.js'teki eski kliplerden aynen alınır; burada yalnız pozlar değişir
import * as T from 'three'; import { clip, sample, CLIPS, BASE, PN } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, cl = T.MathUtils.clamp, mix = T.MathUtils.lerp, wrap = a => Math.atan2(S(a), C(a)), yum = x => x * x * (3 - 2 * x), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const _e = new T.Euler(), _q = new T.Quaternion(), _v = V();
// klip: yeni klipler hero.js'e bağlanmadı (poz() çağrılmıyor); bağlanıp bakılmadan açılmasın. ayak: basan ayağı dünyada çakılı tutar
export const AYAR = { klip: false, ayak: true };
const al = (ad, keys, o = {}) => { const e = CLIPS[ad], c = clip(e.len, keys, o); for (const k in e) if (k !== 'K' && k !== 'len') c[k] = e[k]; return c; };
export const VUR = {
  // 1: sağdan sola yatay biçme. Ağırlık arka ayakta toplanır, kalça açılır, kol ardından gelir, öndeki ayak basar
  a1: al('a1', [[0, {}],
    [.10, { h: [-.05, -.13, -.07, .04, -.80, -.02], s: [.04, -.30, .03], c: [.02, -.42, .03], n: [.02, 1.05, 0], R: [-.50, .09, -.12], W: [-.50, .28, -.82], eR: .6, L: [.34, .03, .30], FR: [-.23, .09, -.27, 0, -1.0], FL: [.13, .09, .21, 0, -.05] }],
    [.17, { h: [-.01, -.16, .04, .08, -.22, 0], s: [.08, -.08, 0], c: [.06, -.16, 0], n: [0, .40, 0], R: [-.44, .06, .26], W: [-.84, .10, .53], eR: .4, L: [.36, -.06, .16], FL: [.14, .15, .34, .15, 0], FR: [-.22, .09, -.30, -.35, -.85], tR: .5 }],
    [.21, { h: [.03, -.18, .10, .12, .12, .02], s: [.12, .12, -.02], c: [.10, .16, -.03], n: [.02, -.25, 0], R: [-.19, .02, .53], W: [-.06, .03, 1], eR: .3, L: [.33, -.20, -.02], k: .9, FL: [.14, .09, .40, 0, 0], FR: [-.21, .11, -.34, -.55, -.6], tR: .7 }],
    [.29, { h: [.05, -.16, .13, .12, .58, .03], s: [.12, .40, -.04], c: [.08, .50, -.05], n: [0, -1.0, 0], R: [.20, -.01, .44], W: [.88, .03, .47], L: [.30, -.24, -.18], FR: [-.20, .10, -.26, -.45, -.3], tR: .6 }],
    [.42, { h: [.05, -.12, .12, .08, .62, .02], s: [.10, .38, -.04], c: [.06, .52, 0], R: [.34, -.06, .26], W: [.74, .06, -.67], FR: [-.20, .09, -.24, -.2, -.3], tR: .2 }],
    [.62, { ...BASE }]]),
  // 2: ters elle aşağıdan yukarı çapraz. Sağ ayak öne geçer, silah sol kalçadan sağ omzun üstüne çıkar: bitişi 3'ün hazırlığıdır
  a2: al('a2', [[0, { h: [.05, -.12, .12, .08, .60, .02], s: [.10, .36, -.04], c: [.06, .50, 0], n: [0, -.95, 0], R: [.34, -.08, .26], W: [.74, .02, -.67], L: [.30, -.22, -.14], k: .9, FR: [-.20, .09, -.24, -.2, -.3], FL: [.14, .09, -.30, -.4, .1] }],
    [.08, { h: [.07, -.18, .10, .10, .78, .03], s: [.12, .40, -.04], c: [.10, .60, .02], n: [.05, -1.1, 0], R: [.33, -.22, .22], W: [.68, -.34, -.65], eR: .1, L: [.24, -.10, .30], FR: [-.19, .15, -.10, -.5, -.2], tR: .5 }],
    [.15, { h: [.02, -.15, .12, .10, .22, 0], s: [.10, .14, 0], c: [.08, .22, 0], n: [0, -.5, 0], R: [.12, -.18, .47], W: [.62, -.34, .70], eR: .2, L: [.34, -.06, .20], FR: [-.15, .16, .18, .1, -.1], tR: 0 }],
    [.20, { h: [-.01, -.12, .14, .06, -.18, 0], s: [.04, -.10, 0], c: [.0, -.20, 0], n: [.02, .45, 0], R: [-.19, .08, .52], W: [-.02, .22, .98], eR: .3, L: [.38, -.02, .02], FR: [-.15, .09, .32, 0, -.1] }],
    [.28, { h: [-.03, -.07, .14, -.04, -.72, 0], s: [-.06, -.26, 0], c: [-.10, -.36, 0], n: [.08, 1.0, 0], R: [-.46, .30, .20], W: [-.78, .60, .16], eR: .5, L: [.40, .04, -.12] }],
    [.42, { h: [-.03, -.08, .12, -.04, -.68, 0], R: [-.44, .38, .04], W: [-.46, .68, -.57], eR: .7 }],
    [.60, { ...BASE }]]),
  // 3: sağ omzun üstünden sola aşağı çapraz indirme. Gövde önce gerilir, sol ayak basarken silah iner: bitişi 4'ün hazırlığıdır
  a3: al('a3', [[0, { h: [-.03, -.08, .10, -.04, -.66, 0], s: [-.06, -.24, 0], c: [-.10, -.34, 0], n: [.08, .95, 0], R: [-.44, .36, .06], W: [-.50, .68, -.53], eR: .7, L: [.36, .02, .10], FR: [-.16, .09, .28, 0, -.2], FL: [.14, .09, -.32, -.4, .1] }],
    [.13, { h: [-.02, .0, .04, -.14, -.50, 0], s: [-.16, -.16, 0], c: [-.20, -.24, 0], n: [.20, .70, 0], R: [-.27, .57, -.06], W: [-.14, .50, -.85], eR: .8, L: [.20, .24, .36], k: .2, FL: [.14, .16, -.06, -.3, 0], tL: .4 }],
    [.20, { h: [0, -.06, .10, .04, -.22, 0], s: [.02, -.06, 0], c: [-.02, -.10, 0], n: [.05, .30, 0], R: [-.20, .55, .26], W: [-.06, .88, .47], eR: .5, L: [.30, .10, .30], FL: [.14, .17, .30, .15, 0], tL: 0, FR: [-.17, .09, -.12, -.4, -.5], tR: .5 }],
    [.26, { h: [.02, -.19, .14, .24, .14, 0], s: [.22, .08, 0], c: [.22, .14, 0], n: [-.25, -.15, 0], R: [-.10, .22, .55], W: [.12, .30, .95], eR: .3, L: [.34, -.14, .06], k: .9, FL: [.14, .09, .44, 0, 0], FR: [-.19, .11, -.30, -.6, -.5], tR: .7 }],
    [.34, { h: [.04, -.27, .16, .36, .42, .02], s: [.30, .22, 0], c: [.24, .30, 0], n: [-.38, -.55, 0], R: [.18, -.02, .48], W: [.55, -.14, .82], L: [.30, -.24, -.14] }],
    [.50, { h: [.04, -.25, .15, .32, .46, .02], R: [.24, -.04, .42], W: [.70, -.12, .70] }],
    [.74, { ...BASE }]]),
  // ağır vuruş, yükleme: silah iki elde sağ omzun arkasında, ağırlık arka bacakta
  hv0: al('hv0', [[0, {}],
    [.30, { h: [-.03, -.20, -.07, 0, -.75, 0], s: [-.02, -.25, 0], c: [-.06, -.30, 0], n: [0, .78, 0], R: [-.24, .20, .16], W: [-.42, .66, -.62], g: 1, eR: .6, eL: .5, FR: [-.26, .09, -.34, 0, -1.0], FL: [.18, .09, .26, 0, -.2] }],
    [.55, { h: [-.03, -.23, -.08, 0, -.80, 0], R: [-.25, .21, .14] }]], { d: -.26 }),
};
const GER = .60, LM = .862, AKTIF = new Set(['attack', 'charge', 'heavy', 'quake']);
export class Vurus {
  constructor(h) { this.h = h; this.A = null; this.cok = 0; this.tas = 0; this.on = 0; this.a = new Float32Array(PN); this.b = new Float32Array(PN); }
  // vuruş pozu (AYAR.klip kapalıyken false döner, eski klip oynar). zn: kinetik zincir gecikmesi: kalça ve ayaklar önde gider, silah bir an geriden gelir
  poz(ad, t, out, zn = .02) {
    const c = AYAR.klip && VUR[ad]; if (!c) return false; sample(c, t, out); this.tas = 1;
    if (zn) { sample(c, t + zn, this.a); sample(c, t - zn, this.b); for (let i = 0; i < 9; i++) out[i] = i < 6 ? this.a[i] : (this.a[i] + out[i]) / 2; for (let i = 30; i < 43; i++) out[i] = this.a[i]; for (let i = 18; i < 21; i++) out[i] = this.b[i]; }
    if (c.d !== undefined && out[27] > .01) { const g = Math.min(1, out[27]), l = Math.hypot(out[18], out[19], out[20]) || 1; for (let i = 0; i < 3; i++) out[21 + i] = mix(out[21 + i], out[15 + i] + out[18 + i] / l * c.d, g); } // sol el gerçekten sapın üstünde
    return true;
  }
  acik(h) { return AYAR.ayak && h.gr && !h.flying && h.pos.y < .05 && !h.G.cine && h.rig.root.visible && AKTIF.has(h.st); }
  // yere basan ayaklar: basan ayak dünyada çakılı kalır (kaymaz); klip ayağı kaldırınca adım atılır, bacak yetmeyince ya da hedef uzaklaşınca ayak kalkıp yerini bulur
  ayak(op, dt) {
    const h = this.h, Y = h.yaw + (h.yo || 0), c = C(Y), s = S(Y), px = h.pos.x, pz = h.pos.z, dun = (x, z) => [px + x * c + z * s, pz - x * s + z * c], kok = (X, Z) => { const dx = X - px, dz = Z - pz; return [dx * c - dz * s, dx * s + dz * c]; }, tas = this.tas; this.tas = 0;
    if (!this.acik(h) || !this.A) { this.on = 0; this.cok = 0; this.A = [0, 1].map(k => { const i = 30 + 5 * k, [x, z] = dun(op[i], op[i + 2]); return { x, z, a: op[i + 4] + Y, pin: op[i + 1] < .125 ? 1 : 0, ad: 0, ox: 0, oz: 0, oa: 0 }; }); return; }
    this.on = 1; _q.setFromEuler(_e.set(op[3], op[4], op[5], 'YXZ')); let dus = 0; const A = this.A;
    for (let k = 0; k < 2; k++) {
      const i = 30 + 5 * k, f = A[k], g = A[1 - k], sg = k ? 1 : -1, tx = op[i], ty = op[i + 1], tz = op[i + 2], hava = ty > .125;
      if (f.pin && hava) { f.pin = 0; f.ad = 0; const [rx, rz] = kok(f.x, f.z); f.ox = rx - tx; f.oz = rz - tz; f.oa = wrap(f.a - Y - op[i + 4]); }
      if (f.pin) {
        let [rx, rz] = kok(f.x, f.z); _v.set(sg * .10, -.04, 0).applyQuaternion(_q); const jx = op[0] + _v.x, jy = 1 + op[1] + _v.y, jz = op[2] + _v.z, hd = Math.hypot(rx - jx, rz - jz), th = Math.hypot(tx - jx, tz - jz), da = Math.abs(wrap(f.a - Y - op[i + 4])), er = Math.hypot(rx - tx, rz - tz);
        if (!f.ad && (hd > GER && th < hd - .08 || da > 1.2 || sg * rx < -.12 && sg * tx > -.05 || !tas && er > .30) && (!g.ad || hd > GER + .14)) { f.ad = 1; f.t = 0; f.d = cl(.07 + er * .10, .08, .15); f.fx = f.x; f.fz = f.z; f.fa = f.a; f.er = er; }
        if (f.ad) { f.t = Math.min(1, f.t + dt / f.d); const e = yum(f.t), [wx, wz] = dun(tx, tz), u = S(Math.PI * f.t); f.x = mix(f.fx, wx, e); f.z = mix(f.fz, wz, e); f.a = f.fa + wrap(op[i + 4] + Y - f.fa) * e; [rx, rz] = kok(f.x, f.z); op[i + 1] = ty + u * cl(.04 + f.er * .08, .04, .10); op[i + 3] -= .4 * u * (1 - f.t); if (f.t >= 1) f.ad = 0; }
        else if (rz < jz - .10) { const u = cl((hd - .28) / .30, 0, 1); op[i + 3] = Math.min(op[i + 3], -.85 * u); op[41 + k] = Math.max(op[41 + k], .8 * u); op[i + 1] += .05 * u; f.a += wrap(op[i + 4] + Y - f.a) * (1 - Math.exp(-10 * dt)) * u; } // geride kalan ayak parmak ucunda döner
        op[i] = rx; op[i + 2] = rz; op[i + 4] = wrap(f.a - Y); const dy = jy - op[i + 1], q = Math.hypot(rx - jx, rz - jz), gerek = q < LM ? dy - Math.sqrt(LM * LM - q * q) : .2; if (gerek > dus) dus = gerek;
      } else {
        const z = Math.exp(-dt * 20); f.ox *= z; f.oz *= z; f.oa *= z; op[i] = tx + f.ox; op[i + 2] = tz + f.oz; op[i + 4] += f.oa; [f.x, f.z] = dun(op[i], op[i + 2]); f.a = op[i + 4] + Y; if (!hava) { f.pin = 1; f.ad = 0; }
      }
    }
    this.cok = damp(this.cok, cl(dus, 0, .2), 30, dt); op[1] -= this.cok; // ayaklar açılınca kalça alçalır, bacak boyu yeter
    if (h.tu) h.tu.sonA = A.map((f, k) => ({ x: f.x, z: f.z, y: op[31 + 5 * k], a: f.a })); // bekleyişe dönerken ayaklar buradan devralınır
  }
}
