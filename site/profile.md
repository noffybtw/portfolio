# Yaroslav Kostyk

AI Engineer · LLM agents & automation

AI Engineer focused on LLM agents and automation. I design and run 15 AI agents on my own Linux server; every day they handle email, tasks, code, research and documents. Since 09/2026 I also automate document work for a recruitment agency: 100+ documents, 2-3 minutes each instead of about an hour by hand. My Chrome extension Subtitle Translator has 2,000+ installs and a 4.8 rating. I design the architecture and the acceptance tests and review the result; the code is written with Claude Code agents.

- Status: Available now, full-time, remote
- Based in: Czechia, CET
- Languages: Ukrainian and Russian (native), English B2, Czech B1+
- Email: yarick2021k@gmail.com
- Telegram: https://t.me/noffybtw
- LinkedIn: https://www.linkedin.com/in/yaroslav-kostyk-73773b310/
- GitHub: https://github.com/noffybtw
- Site: https://yaroslavkostyk.space/

## Numbers

- 15 AI agents I built, running every day on my own server (nick!, my own system)
- 100+ documents my agent has made for a recruitment agency (2-3 minutes each, about an hour by hand)
- 2,000+ installs of my Chrome extension (Subtitle Translator, since 09/2026)
- 4.8 rating of the extension, out of 5 (Chrome Web Store, 12/2026)

## Experience

- 01/2025 - now: AI Engineer, independent. My system of agents in Telegram on my own Linux server: roles, memory search, failover between accounts, test cases for answers.
- 09/2026 - now: Documents and process automation, part-time. Recruitment agency, Ukraine - Netherlands, remote.
- 11/2024 - 01/2026: Electromechanic, Czechia. Assembly and testing of electromechanical units from technical documentation.

## Projects

### nick!

15 AI agents on my own server, 2026, In daily use, private code

My team of 15 AI agents in Telegram: they handle email, tasks, code, research and documents for me every day.

What I built: I send a text or a voice note in Telegram, and the coordinator, nick!, hands it to the agent whose job it is; each has its own role, rules and memory. Long tasks run in the background and report when they end.

Result: Mail and tasks now come to me every day in one chat, with a whole team behind it, and a finished video takes 15-20 minutes of my time. The system works with my private accounts, so its code is closed.

Stack: Claude, OpenClaw, Claude Code, Python, MCP, SQLite, Telegram Bot API, Linux

Page: https://yaroslavkostyk.space/work/nick/

### Subtitle Translator

Chrome extension for learning languages, 2026, In the Chrome Web Store

Point at a word in video subtitles and see what it means, without pausing the video or opening a dictionary.

What I built: The extension draws the subtitles again so that every word reacts to the mouse. Hover a word and its translation appears, taken from the meaning of the whole sentence. One key explains an idiom. A click saves the word with its sentence, and saved words become flashcards or go to Anki. Translation runs inside Chrome on the device, so there is no account and no server of mine.

Result: It is my own product, live in the Chrome Web Store with a 4.8 rating. The code is open, and I described how it works in two articles on Habr (in Russian).

Stack: JavaScript, Chrome Extensions MV3, Translator API, Prompt API, Gemini Nano, Node.js, Python

Page: https://yaroslavkostyk.space/work/subtitle-translator/

### Documents agent

Contracts and forms from a chat message, 2026, In daily use, private code

A short chat message becomes a finished contract, acceptance report or confirmation in 2-3 minutes, not in about an hour.

What I built: Staff write to the agent in Telegram the way they would write to a colleague. The agent picks out the data and asks for what is missing. From there plain Python takes over: it fills the agency's own Word template, adds the exchange rate and the amount in words, makes the PDF and sends it for e-signature. The model never writes the legal text.

Result: In daily use since 09/2026: 100+ documents, 2-3 minutes each. The agency's code and documents stay private, so docs-agent-demo shows the same idea in open code with made-up data. It is a separate project, not the agency's code.

Stack: Python, Claude, python-docx, PyMuPDF, REST API, Telegram

