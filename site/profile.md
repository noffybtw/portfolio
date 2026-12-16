# Yaroslav Kostyk · AI Automation Developer

LLM agents, Python, evaluation. Open to full-time remote work · available now. Czech Republic · CET.

I build LLM agents and automations that do real work every day: a 14-agent system on my own Linux server, a document pipeline that has produced 160+ contracts and confirmation files for a recruitment agency, and a Chrome extension with 2,000+ installs and a 4.8 rating. I own the architecture, the acceptance tests and the cost limits; code is written with Claude Code agents under my review.

- Site: https://yaroslavkostyk.space/ (Czech: https://yaroslavkostyk.space/cs/)
- Email: yarick2021k@gmail.com
- Telegram: https://t.me/noffybtw
- LinkedIn: https://www.linkedin.com/in/yaroslav-kostyk-73773b310/
- GitHub: https://github.com/noffybtw
- Languages: Ukrainian and Russian (native) · English B2 · Czech B1+
- Education: Lyceum No. 98 · secondary school, computer science · 2024

## In numbers

- 14: AI agents in daily use on my own Linux server (openclaw.json)
- 160+: documents generated for a recruitment agency since 09/2026 (document journal)
- 2,000+: installs of my Chrome extension (Chrome Web Store)
- 4.8: extension rating, from 13 ratings (Chrome Web Store)
- 64: regression cases across 10 agents (eval suite)
- 33 + 44: scheduled agent jobs + system jobs (openclaw cron · crontab)

## Work

### nick! · Multi-agent operations system

Own product · in daily use · 2026. 14 AI agents on my own Linux server run my day-to-day work over Telegram: code, sites, leads, documents, video and finance.

A coordinator agent routes tasks over Telegram to 13 specialist agents: code, sites, leads, documents, video and finance. 33 scheduled agent jobs and 44 system jobs run on cron. Long jobs run as systemd user services, survive restarts and wake the owning agent when they finish or fail; Claude accounts fail over on usage limits.

How I checked it: Regression cases: 64 cases across 10 agents, scored by a rule-based checker for length, hedging and evidence of checks. Speech-to-text: Any change to transcription is tested first on 10 clips, 3 runs each. Cost: A token cost report per model.
Result: 14 AI agents in daily use; 33 scheduled agent jobs; 44 system jobs; 246 Python scripts.
Case study: https://yaroslavkostyk.space/work/nick/

### Subtitle Translator · Chrome extension · Chrome Web Store

Own product · 09/2026 - now. Hover a word in video subtitles and get a translation made right on your device.

Hover a word in video subtitles for an on-device translation with the Chrome Translator API. Idioms and slang are explained by Gemini Nano; DeepL is optional with the user's own key. Saved words become flashcards with spaced repetition and export to Anki.

How I checked it: 60 test files: Selenium end-to-end tests and JavaScript unit tests. Byte-exact build: Every build is compared with the expected output byte by byte. Users: Rated 4.8 from 13 ratings in the Chrome Web Store.
Result: 2,000+ installs; 4.8 rating, from 13 ratings; 60 test files; 2 technical articles on Habr.
Case study: https://yaroslavkostyk.space/work/subtitle-translator/
- Chrome Web Store: https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf
- Habr: how the extension works (in Russian): https://habr.com/ru/articles/1087092/
- Habr: a bug in Chrome's built-in translator, taken apart (in Russian): https://habr.com/ru/articles/1092872/

### Document automation · Recruitment agency · Ukraine → Netherlands

Part-time contract · 09/2026 - now. Contracts and confirmation files in 2-3 minutes instead of about an hour, sent for e-signature automatically.

A Telegram agent takes the request. Python fills DOCX templates made from the agency's own contract, adds the live EUR rate and the amount in words, renders the PDF and sends it for e-signature over a REST API. A watcher collects the signed copies.

