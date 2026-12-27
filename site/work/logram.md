# Logram

Search and export for Telegram chats, 2026, My own tool

Finds a sentence in old Telegram chats, saves a whole chat as one file and turns voice notes into text.

## Task

Agreements get lost in chats. You remember that somebody wrote it, maybe in a voice note, but not where or when.

## What I built

Logram is a Telegram bot that works with my own chats. I type a word and it shows the messages with the person, the chat and the date. One command saves a whole chat as a single HTML file that opens in any browser. Voice notes become text with a speech model that runs locally, so the audio does not go to an outside service.

## Result

I use it as my own tool, with no paid plan for transcripts. The code is private because it works with personal chats. The picture shows sample messages.

## How it works

1. Command in Telegram: Find a word or export a chat
2. Search: Goes through the history of old chats
3. Export: A whole chat as one HTML file
4. Speech to text (model call): Whisper runs locally, no outside service

## Decisions

- Speech is recognised locally: Voice notes are personal. A local model also means no bill for every minute of audio.
- One HTML file per chat: It opens without Telegram and without an account, so an archive does not depend on any app.

## Limits

- Transcripts contain mistakes, and I have not measured how often.
- It is made for one person and their own chats, not for a team.

## Stack

Python, Telethon, faster-whisper, systemd

## Links

- Page: https://yaroslavkostyk.space/work/logram/
