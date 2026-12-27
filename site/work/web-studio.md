# Agent-run web studio

From finding a client to a demo website, 2026, My own tool, paused

Agents find small firms with a weak website, draft a letter to them and build a demo site. I check everything.

## Task

Selling websites to small firms is mostly preparation: finding the firm, checking its contacts, writing to it and showing something concrete.

## What I built

One agent looks for small firms and checks that their contacts work. Every firm gets a row in a shared table, so nobody is written to twice. A second agent drafts the first letter in the client's language. A third builds a demo site for that firm. I read the letter and open the site before anything leaves, and I am the one who sends it.

## Result

The whole chain works, from the search to a demo site ready to show. It is a process of my own, now paused, and I give no sales numbers for it.

## How it works

1. Find a firm (model call): A research agent checks the site and the contacts
2. Client table: One row per firm in Google Sheets
3. First letter (model call): A sales agent drafts it
4. Demo site (model call): A web agent builds it for that firm
5. My check: I read, open, correct and only then send

## Decisions

- A person sends every letter: A wrong name or a promise I cannot keep would cost more than the minutes this check takes.
- A demo site says more than an offer: The owner sees their own firm on the page, so there is something real to talk about.
- One table for all the agents: It keeps the state of every firm, so no agent has to remember it.

## Limits

- My check is the slowest step, so the process does not scale to hundreds of firms a week. That is on purpose.
- A demo site only starts the talk. Real texts and photos still have to come from the client.

## Stack

Claude Code, OpenClaw, HTML, CSS, JavaScript, Google Sheets API

## Links

- Page: https://yaroslavkostyk.space/work/web-studio/
