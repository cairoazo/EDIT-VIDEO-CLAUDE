import subprocess,sys,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
S='/tmp/gaji/'; F=lambda w,s:ImageFont.truetype(S+f'font/{w}.ttf',s)
def layer(lines,col,size,y0,emoji=False):
    im=Image.new('RGBA',(1080,1920),(0,0,0,0)); d=ImageDraw.Draw(im); sh=Image.new('RGBA',(1080,1920),(0,0,0,0)); ds=ImageDraw.Draw(sh)
    for i,l in enumerate(lines):
        y=y0+i*size*1.12; f=F(900,size); last=emoji and i==len(lines)-1; x=540-(55 if last else 0)
        ds.text((x,y+8),l,font=f,fill=(0,0,0,190),anchor='mm'); d.text((x,y),l,font=f,fill=col,anchor='mm',stroke_width=5,stroke_fill=(16,18,30))
        if last:
            e=Image.new('RGBA',(136,128),(0,0,0,0)); ImageDraw.Draw(e).text((0,0),'😂',font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109),embedded_color=True); e=e.resize((100,94),Image.LANCZOS); im.alpha_composite(e,(int(x+d.textlength(l,f)/2+16),int(y-47)))
    s=sh.filter(ImageFilter.GaussianBlur(10)); s.alpha_composite(im); return s
L=[(27.70,layer(['GAJI MASUK','SEKEJAP.'],'white',108,1130),1190),(28.40,layer(['KOMITMEN','MENETAP','SELAMANYA.'],(255,206,51),104,1395,True),1510)]
g=np.zeros((1920,1080,4),np.uint8); g[...,3]=(np.clip((np.arange(1920)-880)/420,0,1)*165).astype(np.uint8)[:,None]; g[...,:3]=(10,12,24); G=Image.fromarray(g)
def back(x,o=1.7): x=max(0,min(1,x))-1; return 1+(o+1)*x**3+o*x*x
def comp(f,src=None):
    im=Image.open(src or S+f'fr/{f:04d}.png').convert('RGB').resize((1080,1920),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,45,2)); t=f/24
    if t>=27.5:
        im=im.convert('RGBA'); k=min(1,(t-27.5)/.3); q=G.copy(); q.putalpha(q.getchannel(3).point(lambda v:int(v*k))); im.alpha_composite(q)
        for t0,l,cy in L:
            if t>=t0-1e-6:
                s=max(.05,back((t-t0+1/24)/.25)); w,h=int(1080*s),int(1920*s); r=l.resize((w,h),Image.LANCZOS) if abs(s-1)>.002 else l; c=Image.new('RGBA',(1080,1920),(0,0,0,0)); c.paste(r,(int(540-540*s),int(cy-cy*s))); im.alpha_composite(c)
        im=im.convert('RGB')
    return im
if __name__=='__main__':
    if sys.argv[1]=='t': comp(712,S+'stl/0692.png').save(S+'end.png'); sys.exit()
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','24','-i','-','-i',S+'mix.wav','-vf','eq=saturation=1.10:contrast=1.04,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','slow','-crf','17','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-b:a','256k','-t','30','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    for f in range(720):
        p.stdin.write(comp(f).tobytes())
    p.stdin.close(); sys.exit(p.wait())
