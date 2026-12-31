"""ask_facts.py: what the model behind the assistant knows. Writes netlify/lib/ask-facts.mjs from src/ask/rules.md and content/.
Twice: for an answer in English with the English texts of the site, for one in Czech with the Czech ones, so that the model repeats his words instead of translating them.

  python3 tools/ask_facts.py            writes it
  python3 tools/ask_facts.py --check    writes nothing, exit code 1 when the committed file is not what the sources give

Run it after every change in content/ or src/ask/rules.md. Only texts that a visitor can read on the site go in.
Private words come from PORTFOLIO_PRIVATE_WORDS=<file>, one per line; a hit stops it and only the line of the list is printed."""
import json, os, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "netlify/lib/ask-facts.mjs"
load = lambda f: json.loads((ROOT / "content" / f).read_text(encoding="utf-8"))
LANG = "en"      # build() sets it
pick = lambda v: v[LANG] if isinstance(v, dict) and "en" in v else v
clean = lambda s: re.sub(r"\s+", " ", re.sub(r"[ ⁠]", " ", str(s)).replace("|", " ")).strip()
t = lambda v: clean(pick(v))
n_ = lambda n: n.get("v_cs", n["v"]) if LANG == "cs" else n["v"]      # a number the way the page shows it: 2,000 and 4.8, in Czech 2 000 and 4,8
OPEN = {"repo", "demo", "store", "live"}      # the states with open code of their own; a link to the code of another project does not count

site, asks = load("site.json"), load("ask.json")
who, back, form = site["identity"], site["background"], site["contact"]
xp = next(p for p in load("pages.json")["pages"] if p["slug"] == "experience")
projects = sorted((json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "content/projects").glob("*.json")), key=lambda p: p["order"])
jobs = sorted(back["experience"], key=lambda j: j["from"], reverse=True)      # the order of the page, job:1 is the first one there


SAME = ", a user of the store: not the client of the same name whose words stand on the home page"


def project(p):
    other = {"en": "cs", "cs": "en"}[LANG]
    name = t(p["name"]) + (f" ({'Czech' if other == 'cs' else 'English'}: {clean(p['name'][other])})" if isinstance(p["name"], dict) and p["name"]["cs"] != p["name"]["en"] else "")
    rows = [f"## project:{p['slug']} = {name}", f"{t(p['kind'])}. State: {t(site['states'][p['state']])}, {p['year']}.", t(p["one"]), "Before: " + t(p["task"]), "Built: " + t(p["built"]), "Now: " + t(p["result"])]
    if p.get("numbers"): rows.append("Numbers: " + "; ".join(f"{n_(n)} {t(n['l'])}" for n in p["numbers"]) + ".")
    if p.get("why"): rows.append("Decisions: " + " ".join(f"{t(w['t'])}: {t(w['x'])}" for w in p["why"]))
    rows.append("Limits: " + " ".join(t(x) for x in p["limits"]))
    if "film" in p: rows.append(f"A real recording of it stands on its page: {t(p['film']['title'])}. {t(p['film']['text'])} {t(p['film']['note'])}")
    if p.get("voices"): rows.append("What people write about it in the Chrome Web Store: " + " ".join(f"“{t(v['q'])}” ({t(v['who'])}{SAME if t(v['who']) in [t(x['who']) for x in site['people']['items']] else ''})" for v in p["voices"]))
    rows.append("Made with: " + ", ".join(p["stack"]) + ".")
    rows.append("Its code is open on GitHub." if p["state"] in OPEN else "Its code is private.")
    return "\n".join(rows)


code = sum(p["state"] in OPEN for p in projects)
if not any(f"{code} of the {len(projects)} projects" in t(x) for a in asks["answers"] if a["id"] == "code" for x in a["text"]): sys.exit(f"ask_facts.py: {code} of {len(projects)} projects have open code here, the answer in content/ask.json says something else")

