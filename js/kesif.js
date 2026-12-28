// Gizli keşifler: görevlerde süzülen ışıklı kayıtlar. Sekiz tür (tools/senaryo2/kesif.json); Viktor'un geçmişi parça parça açılır.
// Görev dosyası yalnız kesifKoy(G, id, p) çağırır (gortak.js'ten de dışa verilir); toplama, kart, deneyim ve kayıt burada.
// Bulunanlar G.gel.kesif içinde saklanır (ölünce kaybolmaz). Belgesi: notlar/CATI-API.md
import * as T from 'three'; import { isikMat } from './kit.js'; import { izYaz } from './gelisim.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, R = Math.random;
// no: senaryodaki tür numarası, ad: Keşifler sayfasındaki başlık, c: ışığın rengi
export const TUR = [
  { no: 1, ad: 'Viktor\'un deney notları', c: [.45, 1.9, .75] }, { no: 2, ad: 'Sentinel üretim şemaları', c: [2.2, .8, .3] }, { no: 3, ad: 'Cadı ordularının büyü kitapları', c: [1.3, .5, 2.2] }, { no: 4, ad: 'Odin\'in eski savaş kayıtları', c: [2.3, 1.5, .4] },
  { no: 5, ad: 'Çoklu evren haritaları', c: [.7, 1.5, 2.3] }, { no: 6, ad: 'Thor\'un başka evrenlerdeki varyantları', c: [.5, .9, 2.4] }, { no: 7, ad: 'Viktor\'un ailesinden kalanlar', c: [2.2, 1.1, .9] }, { no: 8, ad: 'Dünya\'nın son acil durum kayıtları', c: [2.1, .65, .55] }];
