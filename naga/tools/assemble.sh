#!/bin/bash
# assemble.sh chunks_dir mix.wav outdir : master (4K) + light 1080p preview
# NAME and LW (width of the light copy) change for 9:16: NAME=naga-seri-gumum-9x16 LW=1080
set -e;O=$3;N=${NAME:-misteri-naga-tasik-chini};mkdir -p $O
python3 "$(dirname "$0")/plan.py" $1 --list
M="-map 0:v -map 1:a -c:a aac -b:a 320k -ar 48000 -movflags +faststart -t 120"
T="-colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -loglevel error -y -f concat -safe 0 -i $1/list.txt -i $2 $M -c:v libx264 -preset slow -profile:v high -level 5.1 -pix_fmt yuv420p -b:v ${BV:-5800k} -maxrate 16M -bufsize 24M $T -metadata title="${TITLE:-Misteri Naga Tasik Chini}" $O/$N-4k.mp4
ffmpeg -loglevel error -y -i $O/$N-4k.mp4 -vf scale=${LW:-1920}:-2:flags=lanczos -c:v libx264 -preset fast -crf 25 -maxrate 3000k -bufsize 6000k $T -c:a aac -b:a 192k -movflags +faststart $O/$N-1080p.mp4
