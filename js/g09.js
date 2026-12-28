// GÖREV 9 — Son Gerçekliğe Yolculuk
// Asgard'ın ayin çemberinde üç enerji birleşir: Heimdall'ın görüşü, Tyr'ın eski savaş mühürleri, Loki'nin büyüsü (acilis, heimdall, portal).
// Thor geçide yürür, döner, gülümser; geçit kapanır. Sonra çoklu evrenin dışındaki köprü: üç nöbet yeri (seçkin Sentineller, cadı muhafızları),
// kapıda Kale Muhafızı, dev kapılar açılır ve görev taht salonunun kapısında biter.
import { V, S, C, R, vr, cl, mix, run, PO, N as AD, kap, karart, temizle, compile, tekli } from './kit.js';
import { gait } from './rig.js'; import { cadiGerek } from './cadi.js'; import { ozelDusman, TYPES } from './foes.js'; import { MAGE } from './fx.js'; import { kaleGerek, kaleSpawn, kaleMi } from './kaleDusman.js';
import { gBasla, gKart, gTamam, hedefler, bekle, bolgede, kesifKoy, adla, bifrost, telef } from './gortak.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yon = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), yuk = (p, y = 1.65) => V(p.x, y, p.z), ek = (p, x = 0, y = 0, z = 0) => V(p.x + x, (p.y || 0) + y, p.z + z);
const yerel = (c, g) => { const l = Math.hypot(g.x - c.x, g.z - c.z) || 1, zx = (g.x - c.x) / l, zz = (g.z - c.z) / l; return (x, z, y = 0) => V(c.x + zz * x + zx * z, y, c.z - zx * x + zz * z); };
const ALT = [2.4, 1.6, .5], KOR = [2.6, .8, .2], YES = [.3, 1.9, .7], AK = [1.5, 1.7, 1.9];
const vekil = k => ({ k, ad: AD[k] || k, sahte: true, pos: V(), yaw: 0, vis: true, v: 0, look: null, at(x, z, y = 0) { this.pos.set(x, 0, z); this.yaw = y; return this; }, set() { return this; }, hi() { }, duy() { return this; }, jest: { oyna() { }, sus() { } } });
const oyuncu = (G, k, p, yaw = 0, poz = PO.dur) => { let a = G.allies.l.find(q => q.k === k); if (!a) try { if (G.A2) a = G.allies.add(k); } catch (e) { console.error('oyuncu', k, e); } if (!a) a = vekil(k); a.at(p.x, p.z, yaw, poz); a.vis = true; a.v = 0; a.look = null; return a; };
function* yuruT(G, q, v = 1.6, her) { const h = G.hero; let t = 0; h.yaw = yon(h.pos, q); h.cc = 'look'; h.cbd = .25; h.cineF = fr => h.yuruF(fr, v);
  yield dt => { t += dt; const x = q.x - h.pos.x, z = q.z - h.pos.z, d = Math.hypot(x, z), m = Math.min(d, v * dt); if (d > .001) { h.pos.x += x / d * m; h.pos.z += z / d * m; } her?.(dt); return d < .05 || t > 20; };
  h.cineF = null; h.cbd = undefined; h.pos.set(q.x, 0, q.z); }
function* yuruA(a, q, v = 1.5, sn = 9) { let t = 0; a.yaw = yon(a.pos, q); a.v = v; a.look = null; yield dt => { t += dt; if (uz(a.pos, q) > .4) a.yaw = yon(a.pos, q); return uz(a.pos, q) < .22 || t > sn; }; a.v = 0; a.pos.set(q.x, 0, q.z); }
const muhurFx = (G, p, c = KOR, r = 3.2) => { const fx = G.fx, q = V(p.x, .06, p.z); fx.ring(q, r, c, 1.1); fx.ring(q, r * .55, c, .8); fx.burst(V(p.x, .5, p.z), r * .6, c, .5, .9); fx.sparks(V(p.x, .3, p.z), 18, 6, c, { up: 4 }); fx.light(V(p.x, 1.4, p.z), [1, .5, .2], 260, .5, 22); G.audio.play('hex', q, .7); };

