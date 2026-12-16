#!/usr/bin/env python3
"""build.py: regenerate every HTML page of the site from content/content.json + tools/templates/.

python3 tools/build.py   -> writes site/index.html, site/cs/, site/work/, site/cs/work/, site/404.html,
                            sitemap.xml, profile.md, llms.txt, _headers; prints the page list.
Idempotent; exits non-zero on any missing key or missing media file.
CSS and JS live in site/css and site/js (edited by hand); their URLs get ?v=<hash> here.
"""
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
TPL = ROOT / "tools" / "templates"
C = json.loads((ROOT / "content" / "content.json").read_text(encoding="utf-8"))
BASE = C["seo"]["base_url"]
LANGS = ["en", "cs"]

# design-only per-project settings (colours of the card stage, thumbnail layout); no facts here
LOOK = {
    "nick": {"c": "#3e4a8f", "thumb": "phone", "island": True},
    "subtitle-translator": {"c": "#2e3d63", "thumb": "window"},
    "documents": {"c": "#2c5752", "thumb": "phone", "island": True},
    "telegram-assistant": {"c": "#1d3a4b", "thumb": "tile"},
    "table-booking-agent": {"c": "#26463d", "thumb": "tile"},
    "tests-that-lie": {"c": "#2f3b57", "thumb": "tile"},
    "antifraud-study": {"c": "#363b63", "thumb": "tile"},
    "video-pipeline": {"c": "#24475a", "thumb": "window", "ti": 1},  # card shows the storyboard; the loop poster is flat orange art (warm_check)
    "discord-community": {"c": "#433d7c", "thumb": "phones", "island": True},
    "igwatch": {"c": "#5f3a8a", "thumb": "phones", "island": True},
    "logram": {"c": "#3d5a69", "thumb": "phone", "island": True},
    "etf-landing": {"c": "#22505e", "thumb": "window"},
    "web-studio": {"c": "#4a3f6e", "thumb": "tile"},
}

ISLAND_ICON = {
    "documents": '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    "discord-community": '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9.5 13h.01M14.5 13h.01"/>',
    "igwatch": '<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>',
    "logram": '<rect x="4" y="5" width="16" height="4" rx="1"/><path d="M5.5 9v8.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
}
ISLAND_AV = {"documents": "#1f9a85", "discord-community": "#3ec7b0", "igwatch": "#6c4bd8", "logram": "#3d8ff0"}

PROBLEMS = []


def fail(msg):
    print("BUILD ERROR:", msg, file=sys.stderr)
    sys.exit(1)


def t(obj, lang, path="?"):
    """Strict lookup of a bilingual value."""
    if not isinstance(obj, dict) or lang not in obj:
        fail(f"missing '{lang}' at {path}")
    return obj[lang]


def ui(key, lang):
    if key not in C["ui"]:
        fail(f"missing ui key '{key}'")
    return t(C["ui"][key], lang, "ui." + key)


def vhash(rel):
    p = SITE / rel
    if not p.exists():
        fail(f"missing static file {rel}")
    return "/" + rel + "?v=" + hashlib.md5(p.read_bytes()).hexdigest()[:8]


# ---------- images ----------
IMG_RE = re.compile(r"^(?P<base>.+)-(?P<w>\d+)\.(?P<ext>webp|jpg|avif)$")


def vq(rel):
    """URL of a file under site/ with a content hash, so a swapped photo is never served from an old cache."""
    p = SITE / rel
    if not p.exists():
        fail(f"missing file {rel}")
    return "/" + rel + "?v=" + hashlib.md5(p.read_bytes()).hexdigest()[:6]


