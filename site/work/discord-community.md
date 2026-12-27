# Discord trading community

A community of about 200 people and its bot, 2025, Community, 2025

A trading community of about 200 members that I co-founded, with its own bot for roles, tickets and news.

## Task

A growing chat gets messy fast: questions sink between messages, new people do not know where to go, and somebody has to post the news by hand.

## What I built

I wrote the community's own bot. A member opens a ticket with a command and gets a place where a moderator answers. Roles are picked with buttons, and a leaderboard shows the most active people. A separate parser collects news and posts it with raid alerts. I also made the branding and answered members in the Discord and Telegram chats.

## Result

The community had about 200 members in 2025. I built its tools and also did the support work myself, answering members in two messengers.

## How it works

1. Member's command: A ticket, a role or the leaderboard
2. Bot: Opens the ticket or changes the role at once
3. Moderator: Takes the ticket, answers and closes it
4. News parser: Collects news and posts it to a channel

## Numbers

- ~200: members in 2025

## Decisions

- Tickets for questions, not the open chat: In a ticket a question stays visible until somebody answers it and closes it.
- The bot sorts, people answer: The bot uses no language model. It does the routine, and a moderator writes to the member.

## Limits

- It is a project from 2025 and its code is not public, so the pictures here are a sample.
- The member count is approximate. I did not measure how active people were.

## Stack

Python, py-cord, Discord API, Telegram

## Links

- Page: https://yaroslavkostyk.space/work/discord-community/