How I checked it: Counted, not estimated: The numbers come from the journal, counted by unique document number: 99 contracts and 64 confirmation files. Signed copies: 61 signed copies collected by the watcher in 09-12/2026. Time: 2-3 minutes per document, where typing by hand took about an hour.
Result: 160+ documents since 09/2026; 99 contracts; 64 confirmation files; 61 signed copies collected; 2-3 min per document, was about 1 hour.
Case study: https://yaroslavkostyk.space/work/documents/

### Telegram AI assistant · Private client, via an AI agency · under NDA

Contract · 09/2026 - 11/2026. An inbound assistant for Telegram Business. The details are under NDA; the way it was tested is not.

An inbound agent for Telegram Business that answers clients and hands over to the staff when a person is needed.

How I checked it: Tests: A pytest and hypothesis test suite. Acceptance: A 52-scenario acceptance table. Shadow mode: It ran in shadow mode on a test server before real chats. Hand-over: The client accepted the fix round.
Result: 52 acceptance scenarios.
Case study: https://yaroslavkostyk.space/work/telegram-assistant/

### Table-booking agent · Telegram voice and text agent · public code

Python · 11/2026. A Telegram agent that books a restaurant table by talking to a real manager, by voice and text.

It writes as the guest, sends and understands voice notes, and asks its owner for missing facts in a separate console bot. Live mode needs an explicit confirmation and runs only inside set hours.

How I checked it: Offline first: Before any real chat it passes 21 scripted manager conversations offline on a virtual clock. Tests: pytest.
Result: 21 scripted manager conversations passed offline.
Case study: https://yaroslavkostyk.space/work/table-booking-agent/
- Code on GitHub: https://github.com/noffybtw/table-booking-agent

### Tests that lie · Mutation check · public code

JavaScript · 11/2026. Two green tests that missed two real bugs, rewritten so that each bug makes them fail.

Full expected objects compared with toStrictEqual, a read-back from an in-memory store, and a mutation script that puts each bug back and runs both test suites.

How I checked it: Mutation check: A script puts each bug back and runs both suites: with either bug, the old tests still pass 2 of 2 and the new tests fail.
Result: 2 of 2 old tests still pass with a bug in place.
Case study: https://yaroslavkostyk.space/work/tests-that-lie/
- Code on GitHub: https://github.com/noffybtw/lying-tests-mutation-check

### Antifraud traffic study · Technical test task

Python · 11/2026. A controlled study of how an antifraud service classifies visits to the company's own ad zone.

A Python runner for a controlled study: a clean browser profile for every visit, verdict decoding (HMAC-SHA256), CSV logs, a budget stop-loss and 4 test suites with mocks. 483 visits classified, with a report on what changes the verdict.

How I checked it: Tests: 4 test suites with mocks. Cost: A budget stop-loss in the runner.
Result: 483 visits classified; 4 test suites with mocks.
Case study: https://yaroslavkostyk.space/work/antifraud-study/

### Video pipeline · Script to a finished YouTube video

Own pipeline · 2026. From a script to a finished YouTube video with 15-20 minutes of my time.

It splits the script into scenes, records a voice-over with timing, makes an image for every scene in ComfyUI (Flux, LTX-Video) on my own GPU and assembles the MP4 with music in ffmpeg.
Result: 25+ finished videos; 3 YouTube channels; 15-20 min of my time per video.
Case study: https://yaroslavkostyk.space/work/video-pipeline/

### Discord community · Co-founder · bot, news feed, branding

Co-founder · 2025. A community of about 200 members with its own bot, news feed and branding.

A bot with support tickets, roles and a leaderboard, a news parser and the branding. I also helped members in the Discord and Telegram chats.
Result: ~200 members.
Case study: https://yaroslavkostyk.space/work/discord-community/

### IGWatch · Telegram report bot

Own tool · Telegram. Who followed and who unfollowed an Instagram account, as a Telegram report.

Tracks one account with full history; a diff engine turns two snapshots into events and a push. Read-only by design: it never likes, follows or marks stories as seen.
Case study: https://yaroslavkostyk.space/work/igwatch/

### Logram · Telegram search, export and transcripts