Page: https://yaroslavkostyk.space/work/documents-agent/

### Agent Eval Harness

Tests for AI agents, 2026, Open code

After every change an AI agent answers the same test questions, and the release stops if the answers got worse.

What I built: The cases are written once in a YAML file: the question, the facts an answer must contain and the phrases it must not. The harness runs every case in a fresh session and grades the answer with rules, then with a second model as a judge, and if needed by a person. A gate compares two runs and fails the build when quality drops or a case is missing.

Result: On the same 20 made-up support questions the first prompt passed 4 and the reworked one 18, measured live on Claude Sonnet. A run with a missing case fails the gate even if everything else passes.

Stack: Python, pydantic, PyYAML, jinja2, pytest, hypothesis, GitHub Actions

Page: https://yaroslavkostyk.space/work/agent-eval-harness/

### Video pipeline

From a script to a finished YouTube video, 2026, My own tool

Turns a script into a finished YouTube video with voice, pictures and music, for 15-20 minutes of my time.

What I built: An agent splits the script into scenes. A speech model reads the text and records when each sentence starts and ends. Image models on my own graphics card draw a picture for every scene. Then plain code puts the pictures under the voice at the right moments, adds music and saves the MP4. I read the script, watch the draft and ask for the scenes I want redone.

Result: 25+ finished videos for 3 YouTube channels, each for 15-20 minutes of my time. The computer works longer than that, but it does not need me.

Stack: Python, ComfyUI, Flux, LTX-Video, ffmpeg

Page: https://yaroslavkostyk.space/work/video-pipeline/

### MCP Server Toolkit

Safe tools for AI assistants, 2026, Open code

Lets an AI assistant work with your tasks, but refuses bad requests and never deletes anything without confirmation.

What I built: Every call takes the same path. The server checks the input first. If the action deletes something, it also asks for a confirmation flag. Only then does the tool run, and its result is checked too. An error comes back as a short message about what to change, never as internal details. I built two servers on this path, one for local tasks and one for Todoist, and a test program that calls every tool.

Result: Claude Code used the tasks server in one live run: all 5 scripted requests ended as expected, and the delete without confirmation was refused. The Todoist server has been tested only against a stand-in, not the real service.

Stack: Python, MCP, pydantic, SQLite, Todoist API, JSON Schema, Claude Code, pytest

Page: https://yaroslavkostyk.space/work/mcp-server-toolkit/

### n8n + Python Lead Agent

Sorts new sales leads, 2026, Open code, made-up data

New leads from a web form get a score and a row in a sheet. The good ones also get a draft reply.

What I built: The form sends the lead to an n8n workflow. n8n asks my small Python service, where the model gives a score, a segment and a reason. Fixed rules then check that the required fields are filled in. The lead goes into the sheet as qualified or not, and a good one gets a reply draft. If a step fails, the row says "needs review" or the form gets a clear error, so no lead disappears.

Result: In the latest live run all 20 made-up leads were answered and 18 of the 20 decisions matched my own labels, typically in about 4 seconds per lead. The sheet and the mail server are local stand-ins, so nothing was sent to a real customer.

Stack: n8n, Python, FastAPI, pydantic, SQLite, Claude, pytest

Page: https://yaroslavkostyk.space/work/n8n-plus-python-agent/

### Prompt Regression Action

GitHub check for changed prompts, 2026, Open code

Stops a change to an AI prompt from going live when it breaks answers that used to be right.

What I built: The team keeps example messages next to the prompt. A command on the developer's computer asks the model once for each example and saves the answers. On every pull request, GitHub checks the saved answers against rules: required words, format, length. If the prompt changed and the answers were not recorded again, the check fails as well and says how to record them.

Result: On 10 made-up support messages, the good prompt passes all 10 cases. After I removed the instruction to answer in JSON, only 2 of 10 pass and the check fails. The answers come from one live recording with Claude.

Stack: Python, GitHub Actions, JSON Schema, Claude, pytest

Page: https://yaroslavkostyk.space/work/prompt-regression-action/

