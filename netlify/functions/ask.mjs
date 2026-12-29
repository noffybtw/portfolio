// POST /api/ask {q, lang, history}: the assistant of the home page asks a model. The rules and limits: netlify/lib/ask.mjs.
// ASK_KEY: the key, a variable of the site for its production alone. Without it the panel goes on with its prepared answers.
// Netlify gives a variable to a deploy when it is made: taking the key away here changes nothing that is online already. A key that has to stop at once is disabled in the Claude Console.
// ASK_HOME: only for trying a draft, the address of that draft, set for its context alone. Otherwise only the main address of the site answers.
// Off without a deploy: NETLIFY_SITE_ID=<project> netlify blobs:set ask today '{"hour":"9999","n":1000000,"h":0}' --force, on again: NETLIFY_SITE_ID=<project> netlify blobs:delete ask today --force
import { getStore } from '@netlify/blobs';
import { ask, counter } from '../lib/ask.mjs';

export default (req, context) => ask(req, {
  ip: context.ip,
  key: process.env.ASK_KEY,
  home: process.env.ASK_HOME || process.env.URL,
  count: async now => counter(getStore({ name: 'ask', consistency: 'strong' }))(now),
  fetch,
});

export const config = { path: '/api/ask', method: 'POST', rateLimit: { windowLimit: 12, windowSize: 180, aggregateBy: ['ip', 'domain'] } };
