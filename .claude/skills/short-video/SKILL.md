---
name: short-video
description: Make a vertical "tall tale" style Turkish short (YouTube Shorts / Reels / TikTok, 1080x1920, ~60 s) with this repo's engine — story research, script, Piper TTS checked by Whisper, Three.js 3D sets + 2D cut-out toon characters, synthesized music/SFX, final MP4. Use when the user asks for a new video, a new topic, or changes to voice, pacing, animation or the engine.
---

# Short video workflow (engine + videos/<slug>)

Everything is code: `engine/` is shared, each video lives in `videos/<slug>/`
(`script.json`, `shots.js`, `build/` ignored, `output/` committed).
Read `LESSONS.md` (what went wrong before) and `TOPICS.md` (topic bank) in
this folder before starting. Deeper notes: `references/writing.md`,
`references/directing.md`.

## 0. Pipeline (commands, from the repo root)

```bash
python3 engine/tools/tts.py videos/<slug>          # voice + timeline (≈1 min, Whisper checks every take)
python3 -m http.server 8765 &                      # only for manual browser debugging (render.js serves itself)
NODE_PATH=$(npm root -g) node engine/tools/render.js videos/<slug> sheet 16     # contact sheet -> build/stills/sheet.png
NODE_PATH=$(npm root -g) node engine/tools/render.js videos/<slug> stills 3.2 9.5  # exact frames -> build/stills/t_*.png
NODE_PATH=$(npm root -g) node engine/tools/render.js videos/<slug> check 0.25    # QA: clipping / text over faces
NODE_PATH=$(npm root -g) node engine/tools/render.js videos/<slug> video 4       # all frames (≈25-30 min per 60 s on 4 CPUs) -> build/video_silent.mp4 + cues.json
python3 engine/tools/audio.py videos/<slug>        # music + SFX + voice chain -> build/mix.wav
engine/tools/build.sh videos/<slug>                # all of the above + final mux -> output/<slug>-short.mp4
```

Final mux: x264 crf 23 (≈24 MB per 60 s; crf 20 was 68 MB), `loudnorm=I=-14:TP=-1.5`, AAC 192k, faststart.
Run the full render in the background (`run_in_background`) and do audio,
cover, docs meanwhile. `stills`/`sheet` also rewrite `cues.json`, so after
changing only `ctx.cue(...)` lines you do not need to re-render frames.

Python deps: `piper-tts onnx sherpa-onnx numpy scipy pillow`. Node: `playwright`
+ `three` (repo root `package.json`). Voices download to `.cache/voices`,
Whisper (sherpa-onnx turbo int8) to `.cache/asr`.

## 1. Pick the story (be a writer, not a narrator)

A topic works when it has **one absurd, visual, true-ish image** you can say
in the first 2 seconds ("Bu adam Galata Kulesi'ni sattı."). Rank candidates by:
hook image > escalation (3 beats that get crazier) > a twist/punchline >
an ending that makes people comment. Prefer funny/ironic over gloomy.
Verify facts on 2–3 sources; mark legends as legend on screen and in the
script ("rivayete göre", "İstanbul böyle anlatıyor"). Save sources in the
video's `paylasim.md`.

## 2. Script formula (≈55–62 s, ≈140 words, 12–16 lines)

1. **Hook (0–2 s):** the absurd claim as a statement. No intro, no "merhaba".
2. **Escalate (2–5 s):** "Sonra X'i, Y'yi, hatta Z'yi!" — rule of three, fast cuts.
3. **Wink / open loop (5–8 s):** a hedge or a question that makes them stay.
4. **Who + method (8–20 s):** name card, then the trick in one simple sentence.
5. **Best story as a mini-scene (20–37 s):** setup → dialogue → punchline with a pause `|` before it.
6. **Consequence + quote (37–50 s):** court, famous line, the twist.
7. **Emotional turn (50–56 s):** the human ending, slower, `||` pause.
8. **CTA as a debate question (last 4 s):** two-sided ("Satan mı, alan mı?") so people comment.

A pattern interrupt every ≈2 s: in-shot cut (`ctx.cut`), sticker,
stamp, freeze frame, zoom kick on keywords. Dialogue lines read as dialogue
(characters lip-flap with `ctx.talk`).

