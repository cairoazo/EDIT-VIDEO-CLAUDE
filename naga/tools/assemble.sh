#!/bin/bash
# assemble.sh chunks_dir mix.wav outdir : master (4K) + light 1080p preview
set -e;O=$3;N=misteri-naga-tasik-chini;mkdir -p $O
for i in $(seq -w 0 31); do echo "file '$(realpath $1/$i.mp4)'"; done > $1/list.txt
M="-map 0:v -map 1:a -c:a aac -b:a 320k -ar 48000 -movflags +faststart -t 120"
T="-colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -loglevel error -y -f concat -safe 0 -i $1/list.txt -i $2 $M -c:v libx264 -preset slow -profile:v high -level 5.1 -pix_fmt yuv420p -b:v ${BV:-5800k} -maxrate 16M -bufsize 24M $T -metadata title="Misteri Naga Tasik Chini" $O/$N-4k.mp4
ffmpeg -loglevel error -y -i $O/$N-4k.mp4 -vf scale=1920:-2:flags=lanczos -c:v libx264 -preset medium -crf 21 $T -c:a copy -movflags +faststart $O/$N-1080p.mp4
