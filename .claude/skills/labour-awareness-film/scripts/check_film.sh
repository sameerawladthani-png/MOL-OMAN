#!/bin/sh
# Final checks on a finished film: duration, black frames, loudness, and speech recognition per narration line.
# Usage: check_film.sh FILM.mp4 "t0 t1 t2 ..."   (the narration start times, the VO array in main.js)
# Compare each printed line with voice/lines.txt. A dropped or flipped word (e.g. a lost negation) means re-generate that line.
set -e
F=$1; TIMES=$2; D=$(dirname "$0"); TMP=$(mktemp -d)
echo "duration: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F") s"
ffmpeg -nostats -i "$F" -vf blackdetect=d=0.3 -af ebur128 -f null - 2>&1 | grep -E "black_start|^ +I:|^ +LRA:" || true
n=0; set -- $TIMES; for t in "$@"; do n=$((n + 1)); eval "nx=\${$((n + 1)):-}"
  len=12; [ -n "$nx" ] && len=$(echo "$nx - $t + 0.2" | bc)
  ffmpeg -v error -y -ss "$t" -t "$len" -i "$F" -ac 1 -ar 16000 "$TMP/$(printf %02d $((n - 1))).wav"; done
python3 "$D/asr_lines.py" "$TMP"/*.wav 2>/dev/null
rm -rf "$TMP"
