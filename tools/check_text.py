"""check_text.py [site-dir]: text gate over every generated HTML page.

Reads visible text, alt, aria-label, title, placeholder, text meta content and JSON-LD strings, and reports:
  - U+2013 / U+2014 anywhere in the file
  - banned words (places, employers, products and tools that must not appear, AI-writing tells)
  - every number that is not in content.json for that page's language (EN strings + value on EN pages,
    CS strings + value_cs on CS pages; language-neutral strings count for both)
Derived counters (section numbers like /01, row numbers, chip counts) are skipped by class.
Last line: TEXT OK or TEXT PROBLEMS n. Exit 1 on problems."""
import json, os, pathlib, re, sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "site"
C = json.loads((ROOT / "content/content.json").read_text())
NUM = re.compile(r"\d+(?:[.,  ]\d+)*")
BANNED = ["react", "postgresql", "postgres", "n8n", "zapier", "langchain", "fastapi", "delve", "robust", "seamless",
          "unlock", "empower", "cutting-edge", "passionate", "innovative", "kyiv", "kyjev", "kiev", "brno", "praha",
          "prague", "ostrava", "plzeň", "olomouc"]
# public part of the list; words that must stay off the site but must not be named in this public repo
# come from a local file outside the repo: PORTFOLIO_PRIVATE_WORDS=<file>, one word or phrase per line
_PF = os.environ.get("PORTFOLIO_PRIVATE_WORDS", "")
PRIVATE = [l.strip().lower() for l in open(_PF, encoding="utf-8") if l.strip() and not l.startswith("#")] if _PF else []
print(f"private words: {len(PRIVATE)}" + ("" if _PF else " (PORTFOLIO_PRIVATE_WORDS not set)"))
BANNED = BANNED + PRIVATE
SKIP_CLASSES = {"chip-c", "idx-total", "row-n", "label-n", "ri-n", "node-n", "tf-n", "dec-n", "crumb-i", "chap-k",
                "rule-n", "pstep-n", "clock"}
TEXT_ATTRS = ("alt", "aria-label", "title", "placeholder", "data-on", "data-off", "data-play", "data-pause",
              "data-done", "data-close", "data-one", "data-few", "data-many")
TEXT_META = {"description", "og:title", "og:description", "twitter:title", "twitter:description"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


def nums_of(s):
    return {re.sub(r"[  ]", " ", n) for n in NUM.findall(s)}


def allowed(lang):
    out = set()
    def walk(o, key=None):
        if isinstance(o, dict):
            if set(o) >= {"en", "cs"} and all(isinstance(v, str) for v in o.values()):
                out.update(nums_of(o[lang]))
                return
            for k, v in o.items():
                if k == "value_cs" and lang == "en":
                    continue
                if k == "value" and lang == "cs" and "value_cs" in o:
                    continue
                walk(v, k)
        elif isinstance(o, list):
            for v in o:
                walk(v, key)
        elif isinstance(o, str) and not o.startswith(("http", "assets/", "media/")):
            out.update(nums_of(o))
    walk(C)
    return out


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.chunks, self.ld = [], [], []
        self.in_ld = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = set((a.get("class") or "").split())
        skip = bool(cls & SKIP_CLASSES) or tag in ("style",) or (tag == "script" and a.get("type") != "application/ld+json")
        self.in_ld = tag == "script" and a.get("type") == "application/ld+json"
        parent_skip = self.stack[-1] if self.stack else False
        if tag not in VOID:
            self.stack.append(skip or parent_skip)
        for k in TEXT_ATTRS:
            if a.get(k):
                self.chunks.append((a[k], f"@{k}"))
        if tag == "meta" and (a.get("name") in TEXT_META or a.get("property") in TEXT_META) and a.get("content"):
            self.chunks.append((a["content"], "meta"))

    def handle_endtag(self, tag):
        if tag not in VOID and self.stack:
            self.stack.pop()
        self.in_ld = False

    def handle_data(self, data):
        if self.in_ld:
            self.ld.append(data)
            return
        if self.stack and self.stack[-1]:
            return
        if data.strip():
            self.chunks.append((data, "text"))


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


ALLOW = {"en": allowed("en"), "cs": allowed("cs")}
problems = []
pages = sorted(SITE.rglob("*.html"))
pages = [p for p in pages if "subtitle-translator/uninstall" not in str(p)]
for f in pages:
    raw = f.read_text()
    rel = "/" + str(f.relative_to(SITE))
    lang = re.search(r'<html lang="(\w+)"', raw).group(1)
    for i, line in enumerate(raw.splitlines(), 1):
        if "–" in line or "—" in line:
            problems.append(f"{rel}:{i} dash U+2013/U+2014")
    p = P()
    p.feed(raw)
    chunks = list(p.chunks)
    for block in p.ld:
        for s in ld_strings(json.loads(block)):
            chunks.append((s, "ld"))
    for text, where in chunks:
        low = text.lower()
        for w in BANNED:
            if re.search(r"(?<![\w-])" + re.escape(w) + r"(?![\w])", low):
                problems.append(f"{rel} banned '{w}' in {where}: {text.strip()[:80]}")
        for n in nums_of(text):
            if n in ALLOW[lang]:
                continue
            if rel == "/404.html" and n == "404":
                continue
            problems.append(f"{rel} number '{n}' not in content ({lang}) in {where}: {text.strip()[:80]}")
for x in problems:
    print(" ", x)
print(f"checked {len(pages)} pages")
if problems:
    print("TEXT PROBLEMS", len(problems))
    sys.exit(1)
print("TEXT OK")
