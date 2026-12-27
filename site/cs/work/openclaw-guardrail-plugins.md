# OpenClaw Guardrail Plugins

Poslední kontrola před odesláním zprávy, 2026, Otevřený kód

Zkontroluje každou zprávu, kterou se AI agent chystá odeslat, a zachytí nefunkční odkazy, interní poznámky a příliš dlouhé odpovědi.

## Úkol

Agent, který píše lidem, občas pošle nefunkční odkaz, stránku textu místo dvou řádků nebo poznámku, která byla jen pro něj.

## Co jsem postavil

Mezi agentem a chatem jsou tři pluginy. První zruší texty, které nesmějí ven, třeba interní reporty a řídicí slova. Druhý počítá řádky, a když byla odpověď moc dlouhá, připomene to agentovi před další odpovědí. Třetí otevře odkazy a pod zprávu přidá krátkou poznámku, pokud odkaz nefunguje nebo vede jinam, než slibuje jeho text.

## Výsledek

Pluginy jsou open source a testy na vzorových zprávách prošly. U každé hlavní kontroly jsem kód schválně rozbil a ověřil, že test selže. Tato veřejná verze zatím neběžela na živém serveru OpenClaw.

## Jak to funguje

1. Odpověď agenta (volání modelu): Píše ji model, mimo pluginy
2. Únik interních textů: Interní poznámky a řídicí slova: zpráva se zruší
3. Kontrola délky: Moc dlouhá: připomínka pro příště
4. Kontrola odkazů: Otevře každý odkaz a ke špatnému přidá poznámku
5. Chat: Člověk dostane zkontrolovanou zprávu

## Čísla

- 179: automatických testů (https://github.com/noffybtw/openclaw-guardrail-plugins/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Únik se zruší, odkaz se jen označí: Kontrola odkazu se může splést a kvůli její chybě se nesmí ztratit dobrá odpověď.
- Soukromé adresy se nikdy neotevírají: Jinak by odkaz ve zprávě mohl server přimět, aby sáhl do vlastní sítě.
- Obyčejný kód, žádný druhý model: Kontrola nestojí žádné volání modelu a vždy vidím, proč se zpráva zastavila.

## Omezení

- Testováno se vzorovými událostmi pro jednu verzi OpenClaw, novější je může změnit.
- Když se text zruší, neodešlou se ani obrázky, které k němu patří.
- Fráze pro nefunkční stránky a nedoložená tvrzení jsou anglické. Jiné jazyky potřebují vlastní nastavení.

## Technologie

JavaScript, Node.js, OpenClaw, node --test, GitHub Actions

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/openclaw-guardrail-plugins
- Naměřené výsledky: https://github.com/noffybtw/openclaw-guardrail-plugins/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/openclaw-guardrail-plugins/
