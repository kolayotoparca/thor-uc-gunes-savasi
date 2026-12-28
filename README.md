# Thor: Fractured Reality

Tek kişilik, üç boyutlu aksiyon oyunu. Thor, Asgard'da Heimdall, Tyr ve Loki ile çay içerken Heimdall Midgard'ın göğünün karardığını görür. Bifrost onları yok edilmiş bir Dünya'ya indirir; aynı şey bütün evrenlerde olmaktadır. On görev boyunca Thor, dev Sentinel ordularının ve cadı birliklerinin ardındaki adamı, Viktor'u arar. Yaklaşık bir saatlik hikâye, yedi yan görev, iki son.

## İndir ve oyna

**[Windows kurulum dosyasını indir](https://github.com/kolayotoparca/thor-uc-gunes-savasi/releases/latest/download/Thor-Fractured-Reality-Kurulum.exe)** (Windows 10 ya da 11, 64 bit)

1. İndirdiğin dosyaya çift tıkla. Oyunun eski sürümü kuruluysa üzerine kurulur.
2. Windows uyarı verirse "Ek bilgi", sonra "Yine de çalıştır"a bas. Dosyada ücretli yayıncı imzası yok.
3. Oyunu masaüstündeki kısayoldan aç. İnternet gerekmez. F11 tam ekranı açıp kapatır.

## Görevler

1. Çayın Soğuduğu Gün
2. Sessiz Midgard
3. Yıldızlar Birer Birer Sönüyor
4. Son Nefesini Alan Dünya
5. Cadıların Mührü
6. Savaşın Ardındaki Adam
7. Kırılmış Köprü
8. Asgard Kuşatması
9. Son Gerçekliğe Yolculuk
10. Tanrıların Son Savaşı

## Tuşlar

| Tuş | İş |
| --- | --- |
| W A S D, fare | Yürü, bak |
| Sol tık | Seri vuruş |
| X | Ağır vuruş (basılı tut: doldur) |
| Sağ tık | Çekici fırlat, geri çağır |
| E | Yıldırım çağır (basılı tut: ışın) |
| F | Kalkan |
| Q | Girdap |
| R | En güçlü saldırı |
| 1, 2, 3, V | Hikâyede açılan güçler |
| Shift | Atıl (iki kez: takla) |
| Boşluk | Zıpla, iki kez: uç |
| C | Uçarken alçal |
| Tab | Düşmana kilitlen |
| G | Thor'un gelişimi: seviye, güç ve zırh |
| J | Hikâye akışı: görevler ve yan görevler |
| K | Keşifler |
| Enter | Konuşmada sıradaki söz; basılı tut: sahneyi geç |
| Esc | Duraklat |

Gamepad de çalışır.

## Geliştirme

Oyun derleme istemez; klasörü bir web sunucusuyla açmak yeter:

```bash
npx serve .
```

Masaüstü uygulaması olarak çalıştırmak için:

```bash
cd masaustu && npm ci && npm run baslat
```

**Yeni sürüm:** `masaustu/package.json` içindeki sürümü artır, `SURUM.md` dosyasını yaz, `v2.0.0` gibi bir etiket gönder. GitHub kurulum dosyasını Windows'ta derler, kurup dener, sorun yoksa sürüm olarak yayımlar.

- `js/` oyun kodu: `g01.js` … `g10.js` görevler, `gson.js` iki son, `gortak.js` görev çatısı, `sehir.js`, `golge.js`, `lab.js`, `fabrika.js`, `kale.js`, `asgardEk.js` mekânlar
- `data/` modeller, sesler ve müzik
- `tools/` modelleri, senaryoyu ve sesleri üreten betikler; `tools/senaryo2/` senaryonun veri hâli
- `masaustu/` Windows uygulaması ve kurulum dosyası

## Kaynaklar

- [three.js](https://threejs.org) (MIT)
- Beden ve yüz tabanı: MakeHuman (CC0), Anny, NAVER (Apache 2.0)
- Yazı tipleri: Philosopher, Saira Semi Condensed (OFL 1.1)
- Seslendirme, müzik, ses efektleri ve haykırışlar: [ElevenLabs](https://elevenlabs.io) (hazır sesler)

Karakter tasarımları ve dünyalar özgündür. Thor, Odin, Loki, Heimdall ve Tyr kuzey söylencelerinden esinlenir.
