# Handoff: buluttan lokale geçiş (2026-12-15)

Bu dosya, işi bulut oturumundan kendi bilgisayarındaki Claude Code'a taşımak için yazıldı.
Yeni oturuma aşağıdaki "Yeni oturuma yapıştır" bölümünü olduğu gibi ver.

## Lokal kurulum (bir kez)

```bash
git clone https://github.com/dotzy2482/youtube_vid_creation.git
cd youtube_vid_creation
git checkout claude/charming-bohr-jrvh6f      # tüm iş bu dalda, main'e henüz alınmadı
npm install
npx playwright install chromium               # bulutta hazır kuruluydu, lokalde gerekir
pip install piper-tts onnx sherpa-onnx numpy scipy pillow google-genai
# ffmpeg de kurulu olmalı (macOS: brew install ffmpeg, Windows: winget install ffmpeg)
```

Gemini API anahtarı: https://aistudio.google.com/apikey → "Create API key".
Anahtarı **sohbete yapıştırma, repoya ya da commit'lenen bir dosyaya yazma.**
Kendi terminalinde ortam değişkeni olarak ver:

```bash
# macOS / Linux (kalıcı olsun istersen ~/.zshrc ya da ~/.bashrc içine)
export GEMINI_API_KEY="..."
# Windows PowerShell
setx GEMINI_API_KEY "..."
```

## Yeni oturuma yapıştır

> Bu repo, Türkçe dikey kısa videolar (Shorts/Reels/TikTok) üreten bir motor ve stüdyo süreci.
> Bulutta başlattığımız işi lokalde sürdürüyoruz; dal: `claude/charming-bohr-jrvh6f`.
> Önce şunları oku: `HANDOFF.md`, `.claude/skills/short-video/SKILL.md`, `.claude/skills/short-video/STUDIO.md`,
> `.claude/skills/short-video/LESSONS.md`, `studio/runs/2026-12-13/STATUS.md`, `final_script.md`, `storyboard.md`,
> `studio/voice_research.md`.
>
> Durum: Stüdyo çalıştırması 1 storyboard'a kadar bitti. Kazanan senaryo "Fatih hiç domates yemedi" (jüri oy birliği).
> Şimdi aşama 7, seslendirme. Servis olarak **Gemini TTS** kullanacağız (anahtar `GEMINI_API_KEY` ortam değişkeninde;
> değerini yazdırma, loglama, dosyaya koyma).
>
> Yapılacaklar sırasıyla:
> 1. `engine/tools/tts.py` içine Gemini arka ucu ekle (Piper yolu kalsın). Önce API'den TTS destekli güncel modelleri listele.
> 2. Duraksamaları garanti etmek için senaryoyu `final_script.md`deki `|` ve `||` işaretlerinden parçalara böl,
>    her parçayı satır başı ses yönergesiyle (style prompt) ayrı üret, aralarına kontrollü sessizlik koyarak birleştir.
> 3. Gemini kelime zamanı vermiyor: kelime zamanlarını mevcut Whisper (sherpa-onnx, `engine/tools/asr.py`) hizalamasıyla çıkar,
>    `script.json` biçimine yaz. Telaffuzu Whisper ile kontrol et (WER), yanlış kelimeleri yeniden üret.
> 4. Kör ses testi: aynı metni 3–4 farklı Gemini sesiyle ve 2 farklı üslupla üret, `studio/runs/2026-12-13/voice_test/`
>    altına koy, bana dinlet; ben seçeyim.
> 5. Seçimden sonra aşama 9–13: yeni karakterler/setler (Fatih, domates maskotu, sebze çetesi, Kolomb, saray aşçısı, genç),
>    `videos/fatih-domates/` altında shots.js, render, frame-qa ajanı ile kontrol, miks, son izleme, teslim.
> 6. `LESSONS.md`ye Sülün Osman geri bildirimini ekle: ses robotik, duraksamalar yanlış yerde, konu sıkıcı;
>    daha güncel ve daha kısa (28–38 sn) konular isteniyor.
>
> Kurallar: bu dalda çalış, istemedikçe PR açma; commit mesajlarında model adı geçmesin.
> Sülün Osman'daki Piper `dfki` sesi ticari kullanıma kapalı (CC BY-NC-SA); yeni sesle yeniden seslendirilebilir.

## Bulut oturumundan notlar

- Bulut ortamı "Youtube_vid_creation" adında oluşturulmuştu; lokalde gerekmiyor.
- Gemini anahtarı buluta hiç kaydedilmedi (form iki kez iptal edildi), yani temizlenecek bir şey yok.
- Ses ve Whisper modelleri ilk çalıştırmada `.cache/` içine iner (gitignore'da).
