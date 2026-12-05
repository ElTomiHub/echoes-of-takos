import { bodyLimit, cleanProgress, credentials, digest, matchSecret, newToken, object,
  passwordRecord, RequestError, tokenLifetime } from './account-validation.mjs';
import { cloudCoopStore, makeCoopService } from './coop-service.mjs';
import { createRecoveryMailer, deliverRecovery, invalidResetLink, recoveryAccepted, recoveryEmail,
  recoveryIdentity, recoveryUnavailable, resetPasswordInput } from './account-recovery.mjs';

const accountFields = 'id,username,revision,progress,recovery_email';
const snapshot = ({ username, revision, progress, recovery_email }) =>
  ({ username, revision, progress, ...(recovery_email ? { recoveryEmail: recovery_email } : {}) });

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

export function makeCloudAccountHandler({ origin, supabaseUrl, serviceKey, fetcher = fetch,
  sendRecovery, accountUrl = new URL('/echoes-of-takos/server/account.html', origin).href,
  defer = () => {} }) {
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

  async function rateLimit(request, key, scope = '') {
    const peer = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-real-ip') ?? 'unknown';
    const allowed = await database('rpc/takos_allow_auth', {}, 'POST',
      { peer_key: digest(scope + peer), login_key: digest(scope + key) });
    if (!allowed) throw new RequestError(429, 'Too many attempts. Try again later.');
  }

  async function hashPassword(password, salt) {
    if (activeHashes >= 2) throw new RequestError(429, 'Too many attempts. Try again later.');
    activeHashes++;
    try { return await passwordRecord(password, salt); }
    finally { activeHashes--; }
  }

  async function authenticate(request, signup) {
    const body = await readJSON(request);
    const { username, password, login } = credentials(body, signup);
    const progress = signup ? cleanProgress(body.progress ?? {}) : undefined;
    const email = signup ? recoveryEmail(body.recoveryEmail) : undefined;
    await rateLimit(request, login);
    let account = signup ? undefined : (await database('takos_accounts', {
      select: accountFields + ',salt,secret,credential_version', login: `eq.${login}`
    }))[0];
    const record = await hashPassword(password, account?.salt);

    if (signup) {
      [account] = await database('takos_accounts', { select: accountFields + ',credential_version' }, 'POST',
        { username, login, progress, recovery_email: email, ...record });
    } else if (!account || !matchSecret(record.secret, account.secret)) {
      throw new RequestError(401, 'Username or password is incorrect.');
    }
    const token = newToken();
    await database('takos_sessions', {}, 'POST', {
      token: digest(token), account_id: account.id,
      credential_version: account.credential_version,
      expires: new Date(Date.now() + tokenLifetime * 1000).toISOString()
    });
    return json(signup ? 201 : 200, { ...snapshot(account), token });
  }

  async function sessionAccount(token,fields=accountFields) {
    if (!token) return null;
    const sessions = await database('takos_sessions', {
      token: `eq.${token}`, expires: `gt.${new Date().toISOString()}`,
      select: `credential_version,account:takos_accounts(${fields},credential_version)`
    });
    const current = sessions[0];
    return current?.account?.credential_version === current?.credential_version ? current?.account ?? null : null;
  }

  async function requestRecovery(request) {
    if (!sendRecovery) throw new RequestError(503, recoveryUnavailable);
    const { login, email } = recoveryIdentity(await readJSON(request));
    await rateLimit(request, login, 'recover:');
    const token = newToken();
    const issued = await database('rpc/takos_issue_password_reset', {}, 'POST',
      { login_name: login, recovery_address: email, token_hash: digest(token) });
    if (issued) defer(deliverRecovery(sendRecovery, accountUrl, email, token));
    return json(202, { message: recoveryAccepted });
  }

  async function resetPassword(request) {
    const { hash, password } = resetPasswordInput(await readJSON(request));
    await rateLimit(request, hash, 'reset:');
    const active = await database('takos_accounts', {
      select: 'id', reset_token_hash: `eq.${hash}`, reset_expires_at: `gt.${new Date().toISOString()}`
    });
    if (!active.length) throw new RequestError(400, invalidResetLink);
    const { salt, secret } = await hashPassword(password);
    const changed = await database('rpc/takos_finish_password_reset', {}, 'POST',
      { token_hash: hash, new_salt: salt, new_secret: secret });
    if (!changed) throw new RequestError(400, invalidResetLink);
    return json(200, { changed: true });
  }

  async function changeRecovery(request, token) {
    const account = await sessionAccount(token, 'id,username,salt,secret');
    if (!account) throw new RequestError(401, 'Sign in to update your recovery email.');
    const body = await readJSON(request);
    const email = recoveryEmail(body.recoveryEmail);
    const { password, login } = credentials({ username: account.username, password: body.password }, false);
    await rateLimit(request, login, 'email:');
    const record = await hashPassword(password, account.salt);
    if (!matchSecret(record.secret, account.secret)) throw new RequestError(401, 'Current password is incorrect.');
    const [updated] = await database('takos_accounts', {
      id: `eq.${account.id}`, credential_version: `eq.${account.credential_version}`, select: 'recovery_email'
    }, 'PATCH', { recovery_email: email, reset_token_hash: null, reset_expires_at: null });
    if (!updated) throw new RequestError(401, 'Sign in again to update your recovery email.');
    return json(200, { recoveryEmail: updated.recovery_email });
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
      if (route === '/password-recovery') {
        if (method === 'GET') return json(200, { enabled: Boolean(sendRecovery) });
        if (method === 'POST') return await requestRecovery(request);
      }
      if (method === 'POST' && route === '/password-reset') return await resetPassword(request);
      const bearer = request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
      const token = bearer ? digest(bearer) : undefined;
      if (method === 'PUT' && route === '/recovery-email') return await changeRecovery(request, token);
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
    serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    sendRecovery: createRecoveryMailer({ apiKey: Deno.env.get('RESEND_API_KEY'), from: Deno.env.get('TAKOS_RECOVERY_FROM') }),
    defer: task => globalThis.EdgeRuntime?.waitUntil(task)
  }));
}
