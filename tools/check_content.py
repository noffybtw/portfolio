"""check_content.py [slug ...] [--selftest]: gate over content/site.json, content/ui-*.json, content/legal.json and content/projects/*.json (shape: content/SCHEMA.md).

Checks: keys and types, both languages filled, length limits, the same numbers in English and Czech, every number present in
the project's sources, no long dashes, no middle dots, no arrows,
the parts of the home page (menu, three projects in full, short list, filters, contact form) fit together, no interface text is unused, banned words, links on the allowed hosts, media files present, slugs known.
Sources come from outside this public repo: PORTFOLIO_SOURCES=<dir> with <repo>.README.md / <repo>.RESULTS.md and cv.txt.
Private words come from PORTFOLIO_PRIVATE_WORDS=<file>, one per line; only their count is printed.
Last line CONTENT OK or CONTENT PROBLEMS n; exit 1 on problems. --selftest plants one fault of each kind and must find all."""
import copy, json, os, pathlib, re, sys
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = pathlib.Path(os.environ.get("PORTFOLIO_SOURCES", "/nonexistent"))
_pf = os.environ.get("PORTFOLIO_PRIVATE_WORDS") or sys.exit("check_content.py: set PORTFOLIO_PRIVATE_WORDS to the list of private words, or to /dev/null to go on without one")
PRIVATE = [l.strip().lower() for l in open(_pf, encoding="utf-8") if l.strip() and not l.startswith("#")]
AI = r"delve|robust|seamless\w*|leverag\w+|cutting-edge|empower\w*|unlock\w*|passionate|innovative|showcas\w+|pivotal|crucial|boasts?|testament|streamlin\w+|elevat\w+|game.chang\w+|comprehensive|state-of-the-art|not just|not only|additionally|ensuring|enhanc\w+|highlight\w*|foster\w*|meticulous\w*|bezproblémov\w+|revoluční|klíčov\w+ roli|nejen .{3,40} ale i"
LIMIT = {"name": 32, "kind": 48, "one": 150, "task": 240, "built": 460, "result": 280}
STATES, GROUPS = {"live", "store", "repo", "demo", "daily", "personal", "paused", "community"}, {"agents", "quality", "automation", "products"}
LEADS = {"numbers", "media", "why", "proof"}
PROOFS = {"roles": ["cap"], "canvas": ["cap", "nodes", "edges"], "page": ["cap", "doc", "file", "head", "text", "cols", "rows", "row", "q", "a", "cites", "check"], "runs": ["cap", "file", "change", "runs"]}
KINDS = {"code", "results", "store", "live", "article", "ref"}
HOSTS = {"github.com", "chromewebstore.google.com", "habr.com", "clientelo-etf.vercel.app", "verify.skilljar.com", "polyglotscout.com"}
# which source files prove a project's numbers (default: the repo with the slug's name)
REPOS = {"nick": ["durable-agent-jobs", "openclaw-guardrail-plugins"], "documents-agent": ["docs-agent-demo"], "subtitle-translator": ["subtitle-translator-extension"], "etf-landing": ["clientelo-etf"], "lying-tests": ["lying-tests-mutation-check"]}
NUM = re.compile(r"(?<![\w.])\d+(?:[ \u00a0,.]\d{3})*(?:[.,]\d+)?")


def norm(s):
    s = re.sub(r"[ \u00a0]", "", s)
    if re.fullmatch(r"\d{1,3}(,\d{3})+", s):
        s = s.replace(",", "")
    return s.replace(",", ".")


def nums(s):
    return sorted(norm(x) for x in NUM.findall(s))


def pairs(o, path=""):
    if isinstance(o, dict):
        if set(o) == {"en", "cs"}:
            yield path, o
            return
        for k, v in o.items():
            yield from pairs(v, f"{path}.{k}" if path else k)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from pairs(v, f"{path}[{i}]")


def strings(o, path=""):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from strings(v, f"{path}.{k}" if path else k)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from strings(v, f"{path}[{i}]")
    elif isinstance(o, str):
        yield path, o


