# MCP Server Toolkit

Safe tools for AI assistants, 2026, Open code

Lets an AI assistant work with your tasks, but refuses bad requests and never deletes anything without confirmation.

## Task

An AI assistant that can change real data will sometimes send a wrong value or delete the wrong thing. The tools it uses have to stop that themselves and explain what went wrong.

## What I built

Every call takes the same path. The server checks the input first. If the action deletes something, it also asks for a confirmation flag. Only then does the tool run, and its result is checked too. An error comes back as a short message about what to change, never as internal details. I built two servers on this path, one for local tasks and one for Todoist, and a test program that calls every tool.

## Result

Claude Code used the tasks server in one live run: all 5 scripted requests ended as expected, and the delete without confirmation was refused. The Todoist server has been tested only against a stand-in, not the real service.

## How it works

1. AI assistant (model call): The model picks a tool, outside this server
2. Input check: Unknown fields and wrong types are refused
3. Confirmation: A delete needs confirm=true
4. Tool: SQLite tasks or Todoist, with limited retries
5. Answer: A checked result or an error that says what to change

## Numbers

- 5/5: live requests from Claude Code ended as expected (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)
- 19/19: offline calls to the tasks server gave the expected answer (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)
- 13/13: offline calls to the Todoist server, against a stand-in (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)
- 198: automatic tests (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)

## Decisions

- One path for every tool: A new tool gets the checks and the error messages without any extra work.
- The server asks for confirmation, not the prompt: A model can ignore a sentence in a prompt. It cannot get past a check in code.
- A few tries, then a clear answer: When Todoist is overloaded, the assistant hears "try later" instead of waiting without end.

## Limits

- The confirmation shows that the model set the flag, not that a person agreed.
- One live run with five requests and one model, with no repeat.
- The check for hidden instructions in tool descriptions is a pattern list, so a reworded one passes.

## Stack

Python, MCP, pydantic, SQLite, Todoist API, JSON Schema, Claude Code, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/mcp-server-toolkit
- Measured results: https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/mcp-server-toolkit/
