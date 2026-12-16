"""build.py: regenerates every HTML page of site/ from content/content.json and tools/templates/.

python3 tools/build.py  ->  /, /cs/, /work/<slug>/, /cs/work/<slug>/, /404.html, sitemap.xml, profile.md, llms.txt, _headers.
Idempotent; exits non-zero on any missing key (StrictUndefined) or missing media file."""
import hashlib, json, pathlib, re, shutil, sys
from jinja2 import Environment, FileSystemLoader, StrictUndefined

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
C = json.loads((ROOT / "content/content.json").read_text())
BASE = C["seo"]["base_url"]
LANGS = ("en", "cs")
# SPEC: no town names on the site; the school line keeps its name, number, subject and year
for _l, _town in (("en", ", Kyiv"), ("cs", ", Kyjev")):
    C["identity"]["education"][_l] = C["identity"]["education"][_l].replace(_town, "")


def die(msg):
    print("BUILD ERROR:", msg)
    sys.exit(1)


def ver(rel):
    f = SITE / rel
    if not f.exists():
        die(f"missing {rel}")
    return "/" + rel + "?v=" + hashlib.sha256(f.read_bytes()).hexdigest()[:10]


def T(obj, lang):
    """Pick the language of a {"en","cs"} dict; plain strings pass through."""
    if isinstance(obj, dict):
        if lang not in obj:
            die(f"no '{lang}' in {str(obj)[:80]}")
        return obj[lang]
    return obj


def val(item, lang):
    return item.get("value_cs", item["value"]) if lang == "cs" else item["value"]


def split_half(text):
    """Two-tone headline: first ceil(n/2) words bright, the rest muted."""
    w = text.split()
    k = (len(w) + 1) // 2
    return " ".join(w[:k]), " ".join(w[k:])


def page_url(lang, slug=None):
    if slug:
        return C["urls"]["case_" + lang].format(slug=slug)
    return C["urls"][lang]


def picture(src, w, h, alt, cls="", sizes="", lazy=True, eager_high=False):
    """<picture> with AVIF + WebP where both exist, srcset over the widths present in the folder."""
    p = SITE / src
    if not p.exists():
        die(f"missing media {src}")
    m = re.match(r"(.*)-(\d+)\.webp$", src)
    srcs = []
    if m:
        stem = m.group(1)
        for f in sorted((SITE / stem).parent.glob(pathlib.Path(stem).name + "-*.webp")):
            mm = re.match(r".*-(\d+)\.webp$", f.name)
            if mm and int(mm.group(1)) <= w and pathlib.Path(stem).name + "-" + mm.group(1) + ".webp" == f.name:
                srcs.append(int(mm.group(1)))
    srcs = sorted(set(srcs)) or [w]
    def ss(ext):
        if len(srcs) == 1 or not m:
            return "/" + (src if ext == "webp" else src[:-4] + ext)
        return ", ".join(f"/{m.group(1)}-{x}.{ext} {x}w" for x in srcs)
    has_avif = m and all((SITE / f"{m.group(1)}-{x}.avif").exists() for x in srcs)
    sz = f' sizes="{sizes}"' if sizes and len(srcs) > 1 else ""
    load = ' loading="lazy" decoding="async"' if lazy else (' fetchpriority="high" decoding="async"' if eager_high else ' decoding="async"')
    out = "<picture>"
    if has_avif:
        out += f'<source type="image/avif" srcset="{ss("avif")}"{sz}>'
    out += f'<source type="image/webp" srcset="{ss("webp")}"{sz}>'
    alt = alt.replace('"', "&quot;")
    out += f'<img src="/{src}" width="{w}" height="{h}" alt="{alt}"{load}{(" class=" + chr(34) + cls + chr(34)) if cls else ""}></picture>'
    return out


def media_kind(m):
    if m["kind"] == "video":
        return "loop" if m.get("loop") else "video"
    if m["h"] > m["w"] * 1.4:
        return "phone"
    return "image"


def poster_of(m):
    """A still image for a media item: the image itself or the video's poster (webp sibling if present)."""
    if m["kind"] == "image":
        return m["src"], m["w"], m["h"]
    po = m["poster"]
    wp = po[:-4] + ".webp"
    return (wp if (SITE / wp).exists() else po), m["w"], m["h"]


def ensure_media(p):
    for m in p.get("media", []):
        for k in ("src", "poster"):
            if k in m and not (SITE / m[k]).exists():
                die(f"{p['slug']}: missing {m[k]}")


def tag_label(tid, lang):
    for f in C["filters"]:
        if f["id"] == tid:
            return T(f["label"], lang)
    die(f"unknown tag {tid}")


env = Environment(loader=FileSystemLoader(str(ROOT / "tools/templates")), undefined=StrictUndefined,
                  autoescape=True, trim_blocks=True, lstrip_blocks=True)
