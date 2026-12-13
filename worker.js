// NEXVORA order backend: Cloudflare Worker. Stripe-hosted Checkout + verified webhook.
// Secrets (set with `wrangler secret put`, NEVER in GitHub): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, BRIDGE_TOKEN, optional RESEND_API_KEY.
// Vars (wrangler.toml): SITE_URL, ALLOWED_ORIGINS, LIVE_ENABLED ("no" until the owner approves), MAIL_FROM, NOTIFY_TO.
// KV binding: ORDERS.
const PACKAGES = {
  starter:  { cents: 49900,  name: 'NEXVORA Website STARTER (1-3 pages)' },
  business: { cents: 89900,  name: 'NEXVORA Website BUSINESS (up to 7 pages)' },
  premium:  { cents: 149900, name: 'NEXVORA Website PREMIUM (up to 12 pages)' }
};
const MAINT_CENTS = 4900; // EUR 49/month incl. VAT, activated after launch (not part of this checkout)
const enc = new TextEncoder();
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const emailOk = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);

function cors(req, env) {
  const o = req.headers.get('origin') || '';
  const ok = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return ok.includes(o) ? { 'access-control-allow-origin': o, 'vary': 'origin', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' } : {};
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
export async function verifyStripe(body, header, secret, now = Date.now() / 1000, tol = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; }).filter((x) => x[0]));
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  const t = Number(parts.t); if (!t || Math.abs(now - t) > tol || !sigs.length) return false;
  const exp = await hmac(secret, t + '.' + body);
  return sigs.some((s) => safeEq(s, exp));
}
const form = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) p.append(k, v); return p.toString(); };
const mode = (env) => (String(env.STRIPE_SECRET_KEY || '').startsWith('sk_live') ? 'live' : 'test');

async function createCheckout(req, env, ch) {
  const live = mode(env) === 'live';
  if (live && String(env.LIVE_ENABLED) !== 'yes') return json({ error: 'live_payments_not_approved' }, 503, ch);
  let b; try { b = await req.json(); } catch { return json({ error: 'bad_json' }, 400, ch); }
  const pkg = PACKAGES[b.package]; if (!pkg) return json({ error: 'bad_package' }, 400, ch);
  const o = { package: b.package, name: clip(b.name, 120), email: clip(b.email, 254).toLowerCase(), company: clip(b.company, 160), phone: clip(b.phone, 40), requirements: clip(b.requirements, 3000), maintenance: !!b.maintenance, lang: ['en', 'nl', 'fr', 'ar'].includes(b.lang) ? b.lang : 'en' };
  if (!o.name || !o.company || !emailOk(o.email) || o.phone.length < 5 || o.requirements.length < 10) return json({ error: 'missing_fields' }, 400, ch);
  if (b.consent !== true) return json({ error: 'terms_not_accepted' }, 400, ch);
  const id = 'ord_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const site = env.SITE_URL.replace(/\/$/, '');
  const params = {
    mode: 'payment', 'payment_method_types[0]': 'card', 'payment_method_types[1]': 'bancontact',
    'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': pkg.cents,
    'line_items[0][price_data][product_data][name]': pkg.name, 'line_items[0][price_data][product_data][description]': 'Price includes 21% VAT. Hosting and domain not included.',
    customer_email: o.email, client_reference_id: id, 'metadata[order_id]': id, 'metadata[package]': o.package, 'metadata[maintenance_interest]': String(o.maintenance),
    billing_address_collection: 'required', 'tax_id_collection[enabled]': 'true', 'invoice_creation[enabled]': 'true',
    success_url: site + '/thanks.html?sid={CHECKOUT_SESSION_ID}', cancel_url: site + '/order.html?pkg=' + o.package,
    locale: o.lang === 'ar' ? 'auto' : o.lang
  };
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' }, body: form(params) });
  const s = await r.json();
  if (!r.ok || !s.url) return json({ error: 'stripe_error' }, 502, ch);
  const rec = { id, sid: s.id, status: 'pending', mode: mode(env), amountCents: pkg.cents, created: new Date().toISOString(), ...o };
  await env.ORDERS.put('o:' + s.id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 400 });
  return json({ url: s.url }, 200, ch);
}

