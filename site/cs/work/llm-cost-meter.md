# LLM Cost Meter

Z čeho se skládá účet za AI, 2026, Otevřený kód

Jedna tabulka z logů o používání AI: kolik stál který model, den a projekt.

## Úkol

Tým volá modely Claude a OpenAI ze skriptů, agentů i z příkazové řádky. Logy existují, ale nikdo neumí říct, z čeho se účet skládá.

## Co jsem postavil

Nástroji ukážete složku s logy. Rozpozná čtyři formáty, z každého volání udělá stejný typ záznamu a tokeny vynásobí podle ceníku. U každé ceny je uvedená stránka, odkud pochází, a datum, kdy byla opsána. Výsledkem je tabulka, graf a soubor CSV. Model bez ceny se vypíše jako neoceněný, nikdy se nepočítá jako nula.

## Výsledek

Nástroj pracuje offline a sám žádný model nevolá. Na ukázkových logách, které jsem si vymyslel, sečte volání na 0,18 USD a vypíše jediný model, pro který nemá cenu.

## Jak to funguje

1. Logy o používání: Z Claude Code, Claude API a dvou API od OpenAI
2. Jednotný záznam: Model, den, projekt a tokeny podle druhu
3. Ceník: Každá cena má zdrojovou stránku a datum
4. Výpočet: Přesné desetinné součty, neznámé modely zvlášť
5. Tabulka, graf, CSV: Součty podle modelu, dne a projektu

## Čísla

- 0: volání modelu, jen čte logy a počítá (https://github.com/noffybtw/llm-cost-meter/blob/main/docs/RESULTS.md)
- 86: automatických testů (https://github.com/noffybtw/llm-cost-meter/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Neznámá cena není nula: S tichou nulou by součet vypadal úplný. V přísném režimu běh neprojde, dokud se cena nedoplní.
- Každý formát má vlastní pravidlo pro cache: OpenAI počítá tokeny z cache do vstupu, Anthropic ne. Společné pravidlo by část tokenů započítalo dvakrát.
- Ceny jsou v souboru s datem: Každý si může cenu ověřit na zdrojové stránce a zastaralá se snadno pozná.

## Omezení

- Ukázkové logy jsou vymyšlené a formáty API pocházejí z dokumentace, ne ze zachycených volání.
- Ceny zastarávají. Stránky s ceníky se samy znovu nenačítají.
- Počítá se jen se standardními sazbami, bez cen pro dávkové a prioritní zpracování.

## Technologie

Python, SVG, CSV, TOML, pytest, hypothesis, GitHub Actions

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/llm-cost-meter
- Naměřené výsledky: https://github.com/noffybtw/llm-cost-meter/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/llm-cost-meter/
