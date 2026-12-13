# Writing notes

## What keeps a viewer (in order of importance)

1. The first sentence is the whole pitch. A specific, absurd, visual claim
   ("Bu adam Galata Kulesi'ni sattı.") beats a mood ("Bu hikâye çok ilginç").
2. Escalation in threes, each item crazier, spoken fast with hard cuts.
3. An open loop early ("En azından… İstanbul böyle anlatıyor.") — the viewer
   now wants to know if it is true.
4. Concrete scenes with dialogue instead of summary. One scene told well
   (the tram: "Hemşerim, son durak!" / "Ne inmesi? | Tramvay benim!") is
   worth more than five facts.
5. A pause before every punchline (`|`), then a visual slam on the punch word.
6. A turn at the end (death, irony, what it cost) in a slower voice
   (`"rate": 1.08`, `||` pause), then a question the audience can argue about.

## Turkish-for-TTS style

- Short sentences, 6–12 words. Commas where you want breath.
- Dialogue in “ ” quotes so the captions read as speech.
- Use words the voice says cleanly (check asr_report). If a word fails
  twice, change the word, not the voice.
- Prefer present tense for the scene ("Adam kaporayı verir, senedi imzalar…").
- Mark legend: "Rivayete göre", "anlatılana göre", "İstanbul böyle anlatıyor".
- Numbers as digits (normalizer handles suffixes and ordinals).

## Length / pacing targets

- 55–62 s total, ~140 spoken words, 13–16 lines, 12–14 shots.
- New visual idea every ~2 s; no shot longer than ~7 s without an in-shot cut.
- Caption chunks 1–3 words, keywords coloured (red = crime/loss, gold =
  money/objects, cyan = places/dates/names).

## Research hygiene

- 2–3 independent sources per claim; Turkish Wikipedia + a newspaper archive
  + a long-form piece. Keep URLs in `paylasim.md`.
- Anything only found in anecdotes is presented as rivayet, and quotes are
  "atfedilir" (attributed).
- Real people: no mockery of private individuals; public figures only, and
  the "TEMSİLİ CANLANDIRMA" tag is always on screen.
