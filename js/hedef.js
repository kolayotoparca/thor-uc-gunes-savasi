// Görev hedefleri: vurulup kırılan dünya nesneleri (mühür, hat düğümü, çekirdek) ve düşmanın saldırdığı korunacak nesneler (kalkan direği).
// Düşman arayüzünü taklit eder (KOD-4 "foe interface"): Thor'un vuruşu, fırlatılan çekiç, yıldırım ve kilit bunları da bulur.
// Ayrıca Loki'nin büyüsü altındaki düşmanların ortak izi (buyuIz) ve "en yakın öteki düşman" araması burada durur.
import * as T from 'three'; import { MAGE, EMB, CYAN, LM } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, cl = T.MathUtils.clamp, R = Math.random, vr = f => (R() * 2 - 1) * f;
export class Hedef {
  constructor(G, o = {}) {
    this.G = G; this.o = o; const p = o.p || V(); this.taban = V(p.x, p.y || 0, p.z); this.rad = o.r ?? 1.2; this.boy = o.h ?? this.rad * 2; this.pos = V(p.x, this.taban.y + this.boy * .5, p.z); this.yaw = 0; this.s = 1; this.size = o.size ?? Math.max(1.4, this.rad * 1.6);
    this.maxHp = this.hp = (o.hp ?? 300) * (o.zor === false ? 1 : G.diff.hp); this.po = 0; this.d = { poise: 1, sc: o.sc ?? 60 }; this.name = o.ad || 'Hedef'; this.type = o.tip || 'hedef'; this.flyer = false; this.dead = false; this.free = false; this.dost = !!o.dost; this.untouch = this.dost || !!o.kapali; this.hitF = 0; this.t = 0; this.hT = 0; this.c = o.renk || (this.dost ? CYAN : EMB); this.sonVur = -9;
    if (!G.foes.includes(this)) G.foes.push(this);
  }
  aim(v) { return v.copy(this.pos); }
  // dikey kapsül: tabandan boy kadar yukarı, yarıçap r
  near(p, v) { const y = cl(p.y, this.taban.y + Math.min(this.rad, this.boy * .5), this.taban.y + Math.max(this.boy - this.rad, this.boy * .5)), dx = p.x - this.pos.x, dy = p.y - y, dz = p.z - this.pos.z, l = Math.hypot(dx, dy, dz) || .01, k = Math.min(this.rad, l) / l; return v.set(this.pos.x + dx * k, y + dy * k, this.pos.z + dz * k); }
  push(h) { if (this.o.gecir || this.dead || h.pos.y > this.taban.y + this.boy) return; const dx = h.pos.x - this.pos.x, dz = h.pos.z - this.pos.z, l = Math.hypot(dx, dz) || .01, m = this.rad + .35; if (l < m) { h.pos.x += dx / l * (m - l); h.pos.z += dz / l * (m - l); } }
  // Thor'un darbesi (çekiç 'm', yıldırım 'l', nihai 'u')
  hit(dm, p, o = {}) {
    if (this.dead || this.untouch) return; const G = this.G, f = this.o, k = o.kind === 'l' ? 'l' : 'm'; if (f.yalniz && f.yalniz !== k) { if (G.time > (this.ybT || 0)) { this.ybT = G.time + .8; G.audio.play('clang', p); G.fx.sparks(p, 8, 8, this.c); G.ui.pop(f.yalniz === 'l' ? 'YILDIRIM GEREK' : 'ÇEKİÇ GEREK', p, 'w'); } return; }
    dm *= f.carpan?.[k] ?? 1; this.hitF = 1; G.stat.dealt += dm; G.ui.dmg(dm, p, false); G.fx.sparks(p, 10 + Math.min(14, dm * .3), 12, this.c); if (dm > 24) G.fx.burst(p, 1.2 + this.rad * .5, this.c, .3, .5); this.dus(dm, p, null);
  }
  // düşmanın darbesi (hedefNesne) ya da görevin kendi verdiği hasar
  hasar(dm, kim, p) { if (this.dead || this.o.kapali && !this.dost) return; const G = this.G, q = p || V(this.pos.x + vr(this.rad), this.pos.y + vr(this.boy * .3), this.pos.z + vr(this.rad)); this.hitF = 1; G.fx.sparks(q, 12, 11, this.c); G.fx.ring(V(this.pos.x, this.taban.y + .08, this.pos.z), this.rad * 2.4, this.c, .45); if (G.time > (this.hsT || 0)) { this.hsT = G.time + .25; G.audio.play('clang', q, .7); } this.dus(dm, q, kim || true); }
  dus(dm, p, kim) {
    const G = this.G, f = this.o; this.hp -= dm; this.sonVur = G.time; if (f.olmez) this.hp = Math.max(this.hp, 1); if (f.bar && (!G.ui.bs || G.ui.bs.type === this.type || G.ui.bs.dead)) G.ui.boss(this, true); try { f.vur?.(dm, Math.max(0, this.hp), this, kim); } catch (e) { console.error(e); }
    if (this.hp <= 0 && !this.dead) { this.hp = 0; this.dead = true; this.t = 0; if (G.lock === this) G.lock = null; if (G.ui.bs === this) G.ui.boss(null); if (!f.sessiz) { G.fx.boom(this.pos, .7 + this.rad * .35, this.dost ? undefined : this.c); G.fx.burst(this.pos, 2.5 + this.rad * 1.6, this.c, .45, .7); G.fx.sparks(this.pos, 40, 15, this.c, { up: 5 }); G.fx.debris(V(this.pos.x, this.taban.y + .3, this.pos.z), 8, 8, .18); G.audio.play('boomBig', this.pos, .8); G.cam.shake(.45); }
      if (!this.dost) { try { G.onKill(this); } catch (e) { console.error(e); } if (f.can) G.drop(this.pos.clone().setY(this.taban.y), f.can); } try { f.ol?.(this, kim); } catch (e) { console.error(e); } }
  }
  iyiles(v) { if (!this.dead) this.hp = Math.min(this.maxHp, this.hp + v); }
  // açık/kapalı: kapalıyken Thor vuramaz, kilitleyemez (dost hedefler hep kapalıdır)
  ac(on = true) { this.o.kapali = !on; this.untouch = this.dost || !on; if (!on && this.G.lock === this) this.G.lock = null; return this; }
  stun() { } kes() { return false; }
  update(dt) {
    const G = this.G, f = this.o; this.t += dt; this.hitF *= Math.exp(-dt * 8); if (this.dead) { if (this.t > (f.kal ?? .1)) this.free = true; return; } if (f.nesne) { const k = this.hitF * .06; f.nesne.position.x = (f.nx ?? (f.nx = f.nesne.position.x)) + vr(k); f.nesne.position.z = (f.nz ?? (f.nz = f.nesne.position.z)) + vr(k); }
    if (f.yenile && G.time - this.sonVur > 3) this.hp = Math.min(this.maxHp, this.hp + f.yenile * dt);
    // can halkası: korunacak nesnede hep, kırılacak hedefte yalnız yaralıyken
    if (f.halka !== false && !G.cine && (this.dost || this.hp < this.maxHp) && (this.hT -= dt) < 0) { this.hT = 1.1; const k = this.hp / this.maxHp, c = this.dost ? [.25 + 1.6 * (1 - k), .3 + 1.5 * k, .35 + .9 * k] : this.c; G.fx.ring(V(this.pos.x, this.taban.y + .06, this.pos.z), this.rad * (1.5 + k), c, .9); }
    try { f.tik?.(dt, this); } catch (e) { console.error(e); f.tik = null; }
  }
  // sessizce kaldır (G.clear da bunu çağırır)
  kill() { this.dead = this.free = true; if (this.G.ui.bs === this) this.G.ui.boss(null); if (this.G.lock === this) this.G.lock = null; if (this.o.nesne && this.o.nx !== undefined) { this.o.nesne.position.x = this.o.nx; this.o.nesne.position.z = this.o.nz; } }
  sil() { this.kill(); this.G.foes = this.G.foes.filter(f => f !== this); }
}
// hedefKoy(G, { p, r, h, hp, ad, bar, vur(d, kalan, hedef, kim), ol(hedef, kim), dost, yalniz: 'm'|'l', carpan: {m, l}, can, sc, olmez, yenile, nesne, tik, kapali, gecir, halka, sessiz, zor })
export const hedefKoy = (G, o) => new Hedef(G, o);
// bir düşman grubunu bir nesneye sal: L = düşman dizisi; nesne kırılınca/silinince kendileri Thor'a döner
export const nesneyeSal = (L, nesne) => { for (const e of L) if (e && !e.dead) e.hedefNesne = nesne; return L; };
export const nesneGecerli = n => !!n && !n.dead && !n.free && n.hp !== 0;
// ---------------------------------------------------------------- Loki'nin büyüsü: ortak görüntü ve arama
// e: düşman, tip: 'cevir' | 'bagla' | 'sasirt'. Her karede çağrılır; hale + yükselen kıvılcım kare hızından bağımsızdır
export function buyuIz(G, e, dt, tip) {
  const fx = G.fx, p = e.pos, s = e.s || 1, b = e.rad || .5, H = (e.d?.sp && e.rig && s < 1.3 && b > 1 ? 4.6 * s : e.rig && b < 1 ? 1.9 * s : 3 * s); e.bzN = (e.bzN || 0) + dt * (tip === 'cevir' ? 16 : 9); for (; e.bzN > 1; e.bzN--) { const a = R() * 6.28, r = b * (.7 + R() * .7); fx.p(3, p.x + S(a) * r, p.y + .2 + R() * H, p.z + C(a) * r, 0, .9 + R(), 0, .7, .07, .02, 0, 0, MAGE); }
  if ((e.bzT = (e.bzT || 0) - dt) < 0) { e.bzT = tip === 'cevir' ? .55 : .45; fx.ring(V(p.x, p.y + .07, p.z), b * (tip === 'bagla' ? 1.5 : 2.1), MAGE, .6); if (tip === 'cevir') { const a = e.aim(V()); fx.glow(a, 1.1 * Math.max(1, b), MAGE, .5, .6); fx.light(a, LM, 90 * Math.max(1, b), .5, 12 + b * 6); } else if (tip === 'bagla') { const a = R() * 6.28; fx.bolt(V(p.x + S(a) * b * 2.4, .1, p.z + C(a) * b * 2.4), V(p.x, p.y + H * .45, p.z), { w: .04, k: 4, c: MAGE, seg: 14, jag: .06, life: .5 }); } }
}
// en yakın öteki düşman: çevrilmiş olan ona yürür. Boss'lar da hedef olur; uçanlar, dokunulmazlar, çevrilmişler olmaz
export function yakinDusman(G, e, max = 60) { let b = null, bd = max; for (const f of G.foes) { if (f === e || f.dead || f.free || f.untouch || f.cevrik || f.flyer || !(f.d?.sp || f.boss) || f.dost) continue; const d = Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z); if (d < bd) { bd = d; b = f; } } return b; }
// çevrilmiş düşmanın darbesi: karşısındakine gerçek hasar (öldüren darbe Thor'a yazılır)
export function buyuVur(G, e, D, dm) { if (!D || D.dead) return; const q = D.near ? D.near(e.aim(V()), V()) : D.aim(V()), dir = V(D.pos.x - e.pos.x, 0, D.pos.z - e.pos.z).normalize(); G.fx.burst(q, 1.4, MAGE, .35, .7); G.fx.sparks(q, 16, 10, MAGE); D.hit(dm, q, { kind: 'l', poise: dm * 1.2, dir }); }