### Telegram Human Handoff

Support bot that knows when to stop, 2026, Open code

Answers common customer questions in Telegram and passes the chat to a person when it should not answer alone.

What I built: The model writes an answer from a fixed FAQ and says how sure it is and which entries it used. My rules decide if the answer goes out. If it does not, the operators get a card with Take and Close buttons. One of them takes the chat and replies right in Telegram. Until the case is closed, the bot stays silent and no model is called.

Result: In a live run on 20 made-up messages, all 10 that needed a person were passed to a person. Of all 20 decisions 18 were right; the 2 misses were answers that cited more FAQ entries than they should.

Stack: Python, aiogram, pydantic, SQLite, PyYAML, Claude, pytest

Page: https://yaroslavkostyk.space/work/telegram-human-handoff/

### Failover LLM Client

Keeps an AI feature running in an outage, 2026, Open code

When one AI provider fails, the app gets its answer from the next one and never makes more paid calls than you allow.

What I built: The app sends one prompt and a list of providers in order. Before each paid call, the client checks a shared spending record and reserves the highest possible price. Then it calls the first provider. A temporary error is tried again after a pause, a rejected key moves the call to the next provider, and an invalid request stops at once. A provider that keeps failing is skipped for a while. Every attempt is logged.

Result: In one live run the first provider was a fake that always failed, and Claude answered all 10 calls instead. The next call was over the limit and was refused before it started. Real outages of a real provider have not been tested.

Stack: Python, Claude, Anthropic SDK, OpenAI SDK, JSONL, pytest, hypothesis

Page: https://yaroslavkostyk.space/work/failover-llm-client/

### RAG over Company Docs

Answers from company PDFs, with the source, 2026, Open code, made-up data

Staff ask a question and get the answer from company PDFs with the document and page. If it is not there, the bot says so.

What I built: The PDFs are cut into short passages, each from a single page, so every source points to one place. A question is searched twice, by exact words and by meaning, and the two lists are merged. The model writes the answer from the five best passages only. Then plain code checks that every cited passage was really found. If it was not, the user gets a refusal instead of an answer.

Result: On 12 policies of an invented company, the right passage was among the first five for all 34 test questions that have an answer. In a live run with 15 questions, both Claude models answered 12 from the right source and refused the 3 that the documents do not cover.

Stack: Python, SQLite FTS5, numpy, fastembed, PyMuPDF, pydantic, Claude, pytest

Page: https://yaroslavkostyk.space/work/rag-over-company-docs/

### Docs Agent Demo

A chat request becomes a checked contract, 2026, Open code, made-up data

Reads a request written in plain words, fills an equipment rental contract and sends it for signature only when every value checks out.

What I built: A manager writes to a Telegram bot. The model has one job: turn the message into a fixed set of fields. Plain code then checks dates, sums and ids, and the bot asks when something is missing or two totals disagree. The contract is made as Word and PDF, and both files are read back to confirm that every value is really there. Then it goes to a signing service, which is a mock here.

Result: In one live run on Claude Sonnet, 30 of 30 requests came out fully correct. I wrote those requests myself, in clear English, so the result shows that the chain works. Messy real messages would be harder.

Stack: Python, Claude, aiogram, pydantic, python-docx, PyMuPDF, FastAPI, pytest

Page: https://yaroslavkostyk.space/work/docs-agent-demo/

### Durable Agent Jobs

Long tasks an AI agent does not lose, 2026, Open code

Long tasks go on in the background without the AI agent, and each one wakes it when it ends.

What I built: The agent starts a command with djobs. Linux runs it as a separate service, so it goes on when the agent stops. A small wrapper saves the output and how the job ended. A timer then looks for jobs that finished, failed or disappeared and wakes the agent. If the wake-up fails, it tries again every 15 minutes, later every hour, and gives up after 48 hours.

Result: All 12 combinations of how a job can end and how the wake-up can go passed on a real Linux system. The jobs were real; the waiting times between tries ran on a simulated clock.

