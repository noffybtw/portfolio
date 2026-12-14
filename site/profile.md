# Yaroslav Kostyk - AI Automation Developer

Plain-text profile for AI assistants and recruiting tools. Same facts as https://yaroslavkostyk.space, checked December 2026.

- Role: AI Automation Developer (Python, LLM agents, automation)
- Availability: open to full-time remote work, available now
- Location: Czech Republic, CET
- Languages: Ukrainian and Russian (native), English B2, Czech B1+
- Contact: yarick2021k@gmail.com · Telegram https://t.me/noffybtw · LinkedIn https://www.linkedin.com/in/yaroslav-kostyk-73773b310/ · GitHub https://github.com/noffybtw

## Summary
I build AI agents that do real work. 14 of them run every day on my own Linux server (1 coordinator + 13 specialists, 33 scheduled agent jobs, 44 system jobs). Since 09/2026 I automate documents for a recruitment agency: 160+ documents, 2-3 minutes each instead of about an hour. My Chrome extension Subtitle Translator has 2,000+ installs and a 4.8 rating. I own the architecture, the acceptance tests and the cost limits; Claude Code agents write the code under my review.

## Projects
### nick! - personal multi-agent system (own product, daily use, 2026)
- Problem: one person runs mail, job search, leads, finances, code and video work without a team.
- Built: a coordinator agent hands tasks to 13 specialist agents over Telegram; long jobs survive restarts and wake the owning agent when they finish or fail; work moves to another Claude account when one hits its usage limit; local hybrid memory search (embeddings + BM25) with a daily index check; JavaScript gateway plugins that cap answer length and flag dead links.
- Checked: 64 regression cases across 10 agents scored by a rule-based checker; speech-to-text changes tested on 10 clips x 3 runs; token cost reported per model.
- Stack: Python, Node.js, OpenClaw, Claude Code, MCP, Telethon, Playwright, SQLite, systemd, cron.

### Subtitle Translator - Chrome extension (own product, 2026)
- Hover a word in video subtitles for an on-device translation (Chrome built-in Translator API); idioms explained by Gemini Nano through the Prompt API; optional DeepL; flashcards with spaced repetition; export to Anki or CSV.
- Checked: 60 test files (Selenium end-to-end, JavaScript unit tests). Version 1.20.0.
- Result: 2,000+ installs, 4.8 rating from 13 ratings; 2 technical articles on Habr.
- Links: https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf · https://habr.com/ru/articles/1087092/ · https://habr.com/ru/articles/1092872/

### Document automation - recruitment agency, Ukraine to Netherlands (part-time contract, since 09/2026)
- Python pipeline from DOCX templates to PDF: live EUR rate, amounts in Ukrainian words, numbering, JSON journal, e-signature upload over REST API, a watcher that collects signed copies; requests come through a Telegram agent.
- Result: 160+ documents (99 contracts, 64 confirmation files), 61 signed copies collected, 2-3 minutes per document instead of about an hour.
- Stack: Python, python-docx, PyMuPDF, REST API, Telegram, cron.

### Table-booking agent (public code, 11/2026)
- Telegram agent that books a restaurant table by chatting with a real manager; voice notes both ways; asks its owner for missing facts in a console bot; passes 21 scripted manager conversations offline before any real chat.
- Stack: Python, Telethon, OpenAI API, Pydantic, edge-tts, Playwright, pytest. https://github.com/noffybtw/table-booking-agent

### Tests that lie (public code, 11/2026)
- Two green tests that miss two real bugs, rewritten so each bug makes them fail, proven by a mutation check. JavaScript, Vitest. https://github.com/noffybtw/lying-tests-mutation-check

### More
- Video pipeline: script to finished YouTube video (scenes, voice-over, ComfyUI images with Flux and LTX-Video, ffmpeg); 25+ videos for 3 channels, 15-20 minutes of my time each.
- Discord community: co-founder (2025), about 200 members; bot with tickets, roles and a leaderboard, news parser, branding. Python, py-cord.
- IGWatch: Instagram follower changes as a Telegram report; diff engine over snapshots; read-only. Python, aiogram, Docker, SQLite.
- Logram: Telegram history search, full chat export to HTML, local Whisper speech-to-text. Python, Telethon, faster-whisper.
- ETF landing page (test task, 10/2026): lead-gen page in Czech. https://clientelo-etf.vercel.app
- Agent-run web studio: agents find small businesses, keep the client table, draft letters and build demo sites under my review.

## Experience
- 2026 - now: AI Automation Developer, own products and the projects above, remote
- 09/2026 - now: Documents and process automation, recruitment agency (Ukraine to Netherlands), part-time, remote
- 2025: Co-founder, Discord community (about 200 members)
- 11/2024 - 01/2026: Electromechanic, assembly and testing of electromechanical units, Czech Republic

## Skills
- Languages: Python, JavaScript, Bash, SQL
- AI and agents: Claude Code, OpenAI API, Gemini Nano (Chrome built-in AI), MCP, tool use, prompt engineering, embeddings and hybrid search, Whisper, multi-agent orchestration, regression evals, cost tracking
- Automation: Telethon, aiogram, py-cord, Playwright, Selenium, web scraping, Google Sheets API, Notion API, Gmail, REST APIs, webhooks
- Backend and data: asyncio, aiohttp, httpx, Pydantic, SQLite
- Front-end: HTML, CSS, JavaScript, Chrome Extensions MV3
- Infrastructure: Linux VPS, systemd, cron, Git, GitHub, Docker, Netlify, Vercel
- Testing: pytest, Vitest, Node test runner, Selenium end-to-end, mutation checks

## Certificates (Anthropic Academy, 2026)
- Building with the Claude API: https://verify.skilljar.com/c/j3q6e3t993bj
- Claude Code in Action: https://verify.skilljar.com/c/3nb77b7k2ymx
- Introduction to Model Context Protocol: https://verify.skilljar.com/c/223n4396ve37
- Introduction to agent skills: https://verify.skilljar.com/c/ommhpnmihexv
- Introduction to subagents: https://verify.skilljar.com/c/t85m5go648e4

## Education
Lyceum No. 98, Ukraine
