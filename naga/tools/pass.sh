#!/bin/bash
# pass.sh outdir step : quick portrait look at the whole film (one small frame every STEP), 3 processes, 3 sheets
O=$1;T=${2:-36};mkdir -p $O;cd "$(dirname "$0")/.."
f(){ python3 -c "print(','.join(str(x) for x in range($1,$2,$T)))"; }
for k in "p1 12 960" "p2 966 1950" "p3 1956 2880"; do set -- $k;node tools/render.mjs --stills $(f $2 $3) --size 360x640 --n 2 --o $O/$1 --dbg 1 > $O/$1.log 2>&1 & done;wait
python3 - $O <<'P'
from PIL import Image;import glob,sys
for k in 'p1','p2','p3':
    f=sorted(glob.glob(f'{sys.argv[1]}/{k}/*.jpg'));W,H=234,416;c=Image.new('RGB',(W*11,H*3))
    for i,p in enumerate(f[:33]):c.paste(Image.open(p).resize((W,H)),(i%11*W,i//11*H))
    c.save(f'{sys.argv[1]}/{k}.jpg',quality=88);print(k,len(f))
P
