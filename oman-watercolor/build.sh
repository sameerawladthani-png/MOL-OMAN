#!/bin/sh
# One command: picture, sound and the final film. Needs the Lemo-Opuscar library (LIB) with its core and music packages,
# and the offline Arabic voice set up as in tts/ (Piper ar_JO-kareem-medium + sherpa-onnx Whisper, see tts/best.py).
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
# voice (only when missing): six lines, best of five takes each, checked by speech recognition
[ -f "$HERE/voice/05.wav" ] || (cd "$HERE/tts" && python3 best.py "${VOICE:-$HOME/tts/vits-piper-ar_JO-kareem-medium}" ../voice 0.8)
[ -f "$HERE/paper.jpg" ] || (cd "$HERE" && "$LIB/.venv/bin/python" paper.py)
"$LIB/.venv/bin/python" "$LIB/core/audio/sampler.py" --need "$HERE/mix.py"
cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 60 --workers 3 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/oman-watercolor.mp4" 60 1
ffmpeg -y -loglevel error -ss 29.5 -i "$HERE/oman-watercolor.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
