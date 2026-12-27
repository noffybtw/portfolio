# RAG over Company Docs

Odpovědi z firemních PDF i se zdrojem, 2026, Otevřený kód, smyšlená data

Zaměstnanec dostane odpověď z firemních PDF i s dokumentem a stránkou. Když v nich není, dozví se to.

## Úkol

Zaměstnanci se ptají, kolik mají dovolené nebo kolik smí stát služební cesta. Odpověď je někde v hromadě firemních PDF a chatbot, který hádá, k tomu jen přidá chybné odpovědi.

## Co jsem postavil

PDF se rozdělí na krátké pasáže, každá je z jediné stránky, takže zdroj vždy ukazuje na jedno místo. Dotaz se hledá dvakrát, podle přesných slov a podle významu, a oba seznamy se spojí. Model píše odpověď jen z pěti nejlepších pasáží. Obyčejný kód pak ověří, že se každá citovaná pasáž opravdu našla. Pokud ne, uživatel místo odpovědi dostane odmítnutí.

## Výsledek

Na 12 směrnicích vymyšlené firmy byla správná pasáž mezi prvními pěti u všech 34 testovacích dotazů, které odpověď mají. V živém běhu s 15 dotazy oba modely Claude odpověděly na 12 ze správného zdroje a odmítly 3, na které dokumenty odpověď nemají.

## Jak to funguje

1. Firemní PDF: Rozdělené na pasáže, každá z jediné stránky
2. Dvojí hledání: Podle přesných slov (BM25) a podle významu (embeddingy)
3. Nejlepší pasáže: Oba seznamy se spojí podle pořadí, zůstane prvních pět
4. Odpověď (volání modelu): Jen z těchto pasáží a s citacemi
5. Kontrola zdroje: Zdroj, který se nenašel, změní odpověď v odmítnutí

## Čísla

- 34/34: testovacích dotazů se správnou pasáží mezi prvními pěti (https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md)
- 15/15: dotazů správně zodpovězených nebo odmítnutých v živém běhu (https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md)
- 146: automatických testů (https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Hledání a odpovědi měřím zvlášť: U chybné odpovědi pak vidím, jestli se pasáž nenašla, nebo ji model špatně pochopil.
- Dvě hledání místo jednoho: Přesná slova zachytí zkratky a názvy měst. Význam zachytí „volno“ tam, kde dokument píše „dovolená“.
- Poslední slovo má kód: Odpověď bez zdroje nebo se zdrojem, který se nenašel, se k uživateli nedostane.

## Omezení

- Dokumenty i dotazy jsem psal sám, na skutečných firemních souborech tedy výsledek bude nejspíš horší.
- Kontrola dokládá, že se citovaná pasáž našla, ne že větu opravdu podporuje.
- Naskenovaná PDF a stránky s více sloupci jsem netestoval.

## Technologie

Python, SQLite FTS5, numpy, fastembed, PyMuPDF, pydantic, Claude, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/rag-over-company-docs
- Naměřené výsledky: https://github.com/noffybtw/rag-over-company-docs/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/rag-over-company-docs/
