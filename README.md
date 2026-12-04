# ServiceLane

Home-services marketplace: storefront, booking & quotation flows, Razorpay checkout,
and an internal CRM/admin console.

## Layout

```
src/            React storefront + admin panel (Vite, React 19, Tailwind v4)
  pages/        Storefront screens
  admin/        Admin console (JWT protected, mounted at /admin)
  services/     API client and client-side session storage
server/         Express API
  routes/       Public, booking, payment, quote and admin endpoints
  db.ts         Multi-mode database layer
api-entry/      Serverless entrypoint bundled into api/index.mjs
scripts/        Build script and the Google Apps Script for the sheet bridge
data/           Local SQLite database (gitignored)
```

## Running locally

```bash
npm install --legacy-peer-deps
npm run dev          # API on :8787, storefront on :3000
```

`npm run dev` starts both processes. The storefront proxies `/api` to the API.

Other scripts:

```bash
npm test             # catalogue and validation unit tests
npm run lint         # tsc --noEmit
npm run build        # production bundle into dist/ and api/index.mjs
npm run seed         # reseed a fresh local database
npm start            # serve the built app and the API from one process
```

## Configuration

Copy `.env.example` to `.env` and fill in what you need.

| Variable | Purpose |
| --- | --- |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Live or test keys. Leave blank to run payments in simulation mode. |
| `RAZORPAY_WEBHOOK_SECRET` | Verifies webhook deliveries. Webhooks are rejected in live mode while this is unset. |
| `DATABASE_URL` | Hosted Postgres connection string. Takes precedence over the Turso variables. |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | Hosted libSQL connection. Used when `DATABASE_URL` is unset. |
| `GOOGLE_SHEETS_WEBHOOK_URL` / `GOOGLE_SHEETS_TOKEN` | Google Sheets bridge. Leave blank to skip the sheet sync. |
| `JWT_SECRET` | Signs admin session tokens. |
| `PORT` / `APP_URL` | API port and the public origin used in links. |

## Database

`server/db.ts` picks a driver at startup:

- **Local** — no hosted URL: opens a file with `node:sqlite`, creates the
  schema, and runs in WAL mode.
- **Postgres** — `DATABASE_URL` set: connects through `pg`. Positional `?`
  placeholders are rewritten to `$1..$n`.
- **libSQL** — `TURSO_DATABASE_URL` set: talks to Turso over `@libsql/client`.

All three expose the same `run` / `get` / `all` helpers, so route code is identical.
The schema is created on first boot against a hosted instance.

## Payments

The booking flow is: create booking → Razorpay order → checkout → signature
verification → capture. A booking only becomes confirmed once the payment is
captured. If the customer dismisses the checkout or the payment fails, the
booking is cancelled rather than left pending, and the cancellation is written
to the sheet.

## Google Sheets

Bookings are mirrored into a Google Sheet, one row per booking, keyed by the
booking reference. Creating a booking, capturing a payment, failing a payment,
cancelling a booking or changing its status in the admin console all refresh
that row.

Setup:

1. Create a sheet and a Google Apps Script project bound to it.
2. Paste `scripts/google-sheets-append.gs` into the script editor.
3. Add script properties: `SHEET_TOKEN` (a shared secret) and, for an
   unbound script, `SHEET_ID`.
4. Deploy the script as a web app (execute as you, access for anyone).
5. Set `GOOGLE_SHEETS_WEBHOOK_URL` to the deployment URL and
   `GOOGLE_SHEETS_TOKEN` to the same secret.

`POST /api/admin/sheets/sync` (manager or above) pushes every existing booking
to the sheet, which is how a new sheet gets backfilled.

## Photography

Category and hero images live in `src/assets/images/`. The three added later —
domestic help, plumbing and carpentry — are sourced from Unsplash
(unsplash.com/license, free for commercial use, no attribution required).
Swapping a photo means replacing the file in that folder and updating the
matching entry in `src/data/media.ts`.

## Tests

`npm test` covers catalogue integrity, search, cart totals with subscription
visit multipliers, and the multi-step form validators.

## Seeded accounts

```
admin@servicelane.in    / Admin@1234     owner
priya@servicelane.in    / Manager@1234   manager
arjun@servicelane.in    / Support@1234   support
```

## Deployment

`vercel.json` builds the storefront into `dist/` and routes `/api/*` to the
serverless bundle in `api/index.mjs`. All other paths fall through to the SPA.

Required environment variables in the Vercel project:

```
DATABASE_URL
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
JWT_SECRET
GOOGLE_SHEETS_WEBHOOK_URL
GOOGLE_SHEETS_TOKEN
```

The API creates the schema and seeds staff accounts, a sample order book and an
enquiry pipeline on its first boot against an empty database, so a fresh
database needs no manual seeding.

After the first deploy, point the Razorpay webhook at
`https://<your-domain>/api/payments/webhook` and set
`RAZORPAY_WEBHOOK_SECRET` to the matching secret.
