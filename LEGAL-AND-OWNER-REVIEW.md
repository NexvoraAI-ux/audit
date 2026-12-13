# NEXVORA AI Studio: items needing owner or legal approval

## Legal review needed (draft wording written by Claude, not a lawyer)
1. Terms, section "packages": cancellation (full refund before work starts, pro-rata after), ownership after full payment, third-party licences, revision rounds definition ("one combined list"), maintenance as a separate agreement.
2. Consumer withdrawal right (Belgian/EU, 14 days) for digital services, and the checkbox wording that asks for early performance. Check also whether B2B customers are the only target.
3. Privacy policy: new paragraph on website forms and service providers (Cloudflare form service, Stripe, email). Needs processor agreements, retention periods, data location, and a contact address for GDPR requests.
4. Legal identification: Hallak bv, VAT BE1038952251, Brusselsestraat 122, 9200 Dendermonde is shown in the footer. Confirm the legal form line, the registered office, the contact email/phone and any professional disclosures required by the Belgian Code of Economic Law (Book XII) for webshops/online sellers.
5. Price statements: all prices "incl. 21% VAT". Confirm with your accountant that prices are shown correctly for B2B and B2C.
6. Refund/guarantee text is switched off (`guarantee:false`) until approved.
7. Dutch, French and Arabic legal and sales texts are machine-drafted: have native speakers review.

## Owner decisions / actions
1. sales@nexvoraaistudio.com: send a test mail, then set `mailLive:true` and `domainLive:true` in site.js. Until then the site still shows the old Gmail address.
2. Deploy the Cloudflare Worker (order-backend zip), set `ordersApi` in site.js. Forms show an honest "not active yet" message until then.
3. Sellbird Inbound Leads: Sellbird only reads an inbox. Set NOTIFY_TO to an inbox Sellbird reads (or forward sales@ to it) and add the Worker's sender address (MAIL_FROM) under `inbound.form_senders` in Sellbird's config. Enquiry mails carry the visitor in Reply-To. Not configured by Claude.
4. Verify the four Stripe links (test or live, exact amounts, VAT, collected fields).
5. CTO profitability and delivery-time confirmation is still pending; the site makes no delivery-time promise.
6. Package cumulative interpretation (Business and Premium include the lower tier's items): confirm.
7. Delete from the GitHub repo (replaced): salon.html, salon.css, shop.html, shop.css (old demos; keep shop.js, it is the order page script).