// ---- köprüdeki dövüş: düşmanlar c çevresindeki r yarıçaplı düzlüğe iner; köprüden taşan geri alınır; herkes yıkılınca biter
const INSAN = t => t === 'muhafiz' || t.startsWith('cadi_'), AGIR = { muhafiz: .5, kuzgun: .34, kuz: .34, golge: .7, rungoz: .6, gargoyl: .9, bekci: 2.5 }, agir = t => AGIR[t] ?? 1;   // dalga yükü: türün ağırlığı
const canli = G => G.foes.filter(f => !f.dead && !f.free && (f.d?.sp || f.type === 'kuzgun' || f.boss));
const inisYeri = (G, c, r0, r1) => { const hp = G.hero.pos; for (let i = 0; i < 50; i++) { const a = R() * 6.283, d = r0 + R() * (r1 - r0), x = c.x + S(a) * d, z = c.z + C(a) * d; if (i < 36 && Math.hypot(x - hp.x, z - hp.z) < 9) continue; if (G.world.cols.some(k => Math.hypot(x - k.x, z - k.z) < k.r + 2.6) || G.foes.some(f => !f.dead && Math.hypot(x - (f.sx ?? f.pos.x), z - (f.sz ?? f.pos.z)) < 5)) continue; return V(x, 0, z); } return V(c.x + vr(3), 0, c.z + vr(3)); };
const topla = (G, c, r) => { for (const e of G.foes) { if (e.dead || e.free || e.flyer || !e.d?.sp || e.pos.y > 1.5 || e.st === 'drop') continue; const d = uz(e.pos, c); if (Math.abs(e.pos.x - c.x) < 6.4 || d < r) continue; const k = (r - 2.2) / d; e.pos.x = c.x + (e.pos.x - c.x) * k; e.pos.z = c.z + (e.pos.z - c.z) * k; } };
function sur(G, c, r, k, o = {}) {
  if (k === 'kuz') { const a = R() * 6.283; return G.spawnDrone(c.x + S(a) * 12, 13 + R() * 6, c.z + C(a) * 12); }
  const p = inisYeri(G, c, o.r0 ?? 5, r - 3.5), t = TYPES[k], d = t && (o.kd || o.dm) ? { cd: t.cd * (o.kd || 1), dmg: t.dmg * (o.dm || 1) } : undefined;   // seçkin nöbetçi: daha sık, daha sert vurur
  if (kaleMi(k)) { const b = k === 'bekci', e = kaleSpawn(G, k, p.x, p.z, { hp: o.hpK || 1, dm: o.dmK || 1, cdK: o.kd || 1, yer: [c.x, c.z, r - 1.5], soz: b ? ev => { if (ev === 'yari') for (const t of ['golge', 'golge', 'rungoz']) sur(G, c, r, t, o); } : undefined }); if (b && !G.story.sk) { G.audio.play('horn', p, .9); G.ui.toast('Köprü Bekçisi', 2.6); } return e; }   // kalenin kendi birlikleri (js/kaleDusman.js); uçan gözcü alandan ayrılmaz
  const e = INSAN(k) ? G.spawn(k, p.x, p.z, { hp: o.hpC || 1 }) : G.spawn(k, p.x, p.z, { hp: o.hp || 1, s: o.s, d });
  if (e && !INSAN(k) && o.ad) adla(e, o.ad); return e;
}
function* dalga(G, s, H, c, r, L, o = {}) {
  const q = [...L], yuku = () => canli(G).reduce((a, f) => a + agir(f.type), 0); let next = .2, t = 0, son = -1; G.maxTok = o.tok || 2; s.music(o.mus || 'm_savas');
  yield dt => { t += dt; next -= dt; topla(G, c, r);
    if (q.length && next <= 0 && yuku() + agir(q[0]) <= (o.max || 3)) { const k = q.shift(); sur(G, c, r, k, o); next = agir(k) < .6 ? .4 : kaleMi(k) ? .8 : 1.3; }
    const n = canli(G).length + q.length; if (n !== son) { son = n; H.say(`${o.yazi || 'Nöbetçi'}: ${n}`); }
    if (t > 260) for (const e of canli(G)) { e.floor = 0; e.die ? e.die() : e.kill?.(); }   // takılma olmasın
    return !q.length && !canli(G).length; };
  yield 1.2;
}

