"""build.py: makes the whole static site from content/ + tools/templates/ + src/.

  python3 tools/build.py [--out DIR]        default DIR = site/

content/site.json            texts of the home page, shared strings, numbers, contact, seo ({"en","cs"} pairs)
content/projects/<slug>.json one file per project (shape: content/SCHEMA.md)
content/pages.json           the three pages of the foot: AI agents and automation, How I work, Experience
content/legal.json           privacy, terms, accessibility: [text](address) in a text is a link, `name` a name from the code
src/css, src/js              sources; bundled into css/home.css, css/case.css, js/home.js, js/case.js; css/pages.css and js/pages.js come after the case files on the three pages
Pages: / and /cs/, /work/<slug>/ and /cs/work/<slug>/, /projects/, /how-i-work/, /experience/, /privacy/, /terms/, /accessibility/ and the same under /cs/, /404.html. The home page, the three pages of the foot and each project page has a plain-text twin for language
models (profile.md, projects.md, work/<slug>.md, same under /cs/), listed in llms.txt. Also sitemap.xml, robots.txt, _headers.
With another --out the static folders are linked, so two builds can run side by side. Exit code 1 on any gap."""
import argparse, datetime, hashlib, json, os, pathlib, re, shutil, subprocess, sys
from jinja2 import Environment, FileSystemLoader, StrictUndefined
from markupsafe import Markup
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]
STATIC = ROOT / "site"
LANGS = ("en", "cs")
BUNDLES = {"css/home.css": ["base", "shade", "hero", "home", "list", "live", "route", "light", "about", "contact", "foot", "shell", "ask"], "css/case.css": ["base", "panels", "list", "case", "film", "legal", "foot", "shell"],
           "js/home.js": ["core", "shell", "dust", "hero", "pulse", "list", "subs", "live", "film", "route", "light", "signs", "about", "contact", "foot", "ask"], "js/case.js": ["core", "shell", "foot", "list", "case", "film"],
           "css/pages.css": ["pages"], "js/pages.js": ["signs", "pages"]}
SITES = ("projects", "how-i-work", "experience")


def die(msg):
    print("BUILD ERROR:", msg)
    sys.exit(1)


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:
        die(f"{path.relative_to(ROOT)}: {e}")


def pick(o, lang):
    """the language of an {"en","cs"} pair; plain strings and numbers pass through"""
    if isinstance(o, dict):
        if lang not in o:
            die(f"no '{lang}' in {str(o)[:90]}")
        return o[lang]
    return o


def two_tone(text):
    """«Agents that | do real work.» -> bright part, grey part (the bar marks the split)"""
    a, _, b = text.partition("|")
    return a.strip(), b.strip()


def rich(text, new):
    """a text of content/legal.json: [words](address) becomes a link, `name` a name from the code; everything else is escaped. new: what a screen reader hears after a link that opens a new tab"""
    s = str(Markup.escape(text))
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<a class="link" href="\2" target="_blank" rel="noopener">\1<span class="vh"> (%s)</span></a>' % new, s)
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a class="link" href="\2">\1</a>', s)
    return Markup(re.sub(r"`([^`]+)`", r"<code>\1</code>", s))


