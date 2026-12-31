"""check_text.py [build-dir]: text gate over every generated page (default site/).   check_text.py --selftest [build-dir]

HTML: reads visible text, alt, aria-label, title, placeholder, data-* labels, text meta and JSON-LD and reports
  dash    U+2013 / U+2014 anywhere in the file (also in the .md twins, llms.txt, css and js)
  banned  words that must not appear: the public list below + the private list from PORTFOLIO_PRIVATE_WORDS
          (a file outside this public repo, one word or phrase per line; only its size is printed)
  number  a number that is not in content/ for the language of the page (EN strings on EN pages, CS on CS pages);
          the chat and the request on the home page are quotes, they stand in tools/templates/live.html
  lang    <html lang> that does not match the address of the page
  mixed   a string of the other language: on a Czech page an English string from content/ that has a Czech twin, and back
  bind    a one-letter Czech preposition with a normal space, it can hang at the end of a line
  sign    an arrow, a middle dot between words, a check mark or an emoji in the text (real code and terminal output may have them)
  link    a page links to llms.txt or to a .md file (they are built for machines, people get the page)
The page of the Chrome extension (/subtitle-translator/, own project, English, Russian and Ukrainian) has its texts elsewhere: number and mixed do not apply to it.
--selftest copies one page of each language, plants one fault of every kind and must find all of them.
Last line: TEXT OK or TEXT PROBLEMS n. Exit 1 on problems."""
import json, os, pathlib, re, sys, tempfile
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[1]
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SITE = pathlib.Path(ARGS[0]) if ARGS else ROOT / "site"
NUM = re.compile(r"\d+(?:[.,: ]\d+)*")
BANNED = ["react", "postgresql", "postgres", "zapier", "langchain", "delve", "robust", "seamless", "unlock", "empower", "cutting-edge", "passionate", "innovative", "leverage", "game-changer", "state-of-the-art",
          "kyiv", "kyjev", "kiev", "brno", "praha", "prague", "ostrava", "plzeň", "olomouc"]
SKIP_TAGS = {"style", "svg"}
TEXT_ATTRS = ("alt", "aria-label", "title", "placeholder", "data-play", "data-pause", "data-done", "data-open", "data-close", "data-light", "data-dark", "data-bad", "data-busy", "data-text", "data-more-t", "data-fewer-t", "data-shown")
COLOUR = re.compile(r"#[0-9a-f]{6}")  # data-light and data-dark of theme-color
TEXT_META = {"description", "og:title", "og:description", "twitter:title", "twitter:description"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "path", "rect", "circle"}
SIGN = re.compile(r"[\u2190-\u21ff\u27a1\u00b7\u2022\u2713-\u2718\u25b6\u25cf\U0001f300-\U0001faff]")
FREE = {"EN", "CZ", "Česky (CZ)", "English (EN)", "English", "Čeština", "404"}  # the language switch, the two languages of the card, each in its own language, the number of the error page

EXT = {"/subtitle-translator/index.html": "en", "/subtitle-translator/ru/index.html": "ru", "/subtitle-translator/uk/index.html": "uk"}


def flat(s):
    return re.sub(r"\s+", " ", s.replace("\u2060", "")).strip()


def nums_of(s):
    """12, 4.8, 18/20 (two numbers), 1 342, 09:38"""
    return set(NUM.findall(re.sub(r"[  ]", " ", s)))


