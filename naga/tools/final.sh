#!/bin/bash
# final.sh outdir : resumable 4K render. Renders only missing frame ranges, 3 processes side by side.
O=$1;mkdir -p $O;cd "$(dirname "$0")/.."
python3 tools/plan.py $O | xargs -P${JOBS:-3} -L1 bash -c 'a=$1;b=$2;n=$(printf %04d_%03d $a $((b-a+1)));node --expose-gc tools/render.mjs --frames $a-$b --size 1920x1080 --out 3840x2160 --n 4 --crf 13 --preset veryfast --o $0/$n.tmp.mp4 > $0/$n.log 2>&1 && grep -q "^done" $0/$n.log && mv $0/$n.tmp.mp4 $0/$n.mp4' $O
