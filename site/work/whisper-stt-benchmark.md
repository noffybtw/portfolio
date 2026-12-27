# Whisper Speech Benchmark

Compares speech-to-text models, 2026, Open code

Measures how many words three speech-to-text models get wrong, how long they take and how much memory they need.

## Task

If you want to turn speech into text on an ordinary computer without a graphics card, you have to choose a model size. A bigger model should make fewer mistakes, but what does it cost in time and memory?

## What I built

A fixed rule picks 50 recordings from LibriSpeech, a public collection of read English. Each model runs in a fresh process, so its memory use does not affect the next one. The program waits until the server is calm, transcribes every recording and compares the text with the correct one. Before it writes the table, it checks that no recording is missing or swapped.

## Result

The largest of the three made the fewest mistakes, 4.26% of words, but took almost 5 times as long as the smallest. With 50 recordings the difference in mistakes is too small to be sure. Measured once on a shared server.

## How it works

1. Recordings: 50 clips, always the same ones
2. Transcription (model call): Three speech models, one after another
3. Clean-up: Same spelling rules for both texts
4. Comparison: Wrong, missing and extra words are counted
5. Table: Mistakes, time and memory, with raw files

## Numbers

- 4.26%: of words wrong with the largest model, small.en (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)
- 0.53: seconds of work per second of audio, smallest model, tiny.en (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)
- 50: public recordings, the same for every model (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)
- 163: automatic tests (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)

## Decisions

- The recordings are picked by a rule: I could not choose the easy ones, and anybody can get the same list again.
- The uncertainty is part of the result: Without it, the table would look like a clear ranking, and it is not one.
- Two ways to count mistakes: The tests compare the usual library with my own short version, so a slip in either one shows.

## Limits

- Only clean, read English. It says nothing about phone calls, noise or other languages.
- Each model was measured once, so the times have no spread.
- A number written as digits counts as a mistake when the correct text spells it out.

## Stack

Python, faster-whisper, Whisper, CTranslate2, jiwer, LibriSpeech, pytest

## Links

- Code on GitHub: https://github.com/noffybtw/whisper-stt-benchmark
- Measured results: https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md
- Page: https://yaroslavkostyk.space/work/whisper-stt-benchmark/
