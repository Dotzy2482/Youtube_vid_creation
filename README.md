# Youtube_vid_creation

Kodla üretilen kısa dikey videolar (YouTube Shorts / Instagram Reels / TikTok).
Ortak motor `engine/` içinde, her video `videos/<slug>/` klasöründe.

| Video | Konu | Dosya |
|---|---|---|
| [sulun-osman](videos/sulun-osman/) | Galata Kulesi'ni "satan" dolandırıcı Sülün Osman (60 sn) | [sulun-osman-short.mp4](videos/sulun-osman/output/sulun-osman-short.mp4) |
| [karun-hazinesi](videos/karun-hazinesi/) | Karun Hazinesi ve iki kez çalınan Kanatlı Denizatı broşu (90 sn) | [karun-hazinesi-short.mp4](videos/karun-hazinesi/output/karun-hazinesi-short.mp4) |

## Yapı

```
engine/
  tools/tts.py       Piper TTS, her satır için birkaç deneme + Whisper ile kontrol, kelime zamanlamaları
  tools/trtext.py    Türkçe metin normalizasyonu (sayılar, ekler, sözlük)
  tools/asr.py       Whisper (sherpa-onnx) ile "ne duyuldu" kontrolü
  tools/render.js    Headless Chromium'da kare kare çizim; sheet / stills / check / video modları
  tools/audio.py     Sentez müzik + efektler + ses zinciri, anlatımın altına miks
  tools/build.sh     Hepsi bir arada: engine/tools/build.sh videos/<slug>
  web/               Three.js sahne motoru, karakterler (toon.js), İstanbul dekorları (city.js)
  lexicon_tr.json    Telaffuz düzeltmeleri
videos/<slug>/
  script.json        Metin, ses ayarları, anahtar kelimeler, müzik bölümleri
  shots.js           Sahneler
  output/            Final MP4, kapak, paylaşım metni ve kaynaklar
.claude/skills/short-video/
  SKILL.md           Yeni video yaparken izlenen yöntem (yazım, ses, yönetmenlik, QA)
  LESSONS.md         Her videodan öğrenilenler
  TOPICS.md          Konu bankası
```

## Kurulum

```bash
npm install                       # three + fontlar (Playwright/Chromium ayrıca kurulu olmalı)
pip install piper-tts onnx sherpa-onnx numpy scipy pillow
engine/tools/build.sh videos/sulun-osman
```

Ses modeli ve Whisper modeli ilk çalıştırmada `.cache/` içine iner.