Own tool · Telegram. Search old Telegram chats, export a whole chat to one HTML file and turn voice notes into text locally.

Fast search across chat history, a full chat export into a single HTML file, and local speech-to-text with Whisper for voice notes and round videos, with no paid plan.
Case study: https://yaroslavkostyk.space/work/logram/

### ETF landing page · Lead-gen landing page in Czech · test task

Web · 10/2026. A lead-gen landing page in Czech that shows retail investors which European twin of a popular US ETF they can actually buy.

A landing page in Czech for retail investors: popular US ETFs next to their European UCITS twins, built to collect leads.

How I checked it: Tests: Node test runner.
Case study: https://yaroslavkostyk.space/work/etf-landing/
- Open the live page: https://clientelo-etf.vercel.app
- Code on GitHub: https://github.com/noffybtw/clientelo-etf

### Agent-run web studio · Leads, letters and demo sites by agents

Own pipeline · 2026. Agents find small businesses, keep the client table, draft first letters and build demo sites; I check everything before it goes out.

Agents find small businesses and keep them in a client table, draft the first letter and build a demo site. I check everything before it goes out.
Case study: https://yaroslavkostyk.space/work/web-studio/

## How I test agents

- Regression cases: 64 cases across 10 agents. A rule-based checker scores every answer for length, hedging and evidence of checks.
- Speech-to-text: 10 clips, 3 runs each, before any change to transcription ships.
- Offline conversations: The booking agent passes 21 scripted manager conversations on a virtual clock before it talks to a real person.
- Tests that catch bugs: A mutation script puts each bug back: the new tests must fail, the old ones still pass 2 of 2.
- Acceptance and shadow mode: pytest and hypothesis, a 52-scenario acceptance table and a shadow run on a test server before real chats.
- Cost: Token cost per model, scripts with no model calls for checks and backups, a budget stop-loss in the antifraud study.
- Human in the loop: Every outward action, such as a message or a payment, waits for my approval.

## How I work

- Cheap by default: If a task can run as a plain script on a schedule, it runs as a script. The model is called only where understanding is needed.
- Checked, not claimed: Every "done" is backed by a command output, a file or a screenshot. What could not be checked is said out loud.
- AI-native, under my review: I own the architecture, the acceptance tests and the cost limits. Claude Code agents write the code; I review it before it ships.

## Experience

- 09/2024 - now · Freelance and contract projects · The projects on this page · remote
- 09/2026 - now · Document automation · Recruitment agency, Ukraine → Netherlands · part-time contract
- 09/2026 - 11/2026 · Telegram AI assistant · Private client via an AI agency · under NDA
- 2025 · Co-founder · Discord community, about 200 members
- 11/2024 - 01/2026 · Electromechanic · Assembly and testing of electromechanical units from technical documentation · Czech Republic

## Skills

- AI and agents: Claude Code, OpenAI API, Gemini, MCP, tool use, prompt engineering, Whisper, multi-agent orchestration, regression eval cases, rule-based scoring, human-in-the-loop, cost tracking
- Languages and backend: Python, JavaScript, Bash, PowerShell, SQL, asyncio, aiohttp, httpx, Pydantic, SQLAlchemy, Alembic, SQLite
- Automation: Telethon, aiogram, py-cord, Playwright, Selenium, web scraping, Google Sheets API, Notion API, Gmail, REST APIs
- Front-end, infrastructure, testing: HTML, CSS, Chrome Extensions MV3, Electron, Linux VPS, systemd, cron, Git, Docker, pytest, hypothesis, Node test runner

## Certificates (Anthropic Academy · 10/2026)

- Building with the Claude API: https://verify.skilljar.com/c/j3q6e3t993bj
- Claude Code in Action: https://verify.skilljar.com/c/3nb77b7k2ymx
- Introduction to Model Context Protocol: https://verify.skilljar.com/c/223n4396ve37
- Introduction to agent skills: https://verify.skilljar.com/c/ommhpnmihexv
- Introduction to subagents: https://verify.skilljar.com/c/t85m5go648e4
