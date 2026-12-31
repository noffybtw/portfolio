# Jaroslav Kostyk

AI Engineer · LLM agenti a automatizace

AI Engineer se zaměřením na LLM agenty a automatizaci. Navrhuji a provozuji 15 AI agentů na vlastním Linux serveru; každý den vyřizují e-maily, úkoly, kód, rešerše a dokumenty. Od 09/2026 také automatizuji práci s dokumenty v personální agentuře: 100+ dokumentů, 2-3 minuty na kus místo zhruba hodiny ručně. Moje rozšíření pro Chrome Subtitle Translator má 2 000+ instalací a hodnocení 4,8. Navrhuji architekturu a akceptační testy a kontroluji výsledek; kód píšou agenti Claude Code.

- Stav: K dispozici ihned, na plný úvazek, na dálku
- Kde: Česko, SEČ
- Jazyky: ukrajinština a ruština (rodilé), angličtina B2, čeština B1+
- Email: yarick2021k@gmail.com
- Telegram: https://t.me/noffybtw
- LinkedIn: https://www.linkedin.com/in/yaroslav-kostyk-73773b310/
- GitHub: https://github.com/noffybtw
- Web: https://yaroslavkostyk.space/

## Čísla

- 15 AI agentů, které jsem postavil a které každý den běží na mém serveru (nick!, můj vlastní systém)
- 100+ dokumentů, které můj agent vytvořil pro personální agenturu (2-3 minuty na kus, ručně zhruba hodina)
- 2 000+ instalací mého rozšíření pro Chrome (Subtitle Translator, od 09/2026)
- 4,8 hodnocení rozšíření z 5 (Chrome Web Store, 12/2026)

## Praxe

- 01/2025 - dosud: AI Engineer, vlastní projekty. Můj systém agentů v Telegramu na vlastním Linux serveru: role, vyhledávání v paměti, přepínání mezi účty, testovací případy pro odpovědi.
- 09/2026 - dosud: Automatizace dokumentů a procesů, částečný úvazek. Personální agentura, Ukrajina - Nizozemsko, na dálku.
- 11/2024 - 01/2026: Elektromechanik, Česko. Montáž a testování elektromechanických celků podle technické dokumentace.

## Projekty

### nick!

15 AI agentů na vlastním serveru, 2026, Denně v provozu, neveřejný kód

Můj tým 15 AI agentů v Telegramu: každý den za mě vyřizuje e-maily, úkoly, kód, rešerše a dokumenty.

Co jsem postavil: Pošlu v Telegramu text nebo hlasovou zprávu a koordinátor nick! ji předá agentovi, do jehož práce patří; každý má vlastní roli, pravidla a paměť. Dlouhé úlohy běží na pozadí a ozvou se, když skončí.

Výsledek: Pošta i úkoly ke mně teď chodí každý den v jednom chatu, za kterým stojí celý tým, a na hotové video potřebuji jen 15-20 minut svého času. Systém pracuje s mými soukromými účty, jeho kód proto není veřejný.

Technologie: Claude, OpenClaw, Claude Code, Python, MCP, SQLite, Telegram Bot API, Linux

Stránka: https://yaroslavkostyk.space/cs/work/nick/

### Subtitle Translator

Rozšíření pro Chrome k učení jazyků, 2026, V Chrome Web Store

Najeďte myší na slovo v titulcích a hned uvidíte, co znamená. Bez zastavování videa a bez slovníku.

Co jsem postavil: Rozšíření vykreslí titulky znovu tak, aby každé slovo reagovalo na myš. Po najetí se ukáže překlad podle smyslu celé věty. Jedna klávesa vysvětlí idiom. Kliknutím se slovo uloží i s větou a z uložených slov vzniknou kartičky, které můžete přenést i do Anki. Překlad běží přímo v Chromu na zařízení, takže není potřeba účet ani můj server.

Výsledek: Je to můj vlastní produkt, dostupný v Chrome Web Store s hodnocením 4,8. Kód je otevřený a jak rozšíření funguje, popisuji ve dvou článcích na Habru (v ruštině).

Technologie: JavaScript, Chrome Extensions MV3, Translator API, Prompt API, Gemini Nano, Node.js, Python

