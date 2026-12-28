// Görevlerin ortak takımı (çatı): görev başı ve sonu, hedef paneli, bekleme, yol arkadaşı, bağlantı sesleri, yan görev ışıkları,
// söz havuzu, kayıt görüntüsü, Bifröst yolculuğu, temizlik. Görev dosyaları (g01…g10, gson, gyan) buradaki ve kit.js'teki işlevlerle yazılır.
// Belgesi (imzalar, örnekler, tuzaklar): notlar/CATI-API.md
import * as T from 'three';
import { V, S, C, R, vr, cl, N, PO, need, compile, Bifrost, isikMat, karart, sis } from './kit.js';
import { MAGE, LM } from './fx.js'; import { seidr } from './seidr.js'; import { SN, GOREV } from './senaryo.js'; import { HARITA } from './setler.js';
import { izYaz, xpVer } from './gelisim.js'; import { ABIL } from './powers.js'; import { kesifKoy, kesifTik, kesifSil } from './kesif.js'; import { lokiSavasKur } from './lokiSavas.js';
export { kesifKoy };
const ISR = [2.0, 1.45, .62] /* görev noktası: altın (ışık sütunu ve ekrandaki elmasla aynı; js/yon.js) */, YANC = [1.9, 1.2, .38], GV = V(), uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nokta = p => typeof p === 'function' ? p() : p;
const canli = G => G.foes.filter(e => !e.dead && !e.free && !e.cevrik && (e.d?.sp || e.boss));

// ================================================================= GÖREV BAŞI / SONU
// Her görevin ilk satırı. Görev kimliğini kurar, önceki görevden kalan çatı durumunu sıfırlar, dost modellerini bekler,
// baştan oynanıyorsa başlık kartını ("Görev 2 / Sessiz Midgard / Yok edilmiş Dünya") gösterir. Kalınan aşamayı (s.as()) döndürür.
// o: { kart: false (kartı sonra gKart ile göster), tanit: false (yeni güç duyurusunu s.tanit = true diyene dek beklet), bek: bekleme yazısı }
export function* gBasla(G, s, id, o = {}) {
  const a = s.as() || 0; G.gorev = id; G.kotuSon = false; G.crustYazi = null; uzak(G); kayitModu(G, false); G.hdf?.kapat(); G.goal = null; if (o.tanit === false) s.tanit = false;
  if (!G.A2) { const ic = s.inC, sk = s.sk; s.inC = s.sk = false; /* yükleme beklenirken basılan atla tuşu görevi yutmasın */ G.ui.toast(o.bek || 'Bifröst açılıyor', 5); yield* need(G, o.sure ?? 60); s.inC = ic; s.sk = sk; }
  if (!a && !s.again && o.kart !== false) gKart(G, s, id);
  return a;
}
export const gKart = (G, s, id) => { const g = GOREV[id]; if (!g || s.sk) return; G.ui.chapter(`Görev ${g.no}`, g.ad, g.konum); G.audio.play('gong', null, .6); };
// Görevin son satırı: "GÖREV TAMAMLANDI" yazısı (senaryoda varsa oradaki yazı), can dolar, deneyim, kayıt; çift numaralı görevlerde gök armağanı seçimi.
// o: { up: false (seçimi sonraya bırak, sonra yield* s.up()), xp, sure }
export function* gTamam(G, s, id, o = {}) {
  const g = GOREV[id] || {}, no = g.no || 0, yz = Object.values(g.yazi || {}).flat().find(t => /TAMAMLANDI/i.test(t)) || 'GÖREV TAMAMLANDI';
  G.hdf?.kapat(); G.goal = null; G.ui.obj(); G.ui.yan(); G.yanM = null;
  if (!s.sk) { G.ui.gorevTamam(yz, `Görev ${no} · ${g.ad}`); G.audio.sting('win'); }
  G.hero.heal(200); izYaz(G, `Görev tamamlandı: ${g.ad}`); xpVer(G, o.xp ?? 60 + no * 5); s.put();
  yield o.sure ?? 3.6;
  if (o.up ?? (no % 2 === 0 && no < 10)) yield* s.up();
}
// yeni gücü görev kendi anında tanıtır (gBasla'da tanit: false verildiyse): bildirim, ipucu, fırtına dolar
export const gucTanit = (G, s, k) => { const a = ABIL[k]; if (!a || s.sk) return; G.hero.ab[k] = true; G.ui.toast(a.n, 3.4); G.audio.sting('up'); G.hero.storm = 100; s.ipucu(a.h); };

