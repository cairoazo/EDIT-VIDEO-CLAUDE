from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
P='/home/user/EDIT-VIDEO-CLAUDE/project/assets/fonts/'
Q='/home/user/EDIT-VIDEO-CLAUDE/snovax/assets/fonts/'
for w,p in((600,Q),(800,P),(900,P)):
    f=TTFont(f'{p}montserrat-latin-{w}-normal.woff2'); f.flavor=None; f.save(f'font/{w}.ttf')
F=lambda w,s:ImageFont.truetype(f'font/{w}.ttf',s)
def icon(d,k,x,y,s,c='white'):
    # simple vector icons in box s
    X=lambda a:x+a*s; Y=lambda a:y+a*s
    if k=='rumah': d.polygon([(X(.5),Y(.12)),(X(.95),Y(.52)),(X(.05),Y(.52))],fill=c); d.rectangle([X(.18),Y(.5),X(.82),Y(.9)],fill=c); d.rectangle([X(.42),Y(.62),X(.58),Y(.9)],fill='#555')
    if k=='kereta': d.rounded_rectangle([X(.04),Y(.45),X(.96),Y(.74)],s*.1,fill=c); d.polygon([(X(.2),Y(.47)),(X(.32),Y(.2)),(X(.7),Y(.2)),(X(.84),Y(.47))],fill=c); [d.ellipse([X(a-.11),Y(.62),X(a+.11),Y(.84)],fill='#333',outline=c,width=5) for a in(.27,.73)]
    if k=='loan': d.polygon([(X(.5),Y(.08)),(X(.95),Y(.36)),(X(.05),Y(.36))],fill=c); [d.rectangle([X(a-.06),Y(.42),X(a+.06),Y(.76)],fill=c) for a in(.2,.5,.8)]; d.rectangle([X(.06),Y(.8),X(.94),Y(.92)],fill=c)
    if k=='elektrik': d.polygon([(X(.6),Y(.05)),(X(.2),Y(.55)),(X(.46),Y(.55)),(X(.38),Y(.95)),(X(.8),Y(.42)),(X(.54),Y(.42))],fill=c)
    if k=='air': d.polygon([(X(.5),Y(.05)),(X(.8),Y(.55)),(X(.2),Y(.55))],fill=c); d.ellipse([X(.17),Y(.32),X(.83),Y(.95)],fill=c)
    if k=='internet':
        for r in(.62,.42,.22): d.arc([X(.5-r),Y(.78-r),X(.5+r),Y(.78+r)],225,315,fill=c,width=int(s*.1))
        d.ellipse([X(.43),Y(.72),X(.57),Y(.86)],fill=c)
    if k=='dapur': d.polygon([(X(.12),Y(.3)),(X(.95),Y(.3)),(X(.82),Y(.66)),(X(.24),Y(.66))],fill=c); d.line([(X(0),Y(.15)),(X(.1),Y(.15)),(X(.26),Y(.66))],fill=c,width=int(s*.07)); [d.ellipse([X(a-.08),Y(.74),X(a+.08),Y(.9)],fill=c) for a in(.34,.72)]
B=dict(rumah=('RUMAH','RM1,200.00','#e8453c'),kereta=('KERETA','RM850.00','#f08a1d'),loan=('LOAN','RM680.00','#8e44d6'),
 elektrik=('BIL ELEKTRIK','RM248.50','#eeb111'),air=('BIL AIR','RM60.00','#2490e8'),internet=('INTERNET','RM149.00','#12a884'),dapur=('BARANG DAPUR','RM300.00','#e0457b'))
for k,(t,a,c) in B.items():
    im=Image.new('RGBA',(900,300),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle([4,4,896,296],60,fill='white'); d.rounded_rectangle([36,46,244,254],46,fill=c); icon(d,k,70,80,140)
    s=72
    while d.textlength(t,F(900,s))>600: s-=2
    d.text((280,62),t,font=F(900,s),fill='#1b1f2a'); d.text((280,160),'- '+a,font=F(800,70),fill='#e02d2d'); im.save(f'tex/card_{k}.png')
W,H=720,1480
def screen(n,fn):
    im=Image.new('RGB',(W,H),'#1560d8'); d=ImageDraw.Draw(im)
    for y in range(H): d.line([(0,y),(W,y)],fill=(int(20+30*y/H),int(92+60*y/H),int(215+25*y/H)))
    d.text((50,34),'9:00',font=F(800,38),fill='white'); d.rounded_rectangle([610,40,670,72],8,outline='white',width=4); d.rectangle([616,46,650,66],fill='white')
    fn(im,d); im.save(f'tex/scr_{n}.png')
def ctr(d,y,t,w,s,c,x=W/2): d.text((x,y),t,font=F(w,s),fill=c,anchor='mm')
def idle(im,d): ctr(d,330,'9:00',800,190,'white'); ctr(d,470,'Jumaat, 25 hari bulan',600,42,'white')
def gaji(im,d):
    idle(im,d); d.rounded_rectangle([30,590,690,1010],54,fill='white')
    d.ellipse([70,630,190,750],fill='#17b45b'); d.line([(100,692),(124,718),(162,664)],fill='white',width=16,joint='curve')
    d.text((215,650),'GAJI MASUK!',font=F(900,62),fill='#1b1f2a'); ctr(d,850,'+RM3,500.00',900,84,'#12a04e'); ctr(d,950,'Diterima sebentar tadi',600,38,'#6b7280')
screen('idle',idle); screen('gaji',gaji)
def pay(k,done=False):
    t,a,c=B[k]
    def f(im,d):
        d.rounded_rectangle([30,170,690,1400],60,fill='white'); d.rounded_rectangle([250,250,470,470],54,fill=c); icon(d,k,285,285,150)
        s=78
        while d.textlength(t,F(900,s))>600: s-=2
        ctr(d,560,t,900,s,'#1b1f2a'); ctr(d,710,a,900,112,'#e02d2d')
        d.rounded_rectangle([90,960,630,1170],70,fill='#9aa3b2' if done else '#17b45b'); ctr(d,1065,'DIBAYAR' if done else 'BAYAR',900,84,'white')
    return f
for k in('elektrik','air','internet'): screen('pay_'+k,pay(k)); screen('done_'+k,pay(k,True))
def baki(im,d):
    ctr(d,250,'BAKI AKAUN',900,62,'white'); d.rounded_rectangle([30,350,690,720],56,fill='white'); ctr(d,535,'RM12.50',900,124,'#e02d2d')
    y=780
    for k in('internet','air','elektrik','loan'):
        t,a,c=B[k]; d.rounded_rectangle([30,y,690,y+135],36,fill='#eaf1ff'); d.rounded_rectangle([50,y+20,146,y+116],24,fill=c); icon(d,k,64,y+34,68)
        d.text((168,y+48),t.replace('BIL ','').title(),font=F(800,40),fill='#1b1f2a'); d.text((670,y+48),'-'+a[2:],font=F(800,40),fill='#e02d2d',anchor='ra'); y+=155
screen('baki',baki)
im=Image.new('RGB',(600,280),'#4fae6a'); d=ImageDraw.Draw(im); d.rectangle([14,14,585,265],outline='#e3f6df',width=8); d.ellipse([190,30,410,250],fill='#d4f0cf'); ctr(d,140,'RM',900,110,'#2c7a45',300)
for x in(100,500): ctr(d,140,'$' if 0 else 'RM',800,44,'#e3f6df',x)
im.save('tex/note.png')
