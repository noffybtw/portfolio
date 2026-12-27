# Ad Traffic Quality Scoring

Najde kliky na reklamu, které nejsou od lidí, 2026, Otevřený kód, smyšlená data

Ukáže, které zdroje reklamy posílají falešné kliky, čím je každý klik podezřelý a který zdroj pozastavit.

## Úkol

Firma platí za kliky na reklamu z několika zdrojů a část z nich dělají programy, ne lidé. Někdo musí rozhodnout, který zdroj zastavit, a potřebuje důvody, které si může ověřit.

## Co jsem postavil

Program načte kliky a každou IP adresu hned zkrátí, celá se nikdy neuloží. Pravidla dají každému kliku skóre a důvody, třeba že byl použit dvakrát. Kód pak spočítá podíl špatných kliků u každého zdroje a rozhodne: ponechat, sledovat, nebo pozastavit. Model ke každému zdroji napíše krátkou poznámku a kód porovná každé číslo v ní s tabulkou. Chybnou poznámku nechá jednou opravit, pak ji nahradí šablonou.

## Výsledek

Na vymyšlených datech bylo z každých 100 kliků označených za neplatné opravdu neplatných 94 a běžnou špičku kampaně program nechal být. Data i pravidla jsem psal sám, o skutečném provozu to tedy nevypovídá.

## Jak to funguje

1. Kliky: Při vstupu se ověří, IP adresy se zkrátí
2. Pravidla: Každý klik dostane skóre a důvody
3. Verdikt: Kód u zdroje určí: ponechat, sledovat, pozastavit
4. Poznámka (volání modelu): Model zdroj popíše v několika větách
5. Kontrola čísel: Číslo, které není v tabulce, neprojde

## Čísla

- 0/600: kliků běžné špičky kampaně označeno chybně, vymyšlená data (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)
- 0,94: přesnost u neplatných kliků, vymyšlená data (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)
- 10/10: poznámek modelu přijato hned, živě, druhá verze promptu (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)
- 187: automatických testů (https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Pravidla místo trénovaného modelu: Každé skóre má důvody, které si může ověřit ten, kdo reklamu platí.
- Kód rozhoduje, model popisuje: Žádný text nemůže zdroji vylepšit verdikt.
- Malé zdroje nesoudím ukvapeně: Z pár kliků nejde nic říct jistě, zdroj proto dostane „sledovat“, a ne „pozastavit“.

## Omezení

- Pravidla zachytí jen vzory, které popisují. Nové druhy falešných kliků projdou.
- S prvním promptem neprošla napoprvé žádná z 10 poznámek: 3 se opravily a 7 nahradila šablona.
- Někteří skuteční lidé vypadají podezřele, třeba ti, kdo používají VPN.

## Technologie

Python, FastAPI, pydantic, Claude, pytest, hypothesis

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/ad-traffic-quality-scoring
- Naměřené výsledky: https://github.com/noffybtw/ad-traffic-quality-scoring/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/ad-traffic-quality-scoring/