// ================================================================= HEDEF PANELİ
// H = hedefler(G, s, 'g02')  → senaryodaki hedefler (GOREV[id].hedefler); L verilirse o liste (senaryoda hedefi olmayan görevler için).
// Sıra 0'dan başlar. H.ac(i): i geçerli hedef olur, öncekiler işaretlenir. H.say('2/5'): geçerli hedefin altındaki ilerleme yazısı.
// H.tamam(i = geçerli): işaretle (küçük canlandırma ve ses). H.kapat(): paneli gizle. Hepsi H döndürür; sahne atlanırken de durumu doğru bırakır.
export function hedefler(G, s, id, L) {
  const g = GOREV[id] || {}, H = { id, L: L || g.hedefler || [], i: -1, bitti: new Set(), yazi: '', acik: false,
    ciz(ac) { if (G.hdf === H) G.ui.hedef(H.acik ? { ust: g.no ? `Görev ${g.no}` : 'Görev', ad: g.ad || '', L: H.L, su: H.i, bitti: H.bitti, say: H.yazi } : null, ac); },
    ac(i, sn = 7) { if (!(i >= 0 && i < H.L.length)) return H; for (let j = 0; j < i; j++) H.bitti.add(j); const yeni = H.i !== i || !H.acik || G.hdf !== H; H.i = i; H.yazi = ''; H.acik = true; G.hdf = H; H.ciz(yeni ? sn : 0); return H; },
    say(t) { H.yazi = t == null ? '' : String(t); H.ciz(); return H; },
    tamam(i = H.i) { if (!(i >= 0 && i < H.L.length) || H.bitti.has(i)) return H; H.bitti.add(i); if (i === H.i) H.yazi = ''; H.ciz(4); if (G.hdf === H && H.acik && !s.sk) { G.ui.hedefTik(i); G.audio.play('ok', null, .9); G.audio.play('ready', null, .5); } return H; },
    kapat() { H.acik = false; if (G.hdf === H) { G.ui.hedef(null); G.hdf = null; } return H; } };
  return H;
}

// ================================================================= BEKLEME
// yield* bekle(G, s, kosul, { isaret, r, yan: ['y1'], ipucu })
// kosul: her karede çağrılan işlev (doğru dönünce biter) ya da saniye. isaret: hedef oku ve yerdeki halka (Vector3 ya da işlev).
// yan: bu bekleyişte açık olan yan görev ışıkları; oyuncu birine girerse o yan görevin üreteci burada çalışır, bitince bekleyiş sürer.
// ipucu: beklerken duran ipucu satırı. Keşif ışıkları ve yol arkadaşı zaten her karede yaşar (gTik).
export function* bekle(G, s, kosul, o = {}) {
  const f = typeof kosul === 'number' ? (n => { let t = 0; return dt => (t += dt) >= n; })(kosul) : kosul || (() => true), ip = o.ipucu; let z = 0, y = null;
  try {
    for (; ;) {
      if (ip && !s.sk && G.ui.ht !== ip) G.ui.hint(ip); y = null;
      yield dt => { const m = nokta(o.isaret); if (m) { G.goal = GV.set(m.x, m.y || 2, m.z); if ((z -= dt) < 0) { z = .9; G.fx.ring(V(m.x, .05, m.z), o.r || 2.6, ISR, 1.1); } } if (f(dt)) return true; y = yanGiren(G, o.yan); return !!y; };
      if (!y) break;
      if (ip && G.ui.ht === ip) G.ui.hint(); G.goal = null; yield* yanOyna(G, s, y);
    }
  } finally { if (o.isaret && G.goal === GV) G.goal = null; if (ip && G.ui.ht === ip) G.ui.hint(); yanGiren(G, null); }
}
// () => Thor p'nin r metre yakınında mı (yatay uzaklık). p: Vector3 ya da işlev
export const bolgede = (G, p, r = 3) => () => uz(G.hero.pos, nokta(p)) < r;

