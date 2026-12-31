# nick!

15 AI agents on my own server, 2026, In daily use, private code

My team of 15 AI agents in Telegram: they handle email, tasks, code, research and documents for me every day.

## Task

I run several projects alone. Mail, code, research, documents and finance all need attention every day, and one chat with one assistant loses track of them.

## What I built

I send a text or a voice note in Telegram, and the coordinator, nick!, hands it to the agent whose job it is; each has its own role, rules and memory. Long tasks run in the background and report when they end.

## Result

Mail and tasks now come to me every day in one chat, with a whole team behind it, and a finished video takes 15-20 minutes of my time. The system works with my private accounts, so its code is closed.

## From one message to a finished PDF

A real recording from my phone. I write who rents what, and nick! fills in the agreement, checks the dates and sums and sends the file back. The companies and the task are made up. The chat, the agent and the PDF are real. Older messages are covered, the wait is cut.

- Watch a real recording: https://yaroslavkostyk.space/work/nick/#film

## How it works

1. Telegram message: A text or a voice note from my phone
2. Speech to text (model call): Only for voice notes
3. Coordinator (model call): nick! picks the agent that should do the task
4. Specialist agent (model call): Looks into its memory and does the work
5. Background job: Outlives an agent restart, reports when it ends
6. My approval: Letters to clients and payments wait for me

## Numbers

- 15: agents, each with its own role, running every day
- 3: Claude accounts that take over from each other at a limit
- 250+: Python scripts behind the agents

## Decisions

- A script first, a model second: Scripts watch the mail and prepare digests on a schedule; checks, backups and data collection run the same way, without a model.
- Memory search stays on the server: It combines meaning and exact words (embeddings and BM25) in SQLite with a local model, so searching needs no paid service.

## Limits

- It is built for one person, me. It has no user accounts or access rights for a team.
- When all the accounts are at their limit, model work waits for the reset. Only the plain scripts go on.
- Test cases catch known mistakes in agent answers. They do not prove that every fact is right.

## Stack

Claude, OpenClaw, Claude Code, Python, MCP, SQLite, Telegram Bot API, Linux

## Links

- Long jobs on GitHub: https://github.com/noffybtw/durable-agent-jobs
- Guardrails on GitHub: https://github.com/noffybtw/openclaw-guardrail-plugins
- Page: https://yaroslavkostyk.space/work/nick/
