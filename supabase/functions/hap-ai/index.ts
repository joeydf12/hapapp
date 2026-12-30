// Hap: foto en tekst schatten met de Claude API.
// Alleen ingelogde accounts waarvan het e-mailadres in HAP_AI_EMAILS staat.
// Secrets (Supabase > Edge Functions > Secrets): HAP_ANTHROPIC_KEY, HAP_AI_EMAILS, optioneel HAP_AI_MODEL.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { code: 'bad_request' });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY')!,
  );
  const { data } = await supabase.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email || !data.user?.email_confirmed_at) return reply(401, { code: 'login' });

  const key = Deno.env.get('HAP_ANTHROPIC_KEY');
  const allowed = (Deno.env.get('HAP_AI_EMAILS') ?? '')
    .toLowerCase()
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (!key || !allowed.length) return reply(503, { code: 'setup' });
  if (!allowed.includes(email)) return reply(403, { code: 'forbidden' });

  let input: { ping?: boolean; prompt?: string; images?: { type: string; data: string }[] };
  try {
    const raw = await req.text();
    if (raw.length > 8_000_000) return reply(413, { code: 'too_large' });
    input = JSON.parse(raw);
  } catch {
    return reply(400, { code: 'bad_request' });
  }
  if (input.ping) return reply(200, { ready: true });
  if (typeof input.prompt !== 'string' || !input.prompt || input.prompt.length > 30_000)
    return reply(400, { code: 'bad_request' });

  const images = (input.images ?? []).slice(0, 4).filter(i => TYPES.includes(i?.type) && typeof i.data === 'string');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('HAP_AI_MODEL') || 'claude-sonnet-5-6',
      max_tokens: 4000,
      messages: [
        {
          role: 'user',
          content: [
            ...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })),
            { type: 'text', text: input.prompt },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    console.error('anthropic', res.status, (await res.text()).slice(0, 500));
    return reply(502, { code: res.status === 429 ? 'rate_limited' : res.status === 401 ? 'bad_key' : 'ai_error' });
  }
  const out = await res.json();
  const text = (out.content ?? [])
    .filter((c: { type: string }) => c.type === 'text')
    .map((c: { text: string }) => c.text)
    .join('');
  return reply(200, { text });
});
