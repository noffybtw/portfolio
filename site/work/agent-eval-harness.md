# Agent Eval Harness

Tests for AI agents, 2026, Open code

After every change an AI agent answers the same test questions, and the release stops if the answers got worse.

## Task

Somebody changes an agent's prompt or model, and nobody can tell if the answers got better or worse until a customer complains.

## What I built

The cases are written once in a YAML file: the question, the facts an answer must contain and the phrases it must not. The harness runs every case in a fresh session and grades the answer with rules, then with a second model as a judge, and if needed by a person. A gate compares two runs and fails the build when quality drops or a case is missing.

## Result

On the same 20 made-up support questions the first prompt passed 4 and the reworked one 18, measured live on Claude Sonnet. A run with a missing case fails the gate even if everything else passes.

## How it works

1. Cases in YAML: Question, required facts, banned phrases
2. Agent under test (model call): Fresh session for every case, with a timeout
3. Rules: Plain checks: contains, forbids, length, JSON shape
4. Judge (model call): A second model grades by a written rubric
5. Report: One HTML file: pass rate, cost, latency
6. Gate in CI: Stops the release on a drop or a missing case

## Numbers

- 18/20: made-up cases passed by the reworked prompt, live (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)
- 4/20: passed by the first prompt on the same cases (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)
- 12/12: judge verdicts that agree with my own labels (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)
- 199: automatic tests of the harness itself (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)

## Decisions

- A missing case counts as failed: Otherwise a run that skips its hardest case would look better than an honest one.
- Rules decide before the judge: A rule is a fact. The judge may like an answer, but a banned phrase still fails it.
- The judge answers in strict JSON: Anything else counts as a judge error, never as a pass.

## Limits

- One live run per prompt version, so the spread between repeated runs is not measured.
- The Anthropic and OpenAI adapters are tested on mocks only.

## Stack

Python, pydantic, PyYAML, jinja2, pytest, hypothesis, GitHub Actions

## Links

- Code on GitHub: https://github.com/noffybtw/agent-eval-harness
- Measured results: https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/agent-eval-harness/