def json_ld(o):
    return Markup(json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"))


NBSP = "\u00a0"
KEEP = ("code", "pre", "textarea")


def bind(html, lang):
    """visible text: a range such as 2-3 and e-mail are never split; on a Czech page a one-letter preposition or conjunction and a number stay on the line of the next word"""
    out, keep = [], 0
    for part in re.split(r"(<!--.*?-->|<(?:script|style)\b.*?</(?:script|style)>|<[^>]+>)", html, flags=re.S):      # a script or a style is one piece: a "<script" written inside a script was counted as a second one, the rest of the page stayed unbound
        if part.startswith("<"):
            m = re.match(r"<(/?)([a-z0-9]+)", part)
            if m and m[2] in KEEP:
                keep += -1 if m[1] else 1
        elif not keep:
            part = re.sub(r"(?<=\d)-(?=\d)|(?<=\be)-(?=mail)", "\u2060-\u2060", part)
            if lang == "cs":
                part = re.sub(r"(?<![\w&;])([vkszouaiVKSZOUAI]) (?=\S)", r"\1" + NBSP, part)
                part = re.sub(r"(\d) (?=[^\W\d_]|%)", r"\1" + NBSP, part)
        out.append(part)
    return "".join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(STATIC))
    args = ap.parse_args()
    out = pathlib.Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, str(ROOT / "tools/ask.py")], check=True, stdout=subprocess.DEVNULL)      # the files of the assistant come from src/ask and the texts too: they belong to the build, nobody has to remember them
    S = load(ROOT / "content/site.json")
    for extra in sorted((ROOT / "content").glob("ui-*.json")):  # interface strings of one part of the site
        S["ui"].update(load(extra))
    projects = sorted((load(f) for f in (ROOT / "content/projects").glob("*.json")), key=lambda p: p["order"])
    if not projects:
        die("content/projects is empty")
    docs = load(ROOT / "content/legal.json")["pages"]
    sites = load(ROOT / "content/pages.json")["pages"]
    if tuple(s["slug"] for s in sites) != SITES:
        die("content/pages.json does not hold the three pages of the foot")
    slugs = [p["slug"] for p in projects]
    for a in (slugs, [p["order"] for p in projects]):
        if len(set(a)) != len(a):
            die(f"duplicate slug or order in {sorted(a)}")
    chapters, rest = [p for p in projects if p["chapter"]], [p for p in projects if not p["chapter"]]
    BASE = S["seo"]["base_url"]

    if out != STATIC:
        for name in ("fonts", "assets", "media", "subtitle-translator", "favicon.ico", "favicon-192.png", "icon.svg", "apple-touch-icon.png"):
            if not (out / name).exists():
                os.symlink(STATIC / name, out / name)
    for d in ("work", "cs", *SITES, *(d["slug"] for d in docs)):
        if (out / d).exists():
            shutil.rmtree(out / d)

    dims = {}

    def sized(m):
        """a picture without width and height gets those of its file: the browser keeps its place before it has come"""
        tag, src = m.group(0), re.search(r'\ssrc="/([^"?]+\.(?:webp|avif|png|jpg))', m.group(0))
        if not src or re.search(r"\s(?:width|height)=", tag) or not (STATIC / src.group(1)).is_file():
            return tag
        if src.group(1) not in dims:
            with Image.open(STATIC / src.group(1)) as im:
                dims[src.group(1)] = im.size
        return '<img width="%d" height="%d"%s' % (*dims[src.group(1)], tag[4:])

    def write(rel, text):
        f = out / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        if f.suffix == ".html":        # the drawings of the list (template data-scene) live with a style of their own, where a height would pull their pictures
            text = "".join(t if i % 2 else re.sub(r"<img\b[^>]*>", sized, t) for i, t in enumerate(re.split(r"(<template data-scene.*?</template>)", text, flags=re.S)))
        f.write_text(text, encoding="utf-8")

    ver, texts = {}, {}
    for rel, parts in BUNDLES.items():
        kind = rel.split("/")[0]
        src = [(n, (ROOT / "src" / kind / f"{n}.{kind}").read_text(encoding="utf-8")) for n in parts ]
        # home.js: every part after core starts in a task of its own, so the page answers between them
        text = "\n".join(f"YK.task(function () {{\n{t}\n}});" if rel == "js/home.js" and n != "core" else t for n, t in src)
        if kind == "css":
            text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
            text = re.sub(r"\n\s*\n+", "\n", text)
        else:                                                            # comments and indents stay at home
            text = re.sub(r"^[ \t]*/\*.*?\*/[ \t]*$", "", text, flags=re.S | re.M)
            text = re.sub(r"(^|[ \t]+)// .*$|^[ \t]+", "", text, flags=re.M)
            text = re.sub(r"\n\s*\n+", "\n", text)
        write(rel, text); texts[rel] = text
        ver[rel] = f"/{rel}?v={hashlib.sha256(text.encode()).hexdigest()[:10]}"

    def media(src):
        """a file under site/ as a versioned URL; a missing file stops the build"""
        f = STATIC / src.lstrip("/")
        if not f.is_file():
            die(f"missing file {src}")
        return f"/{src.lstrip('/')}?v={hashlib.sha256(f.read_bytes()).hexdigest()[:8]}"

    env = Environment(loader=FileSystemLoader(str(ROOT / "tools/templates")), undefined=StrictUndefined, autoescape=True, trim_blocks=True, lstrip_blocks=True)
    has = lambda src: (STATIC / src).is_file()
    env.globals.update(has=has, avatar=media("assets/photos/me-96.webp"), two_tone=two_tone, rich=rich, media=media, docs=docs, sites=sites, S=S, projects=projects, chapters=chapters, rest=rest, BASE=BASE, by={p["slug"]: p for p in projects})

    def home_url(lang):
        return "/" if lang == "en" else "/cs/"

    def case_url(slug, lang):
        if slug not in slugs:
            die(f"link to an unknown project {slug}")
        return f"{'/cs' if lang == 'cs' else ''}/work/{slug}/"

    def doc_url(slug, lang):
        return f"{'/cs' if lang == 'cs' else ''}/{slug}/"

    def render(tpl, lang, page, url, alt, md, title, desc, ld, **kw):
        t = lambda o: pick(o, lang)
        html = env.get_template(tpl).render(lang=lang, other="cs" if lang == "en" else "en", page=page, url=url, alt=alt, md=md, title=title, desc=desc, ld=json_ld(ld) if ld else "",
                                            t=t, ui={k: t(v) for k, v in S["ui"].items()}, home=home_url(lang), case=lambda s: case_url(s, lang), doc=lambda s: doc_url(s, lang), css=ver[f"css/{'home' if page == 'home' else 'case'}.css"],
                                            js=ver[f"js/{'home' if page == 'home' else 'case'}.js"], style=Markup(texts["css/home.css"].strip()) if page == "home" else "", own={k: ver[f"{k}/pages.{k}"] if page in SITES else "" for k in ("css", "js")}, n_projects=len(projects), **kw)
        return bind(html, lang)

    pages, twins = [], []
    ident = S["identity"]
    for lang in LANGS:
        t = lambda o: pick(o, lang)
        person = {"@type": "Person", "@id": BASE + "/#person", "name": t(ident["name"]), "url": BASE + "/", "jobTitle": "AI Engineer", "email": "mailto:" + ident["email"],
                  "address": {"@type": "PostalAddress", "addressCountry": "CZ"}, "knowsLanguage": ["uk", "ru", "en", "cs"], "sameAs": [ident["linkedin"], ident["github"], ident["telegram"]]}
        md = ("" if lang == "en" else "/cs") + "/profile.md"
        html = render("home.html", lang, "home", home_url(lang), home_url("cs" if lang == "en" else "en"), md, t(S["seo"]["title"]), t(S["seo"]["description"]),
                      {"@context": "https://schema.org", "@graph": [{"@type": "WebSite", "@id": BASE + "/#website", "url": BASE + home_url(lang), "name": t(ident["name"]), "inLanguage": lang}, person]})
        write("index.html" if lang == "en" else "cs/index.html", html)
        pages.append((home_url("en"), home_url("cs")))
        for i, p in enumerate(projects):
            u, name = case_url(p["slug"], lang), t(p["name"])
            crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": t(ident["name"]), "item": BASE + home_url(lang)},
                {"@type": "ListItem", "position": 2, "name": name, "item": BASE + u}]}
            html = render("case.html", lang, "case", u, case_url(p["slug"], "cs" if lang == "en" else "en"), u.rstrip("/") + ".md", f"{name} - {t(ident['name'])}, AI Engineer", t(p["one"]), crumbs,
                          p=p, i=i, nxt=projects[(i + 1) % len(projects)], prv=projects[i - 1])
            write(u.strip("/") + "/index.html", html)
            pages.append((case_url(p["slug"], "en"), case_url(p["slug"], "cs")))
            write(u.strip("/") + ".md", project_md(p, lang, S, BASE + u))
        for s in sites:
            u, name, n = doc_url(s["slug"], lang), t(s["name"]), str(len(projects))
            crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": t(ident["name"]), "item": BASE + home_url(lang)}, {"@type": "ListItem", "position": 2, "name": name, "item": BASE + u}]}
            write(u.strip("/") + "/index.html", render(f"{s['slug']}.html", lang, s["slug"], u, doc_url(s["slug"], "cs" if lang == "en" else "en"), u.rstrip("/") + ".md", f"{name} - {t(ident['name'])}, AI Engineer",
                                                       t(s["desc"]).replace("{n}", n), crumbs, d=s, axis=axis(S["background"]["experience"]) if s["slug"] == "experience" else None))
            pages.append((doc_url(s["slug"], "en"), doc_url(s["slug"], "cs")))
            write(u.strip("/") + ".md", site_md(s, projects, lang, S, BASE + u, lambda x: BASE + case_url(x, lang)))
        for d in docs:
            u = doc_url(d["slug"], lang)
            write(u.strip("/") + "/index.html", render("legal.html", lang, "legal", u, doc_url(d["slug"], "cs" if lang == "en" else "en"), "", f"{t(d['title'])} - {t(ident['name'])}", t(d["desc"]), None, d=d))
            pages.append((doc_url(d["slug"], "en"), doc_url(d["slug"], "cs")))
        write(md.lstrip("/"), profile_md(S, projects, lang, BASE, lambda s: BASE + case_url(s, lang)))
        twins.append(BASE + md)
    write("404.html", render("404.html", "en", "404", "/404.html", "/cs/", "/profile.md", t404(S), pick(S["ui"]["nf_text"], "en"), None))

    pages = list(dict.fromkeys(pages))
    today = datetime.date.today().isoformat()
    rows = [f'  <url><loc>{BASE}{loc}</loc><lastmod>{today}</lastmod><xhtml:link rel="alternate" hreflang="en" href="{BASE}{en}"/><xhtml:link rel="alternate" hreflang="cs" href="{BASE}{cs}"/>'
            f'<xhtml:link rel="alternate" hreflang="x-default" href="{BASE}{en}"/></url>' for en, cs in pages for loc in (en, cs)]
    ext = [("en", "/subtitle-translator/"), ("ru", "/subtitle-translator/ru/"), ("uk", "/subtitle-translator/uk/")]      # the page of the Chrome extension: its own project, its files lie ready in site/
    alts = "".join(f'<xhtml:link rel="alternate" hreflang="{k}" href="{BASE}{u}"/>' for k, u in ext + [("x-default", ext[0][1])])
    rows += [f"  <url><loc>{BASE}{u}</loc><lastmod>{today}</lastmod>{alts}</url>" for _, u in ext if (STATIC / u.strip("/") / "index.html").is_file()]
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(rows) + "\n</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")
    llms = [f"# {pick(ident['name'], 'en')}", "", f"> {pick(S['seo']['description'], 'en')}", "", "## Profile", "", f"- [Full profile, English]({twins[0]})", f"- [Full profile, Czech]({twins[1]})", "",
            "## Pages", "", *(f"- [{pick(s['name'], 'en')}]({BASE}/{s['slug']}.md): {pick(s['desc'], 'en').replace('{n}', str(len(projects)))}" for s in sites), "", "## Projects", ""]
    llms += [f"- [{pick(p['name'], 'en')}]({BASE}{case_url(p['slug'], 'en').rstrip('/')}.md): {pick(p['one'], 'en')}" for p in projects]
    write("llms.txt", "\n".join(llms) + "\n")
    H = []
    for g, extra in (("/fonts/*", "  Access-Control-Allow-Origin: *\n"), ("/assets/*", ""), ("/media/*", ""), ("/css/*", ""), ("/js/*", "")):
        H.append(f"{g}\n  Cache-Control: public, max-age=31536000, immutable\n{extra}")
    H.append("/subtitle-translator/a/*\n  Cache-Control: public, max-age=604800\n")
    for p in projects:
        if "pdf" in p.get("film", {}): H.append(f"/{p['film']['pdf']['src']}\n  X-Robots-Tag: noindex\n")      # made-up companies: a sample for who looks at the recording, nothing for a search
    H.append("/assets/cv/*\n  X-Robots-Tag: noindex\n")      # the CV is for the visitor who asks for it, not for a search result; its caching comes from /assets/* above
    for g in ("/", "/index.html", "/404.html", "/cs/*", "/work/*", *(f"/{s}/*" for s in SITES), *(f"/{d['slug']}/*" for d in docs), *(f"/{s}.md" for s in SITES), "/profile.md", "/llms.txt"):
        H.append(f"{g}\n  Cache-Control: public, max-age=0, must-revalidate\n" + ("  Content-Type: text/plain; charset=utf-8\n" if g.endswith((".md", ".txt")) else ""))
    write("_headers", "\n".join(H))
    print(f"built {len(pages) * 2 + 1} pages, {len(projects)} projects ({len(chapters)} chapters) -> {out}")


