"""ask.py: makes the files the assistant fetches when somebody points at its button: site/assets/ask/panel.js, en.json, cs.json.

  python3 tools/ask.py            writes them from src/ask/ and content/ask.json
  python3 tools/ask.py --check    writes nothing, exit code 1 when a committed file is not what the sources give

tools/build.py runs it first, so the files are never older than src/ask/, content/ask.json or the names and sentences of the projects."""
import json, pathlib, re, sys
from build import bind, pick

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "site/assets/ask"
load = lambda f: json.loads((ROOT / "content" / f).read_text(encoding="utf-8"))


def code(name):
    """without comments, indents and empty lines, the way build.py does it"""
    text = (ROOT / "src/ask" / name).read_text(encoding="utf-8")
    if name.endswith(".css"):
        text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    else:
        text = re.sub(r"^[ \t]*/\*.*?\*/[ \t]*$", "", text, flags=re.S | re.M)
        text = re.sub(r"(^|[ \t]+)// .*$", "", text, flags=re.M)
    return re.sub(r"\n\s*\n+", "\n", re.sub(r"^[ \t]+", "", text, flags=re.M)).strip() + "\n"


def texts(lang):
    d, t = load("ask.json"), lambda o: bind(pick(o, lang), lang)
    ids = [a["id"] for a in d["answers"]]
    for a in d["answers"]:
        if set(a["next"]) - set(ids) or a["place"] and len(a["place"]) != len(a["text"]):
            sys.exit(f"ask.json: {a['id']}: an unknown next question, or not one place for each paragraph")
    projects = {}
    for slug, p in d["projects"].items():
        one = load(f"projects/{slug}.json")
        projects[slug] = {"name": t(one["name"]), "text": t(p.get("text", one["one"])), "find": p["find"]}
    answers = [{"id": a["id"], "q": t(a["q"]), "text": [t(x) for x in a["text"]], "place": a["place"], "next": a["next"], "find": a["find"], **({"form": t(a["form"])} if "form" in a else {})} for a in d["answers"]]
    d = {"ui": {k: t(v) for k, v in d["ui"].items()}, "first": d["first"], "answers": answers, "projects": projects, "unknown": t(d["unknown"]), "written": t(d["written"]), "never": d["never"]}
    return json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n"


files = {"panel.js": code("panel.js").replace('"@panel.css"', json.dumps(code("panel.css"))), "en.json": texts("en"), "cs.json": texts("cs")}
OUT.mkdir(parents=True, exist_ok=True)
old = [n for n, s in files.items() if not (OUT / n).is_file() or (OUT / n).read_text(encoding="utf-8") != s]
if "--check" in sys.argv:
    print("ask.py: not fresh: " + ", ".join(old) if old else "ask.py: fresh")
    sys.exit(1 if old else 0)
for n in old:
    (OUT / n).write_text(files[n], encoding="utf-8")
print("ask.py: written: " + (", ".join(old) or "nothing new"))
