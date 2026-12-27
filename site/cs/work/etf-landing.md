# ETF landing page

Česká landing page, úkol z výběrového řízení, 2026, V provozu

Čeští začátečníci zjistí, který evropský fond si mohou koupit místo známého amerického a na kolik přijdou poplatky.

## Úkol

Začátečníci slyší na YouTube o amerických fondech VOO, SPY nebo QQQ a pak zjistí, že jim je většina brokerů v Evropě neprodá.

## Co jsem postavil

Návštěvník klepne na fond, který zná. Stránka ukáže evropskou obdobu se stejným nebo blízkým indexem a kalkulačka porovná poplatky s českým bankovním fondem. Teprve potom požádá o e-mail a otevře návod na první nákup v 5 krocích. Pro dvě reklamy jsem připravil dvě verze první obrazovky a měřím každý krok od návštěvy po formulář.

## Výsledek

Stránka je v provozu a její kód je otevřený. Obsahuje 6 dvojic fondů a každý údaj odkazuje na svůj zdroj. Byl to úkol z výběrového řízení, takže na stránku nevedla placená reklama a skutečná čísla o konverzi nejsou.

## Jak to funguje

1. Výběr fondu: Jedno klepnutí na název, který návštěvník zná
2. Evropská obdoba: Název, poplatky, kde se obchoduje, odkaz na zdroj
3. Kalkulačka poplatků: Porovná náklady s českým bankovním fondem
4. Formulář: Ověří ho server a uloží do Google Sheets
5. Návod: 5 kroků k prvnímu nákupu, zobrazí se hned

## Rozhodnutí

- Nejdřív užitek, potom formulář: Odpověď dostane návštěvník zdarma. Za e-mail získá další krok: jak fond opravdu koupit.
- Žádný údaj bez zdroje: Sestavení se zastaví, když některé hodnotě na stránce chybí odkaz na zdroj a datum.
- Měření bez cookies: V prohlížeči se nic neukládá, takže obsah nezakrývá lišta se souhlasem.

## Omezení

- Údaje o fondech jsou z 12. října 2026 a samy se neaktualizují.
- Žádný e-mail se neposílá. Návod se otevře na stránce a ostrá kampaň by potřebovala potvrzení přihlášky.
- Kalkulačka nepočítá s poplatky brokera ani s převodem měny a stránka na to upozorňuje.

## Technologie

HTML, CSS, JavaScript, Node.js, Vercel, PostHog, Google Sheets

## Odkazy

- Otevřít stránku: https://clientelo-etf.vercel.app
- Kód na GitHubu: https://github.com/noffybtw/clientelo-etf
- Stránka: https://yaroslavkostyk.space/cs/work/etf-landing/
