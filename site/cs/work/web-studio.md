# Webové studio s agenty

Od nalezení klienta k ukázkovému webu, 2026, Vlastní nástroj, pozastaveno

Agenti najdou malé firmy se slabým webem, připraví jim dopis a postaví ukázkový web. Všechno kontroluji já.

## Úkol

Nabízet weby malým firmám je hlavně příprava: firmu najít, ověřit kontakty, napsat jí a ukázat něco konkrétního.

## Co jsem postavil

Jeden agent hledá malé firmy a ověřuje, že jejich kontakty fungují. Každá firma má řádek ve společné tabulce, takže nikomu nepíšeme dvakrát. Druhý agent připraví první dopis v jazyce klienta. Třetí postaví pro firmu ukázkový web. Než něco odejde, dopis si přečtu, web otevřu a odesílám to já.

## Výsledek

Celý řetězec funguje, od hledání po ukázkový web, který se dá předvést. Je to můj vlastní proces, teď pozastavený, a čísla o prodeji k němu neuvádím.

## Jak to funguje

1. Najít firmu (volání modelu): Agent na rešerše ověří web i kontakty
2. Tabulka klientů: Jeden řádek na firmu v Google Sheets
3. První dopis (volání modelu): Návrh napíše obchodní agent
4. Ukázkový web (volání modelu): Webový agent ho postaví pro danou firmu
5. Má kontrola: Přečtu, otevřu, opravím a teprve pak odešlu

## Rozhodnutí

- Každý dopis odesílá člověk: Špatné jméno nebo slib, který nemůžu splnit, by stály víc než pár minut kontroly.
- Ukázkový web řekne víc než nabídka: Majitel na stránce vidí vlastní firmu, takže je hned o čem mluvit.
- Jedna tabulka pro všechny agenty: Drží stav každé firmy, takže si ho žádný agent nemusí pamatovat.

## Omezení

- Nejpomalejší je má kontrola, takže proces nezvládne stovky firem týdně. Je to záměr.
- Ukázkový web jen otevírá jednání. Skutečné texty a fotky musí dodat klient.

## Technologie

Claude Code, OpenClaw, HTML, CSS, JavaScript, Google Sheets API

## Odkazy

- Stránka: https://yaroslavkostyk.space/cs/work/web-studio/