// ================================================================= YAN GÖREVLER
// gyan.js her yan görevi yanKaydet('y1', function* (G, s, Y) { … yanBitti(G, 'y1'); }) ile kaydeder. Y: ışığın kaydı (Y.p yeri).
// Ana görev yanKoy(G, s, 'y1', p) ile ışığı koyar ve bekle(…, { yan: ['y1'] }) ile açar. Bitmiş yan görevin ışığı konmaz (null döner).
const YANF = {};
export const yanKaydet = (id, f, yedek) => { if (yedek && YANF[id]) return; /* yer tutucu, görev dosyasının kendi yan görevini ezmesin */ YANF[id] = f; };
const isikKur = G => { if (!G.iskG) { const m = isikMat(G, 'float n=gn(vec2(vU.x*14.,vU.y*7.-uTime*1.5));gl_FragColor=vec4(uC*(.16+.9*n*n)*(.35+1.5*pow(max(1.-vF,0.),2.))*smoothstep(1.,.15,vU.y)*uK,1.);', 'uniform vec3 uC;'); m.uniforms.uC = { value: new T.Vector3(...YANC) }; G.iskG = { sut: new T.CylinderGeometry(.55, 1.0, 16, 28, 1, true).translate(0, 8, 0), el: new T.OctahedronGeometry(.3, 0), m }; } const g = new T.Group(); for (const q of [G.iskG.sut, G.iskG.el]) { const x = new T.Mesh(q, G.iskG.m); x.frustumCulled = false; x.renderOrder = 4; g.add(x); } g.visible = false; G.eng.fx.add(g); return g; };
export function yanKoy(G, s, id, p, o = {}) {
  if (!p || G.gel.yan[id] === 1 || !GOREV[id]) return null; yanKaldir(G, id);
  const b = { id, p: V(p.x, 0, p.z), r: o.r || 2.8, t: R() * 6, z: 0, etkin: false, cik: false, gizli: false, m: isikKur(G) }; (G.isk = G.isk || []).push(b); return b;
}
export function yanKaldir(G, id) { for (const b of G.isk || []) if (!id || b.id === id) { G.eng.fx.remove(b.m); b.sil = true; } G.isk = (G.isk || []).filter(b => !b.sil); }
// yan görev bitti: işaretlenir, ödül verilir, ışığı kalkar. yanBitti(G, 'y1') ya da yanBitti('y1'); o: { xp }
export function yanBitti(G, id, o = {}) {
  if (typeof G === 'string') { o = id || {}; id = G; G = window.__g; } if (G.gel.yan[id] === 1) return; const g = GOREV[id] || {}; G.gel.yan[id] = 1; yanKaldir(G, id);
  xpVer(G, o.xp ?? 90); G.hero.heal(40); izYaz(G, `Yan görev: ${g.ad}`); G.ui.toast(`Yan görev tamamlandı: ${g.ad}`, 3.2); G.audio.sting('up'); G.story.put();
}
// bekleyişteki açık ışıklar: yakınına gelince duyurulur, içine girilince (dövüş yokken) o ışık döner
function yanGiren(G, L) {
  const h = G.hero.pos; let en = null, giren = null;
  for (const b of G.isk || []) { b.etkin = !!L && L.includes(b.id) && !b.gizli; if (!b.etkin) continue; const d = uz(h, b.p); if (!en || d < uz(h, en.p)) en = b;
    if (d < 45 && !G.gel.yan[b.id]) { G.gel.yan[b.id] = 2; G.ui.toast(`Yan görev: ${GOREV[b.id].ad}`, 3); G.audio.play('ready', null, .6); }
    if (d > b.r + 2.5) b.cik = false; else if (d < b.r && h.y < 2.5 && !b.cik && !G.cine && !canli(G).some(e => uz(e.pos, h) < 35)) giren = b; }
  G.yanM = en ? en.p : null; if (en) G.ui.yan(`Yan görev: ${GOREV[en.id].ad}`, 'Altın ışığa gir'); else G.ui.yan(); return giren;
}
function* yanOyna(G, s, b) {
  const f = YANF[b.id]; G.yanM = null; G.ui.yan(); b.etkin = false; b.gizli = true; G.yanSu = b.id;
  try { if (f) yield* f(G, s, b); else yanBitti(G, b.id); } catch (e) { console.error('yan görev', b.id, e); if (s.inC) s.cut(false); } finally { G.yanSu = null; }
  if (!b.sil) { b.gizli = false; b.cik = true; /* yarım kaldı: ışık yerinde durur, çıkıp yeniden girince bir daha başlar */ }
}
function isikTik(G, dt) {
  const gor = !G.cine && G.state === 'play'; for (const b of G.isk || []) { const g = b.m; g.visible = gor && !b.gizli; if (!g.visible) continue; b.t += dt; b.z -= dt; const k = b.etkin ? 1 : .28; G.iskG.m.uniforms.uK.value = 1; g.position.copy(b.p); g.scale.set(1, k * .9 + .1, 1); g.children[1].position.set(0, 1.5 + S(b.t * 1.6) * .15, 0); g.children[1].rotation.y = b.t * 1.3;
    if (b.etkin && b.z < 0) { b.z = 1.1; G.fx.ring(V(b.p.x, .06, b.p.z), b.r, YANC, 1.2); } if (b.etkin && R() < .4) G.fx.p(3, b.p.x + vr(1.4), R() * 3, b.p.z + vr(1.4), 0, 1.6, 0, 1.4, .05, .01, 0, 0, YANC); }
}

