# Telegram Human Handoff

Support bot that knows when to stop, 2026, Open code

Answers common customer questions in Telegram and passes the chat to a person when it should not answer alone.

## Task

A small shop gets the same questions about delivery and payment all day. A bot can take those, but a refund, a legal complaint or an account problem needs a person, and the bot has to recognise it.

## What I built

The model writes an answer from a fixed FAQ and says how sure it is and which entries it used. My rules decide if the answer goes out. If it does not, the operators get a card with Take and Close buttons. One of them takes the chat and replies right in Telegram. Until the case is closed, the bot stays silent and no model is called.

## Result

In a live run on 20 made-up messages, all 10 that needed a person were passed to a person. Of all 20 decisions 18 were right; the 2 misses were answers that cited more FAQ entries than they should.

## How it works

1. Customer message: Arrives in the Telegram bot
2. Who has the chat?: If a person has it, the message goes straight to them
3. Answer (model call): From the FAQ, with confidence and the entries used
4. Rules: Legal, money, security or no matching entry: a person
5. Operator: Takes the case, replies in the thread, closes it

## Numbers

- 10/10: messages for a person passed to a person, live run (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)
- 18/20: correct decisions on made-up messages, same run (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)
- 1.7 s: mean time of one model call (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)
- 277: automatic tests (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)

## Decisions

- The model does not decide alone: It can sound sure and have no FAQ entry behind the answer. A plain check catches that every time.
- A broken answer goes to a person: A second try would cost time and money on exactly the messages that are already unusual.
- The bot does not store what people write: The database holds only ids, states, reasons and times. That is enough to survive a restart.

## Limits

- It has only run against a stand-in for Telegram, never against the real service.
- A confident answer that cites a real but wrong FAQ entry still goes out.
- The word lists in the rules are English only. Other wording is left to the model.

## Stack

Python, aiogram, pydantic, SQLite, PyYAML, Claude, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/telegram-human-handoff
- Measured results: https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/telegram-human-handoff/
