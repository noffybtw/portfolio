# Logram

Hledání a export chatů z Telegramu, 2026, Vlastní nástroj

Najde větu ve starých chatech v Telegramu, uloží celý chat do jednoho souboru a hlasové zprávy převede na text.

## Úkol

Domluva se v chatech snadno ztratí. Víte, že to někdo napsal, možná i namluvil, ale nevíte kde a kdy.

## Co jsem postavil

Logram je bot v Telegramu, který pracuje s mými vlastními chaty. Napíšu slovo a on ukáže zprávy se jménem, chatem a datem. Jedním příkazem uloží celý chat do jednoho HTML souboru, který otevře každý prohlížeč. Hlasové zprávy převede na text hlasový model, který běží lokálně, takže zvuk neodchází do cizí služby.

## Výsledek

Používám ho jako vlastní nástroj a za přepisy neplatím žádný tarif. Kód není veřejný, protože pracuje s osobními chaty. Na obrázku jsou ukázkové zprávy.

## Jak to funguje

1. Příkaz v Telegramu: Najít slovo nebo exportovat chat
2. Hledání: Projde historii starých chatů
3. Export: Celý chat v jednom HTML souboru
4. Převod řeči na text (volání modelu): Whisper běží lokálně, bez cizí služby

## Rozhodnutí

- Řeč se rozpoznává lokálně: Hlasové zprávy jsou osobní. Lokální model navíc znamená, že se neplatí za každou minutu zvuku.
- Jeden HTML soubor na chat: Otevře se bez Telegramu i bez účtu, archiv tedy nezávisí na žádné aplikaci.

## Omezení

- V přepisech bývají chyby a jak často, to jsem neměřil.
- Je pro jednoho člověka a jeho vlastní chaty, ne pro tým.

## Technologie

Python, Telethon, faster-whisper, systemd

## Odkazy

- Stránka: https://yaroslavkostyk.space/cs/work/logram/
