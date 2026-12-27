# OpenClaw Guardrail Plugins

Last check before an agent's message goes out, 2026, Open code

Checks every message an AI agent is about to send and catches dead links, internal notes and replies that are too long.

## Task

An agent that writes to people sometimes sends a link that does not work, a page of text instead of two lines, or a note that was meant only for itself.

## What I built

Three plugins sit between the agent and the chat. The first one cancels texts that must not leave, such as internal reports and control words. The second counts lines and reminds the agent before its next reply if the last one was too long. The third opens the links and adds a short note under the message if a link is dead or leads somewhere else than its label says.

## Result

The plugins are open source and pass their tests on sample messages. For each main check I broke the code on purpose and saw the test fail. This public version has not yet been run on a live OpenClaw server.

## How it works

1. Agent's reply (model call): Written by the model, outside the plugins
2. Leak check: Internal notes and control words: cancelled
3. Length check: Too long: a reminder for the next reply
4. Link check: Opens each link, adds a note if it is wrong
5. Chat: The person gets the checked message

## Numbers

- 179: automatic tests (https://github.com/noffybtw/openclaw-guardrail-plugins/blob/main/docs/RESULTS.md)

## Decisions

- Leaks are cancelled, links are only marked: A link check can be wrong, and a mistake there must not swallow a good answer.
- Private addresses are never opened: Otherwise a link in a message could make the server reach into its own network.
- Plain code, no second model: The check adds no model cost, and I can always see why a message was stopped.

## Limits

- Tested with sample events for one OpenClaw version; a later version may change them.
- When a text is cancelled, the pictures attached to it are not sent either.
- The phrases for dead pages and unproven claims are in English. Other languages need their own settings.

## Stack

JavaScript, Node.js, OpenClaw, node --test, GitHub Actions

## Links

- Code on GitHub: https://github.com/noffybtw/openclaw-guardrail-plugins
- Measured results: https://github.com/noffybtw/openclaw-guardrail-plugins/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/openclaw-guardrail-plugins/
