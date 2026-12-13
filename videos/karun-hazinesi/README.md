# Karun Hazinesi: İki Kez Çalınan Denizatı (Shorts / Reels / TikTok)

"Tall tale" tarzında dikey bir bilgi videosu: low-poly **3D mekânlar** (Three.js) içinde
**2D yuvarlak kafalı çizgi karakterler**, geniş açılı lens efekti, kelime kelime beliren
kalın altyazılar, Türkçe seslendirme, sentez müzik ve ses efektleri. Her şey kodla üretilir.
Harici görsel, müzik ya da stok video kullanılmaz.

- Final video: `output/karun-hazinesi-short.mp4` (1080×1920, 30 fps, ~90 sn, -14 LUFS)
- Kapak: `output/kapak.jpg`
- Başlık, açıklama, etiketler ve kaynak listesi: `output/paylasim.md`

## Nasıl çalışıyor

| Adım | Dosya | Ne yapar |
|---|---|---|
| Metin | `script.json` | Cümleler; her cümlenin hangi sahnede geçtiği, ekranda yazan (`cap`) ve okunan (`say`) hali. `|` dramatik duraklama ekler |
| Ses | `tools/tts.py` | Piper (tr_TR-fahrettin-medium) ile her cümleyi ayrı seslendirir, kelime zamanlarını tahmin eder → `build/timeline.json` |
| Görüntü | `web/` | `main.js` motor (lens, whip-blur geçiş, altyazı), `toon.js` 2D karakterler, `props.js` 3D objeler, `shots.js` 15 sahne |
| Render | `tools/render.js` | Headless Chromium'da `renderAt(t)` ile kare kare çizer, 4 paralel işçi + ffmpeg |
| Müzik/efekt | `tools/audio.py` | Karplus-Strong pluck, davul, pad, ~25 efekt (whoosh, mühür, gök gürültüsü, tokmak…), konuşma altında ducking |

Zamanlama tamamen sese bağlı. Bir cümleyi değiştirip yeniden build alınca sahneler,
altyazılar ve efektler kendiliğinden yeni süreye uyar. Sahne olayları kelimelere
bağlanır, örneğin `ctx.at('letter', 'sahte')` "sahte" kelimesinin okunduğu anı verir.

## Yeniden üretmek

Bu video artık ortak motoru kullanıyor (depo kökündeki README'ye bakın):

```bash
npm install                                  # three.js + fontlar (kökte)
pip install piper-tts onnx sherpa-onnx scipy numpy
engine/tools/build.sh videos/karun-hazinesi  # ses -> kareler -> müzik/efekt -> MP4
```

Not: `output/` içindeki MP4 eski hattın (fahrettin sesi) ürünüdür; yeniden
üretilirse `script.json`'daki ses ve yeni ses kontrolleri kullanılır.