def source_numbers(slug):
    t = ""
    for r in REPOS.get(slug, [slug]):
        for f in (f"{r}.README.md", f"{r}.RESULTS.md"):
            if (SRC / f).exists():
                t += (SRC / f).read_text(encoding="utf-8") + "\n"
    if (SRC / "cv.txt").exists():
        t += (SRC / "cv.txt").read_text(encoding="utf-8")
    found = {norm(x) for x in re.findall(r"\d+(?:[ \u00a0,.]\d{3})*(?:[.,]\d+)?", t)} | {norm(x) for x in re.findall(r"\d+(?:\.\d+)?", t)}
    for x in list(found):  # 0.9483 in a table may be shown as 94.8 % or 95 %
        try:
            v = float(x)
        except ValueError:
            continue
        if 0 < v <= 1:
            found |= {f"{v * 100:.1f}", f"{v * 100:.0f}", f"{v * 100:.2f}"}
        found |= {f"{v:.1f}", f"{v:.2f}", f"{v:.0f}"}
    return found, bool(t)


def too_long(out, where, o, n):
    for l in ("en", "cs"):
        if isinstance(o, dict) and len(o[l]) > n:
            out.append(f"{where} {l} is {len(o[l])} characters, limit {n}: {o[l][:50]}...")
        elif isinstance(o, str) and len(o) > n:
            out.append(f"{where} is {len(o)} characters, limit {n}: {o[:50]}...")
            break


def common(name, d, out):
    for path, p in pairs(d):
        if not all(isinstance(p[l], str) and p[l].strip() for l in ("en", "cs")):
            out.append(f"{name} {path}: a language is empty")
            continue
        if nums(p["en"]) != nums(p["cs"]):
            out.append(f"{name} {path}: numbers differ, en {nums(p['en'])} cs {nums(p['cs'])}")
    for path, s in strings(d):
        if "\u2013" in s or "\u2014" in s:
            out.append(f"{name} {path}: long dash")
        if re.search(r"[\u00b7\u2022\u2190-\u21ff\u27a1]", s) and ".panel." not in f".{path}" and not path.startswith("identity.role."):      # the role is three jobs, tools/og.py takes them apart at the dots
            out.append(f"{name} {path}: middle dot or arrow")
        if s.startswith("http") or path.endswith((".src", ".poster", ".url")):
            if s.startswith("http") and urlparse(s).hostname not in HOSTS and name != "site.json":
                out.append(f"{name} {path}: host {urlparse(s).hostname} is not on the list")
            continue
        m = re.search(rf"\b(?:{AI})\b", s, re.I)
        if m:
            out.append(f"{name} {path}: AI-writing word '{m.group(0)}'")
        for i, w in enumerate(PRIVATE):
            if re.search(r"(?<![\w-])" + re.escape(w) + r"(?![\w])", s.lower()):
                out.append(f"{name} {path}: private word no. {i + 1}")


def page(site, uis, projects, out):
    """site.json against the page it makes: the menu, the three projects in full, the list, the form, the interface texts"""
    tpl = {f.name: f.read_text(encoding="utf-8") for f in (ROOT / "tools/templates").glob("*.html")}
    ids = set(re.findall(r'<section[^>]* id="([\w-]+)"', "".join(tpl.values())))
    for n in site["nav"]:
        if n["id"] not in ids: out.append(f"nav: no section #{n['id']} on the home page")
        too_long(out, "nav", n["t"], 14)
    if len(site["nav"]) != 4: out.append(f"nav has {len(site['nav'])} links, the header is made for 4")
    full, first = [x["slug"] for x in site["work"]["items"]], site["list"]["first"]
    for where, slugs in (("work.items", full), ("list.first", first), ("fix.rows", [x["slug"] for x in site["fix"]["rows"]]), ("numbers", [n["slug"] for n in site["numbers"] if n.get("slug")])):
        for s in slugs:
            if s not in projects: out.append(f"site.json {where}: {s} has no file")
        if where != "numbers" and len(set(slugs)) != len(slugs): out.append(f"site.json {where}: a project is there twice")
    if len(full) != 5: out.append(f"work.items has {len(full)} projects, the page is made for 5")
    if set(full) & set(first): out.append(f"list.first repeats a project shown in full: {sorted(set(full) & set(first))}")
    filters = [f["id"] for f in site["list"]["filters"]]
    if filters[:1] != ["all"] or set(filters[1:]) != GROUPS: out.append(f"list.filters are {filters}")
    for g in GROUPS:
        if not any(p.get("group") == g and s not in full for s, p in projects.items()): out.append(f"filter {g} would show nothing")
    if set(site["people"]) != {"title", "there", "items"} or len(site["people"]["items"]) > 3: out.append("people: a title, the heading over what he does there and at most three quotes")
    for x in site["people"]["items"]:
        if set(x) - {"work", "face"} != {"q", "who", "role", "from"} or "work" in x and set(x["work"]) != {"x", "slug", "l"}: out.append(f"people: keys {sorted(x)}"); continue
        if "face" in x and not (ROOT / "site" / x["face"]).is_file(): out.append(f"people: no picture {x['face']}")
        if "work" in x:
            too_long(out, "people work", x["work"]["x"], 170); too_long(out, "people link", x["work"]["l"], 34)
            if x["work"]["slug"] not in projects: out.append(f"people: no project {x['work']['slug']}")
        for k, n in (("q", 180), ("who", 40), ("role", 60), ("from", 40)): too_long(out, f"people {k}", x[k], n)
    C = site["contact"]
    for k, mark in (("sent", "{name}"), ("failed", "{email}")):
        for l in ("en", "cs"):
            if C[k][l].count(mark) != 1: out.append(f"contact.{k} {l}: {mark} has to be there once")
    for k in ("bad_name", "bad_email", "bad_message"): too_long(out, f"contact.{k}", C[k], 60)
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.\w+", site["identity"]["email"]): out.append("identity.email is not an address")
    code = "".join(tpl.values()) + (ROOT / "tools/build.py").read_text(encoding="utf-8")
    seen = {}
    for name, d in [("site.json ui", site["ui"]), *uis.items()]:
        for k in d:
            if k in seen: out.append(f"{name}.{k} is also in {seen[k]}")
            seen[k] = name
            if not re.search(rf"\b{k}\b", code) and not re.search(rf"\b{k.split('_')[0]}_[\"'] ?[~+]", code): out.append(f"{name}.{k}: no template uses it")


