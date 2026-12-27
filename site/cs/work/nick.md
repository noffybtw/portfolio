# nick!

15 AI agentů na vlastním serveru, 2026, Denně v provozu, neveřejný kód

Můj tým 15 AI agentů v Telegramu: každý den za mě vyřizuje e-maily, úkoly, kód, rešerše a dokumenty.

## Úkol

Vedu sám několik projektů. Pošta, kód, rešerše, dokumenty i finance potřebují pozornost každý den a jeden chat s jedním asistentem se v tom ztratí.

## Co jsem postavil

Pošlu v Telegramu text nebo hlasovou zprávu. Koordinátor nick! rozhodne, kdo se úkolu ujme: vývoj, web, video, obchod, rešerše, finance nebo dokumenty. Každý agent má vlastní roli, pravidla a paměť. Dlouhé úlohy běží na pozadí a ozvou se, když skončí. Skripty podle plánu hlídají poštu a připravují přehledy. Když účet Claude narazí na limit, práce přejde na jiný.

## Výsledek

Všech 15 agentů běží každý den na mém vlastním Linux serveru. Systém pracuje s mými soukromými účty, jeho kód proto není veřejný. Dvě části jsou otevřené: durable-agent-jobs a openclaw-guardrail-plugins.

## Jak to funguje

1. Zpráva v Telegramu: Text nebo hlasová zpráva z mého telefonu
2. Převod řeči na text (volání modelu): Jen u hlasových zpráv
3. Koordinátor (volání modelu): nick! vybere agenta, který se úkolu ujme
4. Specializovaný agent (volání modelu): Podívá se do své paměti a úkol udělá
5. Úloha na pozadí: Přežije restart agenta, na konci se ozve
6. Můj souhlas: Dopisy klientům a platby čekají na mě

## Čísla

- 15: agentů s vlastní rolí, každý den v provozu
- 3: účty Claude, které se při vyčerpání limitu střídají
- 250+: skriptů v Pythonu, o které se agenti opírají

## Rozhodnutí

- Nejdřív skript, potom model: Kontroly, zálohy a sběr dat jsou obyčejné skripty podle plánu. Model volám, jen když je potřeba něčemu porozumět.
- Hledání v paměti zůstává na serveru: Kombinuje význam a přesná slova (embeddingy a BM25) v SQLite s lokálním modelem, takže nepotřebuje placenou službu.
- S limity se počítá předem: Práce přejde na jiný účet Claude a úlohy, které spadly na limitu, se po jeho obnovení spustí znovu.

## Omezení

- Je postavený pro jednoho člověka, pro mě. Nemá uživatelské účty ani přístupová práva pro tým.
- Když jsou na limitu všechny účty, práce modelů čeká na jeho obnovení. Dál běží jen obyčejné skripty.
- Testovací případy odhalí známé chyby v odpovědích agentů. Nezaručí, že je správně každý fakt.

## Technologie

Claude, OpenClaw, Claude Code, Python, MCP, SQLite, Telegram Bot API, Linux

## Odkazy

- durable-agent-jobs na GitHubu: https://github.com/noffybtw/durable-agent-jobs
- Kontrolní pluginy na GitHubu: https://github.com/noffybtw/openclaw-guardrail-plugins
- Stránka: https://yaroslavkostyk.space/cs/work/nick/