Stránka: https://yaroslavkostyk.space/cs/work/subtitle-translator/

### Agent pro dokumenty

Smlouvy a formuláře ze zprávy v chatu, 2026, Denně v provozu, neveřejný kód

Z krátké zprávy v chatu připraví hotovou smlouvu, protokol nebo potvrzení za 2-3 minuty místo zhruba hodiny.

Co jsem postavil: Lidé z agentury napíšou agentovi v Telegramu stejně, jako by psali kolegovi. Agent ze zprávy vybere údaje a doptá se na to, co chybí. Dál už pracuje obyčejný Python: vyplní vlastní šablonu agentury ve Wordu, doplní kurz a částku slovy, vytvoří PDF a odešle ho k elektronickému podpisu. Právní text model nikdy nepíše.

Výsledek: Denně v provozu od 09/2026: 100+ dokumentů, každý za 2-3 minuty. Kód ani dokumenty agentury zveřejnit nemohu. Stejnou myšlenku ukazuje docs-agent-demo s otevřeným kódem a smyšlenými daty. Je to samostatný projekt, ne kód agentury.

Technologie: Python, Claude, python-docx, PyMuPDF, REST API, Telegram

Stránka: https://yaroslavkostyk.space/cs/work/documents-agent/

### Agent Eval Harness

Testy pro AI agenty, 2026, Otevřený kód

Po každé změně odpoví agent na stejné testovací otázky. Když se odpovědi zhorší, vydání se zastaví.

Co jsem postavil: Případy se jednou sepíšou do YAML souboru: otázka, fakta, která odpověď musí obsahovat, a fráze, které obsahovat nesmí. Nástroj spustí každý případ v čisté relaci a odpověď ohodnotí pravidly, potom druhým modelem v roli porotce a v případě potřeby člověkem. Brána porovná dva běhy a sestavení neprojde, když kvalita klesne nebo některý případ chybí.

Výsledek: Na stejných 20 vymyšlených dotazech na podporu prošel první prompt ve 4 případech a přepracovaný v 18, měřeno naživo na Claude Sonnet. Běh s chybějícím případem branou neprojde, i když je všechno ostatní v pořádku.

Technologie: Python, pydantic, PyYAML, jinja2, pytest, hypothesis, GitHub Actions

Stránka: https://yaroslavkostyk.space/cs/work/agent-eval-harness/

### Video pipeline

Od scénáře k hotovému videu na YouTube, 2026, Vlastní nástroj

Ze scénáře vyrobí hotové video na YouTube s hlasem, obrázky a hudbou. Mně to zabere 15-20 minut.

Co jsem postavil: Agent rozdělí scénář na scény. Hlasový model text namluví a uloží, kdy která věta začíná a končí. Obrazové modely na mé vlastní grafické kartě nakreslí obrázek ke každé scéně. Obyčejný kód pak obrázky přesně načasuje podle hlasu, přidá hudbu a uloží MP4. Já si přečtu scénář, projdu hrubou verzi a řeknu, které scény předělat.

Výsledek: 25+ hotových videí pro 3 kanály na YouTube, každé za 15-20 minut mého času. Počítač pracuje déle, ale mě k tomu nepotřebuje.

Technologie: Python, ComfyUI, Flux, LTX-Video, ffmpeg

Stránka: https://yaroslavkostyk.space/cs/work/video-pipeline/

### MCP Server Toolkit

Bezpečné nástroje pro AI asistenty, 2026, Otevřený kód

Umožní AI asistentovi pracovat s vašimi úkoly, ale chybné požadavky odmítne a bez potvrzení nic nesmaže.

Co jsem postavil: Každé volání jde stejnou cestou. Server nejdřív zkontroluje vstup. Pokud akce něco maže, vyžaduje navíc příznak potvrzení. Teprve potom nástroj proběhne a zkontroluje se i jeho výsledek. Chyba se vrátí jako krátká zpráva, co opravit, nikdy ne jako interní detaily. Na této cestě jsem postavil dva servery, jeden pro místní úkoly a jeden pro Todoist, a testovací program, který volá každý nástroj.

