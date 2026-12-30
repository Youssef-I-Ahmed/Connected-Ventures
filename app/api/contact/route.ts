// Contact form -> Resend (REST API, no SDK).
// Env (Vercel > Settings > Environment Variables):
//   RESEND_API_KEY  re_... key from resend.com/api-keys (Sending access is enough)
//   CONTACT_FROM    sender on a domain verified in Resend, e.g. "Connected Ventures <website@connected-ventures.co>"
//                   (until a domain is verified, "onboarding@resend.dev" only delivers to the Resend account owner)
//   CONTACT_TO      optional: recipient(s), comma separated. Left out, messages go to connect@connected.group, the address on the page
// Without the key it answers 503 and the form says plainly that nothing was sent.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FIELDS = [['name', 'Name', 200], ['email', 'Email', 200], ['phone', 'Phone', 60], ['company', 'Company', 200], ['interest', 'Interested in', 300], ['inquiry', 'Inquiry', 5000]] as const;
const REQUIRED: readonly string[] = ['name', 'email'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONG: readonly string[] = ['inquiry']; // may run over several lines
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]!);
const answer = (status: number, error?: string) => Response.json({ok: !error, error}, {status});

// Best-effort limit per instance: 5 messages in 10 minutes from one address (the hidden field stops most robots)
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now(), list = (hits.get(ip) ?? []).filter(t => now - t < 600_000);
  list.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, list);
  return list.length > 5;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return answer(400, 'bad_request'); }
  if (!body || typeof body !== 'object') return answer(400, 'bad_request');
  if (typeof body.website === 'string' && body.website.trim()) return answer(200); // a field people never see: only robots fill it

  const v: Record<string, string> = {};
  for (const [name, , max] of FIELDS) {
    const raw = body[name], text = typeof raw === 'string' ? raw.trim().slice(0, max) : '';
    v[name] = LONG.includes(name) ? text : text.replace(/[\r\n\t]+/g, ' ');
  }
  if (REQUIRED.some(name => !v[name]) || !EMAIL.test(v.email)) return answer(422, 'invalid');
  if (limited((req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown')) return answer(429, 'rate_limited');

  const key = process.env.RESEND_API_KEY;
  const to = (process.env.CONTACT_TO || 'connect@connected.group').split(',').map(s => s.trim()).filter(Boolean);
  if (!key) { console.error('[contact] not configured: set RESEND_API_KEY'); return answer(503, 'not_configured'); }

  const rows = [...FIELDS.map(([name, label]) => [label, v[name]]), ['Site language', body.lang === 'ar' ? 'Arabic' : 'English']].filter(([, text]) => text);
  const html = `<div style="max-width:600px;margin:0 auto;padding:8px 28px 20px;background:#fff;border-top:4px solid #33201a;font-family:Arial,Helvetica,sans-serif;color:#222">
<h2 style="font-size:18px">New message from the Connected Ventures website</h2>
${rows.map(([label, text]) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5"><small style="color:#33201a">${label}</small><br><span dir="auto">${esc(text).replace(/\n/g, '<br>')}</span></p>`).join('\n')}
<p style="font-size:12px;color:#888">Reply to this email to answer ${esc(v.name)} directly.</p></div>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {Authorization: `Bearer ${key}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Connected Ventures <onboarding@resend.dev>', to, reply_to: v.email,
        subject: `Connected Ventures inquiry: ${v.name}${v.company ? ` (${v.company})` : ''}`,
        html, text: rows.map(([label, text]) => `${label}: ${text}`).join('\n') + '\n',
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (r.ok) return answer(200);
    console.error('[contact] resend error', r.status, (await r.text()).slice(0, 500));
  } catch (e) { console.error('[contact] resend unreachable', e); }
  return answer(502, 'send_failed');
}
