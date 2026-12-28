// GÖREV 5'in iki aşamalı boss'u (js/g05.js kurar). Beden ve görüntü oyunu Sis'indir (js/cadi.js); bu dosya üstüne yeni büyüler ekler.
// Aşama 1 "Cadı Lideri": pusu (Thor'un arkasına ışınlanıp süpürme), kıymık yaylımı, rün mayınları, can emme bağı (kesilebilir), çağrı.
// Yenilince ölmez, diz çöker (st 'son'); görev ara sahnesinde Viktor'dan güç dilenir ve e.ikinciHal() ile "Mühür Kraliçesi" olur:
// daha iri ve hızlı, kıymık tacı ve mühür halesi; mühür ışını, Viktor'un hükmü (gök darbeleri), çekim + şok halkaları, son üçte birde öfke.
// Uyarı renkleri oyunun dilindedir: sarı karşılanır, kırmızıdan kaçılır, mavi kesilir. Hepsi önceden yer işaretiyle duyurulur.
import * as T from 'three'; import { Cadi, TUR, CKL as KL, CTC as TC, CSAHNE as SAHNE, COrgu as Orgu, CEtki as Etki, cadiSes } from './cadi.js'; import { uber } from './materials.js'; import { LM } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, R = Math.random, cl = T.MathUtils.clamp, mix = T.MathUtils.lerp, vr = f => (R() * 2 - 1) * f, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _m = new T.Matrix4(), _v = V(), _w = V(), X1 = V(1, 0, 0), Y1 = V(0, 1, 0), Z1 = V(0, 0, 1), QYER = new T.Quaternion().setFromAxisAngle(X1, -Math.PI / 2);
// renkler: cadıların moru, Viktor'un gücü (yeşil), ikisinin karışımı
export const L_MOR = [1.15, .45, 2.5], L_YM = [.45, 2.35, .95], L_KOYU = [.09, .05, .13];
export const LIDER_AD = ['Cadı Lideri', 'Mühür Kraliçesi'];
// can eşikleri [oran, olay] ve büyü sıraları [aşama][eşik sayısı]
const ESK = [[[.75, 'can75'], [.5, 'yari'], [.25, 'can25']], [[.66, 'can66'], [.33, 'ofke']]];
const SIRA = [[['dalga', 'kiymik', 'kollar', 'pusu'], ['runler', 'dalga', 'pusu', 'kiymik', 'ciglik'], ['em', 'runler', 'kollar', 'pusu', 'ciglik', 'kiymik', 'dalga']],
  [['muhur', 'kiymik', 'hukum', 'pusu', 'runler'], ['cekim', 'muhur', 'runler', 'hukum', 'kiymik', 'ciglik'], ['hukum', 'cekim', 'muhur', 'em', 'runler', 'pusu', 'dalga']]];
