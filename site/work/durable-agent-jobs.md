# Durable Agent Jobs

Long tasks an AI agent does not lose, 2026, Open code

Long tasks go on in the background without the AI agent, and each one wakes it when it ends.

## Task

An agent starts a job that takes an hour, then it stops or restarts before the end. It never hears the result, or it hears it twice and does the same work again.

## What I built

The agent starts a command with djobs. Linux runs it as a separate service, so it goes on when the agent stops. A small wrapper saves the output and how the job ended. A timer then looks for jobs that finished, failed or disappeared and wakes the agent. If the wake-up fails, it tries again every 15 minutes, later every hour, and gives up after 48 hours.

## Result

All 12 combinations of how a job can end and how the wake-up can go passed on a real Linux system. The jobs were real; the waiting times between tries ran on a simulated clock.

## How it works

1. Start: The agent hands over a command
2. Background job: systemd runs it apart from the agent
3. Result on disk: Output and the way it ended
4. Check: A timer finds jobs that ended or vanished
5. Wake-up: Repeated if it fails, not after it was accepted

## Numbers

- 12/12: combinations of job end and wake-up passed on real Linux (https://github.com/noffybtw/durable-agent-jobs/blob/main/docs/RESULTS.md)
- 159: automatic tests (https://github.com/noffybtw/durable-agent-jobs/blob/main/docs/RESULTS.md)

## Decisions

- A slow "yes" counts as delivered: A second wake-up would start the agent on the same result again. That was the bug I built this for.
- The job records its own ending: Linux forgets a finished job at once and then reports success even for one that failed.
- Not reachable does not mean lost: If the system cannot be asked, the check says so and does not raise a false alarm for every job.

## Limits

- It works only on Linux with systemd, and a running job does not survive a reboot of the server.
- Exactly one wake-up is not promised: if the check is killed in the middle, a repeat is possible.
- If the receiver accepts the message and then loses it, nobody sends it again.

## Stack

Python, Linux, systemd, Webhooks, pytest, hypothesis

## Links

- Code on GitHub: https://github.com/noffybtw/durable-agent-jobs
- Measured results: https://github.com/noffybtw/durable-agent-jobs/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/durable-agent-jobs/