// gorev: yerleştirildiği görev. 5. görevden önce bulunanların hiçbiri Viktor'un adını anmaz; Viktor'un geçmişi 6. görevden sonra parça parça gelir
export const KESIF = [
  { id: 'acil_1', tur: 8, gorev: 'g01', ad: 'Acil Yayın, 04.12', metin: 'Bütün kanallara: gökyüzünde tanımlanamayan cisimler var. Sığınaklara inin, ışıkları kapatın. Bu bir tatbikat değildir. Tekrar ediyorum, bu bir tatbikat değildir.' },
  { id: 'acil_2', tur: 8, gorev: 'g02', ad: 'Belediye Anonsu', metin: 'Köprüler kapandı. Doğu yakasından artık haber alınamıyor. Çocuğunu arayanlar meydandaki çadıra gelsin; listeyi orada tutuyoruz.' },
  { id: 'acil_3', tur: 8, gorev: 'g02', ad: 'Son Nöbet Defteri', metin: 'Saat 03.10: sokaktan ses kesildi. Jeneratör yirmi dakika daha dayanır. Kapıyı içeriden kilitledik; biri gelirse açacağız.' },
  { id: 'odin_1', tur: 4, gorev: 'g03', ad: 'Odin\'in Savaş Kaydı: Jötunheim', metin: 'Bugün savaşı kazandık; ben buna zafer demiyorum. Oğlum çekici kaldırınca düşman kaçtı, o ise kaçanların ardından uzun uzun baktı. Bakmasını bilen bir savaşçı olacak.' },
  { id: 'harita_1', tur: 5, gorev: 'g03', ad: 'Gözlem Salonu Lejantı', metin: 'Her ışık bir gerçekliktir; parlaklığı, içinde yaşayanların sayısını gösterir. Haritayı çizenler kenarına tek bir not düşmüş: "Işıklar birbirine değmemeli."' },
  { id: 'varyant_617', tur: 6, gorev: 'g04', ad: 'Dünya 617: Fırtına Masalı', metin: 'Bu Dünya\'nın masallarında da çekiçli bir tanrı var. Onu hiç görmemişler. Yine de fırtınalı gecelerde pencerenin önüne bir kap süt koyuyorlar.' },
  { id: 'sema_1', tur: 2, gorev: 'g04', ad: 'Üretim Şeması: Savaş Makinesi', metin: 'Gövde: kırk ton alaşım. Çekirdek: büyüyle mühürlenmiş enerji hücresi. Çizimin altındaki tek açıklama satırı: "Pilot yok. İçinde kaybedilecek kimse yok."' },
  { id: 'buyu_1', tur: 3, gorev: 'g05', ad: 'Büyü Kitabı: Bağlanma Ayini', metin: 'Kız kardeşler iradelerini tek bir mühre bağlar; mühür kimin elindeyse onun sesiyle konuşurlar. Karşılığında korkudan kurtulurlar. Sayfanın kenarına biri titrek bir yazıyla eklemiş: "Korkmamak, özgür olmak değildir."' },
  { id: 'buyu_2', tur: 3, gorev: 'g05', ad: 'Büyü Kitabı: Gölge Kapıları', metin: 'Gölge kapısı, açana en çok özlediği yeri gösterir ve onu oraya asla götürmez. Efendimiz her gece aynı kapının önünde durur. İçeri girmeyi bir kez bile denemedi.' },
  { id: 'harita_2', tur: 5, gorev: 'g05', ad: 'Cadı Haritası: Enerji Hatları', metin: 'Kızıl hatlar Sentinel komuta merkezlerine, mor hatlar büyü merkezlerine gider. Bütün hatlar haritanın dışındaki tek bir noktada birleşir. Orası boş bırakılmış; yalnızca bir taht işareti var.' },
  { id: 'deney_1', tur: 1, gorev: 'g06', ad: 'Deney Notu 12', metin: 'Geçit yirmi saniye açık kaldı. Karşı tarafta bizimkine benzeyen bir gökyüzü gördüm. Oğlum "Orada da ben var mıyım?" diye sordu. Bilmiyorum, dedim; öğreneceğiz.' },
  { id: 'deney_2', tur: 1, gorev: 'g06', ad: 'Deney Notu 31', metin: 'Ölçümlerde bana ait olmayan dalgalanmalar var. Biri gerçeklikler arasında gidip geliyor ve arkasında iz bırakıyor. Dengeyi bozan benim makinem değil. Yine de deneyi ertelemedim.' },
  { id: 'aile_1', tur: 7, gorev: 'g06', ad: 'Mum Boya Resim', metin: 'Üç kişi, el ele. Üstlerinde kocaman bir halka var; çocuk içine eğri büğrü harflerle "Babamın kapısı" yazmış. Kâğıdın köşesi yanık.' },
  { id: 'aile_2', tur: 7, gorev: 'g06', ad: 'Yarım Kalmış Not', metin: '"Akşam yemeğine geç kalma. Bu gece onun doğum günü, pastayı birlikte keseceğiz." Kâğıt, askıdaki laboratuvar önlüğünün cebinde katlanmış duruyor.' },
  { id: 'sema_2', tur: 2, gorev: 'g07', ad: 'Üretim Şeması: Hat 3', metin: 'Günlük üretim: bin iki yüz birim. Her birimin belleğine tek bir buyruk yazılır: gerçeklikler arası geçiş izi taşıyan her şeyi sil. Onay imzası tek harf: V.' },
  { id: 'sema_3', tur: 2, gorev: 'g07', ad: 'Tasarım Notu: İlk Gövde', metin: 'İlk gövde bir savaş makinesi değildi; laboratuvarın enkazını kaldırsın diye yapılmış bir kurtarma aracıydı. Enkazın altından kimse sağ çıkmayınca çizim değişti.' },
  { id: 'varyant_4411', tur: 6, gorev: 'g07', ad: 'Silme Kaydı 4411', metin: 'Hedef: gök gürültüsü varlığı. Taç takıyor, silahı duvarda asılı. Direnç süresi: on bir dakika. Not: son sözü bir kardeş adıydı.' },
  { id: 'odin_2', tur: 4, gorev: 'g08', ad: 'Odin\'in Savaş Kaydı: Surlar', metin: 'Asgard\'ın surları taştan değil, yeminden örülmüştür. Taş düşer, yeniden dizilir. Yemini tutacak biri kaldıkça şehir düşmüş sayılmaz.' },
  { id: 'buyu_3', tur: 3, gorev: 'g08', ad: 'Büyü Kitabı: Kuşatma Mühürleri', metin: 'Mühür şehrin taşına kazınır; kırılmadıkça gemiler yolunu bulur. Üç mühür, üç sokak. Asgard için ayrılan sayfa, mürekkebi kurumadan kullanılmış.' },
  { id: 'harita_3', tur: 5, gorev: 'g09', ad: 'Heimdall\'ın Yol Haritası', metin: 'Çoklu evrenin dışında, hiçbir ışığın değmediği bir bölge işaretlenmiş. Altında Heimdall\'ın el yazısı: "Buradan ötesini göremiyorum. Onu oraya yine de ben göndereceğim."' },
  { id: 'deney_3', tur: 1, gorev: 'g09', ad: 'Deney Notu, Tarihsiz', metin: 'Onları geri getirmek için yüz kırk bir yol denedim. Her biri başka bir evrenin kapısını zorladı, hiçbiri onları getirmedi. Kapılar açık kaldıkça kimse güvende değil. Kapıları kapatacağım; hepsini.' },
  { id: 'aile_3', tur: 7, gorev: 'g09', ad: 'Madalyon', metin: 'Köprünün korkuluğuna asılmış küçük bir madalyon. İçinde bir kadınla bir çocuğun resmi var. Zincirin ucu, defalarca tutulmaktan parlamış.' },
];
const BUL = Object.fromEntries(KESIF.map(k => [k.id, k]));
// ---- sahadaki ışık: dönen kristal ve çevresinde halka; rengi türüne göre
const kur = G => { if (G.kesG) return G.kesG; const frag = 'float e=pow(max(1.-vF,0.),1.6);float n=gn(vec2(vU.x*9.+uTime*.7,vU.y*9.-uTime*1.1));gl_FragColor=vec4(uC*(.34+1.5*e+.45*n*n)*uK,1.);', mat = c => { const m = isikMat(G, frag, 'uniform vec3 uC;'); m.uniforms.uC = { value: new T.Vector3(...c) }; m.uniforms.uK.value = 1; return m; }; return G.kesG = { kr: new T.OctahedronGeometry(.26, 0), hl: new T.TorusGeometry(.44, .02, 6, 36), mat: Object.fromEntries(TUR.map(t => [t.no, mat(t.c)])) }; };
// id: KESIF kimliği, p: yer (y önemsiz). Daha önce bulunmuşsa ya da kimlik yanlışsa bir şey koymaz, null döner
export function kesifKoy(G, id, p) {
  const k = BUL[id]; if (!k) { console.warn('kesifKoy: bilinmeyen keşif', id); return null; } if (!p || G.gel.kesif[id] || G.endless) return null; G.kes = (G.kes || []).filter(q => q.k.id !== id || (kaldir(G, q), false));
  const q = { k, p: V(p.x, 0, p.z), t: R() * 6, r: 0, c: TUR[k.tur - 1].c }, g = kur(G);
  // engelin içine düşerse boş yere kaydır
  for (let i = 0; i < 30; i++) { const c = G.world.cols.find(c => Math.hypot(c.x - q.p.x, c.z - q.p.z) < c.r + 1.2); if (!c) break; const l = Math.hypot(q.p.x - c.x, q.p.z - c.z) || 1; q.p.x = c.x + ((q.p.x - c.x) / l || 1) * (c.r + 1.5); q.p.z = c.z + ((q.p.z - c.z) / l) * (c.r + 1.5); }
  q.m = new T.Group(); for (const [geo, s] of [[g.kr, 1], [g.hl, 1]]) { const m = new T.Mesh(geo, g.mat[k.tur]); m.frustumCulled = false; m.renderOrder = 4; m.scale.setScalar(s); q.m.add(m); } q.m.visible = false; G.eng.fx.add(q.m); G.kes.push(q); return q;
}
const kaldir = (G, q) => { G.eng.fx.remove(q.m); q.sil = true; };
export function kesifSil(G) { for (const q of G.kes || []) kaldir(G, q); G.kes = []; }
// her karede (gortak.js gTik): ışık süzülür, 2 m içine girilince toplanır
export function kesifTik(G, dt) {
  const L = G.kes; if (!L?.length) return; const h = G.hero.pos, gor = !G.cine && G.state !== 'menu' && !G.endless;
  for (const q of L) { q.m.visible = gor; if (!gor) continue; q.t += dt; q.r -= dt; const y = 1.25 + S(q.t * 1.7) * .13; q.m.position.set(q.p.x, y, q.p.z); q.m.children[0].rotation.set(.3 * S(q.t * .8), q.t * 1.2, 0); q.m.children[1].rotation.set(1.2 + .25 * S(q.t), q.t * -.7, 0);
    if (q.r < 0) { q.r = 1.4; G.fx.ring(V(q.p.x, .06, q.p.z), 1.5, q.c.map(v => v * .7), 1.1); } if (R() < .35) G.fx.p(3, q.p.x + (R() - .5) * 1.1, .2 + R() * 1.9, q.p.z + (R() - .5) * 1.1, 0, .8, 0, 1.2, .045, .01, 0, 0, q.c); if (R() < .5) G.fx.glow(V(q.p.x, y, q.p.z), .8, q.c, .3, .6);
    if (!G.over && G.state === 'play' && Math.hypot(h.x - q.p.x, h.z - q.p.z) < 2 && h.y < 3) topla(G, q); }
  if (L.some(q => q.sil)) G.kes = L.filter(q => !q.sil);
}
function topla(G, q) {
  kaldir(G, q); G.gel.kesif[q.k.id] = 1; G.xp?.(40); G.hero.heal(15); izYaz(G, `Keşif: ${q.k.ad}`); G.story.put(); G.audio.play('ready'); G.audio.play('pick'); G.fx.burst(V(q.p.x, 1.2, q.p.z), 1.6, q.c, .4, .7); G.fx.light(V(q.p.x, 1.4, q.p.z), q.c.map(v => v / 2.4), 180, .5, 18);
  G.ui.kart(TUR[q.k.tur - 1].ad, q.k.ad, q.k.metin);
}
