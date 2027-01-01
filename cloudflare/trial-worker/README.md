# SCRIBBLE-IT 14-Day Trial Manager (Cloudflare Worker)

Edge Worker that manages **14-day free trials** in Cloudflare KV until live Razorpay Payment Pages are active.

## Endpoints
| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Worker status & configured `trialDays` (`14`) |
| `POST` | `/api/trials/start` | Public | Idempotently starts a 14-day trial for `{ email, organizationName, tenantId?, companyCode?, planCode? }` |
| `GET` | `/api/trials/status` | Public | Lookup by `?tenantId=...` or `?email=...` returning `daysRemaining` & `status` |
| `POST` | `/api/trials/extend` | `Bearer ADMIN_API_SECRET` | Extends an organization's trial by `days` (1–90) |
| `POST` | `/api/trials/convert` | `Bearer ADMIN_API_SECRET` | Marks a trial as converted to a paid plan |
| `GET` | `/api/trials/admin/list` | `Bearer ADMIN_API_SECRET` | Lists all trials with active/expiring/expired/converted counts |
| `POST` | `/api/trials/webhook/razorpay` | `X-Razorpay-Signature` | Auto-converts matching trials on Razorpay `payment.captured` |

A daily cron trigger (`0 0 * * *`) marks expired trials automatically.

## Deploy with Wrangler
```bash
cd cloudflare/trial-worker
npm install
npx wrangler kv namespace create TRIALS_KV
# Paste returned id into wrangler.toml -> [[kv_namespaces]] id = "..."
npx wrangler secret put TRIAL_SIGNING_SECRET
npx wrangler secret put ADMIN_API_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET   # optional
npm run deploy
```

Then set `VITE_TRIAL_WORKER_URL="https://scribble-it-trial-worker.<your-subdomain>.workers.dev"` in your frontend build env.
