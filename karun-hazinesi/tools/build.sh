#!/usr/bin/env bash
# Tek komutla videoyu baştan üretir: ses -> görüntü -> müzik/efekt -> final MP4
set -euo pipefail
cd "$(dirname "$0")/.."
WORKERS=${WORKERS:-4}
VOICE=$(python3 -c "import json;print(json.load(open('script.json'))['voice'])")
mkdir -p build/voices output

# 0) Türkçe Piper sesi (sherpa-onnx GitHub sürümünden, ~65 MB)
if [ ! -f "build/voices/vits-piper-$VOICE/$VOICE.onnx" ]; then
  curl -sSL "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-$VOICE.tar.bz2" | tar xj -C build/voices
fi

# 1) seslendirme + zaman çizelgesi (build/narration.wav, build/timeline.json)
python3 tools/tts.py

# 2) görüntü: Three.js sahneleri headless Chromium'da kare kare (build/video_silent.mp4, build/cues.json)
node tools/render.js video "$WORKERS"

# 3) müzik + ses efektleri + anlatım miksi (build/mix.wav)
python3 tools/audio.py

# 4) final: -14 LUFS, AAC, faststart
ffmpeg -y -loglevel error -i build/video_silent.mp4 -i build/mix.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -shortest \
  output/karun-hazinesi-short.mp4
echo "hazır: output/karun-hazinesi-short.mp4"