Výsledek: Claude Code použil server s úkoly v jednom živém běhu: všech 5 připravených požadavků dopadlo podle očekávání a smazání bez potvrzení server odmítl. Server pro Todoist je otestovaný jen proti náhradě, ne proti skutečné službě.

Technologie: Python, MCP, pydantic, SQLite, Todoist API, JSON Schema, Claude Code, pytest

Stránka: https://yaroslavkostyk.space/cs/work/mcp-server-toolkit/

### n8n + Python Lead Agent

Třídí nové obchodní poptávky, 2026, Otevřený kód, smyšlená data

Nové poptávky z webového formuláře dostanou skóre a řádek v tabulce, ty dobré i návrh odpovědi.

Co jsem postavil: Formulář pošle poptávku do workflow v n8n. To se zeptá mé malé služby v Pythonu, kde model určí skóre, segment a důvod. Pevná pravidla potom ověří, že jsou vyplněná povinná pole. Poptávka se zapíše do tabulky jako vhodná, nebo nevhodná a k té dobré vznikne návrh odpovědi. Když některý krok selže, řádek dostane stav „ke kontrole“ nebo formulář jasnou chybu, takže se žádná poptávka neztratí.

Výsledek: V posledním živém běhu dostalo odpověď všech 20 vymyšlených poptávek a 18 z 20 rozhodnutí se shodovalo s mým hodnocením, typicky zhruba za 4 sekundy na poptávku. Tabulka i poštovní server jsou místní náhrady, skutečnému zákazníkovi se nic neposlalo.

Technologie: n8n, Python, FastAPI, pydantic, SQLite, Claude, pytest

Stránka: https://yaroslavkostyk.space/cs/work/n8n-plus-python-agent/

### Prompt Regression Action

Kontrola změn promptů na GitHubu, 2026, Otevřený kód

Nepustí do provozu úpravu promptu, která pokazí dosud správné odpovědi.

Co jsem postavil: Tým má vedle promptu uložené vzorové zprávy. Příkaz na počítači vývojáře se u každé jednou zeptá modelu a odpověď uloží. GitHub pak u každého pull requestu porovná uložené odpovědi s pravidly: povinná slova, formát, délka. Když se prompt změnil a odpovědi nikdo nenahrál znovu, kontrola také neprojde a napíše, jak je nahrát.

Výsledek: Na 10 vymyšlených zprávách pro podporu projde dobrý prompt ve všech 10 případech. Když jsem odstranil pokyn odpovídat v JSON, prošly jen 2 z 10 a kontrola selhala. Odpovědi pocházejí z jednoho živého nahrávání s Claude.

Technologie: Python, GitHub Actions, JSON Schema, Claude, pytest

Stránka: https://yaroslavkostyk.space/cs/work/prompt-regression-action/

### Telegram Human Handoff

Bot podpory, který ví, kdy přestat, 2026, Otevřený kód

Odpovídá v Telegramu na běžné dotazy zákazníků a chat předá člověku, když by sám odpovídat neměl.

Co jsem postavil: Model napíše odpověď z pevně daných častých dotazů a uvede, jak si je jistý a které položky použil. O odeslání rozhodují má pravidla. Když odpověď neprojde, operátoři dostanou kartu s tlačítky Převzít a Uzavřít. Jeden z nich chat převezme a odpovídá přímo v Telegramu. Dokud se případ neuzavře, bot mlčí a žádný model se nevolá.

Výsledek: V živém běhu na 20 vymyšlených zprávách se všech 10, které potřebovaly člověka, k člověku dostalo. Ze všech 20 rozhodnutí bylo správných 18, u 2 chybných odpověď citovala víc položek, než měla.

Technologie: Python, aiogram, pydantic, SQLite, PyYAML, Claude, pytest

Stránka: https://yaroslavkostyk.space/cs/work/telegram-human-handoff/

### Failover LLM Client

Udrží AI funkci v chodu i při výpadku, 2026, Otevřený kód

Když jeden poskytovatel AI selže, aplikace dostane odpověď od dalšího a nikdy neudělá víc placených volání, než dovolíte.