def panel(slug, p, out, d):
    kind, w = p.get("type"), f"{slug} panel"
    def need(*keys):
        miss = [k for k in keys if k not in p]
        if miss:
            out.append(f"{w}: {kind} needs {miss}")
        return not miss
    def count(key, a, b):
        if not a <= len(p[key]) <= b:
            out.append(f"{w}: {key} has {len(p[key])}, allowed {a}-{b}")
    if kind == "terminal" and need("title", "lines"):
        count("lines", 4, 9)
        for x in p["lines"]:
            if x.get("k") not in {"cmd", "out", "ok", "bad", "dim"}: out.append(f"{w}: line kind {x.get('k')}")
            too_long(out, w + " line", x["s"], 62)
    elif kind == "chat" and need("title", "items"):
        count("items", 3, 5)
        for x in p["items"]:
            if x.get("who") not in {"user", "bot", "person", "note"}: out.append(f"{w}: who {x.get('who')}")
            too_long(out, w + " item", x["s"], 120)
    elif kind == "checks" and need("title", "cols", "rows", "verdict"):
        count("rows", 4, 7); count("cols", 1, 2)
        for x in p["rows"]:
            too_long(out, w + " row", x["s"], 40)
            if len(x["r"]) != len(p["cols"]) or not set(x["r"]) <= {"ok", "bad", "skip"}: out.append(f"{w}: row results {x['r']}")
        too_long(out, w + " verdict", p["verdict"]["s"], 70)
    elif kind == "bars" and need("title", "unit", "rows", "note"):
        count("rows", 3, 6); too_long(out, w + " note", p["note"], 110)
        for x in p["rows"]:
            too_long(out, w + " row", x["s"], 30)
            if not isinstance(x["v"], (int, float)): out.append(f"{w}: value {x['v']!r} is not a number")
    elif kind == "route" and need("title", "in", "rule", "out", "map"):
        count("in", 3, 4); count("out", 2, 4)
        if len(p["map"]) != len(p["in"]) or max(p["map"]) >= len(p["out"]): out.append(f"{w}: map {p['map']} does not fit")
        for x in p["in"]: too_long(out, w + " in", x, 44)
        for x in p["out"]: too_long(out, w + " out", x["s"], 30); too_long(out, w + " out note", x["n"], 44)
        too_long(out, w + " rule", p["rule"], 40)
    elif kind == "sheet" and need("title", "cols", "rows"):
        count("cols", 3, 4); count("rows", 3, 5)
        for r in p["rows"]:
            if len(r) != len(p["cols"]): out.append(f"{w}: a row has {len(r)} cells for {len(p['cols'])} columns")
            for c in r: too_long(out, w + " cell", c, 24)
        for c in p["cols"]: too_long(out, w + " column", c, 16)
    elif kind == "doc" and need("title", "ask", "fields", "stamp"):
        count("fields", 4, 6); too_long(out, w + " ask", p["ask"], 120); too_long(out, w + " stamp", p["stamp"], 30)
        for x in p["fields"]: too_long(out, w + " label", x["l"], 24); too_long(out, w + " value", x["v"], 36)
    elif kind == "diff" and need("title", "before", "after", "note"):
        count("before", 1, 7); count("after", 1, 7); too_long(out, w + " note", p["note"], 90)
        for x in p["before"] + p["after"]: too_long(out, w + " code", x, 52)
    elif kind == "media":
        if not d["media"]: out.append(f"{w}: media panel without media")
    elif kind in {"subtitle", "video", "agents"}:
        pass
    elif kind not in {"terminal", "chat", "checks", "bars", "route", "sheet", "doc", "diff"}:
        out.append(f"{w}: unknown type {kind}")


