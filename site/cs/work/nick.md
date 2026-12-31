# nick!

15 AI agentů na vlastním serveru, 2026, Denně v provozu, neveřejný kód

Můj tým 15 AI agentů v Telegramu: každý den za mě vyřizuje e-maily, úkoly, kód, rešerše a dokumenty.

## Úkol

Vedu sám několik projektů. Pošta, kód, rešerše, dokumenty i finance potřebují pozornost každý den a jeden chat s jedním asistentem se v tom ztratí.

## Co jsem postavil

Pošlu v Telegramu text nebo hlasovou zprávu a koordinátor nick! ji předá agentovi, do jehož práce patří; každý má vlastní roli, pravidla a paměť. Dlouhé úlohy běží na pozadí a ozvou se, když skončí.

## Výsledek

Pošta i úkoly ke mně teď chodí každý den v jednom chatu, za kterým stojí celý tým, a na hotové video potřebuji jen 15-20 minut svého času. Systém pracuje s mými soukromými účty, jeho kód proto není veřejný.

## Z jedné zprávy hotové PDF

Skutečný záznam z mého telefonu. Napíšu, kdo si co půjčuje, a nick! vyplní smlouvu, zkontroluje termíny i částky a pošle hotový soubor. Firmy i úkol jsou vymyšlené. Chat, agent i PDF jsou skutečné. Starší zprávy jsou zakryté, čekání je zkrácené.

- Podívat se na skutečný záznam: https://yaroslavkostyk.space/cs/work/nick/#film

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

- Nejdřív skript, potom model: Poštu hlídají a přehledy připravují skripty podle plánu; kontroly, zálohy a sběr dat běží stejně, bez modelu.
- Hledání v paměti zůstává na serveru: Kombinuje význam a přesná slova (embeddingy a BM25) v SQLite s lokálním modelem, takže nepotřebuje placenou službu.

## Omezení

- Je postavený pro jednoho člověka, pro mě. Nemá uživatelské účty ani přístupová práva pro tým.
- Když jsou na limitu všechny účty, práce modelů čeká na jeho obnovení. Dál běží jen obyčejné skripty.
- Testovací případy odhalí známé chyby v odpovědích agentů. Nezaručí, že je správně každý fakt.

## Technologie

Claude, OpenClaw, Claude Code, Python, MCP, SQLite, Telegram Bot API, Linux

## Odkazy

- Dlouhé úlohy na GitHubu: https://github.com/noffybtw/durable-agent-jobs
- Pojistky na GitHubu: https://github.com/noffybtw/openclaw-guardrail-plugins
- Stránka: https://yaroslavkostyk.space/cs/work/nick/
