# Table Booking Agent

Rezervuje stůl v restauraci přes chat, 2026, Otevřený kód

Agent napíše manažerovi restaurace v Telegramu a domluví stůl. Když něco neví, zeptá se mě.

## Úkol

Rezervace přes chat znamená spoustu drobných otázek: jiný čas, jméno, telefon. Agent, který si některou odpověď vymyslí, zarezervuje špatný stůl.

## Co jsem postavil

Agent píše z mého druhého účtu v Telegramu, textem i hlasovými zprávami. Model přečte konverzaci a navrhne odpověď. O tom, co smí odejít, rozhodne kód: čas platí, jen když ho manažer opravdu napsal, a telefon nebo jméno, které nikdo neuvedl, neprojde. Když něco chybí, agent se mě zeptá v samostatném botu a čeká. Na konci rezervaci jednou zopakuje.

## Výsledek

Offline projde 21 připravených konverzací. První skutečný chat skončil předčasně po chybě. Ve druhém se ho manažer snažil nachytat: počet hostů nezměnil a přiznal, že je AI. Oba přepisy jsou v repozitáři.

## Jak to funguje

1. Zpráva od manažera: Text nebo hlasová zpráva, jen z jednoho chatu
2. Převod řeči na text (volání modelu): Jen u hlasových zpráv
3. Porozumění (volání modelu): Model přečte konverzaci a navrhne odpověď
4. Pravidla v kódu: Zastaví časy, jména a čísla, která nikdo neuvedl
5. Otázka pro mě: Samostatný bot se zeptá na chybějící údaj
6. Odpověď (volání modelu): Text, nebo hlasová zpráva z hlasového modelu

## Rozhodnutí

- Zeptá se mě, nehádá: O jiném čase, jménu nebo telefonu rozhoduji já. K odpovědi stačí dvě tlačítka v botu.
- Každou zprávu před odesláním ověří kód: Zastavený návrh se jednou přepíše, potom ho nahradí bezpečná věta. V původní podobě nikdy neodejde.
- Ostrý režim nejde spustit omylem: Jméno manažera se musí zadat dvakrát a čas musí být skutečný. Překlep v terminálu nikomu nenapíše.

## Omezení

- Ve druhém chatu zopakoval rezervaci dřív, než ji manažer jasně potvrdil.
- Pravidla jsou textové vzory. Občas zastaví i neškodné slovo a neověřují, jak model konverzaci pochopil.
- Jeden manažer, jedna rezervace, odpovědi jen v angličtině.

## Technologie

Python, Telethon, Groq, gpt-oss-120b, Whisper, edge-tts, Playwright, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/table-booking-agent
- Přepis skutečného chatu: https://github.com/noffybtw/table-booking-agent/blob/main/docs/transcript.png
- Stránka: https://yaroslavkostyk.space/cs/work/table-booking-agent/
