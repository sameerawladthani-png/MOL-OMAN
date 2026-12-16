#!/bin/sh
# One command: picture, sound and the final reel (1080x1920, 60 fps). Needs the Lemo-Opuscar library (LIB).
# portrait.png is cut from the campaign profile PDF (page 1 photo, background removed with rembg isnet-general-use).
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
# narration: Kareem takes (voice/kareem/NN.wav, made by tts/best.py; 00 is cut from the 07 take) sped up x1.06
for f in "$HERE"/voice/kareem/0*.wav; do ffmpeg -loglevel error -y -i "$f" -af "atempo=1.06,silenceremove=start_periods=1:start_threshold=-50dB" -ar 48000 -ac 1 "$HERE/voice/$(basename "$f")"; done
[ -f "$HERE/paper.jpg" ] || (cd "$HERE" && "$LIB/.venv/bin/python" paper.py)
"$LIB/.venv/bin/python" "$LIB/core/audio/sampler.py" --need "$HERE/mix.py"
cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 60 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/bushar-reel.mp4" 60 1
ffmpeg -y -loglevel error -ss 3.2 -i "$HERE/bushar-reel.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
