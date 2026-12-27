# Feedback to CRM

Mění recenze zákazníků v úkoly, 2026, Otevřený kód, smyšlená data

Každá recenze zákazníka dostane řešitele, termín a připravený další krok.

## Úkol

Obchod dostává recenze z recenzního portálu, z Googlu, z vlastního e-shopu a přes QR kódy na prodejnách a nikdo je nemá na starosti. Nespokojený zákazník čeká a stejná závada se vrací.

## Co jsem postavil

Všechny recenze se načtou v jednom formátu. Jedno volání modelu u každé určí náladu, téma a naléhavost a navrhne odpověď. Soubor s nastavením pak rozhodne, který tým případ dostane a do kdy. Program připraví úkol v Asaně, upozornění v Teams, návrh e-mailu nebo poznámku do CRM. Na konci je jednostránkový report pro vedení: čísla počítá kód, model jen formuluje zjištění.

## Výsledek

V 5 živých bězích na stejných 15 vymyšlených recenzích dostala každá recenze pokaždé stejný tým i stejnou naléhavost. Napojení na další systémy je simulované pomocí souborů, takže se nic neodesílá.

## Jak to funguje

1. Recenze: Ze čtyř zdrojů, převedené do jednoho formátu
2. Analýza (volání modelu): Nálada, téma, naléhavost a návrh odpovědi v jednom volání
3. Kontrola: Vadnou odpověď nahradí pravidla a report ji označí
4. Přidělení: Soubor s nastavením přiřadí tématu tým a termín
5. Akce: Úkol, upozornění, e-mail nebo poznámka do CRM jako soubory
6. Shrnutí (volání modelu): Model formuluje zjištění nad čísly z kódu

## Čísla

- 15/15: vymyšlených recenzí u stejného týmu ve všech 5 živých bězích (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)
- 5/5: živých analýz prošlo kontrolou formátu (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)
- 16: úkolů připravených v ukázce s předem danými odpověďmi modelu (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)
- 215: automatických testů (https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Model třídí, pravidla přidělují: Firma upravuje soubor s nastavením, ne prompt. Recenze si nemůže sama určit řešitele ani termín.
- Jedna nebo dvě hvězdy vždy znamenají úkol: I recenze, která AI přikazuje, aby ji označila za vyřízenou, skončí u člověka.
- Všechno se nejdřív uloží do souboru: Každý požadavek se dá přečíst a otestovat dřív, než se připojí skutečný systém.

## Omezení

- Stabilní neznamená správné: třídění zatím nikdo neporovnal s hodnocením člověka.
- Požadavky odpovídají veřejné dokumentaci, do skutečné Asany, Teams ani CRM se ale nikdy neposlaly.
- Skryté pokyny v recenzi zachytí seznam frází, jiná formulace tedy může projít.

## Technologie

Python, Claude, JSON Schema, HTML, Asana API, Microsoft Graph, Teams, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/feedback-to-crm-automation-demo
- Naměřené výsledky: https://github.com/noffybtw/feedback-to-crm-automation-demo/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/feedback-to-crm-automation-demo/
