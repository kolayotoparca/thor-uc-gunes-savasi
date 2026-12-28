// Sonların ortak sahneleri (notlar/MEKANIK-API.md §9): yeşil büyü ortamı, kötü sonun son darbesi, evrenlerin sönüşü, taht salonu; Odin sahnesi buradan da alınır
import * as T from 'three'; import { POSES } from './boss.js'; import { CYAN, EMB, DUST, MAGE, LC, LM } from './fx.js'; import { gait } from './rig.js'; import { SN } from './senaryo.js'; import { throneEnd, loadAllies, compile, PO } from './allies.js';
export { odinScene } from './odin.js'; export { throneEnd };
const PI2 = Math.PI / 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, cl = T.MathUtils.clamp, ss = T.MathUtils.smoothstep, R = Math.random, vr = f => (R() * 2 - 1) * f, UP = V(0, 1, 0);
const Z = 'Viktor', B = 'Thor', O = 'Odin';
// sahne boyunca her karede çalışan bekleme
const run = (d, f) => { let t = 0; return dt => { t += dt; f(t, dt); return t >= d; }; };
const white = (G, r, g, b, k) => G.eng.G.uWhite.value.set(r, g, b, k);
// Viktor güçlenince bütün sahayı yeşil büyü basar
export const haunt = (G, k = 1) => { let a = 0, b = 0, c = 1; const fx = G.fx; return dt => {
  if (!G.boss || G.boss.free) return; const Rm = G.world.def.R; a -= dt; b -= dt; c -= dt;
  if (R() < dt * 34 * k) { const g = R() * 6.28, r = Math.sqrt(R()) * Rm; fx.p(3, S(g) * r, .1, C(g) * r, vr(.5), 1.4 + R() * 2.6, vr(.5), 2 + R() * 1.8, .05, .01, .3, -.5, MAGE.map(v => v * 1.4)); }
  if (R() < dt * 10 * k) { const g = R() * 6.28, r = Rm * (.75 + R() * .4); fx.p(1, S(g) * r, .6, C(g) * r, vr(1), .6, vr(1), 4, 3.4, 8, .4, -.12, [.05, .16, .085]); }
  if (a < 0) { a = (.55 + R() * .7) / k; const g = R() * 6.28, r = Rm * (.80 + R() * .22), p = V(S(g) * r, .1, C(g) * r); for (let i = 0; i < 5; i++) fx.fire(V(p.x, .2 + i * .9, p.z), 2, 2 + i, MAGE.map(v => v * .55), { size: 2.0 - i * .2, life: .9, up: 7 + i, r: .5 }); fx.light(V(p.x, 3, p.z), LM, 160, .6, 26); fx.sparks(p, 10, 9, MAGE, { up: 7 }); }
  if (b < 0) { b = (1.1 + R() * 1.6) / k; const g = R() * 6.28, r = Rm * (.9 + R() * .9), p = V(S(g) * r, 0, C(g) * r); fx.bolt(V(p.x + vr(14), 88, p.z + vr(14)), p, { w: .22, k: 8, c: MAGE, seg: 64, jag: .09, br: 6, life: .34, sky: 1 }); fx.light(V(p.x, 4, p.z), LM, 420, .3, 60); G.sky.flash(V(S(g), .5, C(g)).normalize(), 1.5, MAGE); G.audio.play('crack', p, .5); }
  if (c < 0) { c = 1.6 + R(); G.world.w.gm.userData.u.uPulse.value = Math.max(G.world.w.gm.userData.u.uPulse.value, .55 * k); }
}; };
const plant = (G, p, y) => { const h = G.hero; h.show(true); h.pos.copy(p); h.yaw = y; h.go('cine'); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); };
const walk = (h, v) => { h.cineF = fr => h.yuruF(fr, v); };
const stream = (G, c, n, r0, r1, col, up = 0) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, r = r0 + R() * (r1 - r0), y = R() * 5 * (up || .3), l = .9 + R() * .6; G.fx.p(3, c.x + S(a) * r, y, c.z + C(a) * r, -S(a) * r / l + C(a) * 3, (c.y - y) / l, -C(a) * r / l - S(a) * 3, l, .07, .03, 0, 0, col); } };
// ================================================================= JENERİK
const row = (a, L) => `<h3>${a}</h3>${L.map(x => `<p>${x}</p>`).join('')}`;
const CRED = win => `<h1>Thor<small>Fractured Reality</small></h1>${row('Oyuncular', ['Thor', 'Loki', 'Heimdall', 'Tyr', 'Odin', 'Viktor'])}${win ? row('Üç kız kardeş', ['Sis', 'Ayna', 'Kor']) + row('Asgard halkı', ['Alper', 'Kam Ata', 'Skadi', 'Sigrun', 'Vidar', 'Ülgen']) : ''}${row('Dövüş, sahne ve ışık', ['Claude'])}${row('Görüntü motoru', ['Three.js, WebGL 2'])}${row('Beden ve yüz tabanı', ['MakeHuman (CC0)', 'Anny yüz biçimleri, NAVER (Apache 2.0)'])}${row('Seslendirme', ['Kokoro-82M (Apache 2.0)'])}${row('Haykırışlar ve savaş sesleri', ['ElevenLabs (elevenlabs.io)'])}${win ? row('Yıkılan', ['3 Ana Sentinel', `${'{k}'} düşman`]) : ''}<em>Bu hikâye, karakterler ve dünyalar özgündür. Thor, Odin, Freya, Tyr, Heimdall, Loki, Skadi, Sigrun ve Vidar kuzey söylencelerinden; Umay, Asena ve Ülgen Türk söylencelerinden esinlenmiştir.</em>`;
export function* credits(G, s, win, d) { G.ui.credits({ html: CRED(win).replace('{k}', G.stat.kills), d, end: win ? 1 : .7 }); let t = 0; yield dt => { t += dt; return t > d; }; G.ui.credits(null); }
// senaryonun bir anındaki sözler (y = sessiz satırlar atlanır) ve tek satırı söyleyip bitmesini bekleyen üreteç
const satir = (sn, an) => (SN[sn] || []).filter(l => l.an === an && !l.y);
function* soyle(s, l, en = 14) { if (!l || s.sk) return; s.say(l.k, l.t, undefined, l.vk ? `${l.t}#${l.vk}` : undefined, l.d, l.ad); let q = 0, w = 0; yield r => { w += r; return w > en || (s.sub.length || s.st > 0 ? false : (q += r) > .12); }; }
// ================================================================= KÖTÜ SON 1: SON DARBE (senaryo `kotu` / `olum`)
// Thor yerde yatar; Viktor ağır adımlarla yürür (1. söz), Thor son kez doğrulmayı dener ve düşer (2. söz), Viktor son darbeyi indirir, ekran kararır.
// o: { sn: 'kotu', an: 'olum', mesafe: 11, donus: 1 (Viktor'un dönüşmüş görünüşü 0..1) }. Çağıran s.cut(true) demiş, müziğini seçmiş olmalı. Thor'un Odin gücü söner.
export function* kotuVurus(G, s, o = {}) {
  const h = G.hero, b = G.boss, fx = G.fx, au = G.audio, L = satir(o.sn || 'kotu', o.an || 'olum'); if (!b) return; if (G.clash) G.clash.end(); G.haunt = null; for (const f of [...G.foes]) if (f !== b) f.kill?.(); G.foes = []; G.clones?.forEach(c => c.free || c.kill()); G.shots.clear(); G.pulses.clear(); h.pw?.clear(); G.ui.boss(null); G.lock = null;
  const p = h.pos.clone().setY(0), R0 = G.world.def.R - 8, pl = Math.hypot(p.x, p.z); if (pl > R0) p.multiplyScalar(R0 / pl); const d = o.mesafe ?? 11; let yw = !b.free && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 1 ? Math.atan2(b.pos.x - p.x, b.pos.z - p.z) : Math.atan2(-p.x, -p.z + .01); { const q = V(p.x + S(yw) * d, 0, p.z + C(yw) * d); if (Math.hypot(q.x, q.z) > R0 + 4) yw += Math.PI; }
  const f = V(S(yw), 0, C(yw)), yn = V(C(yw), 0, -S(yw)), Q = (a, x, y) => p.clone().addScaledVector(f, a).addScaledVector(yn, x).setY(y); let tt = .8;
  try {
    h.setOdin(0); h.show(true); h.pos.copy(p); h.yaw = yw; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.ms = 'hand'; h.cc = 'down'; h.go('cine'); h.t = tt; h.cbd = .01; h.eyF = 0; h.arcF = 0; h.calm = true; h.duygu = 'aci'; h.noDis = true; h.cineF = () => { h.t = tt; }; h.bak = null;
    b.kill(); b.spawn(p.x + f.x * d, p.z + f.z * d, { untouch: true }); b.yaw = yw + Math.PI; b.dnT = b.dnK = o.donus ?? 1; b.powT = b.pow = .35 * b.dnT; b.jest('dur', .01); b.cineTurn = 0; b.sgK = .35; b.rkK = 0; b.look = Q(0, 0, .5); b.lmK = .25;
    // 1) ağır adımlar
    G.expT = .7; s.shot({ p: [Q(-2.7, 1.5, .42), Q(-1.9, 1.0, .62)], l: () => b.aim(V()).setY(1.9), fov: [42, 36], d: (d - 2.3) / 1.1 + .6, ease: 'lin', hand: .6, ap: .3 }); G.fade(0, 1.2); b.yaklas(p, { hiz: 1.1, dur: 2.3 }); let t = 0, s0 = 0; yield dt => { t += dt; if (t > 1.6 && !s0) { s0 = 1; const l = L[0]; if (l && !s.sk) s.say(l.k, l.t, undefined, l.vk ? `${l.t}#${l.vk}` : undefined, l.d, l.ad); } return b.vardi || t > 25; };
    yield dt => !s.sub.length && s.st <= 0;
    // 2) son bir kez doğrulmayı dener; gücü kalmamıştır
    h.duygu = 'azim'; h.bak = b.aim(V()); s.shot({ p: [Q(2.1, -1.9, .42), Q(1.75, -1.55, .6)], l: () => Q(-.08, 0, .44 + (tt - .78) * .85), fov: [42, 38], d: 4.4, ease: 'lin', hand: .8, ap: .5 }); t = 0; yield dt => { t += dt; tt = t < 1.7 ? .8 + .44 * ss(t, 0, 1.7) : t < 2.3 ? 1.24 : 1.24 - .46 * ss(t, 2.3, 2.9); if (t > 2.3) h.duygu = 'yorgun'; if (t > 2.35 && s0 < 2) { s0 = 2; au.play('fall', h.pos, .7); fx.smoke(V(p.x, .1, p.z), 5, 2, DUST, { size: 1, life: 1.2 }); } return t > 3.6; };
    yield* soyle(s, L[1]);
    // 3) son darbe: önce Thor'un ardından, alçaktan, kolunu kaldıran Viktor; darbe inerken yandan ikisi birden
    s.shot({ p: [Q(-2.4, .9, 1.05), Q(-2.0, .7, .95)], l: () => b.aim(V()).setY(1.75), fov: [56, 52], d: 2.2, ease: 'lin', hand: .5, ap: .3 }); h.duygu = 'aci'; h.bak = b.aim(V()).setY(2.4);
    b.darbe(p, { don: 0, vur: () => { tt = .52; h.duygu = 'huzur'; h.bak = null; fx.debris(V(p.x, .2, p.z), 10, 9, .2); fx.ring(V(p.x, .06, p.z), 7, MAGE, .7); fx.smoke(V(p.x, .1, p.z), 9, 5, DUST, { size: 1.4, life: 1.4 }); G.cam.shake(.7); G.fade(1, 1.6); } }); t = 0; let yanC = 0;
    yield dt => { t += dt; if (!yanC && t > 1.75) { yanC = 1; /* ikisinin tam ortasına dik, aralarındaki açıklığa göre uzaklık */ const or = V((b.pos.x + p.x) / 2, 0, (b.pos.z + p.z) / 2), ac = Math.hypot(b.pos.x - p.x, b.pos.z - p.z), uz = Math.max(5.5, ac * .9 + 4.2); s.shot({ p: [or.clone().addScaledVector(yn, uz).setY(.95), or.clone().addScaledVector(yn, uz - .6).setY(.9)], l: or.clone().setY(1.12), fov: [44, 42], d: 2.6, ease: 'lin', hand: .5 }); } return t > 4.3; }; G.fd = 1;
  } finally { h.cineF = null; h.cbd = undefined; h.noDis = false; h.calm = false; h.bak = null; h.duygu = null; b.look = null; b.lmK = undefined; }
}
// ================================================================= KÖTÜ SON 3: ÇOKLU EVRENİN SONU (senaryo `kotu` / `evren_sonu`, sözsüz)
// Viktor boşlukta bir dünyanın karşısındadır; ışınıyla onu parçalar, gökada içten dışa kararır, yıldızlar tek tek söner; karanlıkta yalnız iki göz kalır. Ekran kararmış biter.
export function* evrenSonu(G, s, o = {}) {
  const h = G.hero, b = G.boss, fx = G.fx, au = G.audio, co = G.cosmos, cu = co.u; if (!b || s.sk) return; G.fade(1, 9); G.fd = 1; yield .1;
  try {
    G.haunt = null; fx.clear(); h.show(false); b.kill(); b.spawn(0, 0, { untouch: true }); b.dnT = b.dnK = 1; b.powT = b.pow = 1; b.sunK = 0; co.show({ mode: 0, c: V(60, -20, 430), r: 150 }); G.expT = 1; b.pos.set(0, 0, 0); b.yaw = 0; b.go('cine'); b.cineTurn = 0; b.cineP = POSES.FLY; b.sgK = -.26; b.rkK = 1; au.play('gong'); s.shot({ p: [V(-2.9, 1.7, -8.2), V(-1.7, 2.6, -6.6)], l: [V(6, 2.8, 40), V(6, 5.6, 40)], fov: [46, 42], d: 8, ease: 'lin' }); G.fade(0, 1.2); yield run(4.4, (t, dt) => { stream(G, b.aim(V()), 2, 2, 7, MAGE, 1); }); b.cineP = POSES.POW; b.sgK = -.18; au.play('charge'); const ray = b.rays[0];
    yield run(4.2, (t, dt) => { const a = b.rig.world('handR'), e = V(cu.uPC.value.x - 34, cu.uPC.value.y + 72, cu.uPC.value.z - 118); ray.set(a, e, .14 + t * .07, Math.min(.8, t * 1.1), { muz: .30, hit: 1.6 }); cu.uImp.value.copy(e).sub(cu.uPC.value).normalize(); cu.uCr.value = ss(t, .5, 4.4) * 1.0; au.loop('beam', .8); G.cam.shake(.02); });
    // gezegen parçalanır
    ray.off(); au.loop('beam', 0); b.pos.set(0, -300, 0); s.shot({ p: [V(-60, 40, 60), V(-150, 70, -40)], l: [V(56, -16, 430), V(60, -20, 430)], fov: [40, 52], d: 8, ease: 'out', ap: 0 }); let bo = 0; yield run(6.4, (t, dt) => { cu.uCr.value = 1; cu.uBr.value = ss(t, .7, 2.6) * 1.2; if (t > 1.25 && !bo) { bo = 1; co.burst(); au.play('boomBig', null, 1.6); au.play('thunder', null, 1.2); white(G, .6, 1, .75, .4); G.cam.shake(1); } if (bo) { const x = t - 1.25; cu.uFl.value = 1.9 * Math.exp(-x * .75); cu.uWave.value = .5 + x * 1.5; G.cam.shake(.012); } });
    // gökada içten dışa kararır, yıldızlar tek tek söner
    co.show({ mode: 1, c: V(0, 0, 460), r: 210 }); au.play('well'); s.shot({ p: [V(0, 130, -60), V(30, 210, 20)], l: [V(0, 0, 460), V(0, -20, 460)], fov: [52, 58], d: 9, ease: 'lin' }); yield run(8.2, (t, dt) => { cu.uWave.value = .001 + ss(t, 1.2, 7.4) * 1.9; cu.uDark.value = ss(t, 4.0, 8.0) * 1.05; if (t > 1.1 && bo < 2) { bo = 2; au.play('boomBig', null, 1); G.cam.shake(.5); } });
    // karanlıkta yalnız iki göz
    cu.uDark.value = 1.1; cu.uMode.value = 2; G.expT = .8; b.powT = b.pow = .15; b.pos.set(0, 0, 0); b.yaw = Math.PI; b.go('cine'); b.cineP = PO.dur; b.cbd = .01; b.sgK = -.04; b.skk = 0; b.rkK = 0; s.shot({ p: () => b.rig.world('head', V(.16, -.02, 1.35)), l: () => b.rig.world('head', V(0, .05, 0)), fov: [30, 24], d: 6, hand: .5 }); yield 3.4; G.fade(1, .8); yield 1.5;
  } finally { b.rays?.[0]?.off(); au.loop('beam', 0); co.hide(); b.sgK = b.rkK = undefined; b.cbd = undefined; b.cineP = null; }
}