def t404(S):
    return pick(S["ui"]["nf_title"], "en") + " - " + pick(S["identity"]["name"], "en")


def val(n, lang):
    return n.get("v_cs", n["v"]) if lang == "cs" else n["v"]


def project_md(p, lang, S, url):
    t, u = (lambda o: pick(o, lang)), (lambda k: pick(S["ui"][k], lang))
    L = [f"# {t(p['name'])}", "", f"{t(p['kind'])}, {p['year']}, {t(S['states'][p['state']])}", "", t(p["one"]), "", f"## {u('c_task')}", "", t(p["task"]), "", f"## {u('c_built')}", "", t(p["built"]), "",
         f"## {u('c_result')}", "", t(p["result"]), ""]
    if "film" in p:
        L += [f"## {t(p['film']['title'])}", "", f"{t(p['film']['text'])} {t(p['film']['note'])}", "", f"- {u('fm_watch')}: {url}#film", ""]
    L += [f"## {u('c_flow')}", ""]
    L += [f"{i}. {t(n['t'])}{' (' + u('flow_ai') + ')' if n.get('ai') else ''}: {t(n['n'])}" for i, n in enumerate(p["flow"], 1)]
    if p["numbers"]:
        L += ["", f"## {u('c_numbers')}", ""] + [f"- {val(n, lang)}: {t(n['l'])}" + (f" ({n['url']})" if n.get("url") else "") for n in p["numbers"]]
    if p["why"]:
        L += ["", f"## {u('c_why')}", ""] + [f"- {t(w['t'])}: {t(w['x'])}" for w in p["why"]]
    if p["limits"]:
        L += ["", f"## {u('c_limits')}", ""] + [f"- {t(x)}" for x in p["limits"]]
    L += ["", f"## {u('c_stack')}", "", ", ".join(p["stack"]), "", f"## {u('c_links')}", ""] + [f"- {t(l['l'])}: {l['url']}" for l in p["links"]] + [f"- {u('page')}: {url}"]
    return "\n".join(L) + "\n"


