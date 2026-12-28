// Yönlendirme ve okunurluk. Arayüz (ui.js) her karede tik() çağırır.
//  - düşman işaretleri (#mrk): görev hedefi olan düşmanın başında altın elmas, ötekilerde küçük kızıl ok; yakındaki ya da hasar almış düşmanda can çubuğu; sersemlemişte yıldız
//  - kilit halkası (#ret): can yayı + ad; kilit yokken vuruşun gideceği düşmanda ince köşeler
//  - görev noktası (G.goal): dünyada ışık sütunu, ekranda uzaklık yazan altın elmas; ekran dışındaysa kenarda yön oku. Yan görev: içi boş elmas. Düşman: kızıl ok
//  - hedef sayacı: dövüş hedefinde "Kalan: 3" (dalga) ya da "Düşman: 3"; hedef değişince panel yanıp söner; 28 sn ilerleme yoksa işaretler kendini gösterir
//  - düşmanların kenar ışığı ve vuruş parlaması (malzeme düzeyi, model aynı): cadılar mor, muhafızlar gül kurusu, Sentineller kızıl; karanlık haritada daha güçlü
// DOM öğeleri kurulurken bir kez yaratılır (havuz); her karede yalnız görünenlerin konumu yazılır. Ara sahnede (G.cine) ve çarpışmada (G.clash) hepsi gizlenir.
import * as T from 'three'; import { isikMat } from './kit.js';
const $ = s => document.querySelector(s), cl = (v, a, b) => Math.max(a, Math.min(b, v)), el = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstChild; };
// haritanın karanlığı (0 aydınlık … 1 karanlık): kenar ışığı ve dolgu buna göre artar
const KARA = { fabrika: 1, kale: .95, taht: .9, golge: .85, goz: .7, lab: .6, sehir: .6, rasat: .55, krater: .5, sehir617: .4 };
// türün kenar ışığı: cadılar mor, muhafızları gül kurusu (gözlerinin rengi), Sentineller kızıl
export const VURGU = { muhafiz: [1.2, .34, .50], cadi_b: [.80, .40, 1.9], cadi_k: [.62, .46, 1.9], cadi_c: [1.05, .42, 1.7] }, SENT = [1.0, .15, .07];
// mesajda kendi sayımı olan görev yazısına "Kalan" eklenmez
const SAYAC = /Kalan|Etkisiz|Yıkılan|öbetçi|uhafız|Sentinel:|Kuzgun:|Düşman/;
const sinif = e => e.dost ? 4 : e.boss ? 3 : e.d && e.d.sp ? 1 : e.type === 'kuzgun' ? 2 : 0;   // 0 görev nesnesi (mühür, düğüm, kilit), 1 asker, 2 kuzgun, 3 boss, 4 korunan nesne
export class Yon {
  constructor(G, ui) {
    this.G = G; this.ui = ui; this.t = 0; this.v = new T.Vector3(); this.kln = ''; this.hk = ''; this.ik = ''; this.bos = 0; this.dr = false; this.drN = 0; this.eny = 0; this.sec = null; this.sT = 0; this.sk = 0; this.kr = .35; this.kid = null;
    const rt = $('#ret'); rt.innerHTML = '<svg viewBox="-32 -32 64 64"><circle class="rz" r="22"/><circle class="rc" r="22" pathLength="100" transform="rotate(-90)"/><path class="rk" d="M-30-13v-17h17M13-30h17v17M30 13v17H13M-13 30h-17V13"/></svg><b></b>';
    this.rt = { e: rt, c: rt.querySelector('.rc'), b: rt.lastChild, q: -1, ad: null, cls: null, on: false };
    const mr = document.createElement('div'); mr.id = 'mrk'; $('#hud').insertBefore(mr, $('#nums'));
    this.mk = [...Array(14)].map(() => { const d = el('<div><i></i><s><u></u></s></div>'); mr.append(d); return { d, u: d.lastChild.firstChild, e: null, cls: '', q: -1, on: false, kare: -1 }; });
    this.ad = [...Array(40)].map(() => ({ e: null, x: 0, y: 0, d: 0, p: 0, f: 0 })); this.an = 0; this.kare = 0;
    this.ok = [...Array(10)].map(() => { const i = el('<i><b></b><em></em></i>'); $('#inds').append(i); return { i, b: i.firstChild, em: i.lastChild, cls: null, yz: null, on: false }; });
    this.oa = [...Array(24)].map(() => ({ e: null, d: 0 })); this.hdf = $('#hdf');
  }
  // hedef panelindeki ilerleme satırı: görevin kendi yazısı + (varsa) kalan düşman
  say(t) { const k = this.kln; return !k || SAYAC.test(t || '') ? t || '' : t ? `${t} · ${k}` : k; }
  parla(c, ms) { const e = this.hdf; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); clearTimeout(this.pT); this.pT = setTimeout(() => e.classList.remove(c), ms); }
  // işaretin duracağı yer: başın üstü
  tepe(e, v) { if (e.taban) return v.set(e.pos.x, e.taban.y + e.boy + .45, e.pos.z); if (e.ag2 !== undefined) return v.set(e.pos.x, e.pos.y + (e.hy || 0) + (e.st === 'yer' || e.st === 'dead' ? .9 : 1.95) * (e.s || 1), e.pos.z); e.aim(v); v.y += e.d && e.d.sp ? 1.45 * (e.s || 1) : (e.rad || .6) + .35; return v; }
  // görev noktasının ışık sütunu: tek ağ, G.goal neredeyse orada. Oyun dışında ve ara sahnede kendini söndürür
  sutun() {
    const G = this.G; if (this.su || !G.eng) return this.su; const m = isikMat(G, 'float n=gn(vec2(vU.x*5.,vU.y*26.-uTime*1.7)),c=pow(vF,2.4);gl_FragColor=vec4(uC*(.04+c*(.42+.75*n*n))*smoothstep(1.,.0,vU.y)*smoothstep(0.,.02,vU.y)*uK,1.);', 'uniform vec3 uC;');
    m.uniforms.uC = { value: new T.Vector3(2.2, 1.34, .42) }; const x = new T.Mesh(new T.CylinderGeometry(.2, .5, 1, 24, 1, true).translate(0, .5, 0), m); x.frustumCulled = false; x.renderOrder = 4; x.visible = false;
    x.onBeforeRender = () => { m.uniforms.uK.value = G.state === 'play' && G.goal && !G.cine && !G.clash ? this.sk : 0; }; G.eng.fx.add(x); return this.su = x;
  }
  // düşmanın kenar ışığı, dolgusu ve vuruş parlaması. k: haritanın karanlığı, sec: nişandaki düşman
  boya(e, k, sec) {
    const u = e.mat && e.mat.userData.u; if (!u || !u.uRimC) return; const cp = this.G.eng.cam.position, uz = cl(.45 + Math.hypot(e.pos.x - cp.x, e.pos.z - cp.z) / 20, .6, 1.7);   // kenar ışığı uzakta güçlü (silüet seçilsin), yakında hafif (gövdeyi boyamasın)
    if (e.ag2 !== undefined) { if (e.boss || e.cevrik) return; /* kız kardeşler ve lider kendi görünüşünü yönetir; çevrilmiş olan yeşildir */
      const c = VURGU[e.type] || VURGU.muhafiz, a = (.13 + .29 * k) * uz * (sec ? 1.4 : 1) * (e.st === 'stun' ? 1.2 + .4 * Math.sin(this.t * 10) : 1), f = 1 + .7 * k, hf = Math.min(1, e.hitF || 0) * .62, w = e.wm && e.wm.userData.u;
      u.uRimC.value.set(c[0] * a, c[1] * a, c[2] * a); u.uFill.value.set(.27 * f, .30 * f, .34 * f); u.uHit.value.set(1.35, 1.1, .85, hf); if (w) { w.uRimC.value.set(c[0] * a, c[1] * a, c[2] * a); w.uFill.value.set(.27 * f, .30 * f, .34 * f); w.uHit.value.set(1.35, 1.1, .85, hf); }
    } else if (e.rk0 && e.d && e.d.sp) { const a = (.12 + .40 * k) * uz * (sec ? 1.4 : 1), f = .15 * (1 + .8 * k); u.uRimC.value.set(.05 + SENT[0] * a, .08 + SENT[1] * a, .10 + SENT[2] * a); u.uFill.value.set(f, f, f); }
    else if (e.type === 'kuzgun') { const a = .25 + .75 * k; u.uRimC.value.set(.05 + .9 * a, .08 + .16 * a, .10 + .06 * a); }
  }
  tik(dt) {
    const G = this.G, ui = this.ui, h = G.hero, W = innerWidth, H = innerHeight, v = this.v, hd = G.hdf && G.hdf.acik ? G.hdf : null, gizli = !!(G.cine || G.clash || G.over || h.st === 'dead'); this.t += dt; this.kare++;
    { const id = G.world && G.world.def && G.world.def.id; if (id !== this.kid) { this.kid = id; this.kr = KARA[id] ?? .3; } }
    // ---- sayım: yaşayan düşman, açık görev nesnesi (mühür, düğüm, çekirdek), boss
    let n = 0, nesne = 0, nhp = 0, boss = ui.bs && !ui.bs.dead && !ui.bs.dost ? 1 : 0;
    for (const e of G.foes) { if (e.dead || e.free) continue; const s = sinif(e); if (s === 1 || s === 2) n++; else if (s === 3) boss = 1; else if (s === 0 && !e.untouch) { nesne++; nhp += e.hp; } }
    const taze = G.time - (G.kalanT ?? -9) < .5 && G.kalanD > 0, hk = !nesne && (taze || !!hd && !G.goal);   // hk: sahadaki düşmanlar görevin hedefi (açık bir görev nesnesi varsa hedef odur)
    const kal = taze ? G.kalanD : n, yz = hd && !gizli && hk && !boss && kal > 0 ? (taze ? 'Kalan: ' : 'Düşman: ') + kal : '';
    if (yz !== this.kln) { this.kln = yz; if (ui.hd) ui.hedef(ui.hd); }
    // ---- hedef değişince panel yanıp söner; ilerleme durunca (28 sn) işaretler kendini gösterir
    const key = hd ? hd.id + hd.i : '', g = gizli ? null : G.goal, du = g ? Math.hypot(g.x - h.pos.x, g.z - h.pos.z) : 0;
    if (key !== this.hk) { this.hk = key; if (key) this.parla('yn', 1800); }
    const ik = key + '|' + (hd ? hd.yazi : '') + '|' + kal + '|' + (g ? 1 : 0) + '|' + (nesne ? Math.round(nhp / 40) : hk || boss ? Math.floor((G.stat ? G.stat.dealt : 0) / 160) : ''); let iler = ik !== this.ik; this.ik = ik;
    if (g) { if (this.gx === undefined || Math.hypot(g.x - this.gx, g.z - this.gz) > 6) { this.gx = g.x; this.gz = g.z; this.eny = du; iler = true; } else if (du < this.eny - 4) { this.eny = du; iler = true; } } else this.gx = undefined;
    if (iler || gizli || !(g || nesne || boss || hk && kal > 0)) this.bos = 0; else this.bos += dt; const durt = this.bos > 28;
    if (durt !== this.dr) { this.dr = durt; this.drN = 0; this.hdf.classList.toggle('dk', durt); } if (durt && this.bos - 28 >= this.drN * 22) { this.drN++; if (ui.hd) ui.hedef(ui.hd, 6); this.parla('yn', 1800); }
    // ---- nişan: kilit varsa o, yoksa vuruşun gideceği düşman (sık sık yeniden seçilir)
    if ((this.sT -= dt) < 0) { this.sT = .12; this.sec = !gizli && (n || nesne || boss) ? h.target(10) : null; } let sec = this.sec; if (sec && (sec.dead || sec.free || sec.untouch)) sec = this.sec = null; const kil = G.lock && !G.lock.dead ? G.lock : null; if (kil) sec = kil; else if (h.aiming) sec = null;
    // ---- düşman işaretleri: adaylar toplanır, en önemlileri havuzdaki öğelere dağıtılır
    let an = 0; const A = this.ad, kr = this.kr, now = G.time, cp = G.eng.cam.position;
    for (const e of G.foes) {
      if (e.dead || e.free) continue; this.boya(e, kr, e === sec);
      if (e.hp < (e.yh ?? e.hp) - .01) e.yt = now; else if (e.hp > (e.yh ?? e.hp)) e.yt = -9; e.yh = e.hp;   // can azaldı: çubuk bir süre görünür
      const s = sinif(e); if (gizli || s === 4 || s === 3 && (e === ui.bs || e.ag2 !== undefined || e.kopya) || e.untouch || e.cevrik || e.t < 0 || an >= A.length) continue;   // çubuğu yukarıda olan boss, cadı boss'ları (sahteleri ele vermesin), inmekte olan ve çevrilmiş düşman işaretlenmez
      const d = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z), son = now - (e.yt ?? -9) < 3.5, hed = s === 0 || s === 3 || hk; if (!(hed || d < 36 || son || e === sec)) continue;
      if (this.tepe(e, v).distanceToSquared(cp) < 7) continue; /* kameranın dibinde model silinir: işaret boşta kalmasın */ ui.proj(v, v); if (v.z > 1 || Math.abs(v.x) > 1.04 || v.y > 1.12 || v.y < -1.04) continue;
      const a = A[an++]; a.e = e; a.x = (v.x * .5 + .5) * W; a.y = (.5 - v.y * .5) * H; a.d = d; a.f = (hed ? 1 : 0) | (son ? 2 : 0) | (e === sec ? 4 : 0) | (e === kil ? 8 : 0) | (s === 2 ? 16 : 0); a.p = d - (e === sec ? 900 : 0) - (son ? 300 : 0) - (e.st === 'stun' ? 150 : 0);
    }
    const M = this.mk, K = this.kare; if (an > M.length) { const B = A.slice(0, an).sort((p, q) => p.p - q.p); for (let i = 0; i < an; i++) A[i] = B[i]; an = M.length; }   // kalabalıkta en önemli on dördü
    for (let i = 0; i < an; i++) { const a = A[i], j = a.e.ys; if (j >= 0 && M[j].e === a.e) M[j].kare = K; else a.e.ys = -1; }
    for (let i = 0, j = 0; i < an; i++) { const a = A[i]; if (a.e.ys >= 0) continue; while (j < M.length && M[j].kare === K) j++; if (j >= M.length) break; M[j].e = a.e; M[j].kare = K; a.e.ys = j; }
    for (let i = 0; i < an; i++) {
      const a = A[i], e = a.e, m = M[e.ys]; if (!m || m.e !== e) continue; const f = a.f, sr = e.st === 'stun', can = e.hp / e.maxHp, cb = !(f & 16 && !(f & 2)) && e !== ui.bs && (f & 2 || f & 12 && a.d < 16 || a.d < 13 && can < .995 || sr);
      const c = (f & 1 ? 'h' : 'd') + (sr ? ' sr' : '') + (cb ? ' c' : '') + (f & 8 ? ' k' : '') + (durt && f & 1 ? ' dk' : '') + (now - (e.yt ?? -9) < .14 ? ' v' : '') + (can < .34 ? ' lo' : ''); if (c !== m.cls) m.d.className = m.cls = c;
      const q = Math.round(cl(can, 0, 1) * 50); if (q !== m.q) { m.q = q; m.u.style.transform = `scaleX(${q / 50})`; }
      m.d.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px) scale(${cl(1.12 - a.d / 60, .62, 1).toFixed(2)})`; const o = f & 6 ? 1 : cl(1.3 - a.d / 80, .5, 1); if (o !== m.o) m.d.style.opacity = m.o = o; m.on = true;
    }
    for (const m of M) if (m.on && m.kare !== K) { m.on = false; m.o = 0; m.d.style.opacity = 0; m.e = null; }
    // ---- kilit halkası
    { const r = this.rt; let on = false; if (sec && !gizli) { sec.aim(v); const d = v.distanceTo(G.eng.cam.position); ui.proj(v, v); if (v.z < 1) { on = true; const can = cl(sec.hp / sec.maxHp, 0, 1), c = kil ? can < .3 ? 'lo' : '' : 'y', q = Math.round(can * 100), ad = kil && sec !== ui.bs ? sec.name || '' : '';
        if (c !== r.cls) r.e.className = r.cls = c; if (q !== r.q) { r.q = q; r.c.style.strokeDasharray = `${q} 200`; } if (ad !== r.ad) r.b.textContent = r.ad = ad;
        const k = Math.round(cl(9 / d, .6, 1.2) * Math.sqrt(cl(sec.size || 1, 1, 2.6)) * 20) / 20; if (k !== r.k) r.e.style.setProperty('--s', r.k = k); r.e.style.transform = `translate(${((v.x * .5 + .5) * W).toFixed(1)}px,${((.5 - v.y * .5) * H).toFixed(1)}px)`; } }
      if (on !== r.on) { r.on = on; r.e.style.opacity = on ? 1 : 0; } }
    // ---- görev noktası: ışık sütunu
    { const s = this.sutun(); if (s) { const on = !!g && !(g.y > 9); if (on) { const b = 1 + du * .016; s.position.set(g.x, 0, g.z); s.scale.set(b, 44 + du * .12, b); this.sk = cl((du - 3.5) / 8, 0, 1) * (durt ? 1.0 + .4 * Math.sin(this.t * 5) : .62); } if (s.visible !== on) s.visible = on; } }
    // ---- ekrandaki ve kenardaki oklar: 0 görev noktası, 1 yan görev, sonrası ekran dışındaki düşmanlar (yakından uzağa)
    const O = this.ok; this.nokta(O[0], g, 'g', du, durt, W, H); const ym = gizli ? null : G.yanM; this.nokta(O[1], ym, 'y', ym ? Math.hypot(ym.x - h.pos.x, ym.z - h.pos.z) : 0, false, W, H);
    let oi = 2, on = 0; const Q = this.oa;
    if (!gizli) for (const e of G.foes) { if (e.dead || e.free || e.cevrik || e.t < 0 || on >= Q.length) continue; const s = sinif(e); if (s === 4 ? now - (e.sonVur ?? -9) > 4 : s === 0 && e.untouch) continue; const q = Q[on++]; q.e = e; q.d = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) + (s === 2 ? 30 : 0); }
    for (let i = 1; i < on; i++) { const q = Q[i]; let j = i - 1; for (; j >= 0 && Q[j].d > q.d; j--) Q[j + 1] = Q[j]; Q[j + 1] = q; }
    for (let i = 0; i < on && oi < O.length; i++) {
      const e = Q[i].e, p = ui.proj(e.aim(v), v), b = p.z > 1; let x = b ? -p.x : p.x, y = b ? -p.y : p.y; if (!b && Math.abs(x) < .96 && Math.abs(y) < .94) continue; if (b) y = -Math.abs(y) - .2;
      const m = Math.max(Math.abs(x) / .92, Math.abs(y) / .86); x /= m; y /= m; const [X, Y] = ui.bosa((x * .5 + .5) * W, (.5 - y * .5) * H, W, H), s = sinif(e), o = O[oi++];
      const c = (s === 4 ? 'ds' : s === 0 ? 'hn' : e.st === 'atk' ? 'a' + (e.isT || 's') : '') + (durt && (s === 0 || hk) ? ' dk' : ''); if (c !== o.cls) o.i.className = o.cls = c; if (o.yz !== '') o.em.textContent = o.yz = '';
      o.i.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; o.b.style.transform = `rotate(${Math.atan2(x * W, y * H).toFixed(2)}rad)`; const op = e.flyer && s === 2 ? .5 : .95; if (op !== o.o) o.i.style.opacity = o.o = op; o.on = true;
    }
    for (; oi < O.length; oi++) { const o = O[oi]; if (o.on) { o.on = false; o.o = 0; o.i.style.opacity = 0; } }
  }
  // görev noktası / yan görev ışığı: ekrandaysa yerinde elmas + uzaklık, değilse kenarda yön oku + uzaklık
  nokta(o, g, c, du, durt, W, H) {
    if (!g) { if (o.on) { o.on = false; o.o = 0; o.i.style.opacity = 0; } return; } const ui = this.ui, v = this.v; if (!o.on || Math.hypot(g.x - o.gx, g.z - o.gz) > 6) o.t0 = this.t; o.gx = g.x; o.gz = g.z; /* yeni nokta: kısa bir çınlama */ v.set(g.x, Math.max(1.5, g.y || 0) + (c === 'g' ? 1.6 : 2.2), g.z); const p = ui.proj(v, v), b = p.z > 1; let x = b ? -p.x : p.x, y = b ? -p.y : p.y;
    const m = Math.max(Math.abs(x) / .92, Math.abs(y) / .86), dis = m > 1 || b; if (dis) { x /= m; y /= m; } let X = (x * .5 + .5) * W, Y = (.5 - y * .5) * H; if (dis) [X, Y] = ui.bosa(X, Y, W, H);
    const k = c + (dis ? '' : ' on') + (durt ? ' dk' : this.t - o.t0 < 2.5 ? ' pg' : ''); if (k !== o.cls) o.i.className = o.cls = k; const yz = du >= 4 ? Math.round(du) + ' m' : ''; if (yz !== o.yz) o.em.textContent = o.yz = yz;
    o.i.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; if (dis) o.b.style.transform = `rotate(${Math.atan2(x * W, y * H).toFixed(2)}rad)`; const op = dis ? 1 : cl((du - 3) / 5, 0, 1); if (op !== o.o) o.i.style.opacity = o.o = op; o.on = true;
  }
}
