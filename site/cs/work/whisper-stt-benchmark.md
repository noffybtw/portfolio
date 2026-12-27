# Whisper Speech Benchmark

Porovnává modely pro přepis řeči, 2026, Otevřený kód

Měří, kolik slov tři modely pro přepis řeči spletou, jak dlouho jim to trvá a kolik potřebují paměti.

## Úkol

Kdo chce převádět řeč na text na běžném počítači bez grafické karty, musí zvolit velikost modelu. Větší model by měl chybovat méně, ale kolik stojí času a paměti?

## Co jsem postavil

Pevné pravidlo vybere 50 nahrávek z veřejné sbírky čtené angličtiny LibriSpeech. Každý model běží v novém procesu, takže jeho paměť neovlivní další. Program počká, až bude server v klidu, přepíše všechny nahrávky a porovná je se správným textem. Než zapíše tabulku, ověří, že žádná nahrávka nechybí ani není prohozená.

## Výsledek

Největší ze tří modelů chyboval nejméně, u 4,26 % slov, ale pracoval skoro 5krát déle než nejmenší. Na 50 nahrávkách je rozdíl v chybách příliš malý na jistý závěr. Měřeno jednou na sdíleném serveru.

## Jak to funguje

1. Nahrávky: 50 nahrávek, vždy stejných
2. Přepis (volání modelu): Tři modely řeči, jeden po druhém
3. Sjednocení: Stejná pravidla zápisu pro oba texty
4. Porovnání: Spočítají se špatná, chybějící a přebytečná slova
5. Tabulka: Chyby, čas a paměť, i se surovými daty

## Čísla

- 4,26 %: slov chybně u největšího modelu, small.en (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)
- 0,53: sekundy práce na sekundu zvuku, nejmenší model, tiny.en (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)
- 50: veřejných nahrávek, stejných pro každý model (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)
- 163: automatických testů (https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Nahrávky vybírá pravidlo: Nemohl jsem si vybrat ty snadné a stejný seznam si může sestavit kdokoli.
- Nejistota patří k výsledku: Bez ní by tabulka vypadala jako jasné pořadí, a to není.
- Chyby se počítají dvěma způsoby: Testy porovnávají běžnou knihovnu s mou krátkou verzí, takže se chyba v kterékoli z nich ukáže.

## Omezení

- Jen čistá čtená angličtina. O telefonátech, hluku ani jiných jazycích nic neříká.
- Každý model je změřený jednou, u časů proto není vidět rozptyl.
- Číslo zapsané číslicemi se počítá jako chyba, když ho správný text píše slovem.

## Technologie

Python, faster-whisper, Whisper, CTranslate2, jiwer, LibriSpeech, pytest

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/whisper-stt-benchmark
- Naměřené výsledky: https://github.com/noffybtw/whisper-stt-benchmark/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/whisper-stt-benchmark/
