# Agent Eval Harness

Testy pro AI agenty, 2026, Otevřený kód

Po každé změně odpoví agent na stejné testovací otázky. Když se odpovědi zhorší, vydání se zastaví.

## Úkol

Někdo změní prompt nebo model agenta a nikdo nepozná, jestli jsou odpovědi lepší, nebo horší, dokud si nepostěžuje zákazník.

## Co jsem postavil

Případy se jednou sepíšou do YAML souboru: otázka, fakta, která odpověď musí obsahovat, a fráze, které obsahovat nesmí. Nástroj spustí každý případ v čisté relaci a odpověď ohodnotí pravidly, potom druhým modelem v roli porotce a v případě potřeby člověkem. Brána porovná dva běhy a sestavení neprojde, když kvalita klesne nebo některý případ chybí.

## Výsledek

Na stejných 20 vymyšlených dotazech na podporu prošel první prompt ve 4 případech a přepracovaný v 18, měřeno naživo na Claude Sonnet. Běh s chybějícím případem branou neprojde, i když je všechno ostatní v pořádku.

## Jak to funguje

1. Případy v YAML: Otázka, povinná fakta, zakázané fráze
2. Testovaný agent (volání modelu): Každý případ v čisté relaci a s časovým limitem
3. Pravidla: Prosté kontroly: obsahuje, nesmí, délka, tvar JSON
4. Porotce (volání modelu): Druhý model hodnotí podle sepsaných kritérií
5. Report: Jeden HTML soubor: úspěšnost, cena, odezva
6. Brána v CI: Zastaví vydání při poklesu nebo chybějícím případu

## Čísla

- 18/20: vymyšlených případů s novým promptem prošlo, živý běh (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)
- 4/20: prošlo s prvním promptem na stejných případech (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)
- 12/12: verdiktů porotce se shoduje s mým hodnocením (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)
- 199: automatických testů samotného nástroje (https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Chybějící případ platí za neúspěch: Jinak by běh, který přeskočí nejtěžší případ, vypadal lépe než poctivý.
- Pravidla rozhodují před porotcem: Pravidlo je fakt. Odpověď se může porotci líbit, ale se zakázanou frází neprojde.
- Porotce odpovídá ve striktním JSON: Cokoli jiného je chyba porotce, nikdy ne úspěch.

## Omezení

- Každá verze promptu má jeden živý běh, rozptyl mezi opakovanými běhy tedy změřený není.
- Adaptéry pro Anthropic a OpenAI jsou otestované jen s mocky.

## Technologie

Python, pydantic, PyYAML, jinja2, pytest, hypothesis, GitHub Actions

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/agent-eval-harness
- Naměřené výsledky: https://github.com/noffybtw/agent-eval-harness/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/agent-eval-harness/
