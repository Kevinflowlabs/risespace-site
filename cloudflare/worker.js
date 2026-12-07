// Staging endpoint: stores contact-form submissions in KV. Email sending is switched on at go-live.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: 'bad_json' }, 400); }
      const email = clip(body.email, 200);
      if (!EMAIL_RE.test(email)) return json({ ok: false, error: 'email' }, 400);
      const rec = {
        at: new Date().toISOString(),
        source: clip(body.source, 200),
        email,
        interest: clip(body.interest || body['hm-how'] || body['sf-how'] || body['sv-how'], 100),
        name: clip(body.name, 200),
        message: clip(body.message || body.idea || body['hm-msg'] || body['sf-msg'], 2000),
      };
      const key = `contact:${rec.at}:${crypto.randomUUID()}`;
      await env.CONTACTS.put(key, JSON.stringify(rec));
      return json({ ok: true });
    }
    return env.ASSETS.fetch(request);
  },
};