async function sendMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY || !to) return false;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: env.MAIL_FROM, to: [to], reply_to: env.NOTIFY_TO, subject, text }) });
  return r.ok;
}
const MAIL = {
  en: (o) => ['Order confirmed: your NEXVORA website (' + o.package + ')', `Hello ${o.name},\n\nThank you. We have received your payment for the ${o.package.toUpperCase()} website package (EUR ${(o.amountCents / 100).toFixed(2)} incl. 21% VAT).\n\nNext steps:\n1. Reply to this email with your logo, texts, photos and any links you want on the site.\n2. Tell us your domain name (or that you need one). Domain and hosting are not included in the package price.\n3. We confirm the delivery schedule in writing after we receive your content.\n\nYour order reference: ${o.id}\n\nNEXVORA AI, a trade name of Hallak bv, BE1038952251\nsales@nexvoraaistudio.com`],
  nl: (o) => ['Bestelling bevestigd: uw NEXVORA-website (' + o.package + ')', `Beste ${o.name},\n\nBedankt. Wij hebben uw betaling ontvangen voor het ${o.package.toUpperCase()}-websitepakket (EUR ${(o.amountCents / 100).toFixed(2)} incl. 21% btw).\n\nVolgende stappen:\n1. Antwoord op deze e-mail met uw logo, teksten, foto's en eventuele links voor de site.\n2. Laat ons uw domeinnaam weten (of dat u er een nodig heeft). Domeinnaam en hosting zijn niet inbegrepen in de pakketprijs.\n3. Na ontvangst van uw inhoud bevestigen wij het leveringsschema schriftelijk.\n\nUw bestelreferentie: ${o.id}\n\nNEXVORA AI, handelsnaam van Hallak bv, BE1038952251\nsales@nexvoraaistudio.com`],
  fr: (o) => ['Commande confirmée : votre site NEXVORA (' + o.package + ')', `Bonjour ${o.name},\n\nMerci. Nous avons reçu votre paiement pour le forfait site web ${o.package.toUpperCase()} (EUR ${(o.amountCents / 100).toFixed(2)} TVA 21 % comprise).\n\nProchaines étapes :\n1. Répondez à cet e-mail avec votre logo, vos textes, vos photos et les liens à intégrer.\n2. Indiquez-nous votre nom de domaine (ou si vous en avez besoin d'un). Le domaine et l'hébergement ne sont pas inclus dans le prix du forfait.\n3. Nous confirmons le calendrier de livraison par écrit après réception de vos contenus.\n\nRéférence de commande : ${o.id}\n\nNEXVORA AI, nom commercial de Hallak bv, BE1038952251\nsales@nexvoraaistudio.com`],
  ar: (o) => ['تأكيد الطلب: موقعك من NEXVORA (' + o.package + ')', `مرحباً ${o.name}،\n\nشكراً لك. استلمنا دفعتك لباقة الموقع ${o.package.toUpperCase()} (${(o.amountCents / 100).toFixed(2)} يورو شاملة ضريبة القيمة المضافة 21%).\n\nالخطوات التالية:\n1. أرسل لنا بالرد على هذه الرسالة شعارك ونصوصك وصورك وأي روابط تريدها في الموقع.\n2. أخبرنا باسم النطاق (أو إن كنت تحتاج واحداً). النطاق والاستضافة غير مشمولين في سعر الباقة.\n3. نؤكد جدول التسليم كتابةً بعد استلام المحتوى.\n\nمرجع الطلب: ${o.id}\n\nNEXVORA AI، اسم تجاري لـ Hallak bv, BE1038952251\nsales@nexvoraaistudio.com`]
};