def proof(slug, p, out):
    w, kind = f"{slug} proof", p.get("type")
    miss = [k for k in PROOFS.get(kind, ["a known type"]) if k not in p]
    if miss:
        out.append(f"{w}: {kind} needs {miss}")
        return
    too_long(out, w + " caption", p["cap"], 130)
    if kind == "canvas":
        if not 4 <= len(p["nodes"]) <= 16 or any(not 0 <= i < len(p["nodes"]) for e in p["edges"] for i in e[:2]): out.append(f"{w}: nodes and edges do not fit")
        for x in p["nodes"]: too_long(out, w + " node", x["s"], 30)
    elif kind == "page" and (not 0 <= p["row"] < len(p["rows"]) or any(len(r) != len(p["cols"]) for r in p["rows"])): out.append(f"{w}: the table does not fit")
    elif kind == "runs":
        if len(p["runs"]) != 2: out.append(f"{w}: two runs are needed")
        for r in p["runs"]:
            if r["k"] not in {"ok", "bad"} or any(k not in {"out", "ok", "bad", "dim"} for k, _ in r["lines"]): out.append(f"{w}: run kinds")
            for _, x in r["lines"]: too_long(out, w + " line", x, 62)


def project(fname, d, out):
    keys = {"slug", "order", "chapter", "group", "state", "year", "name", "kind", "one", "task", "built", "result", "flow", "numbers", "why", "limits", "stack", "links", "panel", "media"}
    if set(d) - {"badge", "related", "lead", "proof", "voices", "voices_url", "voices_note", "film"} != keys:
        out.append(f"{fname}: keys missing {sorted(keys - set(d))}, extra {sorted(set(d) - keys - {'badge', 'related', 'lead', 'proof', 'voices', 'voices_url', 'voices_note', 'film'})}")
        return
    s = d["slug"]
    if fname != s: out.append(f"{fname}: slug is {s}")
    if d["state"] not in STATES: out.append(f"{s}: state {d['state']}")
    if d["group"] not in GROUPS: out.append(f"{s}: group {d['group']}")
    if (d["order"] <= 5) != d["chapter"]: out.append(f"{s}: order {d['order']} and chapter {d['chapter']} disagree")
    for k, n in LIMIT.items(): too_long(out, f"{s} {k}", d[k], n)
    for l in ("en", "cs"):
        if len(d["one"][l]) < 60: out.append(f"{s} one {l}: {len(d['one'][l])} characters, at least 60")
    for key, a, b in (("flow", 3, 6), ("numbers", 0, 4), ("why", 2, 3), ("limits", 1, 3), ("stack", 1, 8), ("media", 0, 4)):
        if not a <= len(d[key]) <= b: out.append(f"{s}: {key} has {len(d[key])}, allowed {a}-{b}")
    for x in d["flow"]:
        too_long(out, f"{s} flow title", x["t"], 26); too_long(out, f"{s} flow note", x["n"], 72)
        if bool(x.get("ai")) != ("m" in x): out.append(f"{s}: flow step {x['t']['en']}: ai and m go together")
        if "m" in x: too_long(out, f"{s} flow m", x["m"], 40)
    for x in d["numbers"]: too_long(out, f"{s} number label", x["l"], 64)
    for x in d["why"]: too_long(out, f"{s} why title", x["t"], 52); too_long(out, f"{s} why text", x["x"], 170)
    for x in d.get("voices", []): too_long(out, f"{s} voice", x["q"], 240); too_long(out, f"{s} answer to a voice", x.get("re", x["date"]), 70)
    if len({k in d for k in ("voices", "voices_url", "voices_note")}) > 1: out.append(f"{s}: voices, voices_url and voices_note go together")
    if "film" in d:
        f = d["film"]; ats = [m["at"] for m in f["marks"]]
        for k, n in (("title", 44), ("text", 200), ("note", 130), ("alt", 200)): too_long(out, f"{s} film {k}", f[k], n)
        for m in f["marks"]: too_long(out, f"{s} film moment", m["x"], 48)
        if not 2 <= len(ats) <= 4 or ats != sorted(set(ats)) or ats[-1] >= f["sec"]: out.append(f"{s}: film moments at {ats} of {f['sec']} s")
        if "pdf" in f:
            too_long(out, f"{s} film pdf", f["pdf"]["l"], 40)
            if not (ROOT / "site" / f["pdf"]["src"]).is_file(): out.append(f"{s}: no file {f['pdf']['src']}")
        for x in ("webm", "mp4", "webp"):
            if not (ROOT / "site" / f"{f['src']}.{x}").is_file(): out.append(f"{s}: no file {f['src']}.{x}")
    for x in d["limits"]: too_long(out, f"{s} limit", x, 170)
    for x in d["links"]:
        if x["kind"] not in KINDS: out.append(f"{s}: link kind {x['kind']}")
        too_long(out, f"{s} link", x["l"], 34)
    for m in d["media"]:
        for k in ("src", "poster"):
            if m.get(k) and not (ROOT / "site" / m[k]).is_file(): out.append(f"{s}: no file {m[k]}")
        too_long(out, f"{s} caption", m["cap"], 90)
    panel(s, d["panel"], out, d)
    for k in ("film", "poster"):
        if d["panel"].get(k) and not (ROOT / "site" / d["panel"][k]).is_file(): out.append(f"{s}: no panel file {d['panel'][k]}")
    if d.get("lead") and (d["lead"] not in LEADS or not d.get(d["lead"])): out.append(f"{s}: lead is {d['lead']}, but there is nothing to lead with")
    if "proof" in d: proof(s, d["proof"], out)
    have, known = source_numbers(s)
    if known:
        for path, p in list(pairs(d)):
            if path.startswith(("voices", "film")): continue          # reviews and their dates stand in the store, what happens in a recording is seen in it
            for n in nums(p["en"]):
                if n not in have and not re.fullmatch(r"[0-9]", n): out.append(f"{s} {path}: number {n} is not in the sources")
        for x in d["numbers"]:
            for n in nums(x["v"]):
                ms = x["v"].endswith(" s") and any(k.isdigit() and round(int(k) / 1000, 1) == float(n) for k in have)       # 4.1 s here, 4100 ms in the report
                if n not in have and not ms: out.append(f"{s}: number {n} in '{x['v']}' is not in the sources")