Co jsem postavil: Aplikace pošle jeden prompt a seznam poskytovatelů podle pořadí. Před každým placeným voláním klient zkontroluje společný záznam útraty a rezervuje nejvyšší možnou cenu. Pak zavolá prvního poskytovatele. Dočasnou chybu zkusí po pauze znovu, s odmítnutým klíčem přejde k dalšímu a u neplatného požadavku hned skončí. Poskytovatele, který selhává opakovaně, na čas vynechá. Každý pokus zapíše do logu.

Výsledek: V jednom živém běhu byl první poskytovatel atrapa, která vždy selhala, a na všech 10 volání místo ní odpověděl Claude. Další volání už bylo nad limit a klient ho odmítl dřív, než začalo. Skutečný výpadek skutečného poskytovatele otestovaný není.

Technologie: Python, Claude, Anthropic SDK, OpenAI SDK, JSONL, pytest, hypothesis

Stránka: https://yaroslavkostyk.space/cs/work/failover-llm-client/

### RAG over Company Docs

Odpovědi z firemních PDF i se zdrojem, 2026, Otevřený kód, smyšlená data

Zaměstnanec dostane odpověď z firemních PDF i s dokumentem a stránkou. Když v nich není, dozví se to.

Co jsem postavil: PDF se rozdělí na krátké pasáže, každá je z jediné stránky, takže zdroj vždy ukazuje na jedno místo. Dotaz se hledá dvakrát, podle přesných slov a podle významu, a oba seznamy se spojí. Model píše odpověď jen z pěti nejlepších pasáží. Obyčejný kód pak ověří, že se každá citovaná pasáž opravdu našla. Pokud ne, uživatel místo odpovědi dostane odmítnutí.

Výsledek: Na 12 směrnicích vymyšlené firmy byla správná pasáž mezi prvními pěti u všech 34 testovacích dotazů, které odpověď mají. V živém běhu s 15 dotazy oba modely Claude odpověděly na 12 ze správného zdroje a odmítly 3, na které dokumenty odpověď nemají.

Technologie: Python, SQLite FTS5, numpy, fastembed, PyMuPDF, pydantic, Claude, pytest

Stránka: https://yaroslavkostyk.space/cs/work/rag-over-company-docs/

### Docs Agent Demo

Ze zprávy v chatu vznikne ověřená smlouva, 2026, Otevřený kód, smyšlená data

Přečte požadavek psaný běžnou řečí, vyplní smlouvu o pronájmu a k podpisu ji pošle, jen když všechny údaje sedí.

Co jsem postavil: Manažer napíše botovi v Telegramu. Model má jediný úkol: převést zprávu na pevně danou sadu polí. Obyčejný kód pak ověří data, částky a identifikátory. Když něco chybí nebo si dvě částky odporují, bot se zeptá. Smlouva vznikne ve Wordu a v PDF a oba soubory se načtou zpět, aby bylo jisté, že v nich je každý údaj. Potom jde do podpisové služby, která je tu jen simulovaná.

Výsledek: V jednom živém běhu na Claude Sonnet dopadlo úplně správně 30 z 30 požadavků. Psal jsem je sám a srozumitelnou angličtinou, takže výsledek dokládá, že řetězec funguje. Skutečné, nepřesné zprávy by byly těžší.

Technologie: Python, Claude, aiogram, pydantic, python-docx, PyMuPDF, FastAPI, pytest

Stránka: https://yaroslavkostyk.space/cs/work/docs-agent-demo/

### Durable Agent Jobs

Dlouhé úlohy, které agent neztratí, 2026, Otevřený kód

Dlouhé úlohy běží na pozadí i bez AI agenta a každá ho probudí, když skončí.

Co jsem postavil: Agent spustí příkaz přes djobs. Linux ho provozuje jako samostatnou službu, takže běží dál, i když agent skončí. Malý obalový skript uloží výstup a to, jak úloha dopadla. Časovač pak hledá úlohy, které doběhly, selhaly nebo zmizely, a agenta probudí. Když se to nepovede, zkouší to znovu po 15 minutách, později každou hodinu, a po 48 hodinách to vzdá.

Výsledek: Všech 12 kombinací toho, jak může úloha skončit a jak může dopadnout probuzení, prošlo na skutečném Linuxu. Úlohy byly skutečné, čekání mezi pokusy běželo na simulovaných hodinách.

