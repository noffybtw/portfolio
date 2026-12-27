# Subtitle Translator

Rozšíření pro Chrome k učení jazyků, 2026, V Chrome Web Store

Najeďte myší na slovo v titulcích a hned uvidíte, co znamená. Bez zastavování videa a bez slovníku.

## Úkol

Kdo se učí jazyk z videí, pořád zastavuje a hledá slovíčka. Po pár minutách už čte slovník a na video se nedívá.

## Co jsem postavil

Rozšíření vykreslí titulky znovu tak, aby každé slovo reagovalo na myš. Po najetí se ukáže překlad podle smyslu celé věty. Jedna klávesa vysvětlí idiom. Kliknutím se slovo uloží i s větou a z uložených slov vzniknou kartičky, které můžete přenést i do Anki. Překlad běží přímo v Chromu na zařízení, takže není potřeba účet ani můj server.

## Výsledek

Je to můj vlastní produkt, dostupný v Chrome Web Store s hodnocením 4,8. Kód je otevřený a jak rozšíření funguje, popisuji ve dvou článcích na Habru (v ruštině).

## Jak to funguje

1. Titulky videa: Rozšíření načte řádek a rozdělí ho na slova
2. Najetí na slovo: Slovo se zachytí i s celou větou
3. Překlad (volání modelu): Překladač vestavěný v Chromu, přímo v zařízení
4. Vysvětlení (volání modelu): Na vyžádání: co znamená idiom nebo slang
5. Uložené slovo: Jedním kliknutím se uloží i s větou
6. Kartičky: Rozložené opakování, export do Anki

## Čísla

- 4,8: hodnocení v Chrome Web Store, z 5 (https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf)
- 16: jazyků rozhraní (https://github.com/noffybtw/subtitle-translator-extension/blob/main/docs/RESULTS.md)
- 1 342: automatických kontrol logiky rozšíření (https://github.com/noffybtw/subtitle-translator-extension/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Překlad přímo v zařízení: Zdarma, bez účtu a titulky neopustí počítač. DeepL se použije, jen když si přidáte vlastní klíč.
- Slovo se překládá uvnitř věty: Totéž slovo znamená v různých větách něco jiného, proto překladač nejdřív dostane celý řádek.
- Titulky kreslím znovu, neupravuji původní: Každý přehrávač má titulky jinak. Ve vlastní vrstvě může myš zachytit každé slovo.

## Omezení

- Potřebuje Chrome 138 nebo novější na počítači a první stažení jazyka trvá minuty.
- Automatické testy nespouštějí prohlížeč. Skutečné weby s videi kontroluji ručně.
- Předčítání slova může použít hlas od Googlu a to jedno slovo se pak odešle Googlu.

## Technologie

JavaScript, Chrome Extensions MV3, Translator API, Prompt API, Gemini Nano, Node.js, Python

## Odkazy

- Otevřít v Chrome Web Store: https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf
- Kód na GitHubu: https://github.com/noffybtw/subtitle-translator-extension
- Jak funguje, Habr (rusky): https://habr.com/ru/articles/1087092/
- Chyba v Chromu, Habr (rusky): https://habr.com/ru/articles/1092872/
- Stránka: https://yaroslavkostyk.space/cs/work/subtitle-translator/
