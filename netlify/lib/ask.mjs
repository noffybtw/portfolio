// The assistant behind POST /api/ask. netlify/functions/ask.mjs gives it the key, the address of the site, the counter and fetch; tools/check_k15.mjs gives it false ones.
// Whenever there is no answer it says so with an empty text and status 200: the panel then takes its prepared answer, and the visitor's console stays clean.
// why: host (not the site itself), off (no key), visitor, hour, day (a limit), busy (nobody could count in time), model (an error or too slow), answer (a refusal or half an answer).
import { setTimeout as sleep } from 'node:timers/promises';
import { NEXT, PLACES, SYSTEM } from './ask-facts.mjs';

export const LIMIT = {
  question: 500, answer: 1500, turns: 6, body: 20_000,
  visitor: 20, hour: 60, day: 300,    // questions: of one address in an hour, of all visitors together in an hour and in a day
  wait: 10_000, count: 7_000,         // ms for everything (the panel gives up after 12 seconds) and how many of them the counter may take: 3 seconds stay for the model
  tries: 8, pause: 100,               // of the counter, when several visitors ask at the same moment
};

const text = { type: 'string' };
const list = items => ({ type: 'array', items });
const object = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
export const SCHEMA = object({ parts: list(object({ text, place: { type: 'string', enum: ['none', ...PLACES] } })), next: list({ type: 'string', enum: NEXT }) });

const send = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const none = why => send(200, { text: '', why });

// The language of the answer is decided here, not by the model: that of the page, unless the question is clearly in the other one. A name or an abbreviation alone (RAG, n8n, CV) and every third language get the language of the page.
// Words that both languages or half the tools know (do, to, a, on, my, by, it, pro, se) are left out. Czech counts without its accents too, many people type it that way.
const WORDS = {
  cs: 'ahoj ale ano anglicky bude budou bychom bydli cesky chceme chci co dela delal delat dekuji dobre dobry firma firme firmu hledam hledame hned hodne ihned jak jaka jake jakou jaky jazyk jazyky je jeho jej jestli jsem jsi jsme jsou jste kde kdo kdy kolik ktera kym ktere ktery ma maji mam mame mate mel mluvi mluvim mluvis mluvite muze muzes muzete muzu na najdu nam napis napiste nas nastoupit nebo neco nemecky neni od ovlada postavil potrebujeme potrebuji pracoval pracovat prace praci pracuje proc programovat projektu projekty prosim rekni reknete rozumi rusky stavi stoji udela udelal udelat ukaz ukrajinsky umi umis umite uz v vam vas vsechno vy vytvoril vzit za zacit ze zkusenosti zkuseny zna znate zivotopis',
  en: 'about all an and any are available be been best build builds built but can could did does done each english ever experience first for from give good had has have he hello help her hi him hire hiring his how if in into is know language languages level looking made make makes many me more most much need of old or our please print project projects run running runs salary say should show some speak speaks tell than thanks that the their them there these they this time use used uses want was we what when where which who whose why will with work worked works would write years you your',
};
const SETS = Object.fromEntries(Object.entries(WORDS).map(([l, w]) => [l, new Set(w.split(' '))]));
export function tongue(q, page) {
  const low = q.toLowerCase(), words = low.normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z0-9]+/g) ?? [];
  if (/[\u0400-\u04ffąęłńśźżäöüßñ¿¡]/.test(low)) return page;
  const n = l => words.filter(w => SETS[l].has(w)).length, cs = n('cs') + /[ěščřžůťďň]/.test(low), en = n('en');
  return cs === en ? page : cs > en ? 'cs' : 'en';
}

// what the panel sends -> the messages for the model and the language of the answer, or null
function read(raw) {
  let d;
  try { d = JSON.parse(raw); } catch { return null; }
  const q = typeof d?.q === 'string' ? d.q.trim() : '';
  if (!q || q.length > LIMIT.question) return null;
  const said = (Array.isArray(d.history) ? d.history : []).slice(-LIMIT.turns).filter(h => typeof h?.q === 'string' && h.q.trim() && typeof h.text === 'string' && h.text.trim());
  const messages = [
    ...said.flatMap(h => [{ role: 'user', content: h.q.slice(0, LIMIT.question) }, { role: 'assistant', content: h.text.slice(0, LIMIT.answer) }]),
    { role: 'user', content: q },
  ];
  return { messages, lang: tongue(q, d.lang === 'cs' ? 'cs' : 'en') };
}

export const request = ({ messages, lang }) => ({
  model: 'claude-haiku-5-5',
  max_tokens: 4000, // thinking and answer together. How long an answer may be stands in the rules, this only stops a runaway
  // Measured 28.12.2026 on 240 answers a run, read by a second model against the facts: thinking off (or on at low effort, then it hardly thinks) 29 false or unfounded statements, on at medium effort 10 and 22 in two runs. Half of the answers take 1.2 s either way, one in twenty 4.6 s instead of 1.7 s, the slowest 8.4 s
  thinking: { type: 'adaptive' },
  output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
  system: [{ type: 'text', text: SYSTEM[lang], cache_control: { type: 'ephemeral' } }], // the rules and the facts, in Czech with the Czech texts of the site
  messages,
});