async function markPaid(env, session) {
  const key = 'o:' + session.id; const raw = await env.ORDERS.get(key); if (!raw) return 'unknown_order';
  const o = JSON.parse(raw);
  if (o.status === 'paid') return 'already';
  if (session.payment_status !== 'paid') return 'not_paid';
  if (session.amount_total !== o.amountCents || String(session.currency).toLowerCase() !== 'eur') return 'amount_mismatch';
  o.status = 'paid'; o.paidAt = new Date().toISOString(); o.acked = false;
  await env.ORDERS.put(key, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 400 });
  await env.ORDERS.put('q:' + o.id, session.id);
  const m = (MAIL[o.lang] || MAIL.en)(o);
  o.mailCustomer = await sendMail(env, o.email, m[0], m[1]);
  o.mailTeam = await sendMail(env, env.NOTIFY_TO, 'New PAID website order ' + o.id + ' (' + o.package + ', ' + o.mode + ')', `${o.company} / ${o.name} / ${o.email} / ${o.phone}\nPackage: ${o.package}\nMaintenance interest: ${o.maintenance}\n\n${o.requirements}`);
  await env.ORDERS.put(key, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 400 });
  return 'paid';
}

async function webhook(req, env) {
  const body = await req.text();
  if (!(await verifyStripe(body, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET))) return json({ error: 'bad_signature' }, 400);
  const ev = JSON.parse(body); const s = ev.data && ev.data.object;
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') return json({ result: await markPaid(env, s) });
  if (ev.type === 'checkout.session.expired' || ev.type === 'checkout.session.async_payment_failed') {
    const raw = await env.ORDERS.get('o:' + s.id); if (raw) { const o = JSON.parse(raw); if (o.status === 'pending') { o.status = ev.type.endsWith('expired') ? 'expired' : 'failed'; await env.ORDERS.put('o:' + s.id, JSON.stringify(o)); } }
  }
  return json({ received: true });
}

// ---- Website enquiries (assessment / quote / consultation) ----
const LEAD_TYPES = ['assessment', 'quote', 'consultation', 'contact'];
async function createLead(req, env, ch) {
  let b; try { b = await req.json(); } catch { return json({ error: 'bad_json' }, 400, ch); }
  if (clip(b.hp, 50)) return json({ ok: true }, 200, ch);               // honeypot: pretend success to bots, store nothing
  const t = Number(b.t); if (!(t > 3000 && t < 86400000)) return json({ error: 'too_fast' }, 400, ch); // form open for < 3 s
  const o = { type: LEAD_TYPES.includes(b.type) ? b.type : 'contact', name: clip(b.name, 120), email: clip(b.email, 254).toLowerCase(), website: clip(b.website, 300), phone: clip(b.phone, 40), message: clip(b.message, 3000), day: clip(b.day, 20), slot: clip(b.slot, 10), topic: clip(b.topic, 120), lang: ['en', 'nl', 'fr', 'ar'].includes(b.lang) ? b.lang : 'nl' };
  if (!o.name || !emailOk(o.email) || b.consent !== true) return json({ error: 'missing_fields' }, 400, ch);
  if (o.type === 'assessment' && o.website.length < 4) return json({ error: 'missing_fields' }, 400, ch);
  if (o.type !== 'consultation' && o.message.length < 5 && o.type !== 'assessment') return json({ error: 'missing_fields' }, 400, ch);
  const ip = req.headers.get('cf-connecting-ip') || 'x'; const rk = 'r:' + ip + ':' + new Date().toISOString().slice(0, 13);
  const n = Number(await env.ORDERS.get(rk) || 0); if (n >= 6) return json({ error: 'rate_limited' }, 429, ch);
  await env.ORDERS.put(rk, String(n + 1), { expirationTtl: 7200 });
  const id = 'lead_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const rec = { id, created: new Date().toISOString(), acked: false, ...o };
  await env.ORDERS.put('l:' + id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 400 });   // durable first: this is what "delivered" means
  await env.ORDERS.put('lq:' + id, '1');
  rec.mailTeam = await sendMail(env, env.NOTIFY_TO, 'New website enquiry (' + o.type + ') ' + id, `Type: ${o.type}\nName: ${o.name}\nEmail: ${o.email}\nPhone: ${o.phone}\nWebsite: ${o.website}\nTopic: ${o.topic}\nPreferred: ${o.day} ${o.slot}\nLanguage: ${o.lang}\n\n${o.message}`);
  await env.ORDERS.put('l:' + id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 400 });
  return json({ ok: true, id }, 200, ch);
}
const authed = (req, env) => env.BRIDGE_TOKEN && safeEq(req.headers.get('authorization') || '', 'Bearer ' + env.BRIDGE_TOKEN);

