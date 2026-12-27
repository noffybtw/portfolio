# Prompt Regression Action

Kontrola změn promptů na GitHubu, 2026, Otevřený kód

Nepustí do provozu úpravu promptu, která pokazí dosud správné odpovědi.

## Úkol

Někdo upraví v promptu jedinou větu. Běžné testy zůstanou zelené, ale AI začne odpovídat v jiném formátu nebo vynechá fakt a zákazníci si toho všimnou jako první.

## Co jsem postavil

Tým má vedle promptu uložené vzorové zprávy. Příkaz na počítači vývojáře se u každé jednou zeptá modelu a odpověď uloží. GitHub pak u každého pull requestu porovná uložené odpovědi s pravidly: povinná slova, formát, délka. Když se prompt změnil a odpovědi nikdo nenahrál znovu, kontrola také neprojde a napíše, jak je nahrát.

## Výsledek

Na 10 vymyšlených zprávách pro podporu projde dobrý prompt ve všech 10 případech. Když jsem odstranil pokyn odpovídat v JSON, prošly jen 2 z 10 a kontrola selhala. Odpovědi pocházejí z jednoho živého nahrávání s Claude.

## Jak to funguje

1. Nahrání (volání modelu): Na vašem počítači, jedna odpověď modelu na příklad
2. Pull request: Někdo změní prompt
3. Jsou aktuální?: Změněný prompt bez nových odpovědí neprojde
4. Pravidla: Slova, formát a délka každé uložené odpovědi
5. Výsledek: Tabulka v běhu pull requestu, prošlo nebo ne

## Čísla

- 2/10: případů projde s promptem, který jsem schválně pokazil (https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md)
- 10/10: případů projde s dobrým promptem po uvolnění jednoho pravidla (https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md)
- 155: automatických testů (https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Na GitHubu se model nevolá: Kontrola nepotřebuje API klíč, neplatí za volání modelu a výsledek je pokaždé stejný.
- Chybějící odpověď je chyba: Každá úprava promptu staré odpovědi zneplatní, takže neověřený prompt potichu neprojde.
- Jednoduchá pravidla místo AI porotce: Každý v týmu si přečte, proč případ neprošel.

## Omezení

- Pravidla hlídají formu a fakta. Tón ani význam posoudit neumějí.
- Každá odpověď je nahraná jednou. Úspěch znamená, že je v pořádku tato odpověď, ne každá další.
- Jedno pravidlo jsem napoprvé napsal moc přísně, první kontrola dobrého promptu proto dala 9 z 10.

## Technologie

Python, GitHub Actions, JSON Schema, Claude, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/prompt-regression-action
- Naměřené výsledky: https://github.com/noffybtw/prompt-regression-action/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/prompt-regression-action/
