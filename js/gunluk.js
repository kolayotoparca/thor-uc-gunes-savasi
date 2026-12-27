// Yanık defter: her haritada bir kayıp sayfa. Kimin yazdığı Asgard'daki gerçeğe dek bilinmez
import * as T from 'three'; import { NO } from './bolumler.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, R = Math.random, KAG = [1.5, 1.15, .62];
// harita sırası: [x, z, başlık, metin]
export const SAYFA = {
  0: [-27, 24, 'Birinci sayfa', 'Yıldızımız soluyor. Çocuklar farkında değil. Gölgeleri uzadı diye seviniyorlar.'],
  4: [-38, 34, 'İkinci sayfa', 'Karım bu sabah da ekmek yaptı. "Güneş kararabilir," dedi. "Kahvaltı kararmaz."'],
  1: [31, -17, 'Üçüncü sayfa', 'Göğe seslendim. Yukarıda birileri var, ışıkları görünüyor. Cevap gelmedi. Yarın yine seslenirim.'],
  5: [-24, 58, 'Dördüncü sayfa', 'Deney hazır. Yıldızı yeniden ısıtacağım. Kızım "Bu gece uyumasam olur mu?" dedi. Olur dedim.'],
  2: [-31, -16, 'Beşinci sayfa', 'Göğün ortasında bir kapı açıldı. Işıklı insanlar geçiyor. Gülüyorlar. Sayfanın gerisi yanmış.'],
  6: [-19, 78, 'Altıncı sayfa', 'Artık biliyorum. Hasta olan yıldızım değildi. Kapısı kapanmayan evrenlerdi.'],
};
const SIRA = [0, 4, 1, 5, 2, 6]; export const sayfaSay = n => { let c = 0; for (n = Math.floor(n || 0); n; n >>= 1) c += n & 1; return c; };
const bit = a => 1 << SIRA.indexOf(a);
export function sayfaKur(G, a) {
  if (G.sayfa) G.sayfa.m.visible = false; G.sayfaOn = null; const d = SAYFA[a]; if (!d || (G.stat.sayfa || 0) & bit(a) || a === 6 && G.story.i < NO.gercek) return; const p = V(d[0], 0, d[1]);
  // engelin içine düşerse boş yere kaydır
  for (let i = 0; i < 40; i++) { const c = G.world.cols.find(c => Math.hypot(c.x - p.x, c.z - p.z) < c.r + 1.6); if (!c) break; const l = Math.hypot(p.x - c.x, p.z - c.z) || 1; p.x = c.x + ((p.x - c.x) / l || 1) * (c.r + 1.8); p.z = c.z + ((p.z - c.z) / l) * (c.r + 1.8); }
  if (!G.sayfa) { const m = new T.Mesh(new T.PlaneGeometry(.42, .56, 6, 1).translate(0, 0, 0), new T.MeshBasicMaterial({ color: new T.Color(1.25, 1.0, .62), side: T.DoubleSide })), P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, .05 * S(P.getX(i) * 9)); m.frustumCulled = false; G.eng.fx.add(m); G.sayfa = { m }; } G.sayfa.m.visible = true; G.sayfaOn = { a, p, d, t: 0, r: 0 };
}
export function sayfaTik(G, dt) {
  const q = G.sayfaOn; if (!q || G.endless) return; const m = G.sayfa.m; m.visible = !G.cine && G.state !== 'menu'; if (!m.visible || G.over) return; q.t += dt; q.r -= dt; const h = G.hero.pos, y = 1.35 + S(q.t * 1.7) * .14; m.position.set(q.p.x, y, q.p.z); m.rotation.set(.12 * S(q.t), q.t * 1.1, 0);
  if (q.r < 0) { q.r = 1.3; G.fx.ring(q.p, 1.7, KAG, 1.1); } if (R() < .3) G.fx.p(3, q.p.x + (R() - .5) * 1.2, .2 + R() * 1.6, q.p.z + (R() - .5) * 1.2, 0, .8, 0, 1.2, .045, .01, 0, 0, KAG);
  if (Math.hypot(h.x - q.p.x, h.z - q.p.z) < 2 && h.y < 3) { G.sayfaOn = null; m.visible = false; G.stat.sayfa = (G.stat.sayfa || 0) | bit(q.a); G.xp?.(40); G.story.put(); G.audio.play('ready'); G.audio.play('pick'); G.fx.burst(V(q.p.x, 1.2, q.p.z), 1.6, KAG, .4, .7); G.hero.heal(20); G.ui.kart(`${G.story.i > NO.gercek ? 'Viktor\'un defteri' : 'Yanık defter'}, ${q.d[2].toLocaleLowerCase('tr')}`, q.d[3]); }
}
