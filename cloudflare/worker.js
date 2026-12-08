// Contact endpoint: stores each submission in KV and emails it to info@risespace.com (Cloudflare Email Service).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TO_ADDRESS = 'info@risespace.com';
const FROM_ADDRESS = 'Rise Space Website <noreply@risespace.com>';
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // News is embargoed until 6am PST on 9 Dec 2026 (14:00 UTC). Before that the section does not exist.
    if ((url.pathname === "/news" || url.pathname.startsWith("/news/")) && Date.now() < Date.UTC(2026, 11, 9, 14, 0, 0)) {
      return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    }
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
        name: clip(body.name || body['sv-name'], 200),
        message: clip(body.message || body.idea || body['hm-msg'] || body['sf-msg'] || body['sv-msg'], 2000),
      };
      const key = `contact:${rec.at}:${crypto.randomUUID()}`;
      await env.CONTACTS.put(key, JSON.stringify(rec));
      // The submission is already saved, so a mail failure must not fail the form.
      if (env.EMAIL) {
        try {
          await env.EMAIL.send({
            to: TO_ADDRESS,
            from: FROM_ADDRESS,
            subject: `Website inquiry: ${rec.interest || rec.source || 'contact form'}`,
            text: [
              `Name: ${rec.name || '-'}`,
              `Email: ${rec.email}`,
              `Interest: ${rec.interest || '-'}`,
              `Source page: ${rec.source || '-'}`,
              `Time: ${rec.at}`,
              '',
              rec.message || '(no message)',
            ].join('\n'),
          });
        } catch (err) {
          console.error('contact email failed', err && err.message);
        }
      }
      return json({ ok: true });
    }
    // Video seeking needs partial downloads (Range). Static assets ignore Range, so serve it here.
    if (request.method === 'GET' && url.pathname.endsWith('.mp4') && request.headers.has('range')) {
      const full = await env.ASSETS.fetch(new Request(new URL(url.pathname, request.url)));
      if (!full.ok) return full;
      const buf = await full.arrayBuffer();
      const size = buf.byteLength;
      const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range')) || [];
      let start, end;
      if (m[1] === '' && m[2] !== '') { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      else { start = parseInt(m[1] || '0', 10); end = m[2] === '' || m[2] === undefined ? size - 1 : Math.min(parseInt(m[2], 10), size - 1); }
      if (isNaN(start) || isNaN(end) || start > end || start >= size) {
        return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
      }
      return new Response(buf.slice(start, end + 1), {
        status: 206,
        headers: {
          'content-type': 'video/mp4',
          'content-range': `bytes ${start}-${end}/${size}`,
          'content-length': String(end - start + 1),
          'accept-ranges': 'bytes',
          'cache-control': 'public, max-age=3600',
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
