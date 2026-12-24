import mido,subprocess,numpy as np
# (program,channel) per part; notes in seconds
P=[]; 
def n(ch,p,t,d,v): P.append((t,1,ch,p,v)); P.append((t+d,0,ch,p,0))
prog={0:45,1:24,2:9,3:48,4:40,5:58,6:71,7:13,8:44,10:70,11:32}
D=9
# S1 relaxed then happy
b=.30
for i,(r,c) in enumerate(((60,(64,67,72)),(57,(60,64,69)))):
    t=i*.8; n(11,r-24,t,.5,70); [n(1,x,t+.0+.2*k,.4,58) for k,x in enumerate(c)]
t0=2.35;b=.31
prog_=[(48,(60,64,67)),(53,(60,65,69)),(55,(59,62,67)),(48,(60,64,67))]
mel=[79,76,79,84, 81,84,81,77, 79,83,86,83]
for i in range(8):
    r,c=prog_[min(i//2,3)]; t=t0+i*b
    n(11,r-12 if i%2==0 else r-5,t,.25,92); [n(1,x,t+b/2,.15,80) for x in c]; [n(1,x,t,.2,66) for x in c]
    n(D,36 if i%2==0 else 38,t,.1,80); n(D,42,t,.1,60); n(D,42,t+b/2,.1,50); n(D,39,t+b*(i%2),.1,60)
    m=mel[i]; n(7,m,t,.2,95); n(2,m,t,.4,70); n(7,mel[(i+1)%12]-0,t+b/2,.12,70)
# S2 dramatic
for x in(36,43,48,51): n(3,x,5.05,1.0,70)
for k,(t,x) in enumerate(((6.2,(48,51,54)),(6.85,(49,52,55)),(7.5,(50,53,56)))):
    [n(3,y,t,.45,100+k*8) for y in x]; n(D,41,t,.3,100); n(5,x[0]-12,t,.4,100)
for i in range(14): n(8,60+i//2,5.3+i*.19,.19,40+i*4)
for x in(39,45,51,57,60,66): n(3,x,8.1,1.5,122)
n(D,49,8.1,1,115); n(D,36,8.1,.3,120); n(D,41,8.1,.3,120); n(5,33,8.1,1.4,120)
for i in range(6): n(0,72-i,9.1+i*.13,.1,75)
# S3 frantic
b=.18; i=0; t=10.0; scale=[60,63,62,65,63,67,66,69]
while t<16.7:
    k=i//16; n(0,scale[i%8]+k,t,.12,95); n(11,(36 if i%4<2 else 43)+k,t,.12,95) if i%2==0 else None
    n(7,scale[(i*3)%8]+12+k,t,.1,70) if i%2 else None
    n(D,76 if i%2 else 77,t,.05,80); n(D,37,t,.05,60) if i%4==2 else None
    if i%8==0: n(D,36,t,.1,95); n(10,48+k,t,.3,85)
    if i%16==14: n(D,40,t,.1,85); n(D,40,t+b/2,.1,85)
    t+=b;i+=1
[n(3,x,16.72,.2,110) for x in(43,50,55,59)]; n(D,55,16.72,.3,105); n(5,31,16.72,.2,110)
# S4 sad violin
for t,d,x in((17.35,.75,76),(18.1,.45,74),(18.55,1.25,72),(20.0,.6,71),(20.6,.6,69),(21.2,1.0,68),(22.3,.55,72),(22.85,1.15,69)): n(4,x,t,d+.05,82)
for t,c in((17.35,(45,57,60)),(18.55,(41,57,60)),(20.0,(38,53,57)),(21.2,(40,56,59)),(22.3,(45,57,60))): [n(3,x,t,1.3,42) for x in c]
# S5 cheeky
b=.36
for i in range(9):
    t=24.35+i*b; r=[48,55,45,52,41,48,43,47,48][i]; n(11,r-12,t,.2,85); n(10,r,t,.15,60); [n(0,x,t+b/2,.1,62) for x in(((60,64,67),(60,64,69),(60,65,69),(59,62,67),(60,64,67))[i//2])]
    if i%2==0: n(D,76,t+b/2,.05,55)
for t,x,d in((27.62,67,.12),(27.78,67,.12),(27.94,69,.2),(28.18,67,.3),(28.62,71,.2),(28.86,72,.7)): n(6,x,t,d,95); n(7,x+12,t,d,90); n(0,x,t,.1,95)
[n(3,x,28.86,.5,95) for x in(48,55,60,64)]; n(5,36,28.86,.4,105); n(D,49,28.86,.8,85); n(D,36,28.86,.1,100); n(D,38,28.62,.1,90)
mid=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=500000))
for c,p in prog.items(): tr.append(mido.Message('program_change',channel=c,program=p)); tr.append(mido.Message('control_change',channel=c,control=91,value=55))
last=0
for t,on,c,p,v in sorted(P,key=lambda e:(e[0],e[1])):
    k=int(round(t*960)); tr.append(mido.Message('note_on' if on else 'note_off',channel=c,note=int(p),velocity=min(127,int(v)),time=k-last)); last=k
mid.save('m.mid'); subprocess.run('fluidsynth -ni -g 0.7 -r 48000 -F music.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 m.mid',shell=True,capture_output=True)
