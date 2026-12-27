# Failover LLM Client

Udrží AI funkci v chodu i při výpadku, 2026, Otevřený kód

Když jeden poskytovatel AI selže, aplikace dostane odpověď od dalšího a nikdy neudělá víc placených volání, než dovolíte.

## Úkol

Služby AI mívají výpadky a omezují, jak často je smíte volat. Jednoduchá aplikace pak přestane fungovat, nebo to zkouší dál a za stejnou chybu platí znovu.

## Co jsem postavil

Aplikace pošle jeden prompt a seznam poskytovatelů podle pořadí. Před každým placeným voláním klient zkontroluje společný záznam útraty a rezervuje nejvyšší možnou cenu. Pak zavolá prvního poskytovatele. Dočasnou chybu zkusí po pauze znovu, s odmítnutým klíčem přejde k dalšímu a u neplatného požadavku hned skončí. Poskytovatele, který selhává opakovaně, na čas vynechá. Každý pokus zapíše do logu.

## Výsledek

V jednom živém běhu byl první poskytovatel atrapa, která vždy selhala, a na všech 10 volání místo ní odpověděl Claude. Další volání už bylo nad limit a klient ho odmítl dřív, než začalo. Skutečný výpadek skutečného poskytovatele otestovaný není.

## Jak to funguje

1. Rozpočet: Rezervuje nejvyšší možnou cenu, nebo odmítne
2. První poskytovatel (volání modelu): Dostane prompt
3. Druh chyby: Rozhodne: zkusit znovu, jít dál, nebo skončit
4. Další poskytovatel (volání modelu): Dostane stejný prompt, když první odpovědět nemůže
5. Záznam: Zapíše pokus a jeho skutečnou cenu

## Čísla

- 10/10: živých volání zodpovězeno, první poskytovatel (atrapa) selhával (https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md)
- 11/11: scénářů selhání dopadlo podle očekávání, simulace (https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md)
- 159: automatických testů (https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md)

## Rozhodnutí

- Neplatný požadavek nikam dál nejde: Další poskytovatel by stejný požadavek odmítl a mohl by si za něj účtovat.
- Peníze rezervovat před voláním: Když jeden limit sdílí víc programů, kontrola až po volání přichází pozdě.
- Useknutá odpověď se nikdy nepředá dál: Klient to zkusí ještě jednou a pak přejde k dalšímu poskytovateli.

## Omezení

- Limit útraty platí jen tehdy, když je zadaná nejvyšší cena za volání opravdu maximum.
- Napojení na knihovny Anthropic a OpenAI je otestované s atrapami, ne se skutečnými službami.
- Společný limit funguje pro programy na jednom počítači, ne pro víc serverů.

## Technologie

Python, Claude, Anthropic SDK, OpenAI SDK, JSONL, pytest, hypothesis

## Odkazy

- Kód na GitHubu: https://github.com/noffybtw/failover-llm-client
- Naměřené výsledky: https://github.com/noffybtw/failover-llm-client/blob/main/docs/RESULTS.md
- Stránka: https://yaroslavkostyk.space/cs/work/failover-llm-client/
