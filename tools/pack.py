#!/usr/bin/env python3
"""Packs one level with only the pictures and sounds it needs, in Doom's own file format.
   tools/pack.py freedoom/freedoom-0.13.0/freedoom2.wad MAP02 data/map02.wad
   with "night" at the end: darkens the rooms, keeping which is darker than which, until about as much is dark as in MAP02 (and a number after it: 0.9 = a tenth darker still)"""
import struct, sys
src, name, out = sys.argv[1:4]; night = 'night' in sys.argv[4:]; more = float(sys.argv[5]) if len(sys.argv) > 5 else 1
d = open(src, 'rb').read(); n, o = struct.unpack('<ii', d[4:12]); L = []
for i in range(n):
    a, s, nm = struct.unpack('<ii8s', d[o+i*16:o+i*16+16]); L.append((nm.split(b'\0')[0].decode('latin1').upper(), d[a:a+s]))
names = [x[0] for x in L]; get = {k: v for k, v in L}
# (Freedoom 1 lacks some sounds and sprites: they come from Freedoom 2 beside it)
if 'DSDBLOAD' not in get:
    e = open(src.replace('freedoom1', 'freedoom2'), 'rb').read(); n2, o2 = struct.unpack('<ii', e[4:12])
    for i in range(n2):
        a, s, nm = struct.unpack('<ii8s', e[o2+i*16:o2+i*16+16]); nm = nm.split(b'\0')[0].decode('latin1').upper()
        if nm not in get and (nm[:2] == 'DS' or nm[:4] in ('PUFF', 'MISL', 'PLSS', 'PLSE')): get[nm] = e[a:a+s]; L.append((nm, e[a:a+s]))
s8 = lambda b: b.split(b'\0')[0].decode('latin1').upper()
keep = []
at = names.index(name); lv = {k: v for k, v in L[at+1:at+11]}
if night:
    V = [struct.unpack('<hh', lv['VERTEXES'][i:i+4]) for i in range(0, len(lv['VERTEXES'])//4*4, 4)]; side = [struct.unpack('<H', lv['SIDEDEFS'][i+28:i+30])[0] for i in range(0, len(lv['SIDEDEFS'])//30*30, 30)]
    S = [lv['SECTORS'][i:i+26] for i in range(0, len(lv['SECTORS'])//26*26, 26)]; area = [0.0]*len(S)
    for i in range(0, len(lv['LINEDEFS'])//14*14, 14):
        a, b, _, _, _, r, l = struct.unpack('<7H', lv['LINEDEFS'][i:i+14]); c = (V[a][0]*V[b][1] - V[b][0]*V[a][1]) / 2
        if r != 65535: area[side[r]] -= c
        if l != 65535: area[side[l]] += c
    light = [struct.unpack('<h', s[20:22])[0] for s in S]; total = sum(map(abs, area)); done = 0; new = {}
    goal = [(0, 66), (0.17, 100), (0.47, 140), (0.9, 172), (1, 200)]
    for v in sorted(set(light)):
        w = sum(abs(area[i]) for i in range(len(S)) if light[i] == v) / total; q = done + w/2; done += w
        k = next(i for i in range(1, 5) if q <= goal[i][0] or i == 4); (q0, a), (q1, b) = goal[k-1], goal[k]; new[v] = min(v, round((a + (b - a) * min(1, (q - q0) / (q1 - q0))) * more))
    lv['SECTORS'] = b''.join(s[:20] + struct.pack('<h', new[light[i]]) + s[22:] for i, s in enumerate(S)); print('light', new)
keep.append((name, b''))
for k in ('THINGS', 'LINEDEFS', 'SIDEDEFS', 'VERTEXES', 'SEGS', 'SSECTORS', 'NODES', 'SECTORS'): keep.append((k, lv[k]))
# which wall and floor pictures the level uses
tex, flat = {'SKY1'}, set()
for i in range(0, len(lv['SIDEDEFS'])//30*30, 30):
    for j in (4, 12, 20): tex.add(s8(lv['SIDEDEFS'][i+j:i+j+8]))
for i in range(0, len(lv['SECTORS'])//26*26, 26):
    for j in (4, 12): flat.add(s8(lv['SECTORS'][i+j:i+j+8]))
for t in list(tex):
    if t.startswith('SW1'): tex.add('SW2' + t[3:])
for f in list(flat):                                       # moving water and slime
    if f[:-1] in ('FWATER', 'NUKAGE', 'BLOOD', 'LAVA'): flat |= {f[:-1] + c for c in '1234' if f[:-1] + c in get}
pn = get['PNAMES']; cnt = struct.unpack('<i', pn[:4])[0]; P = [s8(pn[4+i*8:12+i*8]) for i in range(cnt)]
patches, newp, defs = [], {}, []
for T in ('TEXTURE1', 'TEXTURE2'):
    b = get.get(T)
    if not b: continue
    c = struct.unpack('<i', b[:4])[0]
    for i in range(c):
        q = struct.unpack('<i', b[4+i*4:8+i*4])[0]; nm = s8(b[q:q+8])
        if nm not in tex or any(x[0] == nm for x in defs): continue
        k = struct.unpack('<h', b[q+20:q+22])[0]; body = b''
        for j in range(k):
            ox, oy, p, a1, a2 = struct.unpack('<hhhhh', b[q+22+j*10:q+32+j*10]); pnm = P[p]
            if pnm not in newp: newp[pnm] = len(patches); patches.append(pnm)
            body += struct.pack('<hhhhh', ox, oy, newp[pnm], a1, a2)
        defs.append((nm, b[q:q+22] + body))
missing = tex - {x[0] for x in defs} - {'-', ''}
if missing: print('missing textures', missing)
t1 = struct.pack('<i', len(defs)); q = 4 + 4*len(defs); body = b''
for _, b in defs: t1 += struct.pack('<i', q + len(body)); body += b
keep += [('TEXTURE1', t1 + body), ('PNAMES', struct.pack('<i', len(patches)) + b''.join(p.encode().ljust(8, b'\0') for p in patches)), ('PLAYPAL', get['PLAYPAL'][:768])]
keep += [('P_START', b'')] + [(p, get[p]) for p in patches] + [('P_END', b''), ('F_START', b'')] + [(f, get[f]) for f in sorted(flat) if f in get and f != 'F_SKY1'] + [('F_END', b''), ('S_START', b'')]
SPR = ('PUFF', 'MISL', 'PLSS', 'PLSE')          # (robots and weapons are models: js/models.js)
keep += [(k, v) for k, v in L if k[:4] in SPR and k[4:5].isalpha() and k[4:] and not (k[:4] == 'PLAY' and k[4] in 'OPQRSTUVW') and k != 'PLAYPAL'] + [('S_END', b'')]
SND = 'PISTOL SHOTGN SGCOCK DOROPN DORCLS PSTART PSTOP SWTCHN PUNCH ITEMUP TELEPT DBLOAD TINK WPNUP NOWAY SAWUP SAWIDL SAWFUL SAWHIT DSHTGN DBOPN DBCLS RLAUNC BAREXP PLASMA FIRXPL'.split()
keep += [('DS' + s, get['DS' + s]) for s in SND]
blob, dirs = b'', b''
for k, v in keep: dirs += struct.pack('<ii8s', 12 + len(blob), len(v), k.encode()); blob += v
open(out, 'wb').write(b'PWAD' + struct.pack('<ii', len(keep), 12 + len(blob)) + blob + dirs)
print(out, len(blob)//1024, 'KB,', len(keep), 'pieces')
