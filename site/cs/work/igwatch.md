# IGWatch

Změny sledujících na Instagramu v Telegramu, 2026, Vlastní nástroj

Napíše mi do Telegramu, kdo začal a kdo přestal sledovat účet na Instagramu, a uchová celou historii.

## Úkol

Instagram ukáže, kolik má účet sledujících. Neukáže, kdo odešel ani kdy.

## Co jsem postavil

Nástroj uloží snímek seznamu sledujících a porovná ho s předchozím. Z rozdílu vznikne seznam událostí: kdo přibyl, kdo odešel a kdy. Bot pošle novinky do Telegramu a malá aplikace přímo v Telegramu ukáže historii a růst účtu. Jen čte: nikdy nedává lajky, nikoho nesleduje a neoznačuje stories jako zhlédnuté.

## Výsledek

Funguje jako můj vlastní nástroj, vždy pro jeden účet. Kód není veřejný. Na obrázcích je ukázkový účet.

## Jak to funguje

1. Snímek: Seznam sledujících jednoho účtu
2. Porovnání: Nový seznam proti předchozímu
3. Události: Kdo přibyl a kdo odešel, uložené s datem
4. Telegram: Zpráva se změnami, historie v aplikaci

## Rozhodnutí

- Jen čte: Nástroj neumí dát lajk, někoho sledovat ani mu napsat, takže chyba v něm nemůže jednat mým jménem.
- Vůbec žádný model: Porovnat dva seznamy zvládne obyčejný kód. Model by tu přidal jen náklady a chyby.

## Omezení

- Používá neoficiální knihovnu pro Instagram, takže ho může rozbít změna na straně Instagramu.
- Vidí změny mezi dvěma snímky. Kdo mezi nimi začal a zase přestal sledovat, zůstane neviditelný.

## Technologie

Python, aiogram, instagrapi, SQLite, Docker

## Odkazy

- Stránka: https://yaroslavkostyk.space/cs/work/igwatch/
