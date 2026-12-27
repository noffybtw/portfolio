# Jak pracuji

Tři pravidla, podle kterých pracuji. Níže uvidíte každé v akci a můžete otevřít projekty, kde ho používám.

## Nejdřív levné řešení

Když úloha může běžet jako obyčejný skript podle plánu, běží jako skript. Model volám jen tam, kde je potřeba něčemu porozumět.

Čtyři úkoly pro nick!: kontroly, zálohy a sběr dat jdou do obyčejných skriptů, jen zpráva psaná běžnou řečí jde k modelu.

Kde ho používám:

- [nick!](https://yaroslavkostyk.space/cs/work/nick/): Nejdřív skript, potom model. Kontroly, zálohy a sběr dat jsou obyčejné skripty podle plánu. Model volám, jen když je potřeba něčemu porozumět.
- [IGWatch](https://yaroslavkostyk.space/cs/work/igwatch/): Vůbec žádný model. Porovnat dva seznamy zvládne obyčejný kód. Model by tu přidal jen náklady a chyby.
- [Prompt Regression Action](https://yaroslavkostyk.space/cs/work/prompt-regression-action/): Na GitHubu se model nevolá. Kontrola nepotřebuje API klíč, neplatí za volání modelu a výsledek je pokaždé stejný.

## Hotovo znamená doloženo

Ke každému „hotovo“ patří výstup příkazu, soubor nebo snímek obrazovky. Co se ověřit nedalo, to otevřeně řeknu.

Dva běhy stejných kontrol. V prvním projdou data, částky a identifikátory, zpětné načtení hotového souboru selže a smlouva se zastaví. Po opravě projdou všechny čtyři a smlouva pokračuje.

Kde ho používám:

- [Agent Eval Harness](https://yaroslavkostyk.space/cs/work/agent-eval-harness/): Chybějící případ platí za neúspěch. Jinak by běh, který přeskočí nejtěžší případ, vypadal lépe než poctivý.
- [Tests That Lie](https://yaroslavkostyk.space/cs/work/lying-tests-mutation-check/): Rozbít kód a tím prověřit test. Je to jediný přímý důkaz, že test vůbec umí selhat.
- [Docs Agent Demo](https://yaroslavkostyk.space/cs/work/docs-agent-demo/): Hotové soubory se čtou zpět. Údaj se v PDF může ztratit nebo poškodit. Při vývoji tahle kontrola přesně takovou chybu našla.

## Agenti píšou, já kontroluji

Navrhuji architekturu, akceptační testy a limity nákladů. Kód píšou agenti Claude Code a já ho kontroluji, než jde ven.

Tři listy: agent napíše kód, já ho přečtu a označím jeden řádek, opravená verze jde ven.

Kde ho používám:

- [Webové studio s agenty](https://yaroslavkostyk.space/cs/work/web-studio/): Každý dopis odesílá člověk. Špatné jméno nebo slib, který nemůžu splnit, by stály víc než pár minut kontroly.
- [MCP Server Toolkit](https://yaroslavkostyk.space/cs/work/mcp-server-toolkit/): Potvrzení hlídá server, ne prompt. Větu v promptu může model přehlédnout. Kontrolu v kódu neobejde.
- [Failover LLM Client](https://yaroslavkostyk.space/cs/work/failover-llm-client/): Peníze rezervovat před voláním. Když jeden limit sdílí víc programů, kontrola až po volání přichází pozdě.

- Stránka: https://yaroslavkostyk.space/cs/how-i-work/
