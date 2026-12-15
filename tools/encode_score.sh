#!/usr/bin/env bash
# Encodes soundtrack masters into small streamable AAC-LC .m4a files in web/audio/.
#   tools/encode_score.sh academy.mp3 academy2.mp3 hunt.mp3 ...
# Each input file's basename (without extension) becomes web/audio/<name>.m4a.
# AAC-LC 64 kbps stereo in .m4a plays in every browser (Safari included) at ~0.5 MB per minute.
set -euo pipefail
cd "$(dirname "$0")/.."
[ $# -ge 1 ] || { echo "usage: $0 <file1.mp3> [file2.mp3 ...]"; exit 1; }
mkdir -p web/audio
for src in "$@"; do
  name="$(basename "${src%.*}")"
  out="web/audio/${name}.m4a"
  ffmpeg -y -loglevel error -i "$src" -vn -ac 2 -ar 44100 -c:a aac -b:a 64k \
    -af "afade=t=in:d=1.5,loudnorm=I=-20:TP=-2:LRA=11" -movflags +faststart "$out"
  printf '%s -> %s (%s)\n' "$src" "$out" "$(du -h "$out" | cut -f1)"
done
echo "done — update web/audio/tracks.json if new moods/tracks were added, then run make test to refresh sw.js"