// ================================================================= YOL ARKADAŞI
// L = yoldas(G, 'loki', x, z)  → oynanışta Thor'u izleyen dost (kit.js pesinden'in yanda yürüyen türevi; arkada kalsa kameranın arkasında kaybolurdu): yürür/koşar, 30 m geride kalınca yeşil ışıltıyla yanında belirir,
// düşman onu hedef almaz, dövüşte düşmana döner. Aynı kişi ikinci kez istenirse var olan döner (x, z verilmişse oraya taşınır).
// L.a oyuncu (Ally); L.dur(p, yaw) olduğu yerde / p'de durur; L.git(p, yaw) yürüyerek gider (L.vardi); L.izle() yeniden izler;
// L.isinla(p) yeşil ışıltıyla p'de belirir; L.buyu(hedef, tip) büyü yapar; L.birak() sahneden çıkar. Model paketi yoksa görünmez bir vekil döner (oyun durmaz).
const vekil = k => ({ ad: N[k] || k, k, sahte: true, pos: V(), yaw: 0, vis: true, v: 0, look: null, at(x, z, y = 0) { this.pos.set(x, 0, z); this.yaw = y; return this; }, set() { return this; }, hi() { }, duy() { return this; }, jest: { oyna() { }, sus() { } } });
const isilti = (G, p, ses = 1) => { const q = V(p.x, 1.1, p.z); G.fx.burst(q, 1.7, MAGE, .45, .8); G.fx.sparks(q, 16, 5, MAGE, { up: 3 }); G.fx.ring(V(p.x, .06, p.z), 1.8, MAGE, .7); G.fx.light(q, LM, 190, .4, 18); if (ses) G.audio.play('vanish', q, .8); };
export function yoldas(G, k, x, z, o = {}) {
  G.yol = G.yol || []; const eski = G.yol.find(L => L.k === k && !L.bitti); if (eski) { if (x !== undefined) eski.isinla(V(x, 0, z), true); return eski; }
  const h = G.hero; let a = null; try { if (G.A2) a = G.allies.add(k); } catch (e) { console.error('yoldas', k, e); } if (!a) a = vekil(k);
  a.at(x ?? h.pos.x - S(h.yaw) * 2.4 + C(h.yaw) * 1.2, z ?? h.pos.z - C(h.yaw) * 2.4 - S(h.yaw) * 1.2, o.yaw ?? h.yaw, PO.dur); a.hi?.(false);
  const don = (y, dt) => { const e = Math.atan2(S(y - a.yaw), C(y - a.yaw)); a.yaw += cl(e, -5 * dt, 5 * dt); }, hiz = o.hiz ?? 8.4, g = o.ara ?? 2.6, yn = o.yan ?? 1;
  // izleme: Thor'un yanında, yarım adım geride; durunca durur
  const pes = dt => { const x = h.pos.x - S(h.yaw) * g * .45 + C(h.yaw) * g * .85 * yn - a.pos.x, z = h.pos.z - C(h.yaw) * g * .45 - S(h.yaw) * g * .85 * yn - a.pos.z, d = Math.hypot(x, z); a.look = V(h.pos.x, h.pos.y + 1.6, h.pos.z); if (d > .9) { don(Math.atan2(x, z), dt * 1.5); a.v = Math.min(hiz, .6 + d * 1.7); } else a.v = 0; };
  const L = { k, a, mod: 'izle', hd: null, hy: null, vardi: true, bitti: false, bt: 0,
    dur(p, yaw) { L.mod = 'dur'; L.vardi = true; a.v = 0; if (p) a.pos.set(p.x, 0, p.z); if (yaw !== undefined) a.yaw = yaw; L.hy = yaw ?? null; return L; },
    git(p, yaw) { L.mod = 'git'; L.hd = V(p.x, 0, p.z); L.hy = yaw ?? null; L.vardi = false; return L; },
    izle() { L.mod = 'izle'; L.vardi = true; return L; },
    isinla(p, sessiz) { if (L.bitti) return L; if (!sessiz && a.vis && !G.cine) isilti(G, a.pos); a.pos.set(p.x, 0, p.z); a.v = 0; G.world.collide(a.pos, .5); a.yaw = Math.atan2(h.pos.x - a.pos.x, h.pos.z - a.pos.z); if (!sessiz) isilti(G, a.pos, 0); return L; },
    // hedef: düşman ya da nokta. tip: 'sasirt' (sn = 3 sersemletir), 'bagla' (sn = 5 yerine bağlar), 'cevir' (sn = 12 kendi tarafına saldırtır, sonra yıkılır), 'ac' (kapı / mühür: yalnız görüntü)
    // 'ac'ta sn yerine seçenek verilebilir: { r: kilit yarıçapı, n: mührün baktığı yön, w, h, taban: kapının eni boyu ve eşik yüksekliği (dikişlerde rün yürür), sure: salıvermeye dek saniye,
    //   kanal: () => 0..1 (süren büyünün ilerlemesi: halkalar ona göre kilitlenir; çağrı yinelendikçe sürer), bitir: true (süren büyüyü şimdi salıver), renk: 'sasirt' | 'bagla' | 'cevir' (vurgu) }
    buyu(hedef, tip = 'sasirt', sn) { return buyu(G, L, hedef, tip, sn); },
    birak(sessiz) { if (L.bitti) return; L.bitti = true; if (!sessiz && a.vis && !a.sahte) isilti(G, a.pos); if (!a.sahte) { const l = G.allies.l, i = l.indexOf(a); if (i >= 0) { l.splice(i, 1); G.eng.scene.remove(a.rig.root); const son = () => { try { a.free(); } catch { } }; G.derle ? G.derle.then(son) : son(); } } G.yol = G.yol.filter(q => q !== L); },
    tik(dt) {
      if (L.bitti) return; if (!a.sahte && !G.allies.l.includes(a)) { L.bitti = true; G.yol = G.yol.filter(q => q !== L); return; } /* G.allies.clear() ile gitti */ if (G.cine || G.state !== 'play') { if (!L.cn) { L.cn = 1; a.v = 0; /* sahne başlarken durur; sahne içinde senaryo yönetir */ } return; } L.cn = 0;
      if (G.sdr?.mesgul(L)) { a.v = 0; return; }   // büyü yaparken yürümez; yönünü büyü tutar (seidr.js)
      if (L.mod === 'dur') { a.v = 0; if (L.hy !== null) don(L.hy, dt); return; }
      if (L.mod === 'git') { const d = uz(a.pos, L.hd); if (d < .6) { L.dur(null, L.hy ?? a.yaw); return; } don(Math.atan2(L.hd.x - a.pos.x, L.hd.z - a.pos.z), dt); a.v = Math.min(hiz, 1.5 + d * 1.4); a.look = null; G.world.collide(a.pos, .45); return; }
      const d = uz(a.pos, h.pos); if (d > (o.uzak ?? 30)) { L.isinla(V(h.pos.x - S(h.yaw) * 2.6 + C(h.yaw) * 1.3, 0, h.pos.z - C(h.yaw) * 2.6 - S(h.yaw) * 1.3)); return; }
      const e = d < 11 ? canli(G).filter(f => uz(f.pos, a.pos) < 24).sort((p, q) => uz(p.pos, a.pos) - uz(q.pos, a.pos))[0] : null;
      if (e) { a.v = 0; don(Math.atan2(e.pos.x - a.pos.x, e.pos.z - a.pos.z), dt); a.look = e.aim(V()); } else pes(dt);
      G.world.collide(a.pos, .45);
    } };
  G.yol.push(L); if (k === 'loki' && !a.sahte) try { seidr(G).kumas(a); } catch (e) { console.error('seidr', e); }   // büyü ağları görev başında kurulur (gölgelendiriciler ilk büyüde derlenmesin)
  if (k === 'loki') try { lokiSavasKur(G, L); } catch (e) { console.error('lokiSavas', e); }   // dövüşte özerk davranış (lokiSavas.js): L.savas = false kapatır
  return L;
}
// görünen yeşil büyü + oynanış etkisi
function buyu(G, L, hedef, tip, sn) {
  const a = L.a, fx = G.fx, e = hedef && hedef.pos && typeof hedef.hit === 'function' ? hedef : null, q = e ? e.aim(V()) : hedef?.isVector3 ? hedef.clone() : hedef?.pos ? V(hedef.pos.x, (hedef.pos.y || 0) + 1.4, hedef.pos.z) : null; if (!q || L.bitti || e && (e.dead || e.free)) return false;
  // görüntü ve jest seidr.js'te: el çemberleri, hedefe akan şeritler, kilit mührü, salıverme. Oynanış etkisi aşağıda, çağrı anında işler
  const o = sn && typeof sn === 'object' ? sn : null; if (o) sn = undefined; try { seidr(G).at(L, q, { ...o, tip, e }); } catch (er) { console.error('seidr', er); }
  if (!e || tip === 'ac') return true; const B = G.buy = G.buy || [];
  if (tip === 'sasirt') { if (!e.sasirt?.(sn ?? 3)) e.stun?.(sn ?? 3); for (let i = 0; i < 5; i++) fx.glow(V(q.x + vr(2.2), q.y + vr(1), q.z + vr(2.2)), .9, MAGE, .6, .7); G.ui.pop('Şaşırdı', q, 'c'); }
  else if (tip === 'bagla') { if (!(typeof e.bagla === 'function' && e.bagla(sn ?? 5))) B.push({ e, tip, x: e.pos.x, z: e.pos.z, t: sn ?? 5, z0: 0 }); G.ui.pop('Bağlandı', q, 'c'); }
  else if (tip === 'cevir') { if (typeof e.cevir === 'function') e.cevir(sn ?? 12); /* düşmanın kendi kancası: yeşil hale, öbür düşmanlara saldırı, sonunda yığılma */ else if (!e.cevrik) { e.cevrik = true; e.untouch = true; if (G.lock === e) G.lock = null; B.push({ e, tip, t: sn ?? 12, z0: .6 }); G.ui.pop('Yön değiştirdi', q, 'c'); } }
  return true;
}
function buyuTik(G, dt) {
  const B = G.buy; if (!B?.length) return; const fx = G.fx;
  for (const b of B) { const e = b.e; b.t -= dt; b.z0 -= dt; if (e.dead || e.free) { b.t = -1; e.cevrik = false; continue; } const p = e.pos, s = e.s || 1;
    if (b.tip === 'bagla') { p.x = b.x; p.z = b.z; e.vel?.set?.(0, e.vel.y || 0, 0); if (b.z0 < 0) { b.z0 = .45; const a = R() * 6.28; fx.bolt(V(p.x + S(a) * 2 * s, .1, p.z + C(a) * 2 * s), V(p.x, 1.6 * s, p.z), { w: .04, k: 4, c: MAGE, seg: 14, jag: .06, life: .5 }); fx.ring(V(p.x, .07, p.z), 1.8 * s, MAGE, .6); } continue; }
    // cevir: en yakın öteki düşmana yürür (Sentinel: e.hedef), yakınındakine vurur; süre bitince yıkılır
    const D = G.foes.filter(f => f !== e && !f.dead && !f.free && !f.cevrik && !f.untouch && (f.d?.sp || f.boss)).sort((x, y) => uz(x.pos, p) - uz(y.pos, p))[0];
    if ('hedef' in e) e.hedef = D ? D.pos : p; else if (b.z0 < 0) e.stun?.(1.4);
    if (R() < .5) fx.p(3, p.x + vr(1.2 * s), .4 + R() * 3.4 * s, p.z + vr(1.2 * s), 0, .8, 0, .7, .06, .02, 0, 0, MAGE);
    if (b.z0 < 0) { b.z0 = 1.15; if (D && uz(D.pos, p) < 5 * s + (D.rad || 1) + (('hedef' in e) ? 0 : 12)) { const q = D.aim(V()), g = e.aim(V()); fx.bolt(g, q, { w: .06, k: 6, c: MAGE, seg: 28, jag: .1, life: .35 }); fx.burst(q, 1.4, MAGE, .35, .8); G.audio.play('hit', q); D.hit(Math.max(45, D.maxHp * .1), q, { kind: 'l', poise: 70, dir: V(D.pos.x - p.x, 0, D.pos.z - p.z).normalize() }); } }
    if (b.t <= 0) { e.cevrik = false; e.untouch = false; if ('hedef' in e) e.hedef = null; e.floor = 0; const g = e.aim(V()); fx.burst(g, 2.4 * s, MAGE, .5, 1); try { e.hit(e.hp + 1e5, g, { kind: 'l', poise: 999, dir: V(0, 0, 1) }); } catch { } if (!e.dead) e.die?.(); } }
  G.buy = B.filter(b => b.t > 0);
}

