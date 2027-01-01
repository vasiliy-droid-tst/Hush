#!/usr/bin/env python3
"""The hall of the weapon range (js/range.js), our own: one long hall in Doom's file format, with pictures from Freedoom.
   tools/range.py freedoom2.wad data/range.wad      (then: tools/bake.sh range)
   x = away from the firing line (32 = one metre), a beam and a stripe on the floor every ten metres"""
import struct, sys, os, subprocess, tempfile
src, out = sys.argv[1:3]; W, BACK, END, TOP = 320, -256, 2112, 232
strips = [(BACK, -6, 'FLOOR0_1', 'FLAT20', TOP, 200), (-6, 2, 'FLOOR4_1', 'FLAT20', TOP, 200)]; x = 2
for m in range(10, 61, 10): strips += [(x, m * 32 - 8, 'FLOOR0_1', 'FLAT20', TOP, 200), (m * 32 - 8, m * 32 + 8, 'FLOOR4_1', 'FLAT23', TOP - 24, 200)]; x = m * 32 + 8
strips.append((x, END, 'FLOOR0_1', 'FLAT20', TOP, 200))
name = lambda s: s.encode().ljust(8, b'\0')
verts, lines, sides, sectors, segs, subs = [], [], [], [], [], []
def vert(p):
    if p not in verts: verts.append(p)
    return verts.index(p)
def side(sec, off=0, up='-', low='-', mid='-'): sides.append(struct.pack('<hh', off, 0) + name(up) + name(low) + name(mid) + struct.pack('<H', sec)); return len(sides) - 1
def line(a, b, r, l=65535): lines.append((vert(a), vert(b), 1 if l == 65535 else 4, r, l)); return len(lines) - 1
for x0, x1, f, c, top, light in strips: sectors.append(struct.pack('<hh', 0, top) + name(f) + name(c) + struct.pack('<hhh', light, 0, 0))
cross = []
for i, (x0, *_) in enumerate(strips):
    if i: cross.append(line((x0, -W), (x0, W), side(i, 0, 'METAL', 'METAL'), side(i - 1, 0, 'METAL', 'METAL')))
for i, (x0, x1, *_) in enumerate(strips):
    beam = strips[i][4] != TOP; wall = 'METAL' if beam else 'GRAY7'; at = len(segs)
    L = [(line((x0, W), (x1, W), side(i, x0 - BACK, mid=wall)), 0), (line((x1, -W), (x0, -W), side(i, END - x1, mid=wall)), 0)]
    L.append((cross[i - 1], 0) if i else (line((x0, -W), (x0, W), side(i, 0, mid='GRAY7')), 0))
    L.append((cross[i], 1) if i < len(strips) - 1 else (line((x1, W), (x1, -W), side(i, 0, mid='BRICK10')), 0))
    for l, s in L: a, b = lines[l][:2]; segs.append((b, a, l, s) if s else (a, b, l, s))
    subs.append((4, at))
nodes = []
def tree(a, b):       # strips a..b-1
    if b - a == 1: return 0x8000 | a
    m = (a + b) // 2; l, r = tree(a, m), tree(m, b); box = lambda p, q: struct.pack('<4h', W, -W, strips[p][0], strips[q - 1][1])
    nodes.append(struct.pack('<4h', strips[m][0], -W, 0, 64) + box(m, b) + box(a, m) + struct.pack('<HH', r, l)); return len(nodes) - 1
tree(0, len(strips))
things = [(0, 0, 0, 1)] + [(-180, y, 0, 11) for y in (-240, -120, 0, 120, 240)] + [(x, y, 180, 11) for x in (700, 1400, 2000) for y in (-260, 260)]
lv = {'THINGS': b''.join(struct.pack('<5h', x, y, a, t, 7) for x, y, a, t in things), 'LINEDEFS': b''.join(struct.pack('<7H', a, b, f, 0, 0, r, l) for a, b, f, r, l in lines), 'SIDEDEFS': b''.join(sides), 'VERTEXES': b''.join(struct.pack('<hh', *v) for v in verts),
      'SEGS': b''.join(struct.pack('<6H', a, b, 0, l, s, 0) for a, b, l, s in segs), 'SSECTORS': b''.join(struct.pack('<HH', *s) for s in subs), 'NODES': b''.join(nodes), 'SECTORS': b''.join(sectors), 'REJECT': b'', 'BLOCKMAP': b''}
d = open(src, 'rb').read(); n, o = struct.unpack('<ii', d[4:12]); L = [(d[o+i*16+8:o+i*16+16], d[slice(*(lambda a, s: (a, a + s))(*struct.unpack('<ii', d[o+i*16:o+i*16+8])))]) for i in range(n)]
L = [(name('RANGE'), b'')] + [(name(k), v) for k, v in lv.items()] + L; blob = dirs = b''; parts = []; at = 12
for k, v in L: dirs += struct.pack('<ii8s', at, len(v), k); parts.append(v); at += len(v)
with tempfile.NamedTemporaryFile(suffix='.wad', dir='/dev/shm') as t:
    t.write(b'PWAD' + struct.pack('<ii', len(L), at) + b''.join(parts) + dirs); t.flush(); subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py'), t.name, 'RANGE', out], check=True)
