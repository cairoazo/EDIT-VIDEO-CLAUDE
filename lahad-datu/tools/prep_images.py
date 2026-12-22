"""Upscale 2x (Real-ESRGAN) + grade filem. guna: prep_images.py RAW ESR_PTH OUT nama=seed ..."""
import sys, numpy as np, torch
from PIL import Image, ImageFilter
from spandrel import ModelLoader
raw, pth, out = sys.argv[1:4]; net = ModelLoader().load_from_file(pth).model.eval()
for a in sys.argv[4:]:
    k, s = a.split("="); im = np.asarray(Image.open(f"{raw}/{k}_{s}.png").convert("RGB")).astype(np.float32) / 255
    x = torch.from_numpy(im).permute(2, 0, 1)[None]; H = x.shape[2]; o = []
    with torch.no_grad(), torch.autocast("cpu", torch.bfloat16):
        for y in range(0, H, 336):
            p = max(0, y - 16); q = min(H, y + 352); z = net(x[:, :, p:q]).float(); o.append(z[:, :, (y - p) * 2:(y - p) * 2 + 2 * (min(H, y + 336) - y)])
    y = torch.cat(o, 2)[0].permute(1, 2, 0).clamp(0, 1).numpy()
    base = np.asarray(Image.fromarray((im * 255).astype(np.uint8)).resize((y.shape[1], y.shape[0]), Image.LANCZOS)) / 255.
    y = .75 * y + .25 * base; l = (y @ [.3, .59, .11])[..., None]
    y = l + (y - l) * .62; y = y * (1 - .30) + .30 * (l * np.array([1.06, .98, .84])); y = np.clip(y, 0, 1)
    y = y + .10 * (y - .5) * (1 - np.abs(2 * y - 1)); y = .015 + y * .965
    Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).save(f"{out}/{k}.jpg", quality=92); print(k, flush=True)