## 3. Voice rules (the user hears every mistake)

- Voice: **tr_TR-dfki-medium**, `length_scale` ≈0.82 (≈5.6–6 syllables/s).
  fahrettin/fettah were measurably worse in Whisper round-trips.
- `tts.py` makes N takes per line (jittered noise/length), transcribes each
  with Whisper and keeps the best; read `build/asr_report.json`. Anything not
  0% → rephrase, add a lexicon entry, or accept only if it is a known Whisper
  bias (vatman→"batman").
- Write numbers as digits, the normalizer speaks them with suffixes
  (`1984'te` → "bin dokuz yüz seksen dörtte"). Lexicon: `engine/lexicon_tr.json`
  (global) or `"lexicon"` in script.json; value is plain text or `[[phonemes]]`.
- Pauses in captions: `|` = 0.32 s, `||` = 0.65 s (they are not shown).
- Avoid fragile words the voice slurs (check report): tramvayı, Lidya'ya,
  broş, sahte, Uşak'ta — rephrase rather than fight them.
- Mixed audio is checked too: `audio.py` ducks music 78 % and carves
  0.8–4 kHz out of music and 0.7–6 kHz out of SFX while the voice talks.
  Never put a long/low SFX (horn, scratch, brake) on a punchline word —
  put it in the pause before it.

## 4. Directing rules (see references/directing.md)

- Portrait 1080×1920. At 5 m with fov 50 the visible width is only ≈2.6 m:
  keep characters within ±0.7 m of the look-at x, two-shots need d ≥ 6 m.
- Faces sit **above the caption band (y 1060–1320 px)**; aim close-ups at the
  head centre. Overlays never cover a face or the "TEMSİLİ CANLANDIRMA" tag
  (top-left, y≈236–290).
- **Nothing intersects**: props behind the card plane, seated toons on low
  stools (seat 0.25, origin = seat − 0.42/0.45, legs/knees 1.5), passengers on
  raised seats so the window sill is under their chin. Run `render.js check`
  until it prints nothing (one-sample fade-outs are OK).
- One idea per shot, cut every ≈2 s, camera always drifting
  (`ctx.camPath`), characters always doing something (walk, talk, gesture).
- Walking away from camera → `toon.set({ back: true })`.

## 5. Script.json fields

`title, voice, length_scale, takes, punch (zoom kick, default .045), lexicon,
keywords{red,gold,cyan} (caption colours, prefix match), music_style
(mystery|caper), music [[shot, mode]] (intro|groove|tension|build|stop|sad),
lines[{id, shot, cap, pause?, rate?}]`.

## 6. shots.js contract

`export const SHOTS = { name(ctx) { ...; return { scene, camera, update(lt, T) { ...; return { vig, tint, flash, exposure } } } } }`
`ctx`: `D` (shot length), `at(line, wordPrefix, 's'|'e', nth)`, `cue(name, lt, gain, dur)`,
`cut(lt)`, `toon(spec, {height})`, `el(html, {cls, x, y, style})`, `pop(el, lt, in, out, {type})`,
`talk(line, lt)`, `camPath(cam, lt, keys)`, `shake`, `project`, `ease`, `clamp`, `lerp`.
Builders: `engine/web/kit.js` (scene/lights), `props.js` (generic), `city.js`
(Istanbul: tower, tram, ferry, buildings, cafe, puff…), `toon.js` (characters).

## 7. QA checklist before sending

- [ ] asr_report: every line 0 % or explained; mixed-audio check (see LESSONS) ≲ 10 %
- [ ] `render.js check` clean; contact sheet looked at, every shot
- [ ] no face under captions/stickers, nobody cut by frame edges
- [ ] first frame is already interesting (it is the thumbnail on some feeds)
- [ ] loudness −14 LUFS, length 55–62 s, 30 fps
- [ ] `output/kapak.jpg`, `paylasim.md` (title, description, hashtags, sources, legend note)
- [ ] append a section to `LESSONS.md` (what worked, what the user said)
- [ ] commit + push, then SendUserFile the MP4
