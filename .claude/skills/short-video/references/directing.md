# Directing notes (engine specifics)

## Camera maths for portrait

- `mkCam(fov)` is vertical fov, aspect 1080/1920. Visible half-width at
  distance d: `tan(fov/2) * 0.5625 * d` (fov 46 → 0.24·d, fov 50 → 0.26·d,
  fov 60 → 0.32·d).
- A toon card is ~1.0 m wide with arms; budget ±0.5 m around each character.
- Pixels per metre at distance d: `1920 / (2·tan(fov/2)·d)`.
- The renderer applies a 200 px lens shift upward, so the look-at point lands
  at y ≈ 760 px, which is above the caption band. Use `l: [x, headY, z]` for
  close-ups (a 1.75 m toon's head centre is at ≈1.55 m, a seated one at
  ≈ seatY + 0.7).
- Low hero angle (camera y 0.8, look up at the subject) for "legend" shots,
  eye level for dialogue, high angle for "small/defeated".

## Staging without intersections

- Toons are flat cards facing +z. Everything a toon "uses" (table, stool,
  bench) must sit **behind** the card plane (smaller z), never through it.
- `render.js check` reports:
  - `toon-in-prop`: card cylinder (r = width·0.2) vs any shadow-casting mesh;
    mark decor that may overlap with `mesh.userData.solid = false`.
  - `toon-in-toon`: two cards too close.
  - `covers-face`: an overlay element or the caption covers a projected face
    circle (set `el.dataset.nocheck = '1'` for full-frame frames/borders).
- Seated: `toon.set({ legL: 1.5, legR: 1.42, kneeL: 1.5, kneeR: 1.42 })`, group y = seat − 0.42
  (1.65 m) / − 0.45 (1.75 m). Tea-house: `C.cafeTable(s, 0, z, {h: .5, r: .27})`,
  `C.stool(s, ±0.72, z−0.4, 0.25)`, toons at ±0.72.
- Inside vehicles: use `C.tram(..., {cutaway: true})` and raise the seat so
  the sill (y 1.375) is below the chin.

## Overlays

- Classes in `engine/web/index.html`: `sticker` (big outlined words), `stamp`
  (red rubber stamp), `chip` / `chip dark`, `card` (+`.ok/.no` rows), `lower`
  (lower-third name card, `<small>` subtitle), `btn` (CTA buttons).
- Keep them in y 300–560 (above faces) or 880–1000 (between body and
  caption). Top-left y 236–290 belongs to the "TEMSİLİ CANLANDIRMA" tag.
- End a pop 0.2 s before an in-shot cut (`tOut = cut − 0.34`) so it does not
  hang over the next angle.

## Motion

- Always something moving: camera drift (`camPath` with ease), walk cycles
  (`toon.walk(phase, amt)`), talk (`set({talk: ctx.talk(line, lt)})`), bob,
  seagulls, water, motes.
- Freeze frame = stop scene time (`tt = frozen ? tFreeze : lt`), white border
  element, `{flash}` in the return value, `freeze` + `sting` cues.
- Smoke/vanish: `C.puff(...)` toon cloud, `set(k)` 0→1 over ~1.1 s, plus
  `poof` + `boing`.
- Hard cuts inside a shot: `ctx.cut(lt)` (adds whip blur + whoosh) and a
  `cut: true` key in camPath at the same time.

## Toon specs and poses

`engine/web/toon.js` SPECS: director, karun, villager1-3, smuggler,
journalist, judge, official, expert, visitorA-C, guard, sulun, koylu, vatman,
nesinFan, passerA-C. Model sheet: `engine/web/toonsheet.html?l=name|{pose};...`.
Pose fields: armL/R, elbowL/R, legL/R, kneeL/R, eyes (dot, happy, wide, sly,
wink, closed, lira, spiral…), mouth (smile, grin, smirk, o, flat, talk,
shout, open…), brows, look[x,y], tilt, lean, bob, face(±1), item/itemL
(suitcase, money, paper, book, tea, sign, gavel…), handL/R (open, fist,
point), blush, sweat, squash, hatLift, back.