export function* g09(G, s) {
  const h = G.hero, fx = G.fx, H = hedefler(G, s, 'g09', ['Köprüyü geç.', 'Kapı muhafızlarını aş.', 'Taht salonunun kapısına ulaş.']);   // senaryoda hedef listesi yok
  let hall = null, E = null, S0 = null;
  try {
    const a = yield* gBasla(G, s, 'g09', { kart: false });
    if (!a) {
      // ================================================================= ASGARD: AYİN
      E = G.world.w.ek; const N = E.N; E.isit?.(true); yield* compile(G); E.isit?.(false);
      const c = V(N.ayin.x, 0, N.ayin.z), ay = yerel(c, N.ayinGiris || ek(c, 0, 0, 7.5)), TS = N.ayinTas || [ay(0, -6.2), ay(5.4, 3.1), ay(-5.4, 3.1)], pc = ek(c, 0, 3);   // ay(x, z): giriş +z; taşlar: Heimdall, Tyr, Loki
      const onu = p => { const d = V(c.x - p.x, 0, c.z - p.z).normalize(); return V(p.x + d.x * 1.9, 0, p.z + d.z * 1.9); }, HP = onu(TS[0]), TP = onu(TS[1]), LP = onu(TS[2]), TH = ay(-1.2, 4.2), GR = ay(0, 10.5);
      const O = { heimdall: oyuncu(G, 'heimdall', HP, yon(HP, c), PO.bak), tyr: oyuncu(G, 'tyr', TP, yon(TP, c), PO.diz), loki: oyuncu(G, 'loki', LP, yon(LP, c), PO.dur) };
      for (const q of Object.values(O)) q.hi?.(true);
      // her kare: üç enerjinin gücü (k hedefe doğru akar) ve her birinin kendi izi
      let k = 0, kT = 0, kH = .08, tz = 0, lokiBak = false;
      hall = kap(G); hall.tick = dt => { k += cl(kT - k, -dt * kH, dt * kH); E.ayin?.(k); if (lokiBak) O.loki.look = V(h.pos.x, 1.7, h.pos.z); if (k < .02) return;
        if ((tz -= dt) < 0) { tz = .85; fx.ring(V(TS[1].x, .07, TS[1].z), 1.8 + R() * .6, KOR, .9); }                                   // Tyr'ın savaş mühürleri
        if (R() < dt * 24) { const el = O.loki.rig?.world ? O.loki.rig.world(R() < .5 ? 'handR' : 'handL', V(0, -.05, .04)) : yuk(O.loki.pos, 1.5); fx.p(3, el.x + vr(.1), el.y, el.z + vr(.1), vr(.5), .8 + R(), vr(.5), .7, .05, .01, .3, -.3, MAGE); }   // Loki'nin büyüsü
        if (R() < dt * 18) { const g = O.heimdall.rig?.world ? O.heimdall.rig.world('head', V(0, .075, .1)) : yuk(O.heimdall.pos, 1.7); fx.glow(g, .15, ALT, .16, 1.2); } };   // Heimdall'ın görüşü
      const yuz = (q, d = 1.5, y = .55, yk = -.03) => { const e = yuk(q.pos, 1.7), f = V(S(q.yaw), 0, C(q.yaw)); return { p: [ek(e, f.x * d + f.z * y, yk, f.z * d - f.x * y), ek(e, f.x * d * .84 + f.z * y * .8, yk + .02, f.z * d * .84 - f.x * y * .8)], l: ek(e, 0, -.04) }; };
      s.cut(true); s.music('m_ayin'); karart(G, .42);
      h.pos.copy(GR); h.yaw = yon(GR, c); h.gr = true; h.cc = 'look'; h.bak = pc.clone();
      // ---- çember (sözsüz): Heimdall, Tyr ve Loki büyük bir hazırlık yapar
      s.shot({ p: [ek(c, 17, 21, 36), ek(c, 9, 11, 22)], l: [ek(c, 0, 4), ek(c, 0, 2.4)], fov: [54, 46], d: 7, ease: 'lin', ap: 0 }); G.fade(0, .7);
      yield 1.3; gKart(G, s, 'g09'); yield 3.4;
      // Tyr: eski savaş mühürleri
      { const d = V(c.x - TS[1].x, 0, c.z - TS[1].z).normalize(), w = V(d.z, 0, -d.x);
        s.shot({ p: [ek(TP, d.x * 2.6 + w.x * 1.5, .7, d.z * 2.6 + w.z * 1.5), ek(TP, d.x * 2.2 + w.x * 1.2, .95, d.z * 2.2 + w.z * 1.2)], l: [ek(TP, -d.x * .8, .7, -d.z * .8), ek(TP, 0, 1.5)], fov: [42, 38], d: 3.6, ap: .3 }); }
      O.tyr.look = ek(TS[1], 0, .6); yield 1.1; if (!s.sk) muhurFx(G, TS[1], KOR, 2.6); kT = .14; kH = .09; yield .7; O.tyr.set(PO.dur3, 1); O.tyr.look = pc.clone(); yield 1.5;
      // Loki: büyü
      s.shot({ ...yuz(O.loki, 2.3, .9, -.25), fov: [40, 36], d: 3, ease: 'lin', ap: .4 }); O.loki.set(PO.ac, .9); O.loki.look = pc.clone(); kT = .3;
      yield .9; if (!s.sk) { const e = yuk(LP, 1.5); fx.burst(e, 1.4, MAGE, .5, .8); fx.light(e, [.22, 1, .4], 240, .6, 16); G.audio.play('hex', e, .6); } yield 1.6;
      // Heimdall: görüş
      s.shot({ ...yuz(O.heimdall, 1.7, .6, -.3), fov: [36, 32], d: 3, ease: 'lin', ap: .5 }); O.heimdall.duy?.('azim', .6); kT = .5; kH = .12;
      yield 1; if (!s.sk) { const e = yuk(HP, 1.75); fx.glow(e, .7, ALT, .5, 1.2); fx.light(e, [1, .8, .4], 220, .7, 14); G.audio.play('rise', e, .5); } yield 1.6;
      // üç enerji ortada buluşur; Thor çembere girer
      s.shot({ p: [ay(2.2, 14.5, 1.3), ay(1.4, 10.5, 1.7)], l: [ek(c, 0, 3.4), ek(c, 0, 3)], fov: [50, 46], d: 5, ease: 'lin', ap: 0 }); kT = .66; kH = .07;
      yield* yuruT(G, TH, 1.55); h.yaw = yon(TH, c); h.bak = pc.clone(); yield .6;
      for (const q of Object.values(O)) q.look = pc.clone();
      const K = s.sahne({ kisi: { Heimdall: O.heimdall, Tyr: O.tyr, Loki: O.loki },
        genis: K => K.an === 'portal' ? { p: [ay(-2.0, 7.9, 1.45), ay(-1.8, 7.1, 1.55)], l: ek(c, 0, 3.5), fov: [50, 46], ap: 0 } : { p: [ay(-2.7, 12.2, 3.3), ay(-2.3, 10.8, 3.0)], l: ek(c, .6, 2.5), fov: [50, 46], ap: 0 },
        on: {
          acilis: () => { kT = .77; kH = .012; },
          'acilis#3': K => { K.kisi.Thor.don(yon(TH, LP)); },                                            // "Loki..." (ona döner)
          'acilis#6': K => { O.loki.set(PO.dur, .9); K.kisi.Loki.don(yon(LP, TH)); },
          // Heimdall yaklaşır
          heimdall: function* (K) {
            const hq = ay(.75, 2.7); O.loki.set(PO.ac, 1); O.loki.yaw = yon(LP, c); O.loki.look = pc.clone(); O.heimdall.set(PO.dur, .8); O.heimdall.duy?.('huzun', .6);
            s.shot({ p: [ay(-2.5, 8.6, 1.6), ay(-2.1, 7.6, 1.6)], l: () => yuk(O.heimdall.pos, 1.5), fov: [44, 40], d: 5, ease: 'lin', ap: .15 });
            yield .5; yield* yuruA(O.heimdall, ay(2.7, -.9), 1.9, 5); yield* yuruA(O.heimdall, hq, 1.7, 5);
            O.heimdall.yaw = yon(hq, TH); O.heimdall.look = yuk(TH, 1.7); h.yaw = yon(TH, hq); h.bak = yuk(hq, 1.7); yield .4;
          },
          // büyük bir portal açılır; Thor Mjölnir'i kaldırır
          portal: function* () {
            const hq = ay(2.9, 5.2); kT = 1; kH = .085; h.bak = pc.clone(); h.duygu = 'azim'; O.heimdall.look = pc.clone(); if (!s.sk) { G.audio.play('rise', pc, .9); G.audio.play('rumble', null, .7); }
            s.shot({ p: [ay(-2.8, 9.2, 1.1), ay(-2.3, 7.9, 1.3)], l: ek(c, 0, 3.3), fov: [52, 47], d: 4.2, ease: 'lin', ap: 0 });
            yield* yuruA(O.heimdall, hq, 1.6, 3); O.heimdall.yaw = yon(hq, c); O.heimdall.look = pc.clone(); h.yaw = yon(TH, c);
            yield 1.2; if (!s.sk) { G.eng.G.uWhite.value.set(.9, .85, 1, .7); G.cam.shake(.7); G.audio.play('boomBig', pc, .7); fx.shock?.(V(c.x, .5, c.z), 1.6); for (const r of [5, 9]) fx.ring(V(c.x, .06, c.z), r, [1.1, .9, 1.7], .9); }
            h.wind = V(c.x - TH.x, 0, c.z - TH.z).normalize().multiplyScalar(-9); O.loki.duy?.('saskin', .5); O.tyr.duy?.('azim', .6);
            yield 1.1;
            h.cc = 'win'; h.go('cine'); h.cc = 'win'; h.bak = null;   // çekiç havada (döngülü duruş: söz boyunca kalkık kalır)
            s.shot({ p: [ay(.9, 1.0, 1.25), ay(.5, 1.5, 1.35)], l: ek(TH, 0, 1.85), fov: [48, 44], d: 3, ease: 'lin', ap: .15 });
            yield .8; if (!s.sk) { const m = h.maceTip(); fx.bolt(V(m.x + vr(3), 60, m.z + vr(3)), m, { w: .1, k: 9, seg: 48, jag: .13, life: .45, br: 3 }); fx.light(m, [.42, .68, 1], 600, .4, 40); fx.sparks(m, 30, 9); G.audio.play('thunder', m, .9); G.cam.shake(.5); }
            yield .7;
          },
          // Thor portala doğru ilerler
          'portal#1': function* () {
            h.cc = 'look'; h.go('cine'); h.cc = 'look'; h.duygu = null; O.loki.set(PO.dur, .8); O.loki.yaw = yon(LP, ay(-.5, 2)); lokiBak = true;
            s.shot({ p: [ay(-5.0, 4.6, 1.55), ay(-4.6, 4.4, 1.6)], l: () => V(h.pos.x, 1.45, h.pos.z), fov: [44, 40], d: 3, ease: 'lin', ap: .2 });
            yield* yuruT(G, ay(-.45, 2.0), 1.35); lokiBak = true; O.loki.duy?.('duygulu', .7);
          },
          // Thor arkasına döner
          'portal#2': function* (K) {
            const y = yon(h.pos, LP); K.kisi.Thor.don(y); h.bak = yuk(LP, 1.7);
            { const e = yuk(h.pos, 1.7), d = V(LP.x - h.pos.x, 0, LP.z - h.pos.z).normalize(); s.shot({ p: [ek(e, d.x * 2.3 + d.z * .7, -.15, d.z * 2.3 - d.x * .7), ek(e, d.x * 1.9 + d.z * .55, -.1, d.z * 1.9 - d.x * .55)], l: ek(e, 0, -.05), fov: [38, 34], d: 2.4, ease: 'lin', ap: .5 }); }
            yield 1.3; h.yaw = y;
          },
          // Thor gülümser
          'portal#3': function* () { h.duygu = 'gulus'; { const e = yuk(h.pos, 1.7), d = V(LP.x - h.pos.x, 0, LP.z - h.pos.z).normalize(); s.shot({ p: [ek(e, d.x * 1.45 - d.z * .5, -.03, d.z * 1.45 + d.x * .5), ek(e, d.x * 1.25 - d.z * .42, -.02, d.z * 1.25 + d.x * .42)], l: ek(e, 0, -.04), fov: [32, 30], d: 2.4, ease: 'lin', ap: .7 }); } yield 1.5; },
        } });
      yield* s.oyna('g09', 'acilis', K); yield* s.oyna('g09', 'heimdall', K); yield* s.oyna('g09', 'portal', K); s.bit(K);
      // ---- Thor geçide girer; portal kapanır (sözsüz)
      h.duygu = 'azim'; h.bak = null; lokiBak = true;
      s.shot({ p: [ay(-3.4, 5.2, 1.5), ay(-3.0, 4.6, 1.6)], l: [ek(c, 0, 1.8), ek(c, 0, 2.6)], fov: [46, 42], d: 3, ease: 'lin', ap: .1 });
      yield* yuruT(G, ay(0, .35), 1.5);
      if (!s.sk) { G.eng.G.uWhite.value.set(.9, .85, 1, 1); fx.burst(pc, 3.4, AK, .5, 1); fx.sparks(pc, 40, 12, AK); G.audio.play('vanish', pc, 1); G.audio.play('whoosh', pc, .8); G.cam.shake(.4); }
      h.show(false); h.wind = null; h.duygu = null; kT = 0; kH = .42; lokiBak = false; O.loki.look = pc.clone(); O.loki.duy?.('huzun', .8); O.heimdall.set(PO.selam, 1.2); O.tyr.set(PO.dur, 1); O.tyr.look = pc.clone();
      yield .9; s.shot({ ...yuz(O.loki, 1.5, .5, -.02), fov: [33, 30], d: 3.4, ease: 'lin', ap: .7 }); yield 2.6;
      s.shot({ p: [ay(-2.8, 11.5, 2.6), ay(-6, 17.5, 8.5)], l: [ek(c, 0, 2.2), ek(c, 0, 1.2)], fov: [46, 52], d: 4.5, ap: 0 }); O.loki.jest?.oyna('basEg', { d: 2.5 }); O.tyr.set(PO.selam, 1.2);
      yield 2.6; G.fade(1, 1.1); yield 1.1;
      // ---- geçit: kalenin köprüsüne
      G.fd = 1; karart(G, 0); kT = k = 0; E.ayin?.(0); hall.tick = null; hall = null; G.allies.clear(); h.show(true);
      yield* bifrost(G, s, 'kale', { kalkis: false, tunel: false, inis: false });
      S0 = G.world.w.set; const M = S0.N, vr0 = V(M.varis.x, 0, M.varis.z), gc = M.gecit ? V(M.gecit.x, 0, M.gecit.z) : ek(vr0, 0, 0, -9), kz = M.kapi.z;
      S0.kapi?.kapat?.(); S0.akim?.(1); S0.gecit?.(1); yield* cadiGerek(G, ['muhafiz', 'cadi_b', 'cadi_c', 'cadi_k'], 8); yield* kaleGerek(G);
      // ---- varış (sözsüz): Thor geçitten çıkar, geçit arkasında kapanır; köprü ve kale görünür
      s.music('m_kale'); h.pos.copy(ek(gc, 0, 0, 2.6)); h.yaw = 0; h.gr = true; h.show(false);
      s.shot({ p: [ek(vr0, 3.4, 1.3, 9), ek(vr0, 2.6, 1.5, 7)], l: [ek(gc, 0, 5), ek(vr0, 0, 1.6)], fov: [48, 44], d: 5.5, ap: 0 }); G.fade(0, 1);
      yield 1.2; if (!s.sk) { G.eng.G.uWhite.value.set(.7, 1, .85, .6); fx.burst(ek(gc, 0, 2, 2.6), 3, YES, .5, 1); G.audio.play('vanish', gc, 1); G.cam.shake(.3); } h.show(true);
      yield* yuruT(G, vr0, 1.6, dt => { S0.gecit?.(cl((h.pos.z - gc.z - 2.6) / -6 + 1, 0, 1)); }); S0.gecit?.(0);
      h.bak = V(0, 12, kz);
      s.shot({ p: [ek(vr0, 4.5, 2.4, 6), ek(vr0, 9, 17, 14)], l: [V(0, 5, vr0.z + 60), V(0, 16, kz)], fov: [50, 56], d: 5.5, ap: 0 }); yield 4.6;
      s.shot({ p: k2 => V(S(k2 * 3.2) * 3.2, 8 + 5 * k2, mix(vr0.z + 26, kz - 46, k2)), l: k2 => V(0, 7 + 11 * k2, mix(vr0.z + 62, kz + 6, k2)), fov: [56, 50], d: 7.5, ap: 0, hand: .4 }); yield 6.6;
      s.shot({ p: [ek(vr0, 1.4, 1.6, 2.5), ek(vr0, 1.2, 1.62, 2.1)], l: yuk(vr0, 1.7), fov: [34, 31], d: 3, ease: 'lin', ap: .6 }); h.duygu = 'azim'; h.tutK = 'hazir'; yield 2.2;   // kamera Thor'un solunda: sağ omzun önündeki çekiç yüzü örtmez
      h.bak = null; h.duygu = null; h.tutK = null; s.cut(false, .9); s.as(1);
    } else {
      // yeniden deneme: doğrudan köprüye
      yield* bifrost(G, s, 'kale', { kalkis: false, tunel: false, inis: false }); S0 = G.world.w.set; S0.kapi?.kapat?.(); S0.akim?.(1); S0.gecit?.(0); s.music('m_kale');
      { const M = S0.N, p = a < 2 ? M.varis : a < 5 ? M.nobet[a - 2] : ek(M.kapi, 0, 0, -10); h.pos.set(p.x, 0, p.z); h.yaw = G.cam.yaw = 0; }
      yield* cadiGerek(G, ['muhafiz', 'cadi_b', 'cadi_c', 'cadi_k'], 8); yield* kaleGerek(G);
    }
    // ================================================================= KÖPRÜ
    S0 = G.world.w.set; const N = S0.N, NB = N.nobet, KP = V(N.kapi.x, 0, N.kapi.z), DH = N.dehliz ? V(N.dehliz.x, 0, N.dehliz.z) : ek(KP, 0, 0, 20), BC = ek(KP, 0, 0, -8);
    kesifKoy(G, 'harita_3', ek(N.varis, 4.5, 0, 9)); kesifKoy(G, 'deney_3', N.kesif?.[0] || ek(NB[0], -9, 0, 6)); kesifKoy(G, 'aile_3', N.kesif?.[1] || ek(NB[2], 9, 0, 7));
    // ---- 1) köprüyü geç: üç nöbet yeri, her biri bir öncekinden çetin
    // her nöbet yerinde iki dalga: nöbetçiler, sonra kaleden gelen takviye
    // kalenin kendi birlikleri (Kale Şövalyesi, Rün Gözcüsü, Gölge Suikastçı) çoğunlukta; Sentineller azınlıkta. Üçüncü yerde Köprü Bekçisi
    const NOBET = [
      { D: [['sovalye', 'muhafiz', 'muhafiz', 'sovalye', 'rungoz', 'muhafiz', 'rungoz'], ['gargoyl', 'gargoyl', 'siper', 'sovalye', 'rungoz', 'sovalye', 'kuz', 'kuz']], o: { max: 5.5, tok: 3, hp: 1.7, hpC: 1.4, hpK: 1.4, dmK: 1.25, kd: .85, dm: 1.2, ad: 'Kale Nöbetçisi' } },
      { D: [['golge', 'cadi_b', 'golge', 'sovalye', 'muhafiz', 'muhafiz', 'rungoz', 'golge', 'gargoyl'], ['bicer', 'golge', 'cadi_k', 'sovalye', 'sovalye', 'rungoz', 'golge', 'gargoyl', 'cadi_c', 'golge']], o: { max: 6.5, tok: 4, hp: 1.8, hpC: 1.6, hpK: 1.7, dmK: 1.45, kd: .8, dm: 1.25, ad: 'Kale Nöbetçisi', yazi: 'Gölgeler ve cadılar' } },
      { D: [['tac', 'gargoyl', 'sovalye', 'golge', 'rungoz', 'gargoyl', 'rungoz', 'golge', 'sovalye'], ['bekci', 'rungoz', 'golge', 'gargoyl', 'sovalye', 'golge', 'rungoz', 'muhafiz', 'muhafiz']], o: { max: 7.5, tok: 5, hp: 1.9, hpC: 1.8, hpK: 2.0, dmK: 1.6, kd: .75, dm: 1.3, ad: 'Seçkin Nöbetçi', yazi: 'Seçkin nöbetçiler' } }];
    for (let i = Math.max(0, a - 1); i < 3; i++) {
      H.ac(0); H.say(`Nöbet yeri ${i} / 3`);
      yield* bekle(G, s, bolgede(G, NB[i], 22), { isaret: NB[i], r: 4 });
      if (!s.sk) { G.audio.play('horn', NB[i], .8); for (const q of [6, 11]) fx.ring(V(NB[i].x, .06, NB[i].z), q, YES, 1); }
      for (let j = 0; j < NOBET[i].D.length; j++) { if (j && !s.sk) { G.audio.play('horn', NB[i], .6); G.ui.toast('Takviye geliyor', 2.2); for (const q of [6, 11]) fx.ring(V(NB[i].x, .06, NB[i].z), q, KOR, 1); } yield* dalga(G, s, H, NB[i], 16.5, NOBET[i].D[j], NOBET[i].o); }
      s.music('m_kale'); H.say(`Nöbet yeri ${i + 1} / 3`); h.heal(30); G.drop(ek(NB[i], 0, 1.5, 0), 5); s.as(i + 2);
    }
    H.tamam(0);
    // ---- 2) kapı muhafızları: Kale Muhafızı
    if (a < 5) {
      H.ac(1); yield* bekle(G, s, () => h.pos.z > KP.z - 27 && Math.abs(h.pos.x) < 20, { isaret: BC, r: 4 });
      // muhafız kapının önüne iner (sözsüz)
      s.again = false; s.cut(true); temizle(G); { const p = ek(KP, 0, 0, -25); h.pos.copy(p); h.yaw = 0; h.gr = true; h.bak = ek(KP, 0, 9, 2); h.tutK = 'hazir'; }
      s.shot({ p: [ek(h.pos, 2.4, .8, -4.2), ek(h.pos, 1.7, 1.0, -2.8)], l: [ek(KP, 0, 7, 4), ek(KP, 0, 15, 4)], fov: [52, 58], d: 4, ap: 0 }); s.music('m_boss');
      yield 1.5;
      const boss = ozelDusman(G, 'kaleMuhafizi', KP.x, KP.z - 4, { hp: 2.8, d: { cd: 1.15, dmg: 1.5 } }); adla(boss, 'Kale Muhafızı'); if (!s.sk) G.audio.play('horn', KP, 1);
      yield 1.6;
      s.shot({ p: [ek(KP, -6, 1.1, -13), ek(KP, -4.6, .9, -11.4)], l: () => boss.aim?.(V()) || ek(KP, 0, 6, -4), fov: [42, 37], d: 2.6, ease: 'lin', ap: 0, hand: 1.3 }); if (!s.sk) G.cam.shake(.4);
      yield 2.2; h.bak = null; h.tutK = null; s.cut(false, .7);
      // dövüş: canı azaldıkça kapıdan cadı muhafızları ve seçkin nöbetçiler çıkar
      G.ui.boss(boss); G.lock = boss; G.lk = true; G.maxTok = 4; const b = tekli(), ekle = L => { for (const k of L) sur(G, BC, 13, k, { hp: 1.5, hpC: 1.5, hpK: 1.7, dmK: 1.5, r0: 3, kd: .8, dm: 1.25, ad: 'Seçkin Nöbetçi' }); }; let t = 0, son = -1;
      yield dt => { t += dt; topla(G, BC, 13); b('a', boss.hp < boss.maxHp * .75, () => ekle(['golge', 'golge', 'rungoz', 'gargoyl'])); b('b', boss.hp < boss.maxHp * .5, () => ekle(['sovalye', 'sovalye', 'rungoz', 'kuz', 'kuz'])); b('c', boss.hp < boss.maxHp * .25, () => ekle(['golge', 'gargoyl', 'cadi_c', 'muhafiz', 'muhafiz', 'rungoz']));
        if (!boss.dead && !boss.free && G.ui.bs !== boss) G.ui.boss(boss); const n = canli(G).length; if (n !== son) { son = n; H.say(n > 1 ? `Kale Muhafızı ve ${n - 1} nöbetçi` : n ? 'Kale Muhafızı' : ''); }
        if (t > 420) for (const e of canli(G)) { e.floor = 0; e.die ? e.die() : e.kill?.(); }
        return (boss.dead || boss.free) && !canli(G).length; };
      G.ui.boss(null); G.lock = null; s.music('m_kale'); h.heal(60); H.tamam(1); yield 1.2; s.as(5);
    } else H.ac(1).tamam(1);
    // ---- 3) kapılar açılır; taht salonunun kapısı
    H.ac(2);
    if (!S0.kapi?.acik) {
      yield* bekle(G, s, bolgede(G, KP, 4.5), { isaret: KP, r: 3 });
      s.again = false; s.cut(true); temizle(G); h.pos.copy(KP); h.yaw = 0; h.gr = true; h.bak = ek(KP, 0, 10, 6);
      s.shot({ p: [ek(KP, -3.2, .7, -7.6), ek(KP, -2.4, .9, -6)], l: [ek(KP, 0, 3.2, 6), ek(KP, 0, 7.6, 6)], fov: [58, 62], d: 5, ap: 0 });
      yield 1.1; h.cc = 'win'; h.go('cine'); h.cc = 'win'; h.bak = null; yield .9;
      if (!s.sk) { const m = h.maceTip(), q = ek(KP, 0, 9, 6); fx.bolt(V(m.x, 64, m.z), m, { w: .1, k: 9, seg: 48, jag: .13, life: .4, br: 3 }); fx.bolt(m, q, { w: .12, k: 10, seg: 48, jag: .1, life: .55, br: 4 }); fx.burst(q, 5, [.5, 1.1, 2.5], .6, 1); fx.sparks(q, 60, 16); fx.light(q, [.42, .68, 1], 900, .6, 60); G.audio.play('thunder', q, 1); G.audio.play('boomBig', q, .8); G.cam.shake(.9); }
      S0.kapi?.ac?.(); yield 1.5; h.cc = 'look'; h.go('cine'); h.cc = 'look'; if (!s.sk) G.audio.play('rumble', null, 1);
      s.shot({ p: [ek(KP, 10, 25, -17), ek(KP, 6.5, 20, -10)], l: ek(KP, 0, 6, 6), fov: [50, 46], d: 5, ease: 'lin', ap: 0, hand: 1.4 }); yield 4;
      h.bak = ek(KP, 0, 11, 6); h.duygu = 'azim'; s.shot({ p: [ek(KP, 1.3, 1.25, 4.4), ek(KP, 1.0, 1.45, 3.5)], l: yuk(KP, 1.62), fov: [40, 36], d: 5, ease: 'lin', ap: .35 }); yield 4.4; h.bak = null; h.duygu = null;
      S0.kapi?.ac?.(true); s.cut(false, .8);
    }
    yield* bekle(G, s, () => h.pos.z > DH.z - 3 && Math.abs(h.pos.x - DH.x) < 9 && h.pos.y < 3, { isaret: DH, r: 3 });
    // ---- taht salonunun kapısında (sözsüz)
    // dehlizin dibindeki ışık (taht salonunun kapısı) DH'nin 10,5 m ötesinde, hemen ardı duvar: Thor ışığın 4 m önünde durur, kamera hep ışığın bu yanında kalır
    H.tamam(2); s.again = false; s.cut(true); temizle(G); const TK = ek(DH, 0, 0, 6.5), IK = ek(DH, 0, 0, 10.5);
    h.pos.copy(DH); h.yaw = 0; h.gr = true; h.bak = ek(IK, 0, 5); G.expT = .6;   // kapının ışığı görüntüyü yakmasın
    s.shot({ p: [ek(DH, 2.2, 1.0, -5), ek(DH, 1.6, 1.3, -1)], l: [ek(IK, 0, 4), ek(IK, 0, 5.5)], fov: [50, 46], d: 5.5, ease: 'lin', ap: 0 });
    yield* yuruT(G, TK, 1.5); h.duygu = 'azim'; h.tutK = 'hazir';
    if (!s.sk) fx.light(ek(TK, .5, 2.3, 2.9), [.9, 1, 1.1], 150, 9, 12);   // ışık Thor'un yüzüne vurur
    s.shot({ p: [ek(TK, 1.2, 1.6, 2.3), ek(TK, 1.0, 1.62, 1.9)], l: yuk(TK, 1.7), fov: [34, 30], d: 3.4, ease: 'lin', ap: .6 }); yield 1.4; h.bak = h.maceTip(); yield 1.2; h.bak = ek(IK, 0, 4); yield 1;
    s.shot({ p: [ek(TK, 2.4, .8, -6), ek(TK, 1.7, 1.0, -4.4)], l: [ek(IK, 0, 2.4), ek(IK, 0, 3.2)], fov: [44, 38], d: 3.2, ap: .1 });
    yield 2; if (!s.sk) { G.eng.G.uWhite.value.set(.9, 1, .95, 1.1); G.audio.play('rise', null, .8); } G.fade(1, 1.4); yield 1.1;
    G.fd = 1; G.expT = 1; h.bak = null; h.duygu = null; h.tutK = null;
    yield* gTamam(G, s, 'g09');
    s.cut(false, 0); G.fd = 1; G.fade(1, 9);
  } finally {
    if (hall) hall.tick = null; E?.ayin?.(0); S0?.gecit?.(0); h.cineF = null; h.wind = null; G.ui.boss(null);
    telef(G); G.allies.clear();
  }
}
