# Polymarket Trading Agent

Agent, který obchoduje na predikčních trzích, 2026, Vlastní nástroj

Zkoumá dění ve světě, sám obchoduje na predikčním trhu a ke každému obchodu zapíše důvod.

## Úkol

Na predikčním trhu lidé obchodují s odhady, jak dopadnou skutečné události. Sledovat každý den zprávy i otevřené obchody zabere hodiny a ve spěchu si nikdo nezapíše, proč se tak rozhodl.

## Co jsem postavil

Agent se spouští podle plánu. Přečte si svá dřívější poučení, zkontroluje otevřené obchody, projde zprávy a rozhodne, jestli má k obchodu dobrý důvod. Často ho nemá a obchod vynechá. Pokyny zadávají skripty, které odmítnou každý obchod nad pevně danou velikost. Každý obchod se i s důvodem zapíše do deníku v Notionu a po uzavření agent doplní, v čem měl pravdu a v čem ne.

## Výsledek

Agent začínal na obchodování nanečisto a teď pracuje se skutečným vkladem, jednotlivé obchody neschvaluji. Výsledky tu nezveřejňuji a netvrdím, že vydělává.

## Jak to funguje

1. Spuštění podle plánu: Několikrát denně, bez zprávy ode mě
2. Otevřené obchody: Skripty porovnají účet s deníkem
3. Rešerše (volání modelu): Agent čte zprávy a porovnává zdroje
4. Rozhodnutí (volání modelu): Obchodovat, nebo vynechat, vždy s důvodem
5. Pokyn: Zadá ho skript v pevných limitech
6. Deník v Notionu: Důvod, výsledek a poučení

## Rozhodnutí

- Nejdřív nanečisto, potom se skutečným vkladem: Mohl jsem sledovat, jak agent pracuje, v době, kdy chyba nic nestála.
- Limity hlídají skripty: Model si může obchod sám zdůvodnit. Skript, který omezuje velikost obchodu, ale nepřemluví.
- Každý obchod má zapsaný důvod: Bez něj vypadá šťastný tip zpětně stejně jako dobré rozhodnutí.

## Omezení

- Je to můj vlastní experiment, ne produkt ani investiční doporučení.
- Model se může mýlit a znít přesvědčivě. Limit velikosti chybu zmenší, ale nezabrání jí.
- Závisí na cizích službách. Když trh změní své API, musí se nejdřív opravit skripty.

## Technologie

Claude, OpenClaw, Python, Polymarket API, Notion API, cron

## Odkazy

- Stránka: https://yaroslavkostyk.space/cs/work/polymarket-agent/
