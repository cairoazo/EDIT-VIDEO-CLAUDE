import torch,numpy as np,cv2,os
from spandrel import ModelLoader
im=cv2.imread('board.png'); os.makedirs('up',exist_ok=True)
B={1:(5,105,327,333),2:(336,105,650,333),3:(658,105,1012,333),4:(1021,105,1333,333),5:(1343,105,1666,333),
6:(5,389,327,602),7:(336,389,650,602),8:(658,389,1012,602),9:(1021,389,1333,602),10:(1343,389,1666,602),
11:(5,658,327,887),12:(336,658,639,887),13:(649,658,952,887),14:(962,658,1304,887),15:(1314,658,1666,887),0:(0,0,1671,99)}
m=ModelLoader().load_from_file('dl/anime6b.pth').model.eval()
with torch.inference_mode(), torch.autocast('cpu',torch.bfloat16):
  for k,(a,b,c,d) in B.items():
    x=torch.from_numpy(im[b+1:d-1,a+1:c-1,::-1].copy()).permute(2,0,1)[None].float()/255
    y=m(x).float().clamp(0,1)[0].permute(1,2,0).numpy()[:,:,::-1]
    cv2.imwrite(f'up/{k:02d}.png',(y*255).round().astype('uint8')); print(k,y.shape,flush=True)
