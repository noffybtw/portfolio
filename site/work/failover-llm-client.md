# Failover LLM Client

Keeps an AI feature running in an outage, 2026, Open code

When one AI provider fails, the app gets its answer from the next one and never makes more paid calls than you allow.

## Task

AI services have outages and limits on how often you may call them. A simple app then stops working, or keeps trying and pays again for the same mistake.

## What I built

The app sends one prompt and a list of providers in order. Before each paid call, the client checks a shared spending record and reserves the highest possible price. Then it calls the first provider. A temporary error is tried again after a pause, a rejected key moves the call to the next provider, and an invalid request stops at once. A provider that keeps failing is skipped for a while. Every attempt is logged.

## Result

In one live run the first provider was a fake that always failed, and Claude answered all 10 calls instead. The next call was over the limit and was refused before it started. Real outages of a real provider have not been tested.

## How it works

1. Budget: Reserves the highest possible price, or refuses
2. First provider (model call): Gets the prompt
3. Kind of error: Decides: try again, move on or stop
4. Next provider (model call): Gets the same prompt if the first one cannot answer
5. Record: Writes down the attempt and its real price

## Numbers

- 10/10: live calls answered while a fake first provider kept failing (https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md)
- 11/11: failure scenarios behaved as expected, simulated (https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md)
- 159: automatic tests (https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md)

## Decisions

- An invalid request goes nowhere else: The next provider would refuse the same request and could charge for it.
- Reserve the money before the call: A check after the call comes too late when several programs share one limit.
- A cut-off answer is never passed on: The client tries once more and then moves to the next provider.

## Limits

- The spending limit holds only if your highest price per call is a true maximum.
- The connections to the Anthropic and OpenAI libraries were tested with fakes, not with the live services.
- The shared limit works for programs on one computer, not across several servers.

## Stack

Python, Claude, Anthropic SDK, OpenAI SDK, JSONL, pytest, hypothesis

## Links

- Code on GitHub: https://github.com/noffybtw/failover-llm-client
- Measured results: https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/failover-llm-client/
