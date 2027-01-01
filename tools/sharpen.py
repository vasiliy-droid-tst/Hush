#!/usr/bin/env python3
"""Freedoom's wall and floor pictures, four times as fine (Real-ESRGAN, on the processor), with their relief in the see-through channel.
   ~/Studio/comfyui/venv/bin/python tools/sharpen.py <raw folder> data/tex"""
import sys, os, glob, numpy as np, torch
from PIL import Image, ImageFilter
from spandrel import ModelLoader
src, out = sys.argv[1:3]; part, of = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 1); os.makedirs(out, exist_ok=True); torch.set_num_threads(4)
net = ModelLoader(device='cpu').load_from_file(os.path.expanduser('~/Studio/comfyui/ComfyUI/models/upscale_models/realesr-general-x4v3.pth')).model.eval()
def blur(a, s):
    x = np.pad(a, ((8, 8), (8, 8), (0, 0)), mode='wrap'); return np.asarray(Image.fromarray((x*255).astype('uint8')).filter(ImageFilter.GaussianBlur(s)))[8:-8, 8:-8].astype('float32') / 255
def calm(a):          # Doom's pictures mix colours out of dots: smooths those, or they become false ribs; keeps real edges
    d = np.abs(blur(a, 1.6) - blur(a, .6)).max(2, keepdims=True); k = np.clip((d - .02) / .05, 0, 1); return blur(a, .9) * (1 - k) + a * k
for f in sorted(glob.glob(src + '/*.png'))[part::of]:
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]; holes = (a[..., 3] < .5).any()
    p = 12; x = np.pad(calm(a[..., :3]) if not holes else a[..., :3], ((p, p), (p, p), (0, 0)), mode='wrap')          # (they repeat: the edge must fit the other edge)
    with torch.no_grad(): y = net(torch.from_numpy(x).permute(2, 0, 1)[None])[0].clamp(0, 1).permute(1, 2, 0).numpy()
    y = y[p*4:-p*4, p*4:-p*4]; big = np.asarray(Image.fromarray((a[..., :3]*255).astype('uint8')).resize((w*4, h*4), Image.BICUBIC)).astype(np.float32)/255
    c = y * .8 + big * .2
    if n[2:].startswith(('ROCKRED', 'REDWALL', 'SP_HOT', 'BLOOD', 'BFALL')): l = c @ np.array([.5, .3, .2], 'float32'); c = c * .34 + l[..., None] * np.array([.62, .47, .38], 'float32') * .8; c = c * (np.array([.5, .4, .26], 'float32') if n[2:].startswith('BLOOD') else 1)          # (loud red: made dull and brown, the user's taste)
    rng = np.random.default_rng(abs(hash(n)) % 2**32); g = rng.normal(0, 1, (h*4, w*4)).astype(np.float32)   # (a little grain, or it looks painted)
    c = np.clip(c * (1 + g[..., None] * .04), 0, 1); al = np.full((h*4, w*4), 255, 'uint8')
    if holes: al = np.asarray(Image.fromarray((a[..., 3]*255).astype('uint8')).resize((w*4, h*4), Image.BICUBIC).point(lambda v: 255 if v > 127 else 0))
    Image.fromarray(np.dstack([(c*255).astype('uint8'), al])).save(f'{out}/{n}.webp', quality=82, method=5, exact=True); print(n, w, h, flush=True)
