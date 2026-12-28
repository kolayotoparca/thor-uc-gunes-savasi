// Asgard askerleri (GÖREV 8, kuşatma): saf tutan dost savaşçılar. Var olan kahraman modellerinin hafif örgüsüyle (alper, sigrun, vidar, skadi, kam, ulgen) kurulur.
// Görünür davranış: safta durur, yaklaşan düşmana atılıp vurur (kıvılcım + küçük gerçek hasar), darbe yiyince savrulur, ikinci savruluşta geri çekilir ve yerine yenisi gelir.
// Ekranda ölmez, oyuncunun yolunu kesmez (a.gecir), düşman onları hedef almaz. Kullanım: notlar/MEKANIK-API.md §8
import * as T from 'three'; import { pose, sample, CLIPS } from './rig.js'; import { PO } from './allies.js'; import { EMB, DUST } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, cl = T.MathUtils.clamp, R = Math.random, vr = f => (R() * 2 - 1) * f, wrap = a => Math.atan2(S(a), C(a));
export const ASKER = ['alper', 'sigrun', 'vidar', 'skadi', 'kam', 'ulgen'], VUR = ['a1', 'a2', 'a3'];
const SAF = pose({}); SAF.id = 'po_saf'; SAF.len = 1e9; // savaş duruşu (BASE)
export class Birlik {
  // L: [{ x, z, n, yaw }] — her öbek (x, z) çevresinde n asker, yaw yönüne bakan iki sıralı saf. o: { r: 8 (saftan kaç metre öteye atılır), dmg: 6, hiz: 4.2, arka: 13 (çekildiği/geldiği uzaklık), kim: [model adları] }
  constructor(G, L = [], o = {}) {
    this.G = G; this.o = o; this.l = []; this.t = 0; this.dag = false; this.dead = true; this.untouch = true; this.free = false; this.type = 'birlik'; this.pos = V(0, -50, 0); this.rad = 0; this.d = {}; this.name = 'Asgard askerleri';
    const A = G.A2, K = (o.kim || ASKER).filter(k => A?.geo?.[k]); let no = 0; if (K.length && G.allies) for (const g of L) { const n = g.n || 4, yaw = g.yaw ?? Math.atan2(-g.x, -g.z), f = V(S(yaw), 0, C(yaw)), yn = V(C(yaw), 0, -S(yaw)), m = Math.min(n, Math.max(3, Math.ceil(n / 2)));
      for (let i = 0; i < n; i++) { const sr = i < m ? 0 : 1, j = sr ? i - m : i, w = sr ? n - m : m, ev = V(g.x, 0, g.z).addScaledVector(yn, (j - (w - 1) / 2) * 1.9 + sr * .9).addScaledVector(f, -sr * 1.9), a = G.allies.add(K[no % K.length]); a.gecir = true; a.asker = true; const bas = ev.clone().addScaledVector(f, -(o.arka ?? 13)).addScaledVector(yn, vr(2)); a.at(bas.x, bas.z, yaw, SAF); this.l.push({ a, ev, yaw, f, st: 'gel', t: R() * .8, cd: 1 + R() * 2, dy: 0, e: null, c: null, kv: V(), no: no++ }); } }
    if (!G.foes.includes(this)) G.foes.push(this);
  }
  aim(v) { return v.copy(this.pos); } near(p, v) { return v.copy(this.pos); } hit() { } stun() { } kes() { return false; }
  // menzildeki en yakın yer düşmanı (kenar uzaklığıyla)
  bul(p, r) { let b = null, bd = r; for (const e of this.G.foes) { if (e.dead || e.free || e.untouch || e.flyer || e.cevrik || !e.d?.sp || e.pos.y > 2.5) continue; const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z) - (e.rad || .5); if (d < bd) { bd = d; b = e; } } return b; }
  yuru(s, p, v, dt, dur = .35) { const a = s.a, dx = p.x - a.pos.x, dz = p.z - a.pos.z, l = Math.hypot(dx, dz); if (l <= dur) { a.v = 0; return true; } a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * (1 - Math.exp(-9 * dt)); a.v = Math.min(v, l * 3 + .6); this.G.world.collide(a.pos, .4); return false; }
  update(dt) {
    const G = this.G, fx = G.fx, o = this.o; if (this.free) return; if (!this.l.length || !G.allies?.l.includes(this.l[0].a)) return this.kill(); this.t += dt; const r = o.r ?? 8, hiz = o.hiz ?? 4.2; let kalan = 0;
    for (const s of this.l) { const a = s.a, p = a.pos; s.t += dt; s.cd -= dt;
      if (s.st === 'yok') { if (this.dag) continue; kalan++; if (s.t > s.bek) { /* yerine yenisi gelir */ const b = s.ev.clone().addScaledVector(s.f, -(o.arka ?? 13)); a.at(b.x, b.z, s.yaw, SAF); a.vis = true; s.dy = 0; s.st = 'gel'; s.t = 0; } continue; } kalan++;
      if (G.cine && s.st !== 'cekil' && s.st !== 'gel') { a.v = 0; a.poz = null; if (s.st === 'vur' || s.st === 'hucum') { s.st = 'saf'; a.set(SAF, .4); } continue; }
      // darbe yer: yakınında inen Sentinel vuruşu ya da dibindeki muhafız
      if (s.st !== 'savrul' && s.st !== 'cekil' && s.st !== 'gel') for (const e of G.foes) { if (e.dead || e.untouch || e.cevrik || !e.d?.sp) continue; const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z), dev = (e.rad || 0) > 1; /* dev: darbesi yakına iner ya da yürürken çiğner; insan boyu: dibindeyken vurur */ if (dev ? (e.st === 'atk' && e.A && e.t > e.A.hit && e.t < e.A.hit + .15 && d < 5 * (e.s || 1) + 1) || (e.st === 'walk' && d < e.rad + .5) : e.st === 'atk' && d < 2.3 && R() < dt * 1.6) { s.st = 'savrul'; s.t = 0; s.dy++; a.poz = null; a.v = 0; a.set(PO.kork, .12); const k = d > .05 ? 1 / d : 0; s.kv.set((p.x - e.pos.x) * k, 0, (p.z - e.pos.z) * k).multiplyScalar(dev ? 10 : 6); a.yaw = Math.atan2(-s.kv.x, -s.kv.z); fx.sparks(V(p.x, 1.2, p.z), 12, 8, EMB); fx.smoke(V(p.x, .1, p.z), 3, 3, DUST, { size: 1, life: 1 }); G.audio.play('hit', p, .5); break; } }
      switch (s.st) {
        case 'gel': if (this.yuru(s, s.ev, hiz * .8, dt)) { s.st = 'saf'; a.set(SAF, .4); } break;
        case 'saf': { a.v = 0; const e = this.bul(s.ev, r + 14); a.look = e ? e.aim(V()) : null; a.yaw += wrap((e ? Math.atan2(e.pos.x - p.x, e.pos.z - p.z) : s.yaw) - a.yaw) * (1 - Math.exp(-5 * dt)); if (Math.hypot(p.x - s.ev.x, p.z - s.ev.z) > 1.2 && !this.bul(s.ev, r)) { s.st = 'don'; break; } if (s.cd <= 0) { const q = this.bul(s.ev, r); if (q) { s.e = q; s.st = 'hucum'; s.t = 0; } else s.cd = .3; } break; }
        case 'hucum': { const e = s.e; if (!e || e.dead || e.untouch || e.cevrik || s.t > 5 || Math.hypot(p.x - s.ev.x, p.z - s.ev.z) > r + 6) { s.st = 'don'; break; } a.look = e.aim(V()); if (this.yuru(s, e.pos, hiz, dt, (e.rad || .5) + 1.5)) { s.st = 'vur'; s.t = 0; s.c = CLIPS[VUR[(s.no + (s.vn = (s.vn || 0) + 1)) % VUR.length]]; s.v = 0; const c = s.c; a.poz = f => sample(c, Math.min(s.t, c.len), f); a.yaw = Math.atan2(e.pos.x - p.x, e.pos.z - p.z); } break; }
        case 'vur': { const e = s.e, c = s.c, ht = c.hit ? c.hit[0] : c.len * .4; a.v = 0; if (!s.v && s.t >= ht) { s.v = 1; if (e && !e.dead && !e.untouch && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < (e.rad || .5) + 2.6) { const q = e.near(V(p.x, 1.3, p.z), V()), dir = V(e.pos.x - p.x, 0, e.pos.z - p.z).normalize(); fx.sparks(q, 12, 9, EMB, { dir, cone: 1 }); G.audio.play('hit', q, .45); if (e.hp > e.maxHp * .12) e.hit((o.dmg ?? 6) * (.8 + R() * .4), q, { kind: 'm', poise: 3, dir }); } else G.audio.play('whoosh', p, .4); } if (s.t >= c.len) { a.poz = null; a.set(SAF, .25); s.cd = 1.1 + R() * 1.5; s.st = 'saf'; } break; }
        case 'don': if (this.yuru(s, s.ev, hiz * .7, dt)) { s.st = 'saf'; a.set(SAF, .4); s.cd = Math.max(s.cd, .4); } break;
        case 'savrul': { p.addScaledVector(s.kv, dt); s.kv.multiplyScalar(Math.exp(-4.5 * dt)); G.world.collide(p, .4); if (s.t > .95) { if (s.dy >= 2 || this.dag) { s.st = 'cekil'; s.t = 0; s.hed = s.ev.clone().addScaledVector(s.f, -(o.arka ?? 13)).add(V(vr(3), 0, vr(3))); a.set(SAF, .3); a.look = null; } else { s.st = 'saf'; a.set(SAF, .5); s.cd = .8 + R(); } } break; }
        case 'cekil': if (this.yuru(s, s.hed, hiz * 1.15, dt, .6) || s.t > 8) { a.v = 0; a.vis = false; s.st = 'yok'; s.t = 0; s.bek = 2 + R() * 2.5; } break;
      } }
    if (this.dag && !kalan) this.kill();
  }
  // savaş bitti: askerler arkaya çekilir ve gözden kaybolur (sonra kendiliğinden silinir)
  dagit() { this.dag = true; for (const s of this.l) if (s.st !== 'yok') { s.a.poz = null; s.a.look = null; s.st = 'cekil'; s.t = 0; s.hed = s.ev.clone().addScaledVector(s.f, -(this.o.arka ?? 13)).add(V(vr(3), 0, vr(3))); s.a.set(SAF, .3); } return this; }
  // safı başka bir yere taşı (i. öbek değil, hepsi): askerler yürüyerek yeni yerlerine geçer
  tasin(dx, dz) { for (const s of this.l) { s.ev.x += dx; s.ev.z += dz; if (s.st === 'saf') s.st = 'don'; } return this; }
  // anında kaldır (G.clear da bunu çağırır)
  kill() { if (this.free) return; this.free = true; const G = this.G; for (const s of this.l) { const i = G.allies?.l.indexOf(s.a) ?? -1; if (i >= 0) { G.allies.l.splice(i, 1); s.a.free(); } } this.l = []; }
  sil() { this.kill(); this.G.foes = this.G.foes.filter(f => f !== this); }
  get sayi() { return this.l.filter(s => s.st !== 'yok').length; }
}
// askerKoy(G, [{ x, z, n, yaw }], o) → Birlik (.dagit(), .sil(), .tasin(dx, dz), .sayi). Model paketi yoksa boş birlik döner (oyun durmaz). Önce: yield* need(G)
export const askerKoy = (G, L, o) => new Birlik(G, L, o);
