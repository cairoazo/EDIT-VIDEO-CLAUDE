"""Build the neon-green background plate for the 'gunung' reel.

Input : gunung/fr/%04d.jpg (1080x1936 frames), gunung/matte/%04d.png (person mattes, 540x968)
Output: gunung/plate/%04d.jpg (1080x1920) -> person kept in colour, background turned into a
        dark green 'hologram room' with grid floor, light beams and a green rim glow on the person.
Usage : python3 tools/gunung_plate.py <first> <step>   (run several in parallel)
"""
import cv2, numpy as np, glob, os, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', 'gunung')
FR = sorted(glob.glob(f'{ROOT}/fr/*.jpg'))
OUT = f'{ROOT}/plate'; os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
Y0 = 8  # crop 1936 -> 1920

def load_matte(i):
    i = min(max(i, 0), len(FR) - 1)
    p = f'{ROOT}/matte/{i+1:04d}.png'
    m = cv2.imread(p, cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    return cv2.resize(m, (W, 1936), interpolation=cv2.INTER_LINEAR)[Y0:Y0 + H]

def build_static():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # perspective grid floor below the horizon
    hor = 1180
    vy = hor - 420                     # vanishing point above the horizon
    img = np.zeros((H, W), np.uint8)
    cx = W / 2
    for k in range(-16, 17):
        x_bot = cx + k * 150
        xh = cx + (x_bot - cx) * (hor - vy) / (H - vy)
        cv2.line(img, (int(xh), hor), (int(x_bot), H), 255, 3, cv2.LINE_AA)
    for n in range(1, 40):
        y = vy + (H - vy) / (1 + 0.42 * (n - 1)) if False else hor + (H - hor) * (0.78 ** (n - 1))
        if y - hor < 3: break
        cv2.line(img, (0, int(y)), (W, int(y)), 255, 3, cv2.LINE_AA)
    grid = img.astype(np.float32) / 255
    fade = np.clip((yy - hor) / (H - hor), 0, 1) ** 0.8
    grid *= fade * 0.55
    grid = grid + cv2.GaussianBlur(grid, (0, 0), 6) * 1.4  # glow
    # light beams from the top
    beams = np.zeros((H, W), np.float32)
    for bx, bw, a in [(180, 90, .5), (420, 140, .8), (640, 110, .6), (880, 80, .45), (540, 260, .35)]:
        poly = np.array([[bx - bw * .3, -10], [bx + bw * .3, -10], [bx + bw * 1.6, H * .85], [bx - bw * 1.6, H * .85]], np.int32)
        t = np.zeros((H, W), np.uint8); cv2.fillPoly(t, [poly], 255)
        beams += t.astype(np.float32) / 255 * a
    beams = cv2.GaussianBlur(beams, (0, 0), 40) * np.clip(1 - yy / (H * .9), 0, 1) ** 1.3
    vign = np.clip(1 - (((xx - cx) / (W * .75)) ** 2 + ((yy - H * .45) / (H * .7)) ** 2), 0, 1) ** 0.6
    return grid, beams, vign

GRID, BEAMS, VIGN = build_static()
GREEN = np.array([0.42, 1.0, 0.55], np.float32)[::-1]  # BGR for #8cffb0-ish neon green -> (B,G,R)
GREEN = np.array([0.55, 1.0, 0.36], np.float32)          # B,G,R

def frame(i):
    f = cv2.imread(FR[i]).astype(np.float32)[Y0:Y0 + H] / 255
    # temporal smoothing of the matte to kill flicker
    m = (load_matte(i - 1) + 2 * load_matte(i) + load_matte(i + 1)) / 4
    m = cv2.GaussianBlur(m, (0, 0), 1.6)
    m = np.clip((m - 0.08) / 0.84, 0, 1)
    # background: luminance only, darkened + green tint + blurred
    L = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    L = cv2.GaussianBlur(L, (0, 0), 5)
    L = np.clip((L - 0.25) / 0.75, 0, 1) ** 1.6
    bg = L[..., None] * np.array([0.16, 0.34, 0.07], np.float32) + np.array([0.018, 0.035, 0.012], np.float32)
    bg *= VIGN[..., None]
    bg += (GRID * 0.9)[..., None] * GREEN * 0.75
    bg += (BEAMS * 0.16)[..., None] * np.array([0.75, 1.0, 0.7], np.float32)
    # person: keep colour, slightly cooled, green lift in shadows
    p = f * 0.9
    gray = cv2.cvtColor(p, cv2.COLOR_BGR2GRAY)[..., None]
    p = gray + (p - gray) * 0.85
    p = p * 0.8 + (gray * np.array([0.55, 1.0, 0.6], np.float32)) * 0.2 + np.array([0.0, 0.025, 0.0], np.float32) * (1 - gray)
    out = bg * (1 - m[..., None]) + p * m[..., None]
    # rim glow around the person
    halo = np.clip(cv2.GaussianBlur(m, (0, 0), 14) - m, 0, 1)
    edge = np.clip(m - cv2.erode(m, np.ones((7, 7), np.uint8)), 0, 1)
    edge = cv2.GaussianBlur(edge, (0, 0), 2)
    out += (halo * 0.9 + edge * 0.35)[..., None] * GREEN
    out = np.clip(out, 0, 1)
    cv2.imwrite(f'{OUT}/{i+1:04d}.jpg', (out * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])

if __name__ == '__main__':
    a, s = int(sys.argv[1]), int(sys.argv[2])
    for i in range(a, len(FR), s):
        frame(i)
