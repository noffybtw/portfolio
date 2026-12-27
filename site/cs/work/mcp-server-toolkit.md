# MCP Server Toolkit

Bezpečné nástroje pro AI asistenty, 2026, Otevřený kód

Umožní AI asistentovi pracovat s vašimi úkoly, ale chybné požadavky odmítne a bez potvrzení nic nesmaže.

## Úkol

AI asistent, který smí měnit skutečná data, občas pošle špatnou hodnotu nebo smaže něco jiného, než měl. Nástroje, které používá, tomu musí samy zabránit a vysvětlit, co bylo špatně.

## Co jsem postavil

Každé volání jde stejnou cestou. Server nejdřív zkontroluje vstup. Pokud akce něco maže, vyžaduje navíc příznak potvrzení. Teprve potom nástroj proběhne a zkontroluje se i jeho výsledek. Chyba se vrátí jako krátká zpráva, co opravit, nikdy ne jako interní detaily. Na této cestě jsem postavil dva servery, jeden pro místní úkoly a jeden pro Todoist, a testovací program, který volá každý nástroj.

## Výsledek

Claude Code použil server s úkoly v jednom živém běhu: všech 5 připravených požadavků dopadlo podle očekávání a smazání bez potvrzení server odmítl. Server pro Todoist je otestovaný jen proti náhradě, ne proti skutečné službě.

## Jak to funguje

1. AI asistent (volání modelu): Model vybere nástroj, mimo tento server
2. Kontrola vstupu: Neznámá pole a špatné typy server odmítne
3. Potvrzení: Smazání vyžaduje confirm=true
4. Nástroj: Úkoly v SQLite nebo Todoist, s omezeným počtem pokusů
5. Odpověď: Ověřený výsledek nebo chyba s radou, co opravit

## Čísla

- 5/5: živých požadavků z Claude Code dopadlo podle očekávání (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)
- 19/19: offline volání serveru s úkoly s očekávanou odpovědí (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)
- 13/13: offline volání serveru pro Todoist, proti náhradě (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)
- 198: automatických testů (https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Jedna cesta pro všechny nástroje: Nový nástroj dostane kontroly i chybové zprávy bez další práce.
- Potvrzení hlídá server, ne prompt: Větu v promptu může model přehlédnout. Kontrolu v kódu neobejde.
- Pár pokusů a pak jasná odpověď: Když je Todoist přetížený, asistent dostane odpověď „zkuste to později“ a nečeká donekonečna.

## Omezení

- Potvrzení dokládá, že příznak nastavil model, ne že souhlasil člověk.
- Jeden živý běh s pěti požadavky a jedním modelem, bez opakování.
- Skryté pokyny v popisech nástrojů hledá seznam vzorů, přeformulovaný pokyn tedy projde.

## Technologie

Python, MCP, pydantic, SQLite, Todoist API, JSON Schema, Claude Code, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/mcp-server-toolkit
- Naměřené výsledky: https://github.com/noffybtw/mcp-server-toolkit/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/mcp-server-toolkit/
