import torch,json
from transformers import T5EncoderModel,T5Config,AutoTokenizer
from safetensors.torch import load_file
from prompts import P
cfg=T5Config.from_pretrained('dl/cfg/text_encoder')
with torch.device('meta'): m=T5EncoderModel(cfg)
sd=load_file('dl/t5.safetensors'); 
for k in list(sd): sd[k]=sd[k].to(torch.bfloat16)
if 'shared.weight' in sd: sd['encoder.embed_tokens.weight']=sd['shared.weight']
print(m.load_state_dict(sd,strict=False,assign=True)); m.eval()
t=AutoTokenizer.from_pretrained('dl/cfg/tokenizer',use_fast=False)
out={}
with torch.inference_mode():
  for k,p in P.items():
    b=t(p,padding='max_length',max_length=128,truncation=True,return_tensors='pt')
    out[k]=(m(**b).last_hidden_state.clone(),b.attention_mask.bool())
print(out[1][0].std(),out[1][0].isnan().any()); torch.save(out,'emb.pt')