def axis(roles):
    """the roles on a straight line of time, in percent of the way from the first month to the end of the present one: rows of (left, width, goes on), and the years that begin on the way"""
    month = lambda s: int(s[:4]) * 12 + int(s[5:7]) - 1
    today = datetime.date.today()
    a, b = min(month(r["from"]) for r in roles), today.year * 12 + today.month
    at = lambda m: round((m - a) / (b - a) * 100, 2)
    return {"bars": [(at(month(r["from"])), round(at(month(r["to"]) + 1 if r["to"] else b) - at(month(r["from"])), 2), not r["to"]) for r in roles],
            "years": [(y, at(y * 12)) for y in range(a // 12 + 1, b // 12 + 1) if y * 12 < b]}


def site_md(s, projects, lang, S, url, case):
    """the plain text of one of the three pages of the foot"""
    t, u, by = (lambda o: pick(o, lang).replace("{n}", str(len(projects)))), (lambda k: pick(S["ui"][k], lang)), {p["slug"]: p for p in projects}
    link = lambda slug: f"[{t(by[slug]['name'])}]({case(slug)})"
    L = [f"# {t(s['name'])}", "", t(s["lead"])]
    if s["slug"] == "projects":
        L += ["", f"## {t(s['five'])}", ""] + [f"- {link(x['slug'])}: {t(x['one'])}" for x in S["work"]["items"]]
        L += ["", f"## {t(s['all'])}", ""] + [f"- {link(p['slug'])}: {t(S['list']['lines'][p['slug']])}. {t(p['kind'])}, {p['year']}, {t(S['states'][p['state']])}" for p in projects]
    elif s["slug"] == "how-i-work":
        for r, c in zip(S["rules"]["items"], s["chapters"], strict=True):
            L += ["", f"## {t(r['t'])}", "", t(r["x"]), "", t(c["alt"]), "", t(c["also"]), ""] + [f"- {link(k)}: {t(w['t'])}. {t(w['x'])}" for k, i in c["proofs"] for w in [c.get("own", {}).get(k) or by[k]["why"][i]]]
    else:
        B = S["background"]
        L += [""] + [f"- {t(x['when'])}: {t(x['what'])}. {t(x['text'])}" for x in B["experience"]] + ["", f"## {u('education')}", "", f"- {B['education_when']}: {t(B['education'])}", "", f"## {u('certificates')}", "", t(B["cert_issuer"])]
        L += [f"- {c['t']}: {c['url']}" for c in B["certificates"]] + ["", f"## {u('languages')}", ""] + [f"- {t(x['t'])}: {t(x['level'])}" for x in B["languages"]]
        L += ["", f"## {t(s['tools'])}", ""] + [f"- {t(g['t'])}: {', '.join(g['items'])}" for g in B["stack"]]
    if "cv_file" in s: L += ["", f"- {t(s['cv'])}: {'/'.join(url.split('/')[:3])}{t(s['cv_file'])}"]
    return "\n".join(L + ["", f"- {u('page')}: {url}"]) + "\n"


def profile_md(S, projects, lang, BASE, case):
    t, u, I = (lambda o: pick(o, lang)), (lambda k: pick(S["ui"][k], lang)), S["identity"]
    L = [f"# {t(I['name'])}", "", t(I["role"]), "", t(S["machine"]["summary"]), "", f"- {u('status')}: {t(I['status'])}", f"- {u('based')}: {t(I['based'])}", f"- {u('languages')}: {t(I['languages'])}",
         f"- Email: {I['email']}", f"- Telegram: {I['telegram']}", f"- LinkedIn: {I['linkedin']}", f"- GitHub: {I['github']}", f"- {u('site')}: {BASE}/", "", f"## {u('c_numbers')}", ""]
    L += [f"- {val(n, lang)} {t(n['l'])} ({t(n['src'])})" for n in S["numbers"]]
    L += ["", f"## {u('experience')}", ""] + [f"- {t(x['when'])}: {t(x['what'])}. {t(x['text'])}" for x in S["background"]["experience"]]
    L += ["", f"## {u('projects')}", ""]
    for p in projects:
        L += [f"### {t(p['name'])}", "", f"{t(p['kind'])}, {p['year']}, {t(S['states'][p['state']])}", "", t(p["one"]), "", f"{u('c_built')}: {t(p['built'])}", "", f"{u('c_result')}: {t(p['result'])}", "",
              f"{u('c_stack')}: {', '.join(p['stack'])}", "", f"{u('page')}: {case(p['slug'])}", ""]
    if S["people"]["items"]:
        L += [f"## {t(S['people']['title'])}", ""] + [f"- \"{t(x['q'])}\" - {t(x['who'])}, {t(x['role'])} ({t(x['from'])})" for x in S["people"]["items"]] + [""]
    L += [f"## {t(S['fix']['title']).replace('|', '').replace('  ', ' ')}", ""] + [f"- {t(r['pain'])} -> {t(r['fix'])}" for r in S["fix"]["rows"]]
    L += ["", f"## {t(S['rules']['title']).replace('|', '').replace('  ', ' ')}", ""] + [f"- {t(r['t'])}: {t(r['x'])}" for r in S["rules"]["items"]]
    L += ["", f"## {u('stack')}", ""] + [f"- {t(g['t'])}: {', '.join(g['items'])}" for g in S["background"]["stack"]]
    L += ["", f"## {u('certificates')}", "", t(S["background"]["cert_issuer"])] + [f"- {c['t']}: {c['url']}" for c in S["background"]["certificates"]]
    L += ["", f"## {u('education')}", "", f"- {S['background']['education_when']}: {t(S['background']['education'])}"]
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    main()
