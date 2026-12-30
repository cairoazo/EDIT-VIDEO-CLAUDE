#!/bin/bash
# final.sh outdir : resumable full 4K render in 32 chunks of 90 frames, 4 processes side by side
O=$1;mkdir -p $O;cd "$(dirname "$0")/.."
for i in $(seq 0 31); do [ -f $O/$(printf %02d $i).ok ] || echo $i; done | xargs -P${JOBS:-4} -I{} bash -c 'i={};n=$(printf %02d $i);a=$((i*90));b=$((a+89));node tools/render.mjs --frames $a-$b --size 1920x1080 --out 3840x2160 --n 4 --crf 13 --preset veryfast --o '$O'/$n.part.mp4 > '$O'/$n.log 2>&1 && grep -q "^done" '$O'/$n.log && mv '$O'/$n.part.mp4 '$O'/$n.mp4 && touch '$O'/$n.ok'
