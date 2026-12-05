import { bodyLimit, cleanProgress, credentials, digest, matchSecret, newToken, object,
  passwordRecord, RequestError, tokenLifetime } from './account-validation.mjs';
import { cloudCoopStore, makeCoopService } from './coop-service.mjs';

const accountFields = 'id,username,revision,progress';
const snapshot = ({ username, revision, progress }) => ({ username, revision, progress });

async function readJSON(request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, 'Send JSON data.');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, 'Invalid request.');
  const decoder = new TextDecoder();
  let raw = '', length = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > bodyLimit) {
      await reader.cancel();
      throw new RequestError(413, 'This save is too large.');
    }
    raw += decoder.decode(value, { stream: true });
  }
  let result;
  try { result = JSON.parse(raw + decoder.decode()); } catch { throw new RequestError(400, 'Invalid request.'); }
  if (!object(result)) throw new RequestError(400, 'Invalid request.');
  return result;
}

export function makeCloudAccountHandler({ origin, supabaseUrl, serviceKey, fetcher = fetch }) {
  if (!origin || !supabaseUrl || !serviceKey) throw new Error('Account service settings are incomplete.');
  const cors = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Vary': 'Origin'
  };
  const json = (status, body) => Response.json(body, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });
  let activeHashes = 0;

  async function database(path, query = {}, method = 'GET', data) {
    const response = await fetcher(`${supabaseUrl}/rest/v1/${path}?${new URLSearchParams(query)}`, {
      method,
      headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json', 'Prefer': 'return=representation' },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    if (response.status === 409 && path === 'takos_accounts' && method === 'POST') {
      throw new RequestError(409, 'That username is unavailable.');
    }
    if (!response.ok) throw new Error('Progress storage request failed with status ' + response.status);
    return response.status === 204 ? null : response.json();
  }
  const coop=makeCoopService(cloudCoopStore(database));

  async function authenticate(request, signup) {
    const body = await readJSON(request);
    const { username, password, login } = credentials(body, signup);
    const progress = signup ? cleanProgress(body.progress ?? {}) : undefined;
    const peer = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-real-ip') ?? 'unknown';
    const allowed = await database('rpc/takos_allow_auth', {}, 'POST', { peer_key: digest(peer), login_key: digest(login) });
    if (!allowed || activeHashes >= 2) throw new RequestError(429, 'Too many attempts. Try again later.');
    let account = signup ? undefined : (await database('takos_accounts', {
      select: accountFields + ',salt,secret', login: `eq.${login}`
    }))[0];
    let record;
    activeHashes++;
    try { record = await passwordRecord(password, account?.salt); }
    finally { activeHashes--; }

    if (signup) {
      [account] = await database('takos_accounts', { select: accountFields }, 'POST',
        { username, login, progress, ...record });
    } else if (!account || !matchSecret(record.secret, account.secret)) {
      throw new RequestError(401, 'Username or password is incorrect.');
    }
    const token = newToken();
    await database('takos_sessions', {}, 'POST', {
      token: digest(token), account_id: account.id,
      expires: new Date(Date.now() + tokenLifetime * 1000).toISOString()
    });
    return json(signup ? 201 : 200, { ...snapshot(account), token });
  }

  async function sessionAccount(token,fields=accountFields) {
    if (!token) return null;
    const sessions = await database('takos_sessions', {
      token: `eq.${token}`, expires: `gt.${new Date().toISOString()}`,
      select: `account:takos_accounts(${fields})`
    });
    return sessions[0]?.account ?? null;
  }

  return async request => {
    if (request.headers.get('origin') !== origin) {
      return Response.json({ error: 'Open the account page from the game’s own address.' }, { status: 403 });
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url=new URL(request.url);
    const route = url.pathname.split('/takos-account')[1]?.replace(/\/$/, '') ?? '';
    const method = request.method;
    try {
      if (method === 'POST' && ['/login', '/signup'].includes(route)) return await authenticate(request, route === '/signup');
      const bearer = request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
      const token = bearer ? digest(bearer) : undefined;
      if (method === 'POST' && route === '/logout') {
        if (token) await database('takos_sessions', { token: `eq.${token}` }, 'DELETE');
        return json(200, { username: null });
      }
      if(route==='/coop'||route.startsWith('/coop/')){
        const account=await sessionAccount(token,'id,username');
        const body=account&&method==='POST'?await readJSON(request):undefined;
        return json(200,await coop({route,method,account,body,query:url.searchParams}));
      }
      const account = await sessionAccount(token);
      if (method === 'GET' && route === '') return json(200, account ? snapshot(account) : { username: null });
      if (method === 'PUT' && route === '/progress') {
        if (!account) throw new RequestError(401, 'Sign in to sync your progress.');
        const { username, revision, progress } = await readJSON(request);
        if (username !== account.username) throw new RequestError(403, 'Sign in again to sync this account.');
        if (!Number.isSafeInteger(revision) || revision < 0 || revision >= 2 ** 31 - 1) {
          throw new RequestError(400, 'Invalid save revision.');
        }
        const [updated] = await database('takos_accounts', {
          id: `eq.${account.id}`, revision: `eq.${revision}`, select: accountFields
        }, 'PATCH', { progress: cleanProgress(progress), revision: revision + 1 });
        if (updated) return json(200, snapshot(updated));
        const current = await sessionAccount(token);
        if (!current) throw new RequestError(401, 'Sign in to sync your progress.');
        return json(409, snapshot(current));
      }
      throw new RequestError(404, 'Not found.');
    } catch (error) {
      if (error instanceof RequestError) return json(error.status, { error: error.message });
      console.error('Account service:', error.message);
      return json(500, { error: 'The account service could not finish the request.' });
    }
  };
}

if (globalThis.Deno?.serve) {
  Deno.serve(makeCloudAccountHandler({
    origin: 'https://eltomihub.github.io', supabaseUrl: Deno.env.get('SUPABASE_URL'),
    serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  }));
}