def image(src, w, h):
    """Return a dict describing a responsive image: webp/avif srcsets from the widths that exist on disk.
    A listed width that does not exist falls back to the largest smaller width (never upscaled)."""
    m = IMG_RE.match(src)
    if not m:
        if not (SITE / src).exists():
            fail(f"missing image {src}")
        return {"src": vq(src), "small": vq(src), "w": w, "h": h, "webp": "", "avif": ""}
    base, want, ext = m["base"], int(m["w"]), m["ext"]
    widths = sorted(int(IMG_RE.match(p.name)["w"]) for p in (SITE / base).parent.glob(Path(base).name + "-*." + ext)
                    if IMG_RE.match(p.name) and IMG_RE.match(p.name)["base"].endswith(Path(base).name))
    widths = [x for x in widths if x <= want]
    if not widths:
        fail(f"missing image {src}")
    top = widths[-1]
    if top != want:
        PROBLEMS.append(f"{src} not on disk, using {base}-{top}.{ext}")
        h = round(h * top / want)
        w = top
    srcset = ", ".join(f"{vq(f'{base}-{x}.{ext}')} {x}w" for x in widths)
    av = [x for x in widths if (SITE / f"{base}-{x}.avif").exists()]
    avif = ", ".join(f"{vq(f'{base}-{x}.avif')} {x}w" for x in av) if len(av) == len(widths) and ext != "avif" else ""
    small = vq(f"{base}-{widths[0]}.{ext}")
    return {"src": vq(f"{base}-{top}.{ext}"), "small": small, "w": w, "h": h, "webp": srcset if ext == "webp" else "",
            "avif": avif}


def media_item(m, lang):
    out = {"kind": m["kind"], "w": m["w"], "h": m["h"], "alt": t(m["alt"], lang, m["src"]), "role": m.get("role", "")}
    if m["kind"] == "video":
        if not (SITE / m["src"]).exists():
            fail(f"missing video {m['src']}")
        poster = m["poster"]
        if not (SITE / poster).exists():
            fail(f"missing poster {poster}")
        out.update(src=vq(m["src"]), poster=vq(poster), loop=bool(m.get("loop")))
        webp = poster.rsplit(".", 1)[0] + ".webp"
        out["poster_webp"] = vq(webp) if (SITE / webp).exists() else ""
    else:
        out["img"] = image(m["src"], m["w"], m["h"])
        out["w"], out["h"] = out["img"]["w"], out["img"]["h"]
    out["orient"] = "tall" if out["h"] > out["w"] * 1.3 else "wide"
    return out


# ---------- numbers ----------
NUM_RE = re.compile(r"^(?P<pre>~?)(?P<num>\d{1,3}(?:[ ,]\d{3})*(?:[.,]\d)?)(?P<suf>\+?)$")


def countable(value):
    """data attributes for a count-up, or None when the value is not a plain number (e.g. '33 + 44')."""
    m = NUM_RE.match(value.replace(" ", " "))
    if not m:
        return None
    num = m["num"]
    dec_sep, group, dec = "", "", 0
    if re.search(r"[.,]\d$", num) and not re.search(r"[ ,]\d{3}$", num):
        dec_sep, dec = num[-2], 1
        num_i = num[:-2]
    else:
        num_i = num
    g = re.search(r"\d([ ,])\d{3}", num_i)
    if g:
        group = g.group(1)
    to = float(re.sub(r"[ ,]", "", num_i) + ("." + num[-1] if dec else ""))
    return {"to": to, "dec": dec, "decsep": dec_sep, "group": group, "pre": m["pre"], "suf": m["suf"]}


def value_for(r, lang):
    v = r.get("value_cs", r["value"]) if lang == "cs" else r["value"]
    if lang == "cs" and v == "2 of 2":
        v = ui("value_2_of_2", "cs")
    return v


# ---------- page model ----------
def urls(slug=None):
    if slug:
        return {"en": C["urls"]["case_en"].format(slug=slug), "cs": C["urls"]["case_cs"].format(slug=slug)}
    return {"en": C["urls"]["en"], "cs": C["urls"]["cs"]}