class Content:
    """what content/ allows: numbers by language, and strings that belong to one language only"""
    def __init__(self):
        self.nums, self.strs, self.neutral = {"en": set(), "cs": set()}, {"en": set(), "cs": set()}, set()
        for f in [ROOT / "content/site.json", ROOT / "content/legal.json", ROOT / "content/pages.json", *sorted((ROOT / "content").glob("ui-*.json")), *sorted((ROOT / "content/projects").glob("*.json"))]:
            self.walk(json.loads(f.read_text(encoding="utf-8")))
        # the quoted material of the home page stands in its template: the chat with nick! and the request of the documents agent, English on both pages
        live = (ROOT / "tools/templates/live.html").read_text(encoding="utf-8")
        chat = re.search(r'<ol lang="en">(.*?)</ol>', live, re.S)[1]
        quotes = re.findall(r'at\("([\d:]+)"', chat) + [re.sub(r"<[^>]+>|\{\{.*?\}\}|\{%.*?%\}", " ", re.sub(r"<svg.*?</svg>", " ", chat, flags=re.S))] + [b + v for b, v in re.findall(r'^  \("([^"]*)", "([^"]*)", \[\(', live, re.M)]
        for lang in self.nums:
            for q in quotes:
                self.nums[lang] |= nums_of(q)
        # the number of a certificate is the end of its address, the page shows it in groups of four
        ends = [c["url"].rsplit("/", 1)[1] for c in json.loads((ROOT / "content/site.json").read_text(encoding="utf-8"))["background"]["certificates"]]
        self.groups = {e[i:i + 4] for e in ends for i in range(0, len(e), 4)}
        for f in (ROOT / "content/projects").glob("*.json"):              # the moments of a recording: seconds in the content, 0:08 on the page
            for m in json.loads(f.read_text(encoding="utf-8")).get("film", {}).get("marks", []):
                for lang in self.nums: self.nums[lang].add("%d:%02d" % divmod(m["at"], 60))
        n = str(len(list((ROOT / "content/projects").glob("*.json"))))
        for lang in self.nums:
            self.nums[lang].add(n)
        self.only = {a: {s for s in self.strs[a] if len(s) > 2 and s not in self.strs[b] and s not in self.neutral} for a, b in (("en", "cs"), ("cs", "en"))}

    def add(self, s, langs):
        for lang in langs:
            self.nums[lang] |= nums_of(s)
            for piece in {s, *s.split("|")}:
                self.strs[lang].add(flat(piece))
        if len(langs) == 2:
            self.neutral.add(flat(s))

    def walk(self, o, key=None):
        if isinstance(o, dict):
            if set(o) == {"en", "cs"} and all(isinstance(v, str) for v in o.values()):
                self.add(o["en"], ["en"])
                self.add(o["cs"], ["cs"])
                if flat(o["en"]) == flat(o["cs"]):
                    self.neutral.add(flat(o["en"]))
                return
            for k, v in o.items():
                if k == "v_cs":
                    self.add(str(v), ["cs"])
                elif k == "v" and "v_cs" in o:
                    self.add(str(v), ["en"])
                else:
                    self.walk(v, k)
        elif isinstance(o, list):
            for v in o:
                self.walk(v, key)
        elif isinstance(o, str) and not o.startswith(("http", "assets/", "media/")) and key not in ("slug", "src", "img", "poster", "url"):
            self.add(o, ["en", "cs"])


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.chunks, self.ld, self.links, self.in_ld = [], [], [], [], False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        ld = tag == "script" and a.get("type") == "application/ld+json"
        skip = tag in SKIP_TAGS or (tag == "script" and not ld)
        up = self.stack[-1] if self.stack else (None, False, False)
        if tag not in VOID:
            self.stack.append((tag, skip or up[1], tag in ("code", "pre") or up[2]))
        self.in_ld = ld
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        for k in TEXT_ATTRS:
            if a.get(k) and not COLOUR.fullmatch(a[k]):
                self.chunks.append((a[k], "@" + k))
        if tag == "meta" and (a.get("name") in TEXT_META or a.get("property") in TEXT_META) and a.get("content"):
            self.chunks.append((a["content"], "meta"))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        while self.stack and tag not in VOID:
            if self.stack.pop()[0] == tag:
                break
        self.in_ld = False

    def handle_data(self, data):
        if self.in_ld:
            self.ld.append(data)
        elif data.strip() and not (self.stack and self.stack[-1][1]):
            self.chunks.append((data, "code" if self.stack and self.stack[-1][2] else "text"))


