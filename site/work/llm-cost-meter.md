# LLM Cost Meter

What the AI bill is made of, 2026, Open code

One table made from your AI usage logs: what each model, day and project cost.

## Task

A team calls Claude and OpenAI models from scripts, agents and the command line. The logs are there, but nobody can say what the bill is made of.

## What I built

You point the tool at a folder of logs. It recognises four log formats, turns every call into the same kind of record and multiplies the tokens by a price table. Every price names the page it comes from and the date it was read. Out come a table, a chart and a CSV file. A model without a price is listed as unpriced and is never counted as zero.

## Result

The tool works offline and never calls a model. On sample logs that I made up, it adds the calls up to $0.18 and names the one model it has no price for.

## How it works

1. Usage logs: From Claude Code, the Claude API and two OpenAI APIs
2. One kind of record: Model, day, project and tokens by type
3. Price table: Every price has its source page and date
4. Cost: Exact decimal sums, unknown models listed apart
5. Table, chart, CSV: Totals by model, day and project

## Numbers

- 0: model calls, it only reads logs and counts (https://github.com/noffybtw/llm-cost-meter/blob/main/docs/RESULTS.md)
- 86: automatic tests (https://github.com/noffybtw/llm-cost-meter/blob/main/docs/RESULTS.md)

## Decisions

- An unknown price is not zero: A silent zero would make the total look complete. In strict mode the run fails until the price is added.
- Each log format has its own cache rule: OpenAI counts cached tokens inside the input, Anthropic does not. One shared rule would charge some tokens twice.
- Prices live in a dated file: Anyone can check a price against its source page, and an old one is easy to spot.

## Limits

- The sample logs are made up, and the API formats come from the documentation, not from captured calls.
- Prices go stale. Nothing re-reads the price pages automatically.
- Only standard rates are applied, without batch or priority pricing.

## Stack

Python, SVG, CSV, TOML, pytest, hypothesis, GitHub Actions

## Links

- Code on GitHub: https://github.com/noffybtw/llm-cost-meter
- Measured results: https://github.com/noffybtw/llm-cost-meter/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/llm-cost-meter/
