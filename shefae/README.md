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

## Supabase: accounts, journal, messages

Set two variables in Vercel (Settings, Environment Variables) and in a local `.env`, then redeploy:

- `VITE_SUPABASE_URL`: the project URL
- `VITE_SUPABASE_ANON_KEY`: the publishable key (`sb_publishable_...`). The build stops if a secret key is used.

Without them the site still works: the journal stays in the browser, and accounts and messages say they are off.

`supabase/migrations/20261225_accounts.sql` creates `profiles`, `journal_entries`, `memberships` and `messages` with RLS.
It is already applied to the live project. `npm test` checks its access rules in a throwaway database.

Before opening sign-up to visitors, in Supabase under Authentication: set the Site URL and redirect URL to the site
address, and set up custom SMTP (the built-in sender only delivers to the project's own team).

## Patreon membership verification (not switched on)

The site reads `memberships`; the browser can never write it. What remains is a trusted function that:

1. knows which signed-in person asked, and sends her to Patreon (`authorizeUrl` in `server/patreon.mjs`),
2. asks Patreon for her membership (`checkMembership`, tested with simulated replies),
3. writes `active` and `expires_at` to `memberships` with the service role.

Keep the Patreon client secret and the service role key in that function's own secrets, never in a `VITE_` variable.
Serve premium content only from tables or functions that check `memberships`. Never put it in `src/`.
The cookie sign-in in `server/index.mjs` is an earlier version of the same check and the site no longer uses it.

## Turn on real birth charts

Choose a provider, set `ASTRO_API_URL` and `ASTRO_API_KEY`, then adjust `toProvider` and `fromProvider` in
`server/astrology.mjs` to its format. Set `VITE_API_BASE=/api`. Until then visitors see a labelled sample chart.

## Where things are

- `src/i18n/ar/`: every word on the site (interface, articles, readings, signs, daily messages)
- `src/i18n/index.tsx`: how to add English
- `src/services/`: moon and sky, chart, accounts, membership, journal
- `src/components/`, `src/pages/`, `src/styles/` (brand colours at the top of `base.css`)
- `scripts/sample-chart.mjs`: how the sample chart was computed
