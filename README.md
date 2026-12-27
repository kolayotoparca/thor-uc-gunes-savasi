# Thor: Üç Güneş Savaşı

Tek kişilik, üç boyutlu aksiyon oyunu. Thor, Asgard'da Heimdall ve Tyr ile çay içerken dünyaları söndüren dev Sentineller belirir. Bifröst onu istila altındaki bir evrene indirir; yolun sonunda Viktor bekler. 28 bölüm, yaklaşık 60 dakika hikâye, sekiz yan hikâye. İngilizce seslendirme, Türkçe altyazı.

## İndir ve oyna

**[Windows kurulum dosyasını indir](https://github.com/kolayotoparca/thor-uc-gunes-savasi/releases/latest/download/Thor-Uc-Gunes-Savasi-Kurulum.exe)** (Windows 10/11, 64 bit)

1. İndirdiğin dosyaya çift tıkla.
2. Windows uyarı verirse "Ek bilgi", sonra "Yine de çalıştır"a bas. Dosyada ücretli yayıncı imzası yok.
3. Oyunu masaüstündeki kısayoldan aç. İnternet gerekmez. F11 tam ekranı açıp kapatır.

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
| J | Hikâye akışı: açılan bölümler |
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

**Yeni sürüm:** `masaustu/package.json` içindeki sürümü artır, `SURUM.md` dosyasını yaz, `v1.0.2` gibi bir etiket gönder. GitHub kurulum dosyasını Windows'ta derler, kurup dener, sorun yoksa sürüm olarak yayımlar.

- `js/` oyun kodu, `data/` modeller, sesler ve müzik
- `tools/` modelleri ve sesleri üreten betikler
- `masaustu/` Windows uygulaması ve kurulum dosyası

## Kaynaklar

- [three.js](https://threejs.org) (MIT)
- Beden ve yüz tabanı: MakeHuman (CC0), Anny, NAVER (Apache 2.0)
- Yazı tipleri: Philosopher, Saira Semi Condensed (OFL 1.1)
- Seslendirme: Kokoro-82M (Apache 2.0)
- Ses efektleri ve haykırışlar: [ElevenLabs](https://elevenlabs.io)

Hikâye, karakterler ve dünyalar özgündür. Thor, Odin, Freya, Tyr, Heimdall, Loki, Skadi, Sigrun ve Vidar kuzey söylencelerinden; Umay, Asena ve Ülgen Türk söylencelerinden esinlenir.
