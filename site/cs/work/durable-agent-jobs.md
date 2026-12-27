# Durable Agent Jobs

Dlouhé úlohy, které agent neztratí, 2026, Otevřený kód

Dlouhé úlohy běží na pozadí i bez AI agenta a každá ho probudí, když skončí.

## Úkol

Agent spustí úlohu na hodinu a sám mezitím skončí nebo se restartuje. O výsledku se pak nedozví, nebo se ho dozví dvakrát a stejnou práci udělá znovu.

## Co jsem postavil

Agent spustí příkaz přes djobs. Linux ho provozuje jako samostatnou službu, takže běží dál, i když agent skončí. Malý obalový skript uloží výstup a to, jak úloha dopadla. Časovač pak hledá úlohy, které doběhly, selhaly nebo zmizely, a agenta probudí. Když se to nepovede, zkouší to znovu po 15 minutách, později každou hodinu, a po 48 hodinách to vzdá.

## Výsledek

Všech 12 kombinací toho, jak může úloha skončit a jak může dopadnout probuzení, prošlo na skutečném Linuxu. Úlohy byly skutečné, čekání mezi pokusy běželo na simulovaných hodinách.

## Jak to funguje

1. Start: Agent předá příkaz
2. Úloha na pozadí: systemd ji provozuje odděleně od agenta
3. Výsledek na disku: Výstup a způsob, jak skončila
4. Kontrola: Časovač najde úlohy, které skončily nebo zmizely
5. Probuzení: Při neúspěchu se opakuje, po přijetí už ne

## Čísla

- 12/12: kombinací konce úlohy a probuzení prošlo na skutečném Linuxu (https://github.com/noffybtw/durable-agent-jobs/blob/main/docs/RESULTS.md)
- 159: automatických testů (https://github.com/noffybtw/durable-agent-jobs/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Pomalé „ano“ platí jako doručené: Po druhém probuzení by agent stejný výsledek zpracoval znovu. Kvůli téhle chybě projekt vznikl.
- Úloha sama zapíše, jak skončila: Linux skončenou úlohu hned zapomene a pak hlásí úspěch i u té, která selhala.
- Nedostupné neznamená ztracené: Když se systému nelze zeptat, kontrola to ohlásí a nespustí falešný poplach u každé úlohy.

## Omezení

- Funguje jen na Linuxu se systemd a běžící úloha nepřežije restart serveru.
- Právě jedno probuzení neslibuji: když kontrolu něco ukončí uprostřed, může se opakovat.
- Když příjemce zprávu přijme a pak ji ztratí, znovu se neposílá.

## Technologie

Python, Linux, systemd, Webhooks, pytest, hypothesis

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/durable-agent-jobs
- Naměřené výsledky: https://github.com/noffybtw/durable-agent-jobs/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/durable-agent-jobs/
