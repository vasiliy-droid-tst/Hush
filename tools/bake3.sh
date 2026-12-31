#!/bin/sh
# tools/bake3.sh <map id>: the light of a map of data/private, in ten parts side by side
cd "$(dirname "$0")/.."; T=$(mktemp -d); for i in 0 1 2 3 4 5 6 7 8 9; do nice gjs -m tools/bake3.js $1 $T/$i $i 10 & done; wait
~/Studio/comfyui/venv/bin/python -I - "$T" "$1" <<'P'
import sys; from PIL import Image, ImageChops
t,m=sys.argv[1:]; a=None
for i in range(10):
    b=open(f'{t}/{i}','rb').read(); k=b.index(b'\n'); w,h=map(int,b[:k].split()); q=Image.frombytes('RGB',(w,h),b[k+1:]); a=ImageChops.lighter(a,q) if a else q
a.save(f'data/private/{m}.lm.png',optimize=True)
P
rm -rf "$T"
