"""render.py <width> <samples> <name>: renders the construction site into name.npz (and a plain name.png)."""
import sys
import time
import numpy as np
import pathtracer as pt
import model as site3d
from PIL import Image

W, spp, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
ks = int(sys.argv[4]) if len(sys.argv) > 4 else 1
H = W * 2 // 3
t = time.time()
S = site3d.make().pack()
print("triangles", len(S[4]), "built in", round(time.time() - t, 1), flush=True)
sun = np.array([-.66, -.60, .42]); sun /= np.linalg.norm(sun)
sunc = np.array([3.5, 2.45, 1.38])
t = time.time()
parts = max(1, spp // 16)
acc = None
for k in range(parts):
    r = pt.render(S, site3d.CAM, W, H, max(1, spp // parts), sun, sunc, 7 + k)
    r[..., :3] *= r[..., 3:4]
    acc = r if acc is None else acc + r
    if k == 0:
        print("first pass", round(time.time() - t, 1), "s of", parts, flush=True)
acc /= parts
acc[..., :3] /= np.maximum(acc[..., 3:4], 1e-6)
a = pt.aov(S, site3d.CAM, W * ks, H * ks)
np.savez(out + ".npz", b=acc, a=a)
print("done", round(time.time() - t, 1), flush=True)
x = np.clip(acc[..., :3] * 1.0, 0, None)
x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)
x = np.clip(x, 0, 1) ** (1 / 2.2)
al = acc[..., 3:4]
x = x * al + np.array([.96, .925, .88]) * (1 - al)
Image.fromarray((x * 255).astype(np.uint8)).save(out + ".png")
