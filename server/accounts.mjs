import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { bodyLimit, cleanProgress, credentials, digest, matchSecret, newToken, object,
  passwordRecord, RequestError, tokenLifetime } from './account-validation.mjs';
import { makeCoopService, sqliteCoopStore } from './coop-service.mjs';
import { createRecoveryMailer, deliverRecovery, invalidResetLink, recoveryAccepted, recoveryCooldown, recoveryEmail,
  recoveryIdentity, recoveryLifetime, recoveryUnavailable, resetPasswordInput } from './account-recovery.mjs';

const gameRoot = fileURLToPath(new URL('../', import.meta.url));
const staticFiles = new Map([
  ['/account', ['server/account.html', 'text/html; charset=utf-8']],
  ['/server/account.html', ['server/account.html', 'text/html; charset=utf-8']],
  ['/account-client.js', ['server/account-client.js', 'text/javascript; charset=utf-8']],
  ['/server/account-client.js', ['server/account-client.js', 'text/javascript; charset=utf-8']],
  ['/coop.html', ['coop.html', 'text/html; charset=utf-8']],
  ['/server/coop.css', ['server/coop.css', 'text/css; charset=utf-8']],
  ['/server/coop-client.mjs', ['server/coop-client.mjs', 'text/javascript; charset=utf-8']],
  ['/server/game-core.mjs', ['server/game-core.mjs', 'text/javascript; charset=utf-8']],
  ['/assets/takos-emblem.svg', ['assets/takos-emblem.svg', 'image/svg+xml']],
  ['/assets/mira-office.jpg', ['assets/mira-office.jpg', 'image/jpeg']],
  ['/assets/professor-mira.jpg', ['assets/professor-mira.jpg', 'image/jpeg']],
  ['/assets/varoom.png', ['assets/varoom.png', 'image/png']],
  ['/assets/revavroom.png', ['assets/revavroom.png', 'image/png']],
  ['/assets/varoom-logo.webp', ['assets/varoom-logo.webp', 'image/webp']],
  ['/assets/phantump-logo.webp', ['assets/phantump-logo.webp', 'image/webp']],
  ['/assets/phantump.gif', ['assets/phantump.gif', 'image/gif']],
  ['/assets/phantump.png', ['assets/phantump.png', 'image/png']],
  ['/assets/trevenant.gif', ['assets/trevenant.gif', 'image/gif']],
  ['/assets/trevenant.png', ['assets/trevenant.png', 'image/png']],
  ['/assets/deep-caverns.jpg', ['assets/deep-caverns.jpg', 'image/jpeg']],
  ['/assets/ancient-ruins.jpg', ['assets/ancient-ruins.jpg', 'image/jpeg']],
  ['/assets/the-wilds-clearing.jpg', ['assets/the-wilds-clearing.jpg', 'image/jpeg']]
]);

async function readJSON(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, 'Send JSON data.');
  }
  const parts = [];
  let size = 0;
  for await (const part of request.iterator({ destroyOnReturn: false })) {
    size += part.length;
    if (size > bodyLimit) {
      request.resume();
      throw new RequestError(413, 'This save is too large.');
    }
    parts.push(part);
  }
  let result;
  try { result = JSON.parse(Buffer.concat(parts)); } catch { throw new RequestError(400, 'Invalid request.'); }
  if (!object(result)) throw new RequestError(400, 'Invalid request.');
  return result;
}

