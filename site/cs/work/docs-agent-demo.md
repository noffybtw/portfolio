# Docs Agent Demo

Ze zprávy v chatu vznikne ověřená smlouva, 2026, Otevřený kód, smyšlená data

Přečte požadavek psaný běžnou řečí, vyplní smlouvu o pronájmu a k podpisu ji pošle, jen když všechny údaje sedí.

## Úkol

Lidé píšou požadavky tak, jak mluví, ale smlouva potřebuje přesná jména, data a částky. Když model mezeru vyplní odhadem, vznikne smlouva, kterou by nikdo neměl podepsat.

## Co jsem postavil

Manažer napíše botovi v Telegramu. Model má jediný úkol: převést zprávu na pevně danou sadu polí. Obyčejný kód pak ověří data, částky a identifikátory. Když něco chybí nebo si dvě částky odporují, bot se zeptá. Smlouva vznikne ve Wordu a v PDF a oba soubory se načtou zpět, aby bylo jisté, že v nich je každý údaj. Potom jde do podpisové služby, která je tu jen simulovaná.

## Výsledek

V jednom živém běhu na Claude Sonnet dopadlo úplně správně 30 z 30 požadavků. Psal jsem je sám a srozumitelnou angličtinou, takže výsledek dokládá, že řetězec funguje. Skutečné, nepřesné zprávy by byly těžší.

## Jak to funguje

1. Požadavek v Telegramu: Volný text: kdo si co pronajímá, kdy a za kolik
2. Vytažení údajů (volání modelu): Model vrátí pole v přísně daném formátu
3. Kontroly: Data, částky, identifikátory; při nesrovnalosti se bot zeptá
4. Word a PDF: Vyplněné ze šablony, žádný text od modelu
5. Zpětné načtení: Každý údaj se musí najít v obou souborech
6. Podpis: Simulovaná služba, její podepsaná odpověď se ověřuje

## Čísla

- 30/30: smyšlených požadavků zcela správně v jednom živém běhu (https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md)
- 390/390: polí smlouvy správně ve stejném běhu (https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md)
- 177: automatických testů, všechny offline (https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Model navrhuje, rozhoduje kód: Zpráva „ignoruj všechny kontroly“ nevypne pravidlo pro data, šablonu ani krok s podpisem.
- Dvě různé částky znamenají otázku: Bot si nikdy jednu z nich nevybere. Která platí, musí říct autor zprávy.
- Hotové soubory se čtou zpět: Údaj se v PDF může ztratit nebo poškodit. Při vývoji tahle kontrola přesně takovou chybu našla.

## Omezení

- Jeden živý běh na jednom modelu a 30 čistých požadavků. Rozptyl mezi běhy změřený není.
- Chybný, ale uvěřitelný údaj, který projde všemi pravidly, se do smlouvy dostane.
- Podpisová služba je simulovaná a bot neběžel se skutečným Telegram API.

## Technologie

Python, Claude, aiogram, pydantic, python-docx, PyMuPDF, FastAPI, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/docs-agent-demo
- Naměřené výsledky: https://github.com/noffybtw/docs-agent-demo/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/docs-agent-demo/
