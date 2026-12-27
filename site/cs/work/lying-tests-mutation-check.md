# Tests That Lie

Odhalí testy, které nic nehlídají, 2026, Otevřený kód

Dva testy procházely i na rozbitém kódu. Přepsal jsem je a doložil, že nové verze chyby zachytí.

## Úkol

Zelené testy uklidní celý tým. Tyhle dva zůstaly zelené, i když kód přestal vracet telefonní číslo a přestal ukládat jméno.

## Co jsem postavil

Zjistil jsem, proč oba testy chyby přehlédnou, a přepsal je. Každé pole má teď vlastní hodnotu a uložený záznam se přečte zpátky a porovná celý. Skript pak v kopii kódu schválně udělá jednu a potom druhou chybu a pokaždé pustí staré i nové testy.

## Výsledek

S kteroukoli z obou chyb staré testy dál procházejí, ale jeden ze dvou nových selže, takže se na chybu přijde. Z toho mám pravidlo pro agenty: test, který projde i na rozbitém kódu, se nepočítá.

## Jak to funguje

1. Funkční kód: Staré i nové testy projdou
2. Záměrná chyba: Skript v čerstvé kopii odstraní jeden řádek
3. Staré testy: Dál procházejí, chyby si nikdo nevšimne
4. Nové testy: Selžou a ukážou, které pole chybí
5. Report: Uloží se celý výstup obou běhů

## Rozhodnutí

- Rozbít kód a tím prověřit test: Je to jediný přímý důkaz, že test vůbec umí selhat.
- Dát každému poli skutečnou hodnotu: Starý test neměl ve vzorku telefon, takže jeho ztráta vypadala stejně jako správné zkopírování.
- Přečíst zpátky, co se uložilo: Starý test se ptal jen na to, jestli se ukládání zavolalo, ne co v záznamu bylo.

## Omezení

- Dvě funkce a dvě chyby: je to ukázka postupu, ne nástroj pro celý projekt.
- Chyby jsem vybral ručně. Další skript nehledá.

## Technologie

JavaScript, Node.js, Vitest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/lying-tests-mutation-check
- Celý výstup kontroly: https://github.com/noffybtw/lying-tests-mutation-check/blob/main/MUTATION.md
- Stránka: https://yaroslavkostyk.space/cs/work/lying-tests-mutation-check/
