# Durum: kaldığımız yer (2026-12-14)

| # | Aşama | Durum |
|---|---|---|
| 0 | Brief | ✅ `brief.md` |
| 1 | Trend araştırması | ✅ `studio/trends.md` |
| 2 | Konu avı (güncel / para / gündelik) | ✅ `topics_guncel.md`, `topics_para.md`, `topics_gundelik.md` |
| – | Seslendirme araştırması | ✅ `studio/voice_research.md` |
| 3 | Kısa liste | ✅ `shortlist.md` |
| 4 | 6 senaryo | ✅ `scripts.md` |
| 5 | Jüri + doğrulama | ✅ `judging_*.md`, `factcheck.md`, `decision.md`: **B (Fatih ve domates) oy birliğiyle** |
| 6 | Revizyon | ✅ `final_script.md` |
| 8 | Storyboard | ✅ `storyboard.md` |
| 7 | Seslendirme | ⏸ **TTS servisi seçimi + API anahtarı bekleniyor** (kullanıcı bilgisayara dönünce) |
| 9–13 | Animasyon → QA → miks → son izleme → teslim | ⏸ bekliyor |

## Döndüğünde
1. Kullanıcı senaryoyu ve storyboard'u onaylar (ya da başka bir senaryo seçer).
2. `voice_research.md` → ElevenLabs (1. tercih) ya da Gemini (yedek) için hesap + anahtar, güvenli formla.
3. Ses testi: aynı metni 2 servis × 2 ses ile oku, kör dinleme ile seç.
4. Claude: animasyon (yeni karakterler: Fatih, domates ve sebze çetesi, Kolomb, aşçı, genç) → render → QA → teslim.

## Önemli not
Sülün Osman videosundaki `dfki` Piper sesi CC BY-NC-SA lisanslı (ticari kullanım yok):
para kazanan bir kanalda kullanılmamalı. Yeni ses seçilince eski videolar da yeniden seslendirilebilir.
