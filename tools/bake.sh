#!/bin/sh
# tools/bake.sh [map id …]: works out the light of the maps (after any change in extra3d.js, geo.js or bake.js)
cd "$(dirname "$0")/.."; T=$(mktemp -d); for m in ${*:-dm23 map02 e2m2 e2m5 map08 map06 dm28 dm26 dm04 dm10 dm09 dm01 dm02 dm05 dm06 dm12 dm13 dm14 dm16 dm18 dm25 dm29 dm03 dm07 dm08 dm11 dm15 dm17 dm19 dm20 dm21 dm22 dm24 dm27 dm30 dm31 dm32 map02-org dm23-org e2m2-org dm28-org dm26-org dm04-org dm10-org dm09-org e1m1 e1m2 e1m3 e1m4 e1m5 e1m6 e1m9 e1m7 e1m8}; do ( gjs -m tools/bake.js $m $T/$m.raw && ~/Studio/comfyui/venv/bin/python -c "
import sys; from PIL import Image
b=open('$T/$m.raw','rb').read(); i=b.index(b'\n'); w,h=map(int,b[:i].split()); Image.frombytes('RGB',(w,h),b[i+1:]).save('data/$m.lm.png',optimize=True)" ) & done; wait; rm -rf "$T"
