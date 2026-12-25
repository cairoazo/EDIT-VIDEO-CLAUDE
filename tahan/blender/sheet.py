"""Character lineups. usage: sheet.py <trail|rain|summit> out.png [w h samples] [who]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from char import *
o,out=sys.argv[1:3]; w,h,s=map(int,sys.argv[3:6]) if len(sys.argv)>5 else (2400,1000,64); who=sys.argv[6:]or list(CAST)
reset(); FOG['max']=0
bg={'trail':'#e9c17e','rain':'#8fb0ad','summit':'#9cc3e0'}[o]; sky(hexc(bg),hexc(bg),1,amb=.75)
gm=mat('bg',bg,.9); mesh('g',[(-30,-10,0),(30,-10,0),(30,3,0),(30,6,3),(30,7,20),(-30,7,20),(-30,6,3),(-30,3,0)],[(0,1,2,7),(7,2,3,6),(6,3,4,5)],gm)
light('AREA',(-3,-5,5),(0,0,.9),420,(1,.93,.82),2.5); light('AREA',(5,-4,2.5),(0,0,.9),110,(.8,.9,1),4); light('AREA',(2,3.2,4),(0,0,1.1),420,(1,.85,.65),2)
P={'arif':dict(rh=(-.13,-.2,.98),lh=(.13,-.2,.98),mouth='smile'),'mei':dict(rh=(-.27,-.12,.62),lh=(.34,-.18,1.28),mouth='open',head=(0,0,6)),'ravi':dict(lh=(.24,.0,.66),rh=(-.4,-.12,.86),mouth='laugh',poles=('R',)),
 'siti':dict(lh=(.12,-.2,.97),rh=(-.14,-.2,.95),mouth='smile',head=(0,0,-5)),'jai':dict(lh=(.24,.02,.64),rh=(-.3,-.16,1.32),mouth='open',brow=1),'pakman':dict(lh=(.38,-.14,.84),rh=(-.23,-.02,.64),mouth='smile',poles=('L',))}
n=len(who)
for i,k in enumerate(who):
    x=(i-(n-1)/2)*.98; build(k,(x,0,0),-math.degrees(math.atan2(x,9))*.4+(6 if i%2 else -6),o,**P[k])
camera((0,-9,1.05),(0,0,1.0),36/ (2*1.17/9) )
render(out,w,h,s,.0)
