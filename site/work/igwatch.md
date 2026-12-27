# IGWatch

Instagram follower changes in Telegram, 2026, My own tool

Tells me in Telegram who followed and who unfollowed an Instagram account, with the full history kept.

## Task

Instagram shows how many followers an account has. It does not show who left, or when.

## What I built

The tool takes a snapshot of the follower list and compares it with the previous one. The difference becomes a list of events: who came, who left and when. A bot sends the news to Telegram, and a small app inside Telegram shows the history and the growth of the account. It only reads: it never likes, follows or marks stories as seen.

## Result

It works as a tool of my own, for one account at a time. The code is private. The pictures show a sample account.

## How it works

1. Snapshot: The follower list of one account
2. Comparison: The new list against the previous one
3. Events: Who came and who left, saved with the date
4. Telegram: A message with the changes, history in the app

## Decisions

- It only reads: The tool cannot like, follow or write to anybody, so a bug in it cannot act in my name.
- No model at all: Comparing two lists is a job for plain code. A model would only add cost and mistakes here.

## Limits

- It uses an unofficial library for Instagram, so a change on their side can break it.
- It sees changes between two snapshots. Someone who followed and left in between stays invisible.

## Stack

Python, aiogram, instagrapi, SQLite, Docker

## Links

- Page: https://yaroslavkostyk.space/work/igwatch/
