import torch,sys,time,cv2,numpy as np,os
from diffusers import LTXImageToVideoPipeline,LTXVideoTransformer3DModel,AutoencoderKLLTXVideo,FlowMatchEulerDiscreteScheduler
from PIL import Image
W,H=704,480
import diffusers.pipelines.ltx.pipeline_ltx_image2video as L
def rt(sch,n=None,device=None,timesteps=None,sigmas=None,**k):
  s=torch.tensor([1.0,0.9937,0.9875,0.9812,0.975,0.9094,0.725,0.4219,0.0])
  sch.sigmas=s; sch.timesteps=s[:-1]*1000; sch.num_inference_steps=8; sch._step_index=None; sch._begin_index=None
  return sch.timesteps,8
L.retrieve_timesteps=rt
F='dl/ltx.safetensors'; R='Lightricks/LTX-Video-0.9.7-distilled'
if __name__=='__main__':
  tr=LTXVideoTransformer3DModel.from_single_file(F,config='Lightricks/LTX-Video',subfolder='transformer',torch_dtype=torch.bfloat16)
  va=AutoencoderKLLTXVideo.from_single_file(F,config=R,subfolder='vae',torch_dtype=torch.bfloat16)
  sc=FlowMatchEulerDiscreteScheduler.from_pretrained(R,subfolder='scheduler')
  pipe=LTXImageToVideoPipeline(scheduler=sc,vae=va,text_encoder=None,tokenizer=None,transformer=tr)
  emb=torch.load('emb.pt'); os.makedirs('gen',exist_ok=True)
  for a in sys.argv[1:]:
    k,n,seed=map(int,a.split(':')); t=time.time()
    im=Image.open(f'up/{k:02d}.png'); w,h=im.size; r=W/H
    if w/h>r: c=(w-h*r)/2; im=im.crop((c,0,w-c,h))
    else: c=(h-w/r)/2; im=im.crop((0,c,w,h-c))
    im=im.resize((W,H),Image.LANCZOS); e,m=emb[k]
    v=pipe(image=im,prompt_embeds=e,prompt_attention_mask=m,width=W,height=H,num_frames=n,frame_rate=24,
      guidance_scale=1.0,decode_timestep=0.05,decode_noise_scale=0.025,
      generator=torch.Generator().manual_seed(seed),output_type='np').frames[0]
    np.save(f'gen/{k:02d}_{seed}.npy',(v*255).round().astype('uint8')); print(k,seed,v.shape,time.time()-t,flush=True)
