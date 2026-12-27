# Video pipeline

Od scénáře k hotovému videu na YouTube, 2026, Vlastní nástroj

Ze scénáře vyrobí hotové video na YouTube s hlasem, obrázky a hudbou. Mně to zabere 15-20 minut.

## Úkol

Udělat jedno video ručně znamená naplánovat scény, namluvit komentář, ke každé scéně najít obrázek a všechno sestříhat.

## Co jsem postavil

Agent rozdělí scénář na scény. Hlasový model text namluví a uloží, kdy která věta začíná a končí. Obrazové modely na mé vlastní grafické kartě nakreslí obrázek ke každé scéně. Obyčejný kód pak obrázky přesně načasuje podle hlasu, přidá hudbu a uloží MP4. Já si přečtu scénář, projdu hrubou verzi a řeknu, které scény předělat.

## Výsledek

25+ hotových videí pro 3 kanály na YouTube, každé za 15-20 minut mého času. Počítač pracuje déle, ale mě k tomu nepotřebuje.

## Jak to funguje

1. Scénář (volání modelu): Rozdělený na scény, v každé jedna myšlenka
2. Komentář (volání modelu): Namluví ho hlasový model, uloží se i časy
3. Obrázky (volání modelu): Jeden pro každou scénu: Flux a LTX-Video na mém GPU
4. Sestavení: Obrázky jdou podle hlasu, pod něj přijde hudba
5. Má kontrola: Projdu video, slabé scény vrátím

## Čísla

- 25+: hotových videí
- 3: kanály na YouTube
- 15-20 min: mého času na jedno video

## Rozhodnutí

- Rytmus určuje hlas: Obrázky se řadí podle skutečné délky vět, takže se potom nic neposouvá ručně.
- Obrázky na vlastní grafické kartě: Další pokus stojí jen čas, takže slabý obrázek můžu bez váhání zahodit.
- Každou scénu lze předělat zvlášť: Kvůli jednomu špatnému obrázku se nemusí dělat celé video znovu.

## Omezení

- Je to můj nástroj pro mé vlastní kanály, závislý na mém počítači a jeho grafické kartě.
- Obrazové modely pořád dělají chyby, třeba v rukou nebo drobném textu. Proto každé video předem prohlížím.

## Technologie

Python, ComfyUI, Flux, LTX-Video, ffmpeg

## Odkazy

- Stránka: https://yaroslavkostyk.space/cs/work/video-pipeline/
