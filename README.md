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
  db.ts         Dual-mode database layer
api/            Vercel serverless entrypoint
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
npm run build        # production bundle into dist/
npm run seed         # reseed a fresh local database
npm start            # serve the built app and the API from one process
```

## Configuration

Copy `.env.example` to `.env` and fill in what you need.

| Variable | Purpose |
| --- | --- |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Live or test keys. Leave blank to run payments in simulation mode. |
| `RAZORPAY_WEBHOOK_SECRET` | Verifies webhook deliveries. Webhooks are rejected in live mode while this is unset. |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | Hosted libSQL database. Omit locally to use `data/servicelance.db`. |
| `JWT_SECRET` | Signs admin session tokens. |
| `PORT` / `APP_URL` | API port and the public origin used in links. |

## Database

`server/db.ts` picks a driver at startup:

- **Local** — no `TURSO_DATABASE_URL`: opens a file with `node:sqlite`, creates the
  schema, and runs in WAL mode.
- **Hosted** — `TURSO_DATABASE_URL` set: talks to Turso over `@libsql/client`.
  The schema is created on first boot.

Both paths expose the same `run` / `get` / `all` helpers, so route code is identical.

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
serverless function in `api/index.ts`. All other paths fall through to the SPA.

Required environment variables in the Vercel project:

```
TURSO_DATABASE_URL
TURSO_AUTH_TOKEN
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
JWT_SECRET
```

The API creates the schema and seeds staff accounts, a sample order book and an
enquiry pipeline on its first boot against an empty database, so a fresh Turso
instance needs no manual seeding.

After the first deploy, point the Razorpay webhook at
`https://<your-domain>/api/payments/webhook` and set
`RAZORPAY_WEBHOOK_SECRET` to the matching secret.
