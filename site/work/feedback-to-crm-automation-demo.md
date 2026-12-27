# Feedback to CRM

Turns customer reviews into tasks, 2026, Open code, made-up data

Every customer review gets an owner, a deadline and a prepared next step.

## Task

A shop gets reviews from a review portal, Google, its own e-shop and QR codes in its stores, and nobody owns them. An unhappy customer waits and the same fault comes back.

## What I built

All reviews are read in one format. One model call finds the mood, the topic and the urgency of each and drafts a reply. A settings file then decides which team gets the case and by when. The program prepares an Asana task, a Teams alert, an e-mail draft or a CRM note. At the end there is a one-page report for management: code counts the numbers, the model only words the findings.

## Result

In 5 live runs on the same 15 made-up reviews, every review got the same team and the same urgency each time. The connections to other systems are simulated as files, so nothing is sent.

## How it works

1. Reviews: From four sources, turned into one format
2. Analysis (model call): Mood, topic, urgency and a draft reply in one call
3. Check: A broken answer is replaced by rules and flagged
4. Routing: A settings file maps the topic to a team and a deadline
5. Actions: Task, alert, e-mail draft or CRM note, saved as files
6. Summary (model call): The model words the findings on numbers from code

## Numbers

- 15/15: made-up reviews sent to the same team in all 5 live runs (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)
- 5/5: live analyses that passed the format check (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)
- 16: tasks prepared in the demo with scripted model answers (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)
- 215: automatic tests (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)

## Decisions

- The model sorts, the rules assign: The business changes a settings file, not a prompt. A review cannot name its own owner or deadline.
- One or two stars always make a task: Even a review that tells the AI to mark it as resolved ends up with a person.
- Everything is saved as a file first: Each request can be read and tested before anybody connects a real system.

## Limits

- Stable does not mean correct: nobody has compared the sorting with a person's.
- The requests follow the public documentation and were never sent to a real Asana, Teams or CRM.
- Hidden instructions in a review are caught by a phrase list, so other wording can slip through.

## Stack

Python, Claude, JSON Schema, HTML, Asana API, Microsoft Graph, Teams, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/feedback-to-crm-automation-demo
- Measured results: https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/feedback-to-crm-automation-demo/
