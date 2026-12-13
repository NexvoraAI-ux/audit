# NEXVORA website orders: setup (test mode first)

How it works
1. Customer picks a package on the site, fills in details, reviews scope/price/terms, ticks both statements.
2. The site calls your order backend (a Cloudflare Worker, `worker.js`). The backend fixes the price itself (client prices are ignored), creates a Stripe-hosted Checkout (cards + Bancontact) and stores the pending order.
3. Stripe redirects to `thanks.html`. That page only SHOWS "paid" after the backend has marked the order paid from a signature-verified Stripe webhook. A redirect alone never marks anything paid.
4. On a verified paid event the backend sends the customer a confirmation + onboarding email and a notification to sales@ (only if you add a Resend key; Stripe also emails its own receipt).
5. The bridge on your PC polls the backend every minute and creates the onboarding tasks for Customer Support and the CTO in Paperclip (once per order), then acknowledges the order.

Secrets live ONLY in Cloudflare and in a local file on your PC. Never in GitHub, never in chat.

## Steps (you do these; about 20 minutes)
1. Install: `npm i -g wrangler`, then `wrangler login`.
2. In this folder: `wrangler kv namespace create ORDERS` and paste the printed id into `wrangler.toml`.
3. Set secrets (each command asks you to paste the value; use TEST mode values first):
   - `wrangler secret put STRIPE_SECRET_KEY`   (Stripe Dashboard, test mode: Developers > API keys > Secret key, starts sk_test_)
   - `wrangler secret put BRIDGE_TOKEN`        (any long random string; you also put it in step 7)
   - `wrangler secret put RESEND_API_KEY`      (optional, for emails; needs sales@nexvoraaistudio.com domain verified in Resend)
   - STRIPE_WEBHOOK_SECRET comes after step 5.
4. `wrangler deploy`. Note the URL it prints (https://nexvora-orders.<you>.workers.dev). Check `<url>/health`: it must say "mode":"test".
5. Stripe Dashboard (test mode) > Developers > Webhooks > Add endpoint: `<url>/stripe-webhook`, events: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired. Copy the Signing secret (whsec_...), then `wrangler secret put STRIPE_WEBHOOK_SECRET`.
6. Stripe Dashboard > Settings > Payment methods: make sure Cards and Bancontact are ON.
7. On your PC create `C:\Users\moham\.paperclip\instances\default\company-workspace\bridge\orders-config.json`:
   `{"url":"<worker url>","token":"<the BRIDGE_TOKEN>"}`
8. In `site.js` set `ordersApi:'<worker url>'`, upload the site to GitHub. While `ordersApi` is empty the order page shows "online payment not open, request a quotation" (safe default).
9. TEST (test mode only): order with card 4242 4242 4242 4242 (any future date, any CVC); also test Bancontact's test flow and a declined card 4000 0000 0000 0002. Check: thanks page turns to "Payment confirmed" only after a few seconds; Cloudflare logs/KV show status paid; Paperclip has two new tasks marked as test mode; replaying the webhook from Stripe does not create duplicates.

## Going live (only after you approve)
- CTO confirms profitability (task created).
- Legal review of the terms text (cancellation/withdrawal wording is a draft).
- Then: replace STRIPE_SECRET_KEY with the live key, create a LIVE webhook endpoint and replace STRIPE_WEBHOOK_SECRET, and set LIVE_ENABLED = "yes" in wrangler.toml, redeploy. Until LIVE_ENABLED is "yes" the backend refuses live keys.
- When www.nexvoraaistudio.com works over HTTPS: set SITE_URL in wrangler.toml, flip domainLive/mailLive in site.js.

Automated tests: `node test.mjs` (21 checks: price fixed server-side, bad signature/old timestamp/wrong secret rejected, unpaid or wrong-amount events never mark paid, replay is idempotent, live key refused until approved).

## Website enquiry forms (added)
The same Worker now also receives the website forms (`POST /lead`: free assessment, quotation, consultation call).
- Stored in KV first; the visitor sees "success" only after the Worker answers 200. Honeypot, 3-second minimum, 6 per hour per IP, consent required.
- The bridge (`orders-sync.js`) polls `/leads/pending` with the same `orders-config.json` and creates one Sales Manager task per qualified enquiry (tag `[lead_xxx]`, idempotent). The task asks only for a DRAFT reply for you to approve; nothing is sent automatically.
- If you set `MAIL_API_KEY`/Resend as in the order setup, each enquiry is also emailed to NOTIFY_TO (set it to sales@nexvoraaistudio.com once that mailbox is verified).
- Until `ordersApi` in site.js is set, the forms show an honest message with the email address instead of a fake success.
