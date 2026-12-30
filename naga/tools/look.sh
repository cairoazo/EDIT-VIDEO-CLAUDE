#!/bin/bash
# look.sh name frames cols rows : parallel stills + contact sheet
S=${LOOK:-/tmp/look}; mkdir -p $S; d=$S/$1; rm -rf $d; node tools/render.mjs --stills $2 --size ${5:-960x540} --n ${6:-3} --o $d --dbg 1 > $d.log 2>&1; grep -v "^f[0-9]\|^done\|UniformsUtils\|trees" $d.log | cut -c1-400; bash tools/sheet.sh $d $3 960 $4
