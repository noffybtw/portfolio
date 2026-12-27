# How I work

Three rules I work by. Below you can watch each one at work and open the projects that use it.

## Cheap by default

If a task can run as a plain script on a schedule, it runs as a script. The model is called only where something has to be understood.

Four tasks of nick!: checks, backups and data collection go to plain scripts, only a message in plain words goes to the model.

Where I use it:

- [nick!](https://yaroslavkostyk.space/work/nick/): A script first, a model second. Checks, backups and data collection are plain scripts on a schedule. A model is called only when something has to be understood.
- [IGWatch](https://yaroslavkostyk.space/work/igwatch/): No model at all. Comparing two lists is a job for plain code. A model would only add cost and mistakes here.
- [Prompt Regression Action](https://yaroslavkostyk.space/work/prompt-regression-action/): No model call on GitHub. The check needs no API key, pays for no model call and gives the same result every time.

## Done means proven

Every "done" comes with a command output, a file or a screenshot. If something could not be checked, I say so.

Two runs of the same checks. In the first one dates, sums and IDs pass, reading the finished file back fails and the contract is stopped. After the fix all four pass and it goes on.

Where I use it:

- [Agent Eval Harness](https://yaroslavkostyk.space/work/agent-eval-harness/): A missing case counts as failed. Otherwise a run that skips its hardest case would look better than an honest one.
- [Tests That Lie](https://yaroslavkostyk.space/work/lying-tests-mutation-check/): Break the code to test the test. It is the only direct proof that a test can fail at all.
- [Docs Agent Demo](https://yaroslavkostyk.space/work/docs-agent-demo/): The finished files are read back. A value can get lost or garbled in a PDF. While I was building it, this check caught exactly that.

## Agents write, I review

I design the architecture, the acceptance tests and the cost limits. Claude Code agents write the code, and I review it before it ships.

Three sheets: an agent writes the code, I read it and mark one line, the corrected version ships.

Where I use it:

- [Agent-run web studio](https://yaroslavkostyk.space/work/web-studio/): A person sends every letter. A wrong name or a promise I cannot keep would cost more than the minutes this check takes.
- [MCP Server Toolkit](https://yaroslavkostyk.space/work/mcp-server-toolkit/): The server asks for confirmation, not the prompt. A model can ignore a sentence in a prompt. It cannot get past a check in code.
- [Failover LLM Client](https://yaroslavkostyk.space/work/failover-llm-client/): Reserve the money before the call. A check after the call comes too late when several programs share one limit.

- Page: https://yaroslavkostyk.space/how-i-work/