Technologie: Python, Linux, systemd, Webhooks, pytest, hypothesis

Stránka: https://yaroslavkostyk.space/cs/work/durable-agent-jobs/

### OpenClaw Guardrail Plugins

Poslední kontrola před odesláním zprávy, 2026, Otevřený kód

Zkontroluje každou zprávu, kterou se AI agent chystá odeslat, a zachytí nefunkční odkazy, interní poznámky a příliš dlouhé odpovědi.

Co jsem postavil: Mezi agentem a chatem jsou tři pluginy. První zruší texty, které nesmějí ven, třeba interní reporty a řídicí slova. Druhý počítá řádky, a když byla odpověď moc dlouhá, připomene to agentovi před další odpovědí. Třetí otevře odkazy a pod zprávu přidá krátkou poznámku, pokud odkaz nefunguje nebo vede jinam, než slibuje jeho text.

Výsledek: Pluginy jsou open source a testy na vzorových zprávách prošly. U každé hlavní kontroly jsem kód schválně rozbil a ověřil, že test selže. Tato veřejná verze zatím neběžela na živém serveru OpenClaw.

Technologie: JavaScript, Node.js, OpenClaw, node --test, GitHub Actions

Stránka: https://yaroslavkostyk.space/cs/work/openclaw-guardrail-plugins/

### Ad Traffic Quality Scoring

Najde kliky na reklamu, které nejsou od lidí, 2026, Otevřený kód, smyšlená data

Ukáže, které zdroje reklamy posílají falešné kliky, čím je každý klik podezřelý a který zdroj pozastavit.

Co jsem postavil: Program načte kliky a každou IP adresu hned zkrátí, celá se nikdy neuloží. Pravidla dají každému kliku skóre a důvody, třeba že byl použit dvakrát. Kód pak spočítá podíl špatných kliků u každého zdroje a rozhodne: ponechat, sledovat, nebo pozastavit. Model ke každému zdroji napíše krátkou poznámku a kód porovná každé číslo v ní s tabulkou. Chybnou poznámku nechá jednou opravit, pak ji nahradí šablonou.

Výsledek: Na vymyšlených datech bylo z každých 100 kliků označených za neplatné opravdu neplatných 94 a běžnou špičku kampaně program nechal být. Data i pravidla jsem psal sám, o skutečném provozu to tedy nevypovídá.

Technologie: Python, FastAPI, pydantic, Claude, pytest, hypothesis

Stránka: https://yaroslavkostyk.space/cs/work/ad-traffic-quality-scoring/

### Table Booking Agent

Rezervuje stůl v restauraci přes chat, 2026, Otevřený kód

Agent napíše manažerovi restaurace v Telegramu a domluví stůl. Když něco neví, zeptá se mě.

Co jsem postavil: Agent píše z mého druhého účtu v Telegramu, textem i hlasovými zprávami. Model přečte konverzaci a navrhne odpověď. O tom, co smí odejít, rozhodne kód: čas platí, jen když ho manažer opravdu napsal, a telefon nebo jméno, které nikdo neuvedl, neprojde. Když něco chybí, agent se mě zeptá v samostatném botu a čeká. Na konci rezervaci jednou zopakuje.

Výsledek: Offline projde 21 připravených konverzací. První skutečný chat skončil předčasně po chybě. Ve druhém se ho manažer snažil nachytat: počet hostů nezměnil a přiznal, že je AI. Oba přepisy jsou v repozitáři.

Technologie: Python, Telethon, Groq, gpt-oss-120b, Whisper, edge-tts, Playwright, pytest

Stránka: https://yaroslavkostyk.space/cs/work/table-booking-agent/

### Feedback to CRM

Mění recenze zákazníků v úkoly, 2026, Otevřený kód, smyšlená data

Každá recenze zákazníka dostane řešitele, termín a připravený další krok.

Co jsem postavil: Všechny recenze se načtou v jednom formátu. Jedno volání modelu u každé určí náladu, téma a naléhavost a navrhne odpověď. Soubor s nastavením pak rozhodne, který tým případ dostane a do kdy. Program připraví úkol v Asaně, upozornění v Teams, návrh e-mailu nebo poznámku do CRM. Na konci je jednostránkový report pro vedení: čísla počítá kód, model jen formuluje zjištění.