// ================================================================= KONUŞMA
// bağlantıdan konuşanlar: altyazıda adın yanında "bağlantı" etiketi, seste telsiz rengi. uzak(G) ya da uzak(G, []) kapatır
export function uzak(G, L) { G.uzak = L?.length ? new Set(L) : null; if (G.audio) G.audio.uzak = G.uzak; }
// senaryodaki bir anı oynanışta söylet (kamerasız, sırayla; ara sahnede bir satır sürerken bekler). Satır sayısını döndürür
export const soz = (G, s, sn, an) => s.soz(sn, an);
export function* sozBek(G, s, sn, an) { yield* s.sozBek(sn, an); }
// düşmana görünen ad (boss çubuğu); kisi verilirse o senaryo kişisinin sesi bu düşmanın olduğu yerden gelir: adla(e, 'Devriye Sentineli', 'Sentinel')
export function adla(e, ad, kisi) { if (!e) return e; const G = e.G || window.__g; e.name = ad; e.ad = ad; if (kisi) (G.kisiYer = G.kisiYer || {})[kisi] = e; if (G.ui.bs === e) G.ui.boss(e, G.ui.bk); return e; }
// sıradaki sözün sahadaki yeri (story.js sorar): bağlantıdakiler ve Thor için yok
export function sesYer(G, w) { if (w === 'Thor' || G.cine || G.uzak?.has(w)) return null; const e = G.kisiYer?.[w] || G.allies?.l.find(a => a.ad === w && a.vis); if (!e || e.dead || e.free) return null; return e.aim ? e.aim(V()) : V(e.pos.x, (e.pos.y || 0) + 1.6, e.pos.z); }
// söz havuzu: konuşanlarının hepsi kim listesinde olan, daha önce söylenmemiş ilk atışma (her biri oyun boyunca bir kez; kayda geçer).
// yield* havuz(G, s, ['Thor', 'Loki'])  → söylendiyse true. o.K: sahne (s.sahne) verilirse kameralı oynar, yoksa oynanış sözü olarak
export function* havuz(G, s, kim, o = {}) {
  if (s.sk) return false; const H = SN.havuz || [], var_ = new Set(kim), an = [...new Set(H.map(l => l.an))].find(a => !G.gel.havuz[a] && H.filter(l => l.an === a).every(l => var_.has(l.k))); if (!an) return false;
  if (o.K) yield* s.oyna('havuz', an, o.K); else { yield* s.sozBek('havuz', an); if (G.cine) return false; /* araya sahne girdi, kalan sözler düştü: duyulmuş sayılmaz, sonra yeniden denenir */ } G.gel.havuz[an] = 1; s.put(); return true;
}

