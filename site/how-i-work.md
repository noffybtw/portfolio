# How I work

Three rules I work by, and the projects that use them.

## Low cost by default

If a task can run as a plain script on a schedule, it runs as a script. The model is called only where something has to be understood.

Four tasks of nick!: checks, backups and data collection go to plain scripts, only a message in plain words goes to the model.

Three projects where a script comes first.

- [nick!](https://yaroslavkostyk.space/work/nick/): Mail is watched by a script. Scripts watch the mail. A model is called only to understand something, such as a voice note.
- [IGWatch](https://yaroslavkostyk.space/work/igwatch/): No model at all. Comparing two lists is a job for plain code. A model would only add cost and mistakes here.
- [Prompt Regression Action](https://yaroslavkostyk.space/work/prompt-regression-action/): No model call on GitHub. The check needs no API key, pays for no model call and gives the same result every time.

## Done means proven

Every “done” comes with a command output, a file or a screenshot. If something could not be checked, I say so.

A drawn contract and four checks. When one value is missing from the contract, reading the finished file back fails and the contract is stopped. With the value in place all four pass and it goes on to be signed.

Three projects where done has to be proved.

- [Agent Eval Harness](https://yaroslavkostyk.space/work/agent-eval-harness/): A missing case counts as failed. Otherwise a run that skips its hardest case would look better than an honest one.
- [Tests That Lie](https://yaroslavkostyk.space/work/lying-tests-mutation-check/): Break the code to test the test. It is the only direct proof that a test can fail at all.
- [Docs Agent Demo](https://yaroslavkostyk.space/work/docs-agent-demo/): The finished files are read back. A value can get lost or garbled in a PDF. While I was building it, this check caught exactly that.

## Agents write, I review

I design the architecture, the acceptance tests and the cost limits. Claude Code agents write the code, and I review it before it ships.

An agent writes four lines of code, you review them and send back the one that comes too early, then it ships.

One decision of mine in each of three projects. In all three Claude Code agents wrote the code and I reviewed it.

- [MCP Server Toolkit](https://yaroslavkostyk.space/work/mcp-server-toolkit/): No delete without a yes. The server deletes only after a clear yes. Its own code checks that, not the prompt.
- [RAG over Company Docs](https://yaroslavkostyk.space/work/rag-over-company-docs/): Search and answers are measured apart. When an answer is wrong, I can see if the passage was not found or if the model misread it.
- [LLM Cost Meter](https://yaroslavkostyk.space/work/llm-cost-meter/): An unknown price is not zero. A silent zero would make the total look complete. In strict mode the run fails until the price is added.

- Page: https://yaroslavkostyk.space/how-i-work/
