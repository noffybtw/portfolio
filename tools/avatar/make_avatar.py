"""make_avatar.py: writes site/assets/avatar.svg, the "YK" monogram as a dithered disc.
Letters are lit cells of a 5x7 pixel font; the rest of the disc is an 8x8 Bayer dither of a soft gradient."""
import math, pathlib

N = 17                      # grid cells across
Y = ["10001", "10001", "01010", "00100", "00100", "00100", "00100"]
K = ["10001", "10010", "10100", "11000", "10100", "10010", "10001"]
B = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38],
     [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
     [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]]
lit = set()
top, left = 5, 3
for r in range(7):
    for c in range(5):
        if Y[r][c] == "1": lit.add((left + c, top + r))
        if K[r][c] == "1": lit.add((left + 6 + c, top + r))
cell = 112 / N
parts = []
for y in range(N):
    for x in range(N):
        cx, cy = (x + .5) * cell, (y + .5) * cell
        d = math.hypot(cx - 56, cy - 56)
        if d > 52: continue
        if (x, y) in lit:
            parts.append(f'<rect x="{x*cell:.2f}" y="{y*cell:.2f}" width="{cell:.2f}" height="{cell:.2f}" fill="#8d99ff"/>')
            continue
        v = 0.12 + 0.5 * (x / N) * (1 - y / N) + 0.25 * (d / 56) ** 2   # noise brighter at the rim, top-right
        if (x, y + 1) in lit or (x, y - 1) in lit or (x + 1, y) in lit or (x - 1, y) in lit: v *= .35
        if v > (B[y % 8][x % 8] + .5) / 64:
            s = cell * .5
            parts.append(f'<rect x="{cx-s/2:.2f}" y="{cy-s/2:.2f}" width="{s:.2f}" height="{s:.2f}" fill="#4b5dff" opacity=".55"/>')
svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112" shape-rendering="crispEdges">'
       '<title>YK</title><circle cx="56" cy="56" r="55.5" fill="#0b0c10" stroke="#2a2f3c"/>' + "".join(parts) + '</svg>\n')
out = pathlib.Path(__file__).resolve().parents[2] / "site/assets/avatar.svg"
out.write_text(svg)
print(out, len(svg))
