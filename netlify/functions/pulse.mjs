// GET /api/pulse.json: how many runs the agents finished today.
// The server counts them every 5 minutes and puts the numbers into Netlify Blobs; this only reads them.
import { getStore } from '@netlify/blobs';

const STALE = 30 * 60 * 1000;

const reply = body => new Response(JSON.stringify(body), {
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Netlify-CDN-Cache-Control': 'public, durable, max-age=60, stale-while-revalidate=60',
    'Netlify-Vary': 'query=none', // ?anything shares one cached answer
  },
});

// The runs of a day by the hour: 24 whole numbers or nothing.
const hoursOf = a => Array.isArray(a) && a.length === 24 && a.every(n => Number.isInteger(n) && n >= 0) ? a : undefined;

export default async () => {
  const d = await getStore('pulse').get('today', { type: 'json' }).catch(e => console.error('blobs:', e.message));
  // Switched off, never written, or the server has been silent for half an hour: no numbers. Still 200, or every
  // visitor's console would show an error.
  if (!Number.isInteger(d?.runs) || Date.now() - Date.parse(d.at) > STALE) return reply({ runs: null });
  const { day, runs, yesterday, last, at } = d;
  return reply({ day, runs, yesterday, last, at, hours: hoursOf(d.hours), hours_yesterday: hoursOf(d.hours_yesterday) });
};

export const config = { path: '/api/pulse.json', method: 'GET' };
