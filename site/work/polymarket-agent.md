# Polymarket Trading Agent

Agent that trades on prediction markets, 2026, My own tool

Researches world events, trades on a prediction market on its own and writes down the reason for every trade.

## Task

On a prediction market people trade on how real events will end. Following the news and open trades every day takes hours, and in a hurry nobody writes down why they decided.

## What I built

The agent starts on a schedule. It reads its past lessons, checks open trades, researches the news and decides whether there is a good reason to trade. Often there is none, and it skips. Scripts place the orders and refuse any trade over a fixed size. Every trade goes into a journal in Notion with its reason, and when it closes, the agent writes down what it got right or wrong.

## Result

The agent started on paper trading and now runs on a live deposit, without my approval for each trade. I publish no results here and do not claim that it makes money.

## How it works

1. Scheduled start: Several runs a day, no message from me
2. Open trades: Scripts compare the account with the journal
3. Research (model call): The agent reads news and compares sources
4. Decision (model call): Trade or skip, with a written reason
5. Order: A script places it within fixed limits
6. Journal in Notion: Reason, outcome and the lesson from it

## Decisions

- Paper first, a live deposit later: I could watch how the agent works while a mistake cost nothing.
- Limits live in scripts: The model may argue itself into a trade. It cannot argue with a script that caps the size of a trade.
- Every trade has a written reason: Without it, a lucky guess and a good decision look the same afterwards.

## Limits

- It is an experiment of my own, not a product and not investment advice.
- A model can be wrong and sound sure. A size limit makes a mistake smaller, it does not prevent it.
- It depends on outside services. When the market changes its API, the scripts have to be fixed first.

## Stack

Claude, OpenClaw, Python, Polymarket API, Notion API, cron

## Links

- Page: https://yaroslavkostyk.space/work/polymarket-agent/
