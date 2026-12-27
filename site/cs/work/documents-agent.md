# Agent pro dokumenty

Smlouvy a formuláře ze zprávy v chatu, 2026, Denně v provozu, neveřejný kód

Z krátké zprávy v chatu připraví hotovou smlouvu, protokol nebo potvrzení za 2-3 minuty místo zhruba hodiny.

## Úkol

Personální agentura, která působí mezi Ukrajinou a Nizozemskem, psala smlouvy, protokoly a potvrzení ručně. Jeden dokument zabral zhruba hodinu.

## Co jsem postavil

Lidé z agentury napíšou agentovi v Telegramu stejně, jako by psali kolegovi. Agent ze zprávy vybere údaje a doptá se na to, co chybí. Dál už pracuje obyčejný Python: vyplní vlastní šablonu agentury ve Wordu, doplní kurz a částku slovy, vytvoří PDF a odešle ho k elektronickému podpisu. Právní text model nikdy nepíše.

## Výsledek

Denně v provozu od 09/2026: 100+ dokumentů, každý za 2-3 minuty. Kód ani dokumenty agentury zveřejnit nemohu. Stejnou myšlenku ukazuje docs-agent-demo s otevřeným kódem a smyšlenými daty. Je to samostatný projekt, ne kód agentury.

## Jak to funguje

1. Zpráva v Telegramu: Pro koho dokument je a co v něm má být
2. Agent ji přečte (volání modelu): Vybere údaje a doptá se na to, co chybí
3. Šablona ve Wordu: Python vyplní vlastní smlouvu agentury
4. PDF: Kurz, částka slovy a číslo smlouvy
5. Elektronický podpis: Odejde do podpisové služby přes její API
6. Podepsaná kopie: Skript ji stáhne a zapíše řádek do deníku

## Čísla

- 100+: dokumentů od 09/2026
- 2-3 min: na dokument, dříve ručně zhruba 1 hodina

## Rozhodnutí

- Právní text pochází jen ze šablony: Model může větu ve smlouvě přeformulovat, aniž si toho někdo všimne. Tady má na starosti jen konverzaci a údaje.
- Šablonou je vlastní smlouva agentury: Lidé dostanou dokument, který už znají, a nikdo se neučí nový formulář.
- Každý dokument má řádek v deníku: Počet na této stránce pochází odtud, není to odhad.

## Omezení

- Umí jen typy dokumentů, pro které existuje šablona. Pro nový typ se musí nejdřív připravit.
- Když je ve zprávě chybné, ale uvěřitelné datum nebo částka, dostane se i do dokumentu. Před podpisem ho musí přečíst člověk.

## Technologie

Python, Claude, python-docx, PyMuPDF, REST API, Telegram

## Odkazy

- Otevřené demo se smyšlenými daty: https://github.com/noffybtw/docs-agent-demo
- Stránka: https://yaroslavkostyk.space/cs/work/documents-agent/