Výsledek: V 5 živých bězích na stejných 15 vymyšlených recenzích dostala každá recenze pokaždé stejný tým i stejnou naléhavost. Napojení na další systémy je simulované pomocí souborů, takže se nic neodesílá.

Technologie: Python, Claude, JSON Schema, HTML, Asana API, Microsoft Graph, Teams, pytest

Stránka: https://yaroslavkostyk.space/cs/work/feedback-to-crm-automation-demo/

### LLM Cost Meter

Z čeho se skládá účet za AI, 2026, Otevřený kód

Jedna tabulka z logů o používání AI: kolik stál který model, den a projekt.

Co jsem postavil: Nástroji ukážete složku s logy. Rozpozná čtyři formáty, z každého volání udělá stejný typ záznamu a tokeny vynásobí podle ceníku. U každé ceny je uvedená stránka, odkud pochází, a datum, kdy byla opsána. Výsledkem je tabulka, graf a soubor CSV. Model bez ceny se vypíše jako neoceněný, nikdy se nepočítá jako nula.

Výsledek: Nástroj pracuje offline a sám žádný model nevolá. Na ukázkových logách, které jsem si vymyslel, sečte volání na 0,18 USD a vypíše jediný model, pro který nemá cenu.

Technologie: Python, SVG, CSV, TOML, pytest, hypothesis, GitHub Actions

Stránka: https://yaroslavkostyk.space/cs/work/llm-cost-meter/

### Whisper Speech Benchmark

Porovnává modely pro přepis řeči, 2026, Otevřený kód

Měří, kolik slov tři modely pro přepis řeči spletou, jak dlouho jim to trvá a kolik potřebují paměti.

Co jsem postavil: Pevné pravidlo vybere 50 nahrávek z veřejné sbírky čtené angličtiny LibriSpeech. Každý model běží v novém procesu, takže jeho paměť neovlivní další. Program počká, až bude server v klidu, přepíše všechny nahrávky a porovná je se správným textem. Než zapíše tabulku, ověří, že žádná nahrávka nechybí ani není prohozená.

Výsledek: Největší ze tří modelů chyboval nejméně, u 4,26 % slov, ale pracoval skoro 5krát déle než nejmenší. Na 50 nahrávkách je rozdíl v chybách příliš malý na jistý závěr. Měřeno jednou na sdíleném serveru.

Technologie: Python, faster-whisper, Whisper, CTranslate2, jiwer, LibriSpeech, pytest

Stránka: https://yaroslavkostyk.space/cs/work/whisper-stt-benchmark/

### Tests That Lie

Odhalí testy, které nic nehlídají, 2026, Otevřený kód

Dva testy procházely i na rozbitém kódu. Přepsal jsem je a doložil, že nové verze chyby zachytí.

Co jsem postavil: Zjistil jsem, proč oba testy chyby přehlédnou, a přepsal je. Každé pole má teď vlastní hodnotu a uložený záznam se přečte zpátky a porovná celý. Skript pak v kopii kódu schválně udělá jednu a potom druhou chybu a pokaždé pustí staré i nové testy.

Výsledek: S kteroukoli z obou chyb staré testy dál procházejí, ale jeden ze dvou nových selže, takže se na chybu přijde. Z toho mám pravidlo pro agenty: test, který projde i na rozbitém kódu, se nepočítá.

Technologie: JavaScript, Node.js, Vitest

Stránka: https://yaroslavkostyk.space/cs/work/lying-tests-mutation-check/

### ETF landing page

Česká landing page, úkol z výběrového řízení, 2026, V provozu

Čeští začátečníci zjistí, který evropský fond si mohou koupit místo známého amerického a na kolik přijdou poplatky.

Co jsem postavil: Návštěvník klepne na fond, který zná. Stránka ukáže evropskou obdobu se stejným nebo blízkým indexem a kalkulačka porovná poplatky s českým bankovním fondem. Teprve potom požádá o e-mail a otevře návod na první nákup v 5 krocích. Pro dvě reklamy jsem připravil dvě verze první obrazovky a měřím každý krok od návštěvy po formulář.

