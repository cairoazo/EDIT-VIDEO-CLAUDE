"""Betulkan plate: siluet jet tunggal + langit kosong; rim beret hijau -> maroon gelap; plat lori kabur. guna: fix_plates.py RAW OUT"""
import sys, cv2, numpy as np
raw, out = sys.argv[1:3]
im = cv2.imread(f"{raw}/jets_1.png"); g = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (3, 3), 0).astype(np.float32)
y0, y1, x0, x1 = 836, 1130, 170, 612
c = im[y0:y1, x0:x1]; a = np.clip((138 - g[y0:y1, x0:x1]) / 45, 0, 1)
n, lab, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8)); k = 1 + np.argmax(st[1:, 4])
a *= cv2.dilate((lab == k).astype(np.uint8), np.ones((5, 5)))
a[:4] *= np.linspace(0, 1, 4)[:, None]
big = lambda z: cv2.resize(z, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
cv2.imwrite(f"{out}/jet.png", np.dstack([big(np.clip(c * .8, 0, 255).astype(np.uint8)), (np.clip(big(a), 0, 1) * 255).astype(np.uint8)]))
s = cv2.imread(f"{raw}/jets_2.png"); m = np.zeros(s.shape[:2], np.uint8)
sg = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY); m[380:1010, 230:460] = (sg[380:1010, 230:460] < 95) * 255
m = cv2.dilate(m, np.ones((15, 15))); sm = cv2.resize(cv2.inpaint(cv2.resize(s, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), cv2.resize(m, (192, 336)), 5, cv2.INPAINT_TELEA), (768, 1344), interpolation=cv2.INTER_CUBIC)
w = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 5)[..., None]; w = np.clip(w * 1.6, 0, 1)
cv2.imwrite(f"{raw}/sky_9.png", (s * (1 - w) + (sm + np.random.default_rng(1).normal(0, 3, s.shape)) * w).clip(0, 255).astype(np.uint8))
b = cv2.imread(f"{raw}/beret_3.png"); h = cv2.cvtColor(b, cv2.COLOR_BGR2HSV).astype(np.float32)
t = np.clip((h[..., 1] - 60) / 40, 0, 1) * ((h[..., 0] > 78) & (h[..., 0] < 112)); t[:560] = 0; t = cv2.GaussianBlur(t, (0, 0), 1.5)[..., None]
L = h[..., 2:3]; b = b * (1 - t) + t * L * np.array([.22, .16, .42]); cv2.imwrite(f"{raw}/beret_9.png", b.astype(np.uint8))
r = cv2.imread(f"{out}/road.jpg")
if r is not None: r[1610:1665, 650:790] = cv2.GaussianBlur(r[1560:1720, 600:840], (0, 0), 14)[50:105, 50:190]; cv2.imwrite(f"{out}/road.jpg", r, [1, 93])
