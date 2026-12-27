# Tests That Lie

Finds tests that check nothing, 2026, Open code

Two tests stayed green on broken code. I rewrote them and proved that the new ones catch the bugs.

## Task

Green tests calm the whole team. These two stayed green after the code stopped returning the phone number and stopped saving the name.

## What I built

I worked out why the two tests miss the bugs and rewrote them. Now every field has its own value, and the saved record is read back and compared as a whole. A script then breaks a copy of the code on purpose, once for each bug, and runs the old and the new tests against it.

## Result

With either bug in the code, both old tests still pass and one of the two new ones fails, so the bug is caught. From this comes the rule I give an agent: a test that still passes on broken code does not count.

## How it works

1. Working code: Old and new tests both pass
2. Break it on purpose: A script removes one line in a fresh copy
3. Old tests: Still pass, the bug goes unnoticed
4. New tests: Fail and name the missing field
5. Report: The full output of both runs is saved

## Decisions

- Break the code to test the test: It is the only direct proof that a test can fail at all.
- Give every field a real value: The old test had no phone in its sample, so losing the phone looked the same as copying it.
- Read back what was saved: The old test only asked if the save function was called, not what was in the record.

## Limits

- Two functions and two bugs: it demonstrates the method and is not a tool for a whole project.
- I chose the bugs by hand. The script does not look for others.

## Stack

JavaScript, Node.js, Vitest

## Links

- Code on GitHub: https://github.com/noffybtw/lying-tests-mutation-check
- Full output of the check: https://github.com/noffybtw/lying-tests-mutation-check/blob/main/MUTATION.md
- Page: https://yaroslavkostyk.space/work/lying-tests-mutation-check/
