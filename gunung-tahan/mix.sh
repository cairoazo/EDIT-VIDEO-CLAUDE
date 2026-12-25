V=$1; O=$2
a=""; i=2; f=""; l=""
for p in 1:300 2:2300 3:4700 4:7450 5:9200 6a:10850 6b:12000 6c:13400; do n=${p%:*}; d=${p#*:}; a="$a -i vo/f$n.wav"; f="$f[$((i+1)):a]aresample=44100,adelay=$d[v$i];"; l="$l[v$i]"; i=$((i+1)); done
ffmpeg -v error -y -i $V -i out/music.wav -i out/sfx.wav $a -filter_complex "$f${l}amix=inputs=8:normalize=0:duration=longest,highpass=f=85,equalizer=f=220:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=3,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,aecho=0.9:0.5:38|61:0.10|0.06,loudnorm=I=-15:TP=-2:LRA=7,aresample=44100,apad=whole_dur=15.04,aformat=channel_layouts=stereo,asplit=3[vo][sc][vostem];
[1:a]volume=0.85[mu];[mu][sc]sidechaincompress=threshold=0.08:ratio=2.2:attack=25:release=350,asplit[md][mds];[2:a]volume=0.9[sx];
[vo][md][sx]amix=inputs=3:normalize=0,atrim=0:15.04,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]" -map 0:v -c:v copy -map "[out]" -c:a aac -b:a 256k -movflags +faststart $O -map "[vostem]" -t 15.04 out/vo.wav -map "[mds]" out/md.wav 
