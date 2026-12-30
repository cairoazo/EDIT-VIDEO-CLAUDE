#!/bin/bash
# queue.sh <outdir> shot... : renders each shot at 3840x2160 (1920x1080 jittered samples, temporal reconstruction); resumable
cd "$(dirname "$0")";d=$1;shift;for s in "$@";do for k in 1 2 3;do node render.js shot $s 3840 1920 $d&&break;sleep 3;done;done
