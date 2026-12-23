"""render.py <width> <samples> <out.npz> [seed]: the whole picture, strip by strip, twice as large as it is shown"""
import sys
import time
import numpy as np
import model
import pathtracer as pt

pt.quiet()
W, spp, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
seed = int(sys.argv[4]) if len(sys.argv) > 4 else 3
H = W * 2 // 3
S = model.make().pack()
print(len(S[4]), "triangles", flush=True)
b, a = np.zeros((H, W, 7), np.float32), np.zeros((H, W, 11), np.float32)
h = max(8, H // 32)
t = time.time()
for y0 in range(0, H, h):
    y1 = min(H, y0 + h)
    b[y0:y1] = pt.render(S, model.CAM, W, H, y0, y1, spp, model.SUN, model.SUNC, seed, 5)
    a[y0:y1] = pt.aov(S, model.CAM, W, H, y0, y1)
    print(f"{y1 / H * 100:5.0f}%  {time.time() - t:6.0f} s", flush=True)
np.savez(out, b=b, a=a)
