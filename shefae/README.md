# SHE FAE

Arabic-first (RTL) astrology and self-discovery site. React, TypeScript, Vite.

## Run

```
npm install
cp .env.example .env
npm run dev            # site only
npm run build && npm start   # site plus /api on http://localhost:8787 (Node 22+)
npm test               # server tests
npm run build:single   # one self-contained HTML file in dist-single/
```

`dist/` can be hosted on any static host. Membership checks and birth charts also need the server.

## Patreon links, services and prices

The SHE FAE links, one-time services and prices are in `src/config.ts`. Prices are not read live from Patreon: change them there when they change on Patreon.
To override the two main links, set these in `.env`, then build again. Only `https://…patreon.com` addresses are accepted.

- `PATREON_MEMBERSHIP_URL`: opened by «اشتركي عبر Patreon»
- `PATREON_CREATOR_URL`: opened by «إدارة اشتراكي»

If they are empty, the links in `src/config.ts` are used.

## Turn on membership verification

1. Create an OAuth client on Patreon with redirect address `<PUBLIC_ORIGIN>/api/patreon/callback`.
2. Fill `PATREON_CLIENT_ID`, `PATREON_CLIENT_SECRET`, `PATREON_CAMPAIGN_ID`, `PUBLIC_ORIGIN`, and `SESSION_SECRET` (32+ random characters).
3. Set `VITE_API_BASE=/api` and build again. The «تحققي من عضويتي» button appears.
4. Optional: point a Patreon webhook at `/api/patreon/webhook` and set `PATREON_WEBHOOK_SECRET`.

There is no subscription database: each check asks Patreon and lasts one hour in a signed cookie.
The flow is tested against simulated Patreon responses, not yet against a live Patreon account.
Serve premium content only from new `/api` routes that check the session. Never put it in `src/`.

## Turn on real birth charts

Choose a provider, set `ASTRO_API_URL` and `ASTRO_API_KEY`, then adjust `toProvider` and `fromProvider` in
`server/astrology.mjs` to its format. Set `VITE_API_BASE=/api`. Until then visitors see a labelled sample chart.

## Where things are

- `src/i18n/ar/`: every word on the site (interface, articles, readings, signs, daily messages)
- `src/i18n/index.tsx`: how to add English
- `src/services/`: moon and sky, chart, membership, journal
- `src/components/`, `src/pages/`, `src/styles/` (brand colours at the top of `base.css`)
- `scripts/sample-chart.mjs`: how the sample chart was computed