def ld_strings(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k not in ("@context", "@type", "@id", "url", "item", "sameAs", "email"):
                yield from ld_strings(v)
    elif isinstance(o, list):
        for v in o:
            yield from ld_strings(v)
    elif isinstance(o, str):
        yield o


def private_words():
    pf = os.environ.get("PORTFOLIO_PRIVATE_WORDS") or sys.exit("check_text.py: set PORTFOLIO_PRIVATE_WORDS to the list of private words, or to /dev/null to go on without one")
    words = [l.strip().lower() for l in open(pf, encoding="utf-8") if l.strip() and not l.startswith("#")]
    print(f"private words: {len(words)}")
    return words


def check(site, C, private):
    """[(kind, place, message)] and the number of pages; a private word is never printed"""
    out = []
    words = [(w, re.compile(r"(?<![\w-])" + re.escape(w) + r"(?!\w)"), False) for w in BANNED] + [(w, re.compile(r"(?<!\w)" + re.escape(w) + r"(?!\w)"), True) for w in private]

    def banned(text, rel, where):
        low = flat(text).lower()
        for w, rx, secret in words:
            if rx.search(low):
                out.append(("banned", rel, f"{where}: a word of the private list" if secret else f"'{w}' in {where}: {flat(text)[:80]}"))

    files = [f for f in sorted(site.rglob("*")) if f.is_file() and "subtitle-translator/uninstall" not in str(f) and not f.name.startswith("gallery-")]
    pages = [f for f in files if f.suffix == ".html"]
    for f in files:
        if f.suffix not in (".html", ".md", ".txt", ".css", ".js", ".xml") or "vendor" in f.parts:
            continue
        raw, rel = f.read_text(encoding="utf-8"), "/" + str(f.relative_to(site))
        for i, line in enumerate(raw.splitlines(), 1):
            if "\u2013" in line or "\u2014" in line:
                out.append(("dash", f"{rel}:{i}", "U+2013 or U+2014"))
        if f.suffix in (".md", ".txt") and f.name != "robots.txt":
            banned(re.sub(r"https?://\S+", " ", raw), rel, "text file")
        if f.suffix != ".html":
            continue
        lang = EXT.get(rel) or ("cs" if rel.startswith("/cs/") else "en")
        m = re.search(r'<html[^>]* lang="([\w-]+)"', raw)
        if not m or m[1] != lang:
            out.append(("lang", rel, f"<html lang> is {m[1] if m else 'missing'}, must be {lang}"))
        p = Page()
        p.feed(raw)
        other = "en" if lang == "cs" else "cs"
        chunks = p.chunks + [(s, "ld") for block in p.ld for s in ld_strings(json.loads(block))]
        out += [("link", rel, h) for h in p.links if re.search(r"^/.*(llms\.txt|\.md)$", h)]
        for text, where in chunks:
            if flat(text) in FREE or text in C.groups:
                continue
            if where != "code" and SIGN.search(text):
                out.append(("sign", rel, f"'{SIGN.search(text)[0]}' in {where}: {flat(text)[:80]}"))
            banned(text, rel, where)
            if rel in EXT:
                continue
            for n in sorted(nums_of(text) - C.nums[lang]):
                out.append(("number", rel, f"'{n}' is not in content/ ({lang}), {where}: {flat(text)[:80]}"))
            if flat(text) in C.only[other]:
                out.append(("mixed", rel, f"{other} string on a {lang} page, {where}: {flat(text)[:80]}"))
            if lang == "cs" and where == "text" and re.search(r"(?<![\w&;])[vkszouaiVKSZOUAI] (?=\S)", text) and re.search(r"[ěščřžýáíéůúťďň]", text):
                out.append(("bind", rel, f"loose one-letter word: {flat(text)[:80]}"))
    return out, len(pages)


def selftest(site, C, private):
    """one page per language with one fault of every kind; each has to be reported, and nothing before planting"""
    src = {"en": site / "work/agent-eval-harness/index.html", "cs": site / "cs/work/agent-eval-harness/index.html"}
    secret = ["zzsecretword"]
    ui = json.loads((ROOT / "content/site.json").read_text(encoding="utf-8"))["ui"]
    H, end = "</h1>", "</main>"
    plant = [("dash", "en", H, " \u2014 x" + H), ("banned", "en", end, "<p>A seamless flow</p>" + end), ("banned", "cs", end, "<p>zzsecretword</p>" + end),
             ("number", "en", end, "<p>98765 users</p>" + end), ("number", "cs", end, '<img alt="98765 lidí" src="x">' + end), ("number", "cs", "</head>", '<meta property="og:description" content="98765 lidí"></head>'),
             ("number", "en", '"position":1', '"alternateName":"98765 users","position":1'), ("number", "cs", end, "<p>4.8 z 5</p>" + end), ("lang", "cs", '<html lang="cs"', '<html lang="en"'),
             ("mixed", "cs", end, f"<p>{ui['c_built']['en']}</p>" + end), ("mixed", "cs", end, f'<a aria-label="{ui["c_result"]["en"]}"></a>' + end), ("bind", "cs", end, "<p>Práce v týmu</p>" + end),
             ("sign", "en", end, "<p>Read it →</p>" + end), ("sign", "cs", end, "<p>jedna · dvě</p>" + end), ("link", "en", end, '<a href="/llms.txt">x</a>' + end), ("number", "en", end, '<b data-bad="98765 users"></b>' + end)]
    bad = 0
    ru = '<html lang="ru"'
    for kind, lang, a, b in [("clean", "en", "", ""), ("clean", "cs", "", ""), ("clean", "ru", "", ""), ("lang", "ru", ru, '<html lang="en"'), ("dash", "ru", H, " \u2014 x" + H), ("banned", "ru", end, "<p>zzsecretword</p>" + end)] + plant:
        html = src["en" if lang == "ru" else lang].read_text(encoding="utf-8")
        if lang == "ru":
            html = html.replace('<html lang="en"', ru, 1).replace(end, "<p>98765</p>" + end, 1)
        assert a in html, f"{kind}: no place to plant {a}"
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / {"cs": "cs/work/x", "en": "work/x", "ru": "subtitle-translator/ru"}[lang] / "index.html"
            f.parent.mkdir(parents=True)
            f.write_text(html.replace(a, b, 1) if a else html, encoding="utf-8")
            got = [k for k, _, _ in check(pathlib.Path(d), C, private + secret)[0]]
        ok = got == [] if kind == "clean" else got == [kind]
        bad += not ok
        print(f"  {'found' if ok and kind != 'clean' else 'ok' if ok else 'MISSED'}  {kind:<7} {lang}  {flat(b)[:60]}" + ("" if ok else f"  got {got}"))
    print(f"SELFTEST {'OK' if not bad else 'FAILED'} {len(plant) + 6 - bad}/{len(plant) + 6}")
    return bad


def main():
    C, private = Content(), private_words()
    if "--selftest" in sys.argv:
        if not (SITE / "work/agent-eval-harness/index.html").is_file():
            sys.exit(f"SELFTEST needs a build folder with pages, none in {SITE}: check_text.py <folder> --selftest")
        sys.exit(1 if selftest(SITE, C, private) else 0)
    out, n = check(SITE, C, private)
    for kind, rel, msg in out:
        print(f"  {kind:<7} {rel}  {msg}")
    print(f"checked {n} pages")
    if not n:
        print("TEXT PROBLEMS no pages found")
        sys.exit(1)
    if out:
        print("TEXT PROBLEMS", len(out))
        sys.exit(1)
    print("TEXT OK")


if __name__ == "__main__":
    main()