// ortak görsel takım (bir kez kurulur, G.ldK): kıymık örneği, rün mühürleri, hale
const kiymikGeo = () => { const o = new Orgu(), r = [.62, .62, .62], m = [0, .25, 1, 14], P = [0, 1, 2, 3].map(i => V(C(i * 1.5708) * .045, S(i * 1.5708) * .045, 0)), u = V(0, 0, .30), a = V(0, 0, -.13); for (let i = 0; i < 4; i++) { o.uc(P[i], P[(i + 1) % 4], u, r, m); o.uc(P[(i + 1) % 4], P[i], a, r, m); } return o.geo(); };
const takim = G => { if (G.ldK) return G.ldK; const mat = uber(G.eng, { scale: 1, em: 7 }), m = new T.InstancedMesh(kiymikGeo(), mat, 8); m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); G.eng.scene.add(m); return G.ldK = { m, mat, sg: [], hl: G.fx.sigil(L_YM) }; };
export class Lider extends Cadi {
  spawn(type, x, z, o = {}) {
    super.spawn('sis', x, z, o); const K = this.K2 = takim(this.G); this.fz = 1; this.lim = ESK[0]; this.d.cd = 1.2; this.d.poise = 480; this.sonra = this.zor = null; this.ofke = 0; this.emA = null; this.emT = 0; this.itT = 0; this.rnN = 0; this.rnS = 0; this.ln = []; this.ky = [...Array(8)].map(() => ({ on: 0, k: 0, s: null, p: V() })); this.kyMod = 0; this.kyTut = 0; this.kyK = 0; this.hlK = 0; this.gk = 0;
    this.gorunus(0); K.m.count = 0; K.m.visible = false; K.hl.set(this.pos, _q.identity(), 1, 0); return this; }
  // görünüş: 0 = Cadı Lideri, 1 = Mühür Kraliçesi (ara değerler dönüşüm sahnesinde). Gövdede yeşil çatlaklar, mor yük, yeşil kenar ışığı
  gorunus(k) { this.gk = k; for (const m of [this.mat, this.wm]) if (m) { const u = m.userData.u; u.uHtC.value.set(.30, 2.5, .95); u.uChC.value.set(.85, .45, 2.3); u.uHeat.value = .30 * k; u.uCharge.value = .5 * k; u.uRimC.value.set(mix(.13, .22, k), mix(.17, 1.25, k), mix(.18, .62, k)); u.uTint.value.set(mix(1, .82, k), mix(1, .98, k), mix(1, 1.04, k)); } return this; }
  // ikinci hâl: dönüşüm sahnesinin sonunda (ya da aşama 2'den sürerken hemen) çağrılır
  ikinciHal() {
    const G = this.G; this.fz = 2; this.s = 1.16; this.d.cd = 1.0; this.d.poise = 620; this.d.yur = 2.3; this.d.kos = 5; this.lim = ESK[1]; this.li = 0; this.sira = 0; this.rnS = 0; this.maxHp = this.hp = TUR.sis.hp * (this.o.hp2 || 2) * G.diff.hp; this.name = this.ad = LIDER_AD[1]; this.ofke = 0; this.zor = 'muhur'; this.sonra = null; this.szD.clear(); this.olB = 0; this.sF = 0; this.sonT = 0; this.szP = null; this.po = 0; this.gm = 0; this.acT = 0; this.ilk = 0; this.emT = 0; this.kyMod = 1; for (const q of this.ky) { q.on = 1; q.s = null; q.k = 0; } this.gorunus(1); this.pos.y = 0; this.hy = 0;
    if (this.st === 'son') { this.boya(0); this.rig.root.visible = true; for (const w of this.w) w.visible = true; this.untouch = false; this.go('walk'); } this.cd = 1.1; if (G.ui.bs === this) G.ui.boss(this); return this; }
  yap(at) { super.yap(at); this.hz = this.fz > 1 ? this.ofke ? 1.2 : 1.1 : 1; }
  iptal() { super.iptal(); this.emBit(); }
  kapat() { super.kapat(); this.emBit(); const K = this.K2; if (K) { K.m.count = 0; K.m.visible = false; K.hl.set(this.pos, _q.identity(), 1, 0); } }
  // ---- can eşikleri
  faz(k) {
    const G = this.G, fx = G.fx;
    if (this.fz === 1) { if (k === .5) { this.cagir(['muhafiz', 'muhafiz', 'cadi_b'], 2.6); this.zor = 'em'; return false; } this.iptal(); this.untouch = true; this.go('gec'); return true; }
    if (k === .66) { this.cagir(['muhafiz', 'muhafiz'], 2.2); this.zor = 'cekim'; return false; }
    this.ofke = 1; this.d.cd *= .78; this.zor = 'hukum'; const a = this.aim(V()); G.ui.pop('ÖFKELENDİ', a, 'w'); fx.burst(a, 4, L_YM, .5, 1); fx.ring(this.pos, 7, L_YM, .6); fx.shock(a, .8); G.audio.play('sisCiglik', this.pos, .8); G.cam.shake(.3); return false; }
  // yardım çağrısı: muhafızlar Thor'un iki yanında külden doğrulur, cadı uzakta belirir
  cagir(L, del = 2.6) { const G = this.G, f = () => { if (this.free || this.st === 'son' || this.dead) return; if (G.cine) return G.after(1.5, f); this.soz('muhafiz'); let i = 0; for (const tip of L) { const y = this.hy_() + (i % 2 ? -1 : 1) * (1.3 + (i >> 1) * .5), h = G.hero.pos, d = tip === 'muhafiz' ? 6 : 11; G.spawnCadi(tip, h.x - S(y) * d, h.z - C(y) * d, tip === 'muhafiz' ? { gor: i % 2 ? 'kilic' : 'kargi', del: i * .3 } : { del: .6 }); i++; } G.audio.play('hex', this.pos, .7); G.fx.ring(this.pos, 5, this.kyC, .7); }; G.after(del, f); }
  get kyC() { return this.fz > 1 ? L_YM : L_MOR; }
  // ================= yapay zekâ (Sis'inki + aşamaya göre büyü sırası)
  z_sis(dt, l, bos) {
    const G = this.G, P2 = this.fz > 1; if (!this.ilk && !bos) { this.ilk = 1; if (!P2) { this.untouch = true; return this.go('gec'); } }
    if (this.gm) { this.gmT += dt; this.nnT -= dt; if (this.nnT <= 0) { this.nnT = 2.7; if (this.nnK = !this.nnK) G.audio.play('ninni', this.pos, 1.25); if (G.diffK === 'cirak') G.fx.ring(this.pos, 1.6, [.35, .30, .55], .9); } this.halkada(dt, 0); if (bos) return; if (this.cd <= 0 && l < 16) return this.yap('kollar'); if (this.gmT > 26) this.goruntu(); return; }
    this.acT += dt; this.suzul(dt, P2 ? 5 : 6, P2 ? 10 : 11, l); if (bos) return;
    if (this.sonra) { const k = this.sonra; this.sonra = null; this.al(); return this.yap(this.son1 = k); }
    if (l < 3.4 && this.tpC <= 0 && this.zn > 2) return this.isin(this.yerBul(7, 11, 1));
    if (l < 3 && this.cd <= .7 && this.son1 !== 'it' && G.time > this.itT) { this.itT = G.time + 6 * G.diff.cd; this.al(); this.son1 = 'it'; return this.yap('it'); }
    if (!P2 && this.acT > 30 && this.hp > this.maxHp * .12) { this.untouch = true; return this.go('gec'); }
    if (this.cd > 0) return; const Q = SIRA[P2 ? 1 : 0][Math.min(this.li, 2)]; let k = this.zor || Q[this.sira++ % Q.length]; this.zor = null;
    if (k === 'em' && (l > 15 || G.time < this.emT)) k = 'dalga'; if (k === 'cekim' && l > 20) k = 'hukum'; if (k === 'kollar' && G.hero.pos.y > 2.2) k = 'kiymik';
    if (k === 'pusu') { if (this.bagT > 0 || l < 4.5 || !this.pusu()) k = 'kiymik'; else return; }
    this.al(); this.yap(this.son1 = k); }
  // Sis'in büyüleri aşama 2'de bir kademe sert
  kademe(f, dt, t) { const l = this.li; this.li = l + (this.fz > 1 ? 2 : 0); try { return f.call(this, dt, t); } finally { this.li = l; } }
  s_dalga(dt, t) { return this.kademe(super.s_dalga, dt, t); } s_kollar(dt, t) { return this.kademe(super.s_kollar, dt, t); } s_ciglik(dt, t) { return this.kademe(super.s_ciglik, dt, t); }
  // ---- pusu: Thor'un arkasında belirir, sonra süpürür (aşama 2'de bazen kıymık yaylımı)
  pusu() { const G = this.G, h = G.hero, y = h.yaw, p = V(h.pos.x - S(y) * 2.7, 0, h.pos.z - C(y) * 2.7); G.world.collide(p, .7); if (Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < 1.7) return false; this.isin(p, 1); if (this.st !== 'tp') return false; this.sonra = this.fz > 1 && this.sira % 2 ? 'kiymik' : 'supur'; G.audio.play('hex', this.pos, .7); G.isaret(V(p.x, 1.4, p.z), 's'); G.fx.ring(p, 2.4, this.kyC, .8); return true; }
  s_supur(dt) { return this.yakin(dt, KL.it, { w: .62, k0: .26, r: 2.9, a: 2.7, d: 12, g: 2.3, big: 1, sari: 1 }); }
  // ---- kıymık yaylımı: çevresinde dönen kıymıklar sırayla Thor'a fırlar (sarı: kalkan tutar, tam vaktinde açılan kalkan geri yollar)
  s_kiymik(dt, t) {
    const G = this.G, P2 = this.fz > 1, n = P2 ? 7 : 5, w = 1.1, ara = P2 ? .18 : .24; this.dur(dt); this.don(t < w ? 7 : 4, dt); this.kp(KL.yag, t < w ? t / w * .95 : .95, 'kiy' + this.sn, .2);
    if (this.once('b')) { this.isle('s'); this.soz('kiymik'); G.audio.play('charge', this.pos, .45); this.kyMod = 2; this.kyN = n; for (let i = 0; i < 8; i++) { const q = this.ky[i]; q.on = i < n ? 1 : 0; q.s = null; if (!P2) q.k = 0; } this.vz.push({ t: w + .2, r: 30 }); }
    for (let i = 0; i < n; i++) if (t > w + i * ara && this.once('k' + i)) this.kyAt(i); if (t > w + n * ara) this.rel(); return t > w + n * ara + .5; }
  kyAt(i) { const G = this.G, h = G.hero, q = this.ky[i], p = q.p.clone(); if (!q.on || q.s) return; const d = V(h.pos.x + h.vel.x * .15, h.pos.y + 1.05, h.pos.z + h.vel.z * .15).sub(p).normalize(); q.s = G.shots.add({ p, v: d.multiplyScalar(this.fz > 1 ? 21 : 18), c: this.kyC, r: .15, life: 2.2, dmg: 5, hom: .8, homT: .55, src: this }); G.audio.play('shot', p, .55); G.fx.glow(p, .6, this.kyC, .14, .9); }
  // ---- rün mayınları: yerde beliren rünler dolunca patlar (kırmızı: içinden çık)
  s_runler(dt, t) {
    const G = this.G, w = .6, ct = t < w ? t / w * .45 : .45 + (t - w); this.dur(dt); this.don(3, dt); this.kp(KL.daldir, Math.min(ct, 1.5), 'run' + this.sn, .2); if (this.once('b')) { this.isle('k'); this.soz('runler'); G.audio.play('hex', this.pos, .6); }
    if (ct > .60 && this.once('v')) { this.runDiz(this.rnS++); G.audio.play('rumble', this.pos, .5); this.rel(); } return ct > 1.7; }
  // dizilişler: serpme (Thor'un altı ve çevresi), çember (önce halka, sonra ortası), sıra (liderden Thor'a uzanan üç kol)
  runDiz(k) {
    const G = this.G, h = G.hero.pos, v = G.hero.vel, P2 = this.fz > 1, L = [], tip = P2 ? ['cember', 'sira', 'serpme'][k % 3] : this.li > 1 && k % 2 ? 'cember' : 'serpme';
    if (tip === 'serpme') { L.push([h.x + v.x * .35, h.z + v.z * .35, 0]); const n = P2 ? 6 : 4, a0 = R() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + vr(.3), d = 3.8 + R() * 3; L.push([h.x + S(a) * d, h.z + C(a) * d, .2 + i * .14]); } }
    else if (tip === 'cember') { const a0 = R() * 6.28; for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * 6.283; L.push([h.x + S(a) * 5.7, h.z + C(a) * 5.7, i * .04]); } L.push([h.x, h.z, 1.1, 3]); }
    else { const y0 = this.hy_(); for (const s of [-.42, 0, .42]) for (let i = 1; i <= 5; i++) { const d = 2.6 + i * 3.5; L.push([this.pos.x + S(y0 + s) * d, this.pos.z + C(y0 + s) * d, (i - 1) * .2 + Math.abs(s) * .5]); } }
    for (const [x, z, del, r] of L) this.runAt(V(x, 0, z), r || 2.2, del); }
  runAt(q, r, del = 0, dmg = 11) {
    const G = this.G, fx = G.fx, K = this.K2, D = 1.45, c = this.kyC; if (this.rnN >= 16) return; this.rnN++; q.y = .07;
    G.cdE.ekle({ del, d: D, kim: this, on: e => { e.m = fx.tele(q, r, D, TC.k); e.sg = K.sg.pop() || fx.sigil(c); e.sg.m.material.uniforms.uC.value.set(...c); G.audio.play('tick', q, .5); },
      f: (e, dt) => { const k = e.t / D; e.sg.set(q, QYER, r * 1.04, .3 + .7 * k, 1.25 * Math.min(1, e.t * 5)); if (R() < dt * 12) { const a = R() * 6.28, m = Math.sqrt(R()) * r; fx.p(3, q.x + C(a) * m, .1, q.z + S(a) * m, 0, 1.2 + 2 * k, 0, .6, .05, .015, .4, 0, c); } },
      son: (e, kes) => { this.rnN = Math.max(0, this.rnN - 1); if (e.sg) { e.sg.set(q, QYER, 1, 0); K.sg.push(e.sg); } if (kes) { if (e.m?.visible) e.m.userData.t = e.m.userData.d; return; } const p = V(q.x, .5, q.z), h = G.hero;
        fx.burst(p, r * 1.05, c, .38, .9); fx.ring(q, r * 1.35, c, .4); fx.fire(V(q.x, .25, q.z), 7, 3.2, c, { size: .7, life: .42, r: r * .55, up: 2.6 }); fx.sparks(p, 14, 9, c, { up: 6 }); fx.smoke(q, 4, 3, L_KOYU, { size: 1.1, life: 1.1, r: r * .5 }); fx.light(V(q.x, 1.2, q.z), LM, 150, .25, 14); fx.decal(q.x, q.z, r * .8, 3); G.audio.play('boom', q, .45); G.cam.shake(.1);
        if (Math.hypot(h.pos.x - q.x, h.pos.z - q.z) < r && h.pos.y < 2.2) h.hurt(dmg, V(q.x, .6, q.z), { src: this, unblock: 1, c }); } }); }
  // ---- can emme bağı (mavi: kesilir). Lidere inen bir darbe, bağdan geçen çekiç ya da ışın, uzaklaşmak ya da Loki'nin büyüsü koparır
  s_em(dt, t) {
    const G = this.G, h = G.hero, fx = G.fx, w = 1.0, D = this.fz > 1 ? 5.5 : 4.5, c = L_YM; this.dur(dt); this.don(6, dt); this.kp(SAHNE.uzanA, 0, 'em' + this.sn, .3); const a = this.elden(), g = V(h.pos.x, h.pos.y + 1.15, h.pos.z), l = this.uzak();
    if (this.once('b')) { this.isle('m'); G.audio.play('charge', this.pos, .5); this.yer(this.pos, 1.5, w, 'm'); this.emT = G.time + 24 * G.diff.cd; }
    if (t < w) { if (R() < dt * 18) fx.bolt(a, V().lerpVectors(a, g, .2 + R() * .7), { w: .012, k: 3, c, seg: 10, jag: .2, life: .1 }); return; }
    if (this.once('a')) { if (l > 20 || h.st === 'dead') return true; this.emA = fx.arc(() => this.elden(), () => { const p = G.hero.pos; return V(p.x + vr(.07), p.y + 1.15 + vr(.07), p.z + vr(.07)); }, { n: 3, w: .028, k: 2.4, c, jag: .12, re: .06, seg: 24 }); G.audio.play('hex', this.pos, .8); G.ui.pop('CAN EMİYOR', g, 'w'); this.soz('em'); }
    if (!this.emA) return true; G.audio.loop('arc', .35);
    // can akar: Thor'dan lidere (öldürmez)
    if (h.st !== 'dead' && !(h.inv > 0 && h.st === 'blink')) { const d = 5.2 * dt * G.diff.dmg * (G.mercy || 1); if (h.hp > 1) { h.hp = Math.max(h.minHp || 1, h.hp - d); G.stat.taken += d; G.dbg?.(d, null, { ad: 'bağ' }); } this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .011 * dt); h.hitF = Math.max(h.hitF || 0, .25); }
    if (R() < dt * 34) { const p = V().lerpVectors(g, a, R() * .8); fx.p(3, p.x + vr(.2), p.y + vr(.2), p.z + vr(.2), (a.x - g.x) * .9, (a.y - g.y) * .9, (a.z - g.z) * .9, .5, .08, .02, .4, 0, c); } if (R() < dt * 8) fx.glow(a, .8, c, .25, 1.1);
    const u = V().subVectors(g, a), kes = (p, r) => { const k = cl(V().subVectors(p, a).dot(u) / Math.max(.01, u.lengthSq()), .06, .94); return V().copy(a).addScaledVector(u, k).distanceTo(p) < r; };
    if ((h.ms === 'out' || h.ms === 'back') && kes(h.mace.position, 1.0)) return this.emKop(1); if (h.st === 'beam' && fx.beam?.i > .1) for (let i = 1; i < 9; i++) if (kes(V().lerpVectors(fx.beam.a, fx.beam.b, i / 9), .9)) return this.emKop(1);
    if (l > 19) return this.emKop(0); if (t > w + D) { this.emBit(); this.rel(); return true; } }
  emBit() { const A = this.emA; if (A) { A.on = false; A.dead = true; this.emA = null; } }
  // tip: 0 uzaklaştı, 1 Thor kopardı (lider sersemler), 2 Loki kopardı (kısa sendeleme)
  emKop(tip, p) { if (!this.emA && !(this.st === 'atk' && this.at === 'em')) return false; const G = this.G, a = this.elden(), m = p || V().lerpVectors(a, G.hero.pos, .5).setY(1.2); this.emBit(); G.audio.play('break', m, .7); G.fx.sparks(m, 24, 10, L_YM); G.fx.burst(a, 2.2, L_YM, .3, .8); G.ui.pop(tip === 2 ? 'LOKİ BAĞI KESTİ' : 'BAĞ KOPTU', m, 'c'); this.iptal(); this.go('walk'); this.cd = Math.max(this.cd, 1.2);
    if (tip === 1) { G.hero.storm = Math.min(100, G.hero.storm + 12); this.stun(3.4); } else if (tip === 2) this.sendele(this.dvr || V(0, 0, 1), .7); this.soz('bagKoptu'); return true; }
  // bağı Thor'un darbesi koparır; Loki'nin hançeri koparmaz (lokiSavas vuruşu sırasında e.floor koyar: ondan tanınır), Loki'nin bağ kesmesi görevin işi (emKop(2))
  karsila(dm, p, o, on) { if (this.st === 'atk' && this.at === 'em' && dm >= 5 && !this.untouch && !this.floor) { this.emKop(1, p); return 1.2; } return super.karsila(dm, p, o, on); }
  // ---- mühür ışını (aşama 2): gökteki mühürden inen ışın işaretli şeridi boydan boya tarar (kırmızı: şeritten çık)
  s_muhur(dt, t) {
    const G = this.G, h = G.hero, fx = G.fx, M = this.o.muhur || V(this.pos.x, 30, this.pos.z), n = this.ofke ? 3 : this.li ? 2 : 1, w = .95, v = 26, Lg = 28, per = Lg / v + .5; this.dur(dt); this.don(2.5, dt); this.kp(SAHNE.cagir, 0, 'muh' + this.sn, .35);
    if (this.once('b')) { this.isle('k'); this.soz('muhurIsin'); G.audio.play('charge', this.pos, .7); if (!this.ry) this.ry = fx.ray(L_YM, 1); this.ry.col(L_YM); fx.light(M, LM, 900, .9, 70); fx.burst(M, 5, L_YM, .7, .8); this.ln.length = 0; }
    if (R() < dt * 14) fx.bolt(M, this.ucu(1), { w: .025, k: 4, c: L_YM, seg: 30, jag: .04, life: .12 }); let yan = false;
    for (let i = 0; i < n; i++) { const t0 = .2 + i * per, t1 = t0 + w;
      if (t > t0 && this.once('l' + i)) { const d = V(h.pos.x - M.x, 0, h.pos.z - M.z); if (d.length() < 5) d.set(0, 0, -1); d.normalize(); const a = V(h.pos.x + h.vel.x * .3 - d.x * 11, 0, h.pos.z + h.vel.z * .3 - d.z * 11); this.ln[i] = { a, d, vur: 0 }; this.yer(a, Lg / 2, w, 'k', { w: 1.5, yaw: Math.atan2(d.x, d.z) }); this.vz.push({ t: t1 + 11 / v, r: 3, p: h.pos.clone() }); if (i) G.isaret(V(h.pos.x, 2.2, h.pos.z), 'k'); }
      const ln = this.ln[i]; if (!ln || t < t1 || t > t1 + Lg / v) continue; yan = true; const m = (t - t1) * v, q = V(ln.a.x + ln.d.x * m, .06, ln.a.z + ln.d.z * m); this.ry.set(M, q, .19, 1.2, { muz: .9, hit: 1.5 });
      if (this.once('s' + i)) { G.audio.play('beam', q, .8); G.cam.shake(.15); } G.audio.loop('arc', .5); fx.sparks(q, 3, 9, L_YM, { up: 5 }); if (R() < .5) fx.smoke(q, 1, 2, L_KOYU, { size: .9, life: .9 }); fx.light(q, LM, 120, .05, 16); if (this.once('d' + i + '_' + (m / 3.5 | 0))) fx.decal(q.x, q.z, 1.1, 1);
      if (!ln.vur && Math.hypot(h.pos.x - q.x, h.pos.z - q.z) < 1.55 && h.pos.y < 2.3) { ln.vur = 1; h.hurt(14, V(q.x - ln.d.x * 2, 1, q.z - ln.d.z * 2), { src: this, unblock: 1, c: L_YM }); if (this.st !== 'atk') return; } }
    if (!yan) this.ry.off(); const Tn = .2 + (n - 1) * per + w + Lg / v; if (t > Tn) this.rel(); return t > Tn + .4; }
  // ---- Viktor'un hükmü (aşama 2): gökten art arda inen yeşil darbeler Thor'u izler (kırmızı halkalardan çık)
  s_hukum(dt, t) {
    const G = this.G, h = G.hero, fx = G.fx, n = this.ofke ? 5 : 4, w = .6, ara = .6, D = .9; this.dur(dt); this.don(3, dt); this.kp(KL.yag, Math.min(.95, t / w * .95), 'huk' + this.sn, .25);
    if (this.once('b')) { this.isle('k'); this.soz('hukum'); G.audio.play('charge', this.pos, .5); if (this.o.muhur) fx.light(this.o.muhur, LM, 700, .7, 70); }
    for (let i = 0; i < n; i++) if (t > w + i * ara && this.once('h' + i)) { const k = i % 3 === 2 ? 0 : .3, p = V(h.pos.x + h.vel.x * k, 0, h.pos.z + h.vel.z * k), d = D / this.hz; fx.tele(p, 2.2, d, TC.k); this.vz.push({ t: t + D, r: 2.2, p }); G.cdE.ekle({ del: d, d: .01, kim: this, on: () => this.carp(p) }); }
    if (t > w + n * ara) this.rel(); return t > w + n * ara + D + .25; }
  carp(p) { const G = this.G, h = G.hero; if (G.cine) return; G.fx.strike(p, { pw: .7, c: L_YM, lc: LM, l: .6 }); G.audio.play('thunder', p, .6); G.cam.shake(.2); if (Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 2.2 && h.pos.y < 3) h.hurt(12, V(p.x, 1, p.z), { src: this, unblock: 1, c: L_YM }); }
  // ---- çekim (aşama 2): Thor'u kendine çeker, sonra şok halkaları salar (kırmızı: halka dolunca sıçra)
  s_cekim(dt, t) {
    const G = this.G, h = G.hero, fx = G.fx, w = .5, D = 1.8, n = this.ofke || this.li ? 2 : 1, c = L_YM; this.dur(dt); this.don(3, dt); this.kp(KL.ciglik, t < w ? t / w * .55 : Math.min(2.0, .8 + (t - w) * .3), 'cek' + this.sn, .25);
    if (this.once('b')) { this.isle('k'); this.soz('cekim'); this.yer(this.pos, 3.4, w + D, 'k'); G.audio.play('well', this.pos, .8); G.audio.play('charge', this.pos, .5); this.vz.push({ t: w + D, r: 26 }); }
    if (t > w && t < w + D) { const x = this.pos.x - h.pos.x, z = this.pos.z - h.pos.z, l = Math.hypot(x, z); if (l > 2.4 && l < 30 && h.st !== 'dead' && h.st !== 'dash' && h.st !== 'blink') { const k = 5.4 * dt * Math.min(1, (t - w) * 3) / l; h.pos.x += x * k; h.pos.z += z * k; }
      for (let i = 0; i < 2; i++) { const a = R() * 6.28, r = 3 + R() * 11; fx.p(3, this.pos.x + S(a) * r, .2 + R() * 1.8, this.pos.z + C(a) * r, -S(a) * r * 1.5, 0, -C(a) * r * 1.5, .6, .07, .02, 0, 0, c); } if (this.once('r' + ((t - w) / .45 | 0))) fx.ring(this.pos, 9 - (t - w) * 3, c, .45); }
    if (t > w + D) { for (let i = 0; i < n; i++) if (t > w + D + i * .7 && this.once('v' + i)) { const p = V(this.pos.x, 0, this.pos.z); G.pulses.add(p, { R: 26, v: 12.5, dmg: 12, h: 1.15, c }); fx.shock(this.aim(V()), .9); fx.burst(this.aim(V()), 3, c, .4, .9); G.audio.play('boom', p, .7); G.cam.shake(.3); } if (t > w + D + n * .7) this.rel(); }
    return t > w + D + n * .7 + .5; }
  // ---- her karede: kıymıklar (taç / yörünge / uçan), hale, ışık
  ek(dt) {
    super.ek(dt); const G = this.G, K = this.K2, r = this.rig; if (!K || !r) return; const gor = r.root.visible && !this.free && !['dead', 'drop'].includes(this.st), P2 = this.fz > 1, son = this.st === 'son', tm = G.time;
    if (this.kyMod === 2 && !this.kyTut && !(this.st === 'atk' && this.at === 'kiymik')) { this.kyMod = P2 ? 1 : 0; for (const q of this.ky) if (!q.s) { q.on = P2 ? 1 : 0; q.k = 0; } }
    this.kyK = damp(this.kyK, this.kyMod === 2 ? 1 : 0, 5, dt); let n = 0; const m = K.m, kc = this.kyC, hd = gor ? r.world('head') : null, s = this.s, ort = _w.set(this.pos.x, this.pos.y + 1.3 * s + this.hy, this.pos.z), N = this.kyMod === 2 ? this.kyN || 5 : 7;
    for (let i = 0; i < 8; i++) { const q = this.ky[i]; let sc = 0;
      if (q.s) { if (!G.shots.l.includes(q.s) || q.s.own === 'hero') { q.s = null; q.k = 0; q.on = P2 && this.kyMod !== 2 ? 1 : 0; continue; } q.p.copy(q.s.p); _q.setFromUnitVectors(Z1, _v.copy(q.s.v).normalize()); sc = 2.1; }
      else if (q.on && gor && (this.kyMod === 2 || P2 && i < 7 && !son)) { q.k = Math.min(1, q.k + dt * (this.kyMod === 2 ? 1.6 : .8)); const k = this.kyK, a1 = i / 7 * 6.283 + tm * .7, a2 = i / N * 6.283 + tm * 3.4, rr = mix(.21 * s, 1.5, k);
        const cx = mix(hd.x, ort.x, k), cy = mix(hd.y + .2 * s + .015 * S(tm * 2.3 + i), ort.y + .25 * S(a2 * 2 + tm), k), cz = mix(hd.z, ort.z, k), a = mix(a1, a2, k); q.p.set(cx + C(a) * rr, cy, cz + S(a) * rr); _q.setFromUnitVectors(Z1, _v.set(C(a) * mix(.3, 1, k), mix(1, .3, k), S(a) * mix(.3, 1, k)).normalize()); sc = q.k * mix(.6 * s, 2.3, k); if (k > .3) G.fx.p(2, q.p.x, q.p.y, q.p.z, 0, 0, 0, .05, .5 * k * q.k, .3, 0, 0, [kc[0] * .3, kc[1] * .3, kc[2] * .3]); }
      else continue; m.setMatrixAt(n++, _m.compose(q.p, _q, _v.set(sc, sc, sc))); if (R() < dt * 5) G.fx.p(3, q.p.x, q.p.y, q.p.z, vr(.2), .3, vr(.2), .5, .04, .01, .4, 0, kc); }
    m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; K.mat.userData.u.uTint.value.set(kc[0] * .6, kc[1] * .6, kc[2] * .6); }
    // mühür halesi ve yeşil ışık: yalnız Mühür Kraliçesi'nde
    this.hlK = damp(this.hlK, P2 && gor && !son ? 1 : 0, 4, dt); if (this.hlK > .02) { const y = this.yaw; K.hl.set(_v.set(this.pos.x - S(y) * .34 * s, this.pos.y + this.hy + 1.6 * s, this.pos.z - C(y) * .34 * s), _q.setFromAxisAngle(Y1, y), .62 * s, this.hlK * (.42 + .1 * S(tm * 2.1)), 1.25); if (!G.cine) G.fx.light(ort, LM, 34 * this.hlK, .05, 11); if (R() < dt * 7) G.fx.p(3, this.pos.x + vr(.5), .2 + R() * 1.9 * s, this.pos.z + vr(.5), 0, .8, 0, .8, .05, .012, .3, 0, L_YM); } else K.hl.set(this.pos, _q.identity(), 1, 0); }
}
// ---- kurulum: görev başında bedeni ve ortak takımı önceden kurar (ilk karede takılma olmasın); model paketi yoksa hiçbir şey yapmaz
export function liderHazir(G) { if (!G.cdE) { G.cdE = new Etki(G); cadiSes(G); } if (!G.cdA) return null; takim(G); if (!G.cdLd) { const e = G.cdLd = new Lider(G); e.kur('sis'); e.kill(); } return G.cdLd; }
// e = liderAc(G, x, z, { hp, hp2, muhur: Vector3 (mühür ışınının kaynağı), del, soz(olay, e), olum(e) }): aşama 1'de doğar; e.ikinciHal() Mühür Kraliçesi yapar.
// Olaylar (o.soz; her aşamada birer kez): Sis'inkiler + can75, yari, can25, can66, ofke, kiymik, runler, em, bagKoptu, muhurIsin, hukum, cekim. İki aşamada da 0 canda diz çöker ve o.olum çağrılır.
export function liderAc(G, x, z, o = {}) { if (!G.cdE) { G.cdE = new Etki(G); cadiSes(G); } let e = G.cdLd; if (!e) e = G.cdLd = new Lider(G); else if (!e.free) e.kill(); G.foes = G.foes.filter(f => f !== e); e.spawn('sis', x, z, { ad: LIDER_AD[0], bekle: true, ...o }); G.foes.push(e); return e; }
