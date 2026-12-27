# Ad Traffic Quality Scoring

Finds ad clicks that are not real people, 2026, Open code, made-up data

Shows which ad sources send fake clicks, why each click looks wrong and which source to pause.

## Task

A company pays for ad clicks from several sources, and some of them come from programs, not people. Someone has to decide which source to stop, and needs reasons they can check.

## What I built

The program reads the clicks and shortens every IP address at once, so the full address is never stored. Rules give each click a score and the reasons for it, for example the same click used twice. Code then counts the share of bad clicks per source and decides: keep, watch or pause. A model writes a short note for each source, and code compares every number in the note with the table. A wrong note is repaired once, then replaced by a template.

## Result

On made-up clicks, 94 of every 100 marked as invalid really were, and a normal campaign peak was left alone. I wrote both the data and the rules, so this does not show how it would do on real traffic.

## How it works

1. Clicks: Checked on entry, IP addresses shortened
2. Rules: Each click gets a score and reasons
3. Verdict: Code decides per source: keep, watch or pause
4. Note (model call): The model describes the source in a few sentences
5. Number check: A number that is not in the table is refused

## Numbers

- 0/600: clicks of a normal campaign peak marked wrongly, made-up data (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)
- 0.94: precision for invalid clicks, made-up data (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)
- 10/10: model notes accepted at once, live, second prompt version (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)
- 187: automatic tests (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)

## Decisions

- Rules instead of a trained model: Every score comes with reasons that the person who pays for the ads can check.
- Code decides, the model describes: No text can argue a source into a better verdict.
- Small sources are not judged too soon: With only a handful of clicks the result is uncertain, so the source gets "watch" and not "pause".

## Limits

- The rules catch only patterns they describe. New kinds of fake clicks pass.
- With the first prompt, none of the 10 notes passed at once: 3 were repaired and 7 replaced by the template.
- Some real people look suspicious, for example those on a VPN.

## Stack

Python, FastAPI, pydantic, Claude, pytest, hypothesis

## Links

- Code on GitHub: https://github.com/noffybtw/ad-traffic-quality-scoring
- Measured results: https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/ad-traffic-quality-scoring/