// ================================================================= KAYIT GÖRÜNTÜSÜ
// kayitModu(G, true, 'KAYIT 2'): REC ışığı, başlık, tarama çizgileri, soğuk tek renk; kayitModu(G, false) geri alır. Harita değişince kendiliğinden kapanır
export function kayitModu(G, on, baslik) { const e = G.eng?.G, d = G.world?.def; if (!e) return; if (!on && !G.kyt) return; G.kyt = !!on; G.ui.kayit(!!on, baslik); if (on) { e.uSat.value = .07; e.uGain.value.set(.86, .98, 1.15); e.uLift.value.set(.004, .010, .020); } else if (d) { e.uSat.value = d.sat; e.uGain.value.set(...d.gain); e.uLift.value.set(...d.lift); } }

// ================================================================= BİFRÖST
// yield* bifrost(G, s, harita, { kim: [oyuncular], p, yaw })
// Gökkuşağı sütunu Thor'un ve listedeki herkesin üstüne iner, hepsi yükselir, beyaz parlama; harita değişir (harita: sıra numarası ya da kimlik, ör. 'golge';
// verilmezse aynı haritada kalınır); kısa tünel uçuşu; Thor p'ye (yoksa haritanın geliş noktasına) iner. Listedeki oyuncular parlamada gizlenir;
// yol arkadaşı olanlar varışta Thor'un yanında belirir, ötekiler gizli kalır (görev a.at(...) ve a.vis = true ile yerleştirir ya da G.allies.clear() ile kaldırır).
// o: { kalkis: false (yükselişi atla), tunel: false, inis: false (kara ekranda p'de bırak; görev kendi varışını çeker), cak: true (yıldırımlı sert iniş), bekle }
// Ara sahne içinde çağrılırsa sahne açık kalır; değilse kendi açıp kapatır.
export function* bifrost(G, s, harita, o = {}) {
  const h = G.hero, fx = G.fx, hi = typeof harita === 'string' ? HARITA[harita] : harita, ic = s.inC, kim = (o.kim || []).filter(a => a && a.pos), B = [], tv = G.ceil;
  const bek = (sn, f) => { let t = 0; return dt => { t += dt; for (const b of B) b.tick(dt); f?.(t, dt); return t >= sn; }; }, renk = k => [0, .33, .67].map(q => 1.6 * (.5 + .5 * C(6.2832 * (k * .8 + q))));
  if (!ic) { s.again = false; s.cut(true); }
  try {
    if (o.kalkis !== false) {
      const q = h.pos.clone().setY(0), fw = V(S(h.yaw), 0, C(h.yaw)), rt = V(C(h.yaw), 0, -S(h.yaw)), ot = G.world.w.yasam ? .95 : 0; let u = 0; h.show(true); h.pos.copy(q); h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; h.bak = V(q.x + fw.x * 4, 14, q.z + fw.z * 4);
      s.shot({ p: [q.clone().addScaledVector(fw, 8).addScaledVector(rt, 4.6).setY(.9 + ot), q.clone().addScaledVector(fw, 9.6).addScaledVector(rt, 5.4).setY(.6 + ot)], l: () => V(q.x, 1.5 + (u ? Math.min(24, h.pos.y * .8) : 0), q.z), fov: [44, 58], d: 6, ease: 'lin' });
      if (!s.sk) for (const p of [q, ...kim.filter(a => uz(a.pos, q) > 2.3).map(a => a.pos.clone().setY(0))].slice(0, 5)) { const b = new Bifrost(G); B.push(b); b.ac(p); }
      for (const a of kim) { a.v = 0; a.look = V(a.pos.x, 16, a.pos.z); }
      yield bek(o.bekle ?? 1.6); h.cc = 'up'; h.bak = null; u = 1; if (!s.sk) G.audio.play('thunder', null, .6);
      yield bek(1.3, t => { const y = t * t * 26; h.pos.y = y; for (const a of kim) a.pos.y = y * .93; if (R() < .7) fx.p(3, h.pos.x + vr(1), y, h.pos.z + vr(1), 0, -6, 0, .7, .07, .01, 0, 0, [1.4, 1.1, 1.9]); });
      if (!s.sk) G.eng.G.uWhite.value.set(1, .92, 1, 1.2);
    }
    // ---- kararma ve harita değişimi: beklemelerin dışında, sahne atlansa da çalışır
    G.fd = 1; G.fade(1, 9); while (B.length) B.pop().dispose(); for (const a of kim) { a.pos.y = 0; a.vis = false; a.look = null; a.v = 0; }
    G.goal = null; kayitModu(G, false); if (hi !== undefined && hi !== G.world.i) { fx.clear(); G.arena(hi); }
    const Nk = G.world.w.set?.N, vp = o.p || Nk?.varis || Nk?.inis || Nk?.giris || V(0, 0, -14), yw = o.yaw ?? 0, f = V(S(yw), 0, C(yw)), r = V(C(yw), 0, -S(yw));
    h.show(true); h.pos.set(vp.x, 0, vp.z); h.yaw = yw; h.gr = true; h.flying = false; h.vel.set(0, 0, 0); h.cc = 'look'; G.cam.yaw = yw; G.cam.pitch = .1;
    for (const L of G.yol || []) if (kim.includes(L.a) && !L.bitti) { L.a.vis = true; L.isinla(V(vp.x - f.x * 2.4 + r.x * 1.5, 0, vp.z - f.z * 2.4 + r.z * 1.5), true); L.a.yaw = yw; }
    if (!s.sk) yield* compile(G);
    if (o.tunel !== false && !s.sk) {
      // ---- tünel: yedi renk yukarı akar, Thor ışığın içinde düşer
      G.ceil = 400; h.pos.set(vp.x, 150, vp.z); h.gr = false; h.cc = 'hfall'; h.cbd = .3; h.wind = V(0, 22, -4); if (!s.sk) G.audio.play('fallin');
      s.shot({ p: [V(vp.x + 2.6, 146.5, vp.z + 3.4), V(vp.x + 2.0, 147.3, vp.z + 2.9)], l: V(vp.x, 151.2, vp.z), fov: [56, 48], d: 3, ease: 'lin', hand: 2 }); G.fade(0, 2);
      yield bek(o.tunelSn ?? 2.3, t => { const p = h.pos; p.x = vp.x + S(t * 2.9) * .12; p.z = vp.z + C(t * 2.3) * .12; for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = 1.4 + R() * 6; fx.p(3, p.x + S(a) * d, p.y - 7 + vr(2), p.z + C(a) * d, 0, 46, 0, .42, .05, .02, 0, 0, renk(R())); } if (R() < .5) { const a = R() * 6.28, d = 6 + R() * 8; fx.smoke(V(p.x + S(a) * d, p.y - 14, p.z + C(a) * d), 1, 1, [.20, .24, .32], { size: 5, life: .7, up: 44 }); } });
      if (!s.sk) G.eng.G.uWhite.value.set(1, .95, 1, 1);
    }
    h.wind = null; h.cbd = undefined; G.ceil = tv; h.pos.set(vp.x, 0, vp.z); h.gr = true; h.cc = 'look';
    if (o.inis !== false && !s.sk) {
      // ---- varış: sütun p'ye iner, Thor içinden düşer
      s.shot({ p: [vp.clone().addScaledVector(f, 7).addScaledVector(r, 4.4).setY(.6), vp.clone().addScaledVector(f, 6).addScaledVector(r, 3.6).setY(.8)], l: (k, t) => V(vp.x, t < 1 ? 15 - t * 13.8 : 1.2, vp.z), fov: [56, 46], d: 5, ease: 'lin' }); G.fade(0, 3);
      if (o.cak) yield* s.descend(V(vp.x, 0, vp.z), yw, 70, 1);
      else { const b = new Bifrost(G); B.push(b); b.ac(V(vp.x, 0, vp.z)); G.ceil = 80; h.pos.y = 60; h.gr = false; h.cc = 'hfall'; h.cbd = .01; yield bek(.95, t => { h.pos.y = 60 * Math.max(0, 1 - (t / .95) ** 2); h.gr = false; }); G.ceil = tv; h.pos.y = 0; h.gr = true; h.cc = 'hland'; h.cbd = .04; if (!s.sk) { G.audio.play('impact'); fx.shock(V(vp.x, .5, vp.z), 1.4); fx.smoke(V(vp.x, 0, vp.z), 16, 10, [.2, .18, .16], { size: 2.2, life: 2 }); for (const [q, k] of [[5, .5], [10, .8]]) fx.ring(V(vp.x, .05, vp.z), q, [1.1, .9, 1.7], k); G.cam.shake(.5); } b.kapa(); }
      yield bek(1.1); h.cbd = undefined; h.cc = 'look';
    }
    G.ceil = tv; h.pos.set(vp.x, 0, vp.z); h.gr = true; h.cbd = undefined; if (h.st === 'cine') h.cc = 'look';
    if (!ic) s.cut(false, .8);
  } finally { for (const b of B) b.dispose(); h.bak = null; h.wind = null; h.cbd = undefined; h.show(true); G.ceil = tv; }
}

