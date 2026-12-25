import torch,numpy as np,cv2,sys,glob,os,time
from spandrel import ModelLoader
m=ModelLoader().load_from_file('dl/av3.pth').model.eval().to(memory_format=torch.channels_last); os.makedirs('hi',exist_ok=True)
for f in sys.argv[1:]:
    a=np.load(f'gen/{f}.npy'); t=time.time(); out=[]
    with torch.inference_mode(),torch.autocast('cpu',torch.bfloat16):
        for x in a:
            y=m(torch.from_numpy(x.copy()).permute(2,0,1)[None].float().div(255).to(memory_format=torch.channels_last)).float().clamp(0,1)[0].permute(1,2,0).numpy()
            out.append(cv2.resize((y[:,:,::-1]*255).round().astype('uint8'),(1920,1309),interpolation=cv2.INTER_AREA))
    np.save(f'hi/{f}.npy',np.array(out)); print(f,time.time()-t,flush=True)
