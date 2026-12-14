#!/usr/bin/env bash
# Encodes downloaded soundtrack masters into small streamable files for web/audio/ and writes tracks.json.
#   tools/encode_score.sh academy.mp3 hunt.mp3 lattice.mp3
# AAC-LC 64 kbps stereo in .m4a plays in every browser (Safari included) at ~0.5 MB per minute.
set -euo pipefail
cd "$(dirname "$0")/.."
[ $# -eq 3 ] || { echo "usage: $0 <academy> <hunt> <lattice>"; exit 1; }
mkdir -p web/audio
names=(academy hunt lattice)
i=0
for src in "$@"; do
  out="web/audio/${names[$i]}.m4a"
  ffmpeg -y -loglevel error -i "$src" -vn -ac 2 -ar 44100 -c:a aac -b:a 64k \
    -af "afade=t=in:d=1.5,loudnorm=I=-20:TP=-2:LRA=11" -movflags +faststart "$out"
  printf '%s -> %s (%s)\n' "$src" "$out" "$(du -h "$out" | cut -f1)"
  i=$((i+1))
done
cat > web/audio/tracks.json <<JSON
{ "tracks": { "academy": "./audio/academy.m4a", "hunt": "./audio/hunt.m4a", "lattice": "./audio/lattice.m4a" } }
JSON
echo "wrote web/audio/tracks.json — run make test to refresh sw.js"
