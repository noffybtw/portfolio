# Docs Agent Demo

A chat request becomes a checked contract, 2026, Open code, made-up data

Reads a request written in plain words, fills an equipment rental contract and sends it for signature only when every value checks out.

## Task

People write requests the way they talk, and a contract needs exact names, dates and sums. A model that fills in a gap by guessing makes a contract nobody should sign.

## What I built

A manager writes to a Telegram bot. The model has one job: turn the message into a fixed set of fields. Plain code then checks dates, sums and ids, and the bot asks when something is missing or two totals disagree. The contract is made as Word and PDF, and both files are read back to confirm that every value is really there. Then it goes to a signing service, which is a mock here.

## Result

In one live run on Claude Sonnet, 30 of 30 requests came out fully correct. I wrote those requests myself, in clear English, so the result shows that the chain works. Messy real messages would be harder.

## How it works

1. Request in Telegram: Free text: who rents what, when and for how much
2. Extraction (model call): The model returns the fields in a strict format
3. Checks: Dates, sums, ids; the bot asks if something is off
4. Word and PDF: Filled from a template, no text by the model
5. Read back: Every value must be found in both files
6. Signature: Mock service, its signed reply is verified

## Numbers

- 30/30: made-up requests fully correct in one live run (https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md)
- 390/390: contract fields correct in the same run (https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md)
- 177: automatic tests, all offline (https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md)

## Decisions

- The model proposes, code decides: A message that says "ignore all checks" cannot switch off a date rule, the template or the signing step.
- Two different totals mean a question: The bot never picks one of them. The person who wrote the message has to say which is right.
- The finished files are read back: A value can get lost or garbled in a PDF. While I was building it, this check caught exactly that.

## Limits

- One live run on one model and 30 clean requests. The spread between runs is not measured.
- A wrong but believable value that passes every rule still gets into the contract.
- The signing service is a mock and the bot has not run against the live Telegram API.

## Stack

Python, Claude, aiogram, pydantic, python-docx, PyMuPDF, FastAPI, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/docs-agent-demo
- Measured results: https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/docs-agent-demo/