def build(lang):
    """the whole text for the model, and the names of the places"""
    global LANG; LANG = lang
    places = {
        "projects": "the list of all projects", "experience": "his experience", "certificates": "his certificates", "tools": "the tools he works with", "languages": "the languages he speaks",
        "education": "his education", "available": "the sentence that he is available now", "contact": "the contact form", "links": "Telegram, LinkedIn and GitHub", "clock": "the time in Czechia right now",
        **{f"job:{i}": f"experience: {t(j['what'])}, {t(j['when'])}" for i, j in enumerate(jobs, 1)}, **{f"rule:{i}": f"how he works: {t(r['t'])}" for i, r in enumerate(site["rules"]["items"], 1)}}
    facts = [
        "# Him", f"{t(who['name'])}, {t(who['role'])}. {t(who['status'])}. Based in {t(who['based'])}. Languages: {t(who['languages'])}.", t(site["hero"]["lead"]) + " (his words)", f"{t(site['band']['title'])} {t(site['band']['text'])} (his words)", t(form["lead"]) + " (his words)",
        t({"en": f"How to reach him: the form on this page (name, email, message), the email {who['email']}, Telegram, LinkedIn and GitHub; the links stand beside the form. He answers by email.",
           "cs": f"Jak ho kontaktovat: formulář na této stránce (jméno, e-mail, zpráva), e-mail {who['email']}, Telegram, LinkedIn a GitHub; odkazy jsou vedle formuláře. Odpovídá e-mailem."}),
        t({"en": f"His CV as a PDF: the link “{xp['cv']['en']}” on the page {xp['name']['en']} (the Czech page has it in Czech).", "cs": f"Životopis v PDF: odkaz „{xp['cv']['cs']}“ na stránce {xp['name']['cs']} (na anglické stránce je anglicky)."}),
        "# Numbers of the site", *[f"{n_(n)} {t(n['l'])} ({t(n['src'])})" for n in site["numbers"]], t({"en": f"{len(projects)} projects in all, {code} of them with open code on GitHub.", "cs": f"Celkem {len(projects)} projektů, {code} z nich má otevřený kód na GitHubu."}),
        "# How he works (his words)", *[f"{t(r['t'])}: {t(r['x'])}" for r in site["rules"]["items"]],
        "# What he has already solved (his words)", *[f"{t(r['pain'])}: {t(r['fix'])} (project:{r['slug']})" for r in site["fix"]["rows"]],
        *(["# What people say about working with him", *[f"{t(x['who'])}, {t(x['role'])}: “{t(x['q'])}” ({t(x['from'])}){'. The picture beside these words is a drawing, not a photo.' if 'face' in x else ''}" for x in site["people"]["items"]]] if site["people"]["items"] else []),
        "# Experience", *[f"job:{i} = {t(j['when'])}, {t(j['what'])}. {t(j['text'])}" for i, j in enumerate(jobs, 1)],
        f"Education: {t(back['education'])}, {back['education_when']}.", f"Certificates ({t(back['cert_issuer'])}): " + ", ".join(t(c["t"]) for c in back["certificates"]) + ". Each one links to its verification.",
        "Tools: " + " ".join(f"{t(s['t'])}: {', '.join(t(i) for i in s['items'])}." for s in back["stack"]), "Languages: " + ", ".join(f"{t(l['t'])} {t(l['level'])}" for l in back["languages"]) + ".",
        "# Ten of the 15 agents of nick!, by role (his words)", *[f"{t(a['r'])}: {t(a['j'])}" for a in site["agents"]],
        "# Projects (in his words, I = Yaroslav)", *[project(p) for p in projects],
        "# Places on the page", *[f"{k}: {v}" for k, v in places.items()], "project:<name>: a project, named as in the headings above",
        "# Follow-up questions", *[f"{a['id']}: {t(a['q'])}" for a in asks["answers"]],
        "# Good answers to these questions, as an example of tone, length and places", *[f"{a['id']}: " + " ".join(f"{t(x)} [{p if ':' in p or p in places else 'project:' + p}]" for x, p in zip(a["text"], a["place"] or [""] * len(a["text"]))).replace(" []", "") for a in asks["answers"] if a["id"] != "write"]]
    rules = "\n".join(l.removeprefix(lang + ": ") for l in (ROOT / "src/ask/rules.md").read_text(encoding="utf-8").splitlines() if not re.match(r"(?!%s)(en|cs): " % lang, l))      # a line that begins with en: or cs: is for that language alone
    rules, last = rules.strip().split("\n<!-- the facts -->\n")      # what stands behind the facts is what the model reads last
    return rules.strip() + "\n\n" + "\n".join(facts) + "\n" + last + "\n", list(places) + ["project:" + p["slug"] for p in projects]


(cs, _), (en, ids) = build("cs"), build("en"); system = {"en": en, "cs": cs}
out = "// made by tools/ask_facts.py from src/ask/rules.md and content/, do not edit\n" + f"export const PLACES = {json.dumps(ids)};\nexport const NEXT = {json.dumps([a['id'] for a in asks['answers']])};\nexport const SYSTEM = {json.dumps(system, ensure_ascii=False)};\n"

pf = os.environ.get("PORTFOLIO_PRIVATE_WORDS") or sys.exit("ask_facts.py: set PORTFOLIO_PRIVATE_WORDS to the list of private words, or to /dev/null to go on without one")
words = [w.strip().lower() for w in pathlib.Path(pf).read_text(encoding="utf-8").splitlines() if w.strip() and not w.startswith("#")]
bad = [i for i, w in enumerate(words, 1) if re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", (en + cs).lower())]
if bad: sys.exit(f"ask_facts.py: private words in the facts, entries {bad} of the list")
old = OUT.read_text(encoding="utf-8") if OUT.is_file() else ""
size = f"{len(en)} + {len(cs)} characters, {len(projects)} projects, {len(ids)} places, {len(words)} private words looked for"
if "--check" in sys.argv:
    print("ask_facts.py: " + ("fresh, " if old == out else "not fresh, ") + size); sys.exit(old != out)
OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_text(out, encoding="utf-8"); print("ask_facts.py: " + ("nothing new, " if old == out else "written, ") + size)
