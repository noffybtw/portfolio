# n8n + Python Lead Agent

Třídí nové obchodní poptávky, 2026, Otevřený kód, smyšlená data

Nové poptávky z webového formuláře dostanou skóre a řádek v tabulce, ty dobré i návrh odpovědi.

## Úkol

Obchodní tým dostává poptávky z webového formuláře a ztrácí čas ručním tříděním. Vážný zájemce je ve stejném seznamu jako studentská práce a reklamní nabídka.

## Co jsem postavil

Formulář pošle poptávku do workflow v n8n. To se zeptá mé malé služby v Pythonu, kde model určí skóre, segment a důvod. Pevná pravidla potom ověří, že jsou vyplněná povinná pole. Poptávka se zapíše do tabulky jako vhodná, nebo nevhodná a k té dobré vznikne návrh odpovědi. Když některý krok selže, řádek dostane stav „ke kontrole“ nebo formulář jasnou chybu, takže se žádná poptávka neztratí.

## Výsledek

V posledním živém běhu dostalo odpověď všech 20 vymyšlených poptávek a 18 z 20 rozhodnutí se shodovalo s mým hodnocením, typicky zhruba za 4 sekundy na poptávku. Tabulka i poštovní server jsou místní náhrady, skutečnému zákazníkovi se nic neposlalo.

## Jak to funguje

1. Webový formulář: Nová poptávka přijde do workflow v n8n
2. Kontrola duplicit: Stejná poptávka poslaná dvakrát dá jeden řádek a jeden návrh
3. Skóre (volání modelu): Model určí skóre, segment a důvod
4. Pravidla: Bez jména, firmy, velikosti nebo rozpočtu neprojde
5. Řádek v tabulce: Vhodná, nevhodná nebo ke kontrole
6. Návrh odpovědi: Pro obchodní tým, jen od 60 bodů

## Čísla

- 20/20: vymyšlených poptávek zodpovězených v živém běhu (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)
- 18/20: rozhodnutí ve shodě s mým hodnocením, stejný běh (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)
- 4,1 s: medián času na poptávku i s voláním modelu (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)
- 173: automatických testů (https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md)

## Rozhodnutí

- n8n řídí postup, Python jen hodnotí: Větvení, tabulka i pošta zůstávají v n8n vidět a dají se tam upravit. Hodnocení je kód, který otestuji offline.
- O tom, kdo projde, nerozhoduje model: Poptávka, která si ve zprávě řekne o nejvyšší skóre, bez povinných polí stejně neprojde.
- Jedna oprava, potom pravidla: Když model dvakrát nedodrží formát odpovědi, poptávku ohodnotí pevná pravidla a v řádku je to vidět.

## Omezení

- Všech 20 poptávek je vymyšlených, anglických a jasně napsaných. Skutečné budou méně přehledné.
- Místo Google Sheets a e-mailu běží místní náhrady. Přechod na skutečné služby je popsaný, ale nevyzkoušel jsem ho.
- Každá verze promptu má jeden živý běh, rozptyl mezi běhy tedy změřený není.

## Technologie

n8n, Python, FastAPI, pydantic, SQLite, Claude, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/n8n-plus-python-agent
- Naměřené výsledky: https://github.com/noffybtw/n8n-plus-python-agent/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/n8n-plus-python-agent/
