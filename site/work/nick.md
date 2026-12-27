# nick!

15 AI agents on my own server, 2026, In daily use, private code

My team of 15 AI agents in Telegram: they handle email, tasks, code, research and documents for me every day.

## Task

I run several projects alone. Mail, code, research, documents and finance all need attention every day, and one chat with one assistant loses track of them.

## What I built

I send a text or a voice note in Telegram. The coordinator, nick!, decides which agent should take it: the coder, web, video, sales, research, finance or documents. Each has its own role, rules and memory. Long tasks run in the background and report when they end. Scripts watch the mail and prepare digests on a schedule. When a Claude account reaches its limit, work moves to another one.

## Result

All 15 agents run every day on my own Linux server. The system works with my private accounts, so its code is closed. Two parts of it are open: durable-agent-jobs and openclaw-guardrail-plugins.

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

- A script first, a model second: Checks, backups and data collection are plain scripts on a schedule. A model is called only when something has to be understood.
- Memory search stays on the server: It combines meaning and exact words (embeddings and BM25) in SQLite with a local model, so searching needs no paid service.
- Limits are part of the design: Work moves to another Claude account, and jobs that failed on a limit run again after the reset.

## Limits

- It is built for one person, me. It has no user accounts or access rights for a team.
- When all the accounts are at their limit, model work waits for the reset. Only the plain scripts go on.
- Test cases catch known mistakes in agent answers. They do not prove that every fact is right.

## Stack

Claude, OpenClaw, Claude Code, Python, MCP, SQLite, Telegram Bot API, Linux

## Links

- durable-agent-jobs on GitHub: https://github.com/noffybtw/durable-agent-jobs
- Guardrail plugins on GitHub: https://github.com/noffybtw/openclaw-guardrail-plugins
- Page: https://yaroslavkostyk.space/work/nick/
