# Jak pracuji

Tři pravidla, podle kterých pracuji, a projekty, kde je používám.

## Nejdřív nízké náklady

Když úloha může běžet jako obyčejný skript podle plánu, běží jako skript. Model volám jen tam, kde je potřeba něčemu porozumět.

Čtyři úkoly pro nick!: kontroly, zálohy a sběr dat jdou do obyčejných skriptů, jen zpráva psaná běžnou řečí jde k modelu.

Tři projekty, kde má přednost skript.

- [nick!](https://yaroslavkostyk.space/cs/work/nick/): Poštu hlídá skript. Poštu hlídají skripty. Model se volá, jen když je co pochopit, třeba hlasová zpráva.
- [IGWatch](https://yaroslavkostyk.space/cs/work/igwatch/): Vůbec žádný model. Porovnat dva seznamy zvládne obyčejný kód. Model by tu přidal jen náklady a chyby.
- [Prompt Regression Action](https://yaroslavkostyk.space/cs/work/prompt-regression-action/): Na GitHubu se model nevolá. Kontrola nepotřebuje API klíč, neplatí za volání modelu a výsledek je pokaždé stejný.

## Hotovo znamená doloženo

Ke každému „hotovo“ patří výstup příkazu, soubor nebo snímek obrazovky. Co se ověřit nedalo, to otevřeně řeknu.

Nakreslená smlouva a čtyři kontroly. Když ve smlouvě chybí jeden údaj, zpětné načtení hotového souboru selže a smlouva se zastaví. S údajem na místě projdou všechny čtyři a smlouva jde k podpisu.

Tři projekty, kde se hotovo musí dokázat.

- [Agent Eval Harness](https://yaroslavkostyk.space/cs/work/agent-eval-harness/): Chybějící případ platí za neúspěch. Jinak by běh, který přeskočí nejtěžší případ, vypadal lépe než poctivý.
- [Tests That Lie](https://yaroslavkostyk.space/cs/work/lying-tests-mutation-check/): Rozbít kód a tím prověřit test. Je to jediný přímý důkaz, že test vůbec umí selhat.
- [Docs Agent Demo](https://yaroslavkostyk.space/cs/work/docs-agent-demo/): Hotové soubory se čtou zpět. Údaj se v PDF může ztratit nebo poškodit. Při vývoji tahle kontrola přesně takovou chybu našla.

## Agenti píšou, já kontroluji

Navrhuji architekturu, akceptační testy a limity nákladů. Kód píšou agenti Claude Code a já ho kontroluji, než jde ven.

Agent napíše čtyři řádky kódu, vy je zkontrolujete a vrátíte ten, který přichází moc brzy, a teprve pak jde kód ven.

Po jednom mém rozhodnutí ze tří projektů. Ve všech třech kód napsali agenti Claude Code a já ho zkontroloval.

- [MCP Server Toolkit](https://yaroslavkostyk.space/cs/work/mcp-server-toolkit/): Bez potvrzení se nic nesmaže. Server maže jen po jasném potvrzení. Hlídá to jeho vlastní kód, ne prompt.
- [RAG over Company Docs](https://yaroslavkostyk.space/cs/work/rag-over-company-docs/): Hledání a odpovědi měřím zvlášť. U chybné odpovědi pak vidím, jestli se pasáž nenašla, nebo ji model špatně pochopil.
- [LLM Cost Meter](https://yaroslavkostyk.space/cs/work/llm-cost-meter/): Neznámá cena není nula. S tichou nulou by součet vypadal úplný. V přísném režimu běh neprojde, dokud se cena nedoplní.

- Stránka: https://yaroslavkostyk.space/cs/how-i-work/
