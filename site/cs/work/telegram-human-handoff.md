# Telegram Human Handoff

Bot podpory, který ví, kdy přestat, 2026, Otevřený kód

Odpovídá v Telegramu na běžné dotazy zákazníků a chat předá člověku, když by sám odpovídat neměl.

## Úkol

Malý obchod celý den dostává stejné dotazy na doručení a platbu. Ty zvládne bot, ale vrácení peněz, právní stížnost nebo problém s účtem potřebují člověka a bot to musí poznat.

## Co jsem postavil

Model napíše odpověď z pevně daných častých dotazů a uvede, jak si je jistý a které položky použil. O odeslání rozhodují má pravidla. Když odpověď neprojde, operátoři dostanou kartu s tlačítky Převzít a Uzavřít. Jeden z nich chat převezme a odpovídá přímo v Telegramu. Dokud se případ neuzavře, bot mlčí a žádný model se nevolá.

## Výsledek

V živém běhu na 20 vymyšlených zprávách se všech 10, které potřebovaly člověka, k člověku dostalo. Ze všech 20 rozhodnutí bylo správných 18, u 2 chybných odpověď citovala víc položek, než měla.

## Jak to funguje

1. Zpráva zákazníka: Přijde do bota v Telegramu
2. Kdo má chat?: Pokud ho má člověk, zpráva jde rovnou k němu
3. Odpověď (volání modelu): Z častých dotazů, s mírou jistoty a použitými položkami
4. Pravidla: Právo, peníze, bezpečnost nebo žádná shoda: člověk
5. Operátor: Převezme případ, odpoví ve vlákně a uzavře ho

## Čísla

- 10/10: zpráv pro člověka předaných člověku, živý běh (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)
- 18/20: správných rozhodnutí na vymyšlených zprávách, stejný běh (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)
- 1,7 s: průměrná doba jednoho volání modelu (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)
- 277: automatických testů (https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Model nerozhoduje sám: Může znít jistě, i když za odpovědí žádná položka není. Jednoduchá kontrola to zachytí pokaždé.
- Vadná odpověď jde k člověku: Druhý pokus by stál čas a peníze právě u zpráv, které jsou už tak neobvyklé.
- Bot neukládá, co lidé píšou: V databázi jsou jen ID, stavy, důvody a časy. K přežití restartu to stačí.

## Omezení

- Zatím běžel jen proti náhradě Telegramu, nikdy proti skutečné službě.
- Sebejistá odpověď, která cituje existující, ale nesprávnou položku, se přesto odešle.
- Seznamy slov v pravidlech jsou jen anglické. Ostatní formulace zůstávají na modelu.

## Technologie

Python, aiogram, pydantic, SQLite, PyYAML, Claude, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/telegram-human-handoff
- Naměřené výsledky: https://github.com/noffybtw/telegram-human-handoff/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/telegram-human-handoff/
