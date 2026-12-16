"""contrast.py: WCAG contrast ratios of the colour tokens actually used."""
def L(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
def R(a, b):
    la, lb = sorted((L(a), L(b)), reverse=True); return (la + .05) / (lb + .05)
pairs = [("tx #f2f3f7", "#f2f3f7"), ("tx2 #b7bbc7", "#b7bbc7"), ("mute #8f94a3", "#8f94a3"), ("ac2 #8d99ff", "#8d99ff"), ("ac #4b5dff", "#4b5dff")]
for bg in ("#06070a", "#0c0d12", "#12141b", "#090a0e"):
    print(bg, "  ".join(f"{n}={R(c, bg):.2f}" for n, c in pairs))
print("white on ac #4b5dff:", f"{R('#ffffff', '#4b5dff'):.2f}", " white on hover #3d4fef:", f"{R('#ffffff', '#3d4fef'):.2f}", " bg on tx (active chip):", f"{R('#06070a', '#f2f3f7'):.2f}", " #4a4e5c on tx:", f"{R('#4a4e5c', '#f2f3f7'):.2f}")
