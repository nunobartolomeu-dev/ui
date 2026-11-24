#!/usr/bin/env python3
"""Cut full-page review shots into viewable slices: slice.py <dir> (needs Pillow)."""
import glob
import sys

from PIL import Image

for f in glob.glob(sys.argv[1] + "/index-*-*.png"):
    if f.rsplit("-", 1)[-1][:-4].isdigit():
        continue
    im = Image.open(f)
    w, h = im.size
    step = 1400 if "desktop" in f else 2300
    for k, y in enumerate(range(0, h, step)):
        im.crop((0, y, w, min(h, y + step))).save(f[:-4] + f"-{k}.png")
    print(f, im.size)