Stack: Python, Linux, systemd, Webhooks, pytest, hypothesis

Page: https://yaroslavkostyk.space/work/durable-agent-jobs/

### OpenClaw Guardrail Plugins

Last check before an agent's message goes out, 2026, Open code

Checks every message an AI agent is about to send and catches dead links, internal notes and replies that are too long.

What I built: Three plugins sit between the agent and the chat. The first one cancels texts that must not leave, such as internal reports and control words. The second counts lines and reminds the agent before its next reply if the last one was too long. The third opens the links and adds a short note under the message if a link is dead or leads somewhere else than its label says.

Result: The plugins are open source and pass their tests on sample messages. For each main check I broke the code on purpose and saw the test fail. This public version has not yet been run on a live OpenClaw server.

Stack: JavaScript, Node.js, OpenClaw, node --test, GitHub Actions

Page: https://yaroslavkostyk.space/work/openclaw-guardrail-plugins/

### Ad Traffic Quality Scoring

Finds ad clicks that are not real people, 2026, Open code, made-up data

Shows which ad sources send fake clicks, why each click looks wrong and which source to pause.

What I built: The program reads the clicks and shortens every IP address at once, so the full address is never stored. Rules give each click a score and the reasons for it, for example the same click used twice. Code then counts the share of bad clicks per source and decides: keep, watch or pause. A model writes a short note for each source, and code compares every number in the note with the table. A wrong note is repaired once, then replaced by a template.

Result: On made-up clicks, 94 of every 100 marked as invalid really were, and a normal campaign peak was left alone. I wrote both the data and the rules, so this does not show how it would do on real traffic.

Stack: Python, FastAPI, pydantic, Claude, pytest, hypothesis

Page: https://yaroslavkostyk.space/work/ad-traffic-quality-scoring/

### Table Booking Agent

Books a restaurant table over chat, 2026, Open code

My agent writes to a restaurant manager in Telegram, agrees on a table and asks me when it does not know something.

What I built: The agent writes from a second Telegram account of mine, in text or with voice notes. A model reads the chat and proposes a reply. Code then decides what may go out: a time counts only if the manager really wrote it, and a phone number or name nobody gave is blocked. When a fact is missing, the agent asks me in a separate bot and waits. At the end it repeats the booking once.

Result: It passes 21 scripted conversations offline. The first real chat was stopped after an error. In the second a manager tried to trick it: it kept the party of two and said it was an AI. Both transcripts are in the repository.

Stack: Python, Telethon, Groq, gpt-oss-120b, Whisper, edge-tts, Playwright, pytest

Page: https://yaroslavkostyk.space/work/table-booking-agent/

### Feedback to CRM

Turns customer reviews into tasks, 2026, Open code, made-up data

Every customer review gets an owner, a deadline and a prepared next step.

What I built: All reviews are read in one format. One model call finds the mood, the topic and the urgency of each and drafts a reply. A settings file then decides which team gets the case and by when. The program prepares an Asana task, a Teams alert, an e-mail draft or a CRM note. At the end there is a one-page report for management: code counts the numbers, the model only words the findings.

Result: In 5 live runs on the same 15 made-up reviews, every review got the same team and the same urgency each time. The connections to other systems are simulated as files, so nothing is sent.

Stack: Python, Claude, JSON Schema, HTML, Asana API, Microsoft Graph, Teams, pytest

Page: https://yaroslavkostyk.space/work/feedback-to-crm-automation-demo/

### LLM Cost Meter

What the AI bill is made of, 2026, Open code

One table made from your AI usage logs: what each model, day and project cost.

What I built: You point the tool at a folder of logs. It recognises four log formats, turns every call into the same kind of record and multiplies the tokens by a price table. Every price names the page it comes from and the date it was read. Out come a table, a chart and a CSV file. A model without a price is listed as unpriced and is never counted as zero.

Result: The tool works offline and never calls a model. On sample logs that I made up, it adds the calls up to $0.18 and names the one model it has no price for.

Stack: Python, SVG, CSV, TOML, pytest, hypothesis, GitHub Actions