env.globals.update(T=T, val=val, split_half=split_half, page_url=page_url, picture=picture,
                   media_kind=media_kind, poster_of=poster_of, tag_label=tag_label, C=C, BASE=BASE)


def json_ld(obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    return s.replace("</", "<\\/")


def write(rel, html):
    f = SITE / rel
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(html)
    return rel


# card and preview thumbnail = the first media item, except where its still fails the warm-colour gate
# (video-pipeline: the cartoon loop's flat yellow poster; the case page keeps the loop as its hero)
THUMB_FROM = {"video-pipeline": 1}


def main():
    projects = C["projects"]
    empty = {"en": "", "cs": ""}
    for p in projects:  # optional keys get explicit empty values so StrictUndefined only trips on real gaps
        for k, d in (("nda", False), ("featured", False), ("flow", []), ("side", []), ("decisions", []), ("checks", []),
                     ("results", []), ("links", []), ("media", []), ("private_note", empty), ("problem", empty), ("built", empty)):
            p.setdefault(k, d)
        for m in p["media"]:
            m.setdefault("loop", False)
        p["thumb_i"] = THUMB_FROM.get(p["slug"], 0)
        p.setdefault("badge", None)  # third-party listing badge, a local image linked to the listing
        if p["badge"]:
            p["badge"]["src"] = ver(p["badge"]["img"])
    slugs = [p["slug"] for p in projects]
    if len(set(slugs)) != len(slugs):
        die("duplicate slug")
    for p in projects:
        ensure_media(p)
    # clean old generated pages
    for d in (SITE / "work", SITE / "cs"):
        if d.exists():
            shutil.rmtree(d)
    assets = {"css": ver("css/style.css"), "js": ver("js/main.js"), "field": ver("js/field.js")}
    made = []
    counts = {f["id"]: (len(projects) if f["id"] == "all" else sum(f["id"] in p["tags"] for p in projects)) for f in C["filters"]}
    ident = C["identity"]
    for lang in LANGS:
        ui = {k: T(v, lang) for k, v in C["ui"].items()}
        other = "cs" if lang == "en" else "en"
        common = dict(lang=lang, other=other, ui=ui, A=assets, projects=projects, name=T(ident["name"], lang))
        # home
        url = page_url(lang)
        ld = {"@context": "https://schema.org", "@graph": [
            {"@type": "WebSite", "@id": BASE + "/#website", "url": BASE + url, "name": T(ident["name"], lang), "inLanguage": lang},
            {"@type": "Person", "@id": BASE + "/#person", "name": T(ident["name"], lang), "url": BASE + "/",
             "jobTitle": "AI Automation Developer", "email": "mailto:" + ident["email"],
             "knowsLanguage": ["uk", "ru", "en", "cs"],
             "sameAs": [ident["links"]["linkedin"], ident["links"]["github"], ident["links"]["telegram"]]}]}
        html = env.get_template("home.html").render(
            **common, page="home", slug=None, url=url, alt_url=page_url(other),
            title=T(C["seo"]["title"], lang), desc=T(C["seo"]["description"], lang),
            ld=json_ld(ld), counts=counts, verify=(lang == "en"))
        made.append(write(url.strip("/") + "/index.html" if url != "/" else "index.html", html))
        # cases
        for i, p in enumerate(projects):
            prv, nxt = projects[i - 1], projects[(i + 1) % len(projects)]
            url = page_url(lang, p["slug"])
            ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": ui["home"], "item": BASE + page_url(lang)},
                {"@type": "ListItem", "position": 2, "name": ui["all_work"], "item": BASE + page_url(lang) + "#work"},
                {"@type": "ListItem", "position": 3, "name": T(p["name"], lang), "item": BASE + url}]}
            secs, n = {}, 0
            ms = [m for m in p.get("media", []) if "role" not in m]
            has = {"problem": bool(T(p.get("problem", {lang: ""}), lang)), "built": bool(T(p.get("built", {lang: ""}), lang)),
                   "flow": bool(p.get("flow")), "decisions": bool(p.get("decisions")), "checks": bool(p.get("checks")),
                   "results": bool(p.get("results")),
                   "stack": bool(p.get("stack") or p.get("links") or T(p.get("private_note", {lang: ""}), lang)),
                   "media": len(ms) > 1}
            for k in ("problem", "built", "flow", "decisions", "checks", "results", "stack", "media"):
                if has[k]:
                    n += 1
                    secs[k] = "%02d" % n
                else:
                    secs[k] = ""
            html = env.get_template("case.html").render(secs=secs, 
                **common, page="case", slug=p["slug"], p=p, prv=prv, nxt=nxt, idx=i, url=url,
                alt_url=page_url(other, p["slug"]),
                title=T(p["name"], lang) + T(C["seo"]["case_title_suffix"], lang), desc=T(p["one_line"], lang),
                ld=json_ld(ld), verify=False)
            made.append(write(url.strip("/") + "/index.html", html))
    ui = {k: T(v, "en") for k, v in C["ui"].items()}
    ui_cs = {k: T(v, "cs") for k, v in C["ui"].items()}
    html = env.get_template("404.html").render(lang="en", other="cs", ui=ui, ui_cs=ui_cs, A=assets, projects=projects,
                                               name=T(ident["name"], "en"), page="404", slug=None, url="/404.html",
                                               alt_url="/cs/", title=ui["notfound_title"] + " · " + T(ident["name"], "en"),
                                               desc=ui["notfound_text"], ld="", verify=False)
    made.append(write("404.html", html))

    # sitemap with hreflang alternates
    rows = []
    pairs = [(page_url("en"), page_url("cs"))] + [(page_url("en", s), page_url("cs", s)) for s in slugs]
    for en, cs in pairs:
        for loc in (en, cs):
            rows.append(f'  <url><loc>{BASE}{loc}</loc>'
                        f'<xhtml:link rel="alternate" hreflang="en" href="{BASE}{en}"/>'
                        f'<xhtml:link rel="alternate" hreflang="cs" href="{BASE}{cs}"/>'
                        f'<xhtml:link rel="alternate" hreflang="x-default" href="{BASE}{en}"/></url>')
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(rows) + "\n</urlset>\n")
    made.append("sitemap.xml")
    if not (SITE / "robots.txt").exists():
        write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")

    # plain-text profile
    E = lambda o: T(o, "en")
    md = [f"# {E(ident['name'])}", "", f"{E(ident['role'])} · {E(ident['focus'])}", "",
          f"- Status: {E(ident['status'])}", f"- Based: {E(ident['based'])}", f"- Languages: {E(ident['languages'])}",
          f"- Education: {E(ident['education'])}", f"- Email: {ident['email']}",
          f"- Telegram: {ident['links']['telegram']}", f"- LinkedIn: {ident['links']['linkedin']}",
          f"- GitHub: {ident['links']['github']}", f"- Site: {BASE}/", "", "## Summary", "", E(ident["summary"]), "",
          "## Numbers", ""]
    md += [f"- {s['value']}: {E(s['label'])} (source: {E(s['source'])})" for s in C["stats"]]
    md += ["", "## Projects", ""]
    for p in projects:
        md += [f"### {E(p['name'])}", "", f"{E(p['kind'])} · {E(p['meta'])}", "", E(p["one_line"]), ""]
        if E(p.get("built", {"en": ""})):
            md += [E(p["built"]), ""]
        if p.get("checks"):
            md += ["Checked by: " + "; ".join(f"{E(c['title'])}: {E(c['text'])}" for c in p["checks"]), ""]
        if p.get("results"):
            md += ["Results: " + "; ".join(f"{r['value']} {E(r['label'])}" for r in p["results"]), ""]
        md += [f"Stack: {', '.join(p['stack'])}", f"Case page: {BASE}{page_url('en', p['slug'])}", ""]
    md += ["## How I test agents", ""] + [f"- {E(t['title'])}: {E(t['text'])}" for t in C["testing"]["items"]]
    md += ["", "## How I work", ""] + [f"- {E(h['title'])}: {E(h['text'])}" for h in C["how_i_work"]]
    md += ["", "## Experience", ""] + [f"- {E(x['when'])}: {E(x['what'])}, {E(x['where'])}" for x in C["experience"]]
    md += ["", "## Skills", ""] + [f"- {E(s['group'])}: {', '.join(s['items'])}" for s in C["skills"]]
    md += ["", "## Certificates", "", E(C["certs"]["issuer"])] + [f"- {c['name']}: {c['url']}" for c in C["certs"]["items"]]
    md += ["", "## FAQ", ""] + sum([[f"**{E(f['q'])}**", E(f["a"]), ""] for f in C["faq"]], [])
    text = "\n".join(md).rstrip() + "\n"
    write("profile.md", text)
    write("llms.txt", text)
    made += ["profile.md", "llms.txt"]

    headers = []
    for d in ("fonts", "assets", "media", "css", "js"):
        headers.append(f"/{d}/*\n  Cache-Control: public, max-age=31536000, immutable\n")
    headers[0] = headers[0] + "  Access-Control-Allow-Origin: *\n"
    for h in ("/", "/index.html", "/404.html", "/cs/*", "/work/*"):
        headers.append(f"{h}\n  Cache-Control: public, max-age=0, must-revalidate\n")
    headers.append("/profile.md\n  Cache-Control: public, max-age=0, must-revalidate\n  Content-Type: text/markdown; charset=utf-8\n")
    headers.append("/llms.txt\n  Cache-Control: public, max-age=0, must-revalidate\n  Content-Type: text/plain; charset=utf-8\n")
    write("_headers", "\n".join(headers))
    made.append("_headers")
    for m in made:
        print(" ", "/" + m)
    print(f"built {len(made)} files ({sum(m.endswith('.html') for m in made)} pages)")


if __name__ == "__main__":
    main()
