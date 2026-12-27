# Subtitle Translator

Chrome extension for learning languages, 2026, In the Chrome Web Store

Point at a word in video subtitles and see what it means, without pausing the video or opening a dictionary.

## Task

People who learn a language from videos keep stopping to look words up. After a few minutes they are reading a dictionary, not watching.

## What I built

The extension draws the subtitles again so that every word reacts to the mouse. Hover a word and its translation appears, taken from the meaning of the whole sentence. One key explains an idiom. A click saves the word with its sentence, and saved words become flashcards or go to Anki. Translation runs inside Chrome on the device, so there is no account and no server of mine.

## Result

It is my own product, live in the Chrome Web Store with a 4.8 rating. The code is open, and I described how it works in two articles on Habr (in Russian).

## How it works

1. Video subtitles: The extension reads the line and splits it into words
2. Hover a word: The word is picked up together with its sentence
3. Translation (model call): Chrome's built-in translator, on the device
4. Explanation (model call): On request: what an idiom or slang means
5. Saved word: One click keeps it with the sentence
6. Flashcards: Spaced repetition, export to Anki

## Numbers

- 4.8: rating in the Chrome Web Store, out of 5 (https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf)
- 16: languages of the interface (https://github.com/noffybtw/subtitle-translator-extension/blob/main/docs/RESULTS.md)
- 1,342: automatic checks of the extension's logic (https://github.com/noffybtw/subtitle-translator-extension/blob/main/docs/RESULTS.md)

## Decisions

- Translation on the device: Free, no account, and the subtitles do not leave the computer. DeepL works only if you add your own key.
- A word is translated inside its sentence: The same word means different things in different lines, so the translator always gets the whole line first.
- Subtitles are drawn again, not patched: Every player styles its own subtitles differently. My own layer makes each word a target for the mouse.

## Limits

- It needs Chrome 138 or later on a computer, and the first download of a language takes minutes.
- The automatic tests do not start a browser. Real video sites I check by hand.
- Reading a word aloud can use a Google voice, and then that one word is sent to Google.

## Stack

JavaScript, Chrome Extensions MV3, Translator API, Prompt API, Gemini Nano, Node.js, Python

## Links

- Open in the Chrome Web Store: https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf
- Code on GitHub: https://github.com/noffybtw/subtitle-translator-extension
- How it works, Habr (in Russian): https://habr.com/ru/articles/1087092/
- A Chrome bug, Habr (in Russian): https://habr.com/ru/articles/1092872/
- Page: https://yaroslavkostyk.space/work/subtitle-translator/