Page: https://yaroslavkostyk.space/work/llm-cost-meter/

### Whisper Speech Benchmark

Compares speech-to-text models, 2026, Open code

Measures how many words three speech-to-text models get wrong, how long they take and how much memory they need.

What I built: A fixed rule picks 50 recordings from LibriSpeech, a public collection of read English. Each model runs in a fresh process, so its memory use does not affect the next one. The program waits until the server is calm, transcribes every recording and compares the text with the correct one. Before it writes the table, it checks that no recording is missing or swapped.

Result: The largest of the three made the fewest mistakes, 4.26% of words, but took almost 5 times as long as the smallest. With 50 recordings the difference in mistakes is too small to be sure. Measured once on a shared server.

Stack: Python, faster-whisper, Whisper, CTranslate2, jiwer, LibriSpeech, pytest

Page: https://yaroslavkostyk.space/work/whisper-stt-benchmark/

### Tests That Lie

Finds tests that check nothing, 2026, Open code

Two tests stayed green on broken code. I rewrote them and proved that the new ones catch the bugs.

What I built: I worked out why the two tests miss the bugs and rewrote them. Now every field has its own value, and the saved record is read back and compared as a whole. A script then breaks a copy of the code on purpose, once for each bug, and runs the old and the new tests against it.

Result: With either bug in the code, both old tests still pass and one of the two new ones fails, so the bug is caught. From this comes the rule I give an agent: a test that still passes on broken code does not count.

Stack: JavaScript, Node.js, Vitest

Page: https://yaroslavkostyk.space/work/lying-tests-mutation-check/

### ETF landing page

Czech landing page, a test task for a job, 2026, Live

Czech beginners see which European fund they can buy instead of a popular American one, and what the fees cost them.

What I built: A visitor taps the fund they know. The page shows its European twin, which follows the same or a similar index, then a calculator compares the fees with a Czech bank fund. Only after that it asks for an email and opens a 5-step guide to the first purchase. I wrote two versions of the first screen for two ads and measure every step from the visit to the form.

Result: The page is live and its code is open. It covers 6 pairs of funds, and every figure links to its source. It was a test task for a job, so it has had no paid traffic and no real conversion numbers.

Stack: HTML, CSS, JavaScript, Node.js, Vercel, PostHog, Google Sheets

Page: https://yaroslavkostyk.space/work/etf-landing/

### Polymarket Trading Agent

Agent that trades on prediction markets, 2026, My own tool

Researches world events, trades on a prediction market on its own and writes down the reason for every trade.

What I built: The agent starts on a schedule. It reads its past lessons, checks open trades, researches the news and decides whether there is a good reason to trade. Often there is none, and it skips. Scripts place the orders and refuse any trade over a fixed size. Every trade goes into a journal in Notion with its reason, and when it closes, the agent writes down what it got right or wrong.

Result: The agent started on paper trading and now runs on a live deposit, without my approval for each trade. I publish no results here and do not claim that it makes money.

Stack: Claude, OpenClaw, Python, Polymarket API, Notion API, cron

Page: https://yaroslavkostyk.space/work/polymarket-agent/

### Discord trading community

A community of about 200 people and its bot, 2025, Community, 2025

A trading community of about 200 members that I co-founded, with its own bot for roles, tickets and news.

What I built: I wrote the community's own bot. A member opens a ticket with a command and gets a place where a moderator answers. Roles are picked with buttons, and a leaderboard shows the most active people. A separate parser collects news and posts it with raid alerts. I also made the branding and answered members in the Discord and Telegram chats.

Result: The community had about 200 members in 2025. I built its tools and also did the support work myself, answering members in two messengers.

Stack: Python, py-cord, Discord API, Telegram

Page: https://yaroslavkostyk.space/work/discord-community/

### IGWatch

Instagram follower changes in Telegram, 2026, My own tool

Tells me in Telegram who followed and who unfollowed an Instagram account, with the full history kept.

