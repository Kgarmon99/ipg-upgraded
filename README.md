# iPG / iGT — Founder interview practice (product)

Timed drills are free. **iGT Live** is a metered partner interview: accounts get **5 free credits**, then buy packs via **Stripe Checkout**.

## What’s included

- **First-run gate** — one-liner → 3-question hot seat
- **Accounts** — email/password, httpOnly session cookie
- **Credits** — Starter $9 / 50, Founder $29 / 200, Intense $69 / 500
- **Stripe Checkout** — hosted one-time payments + webhook fulfillment
- **Server LLM proxy** — your API key stays on the server; each Live turn burns 1 credit
- **Coaches** — iPG (PG) + iGT (Garry / GBrain-style)
- **Founders dictionary**, readiness score, weak-spot drills

## Quick start (demo)

```bash
cp .env.example .env
# DEMO_MODE=1 simulates credit purchases and uses canned Live replies if no OPENAI_API_KEY
npm install
npm start
```

Open http://127.0.0.1:8787

1. Complete the first-run one-liner (or skip)
2. Sign in → get 5 free Live credits
3. Switch to **iGT** → **Live partner**
4. Buy a pack in demo mode to top up without Stripe

## Go live (real money + your API)

1. Set in `.env`:
   - `DEMO_MODE=0`
   - `OPENAI_API_KEY` (or compatible `OPENAI_BASE_URL` / `OPENAI_MODEL`)
   - `STRIPE_SECRET_KEY` (test or live)
   - `APP_URL` to your public URL
2. Webhooks:
   ```bash
   stripe listen --forward-to localhost:8787/api/stripe/webhook
   ```
   Put the printed `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
3. In production, point Stripe Dashboard webhooks to `https://your.domain/api/stripe/webhook` for `checkout.session.completed`.

Checkout uses dynamic `price_data` (no Dashboard products required). Fulfillment is idempotent via `orders.stripe_session_id`.

## Scripts

- `npm start` — production-style server
- `npm run dev` — nodemon reload

## API surface

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/signup` | Create account + 5 credits |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/me` | User + product config |
| POST | `/api/checkout` | Stripe Checkout (or demo grant) |
| GET | `/api/checkout/confirm` | Reconcile after redirect |
| POST | `/api/stripe/webhook` | Grant credits on payment |
| POST | `/api/live/chat` | Metered LLM turn |

## Notes

- Personal API keys in Settings remain as an **advanced BYOK** escape hatch.
- SQLite DB lives in `server/data/` (gitignored).
- Original iPG credit: James Cunningham & Colin Hayhurst / GoScale YC S12.
