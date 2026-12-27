# Documents agent

Contracts and forms from a chat message, 2026, In daily use, private code

A short chat message becomes a finished contract, acceptance report or confirmation in 2-3 minutes, not in about an hour.

## Task

A recruitment agency working between Ukraine and the Netherlands typed its contracts, acceptance reports and confirmations by hand. One document took about an hour.

## What I built

Staff write to the agent in Telegram the way they would write to a colleague. The agent picks out the data and asks for what is missing. From there plain Python takes over: it fills the agency's own Word template, adds the exchange rate and the amount in words, makes the PDF and sends it for e-signature. The model never writes the legal text.

## Result

In daily use since 09/2026: 100+ documents, 2-3 minutes each. The agency's code and documents stay private, so docs-agent-demo shows the same idea in open code with made-up data. It is a separate project, not the agency's code.

## How it works

1. Message in Telegram: Who the document is for and what it should say
2. Agent reads it (model call): Picks out the data, asks for what is missing
3. Word template: Python fills the agency's own contract
4. PDF: Exchange rate, amount in words, contract number
5. E-signature: Goes to the signing service over its API
6. Signed copy: A script collects it and writes a line in the journal

## Numbers

- 100+: documents made since 09/2026
- 2-3 min: per document, about 1 hour by hand before

## Decisions

- The legal text comes only from the template: A model can rephrase a clause without anyone noticing. Here it handles the conversation and the data, nothing else.
- The agency's own contract is the template: Staff get the document they already know, so nobody has to learn a new form.
- Every document leaves a line in a journal: The count on this page comes from there, not from an estimate.

## Limits

- It handles only document types that have a template. A new type means preparing a new template first.
- If the message contains a wrong but believable date or amount, it goes into the document. A person still has to read it before signing.

## Stack

Python, Claude, python-docx, PyMuPDF, REST API, Telegram

## Links

- Open demo on made-up data: https://github.com/noffybtw/docs-agent-demo
- Page: https://yaroslavkostyk.space/work/documents-agent/
