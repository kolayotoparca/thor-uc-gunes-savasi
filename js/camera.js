// Üçüncü şahıs kamera: omuz takibi, kilitlenme, sarsıntı, sinematik çekimler
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = T.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const n1 = (t, s) => Math.sin(t * 1.0 + s) * .5 + Math.sin(t * 2.3 + s * 2.1) * .3 + Math.sin(t * 4.1 + s * .7) * .2;
export class Cam {
  constructor(eng) { this.c = eng.cam; this.e = eng; this.yaw = 0; this.pitch = .12; this.d = 5; this.tr = 0; this.tg = V(0, 1.5, 0); this.fov = 58; this.kick = 0; this.sh = .55; this.shot = null; this.t = 0; this.pos = V(); this.look = V(); this.shakeK = 1; this.ix = V(); this.iv = V(); this.rl = 0; this.rv = 0; }
  shake(k) { this.tr = Math.min(1, this.tr + k * this.shakeK); } punch(k) { this.kick = Math.max(this.kick, k); }
  // darbe tepmesi: kamera vuruş yönüne itilir, yay gibi geri gelir
  darbe(d, k, roll = 0) { const s = k * this.shakeK; this.iv.addScaledVector(d, 5.2 * s); if (this.iv.length() > 11) this.iv.setLength(11); this.rv = cl(this.rv + roll * s * 1.15, -2.4, 2.4); }
  yay(dt) { let n = Math.max(1, Math.ceil(dt / .009)); if (n > 12) n = 12; const h = Math.min(dt, .1) / n; for (let i = 0; i < n; i++) { this.iv.addScaledVector(this.ix, -620 * h).multiplyScalar(1 - 19 * h); this.ix.addScaledVector(this.iv, h); this.rv += (-520 * this.rl - 17 * this.rv) * h; this.rl += this.rv * h; } if (this.ix.lengthSq() > .16) this.ix.setLength(.4); }
  // çekim: {p:[a,b], l:[a,b], fov:[a,b], d, ease} — p/l sabit, dizi ya da fonksiyon olabilir
  play(s) { this.shot = { ...s, t: 0 }; this.e.cut = !s.soft; if (s.soft) { this.s0 = { p: this.pos.clone(), l: this.look.clone(), f: this.fov }; } }
  stop(soft) { if (this.shot && soft) { this.bl = { p: this.c.position.clone(), q: this.c.quaternion.clone(), t: 0, d: soft === true ? .9 : soft }; } else this.e.cut = true; this.shot = null; }
  update(dt, h, I, lock) {
    this.t += dt; this.tr = Math.max(0, this.tr - dt * 1.35); this.kick = damp(this.kick, 0, 5, dt); this.yay(dt); const s2 = this.tr * this.tr, T0 = this.t * 21, c = this.c;
    if (this.shot) {
      const s = this.shot; s.t += dt; let k = cl(s.t / s.d, 0, 1); k = s.ease === 'lin' ? k : s.ease === 'out' ? 1 - (1 - k) ** 3 : k * k * (3 - 2 * k); const ev = (v, o) => { if (typeof v === 'function') return v(k, s.t); if (Array.isArray(v)) return o.copy(v[0]).lerp(v[1], k); return v; }; const p = V().copy(ev(s.p, V())), l = V().copy(ev(s.l, V())); let f = Array.isArray(s.fov) ? T.MathUtils.lerp(s.fov[0], s.fov[1], k) : s.fov || 45;
      if (s.soft) { const q = cl(s.t / (s.soft === true ? 1.1 : s.soft), 0, 1), e = q * q * (3 - 2 * q); p.lerpVectors(this.s0.p, p, e); l.lerpVectors(this.s0.l, l, e); f = this.s0.f + (f - this.s0.f) * e; } this.pos.copy(p); this.look.copy(l); this.fov = f; const hh = s.hand ?? .35; c.position.copy(p); c.position.x += n1(this.t * 1.1, 1) * .03 * hh; c.position.y += n1(this.t * 1.3, 4) * .03 * hh; c.lookAt(l); c.rotateZ((s.roll || 0) + n1(this.t, 9) * .006 * hh + n1(T0, 7) * s2 * .05); c.rotateX(n1(T0, 3) * s2 * .06); c.rotateY(n1(T0, 5) * s2 * .06); c.position.addScaledVector(this.ix, .6); c.rotateZ(this.rl * .6); c.fov = f; c.updateProjectionMatrix(); const D = this.e.dof; D.f = s.foc ? (typeof s.foc === 'function' ? s.foc(k, s.t) : s.foc) : p.distanceTo(l); D.a = s.ap ?? cl((48 - f) / 26, 0, .8) * (D.f < 14 ? 1 : 0); return;
    }
    this.e.dof.a = 0;
    if (I) { this.yaw -= I.lx; this.pitch = cl(this.pitch + I.ly, -1.15, 1.2); }
    const fly = h.flying, big = lock ? lock.size || 1 : 1; let D = fly ? 6.3 : 4.35; let sh = .72;
    if (lock && !h.aiming) { const a = lock.aim(V()), dx = a.x - h.pos.x, dz = a.z - h.pos.z, l = Math.hypot(dx, dz), y = Math.atan2(dx, dz); if (l > 1.4) { this.yaw = wrap(this.yaw + wrap(y - .16 - this.yaw) * (1 - Math.exp(-4.2 * dt))); const el = Math.atan2(a.y - (h.pos.y + 2.2), Math.max(3, l)); this.pitch = damp(this.pitch, cl(-el * .55 + .10, -.62, .7), 3, dt); } D += Math.min(3.6, big * 1.1); }
    if (h.aiming) { D = 2.7; sh = .85; } if (h.boost) D += 1.2; D += (h.camD || 0); this.d = damp(this.d, D, h.aiming ? 12 : 4, dt); this.sh = damp(this.sh, sh, 8, dt);
    const ty = h.pos.y + (fly ? 1.35 : 1.62) - (h.crouch || 0); this.tg.x = damp(this.tg.x, h.pos.x, 22, dt); this.tg.z = damp(this.tg.z, h.pos.z, 22, dt); this.tg.y = damp(this.tg.y, ty, 11, dt); if (this.tg.distanceTo(h.pos) > 9) this.tg.copy(h.pos).y += 1.6;
    const cp = Math.cos(this.pitch), f = V(Math.sin(this.yaw) * cp, -Math.sin(this.pitch), Math.cos(this.yaw) * cp), r = V(-Math.cos(this.yaw), 0, Math.sin(this.yaw)); const p = V().copy(this.tg).addScaledVector(r, this.sh).addScaledVector(f, -this.d); if (p.y < .38) { const k = (this.tg.y - .38) / Math.max(.01, this.tg.y - p.y); p.lerpVectors(V().copy(this.tg).addScaledVector(r, this.sh * k), p, k); p.y = .38; }
    this.dir = f; this.pos.copy(p); this.look.copy(p).addScaledVector(f, 12); c.position.copy(p); c.lookAt(this.look); this.fov = damp(this.fov, (h.boost ? 72 : h.aiming ? 48 : 59) + this.kick * 9, 6, dt); c.fov = this.fov; c.rotateX(n1(T0, 3) * s2 * .075); c.rotateY(n1(T0, 5) * s2 * .075); c.rotateZ(n1(T0, 7) * s2 * .06 + (h.bank || 0) * -.10); c.position.y += n1(T0, 11) * s2 * .22; c.position.add(this.ix); if (c.position.y < .3) c.position.y = .3; c.rotateZ(this.rl);
    if (this.bl) { const b = this.bl; b.t += dt; const k = cl(b.t / b.d, 0, 1), e = k * k * (3 - 2 * k); c.position.lerpVectors(b.p, c.position.clone(), e); c.quaternion.slerpQuaternions(b.q, c.quaternion.clone(), e); if (k >= 1) this.bl = null; } c.updateProjectionMatrix();
  }
}
