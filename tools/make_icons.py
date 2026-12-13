#!/usr/bin/env python3
"""Generate NULLSPACE app icons (PNG) with zero dependencies.

Usage: python3 tools/make_icons.py
Writes web/icons/icon-{180,192,512}.png and icon-maskable-512.png.
Design: dark void, cyan "null ring", amber core, faint crosshair — kept inside the
80% maskable safe zone so Android adaptive icons never clip it.
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'web', 'icons')

BG = (5, 8, 15)
BG2 = (12, 23, 40)
CYAN = (0, 240, 255)
AMBER = (255, 176, 32)


def clamp01(v):
    return 0.0 if v < 0 else 1.0 if v > 1 else v


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def render(size, safe=0.8):
    c = (size - 1) / 2.0
    s = size * safe / 2.0  # radius of safe zone
    ring_r, ring_w = s * 0.62, s * 0.11
    core_r = s * 0.17
    glow_r = s * 0.95
    px = 1.0  # anti-alias width in pixels
    rows = []
    for y in range(size):
        row = bytearray([0])  # filter type 0
        for x in range(size):
            dx, dy = x - c, y - c
            d = math.hypot(dx, dy)
            # radial background
            col = mix(BG2, BG, clamp01(d / (size * 0.62)))
            # crosshair (faint, broken near the ring)
            if abs(dx) < 0.6 * px * (size / 192) + 0.4 or abs(dy) < 0.6 * px * (size / 192) + 0.4:
                if ring_r * 1.35 < d < s * 0.98:
                    col = mix(col, CYAN, 0.22)
            # outer glow of ring
            g = math.exp(-((d - ring_r) / (ring_w * 1.8)) ** 2)
            col = mix(col, CYAN, 0.28 * g)
            # ring with AA
            ring_cov = clamp01((ring_w / 2 - abs(d - ring_r)) / px + 0.5)
            col = mix(col, CYAN, ring_cov)
            # orbit tick at 45 degrees (amber satellite)
            sx, sy = c + ring_r * math.cos(-math.pi / 4), c + ring_r * math.sin(-math.pi / 4)
            sd = math.hypot(x - sx, y - sy)
            col = mix(col, AMBER, clamp01((s * 0.075 - sd) / px + 0.5))
            # amber core + glow
            col = mix(col, AMBER, 0.35 * math.exp(-(d / (core_r * 2.2)) ** 2))
            col = mix(col, AMBER, clamp01((core_r - d) / px + 0.5))
            # soft vignette
            col = mix(col, BG, 0.35 * clamp01((d - glow_r) / (size * 0.3)))
            row += bytes(int(round(v)) for v in col)
        rows.append(bytes(row))
    return rows


def write_png(path, size, rows):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    raw = b''.join(rows)
    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


def main():
    os.makedirs(OUT, exist_ok=True)
    for size, name, safe in [(180, 'icon-180.png', 0.9), (192, 'icon-192.png', 0.9), (512, 'icon-512.png', 0.9), (512, 'icon-maskable-512.png', 0.72)]:
        write_png(os.path.join(OUT, name), size, render(size, safe))
        print('wrote', name)


if __name__ == '__main__':
    main()
