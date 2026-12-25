import sys,json,subprocess,textwrap
from scenes import *
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1)
T=json.load(open('tl.json'));ST={
'1.2a':('Mak','Eh! Awak semua!'),'1.2b':('Mak','Dah pukul berapa ni? Kerja rumah dah buat belum?'),
'1.3a':('Kakak','Kakak dah pesan tadi! Tolong kemas halaman, buang sampah, lepas tu baru boleh main!'),'1.3b':('Kakak','Sekarang ni, cepat masuk rumah!'),
'2.1c':('Abang','Maaf, mak…'),'2.1d':('Abang','Maaf, kakak.'),'2.1b':('Abang','Kami leka main bola…'),
'2.2a':('Mak','Main bola tu bagus, badan sihat, semangat pun kuat.'),'2.2b':('Mak','Tapi… jangan sampai lupa tanggungjawab.'),'2.2c':('Mak','Pelajaran, kerja rumah dan tolong keluarga tetap utama!'),
'2.3a':('Kakak','Kita kena pandai urus masa.'),'2.3b':('Kakak','Main, boleh… tapi janji, tanggungjawab dah selesai dulu. Setuju?'),
'3.1a':('Abang','Setuju, mak!'),'3.1b':('Abang','Kami janji, lepas ni kami siap dulu kerja rumah, tolong mak dan kakak… baru main bola.'),
'3.2a':('Mak','Bagus… itulah anak-anak yang bertanggungjawab.')}
COL={'Mak':(226,190,240),'Kakak':(255,170,190),'Abang':(255,214,92)}
F8=lambda s:ImageFont.truetype('m800.ttf',s)
def text_layer(rows,size,y,stroke=7,shadow=True,x=None):
    im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im);f=F8(size)
    for i,(s,c) in enumerate(rows): d.text((x or W/2,y+i*size*1.22),s,font=f,fill=c+(255,),anchor='mm',stroke_width=stroke,stroke_fill=(18,14,22,255))
    return np.array(im)
def wrap(s,n=44):
    r=textwrap.wrap(s,n)
    if len(r)==2: r=textwrap.wrap(s,max(len(s)//2+5,24))
    return r
SUB={}
for k,(who,s) in ST.items():
    r=wrap(s);SUB[k]=text_layer([(x,COL[who]) for x in r],54,1010-(len(r)-1)*66)
TITLE=text_layer([('BUDAK-BUDAK',(255,255,255)),('MAIN BOLA',(255,210,63))],112,800,12)
def quote():
    im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im);d.rounded_rectangle((1290,60,1872,440),34,fill=(20,22,28,232),outline=(232,196,92,255),width=4)
    for i,(s,c) in enumerate([('“Bermain itu',(255,214,92)),('menyeronokkan,',(255,255,255)),('tapi tanggungjawab',(255,255,255)),('itu lebih utama.”',(255,214,92))]): d.text((1581,125+i*83),s,font=F8(49),fill=c+(255,),anchor='mm')
    return np.array(im)
Q=quote()
def over(fr,L,a):
    if a<=0:return fr
    ys=np.where(L[...,3].any(1))[0];y0,y1=ys[0],ys[-1]+1;al=L[y0:y1,:,3:4].astype('f4')/255*a
    fr[y0:y1]=(fr[y0:y1]*(1-al)+L[y0:y1,:,2::-1]*al).astype('u1');return fr
def shift(L,s):
    M=np.float32([[s,0,(1-s)*W/2],[0,s,(1-s)*868]]);return cv2.warpAffine(L,M,(W,H))
def make(i):
    t=i/25
    for k,a,b in T['shots']:
        if a-1e-6<=t<b-1e-6 or b==T['shots'][-1][2]: break
    fr=frame(k,t-a,b-a,T['o'][i],T['act'][i]).copy()
    if k=='1.1':
        u=t-.35
        if u>0: s=1+.35*max(0,1-u/.22)**2-0.0;fr=over(fr,shift(TITLE,s),min(1,u/.15)*min(1,max(0,(b-t-.1)/.25)))
    if k=='3.3': fr=over(fr,Q,float(sm(np.float64((t-a-.45)/.4))))
    for n,x,y in T['lines']:
        if n in SUB and x-.05<=t<y+.15: fr=over(fr,SUB[n],min(1,(t-x+.09)/.1))
    fade=min(1,(t+.04)/.3,(T['nf']/25-t)/.5);return fr if fade>=1 else (fr*max(0,fade)).astype('u1')
if __name__=='__main__':
    j,n=int(sys.argv[1]),int(sys.argv[2]);N=T['nf'];r=range(N*j//n,N*(j+1)//n)
    if len(sys.argv)>3:r=range(*map(int,sys.argv[3].split(',')))
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1920x1080','-r','25','-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',f'part{j}{"x" if len(sys.argv)>3 else ""}.mp4'],stdin=subprocess.PIPE)
    for i in r: p.stdin.write(make(i).tobytes())
    p.stdin.close();p.wait()
