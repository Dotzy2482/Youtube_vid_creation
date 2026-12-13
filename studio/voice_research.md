# Seslendirme / TTS araştırması: doğal, duygulu Türkçe anlatıcı (2026-12-13)

**Sorun:** Piper (yerel) robot gibi, duygusuz, duraklamaları yanlış yerde (bkz. `studio/runs/2026-12-13/brief.md`).
**Hedef:** Enerjik, gerçek bir Türk anlatıcı gibi duyulan bir ses. Altyazı için kelime zaman damgası, ayda yaklaşık 60 video × 45 sn, ticari kullanım (para kazanılan kanal).

> **Yöntem notu:** Bu oturumda WebFetch, `elevenlabs.io` ve `learn.microsoft.com` alan adlarına erişemedi. Bu yüzden resmi sayfalar doğrudan okunamadı; bilgiler arama sonucu özetlerinden ve kaynak bağlantılarından derlendi. **Fiyatların hepsi satın almadan önce resmi fiyat sayfasında teyit edilmeli.** Türkçe için bağımsız bir *dinleme* testi (MOS, kör tercih) **bulunamadı**. Türkçeye özel nicel kanıtların çoğu anlaşılırlık ölçüsü (WER), doğallık ölçüsü değil.

---

## 0. Kısa sonuç

| | Seçim | Neden |
|---|---|---|
| **1. tercih** | **ElevenLabs, Eleven v4** (yedek model: `eleven_multilingual_v2`) + Voice Library'den **ana dili Türkçe olan** bir anlatıcı sesi | Türkçe ses kütüphanesi en geniş olan sağlayıcı. Duygu etiketleri var, **zaman damgalı API** var, ücretli planda **ticari lisans açıkça** veriliyor. Türk içerik üreticileri Reels seslerini en sık buna bağlıyor. |
| **Yedek** | **Google Gemini 3.8 Flash TTS** (repo planında zaten var) | Doğal dille stil yönlendirme, Türkçe GA, çok ucuz (ayda yaklaşık $5). Zaman damgası **yok**, bu yüzden zorunlu hizalama (forced alignment) gerekir. |
| **Ücretsiz** | **Azure Speech F0, `tr-TR-AhmetNeural` / `tr-TR-EmelNeural`** | Ayda 0,5 milyon karakter ücretsiz, SSML ile duraklama ve hız kontrolü, **WordBoundary** ile kelime zamanları. Duygu sınırlı ama Piper'dan bir kuşak ileride (doğrulanmadı, kulakla test edilmeli). GPU varsa alternatif: **OmniVoice** (Apache-2.0) veya **Chatterbox Multilingual** (MIT), yerel ve ücretsiz. |

**Karar kuralı:** İlk hafta aynı 3 senaryo ElevenLabs v4 (2 Türk sesi) ve Gemini 3.8 (2 ses) ile üretilsin. Kullanıcı ve kız arkadaşı **kör dinlesin** (enerji, doğallık, duraklama, telaffuz için 1–10 puan), Whisper WER ile de kontrol edilsin. Kazanan ana ses olur. Kanıt eşit derecede zayıf olduğu için kulak testi son sözü söyler.

