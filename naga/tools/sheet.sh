#!/bin/bash
# contact sheet: sheet.sh dir cols width
ffmpeg -loglevel error -y -pattern_type glob -i "$1/*.jpg" -vf "scale=$3:-1,tile=$2x$4" -frames:v 1 $1.png
