# ETF landing page

Czech landing page, a test task for a job, 2026, Live

Czech beginners see which European fund they can buy instead of a popular American one, and what the fees cost them.

## Task

Beginners hear about the American funds VOO, SPY or QQQ on YouTube, and then find out that most brokers in Europe will not sell them.

## What I built

A visitor taps the fund they know. The page shows its European twin, which follows the same or a similar index, then a calculator compares the fees with a Czech bank fund. Only after that it asks for an email and opens a 5-step guide to the first purchase. I wrote two versions of the first screen for two ads and measure every step from the visit to the form.

## Result

The page is live and its code is open. It covers 6 pairs of funds, and every figure links to its source. It was a test task for a job, so it has had no paid traffic and no real conversion numbers.

## How it works

1. Pick a fund: One tap on a name the visitor already knows
2. European twin: Name, fees, where it trades, link to the source
3. Fee calculator: Compares the cost with a Czech bank fund
4. Email form: Checked on the server, saved to a Google Sheet
5. Guide: 5 steps to the first purchase, shown at once

## Decisions

- Value first, the form second: The visitor gets the answer for free. The email buys the next step: how to make the purchase.
- No figure without a source: The build stops if any value on the page has no source link and date.
- Measurement without cookies: Nothing is stored in the browser, so the page needs no consent banner in front of the content.

## Limits

- The fund data is a snapshot from 12 October 2026 and does not refresh by itself.
- No email is sent. The guide opens on the page, and a real campaign would need confirmed sign-up.
- Broker fees and currency exchange are not in the calculator, and the page says so.

## Stack

HTML, CSS, JavaScript, Node.js, Vercel, PostHog, Google Sheets

## Links

- Open the live page: https://clientelo-etf.vercel.app
- Code on GitHub: https://github.com/noffybtw/clientelo-etf
- Page: https://yaroslavkostyk.space/work/etf-landing/