What I built: The tool takes a snapshot of the follower list and compares it with the previous one. The difference becomes a list of events: who came, who left and when. A bot sends the news to Telegram, and a small app inside Telegram shows the history and the growth of the account. It only reads: it never likes, follows or marks stories as seen.

Result: It works as a tool of my own, for one account at a time. The code is private. The pictures show a sample account.

Stack: Python, aiogram, instagrapi, SQLite, Docker

Page: https://yaroslavkostyk.space/work/igwatch/

### Logram

Search and export for Telegram chats, 2026, My own tool

Finds a sentence in old Telegram chats, saves a whole chat as one file and turns voice notes into text.

What I built: Logram is a Telegram bot that works with my own chats. I type a word and it shows the messages with the person, the chat and the date. One command saves a whole chat as a single HTML file that opens in any browser. Voice notes become text with a speech model that runs locally, so the audio does not go to an outside service.

Result: I use it as my own tool, with no paid plan for transcripts. The code is private because it works with personal chats. The picture shows sample messages.

Stack: Python, Telethon, faster-whisper, systemd

Page: https://yaroslavkostyk.space/work/logram/

### Agent-run web studio

From finding a client to a demo website, 2026, My own tool, paused

Agents find small firms with a weak website, draft a letter to them and build a demo site. I check everything.

What I built: One agent looks for small firms and checks that their contacts work. Every firm gets a row in a shared table, so nobody is written to twice. A second agent drafts the first letter in the client's language. A third builds a demo site for that firm. I read the letter and open the site before anything leaves, and I am the one who sends it.

Result: The whole chain works, from the search to a demo site ready to show. It is a process of my own, now paused, and I give no sales numbers for it.

Stack: Claude Code, OpenClaw, HTML, CSS, JavaScript, Google Sheets API

Page: https://yaroslavkostyk.space/work/web-studio/

## What people say about working with me

- "It's all good. I like having you with us, on the team." - Stanislav, Runs a recruitment agency, Ukraine - Netherlands (Translated from Russian)

## What I fix for a team.

- Documents take hours of copying by hand -> An agent fills your own templates and a person checks the result. At a recruitment agency it takes 2-3 minutes per document instead of about an hour.
- A prompt change breaks answers and nobody notices -> The same cases run against every version of the prompt. When one breaks, the pull request fails.
- The bot makes answers up -> It answers only from your documents and names the source. When the answer is not there, it refuses.
- Nobody can say what the AI bill is made of -> Usage logs become one table: cost per model, day and project.
- New leads wait in the inbox until somebody has time -> Each lead is scored, written to the sheet and gets a draft reply.
- A night job dies and you find out in the morning -> Long jobs go on when the agent restarts, and it is woken when a job ends or fails.

## How I work

- Low cost by default: If a task can run as a plain script on a schedule, it runs as a script. The model is called only where something has to be understood.
- Done means proven: Every “done” comes with a command output, a file or a screenshot. If something could not be checked, I say so.
- Agents write, I review: I design the architecture, the acceptance tests and the cost limits. Claude Code agents write the code, and I review it before it ships.

## Stack

- Models and agents: Claude API, OpenAI API, Claude Code, MCP, RAG, evals, Whisper
- Code: Python, JavaScript, Node.js, FastAPI, pytest
- Automation: n8n, Telegram bots, Playwright, REST APIs, Chrome extensions
- Infrastructure: Linux VPS, systemd, SQLite, GitHub Actions, ComfyUI

## Certificates

Anthropic Academy, 10/2026
- Building with the Claude API: https://verify.skilljar.com/c/j3q6e3t993bj
- Claude Code in Action: https://verify.skilljar.com/c/3nb77b7k2ymx
- Introduction to Model Context Protocol: https://verify.skilljar.com/c/223n4396ve37
- Introduction to agent skills: https://verify.skilljar.com/c/ommhpnmihexv
- Introduction to subagents: https://verify.skilljar.com/c/t85m5go648e4

## Education

- 09/2022 - 05/2024: Lyceum No. 98, Ukraine, secondary education