def run(only=None, site=None, projects=None, uis=None):
    out = []
    site = site or json.loads((ROOT / "content/site.json").read_text(encoding="utf-8"))
    uis = uis or {f.name: json.loads(f.read_text(encoding="utf-8")) for f in sorted((ROOT / "content").glob("ui-*.json"))}
    if projects is None:
        projects = {}
        for f in sorted((ROOT / "content/projects").glob("*.json")):
            try:
                projects[f.stem] = json.loads(f.read_text(encoding="utf-8"))
            except ValueError as e:
                out.append(f"{f.name}: {e}")
    if not only:
        common("site.json", site, out)
        orders = sorted(p.get("order", 0) for p in projects.values())
        if orders != list(range(1, len(orders) + 1)): out.append(f"orders are {orders}")
        for s, p in projects.items():
            for r in p.get("related", []):
                if r not in projects or r == s: out.append(f"{s}: related project {r} has no file")
        for n, d in uis.items(): common(n, d, out)
        common("legal.json", json.loads((ROOT / "content/legal.json").read_text(encoding="utf-8")), out)
        common("pages.json", json.loads((ROOT / "content/pages.json").read_text(encoding="utf-8")), out)
        page(site, uis, projects, out)
        seen = {}
        for s, p in projects.items():
            for l in ("en", "cs"):
                t = p.get("one", {}).get(l, "")
                if t in seen: out.append(f"{s}: the sentence of {seen[t]} again")
                seen[t] = s
    for s, p in projects.items():
        if only and s not in only: continue
        common(s, p, out)
        project(s, p, out)
    return out, projects


