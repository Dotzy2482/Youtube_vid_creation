# Stüdyo süreci: bir video nasıl üretilir

Her video aynı sırayla, farklı "çalışanlar" (agent'lar) tarafından üretilir.
Ana Claude **yapımcı ve yönetmen**dir: brief'i yazar, işleri dağıtır, kapılarda
karar verir, motoru (animasyon/render) çalıştırır. Değerlendirme yapan
agent'lar üretimi yapanla aynı kişi değildir, böylece kimse kendi işine not vermez.

Bir üretim turunun tüm dosyaları `studio/runs/<tarih>/` altında durur,
kazanan video `videos/<slug>/` klasörüne geçer. Agent görev tanımları
`.claude/agents/*.md` içindedir.

## Hedef format (her turda yeniden sorgulanır)

- Süre **30–45 sn** (en fazla ~110 konuşulan kelime). Kısa = daha yüksek % izlenme.
- İlk **1,5 sn**: kaydırmayı durduran tek cümle + güçlü ilk kare.
- Her **2–3 sn** yeni bilgi ya da görsel değişim; boş cümle yok.
- Konu: **Türkiye ile ilgili, güncel veya "bunu bilmiyordum" dedirten** bilgi. Hikâye şart değil.
- Ses: **doğal, duygulu, insan gibi**; doğru yerde nefes ve vurgu.
- Son: izleyiciyi yoruma ya da tekrar izlemeye iten tek cümle.

## Aşamalar

| # | Aşama | Kim | Çıktı | Kapı (geçmeden ilerlenmez) |
|---|---|---|---|---|
| 0 | **Brief** | Yapımcı | `brief.md` | format, süre, hedef kitle, ton yazılı |
| 1 | **Trend araştırması** | `trend-analyst` | `studio/trends.md` (ortak, her ~5 videoda güncellenir) | her iddianın kanıt linki var |
| 2 | **Konu avı** | 3× `topic-scout` paralel, farklı açılar | `topics_<açı>.md` | her konu: kanca + 2 kaynak + "neden şimdi" |
| 3 | **Kısa liste** | Yapımcı | `shortlist.md` (8–10 konu) | siyaset, trajedi, karalama yok |
| 4 | **Senaryolar** | Baş yazar (ana Claude) | `scripts.md` (5–6 senaryo, A–F) | her biri 30–45 sn, formüle uygun |
| 5 | **Jüri + doğrulama** | 3× `script-judge` (farklı bakış açıları, kör) + `fact-checker` paralel | `judging.md`, `factcheck.md` | kazanan = ağırlıklı toplam puan; doğrulamadan geçemeyen elenir |
| 6 | **Revizyon** | Yapımcı | `final_script.md` | jürinin ilk 3 notu uygulanmış; ses yönergesi eklenmiş |
| 7 | **Seslendirme** | Ses yönetmeni: Gemini TTS (doğal, yönlendirilebilir ses) | `videos/<slug>/build/narration.wav` | Whisper hatası ≤ %3, `voice-judge` doğallık ≥ 8/10, duraklamalar doğru |
| 8 | **Storyboard** | Yönetmen | `storyboard.md` | her 2–3 sn bir görsel fikir, metinle eşleşmiş |
| 9 | **Animasyon** | Animatör (motor) | `shots.js`, kontak sayfası | `render.js check` temiz |
| 10 | **Görsel QA** | `frame-qa` (kareleri görerek) | `qa.md` | kırpılma, iç içe geçme, okunmayan yazı yok |
| 11 | **Miks ve master** | `audio.py` | `mix.wav`, MP4 | −14 LUFS, final miks Whisper hatası ≤ %6 |
| 12 | **Son izleme** | `final-reviewer` | `review.md` | "yayınla" kararı; değilse 9'a dön |
| 13 | **Teslim** | Yapımcı | `output/` + `LESSONS.md` + commit | paylaşım kiti, kaynaklar, dersler yazılı |
| 14 | **Yayın sonrası** | Kullanıcı + Yapımcı | `LESSONS.md` | izlenme, ortalama izlenme süresi, % izlenme, kaydırma oranı not edilir |

## Jüri rubriği (1–10, ağırlıklı)

| Ölçüt | Ağırlık | Soru |
|---|---|---|
| Kanca | ×2 | İlk cümle, akışta kaydıran birini durdurur mu? |
| Elde tutma | ×2 | Her cümle bir sonrakini merak ettiriyor mu, sarkma var mı? |
| Yenilik | ×1,5 | "Bunu bilmiyordum" etkisi, güncellik |
| Netlik | ×1 | Tek dinleyişte anlaşılır, doğal Türkçe |
| Paylaşım/yorum | ×1 | Birini etiketler ya da yorum yazar mıyım? |
| Görsel potansiyel | ×1 | Animasyonla güçlü kareler çıkar mı? |
| Seslendirme | ×1 | Konuşma dili, nefes yerleri, duygu fırsatı |
| Doğruluk riski | ×1 | Düşük risk = yüksek puan |

Senaryolar jüriye **karışık sırayla ve yazarı belirtilmeden** verilir. Üç juri
üyesi farklı bakar: (1) viral kısa video stratejisti, (2) hedef izleyici
(18–30 yaş, Türkiye, telefonda kaydıran biri), (3) editör (anlaşılırlık ve doğruluk).

## Ses kuralları

- Ana ses: Gemini TTS, Türkçe, tek seferde tüm metin (cümleler arası doğal akış).
  Stil yönergesi metinle birlikte verilir (enerji, merak, vurgulanacak kelimeler).
- 3–4 take üretilir; her take: Whisper ile telaffuz + `voice-judge` (Gemini dinler)
  ile doğallık, duygu, duraklama puanı. En iyi take seçilir.
- Kelime zamanlamaları sesten çıkarılır (altyazı ve görsel vurgular için).
- Piper yalnızca taslak/zamanlama yedeğidir, yayına çıkmaz.

## Dosya düzeni

```
studio/trends.md                 ortak format çalışması (her ~5 videoda güncellenir)
studio/runs/<tarih>/brief.md
studio/runs/<tarih>/topics_*.md
studio/runs/<tarih>/shortlist.md
studio/runs/<tarih>/scripts.md
studio/runs/<tarih>/judging.md, factcheck.md, decision.md
studio/runs/<tarih>/final_script.md, storyboard.md, qa.md, review.md
videos/<slug>/                    kazanan videonun motor dosyaları ve çıktısı
```