**Acil lisans uyarısı:** Şu an kullanılan **Piper `tr_TR-dfki-medium` sesinin veri lisansı CC BY-NC-SA 4.0, yani ticari kullanım yasak** ([HF model kartı](https://huggingface.co/rhasspy/piper-voices/blob/6fb8245d6d27fef8988272e0c8e9f5018da1bbbf/tr/tr_TR/dfki/medium/MODEL_CARD), [SSD Nodes](https://www.ssdnodes.com/learn/open-source-turkish-tts-models-compared)). Kanal para kazanıyorsa veya kazanacaksa bu ses yayında kullanılmamalı. `fahrettin` sesinin lisansı: **doğrulanmadı**.

---

## 1. Karşılaştırma tablosu

Maliyet varsayımı (kendi tahminim, **doğrulanmadı**): 45 sn Türkçe anlatım ≈ 75–110 kelime ≈ **~800 karakter**. Ayda 60 video, tek take ile ≈ 48 bin karakter / 45 dk ses. **4 take ile** (STUDIO.md'deki 3–4 take kuralı) ≈ 192 bin karakter / 180 dk ses.

| Seçenek | Türkçe doğallık (kanıt) | Duygu / duraklama kontrolü | Kelime zaman damgası | API | Aylık maliyet (4 take / 1 take) | Ticari lisans | Kurulum |
|---|---|---|---|---|---|---|---|
| **ElevenLabs Eleven v4** | Türkçe "İstanbul aksanı" sesleri v4 ile listeleniyor ([EL TR](https://elevenlabs.io/text-to-speech/turkish)). Ana dili Türkçe olan onlarca kütüphane sesi var ([json2video](https://json2video.com/ai-voices/elevenlabs/languages/turkish/)). Freya-TR-Eval WER %1,43 (ikincil aktarım, **doğrulanmadı**, [Alania-2](https://arxiv.org/pdf/2611.13845)). Bir tabloda UTMOS 3,30 (UTMOS İngilizce eğitimli bir vekil ölçü, temkinli okunmalı) ([Antalia-2](https://arxiv.org/pdf/2611.13811), [uyarı](https://huggingface.co/datasets/freyavoice/freya-tr-eval)) | Satır içi etiketler sıralı ve yığılabilir ([TechCrunch](https://techcrunch.com/2026/09/28/elevenlabs-new-v4-speech-model-supports-more-expression-control-and-90-languages/)), noktalama ile tempo | **Var:** `convert/stream with timestamps` v4'te ([changelog](https://elevenlabs.io/docs/changelog/2026/9/28)). Karakter düzeyinde, kelimeye gruplanır ([API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps)) | REST, Python SDK | API $0,08/1K karakter ([eesel](https://www.eesel.ai/blog/eleven-v4-pricing)), yani **≈$15 / ≈$4**. Veya Creator $22/ay ([Quiq](https://quiq.com/blog/elevenlabs-pricing/)) | **Ücretli planlarda var, ücretsizde yok** ([EL yardım](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)) | Kolay |
| **ElevenLabs Multilingual v2** | Türkçe, 29 dillik listede ([EL diller](https://elevenlabs.io/docs/help-center/other/what-languages-do-you-support)). Bir R10 kullanıcısı 40 sn'lik seste aksanın ortada kaydığını yazmış (2024, eski model) ([R10](https://www.r10.net/off-topic/3949647-elevenlabs-kullanmayi-bile-acil-bakabilir-mi.html)) | Duygu etiketi yok, ayarlar ile (stability/style); `<break>` desteği **doğrulanmadı** | Var (aynı uç nokta) | Var | $0,08–0,10/1K ([Puter](https://developer.puter.com/tutorials/elevenlabs-api-pricing/)), yani ≈$15–19 / ≈$4–5 | Ücretli planda var | Kolay |
| **Gemini 3.8 Flash TTS** | Türkçe destekli, 130 dil ([model sayfası](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash-tts)). Freya-TR-Eval WER %1,23 ([Antalia-2](https://arxiv.org/pdf/2611.13811)). Voice Arena'da öne çıktığı diller arasında Türkçe **yok** ([Google blog](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-8-text-to-speech/)) | **En güçlü yönlendirme:** doğal dil stil istemi + ses etiketleri ([Cloud dokümanı](https://docs.cloud.google.com/text-to-speech/docs/gemini-tts)). 3.1'de etiketler yalnızca İngilizce ([blog](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-flash-tts)) | **Yok.** Topluluk özellik talebi açık ([forum](https://discuss.ai.google.dev/t/feature-request-word-character-timestamps-for-gemini-tts-output-caption-sync/186189)). Zorunlu hizalama gerekir | Gemini API / Vertex | $9/M ses token'ı (31.12.2026'ya kadar), sonra **$18/M**, 25 token/sn ([fiyat](https://cloud.google.com/text-to-speech/pricing)), yani **≈$4,9 / ≈$1,2** | Google çıktının sahipliğini talep etmiyor. Ücretsiz katmanda veriler eğitimde kullanılabilir ([şartlar](https://ai.google.dev/gemini-api/terms_preview)) | Kolay–orta |
| **Gemini 3.8 Flash-Lite TTS** | 101 dil (Türkçe dahil olduğu **doğrulanmadı**). Freya-TR-Eval WER %1,34 ([Antalia-2](https://arxiv.org/pdf/2611.13811)) | Aynı şema | Yok | Var | $6 sonra $12/M token ([fiyat](https://cloud.google.com/text-to-speech/pricing)), yani ≈$3,2 | Aynı | Kolay |
| **Google Chirp 3 HD** | tr-TR destekli ([doküman](https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd)). Bağımsız Türkçe test yok | `markup` alanında `[pause short]` vb. ([forum](https://discuss.google.dev/t/chirp3-hd-voices-dont-support-markup-field-in-long-audio-synthesis/185977)). Duygu istemi yok | `<mark>` güncel SSML listesinde yok ([sürüm notları](https://docs.cloud.google.com/text-to-speech/docs/release-notes)), **doğrulanmadı** | Cloud TTS | ~$30/M karakter ([fiyat](https://cloud.google.com/text-to-speech/pricing?hl=it)), yani ≈$5,8 / ≈$1,4 | Cloud şartları | Orta (GCP projesi) |
| **Azure Neural (Ahmet / Emel)** | Yalnız 2 tr-TR nöral ses ([Ahmet](https://techcommunity.microsoft.com/t5/azure-ai/azure-neural-text-to-speech-updates-51-new-voices-added-to-the/ba-p/1988418), [Emel](https://json2video.com/ai-voices/azure/voices/tr-tr-emelneural/)). "İstikrarlı ama ElevenLabs kadar ifadeli değil" (üçüncü taraf). Türkçe bağımsız test yok | SSML `prosody` / `break` güçlü. Stil (`express-as`) yalnız bazı seslerde, tr-TR için **doğrulanmadı** ([SSML](https://learn.microsoft.com/azure/ai-services/speech-service/speech-synthesis-markup-voice)) | **Var:** WordBoundary (nöral seslerde). **HD seslerde yok** ([HD dokümanı](https://learn.microsoft.com/azure/ai-services/speech-service/high-definition-voices)) | Speech SDK | **F0: ayda 0,5M karakter ücretsiz** ([fiyat](https://azure.microsoft.com/en-us/pricing/details/speech/)), yani **$0**. Ücretli tarife ~$15/M (**doğrulanmadı**) | Azure şartları (F0'da ticari kullanım **doğrulanmadı**) | Orta |
| **Azure HD / Dragon HD Omni** | tr-TR HD ses **bulunamadı**. Omni şimdilik ağırlıkla en-US / zh-CN ([MS Q&A](https://learn.microsoft.com/en-us/answers/a/12783644)) | HD 2.5 stil ve paralinguistik etiketler ([MS blog](https://techcommunity.microsoft.com/t5/microsoft-foundry-blog/azure-speech-neural-hd-text-to-speech-recent-voice-updates/ba-p/4505380)) | Omni'de var ([MS](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/-/4481288)) | Var | **doğrulanmadı** | — | Orta |
| **OpenAI gpt-4o-mini-tts** | Türkçe test yok. "Talimatları yok sayıyor" şikâyeti var ([forum](https://community.openai.com/t/openai-is-depreciating-gpt-4o-mini-tts-2025-03-20-you-cannot-do-that-until-you-fix-the-current-model-gpt-4o-mini-tts-2025-12-15-ignores-tts-intructions/1379604)) | `instructions` ile ton ([doküman](https://developers.openai.com/api/docs/guides/text-to-speech)) | Yok (**doğrulanmadı**) | Var | ~1,5 ¢/dk ([model](https://developers.openai.com/api/docs/models/gpt-4o-mini-tts)), yani ≈$2,7 | Var | **KULLANMA:** tts-1 ve gpt-4o-mini-tts **2027-01-06'da kapanıyor** ([deprecations](https://developers.openai.com/api/docs/deprecations), [mixed-news](https://mixed-news.com/en/openai-tts-replacement-gpt-realtime-2-1-mini-audio-speech-not-supported/)) |
| **MiniMax Speech 2.8** | Türkçe dil seçeneği var ([fal](https://fal.ai/models/fal-ai/minimax/speech-2.8-turbo/llms.txt)). Bağımsız Türkçe test yok. Bir Retell kullanıcısı Türkçe için MiniMax'e geçmiş ([Retell](https://community.retellai.com/t/turkish-tts-provider-issues/3220)) | Duygu tonu etiketleri ([Novita](https://blogs.novita.ai/minimax-speech-2-8-series-on-novita/)) | Kelime düzeyi iddiası tek kaynakta ([invideo](https://invideo.io/blog/minimax-ai-voice-models/)), **doğrulanmadı** | Var | HD $100/M, yani ≈$19; Turbo $60/M, yani ≈$11,5 | **doğrulanmadı** | Orta |
| **Cartesia Sonic 3.6** | Türkçe sayfası var ([Cartesia](https://cartesia.ai/languages/turkish)). Bağımsız test yok | Duygu kontrolü (ayrıntı **doğrulanmadı**) | Var ([AWS listesi](https://aws.amazon.com/marketplace/pp/prodview-w2bmik3jypagm)) | Var | Pro $5/ay 100K kredi, ~1 kredi/karakter, aşım $65/M ([fiyat](https://cartesia.ai/pricing)), yani ≈$11 / $5 | Pro ve üstünde | Kolay |
| **Fish Audio S2 Pro** | Türkçe listede ([Fish S2](https://fish.audio/s2/)). Test yok | Etiketler (**doğrulanmadı**) | **doğrulanmadı** | Var | $15/M UTF-8 bayt ([OpenRouter](https://openrouter.ai/fish-audio/s2-pro)), yani ≈$3 | Açık ağırlık araştırma lisanslı, ticari kullanım ayrı lisans gerektirir ([arXiv](https://arxiv.org/html/2603.08823)). API'nin ticari kullanımı **doğrulanmadı** | Orta |
| **Hume Octave 2** | **Türkçe yok** | — | — | **API 2026-11-13'te kapandı** ([Hume](https://dev.hume.ai/docs/text-to-speech-tts/overview)) | — | — | Elendi |
| **Inworld TTS 1.5 / Qwen Audio 3.0** | **Türkçe dil listesinde yok** ([Inworld](https://inworld.ai/blog/introducing-inworld-tts-1-5), [Qwen](https://www.marktechpost.com/2026/07/20/alibabas-tongyi-lab-releases-qwen-audio-3-0-tts-a-hosted-text-to-speech-model-in-flash-and-plus-tiers-across-16-languages/)) | — | — | — | — | — | Elendi |
| **PlayHT** | — | — | — | **Kapandı** (Meta, 2025) ([Stork](https://www.stork.ai/blog/playht-alternatives-2026)) | — | — | Elendi |
| **Amazon Polly Burcu** | Türkçe NTTS ([AWS](https://aws.amazon.com/about-aws/whats-new/2024/02/amazon-polly-neural-turkish-voice-burcu)). Generative sürümü yok | SSML | Speech marks (kelime) ([doküman](https://docs.amazonaws.cn/en_us/polly/latest/dg/output.html)) | Var | **doğrulanmadı** | AWS şartları | Orta |
| **CapCut / TikTok yerleşik TTS** | Türkçe ses listesi hesaba ve bölgeye göre değişiyor ([CapCut yardım](https://www.capcut.com/help/voice-options-missing)). TikTok'ta Türkçe TTS: **doğrulanmadı** | Yok denecek kadar az | API yok | **Yok** (otomasyona uygun değil) | Ücretsiz / Pro | "Commercial sounds" yalnız CapCut/TikTok'ta yayın için ([CapCut lisansı](https://www.capcut.com/clause/material-license-agreement)). YouTube için riskli | Elle |
| **Chatterbox Multilingual (açık)** | Türkçe destekli. Resemble V3 değerlendirmesinde Türkçe orta bantta (CER %1–5) ([Resemble](https://www.resemble.ai/resources/chatterbox-multilingual-v3-tts-with-embedded-watermarking-for-25-languages)) | Referans sesle klon. Aksan referanstan sızabilir, `cfg_weight=0` önerisi ([README](https://huggingface.co/ResembleAI/chatterbox/blob/main/README.md)). Duygu abartı ayarı **doğrulanmadı** | Yok, hizalama gerekir | Yerel | $0 (+GPU) | **MIT** (NVIDIA kartında ayrı anlaşma notu var) ([NVIDIA](https://build.nvidia.com/resembleai/chatterbox-multilingual-tts/modelcard)). Çıktıya görünmez filigran ekleniyor | Zor (GPU) |
| **OmniVoice (açık)** | Bir Türkçe incelemede çıktı "temiz ve doğal" ama ElevenLabs'ten daha az tutarlı ([Techsy](https://techsy.io/tr/blog/omnivoice-incelemesi-elevenlabs-acik-kaynak-alternatifi)) | Sıfır-atış klon | Yok | Yerel | $0 (~8 GB VRAM) | Apache-2.0 (bir kaynak "lisansı dikkatle okuyun" diyor) ([HF](https://huggingface.co/k2-fsa/OmniVoice)) | Zor |
| **FreyaTTS-small / EMA Lightning (Türkçe odaklı, açık)** | Freya WER %8,0 ([Freya](https://huggingface.co/freyavoice/Freya-TTS)). EMA Lightning WER %1,04, tek ses ([Antalia-2](https://arxiv.org/pdf/2611.13811), [AlphaSignal](https://alphasignal.ai/news/ema-lightning-beats-elevenlabs-on-turkish-speech-in-just-34-mb)) | Duygu kontrolü yok / sınırlı | Yok | Yerel | $0 | Apache-2.0. EMA'nın eğitim verisi kökeni belirsiz ([SSD Nodes](https://www.ssdnodes.com/learn/open-source-turkish-tts-models-compared)) | Orta |
| **XTTS-v2 / F5-TTS-Turkish / Trendyol-TTS** | Freya'da XTTS WER %11,1, F5 %24,3 ([Freya](https://huggingface.co/papers/2607.09530)) | Klon | Yok | Yerel | $0 | XTTS: **ticari değil** (CPML) ([HF](https://huggingface.co/coqui/XTTS-v2/discussions/65)). F5-TR: **CC-BY-NC** ([HF](https://huggingface.co/marduk-ra/F5-TTS-Turkish/blob/main/README.md)). Trendyol: lisans belirsiz, yalnız araştırma ([HF](https://huggingface.co/niobures/Trendyol-TTS)) | Elendi (ticari) |
| **Piper dfki (şu anki)** | Anlaşılırlık iyi (WER %4,4 ([Freya](https://huggingface.co/papers/2607.09530)); bizde %7,4) ama robotik | Yok | Var (fonem hizalama) | Yerel | $0 | **CC BY-NC-SA, ticari değil** | — |

---

## 2. Sağlayıcı ayrıntıları

### ElevenLabs
- **Eleven v4** 2026-09-28'de çıktı. "En duygulu model", 90+ dil, etiketler yığılabiliyor ve sırayla uygulanıyor ([TechCrunch](https://techcrunch.com/2026/09/28/elevenlabs-new-v4-speech-model-supports-more-expression-control-and-90-languages/), [EL blog](https://elevenlabs.io/blog/eleven-v4)). En büyük kalite artışı Japonca, Portekizce ve Çince'de; **Türkçe için ayrıca bir iddia yok**.
- Dokümana göre v4 "neredeyse her durumda v3'ten iyi". Ama bir sesin ana aksanını başka dile taşıyorsanız önce test etmeniz isteniyor ([EL v4 doküman](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4)). **Ana dili Türkçe olan bir ses seçersek bu risk küçülür.**
- **Türkçe sesler:** İstanbul aksanlı Doga, Fatih Yıldırım, Cavit Pancar vb. ([EL TR](https://elevenlabs.io/text-to-speech/turkish)). Belgesel ve anlatı için Yunus, Can, Ömer Temizbaş; enerjik seslerden Miraç, Adilcan Demirel ([json2video](https://json2video.com/ai-voices/elevenlabs/voices/Q5n6GDIjpN0pLOlycRFT), [famulor](https://www.famulor.io/voices/elevenlabs/languages/tr)). Bunlar üçüncü taraf açıklamaları; mutlaka dinlenmeli.
- **Kütüphane sesi riski:** Sahibi paylaşımı kaldırırsa erişim, ayarlanan bildirim süresi kadar (30 gün – 2 yıl) devam eder. Bildirim süresi yoksa erişim **hemen** kesilir. `disable_at_unix` alanıyla kontrol edilebilir. **Ücretsiz katmanda kütüphane sesleri API'de kullanılamaz** ([EL notice period](https://elevenlabs.io/docs/help-center/product/voices/voice-library/what-is-a-notice-period)).
- **Zaman damgası:** `POST /v1/text-to-speech/{voice_id}/with-timestamps` ses + `alignment` (karakter başlangıç ve bitişleri) döndürür ([API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps)). Kelimeler boşluklara göre gruplanır. Ayrıca **Forced Alignment** API'si var: mevcut ses + metinden kelime zamanları üretir, STT fiyatından ücretlenir ([EL FA](https://elevenlabs.io/docs/overview/capabilities/forced-alignment)). Türkçe desteği **doğrulanmadı**.
- **Sayılar:** Çok dilli modeller İngilizce fonetik eğilimli. Sayıları, tarihleri ve kısaltmaları **yazıyla** yazın ([EL yardım](https://help.elevenlabs.io/hc/en-us/articles/14888917355409-Why-are-numbers-dates-symbols-and-acronyms-not-properly-pronounced-or-spoken-in-the-correct-language)). Türkçe sayıların İngilizce okunduğu bir rapor var ([Vapi](https://vapi.ai/community/m/1447889126128091186)). Bizim `trtext.py` normalizer'ı burada da kullanılmalı.
- **Fiyat:** v4 API $0,08/1K karakter. Lansman indirimi 12 Ekim 2026'da bitti ([eesel](https://www.eesel.ai/blog/eleven-v4-pricing)). Creator planı $22/ay ([Quiq](https://quiq.com/blog/elevenlabs-pricing/)), 121K kredi ([Medium](https://ai.plainenglish.io/elevenlabs-in-2026-the-shared-credit-pool-that-turns-121-000-credits-into-one-afternoon-0511c5c35081)); kaynaklar çelişiyor, **resmi sayfada teyit edilmeli**. Her yeniden üretim kredi harcar.
- **Kullanıcı yorumları:** Technopat'ta bir kullanıcı ücretsiz seslerin biraz robotik, premium seslerin kaliteli olduğunu yazmış ([Technopat](https://www.technopat.net/sosyal/mesaj/30792469/)). Trustpilot'ta bozuk veya gürültülü çıktı şikâyetleri aktarılıyor ([Pollo](https://pollo.ai/tr/hub/best-elevenlabs-alternatives)).

### Google
- **Gemini 3.8 Flash TTS** (`gemini-3.8-flash-tts`) Google'ın en yeni amiral TTS modeli. 130 dil, WAV çıktı. 3.1 preview artık "legacy" ([model sayfası](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash-tts), [3.1 sayfası](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-tts-preview)).
- **Bilinen sorunlar:** Uzun metinde ses kimliği yaklaşık her 500 token'da kayabiliyor ([forum](https://discuss.ai.google.dev/t/gemini-3-8-flash-tts-voice-changes-every-500-input-tokens-on-long-text-internal-chunking/191419)); 45 sn'lik metin için risk düşük. Neredeyse sessiz çıktı raporları var ([forum](https://discuss.ai.google.dev/t/gemini-3-1-flash-tts-preview-generates-near-silent-audio-despite-finish-reason-stop/179259)), bu yüzden her take'te sessizlik ve WER kontrolü şart. Türkçede Live API modelinde "Emre → Emir" ve kelime atlama raporu var (dolaylı kanıt) ([forum](https://discuss.ai.google.dev/t/turkish-voice-degrades-to-robotic-tone-in-12-2025-model-and-3-1-preview-has-phonetic-skipping-errors-e-g-emre-emir/142851)).
- **Ücretsiz katman çok küçük:** 3.8 için ~10 istek/gün bildirildi ([forum](https://discuss.ai.google.dev/t/ai-studio-generate-speech-gemini-tts-11-3/198051)), **doğrulanmadı**. Ücretsiz katmanda girdi ve çıktılar Google'ın ürün geliştirmesinde kullanılabilir ve insanlar tarafından okunabilir. Faturalandırma açılınca bu uygulanmaz ([şartlar](https://ai.google.dev/gemini-api/terms_preview)).
- **Chirp 3 HD:** Türkçe var. Duraklama `markup` alanındaki etiketlerle; noktalama tempo aracı ([doküman](https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd)). Stil istemi yok, Gemini'den daha "düz".

### Microsoft Azure
- tr-TR'de **yalnız iki** standart nöral ses var: Ahmet (erkek) ve Emel (kadın). tr-TR HD / Dragon HD ses **bulunamadı**. Dragon HD Omni çok dilli ama erişilebilir yereller sınırlı ([HD dokümanı](https://learn.microsoft.com/azure/ai-services/speech-service/high-definition-voices), [Q&A](https://learn.microsoft.com/en-us/answers/a/12783644)).
- **WordBoundary** nöral seslerde var, HD seslerde **yok** (aynı kaynak). SSML `<prosody rate/pitch>` ve `<break time="300ms"/>` ile duraklama tam kontrol edilir (genel SSML yeteneği; tr-TR stil listesi **doğrulanmadı**).
- F0 ücretsiz katmanı ayda 0,5M nöral karakter veriyor ([fiyat](https://azure.microsoft.com/en-us/pricing/details/speech/)); bizim ihtiyacımız ~0,2M.

### OpenAI
- `tts-1`, `tts-1-hd` ve `gpt-4o-mini-tts` **2027-01-06'da kapanıyor**. Önerilen yedek `gpt-realtime-2.1-mini`, `/v1/audio/speech` uç noktasını desteklemiyor (tek kaynak) ([deprecations](https://developers.openai.com/api/docs/deprecations), [mixed-news](https://mixed-news.com/en/openai-tts-replacement-gpt-realtime-2-1-mini-audio-speech-not-supported/)). **Yeni bir boru hattı için uygun değil.**

### Türk "ilginç bilgiler" kanalları ne kullanıyor?
- **Kanal bazında kanıt bulunamadı, doğrulanmadı.** Dolaylı işaretler:
  - R10'da bir Reels sesini soran kullanıcıya verilen yanıtlar sesi ElevenLabs'e bağlıyor (2023) ([R10](https://www.r10.net/off-topic/3842708-bu-ses-hangi-yapay-zekaya-ait.html)).
  - Technopat'ta ücretsiz Türkçe erkek ses için "Google AI Studio TTS en iyisi, ama günlük kota var" önerisi ([Technopat](https://www.technopat.net/sosyal/mesaj/30792469/)).
  - R10'da (2025) uzun Türkçe anlatım için ElevenLabs'e daha ucuz alternatif olarak Google Cloud ve Azure önerilmiş ([R10](https://www.r10.net/youtube-acemi/4589797-youtube-yapay-zeka-video-sesi-bulma-post1089967249.html)).
  - CapCut ve TikTok yerleşik Türkçe seslerin yaygınlığı: **doğrulanmadı**.

---

## 3. İzleyicinin şikâyet ettiği şeyler, kaçınılacaklar
- **Robotik ve tekdüze ton, yanlış yerde duraklama:** Bizim kendi geri bildirimimiz (brief.md). Çözüm: duygu ve stil yönlendirmesi + noktalama ve duraklama işaretleri + kısa cümle.
- **Bölümden bölüme değişen ses:** Türkiye'nin yapay zekâ spikeri "Alara" üzerine yapılan çalışmada, her bölümde farklı ses tonu izleyicide "tutarsız, yapay, güvenilmez" algısı yaratmış ([DergiPark](https://dergipark.org.tr/en/download/article-file/4822572)). **Tek bir ses seçip sabitleyin**, stil istemini şablona bağlayın.
- **Klip ortasında aksan kayması** ([R10](https://www.r10.net/off-topic/3949647-elevenlabs-kullanmayi-bile-acil-bakabilir-mi.html)) ve **sayıların İngilizce okunması** ([Vapi](https://vapi.ai/community/m/1447889126128091186)). Çözüm: ana dili Türkçe olan ses + sayıları yazıyla yazmak + her take'te Whisper kontrolü.
- **Özel isim ve yer adı hataları** (bizde: sahte→"sarte", Uşak'ta→"uçakta", bkz. LESSONS.md; Gemini'de Emre→Emir). Çözüm: sözlük ve yeniden yazım ("Nüyork"), take seçimi.
- **"AI slop" algısı:** Yeni bir hesaba önerilen Shorts'ların ~%21'i AI slop olarak sınıflandı (Kapwing) ([NextShark](https://nextshark.com/videos-ai-slop-new-youtube-users)). YouTube'un "inauthentic content" kuralı (15.07.2025) yapay zekâyı yasaklamıyor; seri üretim, şablon ve tekrar içeriği para kazanmaktan çıkarıyor ([Social Media Today](https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/), [eWeek](https://www.eweek.com/news/youtube-responds-to-ai-concerns/)). "Belirgin bir ses ve kişilik" yoksa risk artıyor ([Gulf News](https://gulfnews.com/technology/youtube-updates-monetisation-policies-ai-and-repetitive-content-ban-begins-july-15-1.500192660)).
- AI sesinin kaydırma (swipe) oranına etkisini doğrudan ölçen bir çalışma **bulunamadı**.

---

## 4. Altyazı için kelime zamanları (sağlayıcıdan bağımsız)
- **ElevenLabs / Azure / Polly / Cartesia** zamanları kendisi veriyor. **Gemini, Chirp ve açık modeller** vermiyor, bu yüzden metin bilindiği için **zorunlu hizalama (forced alignment)** yapılır:
  - **CTC hizalama + Türkçe wav2vec2:** `mpoyraz/wav2vec2-xls-r-300m-cv7-turkish` (CC-BY-4.0, ticari kullanıma uygun, atıf gerekir) ([HF](https://huggingface.co/mpoyraz/wav2vec2-xls-r-300m-cv7-turkish)). Ondan türetilmiş hizalayıcı `parseh/aligner-tr` ([HF](https://huggingface.co/parseh/aligner-tr)). WhisperX'in `tr` için varsayılan modeli: **doğrulanmadı**.
  - **stable-ts `align()`:** Bilinen metni sese kelime düzeyinde oturtur ([PyPI](https://pypi.org/project/stable-ts/)). Bir 2026 ön baskısına göre Whisper tabanlı sınırların hatası ~97 ms, CTC/MFA ~18–22 ms ([arXiv 2610.17782](https://arxiv.org/pdf/2610.17782)). 30 fps'de 97 ms ≈ 3 kare; kelime kelime altyazı için CTC tercih edilmeli.
  - Ücretli seçenek: ElevenLabs Forced Alignment API ([EL](https://elevenlabs.io/docs/overview/capabilities/forced-alignment)).

---

## 5. Öneri ve gerekçe

1. **Birinci tercih: ElevenLabs Eleven v4** + Voice Library'den ana dili Türkçe olan 1 enerjik anlatıcı (erkek veya kadın; A/B ile seçilecek).
   - Neden: Türkçe için en geniş *yerli* ses havuzu; duygu etiketleri; zaman damgası tek çağrıda; ücretli planda açık ticari lisans; Türk içerik üreticilerinde en çok anılan araç.
   - v4'te sorun çıkarsa aynı sesle `eleven_multilingual_v2` (Türkçe resmi listede).
   - Maliyet: Creator $22/ay veya API kullanımıyla 4 take için ≈$15/ay.
2. **Yedek: Gemini 3.8 Flash TTS.**
   - Stil istemiyle "enerjik, meraklı, esprili Türk anlatıcı" tarif edilebilir. Çok ucuz (≈$5/ay, 4 take).
   - Zayıf yanlar: Zaman damgası yok (CTC hizalama ekle); uzun metinde ses kayması (45 sn'de düşük risk); Türkçe aksan kalitesi için bağımsız kanıt yok.
   - Repo planı (STUDIO.md) zaten Gemini diyor. Kör testte Gemini kazanırsa ana ses o olur.
3. **Ücretsiz: Azure Speech F0, `tr-TR-AhmetNeural`.**
   - Ayda 0,5M karakter ücretsiz, SSML duraklama ve hız, WordBoundary ile kelime zamanı.
   - Duygu sınırlı. F0 çıktısının ticari kullanım koşulu **doğrulanmadı**, yayına almadan önce Azure şartları okunmalı.
   - GPU varsa yerel ve ücretsiz alternatif: **OmniVoice** (Apache-2.0) veya **Chatterbox Multilingual** (MIT, filigranlı).
4. **Kullanma:**
   - OpenAI TTS (kapanıyor), Hume (kapandı), PlayHT (kapandı), Inworld ve Qwen (Türkçe yok).
   - XTTS-v2, F5-TTS-Turkish ve Piper dfki (ticari değil).
   - CapCut sesleri (API yok, lisans yalnız TikTok/CapCut için).

---

## 6. Kullanıcının bilgisayarda yapması gerekenler

### A) ElevenLabs (1. tercih)
1. https://elevenlabs.io adresinde hesap açın ve **Creator** (veya üstü) **ücretli** plana geçin. Ücretsiz planda ticari lisans yok ve kütüphane sesleri API'de kullanılamıyor.
2. Sol alttaki profilden **API Keys → Create API Key**. İzin olarak en az *Text to Speech* ve *Voices (read)* seçin. Anahtarı kopyalayın.
3. **Voices → Voice Library** bölümünde filtreleri *Language: Turkish* ve *Accent: Istanbul* yapın. Enerjik, anlatıcı tarzı 3–5 sesi dinleyin, beğendiklerinizi **Add to my voices** ile ekleyin. Her sesin **Voice ID**'sini kopyalayın. Sesin bildirim süresi (notice period) olup olmadığına bakın.
4. Proje kökünde `.env` dosyası oluşturun (git'e eklemeyin):
   ```
   ELEVENLABS_API_KEY=sk_...
   ELEVENLABS_VOICE_ID=...
   ```
5. `pip install elevenlabs` ile kurun. Hızlı test (model kimliğini dokümandan teyit edin; v4 kimliği **doğrulanmadı**, olmazsa `eleven_multilingual_v2` deneyin):
   ```bash
   curl -s -X POST "https://api.elevenlabs.io/v1/text-to-speech/$ELEVENLABS_VOICE_ID/with-timestamps" \
     -H "xi-api-key: $ELEVENLABS_API_KEY" -H "Content-Type: application/json" \
     -d '{"text":"Bunu biliyor muydun? Türkiye'\''de her yıl...","model_id":"eleven_v4"}' > test.json
   ```
   Yanıtta `audio_base64` ve `alignment` alanları gelmeli.

### B) Gemini 3.8 Flash TTS (yedek)
1. https://aistudio.google.com adresinde Google hesabıyla girin ve **Get API key → Create API key** ile bir Google Cloud projesi seçin veya oluşturun.
2. Ücretsiz katman günde yaklaşık 10 istek (bildirilen değer) ve veriler eğitimde kullanılabilir. Bu yüzden projede **Billing** açın (Cloud Console → Billing → hesap bağla).
3. `.env` dosyasına `GEMINI_API_KEY=...` ekleyin ve `pip install google-genai` ile kurun.
4. Model `gemini-3.8-flash-tts`. Stil istemine örnek: *"Enerjik, meraklı ve esprili bir Türk anlatıcı gibi oku; soru cümlelerinden sonra kısa bir nefes payı bırak; rakamları vurgula."* Ses adı sabit tutulmalı.
5. Kelime zamanları için CTC hizalama kurun: `pip install torch torchaudio transformers`, model `mpoyraz/wav2vec2-xls-r-300m-cv7-turkish` (ilk çalıştırmada indirilir).

### C) Azure Speech (ücretsiz seçenek)
1. https://portal.azure.com adresinde **Create a resource → Speech** seçin. Bölge örneğin *West Europe*, **Pricing tier: Free F0**.
2. Kaynak sayfasında **Keys and Endpoint** bölümünden `KEY 1` ve `Location/Region` değerlerini kopyalayın.
3. `.env` dosyasına `AZURE_SPEECH_KEY=...` ve `AZURE_SPEECH_REGION=westeurope` ekleyin, `pip install azure-cognitiveservices-speech` ile kurun.
4. Ses `tr-TR-AhmetNeural`. SSML'de `<prosody rate="+8%">` ve `<break time="250ms"/>` kullanın. Zamanlar için `synthesizer.synthesis_word_boundary` olayını dinleyin.

### Her durumda
- Anahtarları `.env` dosyasında tutun ve `.gitignore`'a ekleyin; anahtarları kimseyle paylaşmayın.
- Fiyatları satın almadan önce resmi sayfalarda teyit edin: https://elevenlabs.io/pricing/api, https://cloud.google.com/text-to-speech/pricing, https://azure.microsoft.com/pricing/details/speech/.
- Yayın açıklamasındaki "Seslendirme yapay zekâ ile (Piper TTS) üretilmiştir" notu yeni sağlayıcıya göre güncellenmeli. Para kazanılan videolarda Piper dfki kullanılmamalı.

---

## 7. Seslendirme yazım kuralları (hangi sağlayıcı olursa olsun)
1. Sayıları, yüzdeleri ve kısaltmaları **yazıyla** yazın ("yüzde kırk", "bin dokuz yüz yirmi üç"). `trtext.py` bunu zaten yapıyor.
2. Duraklama noktalamayla gelir. Nokta uzun, virgül kısa, "…" dramatik duraklama demek. Vurgulu cümle kısa tutulmalı.
3. Tek ses ve tek stil şablonu kullanın (tutarlılık güven yaratır).
4. 3–4 take üretin. Her take'i Whisper ile kontrol edin (sessizlik, kelime atlama, WER) ve müzik altında da test edin (LESSONS.md).
5. Özel isimler için yeniden yazım sözlüğü tutun ("Nüyork"). Her yeni isimde ilk take'i dinleyin.
6. Zaman damgasını sağlayıcıdan alın; yoksa CTC hizalama kullanın. Whisper'ın kendi zamanlarına güvenmeyin (~100 ms sapma).

*Not: Bu belgedeki "doğrulanmadı" etiketli maddeler resmi kaynaktan teyit edilemedi. Türkçe doğallık konusunda hiçbir sağlayıcı için bağımsız bir dinleme testi bulunamadı, bu yüzden son karar kör A/B testine bırakıldı.*

---
**Yapımcı notu (anahtar güvenliği):** API anahtarları `.env` dosyasına ya da depoya yazılmaz.
Bulut oturumunda Claude'un açtığı güvenli form ile ("Youtube_vid_creation" ortamına) eklenir;
anahtar değeri ne sohbette ne de git geçmişinde görünür. ElevenLabs seçilirse `api.elevenlabs.io`
adresinin ortamın izinli adreslerine eklenmesi gerekir (Gemini adresi zaten izinli).
