#!/bin/sh
# sh encode.sh frames/540 output/preview.mp4 [crf]
set -e; D=$1; O=$2; mkdir -p "$(dirname "$O")"; L=$(mktemp)
for f in "$D"/babak*/f*.jpg; do echo "file '$(pwd)/$f'"; echo "duration 0.0333333333"; done > "$L"
ffmpeg -v error -y -r 30 -f concat -safe 0 -i "$L" -i audio/mix.wav -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -r 30 -c:v libx264 -preset slow -crf "${3:-19}" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$O"; rm "$L"