function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS account (
      id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, username TEXT NOT NULL,
      salt TEXT NOT NULL, secret TEXT NOT NULL, progress TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS session (
      token TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES account(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS session_expires ON session(expires);
  `);
  const accountColumns = new Set(db.prepare('PRAGMA table_info(account)').all().map(column => column.name));
  if (!accountColumns.has('recovery_email')) db.exec(`
    BEGIN IMMEDIATE;
    ALTER TABLE account ADD COLUMN recovery_email TEXT;
    ALTER TABLE account ADD COLUMN reset_token_hash TEXT;
    ALTER TABLE account ADD COLUMN reset_expires_at INTEGER;
    ALTER TABLE account ADD COLUMN reset_requested_at INTEGER;
    ALTER TABLE account ADD COLUMN credential_version INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE session ADD COLUMN credential_version INTEGER NOT NULL DEFAULT 0;
    CREATE UNIQUE INDEX account_reset_token ON account(reset_token_hash) WHERE reset_token_hash IS NOT NULL;
    COMMIT;
  `);
  return db;
}

function snapshot(account) {
  return { username: account.username, revision: account.revision, progress: JSON.parse(account.progress),
    ...(account.recovery_email ? { recoveryEmail: account.recovery_email } : {}) };
}

export function makeAccountServer({ origin, database, trustedProxy = false, sendRecovery }) {
  const site = new URL(origin);
  const secure = site.protocol === 'https:';
  const local = site.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(site.hostname);
  if (site.origin !== origin || (!secure && !local)) throw new Error('Set EOT_ORIGIN to the game’s HTTPS origin.');
  const db = openDatabase(database);
  const coop=makeCoopService(sqliteCoopStore(db));
  const cookieName = secure ? '__Host-takos' : 'takos-local';
  const cookie = (value, age) =>
    `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
  const now = () => Math.floor(Date.now() / 1000);
  const lookup = db.prepare('SELECT * FROM account WHERE login = ?');
  const sessionLookup = db.prepare(`
    SELECT account.id, account.username, account.progress, account.revision, account.recovery_email FROM session
    JOIN account ON account.id = session.account_id WHERE session.token = ? AND expires > ?
    AND session.credential_version = account.credential_version
  `);
  const attempts = new Map();
  let nextCleanup = 0;
  let activeHashes = 0;

  function limit(key, maximum) {
    const time = now();
    if (time >= nextCleanup) {
      for (const [id, record] of attempts) if (record.expires <= time) attempts.delete(id);
      db.prepare('DELETE FROM session WHERE expires <= ?').run(time);
      nextCleanup = time + 60;
    }
    let record = attempts.get(key);
    if (!record || record.expires <= time) {
      if (attempts.size >= 5000) throw new RequestError(429, 'Too many attempts. Try again later.');
      record = { count: 0, expires: time + 15 * 60 };
      attempts.set(key, record);
    }
    if (++record.count > maximum) throw new RequestError(429, 'Too many attempts. Try again later.');
  }

  function sessionToken(request) {
    const entry = (request.headers.cookie ?? '').split(';').map(value => value.trim())
      .find(value => value.startsWith(cookieName + '='));
    const raw = entry?.slice(cookieName.length + 1);
    return /^[a-zA-Z0-9_-]{43}$/.test(raw ?? '') ? digest(raw) : '';
  }

  function beginSession(response, request, account) {
    const token = newToken();
    db.prepare('DELETE FROM session WHERE token = ?').run(sessionToken(request));
    db.prepare('INSERT INTO session(token, account_id, expires, credential_version) VALUES (?, ?, ?, ?)')
      .run(digest(token), account.id, now() + tokenLifetime, account.credential_version);
    response.setHeader('Set-Cookie', cookie(token, tokenLifetime));
  }

  function requestPeer(request) {
    const peer = trustedProxy ? request.headers['x-forwarded-for']?.split(',').at(-1).trim() : request.socket.remoteAddress;
    return peer ?? request.socket.remoteAddress;
  }

  async function hashPassword(password, salt) {
    if (activeHashes >= 2) throw new RequestError(429, 'The account service is busy. Try again shortly.');
    activeHashes++;
    try { return await passwordRecord(password, salt); }
    finally { activeHashes--; }
  }

  async function authenticate(request, response, signup) {
    limit('ip:' + requestPeer(request), 30);
    const body = await readJSON(request);
    const { username, password, login } = credentials(body, signup);
    limit('user:' + login, 10);
    const progress = signup ? JSON.stringify(cleanProgress(body.progress ?? {})) : undefined;
    const email = signup ? recoveryEmail(body.recoveryEmail) : undefined;
    let account = lookup.get(login);
    const record = await hashPassword(password, signup ? undefined : account?.salt);
    if (signup) {
      const inserted = db.prepare(`INSERT INTO account(login, username, salt, secret, progress, recovery_email)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`).run(login, username, record.salt, record.secret, progress, email);
      if (!inserted.changes) throw new RequestError(409, 'That username is unavailable.');
      account = lookup.get(login);
    } else if (!account || !matchSecret(record.secret, account.secret)) {
      throw new RequestError(401, 'Username or password is incorrect.');
    }
    attempts.delete('user:' + login);
    beginSession(response, request, account);
    sendJSON(response, signup ? 201 : 200, snapshot(account));
  }

  async function requestRecovery(request, response) {
    if (!sendRecovery) throw new RequestError(503, recoveryUnavailable);
    limit('recovery-ip:' + requestPeer(request), 30);
    const { login, email } = recoveryIdentity(await readJSON(request));
    limit('recovery-user:' + login, 10);
    const token = newToken(), time = now();
    const update = db.prepare(`UPDATE account SET reset_token_hash = ?, reset_expires_at = ?, reset_requested_at = ?
      WHERE login = ? AND recovery_email = ? AND (reset_requested_at IS NULL OR reset_requested_at <= ?)`)
      .run(digest(token), time + recoveryLifetime, time, login, email, time - recoveryCooldown);
    if (update.changes) void deliverRecovery(sendRecovery, new URL('/server/account.html', origin), email, token);
    sendJSON(response, 202, { message: recoveryAccepted });
  }

  async function resetPassword(request, response) {
    limit('reset-ip:' + requestPeer(request), 30);
    const { hash, password } = resetPasswordInput(await readJSON(request));
    const active = db.prepare('SELECT id FROM account WHERE reset_token_hash = ? AND reset_expires_at > ?').get(hash, now());
    if (!active) throw new RequestError(400, invalidResetLink);
    const { salt, secret } = await hashPassword(password);
    db.exec('BEGIN IMMEDIATE');
    try {
      const updated = db.prepare(`UPDATE account
        SET salt = ?, secret = ?, credential_version = credential_version + 1, reset_token_hash = NULL, reset_expires_at = NULL
        WHERE reset_token_hash = ? AND reset_expires_at > ? RETURNING id`).get(salt, secret, hash, now());
      if (!updated) throw new RequestError(400, invalidResetLink);
      db.prepare('DELETE FROM session WHERE account_id = ?').run(updated.id);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    response.setHeader('Set-Cookie', cookie('', 0));
    sendJSON(response, 200, { changed: true });
  }

  async function changeRecovery(request, response, account) {
    if (!account) throw new RequestError(401, 'Sign in to update your recovery email.');
    const body = await readJSON(request);
    const { password, login } = credentials({ username: account.username, password: body.password }, false);
    const email = recoveryEmail(body.recoveryEmail);
    limit('email-ip:' + requestPeer(request), 30);
    limit('email-user:' + login, 10);
    const { salt, secret, credential_version } = lookup.get(login);
    const record = await hashPassword(password, salt);
    if (!matchSecret(record.secret, secret)) throw new RequestError(401, 'Current password is incorrect.');
    const changed = db.prepare(`UPDATE account SET recovery_email = ?, reset_token_hash = NULL, reset_expires_at = NULL
      WHERE id = ? AND credential_version = ?`).run(email, account.id, credential_version);
    if (!changed.changes) throw new RequestError(401, 'Sign in again to update your recovery email.');
    sendJSON(response, 200, { recoveryEmail: email });
  }

  async function api(request, response, path) {
    if (request.method !== 'GET' && request.headers.origin !== origin) {
      throw new RequestError(403, 'Open the account page from the game’s own address.');
    }
    if (request.method === 'POST' && ['/api/account/signup', '/api/account/login'].includes(path)) {
      return authenticate(request, response, path.endsWith('/signup'));
    }
    if (path === '/api/account/password-recovery') {
      if (request.method === 'GET') return sendJSON(response, 200, { enabled: Boolean(sendRecovery) });
      if (request.method === 'POST') return requestRecovery(request, response);
    }
    if (path === '/api/account/password-reset' && request.method === 'POST') return resetPassword(request, response);
    const token = sessionToken(request);
    const account = token ? sessionLookup.get(token, now()) : null;
    if (path === '/api/account/recovery-email' && request.method === 'PUT') return changeRecovery(request, response, account);
    if(path==='/api/account/coop'||path.startsWith('/api/account/coop/')){
      const body=account&&request.method==='POST'?await readJSON(request):undefined;
      const result=await coop({route:path.slice('/api/account'.length),method:request.method,account,body,
        query:new URL(request.url,origin).searchParams});
      return sendJSON(response,200,result);
    }
    if (path === '/api/account' && request.method === 'GET') {
      return sendJSON(response, 200, account ? snapshot(account) : { username: null });
    }
    if (path === '/api/account/logout' && request.method === 'POST') {
      if (token) db.prepare('DELETE FROM session WHERE token = ?').run(token);
      response.setHeader('Set-Cookie', cookie('', 0));
      return sendJSON(response, 200, { username: null });
    }
    if (path === '/api/account/progress' && request.method === 'PUT') {
      if (!account) throw new RequestError(401, 'Sign in to sync your progress.');
      const { username, revision, progress } = await readJSON(request);
      if (username !== account.username) throw new RequestError(403, 'Sign in again to sync this account.');
      if (!Number.isSafeInteger(revision) || revision < 0) throw new RequestError(400, 'Invalid save revision.');
      const serialized = JSON.stringify(cleanProgress(progress));
      const change = db.prepare('UPDATE account SET progress = ?, revision = revision + 1 WHERE id = ? AND revision = ?')
        .run(serialized, account.id, revision);
      const updated = db.prepare('SELECT username, progress, revision FROM account WHERE id = ?').get(account.id);
      return sendJSON(response, change.changes ? 200 : 409, snapshot(updated));
    }
    throw new RequestError(404, 'Not found.');
  }

  const game = readFileSync(resolve(gameRoot, 'index.html'), 'utf8');
  const server = createServer({ requestTimeout: 15000 }, async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy',
      "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "img-src 'self' https: data:; font-src https://fonts.gstatic.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      if (request.headers.host !== site.host) throw new RequestError(421, 'Incorrect game address.');
      const path = new URL(request.url, origin).pathname;
      if (path.startsWith('/api/')) return await api(request, response, path);
      if (request.method !== 'GET' && request.method !== 'HEAD') throw new RequestError(405, 'Method not allowed.');
      if (path === '/server/account-config.js' || path === '/account-config.js') {
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        response.setHeader('Cache-Control', 'no-cache');
        return response.end(request.method === 'HEAD' ? undefined : "globalThis.takosAccountConfig = { endpoint: '/api/account' };");
      }
      const file = staticFiles.get(path);
      if (!file && !['/', '/index.html'].includes(path)) throw new RequestError(404, 'Not found.');
      response.setHeader('Content-Type', file?.[1] ?? 'text/html; charset=utf-8');
      response.setHeader('Cache-Control', path.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache');
      response.end(request.method === 'HEAD' ? undefined : file ? readFileSync(resolve(gameRoot, file[0])) : game);
    } catch (error) {
      if (!(error instanceof RequestError)) console.error('Account request failed:', error.code ?? error.name);
      if (!response.headersSent) sendJSON(response, error.status ?? 500, { error: error.status ? error.message : 'The account service could not finish the request.' });
    }
  });
  server.once('close', () => db.close());
  return server;
}

function sendJSON(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT ?? 3000);
  const origin = process.env.EOT_ORIGIN ?? 'http://127.0.0.1:' + port;
  const host = process.env.HOST ?? '127.0.0.1';
  if (origin.startsWith('http:') && !['127.0.0.1', '::1'].includes(host)) {
    throw new Error('HTTP account testing is available on loopback only.');
  }
  const database = resolve(process.env.EOT_DATABASE ?? '.data/echoes-accounts.sqlite');
  makeAccountServer({ origin, database, trustedProxy: process.env.EOT_TRUST_PROXY === '1',
    sendRecovery: createRecoveryMailer({ apiKey: process.env.RESEND_API_KEY, from: process.env.TAKOS_RECOVERY_FROM }) })
    .listen(port, host, () => console.log('Echoes of Takos account server listening on ' + origin));
}
