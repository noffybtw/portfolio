# n8n + Python Lead Agent

Sorts new sales leads, 2026, Open code, made-up data

New leads from a web form get a score and a row in a sheet. The good ones also get a draft reply.

## Task

A sales team gets leads from a web form and loses time sorting them by hand. A serious company sits in the same list as a student project and an advertising offer.

## What I built

The form sends the lead to an n8n workflow. n8n asks my small Python service, where the model gives a score, a segment and a reason. Fixed rules then check that the required fields are filled in. The lead goes into the sheet as qualified or not, and a good one gets a reply draft. If a step fails, the row says "needs review" or the form gets a clear error, so no lead disappears.

## Result

In the latest live run all 20 made-up leads were answered and 18 of the 20 decisions matched my own labels, typically in about 4 seconds per lead. The sheet and the mail server are local stand-ins, so nothing was sent to a real customer.

## How it works

1. Web form: A new lead arrives in the n8n workflow
2. Duplicate check: The same lead sent twice gives one row and one draft
3. Score (model call): The model gives a score, a segment and a reason
4. Rules: Without name, company, size or budget it cannot pass
5. Row in the sheet: Qualified, not qualified or needs review
6. Reply draft: For the sales desk, only from 60 points up

## Numbers

- 20/20: made-up leads answered in the live run (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)
- 18/20: decisions that match my own labels, same run (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)
- 4.1 s: median time per lead, model call included (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)
- 173: automatic tests (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)

## Decisions

- n8n runs the flow, Python only scores: The branches, the sheet and the mail stay visible and editable in n8n. The scoring is code I can test offline.
- The model does not decide who passes: A lead whose message asks for the top score still fails when the required fields are missing.
- One repair, then plain rules: If the model breaks the answer format twice, fixed rules score the lead and the row says so.

## Limits

- The 20 leads are invented, in English and clearly written. Real ones will be messier.
- Google Sheets and e-mail are local stand-ins. The switch to the real services is described, but I have not run it.
- One live run per prompt version, so the spread between runs is not measured.

## Stack

n8n, Python, FastAPI, pydantic, SQLite, Claude, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/n8n-plus-python-agent
- Measured results: https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/n8n-plus-python-agent/
