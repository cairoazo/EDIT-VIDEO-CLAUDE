from engine import *
import functools
@functools.lru_cache(None)
def img(k): return cv2.imread(f'u{k}.png')
@functools.lru_cache(None)
def dep(k): return np.load(f'd{k}.npy')
@functools.lru_cache(None)
def rgba(n): return cv2.imread(f'l_{n}.png',-1)
lerp=lambda a,b,t:a+(b-a)*t
ease=lambda t:float(sm(np.float64(t)))
# mouths: (type, c, ang, hw, hh/sag, maxgap); eyes: (c,ang,hw,hh,seed)
S={
'1.2':dict(m=('o',(655,394),12,34,22),eyes=[((622,292),12,30,18,1),((716,318),12,20,16,1)],cam=((1000,526,1010),(930,500,900)),
  head=((640,300),(170,190),(640,480)),sway=[((1920,500),(330,400),(2000,1000),1.3,2),((1540,850),(170,190),(1560,1052),1.6,4)],arms=[]),
'1.3':dict(m=('o',(645,535),10,42,19),eyes=[((605,380),8,46,30,2),((752,420),8,32,26,2)],cam=((900,498,960),(850,480,850)),
  head=((620,340),(220,270),(560,640)),sway=[((2080,480),(260,360),(2100,950),1.2,1),((1680,600),(200,300),(1750,950),1.5,3),((1290,770),(190,180),(1310,980),1.7,5)],arms=[((710,740),(130,130),(430,990))]),
'2.1':dict(m=('c',(1105,690),0,42,-4,20),eyes=[((1030,565),3,44,19,1),((1210,570),-3,40,18,1),((562,663),0,36,14,3),((692,660),0,26,14,3),((1445,732),0,34,15,5),((1586,740),0,30,14,5)],cam=((1000,500,930),(1080,500,830)),
  head=((1090,420),(290,320),(1090,760)),sway=[((590,560),(200,230),(600,800),1.4,2),((1500,620),(190,220),(1500,840),1.4,4),((130,400),(170,500),(100,968),.8,1)],arms=[]),
'2.2':dict(m=('o',(745,676),8,68,32),eyes=[((685,440),8,66,42,2),((895,498),6,44,38,2)],cam=((900,585,900),(860,560,820)),
  head=((730,450),(300,370),(640,850)),sway=[],arms=[((1030,850),(150,190),(860,1080))]),
'2.3':dict(m=('c',(657,652),20,64,14,46),eyes=[((625,455),12,58,42,1),((805,522),8,36,34,1)],cam=((900,498,970),(960,490,880)),
  head=((640,430),(290,370),(520,800)),sway=[((2060,480),(180,330),(2080,980),1.0,3),((1780,800),(260,250),(1800,1100),1.2,1),((1260,850),(240,190),(1260,1080),1.5,5)],arms=[((800,840),(130,130),(560,1050))]),
'3.1':dict(m=('o',(882,508),-6,62,20),eyes=[((775,392),-5,46,28,3),((935,370),-10,34,30,3),((360,603),-5,34,22,1),((478,585),0,24,20,1),((1825,588),5,26,22,5),((1945,625),8,34,24,5)],cam=((850,490,900),(1345,490,930)),
  head=((760,370),(260,280),(800,660)),sway=[((330,560),(200,230),(370,780),1.6,2),((1960,570),(200,220),(1940,790),1.8,4)],arms=[]),
'3.2':dict(m=('c',(668,518),14,42,8,28),eyes=[((648,390),10,42,26,2),((762,418),8,26,22,2),((1665,448),10,26,24,4),((1795,486),6,40,20,4),((1062,675),-8,30,30,1),((1205,712),8,40,28,1)],cam=((950,526,1010),(1080,540,1000)),
  head=((620,350),(230,240),(580,640)),sway=[((1220,680),(260,240),(1140,920),2.0,3),((1810,440),(260,280),(1850,740),1.5,5)],arms=[]),
'3.3':dict(m=None,eyes=[],cam=((890,560,860),(930,508,972)),head=((410,320),(150,160),(380,460)),
  sway=[((670,420),(130,150),(660,570),2.0,3),((900,520),(130,140),(930,670),2.4,1),((1190,510),(140,140),(1150,650),2.6,5)],arms=[]),
}
def frame(k,t,dur,o,act):
    """o mouth openness 0..1; act smoothed speech energy 0..1"""
    if k=='1.1': return run(t,dur)
    s=S[k];im=img(k).copy();h,w=im.shape[:2]
    m=s['m']
    if m:
        if m[0]=='o': mouth_open(im,m[1],m[2],m[3],m[4],.22+.88*o)
        else: mouth_closed(im,m[1],m[2],m[3],m[4],m[5]*o,m[5])
    for c,a,hw,hh,sd in s['eyes']: blink(im,c,a,hw,hh,blinkcurve(t,sd))
    p=ease(t/dur);A,B=s['cam'];vh=lerp(A[2],B[2],p);vw=vh*16/9
    cx=lerp(A[0],B[0],p);cy=lerp(A[1],B[1],p);cx=np.clip(cx,vw/2+6,w-vw/2-6);cy=np.clip(cy,vh/2+4,h-vh/2-4)
    x,y=camera(cx,cy,vh);f=Field(x,y)
    par=(p-.5)*26*(1 if B[0]>=A[0] else -1)
    d=cv2.remap(dep(k),x,y,cv2.INTER_LINEAR);f.dx+=par*(d-.5)
    c,r,pv=s['head'];nod=1.4*sin(t*2.1)+2.2*act*sin(t*5.3)
    if k=='2.1': nod=.8*sin(t*1.4)+1.0*act*sin(t*4)
    f.move(c,r,pv,nod,ty=4*act*sin(t*7),sy=1)
    for c,r,pv,a,sd in s['sway']: f.move(c,r,pv,a*sin(t*(1.5+.13*sd)+sd),ty=2*sin(t*2+sd))
    for c,r,pv in s['arms']: f.move(c,r,pv,(1.2*sin(t*2)+5.0*act*sin(t*8.5)))
    f.dy+=3.5*sin(t*2.2)*sm((y-h*.45)/(h*.5))   # breathing
    return cv2.remap(im,x+f.dx.astype('f4'),y+f.dy.astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def runner(n,ph,P,amp):
    im=rgba(n);h,w=im.shape[:2];x0,y0,x1,y1=P['box'];Y,X=np.mgrid[y0:y1,x0:x1].astype('f4');f=Field(X,Y)
    for i,(c,r,pv,a,sg) in enumerate(P['limbs']): f.move(c,r,pv,a*sg*sin(ph),soft=.35)
    c,r,pv=P['head'];f.move(c,r,pv,2.2*sin(2*ph+.6))
    out=np.zeros_like(im);out[y0:y1,x0:x1]=cv2.remap(im,X+f.dx.astype('f4'),Y+f.dy.astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT);return out
RP={'red':dict(box=(560,20,1330,968),head=((1060,210),(170,190),(1010,420)),limbs=[((700,520),(80,130),(830,430),15,1),((1195,590),(80,70),(1090,450),13,-1),((740,880),(130,120),(860,730),9,-1),((970,860),(90,130),(930,720),9,1)]),
'blue':dict(box=(150,310,570,968),head=((410,430),(90,90),(400,540)),limbs=[((230,580),(50,60),(290,510),10,1),((480,630),(50,45),(460,530),8,-1),((290,850),(60,100),(310,700),13,1),((370,790),(35,40),(380,700),13,-1)]),
'yellow':dict(box=(1220,320,1660,968),head=((1510,430),(80,90),(1500,530)),limbs=[((1320,590),(50,60),(1390,510),11,1),((1580,620),(50,50),(1530,540),9,-1),((1310,770),(75,70),(1400,700),12,-1),((1460,800),(55,90),(1450,690),13,1)])}
def run(t,dur):
    bg=rgba('bg')[...,:3];h,w=bg.shape[:2];p=t/dur
    bgx=lerp(40,-150,p)
    fr=cv2.warpAffine(bg,np.float32([[1.1,0,-110+bgx],[0,1.1,-85]]),(w,h),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    def shadow(cx,cy,rx,ry,a):
        m=np.zeros((h,w),'f4');cv2.ellipse(m,(int(cx),int(cy)),(int(rx),int(ry)),0,0,360,a,-1);return cv2.GaussianBlur(m,(0,0),9)
    w0=2*pi*1.9
    B=lambda ph:abs(sin(ph))
    pos={'yellow':(lerp(-90,40,p),-12*B(t*w0+1.9),t*w0+1.9),'blue':(lerp(-60,150,p),-14*B(t*w0+.8),t*w0+.8),'red':(lerp(-110,60,p),6-16*B(t*w0),t*w0)}
    bx=1160+lerp(-60,130,p)+34*sin(t*w0*.5);hop=abs(sin(t*w0*.5+.4))**1.5*34;by=838-hop+130-34
    sh=shadow(290+pos['blue'][0],915,70,10,.5)+shadow(1440+pos['yellow'][0],880,75,9,.45)
    sh+=shadow(bx,by+hop+118,100,12,.5)
    fr=(fr*(1-np.clip(sh,0,.55))[...,None]).astype('u1')
    for n in ('yellow','blue'):
        dx,dy,ph=pos[n];fr=affine_over(fr,runner(n,ph,RP[n],1),np.float32([[1,0,dx],[0,1,dy]]))
    dx,dy,ph=pos['red'];L=runner('red',ph,RP['red'],1);a=radians(1.5*sin(ph));px,py=950,700
    M=np.float32([[cos(a),-sin(a),px-px*cos(a)+py*sin(a)+dx],[sin(a),cos(a),py-px*sin(a)-py*cos(a)+dy]]);fr=affine_over(fr,L,M)
    B_=ball(118,(bx-1100)/118*1.2+t*5);r_=B_.shape[0]/2;fr=affine_over(fr,B_,np.float32([[1,0,bx-r_],[0,1,by-r_]]))
    vh=lerp(925,860,p);x,y=camera(lerp(960,1090,p),lerp(vh/2+8,vh/2+72,p),vh)
    return cv2.remap(fr,x,y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
