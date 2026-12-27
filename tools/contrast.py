"""contrast.py [--selftest]: WCAG contrast of the colour tokens in src/css/base.css, night and day, read from the file itself.

Text needs 4.5:1 on every ground it stands on (the button text on the button too), the grey half of the first heading and the
borders of controls 3:1. Both themes have to define the same colours. --selftest plants one fault of each kind and must find all.
Last line CONTRAST OK or CONTRAST PROBLEMS n; exit 1 on problems."""
import pathlib, re, sys

CSS = (pathlib.Path(__file__).resolve().parents[1] / "src/css/base.css").read_text(encoding="utf-8")
BLOCKS = {"night": r"^:root, html:not\(\.photos-off\) \.has-photo \{(.*?)^\}", "day": r'^:root\[data-theme="light"\] \{(.*?)^\}'}
GROUNDS = ("bg", "raise", "bubble", "bubble-me")
PAIRS = [(t, g, 4.5) for g in GROUNDS for t in ("text", "body")] + [("muted", "bg", 4.5), ("muted", "raise", 4.5), ("btn-text", "btn", 4.5), ("btn-text", "btn-hover", 4.5), ("grey-h", "bg", 3), ("line-2", "bg", 3), ("line-2", "raise", 3)]


def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]


def ratio(a, b):
    a, b = sorted((lum(a), lum(b)), reverse=True)
    return (a + .05) / (b + .05)


def check(css, show=False):
    out, themes = [], {}
    for name, rx in BLOCKS.items():
        m = re.search(rx, css, re.S | re.M)
        if not m:
            return [f"{name}: its block is not in base.css"]
        themes[name] = dict(re.findall(r"--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b", m[1]))
    if set(themes["night"]) != set(themes["day"]):
        out.append(f"colours of one theme only: {sorted(set(themes['night']) ^ set(themes['day']))}")
    for name, T in themes.items():
        for fg, bg, limit in PAIRS:
            if fg not in T or bg not in T:
                out.append(f"{name}: no colour {fg if fg not in T else bg}")
                continue
            r = ratio(T[fg], T[bg])
            if show:
                print(f"{name:<6} {fg:<9} on {bg:<10} {r:5.2f}{'' if r >= limit else '  LOW, needs ' + str(limit)}")
            if r < limit:
                out.append(f"{name}: {fg} on {bg} is {r:.2f}, needs {limit}")
    return out


def selftest():
    def day(css, a, b):
        i = css.index(':root[data-theme="light"]')
        return css[:i] + re.sub(a, b, css[i:], count=1)
    cases = {"night: muted on bg": re.sub(r"--muted: #\w+", "--muted: #444a52", CSS, count=1), "day: body on raise": day(CSS, r"--body: #\w+", "--body: #a0a6ad"), "day: line-2 on bg": day(CSS, r"--line-2: #\w+", "--line-2: #cbd0d6"),
             "day: btn-text on btn": day(CSS, r"--btn-text: #\w+", "--btn-text: #333333"), "one theme only": day(CSS, r"--bubble: #\w+;", ""), "day: its block": CSS.replace(':root[data-theme="light"] {', ":root.day {")}
    missed = [w for w, css in cases.items() if css == CSS or not any(w in x for x in check(css))]
    print(f"SELFTEST {'FAILED, missed ' + str(missed) if missed else 'OK'} {len(cases) - len(missed)}/{len(cases)}")
    return bool(missed)


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        sys.exit(selftest())
    problems = check(CSS, True)
    for x in problems:
        print("  " + x)
    print("CONTRAST OK" if not problems else f"CONTRAST PROBLEMS {len(problems)}")
    sys.exit(1 if problems else 0)
