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

```bash
cd karun-hazinesi
npm install                      # three.js + fontlar
pip install piper-tts scipy numpy
WORKERS=4 bash tools/build.sh    # ~35 dk (CPU, SwiftShader)
```

Tek kare önizleme: `node tools/render.js stills 5.9 32.9 65` → `build/stills/`.

Yeni bir hikâye için `script.json`'u yazın ve `web/shots.js`'e sahneleri ekleyin.
Karakter kataloğu (`toon.js` → `SPECS`) ve obje kütüphanesi (`props.js`) olduğu gibi kullanılabilir.
