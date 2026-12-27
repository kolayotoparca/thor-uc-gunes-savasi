// Hikâyenin tek listesi: sıra, ad, perde, özet. story.js bölümleri bu sıraya göre dizer, akış ekranı buradan çizer.
// oz: bölüm bitince akış ekranında okunan tek cümle. on: henüz bitmemişken görünen kısa ipucu. sira: kayıt numarası (dizideki yeri)
export const PERDE = [
  { k: 'asgard', ad: 'Asgard', alt: 'Çay soğumadan' },
  { k: 'tuz', ad: 'Birinci bölüm', alt: 'Tuz Aynası' },
  { k: 'kurt', ad: 'İkinci bölüm', alt: 'Kurt Geçidi' },
  { k: 'rasat', ad: 'Üçüncü bölüm', alt: 'Kırık Rasathane' },
  { k: 'kapi', ad: 'Dördüncü bölüm', alt: 'Sessiz Kapı' },
  { k: 'krater', ad: 'Beşinci bölüm', alt: 'Cam Krater' },
  { k: 'gercek', ad: 'Altıncı bölüm', alt: 'Gerçek' },
  { k: 'son', ad: 'Son bölüm', alt: 'Göğün Gözü' },
];
export const BOLUM = [
  { id: 'sabah', p: 'asgard', a: 6, ad: 'Asgard sabahı', on: 'Sofrada seni bekliyorlar.', oz: 'Thor tacı bir kez daha erteledi ve çaya geç kaldı.' },
  { id: 'cay', p: 'asgard', a: 6, ad: 'Çay ve gölge', on: 'Çay demini aldı.', oz: 'Çay bitmeden yıldızlar sönmeye başladı. Heimdall Thor\'u istila altındaki başka bir Dünya\'ya gönderdi.' },
  { id: 'dusus', p: 'tuz', a: 0, ad: 'Tuza düşen yıldırım', on: 'Geçidin öbür ucu.', oz: 'Thor tuz çölüne düştü. Bir kadın sesi ona yol göstermeye başladı.' },
  { id: 'ilkvurus', p: 'tuz', a: 0, ad: 'Paslı kollar', on: 'Önce kollarını hatırla.', oz: 'Yıllardır savaşmayan Thor çekicini yeniden tanıdı.' },
  { id: 'mavi', p: 'tuz', a: 0, ad: 'Zırhın içindeki kül', on: 'Tuzda ağır ayak izleri var.', oz: 'Devrilen Sentinel\'in içinden tel değil, kül döküldü.' },
  { id: 'isin', p: 'tuz', a: 0, ad: 'İlk ışın', on: 'Gökteki gemi açılıyor.', oz: 'Thor ışını durdurdu. Ana Sentinel gözünü ilk kez yerden kaldırıp ona baktı.' },
  { id: 'avci', p: 'tuz', a: 0, ad: 'Göğün avcıları', on: 'Bu kez seni arıyorlar.', oz: 'Yalnız Thor için gönderilen avcılar tuza gömüldü.' },
  { id: 'ana1', p: 'tuz', a: 0, ad: 'İlk Ana Sentinel', on: 'Fırtınayı topla, göğe çık.', oz: 'İlk gemi düştü. Düşerken içinden bir ninni duyuldu.' },
  { id: 'kurt', p: 'kurt', a: 4, ad: 'Kurt Geçidi', on: 'Ninniyi başkaları da duymuş.', oz: 'Asena, geceleri gelen kül kadını anlattı.' },
  { id: 'sis', p: 'kurt', a: 4, ad: 'Sisteki şarkı', on: 'Sesi dinle, gözüne inanma.', oz: 'Birinci cadı Sis, unuttuğu ninninin ortasında sustu.' },
  { id: 'rasat', p: 'rasat', a: 1, ad: 'Kırık Rasathane', on: 'Göğün eski haritası burada.', oz: 'Yol gösteren ses bu yıkıntıyı tanıdı, nedenini bilemedi.' },
  { id: 'taslar', p: 'rasat', a: 1, ad: 'Üç dikilitaş', on: 'Taşlar göğü yere bağlar.', oz: 'Uyanan taşlar ikinci Ana Sentinel\'i gökten çekip indirdi.' },
  { id: 'ayna', p: 'rasat', a: 1, ad: 'Ayna', on: 'Kendi vuruşlarına dikkat et.', oz: 'İkinci cadı Ayna kırıldı. "Sesimi geri ver" dedi, ama Thor\'a değil.' },
  { id: 'boynuz', p: 'rasat', a: 1, ad: 'Silahını indiren', on: 'Ayak sesleri yeri titretiyor.', oz: 'Boynuzlu komutan sesi duyunca silahını indirdi. Işığı bir anda söndü.' },
  { id: 'kapi', p: 'kapi', a: 5, ad: 'Sessiz Kapı', on: 'Ölülerin yolu buradan geçer.', oz: 'Freya küllerin sahiplerini tanıdı: Sentinellerin içindekiler çoktan ölmüştü.' },
  { id: 'ruh', p: 'kapi', a: 5, ad: 'Eve dönenler', on: 'Işıkları kapıya götür.', oz: 'Thor ilk kez vurmadı, taşıdı. Yedi ışık kapıdan içeri girdi.' },
  { id: 'matkap', p: 'krater', a: 2, ad: 'Damar', on: 'Dünyanın kalbine iniyorlar.', oz: 'Üç matkap sustu, damar kapandı.' },
  { id: 'ogretmen', p: 'krater', a: 2, ad: 'Öğretmen', on: 'Aynı numara iki kez işlemez.', oz: 'Her vuruştan ders alan Sentinel\'e Thor son dersi verdi.' },
  { id: 'kor', p: 'krater', a: 2, ad: 'Kor', on: 'Son kız kardeş.', oz: 'Üçüncü cadı da söndü, son gemi de düştü. Sentineller yine de durmadı.' },
  { id: 'gercek', p: 'gercek', a: 6, ad: 'Üç bardak', on: 'Asgard seni geri çağırıyor.', oz: 'Heimdall ile Loki gerçeği anlattı: Sentinelleri her evrene Viktor gönderiyordu.' },
  { id: 'kusatma', p: 'gercek', a: 6, ad: 'Kuşatma', on: 'Açık kalan kapıdan geldiler.', oz: 'Asgard\'ın üç kapısı da omuz omuza tutuldu.' },
  { id: 'yol', p: 'gercek', a: 6, ad: 'Kapıyı tutan', on: 'Biri içeride kalmalı.', oz: 'Loki geçidi tuttu. Thor Viktor\'u bulmaya çıktı.' },
  { id: 'b1', p: 'son', a: 3, ad: 'Viktor', on: 'Kapının öbür ucu.', oz: 'Thor, her şeyini kaybetmiş adamın karşısına çıktı.' },
  { id: 'b2', p: 'son', a: 3, ad: 'Kırılan zırh', on: 'Zırhın altında bir adam var.', oz: 'Zırh çatladı. İçinden bir baba konuştu.' },
  { id: 'b3', p: 'son', a: 3, ad: 'Kara güneş', on: 'Işık bitiyor.', oz: 'Viktor kara güneşi indirdi ve düştü.' },
  { id: 'dirilis', p: 'son', a: 3, ad: 'Yeşil ateş', on: 'Ölüm ona yetmedi.', oz: 'Viktor yeşil ateşle ayağa kalktı, Thor yere yıkıldı.' },
  { id: 'odin', p: 'son', a: 3, ad: 'Odin\'in gücü', on: 'Baba, oğlunu çağırıyor.', oz: 'Odin gücünü oğluna verdi. Yıldırım altına döndü.' },
  { id: 'tekkalp', p: 'son', a: 3, ad: 'Tek kalp', on: 'Son bir ışın.', oz: 'Savaş bitti. Tuzda kırmızı bir çiçek açtı.' },
];
export const NO = Object.fromEntries(BOLUM.map((b, i) => [b.id, i]));
export const perde = k => PERDE.find(p => p.k === k);