def project_model(p, lang, i):
    look = LOOK.get(p["slug"])
    if not look:
        fail(f"no LOOK entry for {p['slug']}")
    L = lambda k: t(p[k], lang, f"{p['slug']}.{k}") if k in p else ""
    media = [media_item(m, lang) for m in p.get("media", [])]
    avatar = next((m for m in media if m["role"] == "avatar"), None)
    media = [m for m in media if m["role"] != "avatar"]
    results = []
    for r in p.get("results", []):
        v = value_for(r, lang)
        results.append({"value": v, "label": t(r["label"], lang, p["slug"] + ".results"), "count": countable(v)})
    links = [{"kind": l["kind"], "label": t(l["label"], lang, p["slug"] + ".links"), "url": l["url"],
              "ru": "habr.com" in l["url"]} for l in p.get("links", [])]
    n = len(p.get("flow", []))
    cols = n if n <= 4 else 3
    flow = []
    for k, f in enumerate(p.get("flow", [])):
        row, col = divmod(k, cols)
        if row % 2:
            col = cols - 1 - col
        flow.append({"title": t(f["title"], lang), "note": t(f["note"], lang), "row": row + 1, "col": col + 1,
                     "n": f"{k + 1:02d}"})
    tagmap = {f["id"]: t(f["label"], lang) for f in C["filters"]}
    m = {
        "slug": p["slug"], "i": i, "featured": bool(p.get("featured")), "nda": bool(p.get("nda")),
        "tags": p["tags"], "tag_labels": [tagmap[x] for x in p["tags"]],
        "name": L("name"), "kind": L("kind"), "meta": L("meta"), "one_line": L("one_line"),
        "problem": L("problem"), "built": L("built"), "private_note": L("private_note"),
        "flow": flow, "flow_cols": cols, "flow_rows": (n + cols - 1) // cols if n else 0,
        "side": [t(s, lang) for s in p.get("side", [])],
        "decisions": [{"title": t(d["title"], lang), "text": t(d["text"], lang)} for d in p.get("decisions", [])],
        "checks": [{"title": t(d["title"], lang), "text": t(d["text"], lang)} for d in p.get("checks", [])],
        "results": results, "stack": p.get("stack", []), "links": links,
        # third-party listing badge: a local image linked to the listing, shown under the results
        "badge": {**p["badge"], "src": vq(p["badge"]["img"])} if p.get("badge") else None,
        "code": any(l["kind"] == "code" for l in p.get("links", [])),
        "media": media, "avatar": avatar, "hero": media[0] if media else None,
        "gallery": media[1:], "look": look, "url": urls(p["slug"])[lang],
        "isl_icon": ISLAND_ICON.get(p["slug"], ""), "isl_av": ISLAND_AV.get(p["slug"], "#2a2c30"),
    }
    if m["nda"]:  # NDA: no media, no flow, no links
        m.update(media=[], hero=None, gallery=[], flow=[], side=[], links=[], badge=None)
    return m


def stats(lang):
    out = []
    for s in C["stats"]:
        v = s["value_cs"] if lang == "cs" else s["value"]
        out.append({"value": v, "label": t(s["label"], lang), "source": t(s["source"], lang), "count": countable(v)})
    return out


def common(lang, alt_urls, path_kind):
    return {
        "lang": lang, "C": C, "base": BASE, "alt": alt_urls, "url": alt_urls[lang],
        "home": urls()[lang], "other": "cs" if lang == "en" else "en",
        "name": t(C["identity"]["name"], lang), "first": t(C["identity"]["first"], lang),
        "last": t(C["identity"]["last"], lang), "role": t(C["identity"]["role"], lang),
        "css": vhash("css/style.css"), "js_main": vhash("js/main.js"), "js_home": vhash("js/home.js"),
"lenis_css": vhash("vendor/lenis.css"),
        "gsap": vhash("vendor/gsap.min.js"), "st": vhash("vendor/ScrollTrigger.min.js"),
        "lenis": vhash("vendor/lenis.min.js"),
        "og": f"{BASE}/assets/og-{lang}.jpg", "kind": path_kind,
        "hp": "" if path_kind == "home" else urls()[lang],
    }