// ================================================================= JENERİK
// oyunun adını taşıyan akan yazı; satirlar: [[başlık, [ad, …]], …] eklenir. d saniye sürer (bekleme: yield d)
const SATIR = (a, L) => `<h3>${a}</h3>${L.map(x => `<p>${x}</p>`).join('')}`;
export function jenerik(G, s, d = 20, satirlar = [], son = 1) {
  if (s.sk) return; G.ui.credits({ d, end: son, html: `<h1>Thor<small>Fractured Reality</small></h1>${SATIR('Oyuncular', ['Thor', 'Loki', 'Heimdall', 'Tyr', 'Odin', 'Viktor'])}${satirlar.map(x => SATIR(x[0], x[1])).join('')}${SATIR('Dövüş, sahne ve ışık', ['Claude'])}${SATIR('Görüntü motoru', ['Three.js, WebGL 2'])}${SATIR('Beden ve yüz tabanı', ['MakeHuman (CC0)', 'Anny yüz biçimleri, NAVER (Apache 2.0)'])}${SATIR('Seslendirme, müzik ve savaş sesleri', ['ElevenLabs (elevenlabs.io)'])}<em>Bu hikâye özgündür; Thor, Odin, Loki, Heimdall ve Tyr kuzey söylencelerinden esinlenmiştir.</em>` });
}

