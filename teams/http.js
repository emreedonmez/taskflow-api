import { token } from './service.js';
const cookie = '__Host-tf';
const code = /^([a-f0-9]{64})\.([a-f0-9]{64})$/;
export const reply = (status, error) => Response.json({ error }, { status });
export function secure(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries({
    'cache-control': 'no-store',
    'content-security-policy':
      "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:",
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'strict-transport-security': 'max-age=31536000',
  }))
    headers.set(k, v);
  return new Response(response.body, { headers, status: response.status });
}
async function read(request) {
  if (!request.body || Number(request.headers.get('content-length')) > 8192) return;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let payload = '',
    size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 8192) {
      await reader.cancel();
      return;
    }
    payload += decoder.decode(value, { stream: true });
  }
  return JSON.parse(payload + decoder.decode());
}
export async function route(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
  if (request.method !== 'POST') return reply(405, 'method');
  if (request.headers.get('origin') !== url.origin || request.headers.get('x-taskflow') !== '1')
    return reply(403, 'denied');
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return reply(415, 'type');
  const action = url.pathname.substring(5);
  const entry = ['create', 'login', 'join'].includes(action);
  const limit = entry ? env.AUTH : env.TRAFFIC;
  const { success } = await limit.limit({
    key: request.headers.get('CF-Connecting-IP') || 'local',
  });
  if (!success) return reply(429, 'limit');
  let body;
  try {
    body = await read(request);
  } catch {
    return reply(400, 'invalid');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, 'invalid');
  let team, session;
  if (action === 'create') team = token();
  else {
    const raw = entry
      ? body.key
      : request.headers
          .get('cookie')
          ?.split(/;\s*/)
          .find((x) => x.startsWith(cookie + '='))
          ?.slice(cookie.length + 1);
    if (action === 'board' && !raw) return Response.json({ board: null });
    if (typeof raw !== 'string' || !code.test(raw)) return reply(401, 'expired');
    const parts = raw.split('.');
    team = parts[0];
    if (entry) body.key = parts[1];
    else session = parts[1];
  }
  const result = await env.BOARDS.getByName(team).fetch('https://board.internal/run', {
    method: 'POST',
    body: JSON.stringify({ action, body, session, actor: request.headers.get('x-taskflow-user') }),
  });
  if (!result.ok) return result;
  const { auth, clear, access, invite, ...data } = await result.json();
  const headers = new Headers();
  if (auth || clear)
    headers.set(
      'set-cookie',
      cookie +
        '=' +
        (clear ? '' : team + '.' + auth) +
        '; Max-Age=' +
        (clear ? 0 : 86400) +
        '; Path=/; Secure; HttpOnly; SameSite=Strict',
    );
  if (access) data.access = team + '.' + access;
  if (invite) data.invite = team + '.' + invite;
  return Response.json(data, { headers });
}
