# Video pipeline

From a script to a finished YouTube video, 2026, My own tool

Turns a script into a finished YouTube video with voice, pictures and music, for 15-20 minutes of my time.

## Task

One video by hand means planning scenes, recording a voice, finding a picture for every scene and cutting it all together.

## What I built

An agent splits the script into scenes. A speech model reads the text and records when each sentence starts and ends. Image models on my own graphics card draw a picture for every scene. Then plain code puts the pictures under the voice at the right moments, adds music and saves the MP4. I read the script, watch the draft and ask for the scenes I want redone.

## Result

25+ finished videos for 3 YouTube channels, each for 15-20 minutes of my time. The computer works longer than that, but it does not need me.

## How it works

1. Script (model call): Split into scenes, one idea per scene
2. Voice-over (model call): Read by a speech model, timing saved
3. Pictures (model call): One for every scene: Flux and LTX-Video on my GPU
4. Assembly: Pictures follow the voice, music goes under it
5. My review: I watch the draft and send weak scenes back

## Numbers

- 25+: finished videos
- 3: YouTube channels
- 15-20 min: of my time per video

## Decisions

- The voice sets the timing: Pictures are placed by the real length of each sentence, so nothing has to be moved by hand afterwards.
- Pictures on my own graphics card: Trying a scene again costs only time, so I can throw a weak picture away.
- Every scene can be redone alone: One bad picture does not mean making the whole video again.

## Limits

- It is my own tool for my own channels, tied to my computer and its graphics card.
- Image models still make mistakes, for example in hands or small text. That is why I look at every draft.

## Stack

Python, ComfyUI, Flux, LTX-Video, ffmpeg

## Links

- Page: https://yaroslavkostyk.space/work/video-pipeline/
