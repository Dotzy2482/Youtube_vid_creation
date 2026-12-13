#!/usr/bin/env bash
# Builds one video end to end: voice -> frames -> music/SFX -> final MP4
#   engine/tools/build.sh videos/<slug>          (WORKERS=4 by default)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
VID="${1:?usage: engine/tools/build.sh videos/<slug>}"
VID="${VID%/}"
SLUG="$(basename "$VID")"
WORKERS=${WORKERS:-4}
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
mkdir -p "$VID/build" "$VID/output"

# 1) narration: Piper TTS (voice auto-downloaded to .cache/voices), best-of-N takes
#    checked by Whisper, exact word timings -> build/narration.wav, build/timeline.json
python3 engine/tools/tts.py "$VID"

# 2) frames: Three.js scenes in headless Chromium -> build/video_silent.mp4, build/cues.json
node engine/tools/render.js "$VID" video "$WORKERS"

# 3) music + SFX + voice chain -> build/mix.wav
python3 engine/tools/audio.py "$VID"

# 4) final: -14 LUFS, AAC, faststart
ffmpeg -y -loglevel error -i "$VID/build/video_silent.mp4" -i "$VID/build/mix.wav" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -shortest \
  "$VID/output/$SLUG-short.mp4"
echo "ready: $VID/output/$SLUG-short.mp4"
