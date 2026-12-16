#!/bin/sh
# One command: picture, sound and the final film. Needs the Lemo-Opuscar library (LIB) with its core and music packages,
# and the narration takes in voice/ (made once with ElevenLabs; see voice/lines.txt).
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
# narration: the ElevenLabs takes (voice/NN.mp3, voice "Muafaq - Calm Saudi Teacher", model eleven_v4) sped up x1.08
for f in "$HERE"/voice/0*.mp3; do ffmpeg -loglevel error -y -i "$f" -af atempo=1.08 -ar 48000 -ac 1 "${f%.mp3}.wav"; done
[ -f "$HERE/paper.jpg" ] || (cd "$HERE" && "$LIB/.venv/bin/python" paper.py)
"$LIB/.venv/bin/python" "$LIB/core/audio/sampler.py" --need "$HERE/mix.py"
cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 60 --workers 3 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/non-compete-69.mp4" 60 1
ffmpeg -y -loglevel error -ss 6.5 -i "$HERE/non-compete-69.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
