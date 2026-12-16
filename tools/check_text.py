#!/usr/bin/env python3
"""check_text.py [site-dir]: scan every generated HTML page (visible text + alt + aria-label + title + meta content
+ JSON-LD) for U+2013/U+2014, banned words, and numbers that are not in content.json
(EN strings for EN pages, CS strings / value_cs for CS pages). Allowed extras, derived from content.json:
filter counts, list ordinals 1..13 (01, 02...), 404. Last line TEXT OK n pages / TEXT PROBLEMS n. Exit 1 on problems."""
import json
import os
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "site"
C = json.loads((ROOT / "content" / "content.json").read_text(encoding="utf-8"))

BANNED = ["react", "postgresql", "n8n", "zapier", "langchain", "fastapi", "prague", "praha", "brno", "ostrava",
          "plzeň", "pilsen", "kyiv", "kyjev", "amsterdam", "bohemia", "moravia", "passionate", "innovative", "delve",
          "seamless", "cutting-edge", "unlock", "empower"]
# public part of the list; words that must stay off the site but must not be named in this public repo
# come from a local file outside the repo: PORTFOLIO_PRIVATE_WORDS=<file>, one word or phrase per line
_PF = os.environ.get("PORTFOLIO_PRIVATE_WORDS", "")
PRIVATE = [l.strip().lower() for l in open(_PF, encoding="utf-8") if l.strip() and not l.startswith("#")] if _PF else []
print(f"private words: {len(PRIVATE)}" + ("" if _PF else " (PORTFOLIO_PRIVATE_WORDS not set)"))
BANNED = BANNED + PRIVATE


def norm_num(s):
    s = re.sub(r"(\d)[  ](\d{3})\b", r"\1\2", s)
    return s


def tokens(s):
    return {t.lstrip("0") or "0" for t in re.findall(r"\d+(?:[.,]\d+)*", norm_num(s))}


def collect(obj, lang, out, key=None):
    if isinstance(obj, dict):
        if set(obj.keys()) == {"en", "cs"}:
            out |= tokens(str(obj[lang]))
            return
        for k, v in obj.items():
            if lang == "en" and k == "value_cs":
                continue
            if lang == "cs" and k == "value" and "value_cs" in obj:
                continue
            collect(v, lang, out, k)
    elif isinstance(obj, list):
        for v in obj:
            collect(v, lang, out, key)
    elif isinstance(obj, str):
        out |= tokens(obj)


ALLOWED = {}
for lang in ["en", "cs"]:
    s = set()
    collect(C, lang, s)
    s |= {str(i) for i in range(1, 14)} | {"404"}
    for f in C["filters"]:
        n = len(C["projects"]) if f["id"] == "all" else sum(f["id"] in p["tags"] for p in C["projects"])
        s.add(str(n))
    ALLOWED[lang] = s


class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.skip, self.ld = [], 0, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("style", "script"):
            if tag == "script" and a.get("type") == "application/ld+json":
                self.ld = True
            else:
                self.skip += 1
        for k in ("alt", "aria-label", "title", "data-label", "data-done", "data-play", "data-pause", "data-on",
                  "data-off", "data-one", "data-few", "data-many"):
            if a.get(k):
                self.parts.append(a[k])
        if tag == "meta" and a.get("content") and a.get("name") not in ("google-site-verification", "theme-color", "viewport", "robots") \
                and a.get("property") not in ("og:image:width", "og:image:height"):
            self.parts.append(a["content"])

    def handle_endtag(self, tag):
        if tag in ("style", "script"):
            if self.ld:
                self.ld = False
            elif self.skip:
                self.skip -= 1

    def handle_data(self, d):
        if self.skip:
            return
        if self.ld:
            try:
                def walk(o):
                    if isinstance(o, dict):
                        for k, v in o.items():
                            if k not in ("@context", "@id", "url", "item", "sameAs", "email"):
                                walk(v)
                    elif isinstance(o, list):
                        for v in o:
                            walk(v)
                    elif isinstance(o, str):
                        self.parts.append(o)
                walk(json.loads(d))
            except Exception:
                self.parts.append(d)
            return
        self.parts.append(d)


problems, n = [], 0
for f in sorted(SITE.rglob("*.html")):
    rel = "/" + str(f.relative_to(SITE))
    if rel.startswith("/subtitle-translator/"):
        continue  # kept unchanged by the brief
    n += 1
    html = f.read_text(encoding="utf-8")
    lang = "cs" if rel.startswith("/cs/") else "en"
    p = P()
    p.feed(html)
    text = "\n".join(p.parts)
    if re.search("[–—]", html):
        problems.append(f"{rel}: en/em dash")
    low = text.lower()
    for w in BANNED:
        if re.search(r"(?<![a-z0-9])" + re.escape(w) + r"(?![a-z0-9])", low):
            problems.append(f"{rel}: banned word '{w}'")
    allowed = ALLOWED[lang] | (ALLOWED["en"] if rel == "/404.html" else set()) | (ALLOWED["cs"] if rel == "/404.html" else set())
    bad = sorted(t for t in tokens(text) if t not in allowed)
    if bad:
        problems.append(f"{rel}: numbers not in content.json ({lang}): {bad[:10]}")
for pr in problems:
    print(pr)
if problems:
    print(f"TEXT PROBLEMS {len(problems)}")
    sys.exit(1)
print(f"TEXT OK {n} pages")