export default {
  async fetch(req, env) {
    const u = new URL(req.url), ch = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ch });
    try {
      if (u.pathname === '/health') return json({ ok: true, mode: mode(env), liveApproved: String(env.LIVE_ENABLED) === 'yes' }, 200, ch);
      if (u.pathname === '/checkout' && req.method === 'POST') return await createCheckout(req, env, ch);
      if (u.pathname === '/lead' && req.method === 'POST') return await createLead(req, env, ch);
      if (u.pathname === '/leads/pending') {
        if (!authed(req, env)) return json({ error: 'unauthorized' }, 401);
        const l = await env.ORDERS.list({ prefix: 'lq:' }); const out = [];
        for (const k of l.keys) { const raw = await env.ORDERS.get('l:' + k.name.slice(3)); if (raw) { const o = JSON.parse(raw); if (!o.acked) out.push(o); } }
        return json({ leads: out });
      }
      if (u.pathname === '/leads/ack' && req.method === 'POST') {
        if (!authed(req, env)) return json({ error: 'unauthorized' }, 401);
        const { id } = await req.json(); const raw = await env.ORDERS.get('l:' + clip(id, 40)); if (!raw) return json({ error: 'unknown' }, 404);
        const o = JSON.parse(raw); o.acked = true; await env.ORDERS.put('l:' + o.id, JSON.stringify(o)); await env.ORDERS.delete('lq:' + o.id); return json({ ok: true });
      }
      if (u.pathname === '/stripe-webhook' && req.method === 'POST') return await webhook(req, env);
      if (u.pathname === '/order-status') { const raw = await env.ORDERS.get('o:' + clip(u.searchParams.get('sid'), 120)); return json({ status: raw ? JSON.parse(raw).status : 'unknown' }, 200, ch); }
      if (u.pathname === '/orders/pending') {
        if (!authed(req, env)) return json({ error: 'unauthorized' }, 401);
        const l = await env.ORDERS.list({ prefix: 'q:' }); const out = [];
        for (const k of l.keys) { const sid = await env.ORDERS.get(k.name); const raw = sid && await env.ORDERS.get('o:' + sid); if (raw) { const o = JSON.parse(raw); if (o.status === 'paid' && !o.acked) out.push(o); } }
        return json({ orders: out });
      }
      if (u.pathname === '/orders/ack' && req.method === 'POST') {
        if (!authed(req, env)) return json({ error: 'unauthorized' }, 401);
        const { id } = await req.json(); const sid = await env.ORDERS.get('q:' + clip(id, 60)); const raw = sid && await env.ORDERS.get('o:' + sid);
        if (!raw) return json({ error: 'unknown' }, 404); const o = JSON.parse(raw); o.acked = true; await env.ORDERS.put('o:' + sid, JSON.stringify(o)); await env.ORDERS.delete('q:' + o.id); return json({ ok: true });
      }
      return json({ error: 'not_found' }, 404, ch);
    } catch (e) { return json({ error: 'server_error' }, 500, ch); }
  }
};