// slips of the model that would look like mistakes of the site: now and then a Czech letter comes out in its western form (Nejvìtší), his name in the English one, a dash too long
const SLIP = { ì: 'ě', ø: 'ř', ù: 'ů', è: 'č', ò: 'ň', ï: 'ď', Ì: 'Ě', Ø: 'Ř', Ù: 'Ů', È: 'Č', Ò: 'Ň', Ï: 'Ď' };
const tidy = (s, lang) => (lang === 'cs' ? s.replace(/[ìøùèòïÌØÙÈÒÏ]/g, c => SLIP[c]).replaceAll('Yaroslav', 'Jaroslav') : s).replace(/[–—]/g, '-').trim().replace(/\s+/g, ' ');

// what the model gives back -> what the panel shows, or null: a refusal or half an answer is not shown
export function answer(d, lang) {
  if (d?.stop_reason !== 'end_turn') return null;
  let a;
  try { a = JSON.parse(d.content.filter(b => b.type === 'text').at(-1).text); } catch { return null; }
  const parts = (Array.isArray(a?.parts) ? a.parts : []).filter(p => typeof p?.text === 'string' && p.text.trim());
  if (!parts.length) return null;
  return {
    text: parts.map(p => tidy(p.text, lang)).join('\n').slice(0, LIMIT.answer),
    place: parts.map(p => (PLACES.includes(p.place) ? p.place : '')),
    next: (Array.isArray(a.next) ? a.next : []).filter((n, i, all) => NEXT.includes(n) && all.indexOf(n) === i).slice(0, 3),
  };
}

// one question more, all visitors together: {hour: '2026-12-28T12', n: questions of its day, h: questions of the hour}. '' when it is counted, otherwise why not
export const counter = store => async now => {
  const clock = new Date(now).toISOString().slice(0, 13);
  for (let i = 0; i < LIMIT.tries; i++) {
    if (i) await sleep(Math.random() * LIMIT.pause * i); // somebody else counted in between: once more, but not all at once again
    const old = await store.getWithMetadata('today', { type: 'json' }), was = old?.data;
    const hour = was?.hour > clock ? was.hour : clock; // a question that comes late belongs to the hour that has begun, it must not start the day anew
    const n = was?.hour?.slice(0, 10) === hour.slice(0, 10) ? was.n : 0, h = was?.hour === hour ? was.h : 0;
    if (n >= LIMIT.day) return 'day';
    if (h >= LIMIT.hour) return 'hour';
    const { modified } = await store.setJSON('today', { hour, n: n + 1, h: h + 1 }, old ? { onlyIfMatch: old.etag } : { onlyIfNew: true });
    if (modified) return '';
  }
  return 'busy';
};

// questions of one address in this hour, only in the memory of the running function: nothing about a visitor is stored. Of an IPv6 address the first half counts, the rest is up to the visitor
const seen = { hour: 0, of: new Map() };
function often(ip, now) {
  const hour = Math.floor(now / 3_600_000), who = String(ip).split(':', 4).join(':');
  if (seen.hour !== hour) { seen.hour = hour; seen.of.clear(); }
  const n = (seen.of.get(who) ?? 0) + 1;
  seen.of.set(who, n);
  return n > LIMIT.visitor;
}

export async function ask(req, { ip, key, home, count, fetch, now = Date.now() }) {
  const end = AbortSignal.timeout(LIMIT.wait), here = new URL(req.url).origin;
  if (req.headers.get('origin') !== here) return send(403, { error: 'origin' });
  const raw = await req.text();
  const asked = raw.length > LIMIT.body ? null : read(raw);
  if (!asked) return send(400, { error: 'question' });
  if (here !== home) return none('host'); // every old deploy stays online at an address of its own, with the key it was given
  if (!key) return none('off');
  if (often(ip, now)) return none('visitor');
  let step = 'busy';
  try {
    const full = await Promise.race([count(now), sleep(LIMIT.count, step, { ref: false })]); // the store repeats a failed call for up to 25 seconds
    if (full) return none(full);
    step = 'model';
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21' },
      body: JSON.stringify(request(asked)),
      signal: end,
    });
    const d = await r.json();
    if (!r.ok) { console.error('ask: model', r.status, d?.error?.type); return none('model'); }
    const a = answer(d, asked.lang);
    if (!a) console.error('ask: no answer', d?.stop_reason);
    return a ? send(200, a) : none('answer');
  } catch (e) {
    console.error('ask:', step, e.name); // never the question, never the key
    return none(step);
  }
}