def selftest():
    _, ps = run()
    base = ps["agent-eval-harness"]
    ok = [x for x in run(only=["agent-eval-harness"])[0]]
    faults = {"long dash": lambda d: d["one"].update(en=d["one"]["en"][:-1] + " \u2014 yes."), "numbers differ": lambda d: d["result"].update(cs=d["result"]["cs"].replace("18", "19")), "not in the sources": lambda d: d["numbers"][0].update(v="77/20", v_cs="77/20"),
              "limit": lambda d: d["kind"].update(en="x" * 60), "AI-writing": lambda d: d["task"].update(en="A robust task."), "language is empty": lambda d: d["name"].update(cs=""), "host": lambda d: d["links"][0].update(url="https://example.com/a"),
              "allowed": lambda d: d["flow"].clear(), "row results": lambda d: d["panel"]["rows"][0].update(r=["ok"]), "keys missing": lambda d: d.pop("why"), "no file": lambda d: d["media"].append({"src": "assets/none.webp", "w": 1, "h": 1, "alt": {"en": "a", "cs": "a"}, "cap": {"en": "a", "cs": "a"}})}
    faults |= {"panel file": lambda d: d["panel"].update(film="media/none.mp4"), "lead": lambda d: d.update(lead="logo"), "proof": lambda d: d.update(proof={"type": "chart"}), "together": lambda d: next(x for x in d["flow"] if x.get("ai")).pop("m"),
               "film moments": lambda d: d.update(film={"src": "media/none", "w": 1, "h": 1, "sec": 5, "marks": [{"at": 4, "x": {"en": "a", "cs": "a"}}, {"at": 9, "x": {"en": "b", "cs": "b"}}], **{k: {"en": "a", "cs": "a"} for k in ("title", "text", "note", "alt")}})}
    if PRIVATE: faults["private word"] = lambda d: d["task"].update(en="about " + PRIVATE[0] + " here")
    missed = []
    for want, plant in faults.items():
        d = copy.deepcopy(base); plant(d); out = []
        common("t", d, out); project("agent-eval-harness", d, out)
        if not any(want in x for x in out): missed.append(want)
    site, uis = json.loads((ROOT / "content/site.json").read_text(encoding="utf-8")), {"ui-x.json": {"c_task": {"en": "a", "cs": "a"}, "zz_none": {"en": "a", "cs": "a"}}}
    whole = {"no section": lambda s: s["nav"][0].update(id="none"), "has no file": lambda s: s["work"]["items"][0].update(slug="none"), "shown in full": lambda s: s["list"]["first"].append(s["work"]["items"][0]["slug"]), "is there twice": lambda s: s["list"]["first"].append(s["list"]["first"][0]),
             "list.filters": lambda s: s["list"]["filters"].pop(), "{name} has": lambda s: s["contact"]["sent"].update(en="Thank you."), "{email} has": lambda s: s["contact"]["failed"].update(cs="Nic."), "made for 4": lambda s: s["nav"].pop(), "made for 5": lambda s: s["work"]["items"].pop(),
             "people: keys": lambda s: s["people"]["items"].append({"q": {"en": "a", "cs": "a"}}), "middle dot": lambda s: s["identity"]["status"].update(en="a \u00b7 b"), "no template uses": lambda s: None, "is also in": lambda s: None}
    for want, plant in whole.items():
        d = copy.deepcopy(site); plant(d); out = []
        common("site.json", d, out); page(d, uis, ps, out)
        if not any(want in x for x in out): missed.append(want)
    faults |= whole
    print(f"selftest: example clean {'yes' if not ok else ok[:3]}, faults found {len(faults) - len(missed)}/{len(faults)}{' MISSED ' + str(missed) if missed else ''}")
    sys.exit(1 if missed or ok else 0)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    print(f"private words {len(PRIVATE)}, sources {'yes' if SRC.exists() else 'NOT SET'}")
    if "--selftest" in sys.argv: selftest()
    problems, ps = run(args or None)
    for x in problems: print("  " + x)
    print(f"{len(args) or len(ps)} project files checked")
    print("CONTENT OK" if not problems else f"CONTENT PROBLEMS {len(problems)}")
    sys.exit(1 if problems else 0)
