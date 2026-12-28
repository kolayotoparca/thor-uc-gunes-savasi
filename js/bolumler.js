// Hikâyenin tek listesi: on görev, sırası, adı, ilk haritası. story.js görevleri bu sıraya göre dizer, akış ekranı buradan çizer.
// Ad, konum ve özet senaryodan gelir (js/senaryo.js GOREV). on: görev bitmeden görünen, bir şey ele vermeyen ipucu; oz: bitince okunan özet.
import { GOREV } from './senaryo.js';
const ON = {
  g01: ['Asgard', 'Heimdall çayını yarıda bıraktı.'], g02: ['Midgard', 'Duman dağılmıyor. Kimse seslenmiyor.'], g03: ['Gözlem Salonu', 'Haritadaki ışıklar eksiliyor.'],
  g04: ['Dünya 617', 'Bu kez geç kalmadın.'], g05: ['Gölge Boyutu', 'Loki burayı tanıyor.'], g06: ['Eski Laboratuvar', 'Enerji izi terk edilmiş bir yere uzanıyor.'],
  g07: ['Boşluk Boyutu', 'Gemiyi izle.'], g08: ['Asgard', 'Evin seni çağırıyor.'], g09: ['Son Gerçeklik', 'Kapı bir kez açılır.'], g10: ['Taht Salonu', 'Tahtta biri bekliyor.'],
};
// a: görevin açıldığı harita (world.js / setler.js sırası)
const HARITA = { g01: 6, g02: 7, g03: 6, g04: 8, g05: 9, g06: 10, g07: 11, g08: 6, g09: 6, g10: 13 };
export const BOLUM = Object.keys(HARITA).map(id => { const g = GOREV[id]; return { id, p: id, a: HARITA[id], no: g.no, ad: g.ad, konum: g.konum, on: ON[id][1], oz: g.ozet }; });
// akış ekranının başlıkları: her görev kendi perdesidir ("Görev 3" / kısa yer adı)
export const PERDE = BOLUM.map(b => ({ k: b.id, ad: `Görev ${b.no}`, alt: ON[b.id][0] }));
export const NO = Object.fromEntries(BOLUM.map((b, i) => [b.id, i]));
export const perde = k => PERDE.find(p => p.k === k);
// yan görevler: g = sunulduğu ana görev. Durumu G.gel.yan[k]: 1 bitti, 2 karşına çıktı (adı görünür), yok = henüz görülmedi
export const YAN = [['y1', 'g02'], ['y2', 'g05'], ['y3', 'g03'], ['y5', 'g03'], ['y7', 'g03'], ['y4', 'g07'], ['y6', 'g06']].map(([k, g]) => ({ k, g, ad: GOREV[k].ad, konum: GOREV[k].konum, oz: GOREV[k].ozet }));
