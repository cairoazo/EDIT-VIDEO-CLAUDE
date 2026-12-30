#!/bin/bash
# final.sh outdir : resumable 4K render. Renders only missing frame ranges, 3 processes side by side.
# SIZE/OUT pick the format: 1920x1080/3840x2160 (16:9, default) or 1080x1920/2160x3840 (9:16)
O=$1;mkdir -p $O;cd "$(dirname "$0")/.."
export SIZE=${SIZE:-1920x1080} OUT=${OUT:-3840x2160}
python3 tools/plan.py $O | xargs -P${JOBS:-3} -L1 bash -c 'a=$1;b=$2;n=$(printf %04d_%03d $a $((b-a+1)));node --expose-gc tools/render.mjs --frames $a-$b --size $SIZE --out $OUT --n 4 --crf 13 --preset veryfast --o $0/$n.tmp.mp4 > $0/$n.log 2>&1 && grep -q "^done" $0/$n.log && mv $0/$n.tmp.mp4 $0/$n.mp4' $O
