#!/usr/bin/env bash
# Generates the placeholder audio referenced by src/data/seed.ts.
#
# These are tones, not music — they exist so playback, seeking, track changes
# and end-of-track advance can be verified end to end before any real
# curation exists. Delete public/audio/ once real tracks land.
#
# Requires ffmpeg.
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p public/audio

# Distinct pitch per file so it is audible which track is playing.
freqs=(196 220 262 294 330 392)

for i in "${!freqs[@]}"; do
  n=$((i + 1))
  ffmpeg -y -loglevel error \
    -f lavfi -i "sine=frequency=${freqs[$i]}:duration=24" \
    -af "volume=0.25,afade=t=in:d=0.5,afade=t=out:st=23.5:d=0.5" \
    -codec:a libmp3lame -b:a 96k \
    "public/audio/placeholder-${n}.mp3"
done

echo "Wrote ${#freqs[@]} placeholder files to public/audio/"
