# RAG over Company Docs

Answers from company PDFs, with the source, 2026, Open code, made-up data

Staff ask a question and get the answer from company PDFs with the document and page. If it is not there, the bot says so.

## Task

Staff ask how many days of leave they have or what a business trip may cost. The answer sits somewhere in a pile of policy PDFs, and a chatbot that guesses only adds wrong answers.

## What I built

The PDFs are cut into short passages, each from a single page, so every source points to one place. A question is searched twice, by exact words and by meaning, and the two lists are merged. The model writes the answer from the five best passages only. Then plain code checks that every cited passage was really found. If it was not, the user gets a refusal instead of an answer.

## Result

On 12 policies of an invented company, the right passage was among the first five for all 34 test questions that have an answer. In a live run with 15 questions, both Claude models answered 12 from the right source and refused the 3 that the documents do not cover.

## How it works

1. Company PDFs: Cut into passages, each from a single page
2. Two searches: By exact words (BM25) and by meaning (embeddings)
3. Best passages: Both lists merged by rank, the first five stay
4. Answer (model call): Written only from these passages, with citations
5. Source check: A source that was never found turns the answer into a refusal

## Numbers

- 34/34: test questions with the right passage among the first five (https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md)
- 15/15: questions answered or refused correctly in a live run (https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md)
- 146: automatic tests (https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md)

## Decisions

- Search and answers are measured apart: When an answer is wrong, I can see if the passage was not found or if the model misread it.
- Two searches instead of one: Exact words catch codes and city names. Meaning catches "vacation" where the document says "annual leave".
- Code has the last word: An answer without a source, or with a source that was never found, does not reach the user.

## Limits

- I wrote both the documents and the questions, so real company files will probably score lower.
- The check proves that the cited passage was found, not that it supports the sentence.
- Scanned PDFs and pages with several columns were not tested.

## Stack

Python, SQLite FTS5, numpy, fastembed, PyMuPDF, pydantic, Claude, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/rag-over-company-docs
- Measured results: https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/rag-over-company-docs/