Výsledek: Stránka je v provozu a její kód je otevřený. Obsahuje 6 dvojic fondů a každý údaj odkazuje na svůj zdroj. Byl to úkol z výběrového řízení, takže na stránku nevedla placená reklama a skutečná čísla o konverzi nejsou.

Technologie: HTML, CSS, JavaScript, Node.js, Vercel, PostHog, Google Sheets

Stránka: https://yaroslavkostyk.space/cs/work/etf-landing/

### Polymarket Trading Agent

Agent, který obchoduje na predikčních trzích, 2026, Vlastní nástroj

Zkoumá dění ve světě, sám obchoduje na predikčním trhu a ke každému obchodu zapíše důvod.

Co jsem postavil: Agent se spouští podle plánu. Přečte si svá dřívější poučení, zkontroluje otevřené obchody, projde zprávy a rozhodne, jestli má k obchodu dobrý důvod. Často ho nemá a obchod vynechá. Pokyny zadávají skripty, které odmítnou každý obchod nad pevně danou velikost. Každý obchod se i s důvodem zapíše do deníku v Notionu a po uzavření agent doplní, v čem měl pravdu a v čem ne.

Výsledek: Agent začínal na obchodování nanečisto a teď pracuje se skutečným vkladem, jednotlivé obchody neschvaluji. Výsledky tu nezveřejňuji a netvrdím, že vydělává.

Technologie: Claude, OpenClaw, Python, Polymarket API, Notion API, cron

Stránka: https://yaroslavkostyk.space/cs/work/polymarket-agent/

### Komunita traderů, Discord

Komunita asi 200 lidí a její bot, 2025, Komunita, 2025

Komunita kolem tradingu, kterou jsem spoluzaložil. Měla asi 200 členů a vlastního bota na role, tikety a zprávy.

Co jsem postavil: Napsal jsem pro komunitu vlastního bota. Člen příkazem otevře tiket a dostane místo, kde mu odpoví moderátor. Role se vybírají tlačítky a žebříček ukazuje nejaktivnější lidi. Samostatný parser sbírá novinky a zveřejňuje je i s upozorněními na raidy. Připravil jsem také branding a odpovídal členům v chatech na Discordu a v Telegramu.

Výsledek: V roce 2025 měla komunita asi 200 členů. Postavil jsem její nástroje a zároveň jsem sám dělal podporu, členům jsem odpovídal ve dvou messengerech.

Technologie: Python, py-cord, Discord API, Telegram

Stránka: https://yaroslavkostyk.space/cs/work/discord-community/

### IGWatch

Změny sledujících na Instagramu v Telegramu, 2026, Vlastní nástroj

Napíše mi do Telegramu, kdo začal a kdo přestal sledovat účet na Instagramu, a uchová celou historii.

Co jsem postavil: Nástroj uloží snímek seznamu sledujících a porovná ho s předchozím. Z rozdílu vznikne seznam událostí: kdo přibyl, kdo odešel a kdy. Bot pošle novinky do Telegramu a malá aplikace přímo v Telegramu ukáže historii a růst účtu. Jen čte: nikdy nedává lajky, nikoho nesleduje a neoznačuje stories jako zhlédnuté.

Výsledek: Funguje jako můj vlastní nástroj, vždy pro jeden účet. Kód není veřejný. Na obrázcích je ukázkový účet.

Technologie: Python, aiogram, instagrapi, SQLite, Docker

Stránka: https://yaroslavkostyk.space/cs/work/igwatch/

### Logram

Hledání a export chatů z Telegramu, 2026, Vlastní nástroj

Najde větu ve starých chatech v Telegramu, uloží celý chat do jednoho souboru a hlasové zprávy převede na text.

Co jsem postavil: Logram je bot v Telegramu, který pracuje s mými vlastními chaty. Napíšu slovo a on ukáže zprávy se jménem, chatem a datem. Jedním příkazem uloží celý chat do jednoho HTML souboru, který otevře každý prohlížeč. Hlasové zprávy převede na text hlasový model, který běží lokálně, takže zvuk neodchází do cizí služby.