// ================================================================= TİK / TEMİZLİK
// her oyun karesinde (story.js update): keşif ışıkları, yan görev ışıkları, yol arkadaşları, süren büyüler
export function gTik(G, raw, dt) { if (!G.kes?.length && !G.isk?.length && !G.yol?.length && !G.buy?.length && !G.sdr?.l.length) return; kesifTik(G, dt); isikTik(G, dt); for (const L of [...(G.yol || [])]) L.tik(dt); buyuTik(G, dt); G.sdr?.tik(dt); }
// çatının sahaya koyduğu her şeyi kaldırır (G.clear çağırır): yol arkadaşları, ışıklar, panel, kayıt görüntüsü, bağlantı
export function gTemizle(G) {
  for (const L of [...(G.yol || [])]) L.birak(true); G.yol = []; G.sdr?.sil(); kesifSil(G); yanKaldir(G); for (const b of G.buy || []) { b.e.cevrik = false; if ('hedef' in b.e) b.e.hedef = null; } G.buy = [];
  G.hdf = null; G.ui?.hedef(null); G.ui?.yan(); G.yanM = null; G.yanSu = null; G.kisiYer = {}; if (G.ui) { uzak(G); kayitModu(G, false); }
}
// görevin finally bloğu için: çatının koyduklarını kaldırır ve bir görevin açık bırakabileceği bütün bayrakları olağan değerine döndürür
export function telef(G) {
  const h = G.hero; gTemizle(G);
  G.ceil = 32; G.elDolu = 0; G.freeFly = false; G.world.acik = false; G.haunt = null; G.expT = 1; G.goal = null; G.lock = null; G.lk = false; G.maxTok = 2; G.noCrust = false; G.crustYazi = null; G.kotuSon = false;
  G.ui.crust(false); G.ui.boss(null); G.ui.obj(); G.ui.hint(); h.minHp = 0; h.cineF = null; h.cbd = undefined; h.duygu = h.bak = h.tutK = null; h.wind = null; h.calm = false; h.sakin = false; h.eyF = undefined; h.show(true);
  if (G.cosmos?.on) G.cosmos.hide(); if (G.world.kara) karart(G, 0); if (G.world.def) sis(G, 0); G.world.g.visible = true;
}
