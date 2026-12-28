// YAN GÖREVLER y1…y7 · YER TUTUCU: yan görev yazarı bu dosyayı baştan yazar.
// Her yan görev bir üreteçtir: yanKaydet('y1', function* (G, s, Y) { … }). Ana görev ışığını yanKoy(G, s, 'y1', p) ile koyar ve
// bekle(…, { yan: ['y1'] }) ile açar; oyuncu ışığa girince üreteç ana görevin bekleyişinin içinde çalışır, bitince bekleyiş sürer.
// Bitince yanBitti(G, 'y1') çağrılır (ödül, kayıt, ışık kalkar). Çağrılmadan dönülürse ışık yerinde kalır, oyuncu yeniden girebilir.
import { GOREV } from './senaryo.js'; import { yanKaydet, yanBitti, kayitModu } from './gortak.js';
const ANLAR = { 'y1': ['kayit1', 'kayit2', 'kayit3', 'kayit_sonrasi'], 'y2': ['anlasma', 'gorev_sonu'], 'y3': ['ders', 'yemin'], 'y4': ['gorus', 'kapi'], 'y5': ['kayit'], 'y6': ['kayit', 'kayit_sonrasi'], 'y7': ['iz'] };
for (const id in ANLAR) yanKaydet(id, function* (G, s, Y) {
  G.ui.toast(GOREV[id].ad, 3);
  for (const an of ANLAR[id]) { const kyt = an.startsWith('kayit') && an !== 'kayit_sonrasi'; if (kyt) kayitModu(G, true, GOREV[id].yazi[an]?.[0] || 'KAYIT'); yield* s.sozBek(id, an); if (kyt) kayitModu(G, false); }
  yanBitti(G, id);
}, true);