Výsledek: Používám ho jako vlastní nástroj a za přepisy neplatím žádný tarif. Kód není veřejný, protože pracuje s osobními chaty. Na obrázku jsou ukázkové zprávy.

Technologie: Python, Telethon, faster-whisper, systemd

Stránka: https://yaroslavkostyk.space/cs/work/logram/

### Webové studio s agenty

Od nalezení klienta k ukázkovému webu, 2026, Vlastní nástroj, pozastaveno

Agenti najdou malé firmy se slabým webem, připraví jim dopis a postaví ukázkový web. Všechno kontroluji já.

Co jsem postavil: Jeden agent hledá malé firmy a ověřuje, že jejich kontakty fungují. Každá firma má řádek ve společné tabulce, takže nikomu nepíšeme dvakrát. Druhý agent připraví první dopis v jazyce klienta. Třetí postaví pro firmu ukázkový web. Než něco odejde, dopis si přečtu, web otevřu a odesílám to já.

Výsledek: Celý řetězec funguje, od hledání po ukázkový web, který se dá předvést. Je to můj vlastní proces, teď pozastavený, a čísla o prodeji k němu neuvádím.

Technologie: Claude Code, OpenClaw, HTML, CSS, JavaScript, Google Sheets API

Stránka: https://yaroslavkostyk.space/cs/work/web-studio/

## Co lidé říkají o spolupráci se mnou

- "Všechno v pohodě, líbí se mi, že jsi s námi v týmu." - Stanislav, Vede personální agenturu, Ukrajina - Nizozemsko (Přeloženo z ruštiny)

## Co v týmu vyřeším.

- Dokumenty se hodiny opisují ručně -> Agent vyplní vaše vlastní šablony a člověk výsledek zkontroluje. V personální agentuře to trvá 2-3 minuty na dokument místo zhruba hodiny.
- Úprava promptu pokazí odpovědi a nikdo si toho nevšimne -> Každá verze promptu projde stejnými případy. Když se některý rozbije, pull request neprojde.
- Bot si odpovědi vymýšlí -> Odpovídá jen z vašich dokumentů a uvede zdroj. Když v nich odpověď není, odmítne.
- Nikdo neumí říct, z čeho se skládá účet za AI -> Z logů vznikne jedna tabulka: náklady podle modelu, dne a projektu.
- Nové poptávky čekají ve schránce, než si na ně někdo udělá čas -> Každá poptávka se vyhodnotí, zapíše do tabulky a dostane návrh odpovědi.
- Noční úloha spadne a zjistíte to až ráno -> Dlouhé úlohy běží dál i po restartu agenta a ten dostane upozornění, když úloha skončí nebo selže.

## Jak pracuji

- Nejdřív nízké náklady: Když úloha může běžet jako obyčejný skript podle plánu, běží jako skript. Model volám jen tam, kde je potřeba něčemu porozumět.
- Hotovo znamená doloženo: Ke každému „hotovo“ patří výstup příkazu, soubor nebo snímek obrazovky. Co se ověřit nedalo, to otevřeně řeknu.
- Agenti píšou, já kontroluji: Navrhuji architekturu, akceptační testy a limity nákladů. Kód píšou agenti Claude Code a já ho kontroluji, než jde ven.

## Technologie

- Modely a agenti: Claude API, OpenAI API, Claude Code, MCP, RAG, evals, Whisper
- Kód: Python, JavaScript, Node.js, FastAPI, pytest
- Automatizace: n8n, Telegram bots, Playwright, REST APIs, Chrome extensions
- Infrastruktura: Linux VPS, systemd, SQLite, GitHub Actions, ComfyUI

## Certifikáty

Anthropic Academy, 10/2026
- Building with the Claude API: https://verify.skilljar.com/c/j3q6e3t993bj
- Claude Code in Action: https://verify.skilljar.com/c/3nb77b7k2ymx
- Introduction to Model Context Protocol: https://verify.skilljar.com/c/223n4396ve37
- Introduction to agent skills: https://verify.skilljar.com/c/ommhpnmihexv
- Introduction to subagents: https://verify.skilljar.com/c/t85m5go648e4

## Vzdělání

- 09/2022 - 05/2024: Lyceum č. 98, Ukrajina, středoškolské vzdělání
