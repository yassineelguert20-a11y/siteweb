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

`dist/` can be hosted on any static host. Birth charts also need the server.

## Store and PayPal

Customers pay once with PayPal. There are no subscriptions. Prices, names and texts are in the Supabase table `products`:
edit them there and the site follows. The amount charged is always read from that table by the server.

| Edge Function | Does |
| --- | --- |
| `paypal-create-order` | checks product and price, creates the order here and at PayPal |
| `paypal-capture-order` | reads the PayPal order, checks amount, currency and order, captures it, unlocks the product |
| `paypal-webhook` | verifies PayPal's signature, ignores duplicates, handles closed pages, pending payments and refunds |
| `shopify-checkout` | offers a product only if Shopify has it at the same price; creates the order here and a Shopify cart, returns Shopify's checkout address |
| `shopify-webhook` | verifies Shopify's signature, ignores duplicates, unlocks paid orders, closes refunded ones |
| `store-order` | order page: status, reading details, photo upload, 5-minute download links, moving a guest order to an account |

Secrets (Supabase, Edge Functions, Secrets): `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, and
`PAYPAL_MODE` (`sandbox` or `live`; anything else counts as sandbox). ID and secret must come from the same PayPal app and
the same environment. The site shows "payment not available" until both are set.

Webhook address: `<project URL>/functions/v1/paypal-webhook`, events `Checkout order approved` and all `Payment capture` events.

Shopify replaces PayPal. The switch happens by itself, per product, once all of this is true (until then PayPal is shown):

- Secrets `SHOPIFY_STOREFRONT_TOKEN` (public Storefront token) and `SHOPIFY_WEBHOOK_SECRET` are set. Optional: `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_PRODUCT_HANDLE`.
- The shop has one product with the handle `she-fae`, no shipping, available to the Storefront token's sales channel, with one
  variant per service: SKU `SHEFAE-<product id>` (for example `SHEFAE-chart`) and the same USD price as `products`.
- Shopify webhooks `Order payment` and `Order update` (JSON) point to `<project URL>/functions/v1/shopify-webhook`.

The payment page opens in a small window (a tab on phones) through Shopify's Checkout Kit. The customer types her email there; the
webhook copies it to the order.

If a price differs, that product is not offered through Shopify. Change it in both places.

Readings: `chart`, `partner`, `energy` and `dreams` can be drafted by Claude (`supabase/functions/_shared/auto.ts`) right after the
customer sends her details. A product does this only when `products.automatic` is true and the secret `ANTHROPIC_API_KEY` is set;
its card then says so. Optional: `READING_MODEL`. A draft is kept in the private table `reading_drafts`; the customer cannot see it.

Daily work: sign in on the site and open `#review` (also linked from the account page). Read the details and the draft, change
anything, then approve. Only that sends the reading. If the AI fails three times, or the product is not automatic, the same page is
used to write the reading by hand. Who may open it: one row per account in the table `reviewers` (`user_id` from
Authentication, Users). Orders with `mode` = `sandbox` are tests. A reply file still goes into the bucket `store`, with its path in
`reading_requests.reply_file`.

To sell a file: upload it to the bucket `store`, add a row to `products` with `kind` = `download`, and a row to
`product_files` with that product and the file path.

Deploy again after changing a function: `supabase functions deploy --no-verify-jwt` (each function checks access itself).

Tests: `supabase/tests/store.e2e.mjs` runs the real functions and database rules against stand-ins for PayPal, Auth and
Storage. The top of the file says what it needs.

## Supabase: accounts, journal, messages

Set two variables in Vercel (Settings, Environment Variables) and in a local `.env`, then redeploy:

- `VITE_SUPABASE_URL`: the project URL
- `VITE_SUPABASE_ANON_KEY`: the publishable key (`sb_publishable_...`). The build stops if a secret key is used.

Without them the site still works: the journal stays in the browser, and accounts and messages say they are off.

`supabase/migrations/20261225_accounts.sql` creates `profiles`, `journal_entries`, `memberships` and `messages` with RLS.
`20261225_store.sql` adds the store. Both are already applied to the live project. `memberships` is no longer used. `npm test` checks its access rules in a throwaway database.

Before opening sign-up to visitors, in Supabase under Authentication: set the Site URL and redirect URL to the site
address, and set up custom SMTP (the built-in sender only delivers to the project's own team).

## Turn on real birth charts

Choose a provider, set `ASTRO_API_URL` and `ASTRO_API_KEY`, then adjust `toProvider` and `fromProvider` in
`server/astrology.mjs` to its format. Set `VITE_API_BASE=/api`. Until then visitors see a labelled sample chart.

## Where things are

- `src/i18n/ar/`: every word on the site (interface, articles, readings, signs, daily messages)
- `src/i18n/index.tsx`: how to add English
- `src/services/`: moon and sky, chart, store, accounts, journal
- `src/components/`, `src/pages/`, `src/styles/` (brand colours at the top of `base.css`)
- `scripts/sample-chart.mjs`: how the sample chart was computed

## Discover yourself tests

Questions: `src/i18n/ar/tests.ts`. Result texts and planet positions: `supabase/functions/_shared/results.ts` (runs in `store-order` after payment only, never in the browser).
Option n of every question belongs to profile n of its test.
