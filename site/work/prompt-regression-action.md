# Prompt Regression Action

GitHub check for changed prompts, 2026, Open code

Stops a change to an AI prompt from going live when it breaks answers that used to be right.

## Task

Someone edits one sentence in a prompt. The usual tests stay green, but the AI starts to answer in another format or leaves out a fact, and nobody sees it before the customers do.

## What I built

The team keeps example messages next to the prompt. A command on the developer's computer asks the model once for each example and saves the answers. On every pull request, GitHub checks the saved answers against rules: required words, format, length. If the prompt changed and the answers were not recorded again, the check fails as well and says how to record them.

## Result

On 10 made-up support messages, the good prompt passes all 10 cases. After I removed the instruction to answer in JSON, only 2 of 10 pass and the check fails. The answers come from one live recording with Claude.

## How it works

1. Recording (model call): On your computer, one model answer per example
2. Pull request: Someone changes the prompt
3. Still current?: A changed prompt without new answers fails
4. Rules: Words, format and length of each saved answer
5. Result: A table in the pull request run, pass or fail

## Numbers

- 2/10: cases pass with the prompt I broke on purpose (https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md)
- 10/10: cases pass with the good prompt, after I widened one rule (https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md)
- 155: automatic tests (https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md)

## Decisions

- No model call on GitHub: The check needs no API key, pays for no model call and gives the same result every time.
- A missing answer is a failure: Any edit of the prompt makes the old answers invalid, so an untested prompt cannot pass quietly.
- Simple rules instead of an AI judge: Everybody on the team can read why a case failed.

## Limits

- Rules check form and facts. They cannot judge tone or meaning.
- Each answer was recorded once. A pass says that this answer is fine, not that every future one will be.
- My first rule for one case was too strict, so the first check of the good prompt gave 9 of 10.

## Stack

Python, GitHub Actions, JSON Schema, Claude, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/prompt-regression-action
- Measured results: https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/prompt-regression-action/
