#!/usr/bin/env python3
"""Writes the inner loop of the small eyes as WebAssembly (four numbers at a time), as text for js/eyes.js.   tools/fast-eyes.py
   row(x, dx, dy, k, I, O, y, b, n, sx): n squares of a 3x3 layer. x: first of the nine inputs, dx, dy: steps between them (bytes), I: bytes of one input
   (a multiple of 16), O: how many outputs, y: where they go, k, b: weights (per output nine times I bytes) and offsets, sx: step from square to square."""
import base64
def u(n):
    o = b''
    while True:
        c = n & 127; n >>= 7
        if n: o += bytes([c | 128])
        else: return o + bytes([c])
def s(n):
    o = b''
    while True:
        c = n & 127; n >>= 7
        if (n == 0 and not c & 64) or (n == -1 and c & 64): return o + bytes([c])
        o += bytes([c | 128])
I32, F32, V = 0x7f, 0x7d, 0x7b
N = 'x dx dy k I O y b n sx'.split(); names = N + [f'p{t}' for t in range(9)] + [f'q{t}' for t in range(9)] + ['j', 'o', 'kk', 'bb'] + ['a0', 'a1', 'a2']; at = {v: i for i, v in enumerate(names)}
get = lambda v: b'\x20' + u(at[v]); put = lambda v: b'\x21' + u(at[v]); num = lambda n: b'\x41' + s(n); add, sub, mul = b'\x6a', b'\x6b', b'\x6c'
simd = lambda n: b'\xfd' + u(n); load4 = simd(0) + u(2) + u(0); add4, mul4 = simd(228), simd(230); lane = lambda k: simd(31) + bytes([k]); fadd = b'\x92'
loop, end, brif = b'\x03\x40', b'\x0b', b'\x0d\x00'
c = loop
for t in range(9):
    c += get('x') if t == 0 else get(f'p{t-3}') + get('dy') + add if t % 3 == 0 else get(f'p{t-1}') + get('dx') + add
    c += put(f'p{t}')
c += get('k') + put('kk') + get('b') + put('bb') + get('O') + put('o') + loop
for t in range(9): c += (get('kk') if t == 0 else get(f'q{t-1}') + get('I') + add) + put(f'q{t}')
for a in range(3): c += simd(12) + bytes(16) + put(f'a{a}')
c += num(0) + put('j') + loop
for t in range(9): c += get(f'a{t%3}') + get(f'p{t}') + get('j') + add + load4 + get(f'q{t}') + get('j') + add + load4 + mul4 + add4 + put(f'a{t%3}')
c += get('j') + num(16) + add + put('j') + get('j') + get('I') + b'\x49' + brif + end
c += get('a0') + get('a1') + add4 + get('a2') + add4 + put('a0') + get('y') + get('a0') + lane(0) + get('a0') + lane(1) + fadd + get('a0') + lane(2) + fadd + get('a0') + lane(3) + fadd + get('bb') + b'\x2a\x02\x00' + fadd + b'\x43' + bytes(4) + b'\x97' + b'\x38\x02\x00'
c += get('y') + num(4) + add + put('y') + get('bb') + num(4) + add + put('bb') + get('q8') + get('I') + add + put('kk') + get('o') + num(1) + sub + put('o') + get('o') + brif + end
c += get('x') + get('sx') + add + put('x') + get('n') + num(1) + sub + put('n') + get('n') + brif + end + end
body = u(2) + u(22) + bytes([I32]) + u(3) + bytes([V]) + c; sec = lambda i, b: bytes([i]) + u(len(b)) + b
m = b'\0asm\1\0\0\0' + sec(1, u(1) + b'\x60' + u(10) + bytes([I32]) * 10 + u(0)) + sec(3, u(1) + u(0)) + sec(5, u(1) + b'\x00' + u(1)) + sec(7, u(2) + u(1) + b'm' + b'\x02' + u(0) + u(3) + b'row' + b'\x00' + u(0)) + sec(10, u(1) + u(len(body)) + body)
print(base64.b64encode(m).decode())
