# Lessons log (append one section per video)

## 1. Karun Hazinesi — 90 s (first video)

**User feedback:** animation good; the voice said some Turkish words wrong;
pacing felt slow; wants more gripping topics that keep them watching;
asked for things not to clip into each other and nicer-drawn characters.

**Root causes found afterwards**
- Voice `fahrettin-medium` with no checking. Whisper round-trip on the final
  audio heard: sahte→"sarte", Uşak'ta→"uçakta", kaçakçılarla→"kaç açılarla",
  Lidya'ya→"Ligia'ya", iz→"iş".
- 90 s and information-dense (dates, names, institutions) with few scenes;
  no dialogue, no in-shot cuts, long holds.
- Hook was a mood, not a claim.
- Characters drawn as simple sticks; props intersected the cards.

## 2. Sülün Osman — 60 s

**What changed in the engine**
- Repo split into `engine/` + `videos/<slug>/`.
- TTS: Piper 1.9 with exact phoneme alignments (word timings are exact now),
  N jittered takes per line, each transcribed by Whisper turbo, best kept.
  Voice comparison at the same speaking rate: dfki 7.4 % WER vs fahrettin
  11.1 % vs fettah 19.3 % → **dfki-medium**. Result: 12/15 lines 0 % on first
  run.
- `trtext.py` normalizer (numbers with suffixes, ordinals, %), lexicon hook.
- Toons rewritten: two-segment arms/legs with elbows/knees, gloves, shoes,
  cel shading, more eyes/mouths, items held along the forearm, back view.
- `city.js`: Galata tower, trams (with cutaway), ferry, Beyoğlu facades,
  lamps, tea table, stools, seagulls, puff.
- Captions: keyword colours + zoom "kicks"; `ctx.cut`, `ctx.talk`.
- `render.js check` QA (clipping + text over faces).
- `audio.py`: music styles (mystery/caper), modes (stop, sad), voice chain,
  sidechain carve, new SFX (freeze, wink, tick, bell, buzz, brake, whistle,
  scratch, poof).

**Bugs / gotchas worth remembering**
- `ctx.at(line, word, edge, nth)` used to drop `nth` → freeze frame fired on
  the first "Sülün" instead of the second. Fixed in main.js.
- First contact sheet: half the shots had characters cut by the frame edge.
  Portrait frames are narrow: do the width maths before placing actors.
- Seated passenger in a tram: window sill hid his mouth → raise the seat.
- Big white spheres as smoke look like fog/bread; use small toon balls with
  an ink outline and keep the cloud under ~1 m.
- Stickers placed at y≈400–640 kept landing on faces; move them to
  y 300–560 *above* the head or 880–1000.
- Whisper on the **final mix**: dry voice 2.9 % → mixed 14.6 %. Music alone
  and SFX alone each cost ~+2–7 %. Fixed to 9.5 % (≈7 % excluding
  word-joining artefacts) with: music ducked 78 % + 0.8–4 kHz carve while
  speaking, SFX carve 0.7–6 kHz + 45 % duck, horn removed from the montage,
  record-scratch moved into the pause before the punchline.
- Deeper ducking past that did not help: remaining errors are fragile
  pronunciations ("rivayete", "vatmana", "meydanını").

**Next time**
- Score TTS takes on robustness too (WER with music/noise added at −15 dB),
  not only dry WER — picks the clearest take for the mix.
- espeak stress is wrong on Osman, efsane, hâkim, Aziz, Fatih, Sirkeci,
  Eminönü, Karaköy — try lexicon phoneme overrides (`[[...]]`).
- Result: 60.2 s, −14.3 LUFS, 24 MB (crf 23). Full render 1806 frames ≈ 27 min on 4 workers: always validate with
  `sheet`, `stills`, `check` first.
- (Add the user's feedback on this video here.)