def main():
    env = Environment(loader=FileSystemLoader(str(TPL)), undefined=StrictUndefined, autoescape=True,
                      trim_blocks=True, lstrip_blocks=True)
    env.globals["ui"] = ui
    env.globals["t"] = t
    env.filters["tojson_compact"] = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    # clean generated output
    for d in ["cs", "work"]:
        shutil.rmtree(SITE / d, ignore_errors=True)
    for f in ["index.html", "404.html"]:
        (SITE / f).unlink(missing_ok=True)

    pages = []
    projects = C["projects"]
    slugs = [p["slug"] for p in projects]
    if len(set(slugs)) != len(slugs):
        fail("duplicate slugs")

    def write(rel, html):
        out = SITE / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        pages.append("/" + rel.replace("index.html", ""))

    for lang in LANGS:
        models = [project_model(p, lang, i) for i, p in enumerate(projects)]
        counts = {f["id"]: (len(models) if f["id"] == "all" else sum(f["id"] in m["tags"] for m in models))
                  for f in C["filters"]}
        filters = [{"id": f["id"], "label": t(f["label"], lang), "count": counts[f["id"]]} for f in C["filters"]]
        ctx = common(lang, urls(), "home")
        ctx.update(projects=models, filters=filters, stats=stats(lang), featured=[m for m in models if m["featured"]],
                   title=t(C["seo"]["title"], lang), description=t(C["seo"]["description"], lang),
                   test_items=[{"title": t(x["title"], lang), "text": t(x["text"], lang),
                                "url": urls(x["project"])[lang],
                                "pname": next(m["name"] for m in models if m["slug"] == x["project"])}
                               for x in C["testing"]["items"]])
        write(("" if lang == "en" else "cs/") + "index.html", env.get_template("home.html").render(**ctx))
        for i, m in enumerate(models):
            prev, nxt = models[i - 1], models[(i + 1) % len(models)]
            ctx = common(lang, urls(m["slug"]), "case")
            ctx.update(p=m, prev=prev, next=nxt, title=m["name"] + t(C["seo"]["case_title_suffix"], lang),
                       description=m["one_line"])
            write(m["url"].lstrip("/") + "index.html", env.get_template("case.html").render(**ctx))

    ctx = common("en", {"en": "/404.html", "cs": "/404.html"}, "404")
    ctx.update(title=ui("notfound_title", "en") + " · " + t(C["identity"]["name"], "en"),
               description=ui("notfound_text", "en"))
    write("404.html", env.get_template("404.html").render(**ctx))

    # sitemap with hreflang alternates
    entries = [urls()] + [urls(s) for s in slugs]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for e in entries:
        for lang in LANGS:
            sm.append(f"  <url><loc>{BASE}{e[lang]}</loc><lastmod>{C['version']}</lastmod>")
            for l2 in LANGS:
                sm.append(f'    <xhtml:link rel="alternate" hreflang="{l2}" href="{BASE}{e[l2]}"/>')
            sm.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{BASE}{e["en"]}"/>')
            sm.append("  </url>")
    sm.append("</urlset>")
    (SITE / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (SITE / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")

    profile = env.get_template("profile.md").render(**common("en", urls(), "md"),
                                                    projects=[project_model(p, "en", i) for i, p in enumerate(projects)],
                                                    stats=stats("en"))
    (SITE / "profile.md").write_text(profile, encoding="utf-8")
    (SITE / "llms.txt").write_text(profile, encoding="utf-8")

    (SITE / "_headers").write_text(
        "".join(f"/{d}/*\n  Cache-Control: public, max-age=31536000, immutable\n" for d in
                ["fonts", "assets", "media", "css", "js", "vendor"])
        + "/*.html\n  Cache-Control: public, max-age=0, must-revalidate\n"
        + "/\n  Cache-Control: public, max-age=0, must-revalidate\n"
        + "/*.md\n  Content-Type: text/markdown; charset=utf-8\n"
        + "/llms.txt\n  Content-Type: text/plain; charset=utf-8\n", encoding="utf-8")

    for p in pages:
        print(p)
    print(f"{len(pages)} pages + sitemap.xml, robots.txt, profile.md, llms.txt, _headers")
    for w in PROBLEMS:
        print("note:", w)


if __name__ == "__main__":
    main()
