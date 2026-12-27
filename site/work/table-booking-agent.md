# Table Booking Agent

Books a restaurant table over chat, 2026, Open code

My agent writes to a restaurant manager in Telegram, agrees on a table and asks me when it does not know something.

## Task

Booking a table by chat means small questions back and forth: another time, a name, a phone number. An agent that invents one of those answers books the wrong table.

## What I built

The agent writes from a second Telegram account of mine, in text or with voice notes. A model reads the chat and proposes a reply. Code then decides what may go out: a time counts only if the manager really wrote it, and a phone number or name nobody gave is blocked. When a fact is missing, the agent asks me in a separate bot and waits. At the end it repeats the booking once.

## Result

It passes 21 scripted conversations offline. The first real chat was stopped after an error. In the second a manager tried to trick it: it kept the party of two and said it was an AI. Both transcripts are in the repository.

## How it works

1. Manager's message: Text or a voice note, from one chat only
2. Speech to text (model call): Only for voice notes
3. Understanding (model call): The model reads the chat and proposes a reply
4. Rules in code: Block times, names and numbers nobody gave
5. Question to me: A separate bot asks for the missing fact
6. Reply (model call): Text, or a voice note made by a speech model

## Decisions

- It asks me, it does not guess: Another time, a name or a phone number is my decision. Two buttons in a bot are enough to answer.
- Code checks every message before it goes: A blocked draft is rewritten once, then replaced by a safe sentence. It is never sent as it was.
- Live mode takes effort to start: The manager's name has to be typed twice and the clock must be real. A slip in the terminal writes to nobody.

## Limits

- In the second chat it repeated the booking before the manager had clearly confirmed it.
- The rules are text patterns. They sometimes stop a harmless word and do not check how the model understood the chat.
- One manager, one booking, replies in English only.

## Stack

Python, Telethon, Groq, gpt-oss-120b, Whisper, edge-tts, Playwright, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/table-booking-agent
- Transcript of the real chat: https://github.com/noffybtw/table-booking-agent/blob/main/docs/transcript.png
- Page: https://yaroslavkostyk.space/work/table-booking-agent/
