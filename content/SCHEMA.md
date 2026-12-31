# content/projects/<slug>.json

One file per project. Every text a visitor reads is a pair `{"en": "...", "cs": "..."}`. Checked by `python3 tools/check_content.py`.

| key | what | limit (characters, each language) |
|---|---|---|
| `slug` | folder name of the page, equal to the file name | |
| `order` | 1-5 the large projects, 6-26 the list | |
| `chapter` | `true` for the five large projects | |
| `group` | `agents`, `quality`, `automation` or `products` (the filter on the home page) | |
| `state` | the state, shown as a word: `live`, `store`, `repo`, `demo` (open code, made-up data), `daily` (in daily use, private code), `personal` (my own tool), `paused` (my own tool, not running now), `community` | |
| `year` | `"2026"` | |
| `name` | short readable name, the same in both languages unless it is a description | 32 |
| `kind` | what it is, in plain words | 48 |
| `one` | one sentence for the list, the page lead and search engines: what it does for a person | 60-150 |
| `task` | the problem before, 1-2 sentences | 240 |
| `built` | what I built, 2-4 sentences | 460 |
| `result` | what is true now, 1-3 sentences, numbers only from the sources | 280 |
| `flow` | 3-6 steps `{"t": pair (26), "n": pair (72), "ai": true, "m": pair (40)}`; `ai` only where a language or speech model is really called, then `m` = what the model decides there | |
| `numbers` | 0-4 of `{"v": "18/20", "v_cs": "18/20", "l": pair (64), "url": "https://..."}`; `url` = the page that proves the number | |
| `voices` | optional: 1-3 real reviews of the store, the newest first: `{"q": pair (240), "who": "name as it stands there", "date": pair, "re": his answer (70, optional)}`, word for word, ` …` where the review goes on; `voices_note` = pair, which of them are translated; `voices_url` = the page with all of them | |
| `film` | optional: a recording from the phone right after the first screen: `{"src": "media/name"` (name.webm, name.mp4 and the first picture name.webp, no sound), `"w", "h", "sec"`, `"play"`: how far down the button stands in percent, `"title"` (44), `"text"` (200), `"marks"`: 2-4 of `{"at": second, "x": pair (48)}`, `"note"` (130), `"alt"` (200), optional `"pdf": {"src": "media/name.pdf", "l": pair (40)}` = the file that came out of it`}` | |
| `why` | 2-3 decisions `{"t": pair (52), "x": pair (170)}` | |
| `limits` | 1-3 pairs, honest limits | 170 |
| `stack` | up to 8 names | |
| `links` | `{"kind": "code\|results\|store\|live\|article\|ref", "l": pair (34), "url": "..."}`, best link first; `[]` if there is none | |
| `related` | optional, 1-3 slugs of projects that belong together | |
| `badge` | optional, a third-party listing: `{"img", "url"}` | |
| `lead` | optional: the section right after the first screen, `numbers`, `media`, `why` (decisions) or `proof`; without it the usual order | |
| `proof` | optional: a wide picture of real material under task / built / result, see below; no real material = no `proof` | |
| `panel` | the live picture of the project, see below | |
| `media` | 0-4 real pictures or loops `{"src", "poster", "w", "h", "alt": pair, "cap": pair (90)}`; files must exist under site/ | |

## panel types

The panel is data, the drawing is in tools/templates/panels.html. All values are real: a real command, a real output, a real case from the repository.
Made-up demo data (names in a sample contract, a sample lead) is allowed only as a demo and the state says so.

- `terminal`: `{"type": "terminal", "title": "python -m rag_docs demo", "lines": [{"k": "cmd|out|ok|bad|dim", "s": "text"}]}`; 4-9 lines, up to 62 characters each, not translated.
- `chat`: `{"type": "chat", "title": pair, "items": [{"who": "user|bot|person|note", "s": pair}]}`; 3-5 items, up to 120 characters each. `person` = a human operator, `note` = a system line between messages.
- `checks`: `{"type": "checks", "title": pair, "cols": ["v1", "v2"], "rows": [{"s": pair (40), "r": ["bad", "ok"]}], "verdict": {"k": "ok|bad", "s": pair (70)}}`; 4-7 rows, one or two columns, results `ok`, `bad`, `skip`.
- `bars`: `{"type": "bars", "title": pair, "unit": pair, "rows": [{"s": pair (30), "v": 5.26, "f": "5.26 %"}], "note": pair (110)}`; 3-6 rows.
- `route`: `{"type": "route", "title": pair, "in": [pair (44), ...], "rule": pair (40), "out": [{"s": pair (30), "n": pair (44)}]}`; 3-4 inputs each go through one step to one of 2-4 outputs; `"map": [0, 2, 1]` says which output every input reaches. Optional `"ai": true|false`: a model makes this decision, or plain code.
- `sheet`: `{"type": "sheet", "title": pair, "cols": [pair (16)], "rows": [[pair or string (24)]]}`; 3-4 columns, 3-5 rows.
- `doc`: `{"type": "doc", "title": pair, "ask": pair (120), "fields": [{"l": pair (24), "v": pair or string (36)}], "stamp": pair (30)}`; 4-6 fields; a chat request becomes a filled page.
- `diff`: `{"type": "diff", "title": pair, "before": ["code"], "after": ["code"], "note": pair (90)}`; up to 7 lines a side, up to 52 characters.
- `media`: `{"type": "media"}`: the first item of `media` is the panel.
- `subtitle`, `video`, `agents`: the recording of subtitle-translator, a video of video-pipeline, the chat of nick (files named in panels.html). `board` of the video: scene numbers and start times of its storyboard, drawn in tools/templates/list_pics.html. `cover` of igwatch: the account and the figures of its real sample screen, drawn there too.
- `people` in content/site.json: `items` = one to three quotes with the yes of whoever said them: `{"who": pair (40), "role": pair (60), "from": pair (40), which language it was said in, "q": pair (180)}`; optional `face` = a drawn picture under site/, square, 216 px or more (without it the first letter stands there), and `work` = what he does there, `{"x": pair (170), "slug": project, "l": pair (34)}`.
- `list` in content/site.json: `lines` = the one short line of every project beside its picture, `alts` = what the picture shows, for screen readers. The pictures: tools/templates/list_pics.html, made by tools/list_pics.py.
- A project with phone pictures in `media` (narrower than 700, taller than 700) shows them instead of its panel.

## proof types

Drawn in tools/templates/proof.html. Every type has `"cap": pair (130)`. The content is copied from the repository of the project, nothing is invented for the picture.

- `roles`: the ten roles of `agents` in content/site.json, the coordinator and the nine it hands work to.
- `canvas`: `"nodes": [{"s": "node name (30)", "x": 220, "y": 300, "ai": true, "side": true}]` in the order of reading, positions as in the exported workflow, `side` = a branch for errors; `"edges": [[0, 1]]`, a third item `[[x, y]]` = points the line passes on its way.
- `page`: a page of a document and an answer that cites it: `doc`, `file`, `head`, `text` (first cited passage), `cols`, `rows`, `row` (index of the second cited passage), `q`, `a`, `cites` (two ids), `check` (pair).
- `runs`: the same change under two test suites: `file`, `change` (the removed line), `"runs": [{"t": pair, "k": "ok|bad", "big": "2 passed", "lines": [["ok|bad|out|dim", "text (62)"]], "say": pair}]`.
