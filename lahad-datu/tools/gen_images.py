"""Jana plate gambar (SDXL Lightning, CPU). guna: gen_images.py MODEL OUT seed[,seed] [id ...]"""
import sys, os, time, torch
from diffusers import StableDiffusionXLPipeline, DPMSolverSDEScheduler, DPMSolverMultistepScheduler
model, out, seeds, only = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")], sys.argv[4:]
ST = ", cinematic documentary photograph, muted desaturated sepia teal colour grade, overcast haze, 35mm film grain, photorealistic, highly detailed"
P = {
"village": "remote coastal fishing village in Borneo, weathered wooden stilt houses with rusty zinc roofs, coconut palms, muddy shore, thick fog, large empty pale misty sky in upper half",
"boats": "distant silhouettes of six long wooden outrigger motor boats on calm grey sea heading to shore at dawn, seen from far away on the beach, thick sea fog, palm leaves framing the edge, large empty pale sky in upper half",
"road": "muddy dirt road cutting through dense oil palm plantation, red and white road barrier blocking the road, parked dark green army truck, mist, nobody, large pale sky at top",
"dawn": "abandoned wooden village house among coconut palms at dark dawn, thick drifting smoke, dim orange glow behind trees, ominous, dark moody, nobody",
"beret": "two identical dark maroon red wool military berets side by side on an old wooden table in the lower half, small white jasmine flowers, single beam of light, black empty background in upper half, still life, only maroon and brown colours",
"water": "water village on wooden stilts above black sea at night, narrow wooden plank walkway leading to dark houses, one dim warm lantern, moonlit fog, ominous, nobody",
"jet1": "one single F/A-18 Hornet fighter jet flying high in plain pale grey cloudy sky, seen from below side view, small in frame, dark silhouette, minimalist, large empty sky",
"jets": "three small distant fighter jets flying in wide spaced formation, far apart from each other, plain pale cloudy sky, seen from below, dark silhouettes, minimalist, huge empty sky",
"smoke": "aerial view of tropical palm forest and coastline, tall dark smoke columns rising from the jungle, grey morning haze, large pale sky at top",
"patrol": "grey navy patrol boat cruising on calm open sea at sunrise, wake behind it, misty islands on horizon, large pale empty sky in upper half",
"candles": "hundreds of small lit candles and white flowers on dark stone steps at night, shallow depth of field, memorial vigil, warm glow, dark empty background in upper half, nobody",
}
NEG = "text, watermark, logo, letters, cartoon, illustration, painting, deformed, blurry, oversaturated, face, portrait, frame, border"
pipe = StableDiffusionXLPipeline.from_pretrained(model, torch_dtype=torch.bfloat16, variant="fp16", use_safetensors=True)
pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config, algorithm_type="sde-dpmsolver++", use_karras_sigmas=True)
pipe.vae.to(torch.float32); pipe.vae.config.force_upcast = False
pipe.unet.to(memory_format=torch.channels_last); pipe.set_progress_bar_config(disable=True)
for s in seeds:
    for k in (only or P):
        f = f"{out}/{k}_{s}.png"
        if os.path.exists(f): continue
        t = time.time()
        lat = pipe(P[k] + ST, negative_prompt=NEG, width=768, height=1344, num_inference_steps=6, guidance_scale=1.6,
                   generator=torch.Generator().manual_seed(s), output_type="latent").images
        with torch.no_grad():
            im = pipe.vae.decode(lat.float() / pipe.vae.config.scaling_factor).sample
        pipe.image_processor.postprocess(im)[0].save(f); print(k, s, round(time.time() - t), flush=True)
