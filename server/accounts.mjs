import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const hashPassword = promisify(scrypt);
const passwordOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const tokenLifetime = 30 * 24 * 60 * 60;
const bodyLimit = 512 * 1024;
const gameRoot = fileURLToPath(new URL('../', import.meta.url));
const saveKeys = new Set([
  'pokemon-tacos-v1', 'pokemon-tacos-starter-draft', 'spire-of-tacos-named-decks', 'takos-run-history-v1'
]);
const staticFiles = new Map([
  ['/account', ['server/account.html', 'text/html; charset=utf-8']],
  ['/account-client.js', ['server/account-client.js', 'text/javascript; charset=utf-8']],
  ['/assets/takos-emblem.svg', ['assets/takos-emblem.svg', 'image/svg+xml']],
  ['/assets/mira-office.jpg', ['assets/mira-office.jpg', 'image/jpeg']],
  ['/assets/professor-mira.jpg', ['assets/professor-mira.jpg', 'image/jpeg']],
  ['/assets/the-wilds-clearing.jpg', ['assets/the-wilds-clearing.jpg', 'image/jpeg']]
]);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

function cleanProgress(progress) {
  if (!object(progress)) throw new RequestError(400, 'Invalid save data.');
  for (const [key, value] of Object.entries(progress)) {
    if (!saveKeys.has(key) || typeof value !== 'string') throw new RequestError(400, 'Invalid save data.');
    let parsed;
    try { parsed = JSON.parse(value); } catch { throw new RequestError(400, 'Invalid save data.'); }
    const valid = key === 'takos-run-history-v1'
      ? Array.isArray(parsed) && parsed.every(record => object(record) && typeof record.id === 'string')
      : object(parsed);
    if (!valid) {
      throw new RequestError(400, 'Invalid save data.');
    }
  }
  return JSON.stringify(progress);
}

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
  return db;
}

function snapshot(account) {
  return { username: account.username, revision: account.revision, progress: JSON.parse(account.progress) };
}

export function makeAccountServer({ origin, database, trustedProxy = false }) {
  const site = new URL(origin);
  const secure = site.protocol === 'https:';
  const local = site.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(site.hostname);
  if (site.origin !== origin || (!secure && !local)) throw new Error('Set EOT_ORIGIN to the game’s HTTPS origin.');
  const db = openDatabase(database);
  const cookieName = secure ? '__Host-takos' : 'takos-local';
  const cookie = (value, age) =>
    `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
  const now = () => Math.floor(Date.now() / 1000);
  const lookup = db.prepare('SELECT * FROM account WHERE login = ?');
  const sessionLookup = db.prepare(`
    SELECT account.id, account.username, account.progress, account.revision FROM session
    JOIN account ON account.id = session.account_id WHERE session.token = ? AND expires > ?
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

  function beginSession(response, request, accountId) {
    const token = randomBytes(32).toString('base64url');
    db.prepare('DELETE FROM session WHERE token = ?').run(sessionToken(request));
    db.prepare('INSERT INTO session(token, account_id, expires) VALUES (?, ?, ?)')
      .run(digest(token), accountId, now() + tokenLifetime);
    response.setHeader('Set-Cookie', cookie(token, tokenLifetime));
  }

  async function authenticate(request, response, signup) {
    const peer = trustedProxy ? request.headers['x-forwarded-for']?.split(',').at(-1).trim() : request.socket.remoteAddress;
    limit('ip:' + (peer ?? request.socket.remoteAddress), 30);
    const body = await readJSON(request);
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = body.password;
    if (!/^[A-Za-z0-9_-]{3,24}$/.test(username) || typeof password !== 'string' || password.length > 128) {
      throw new RequestError(400, signup ? 'Use 3–24 letters, digits, underscores or hyphens and a password of 15–128 characters.' :
        'Enter your username and password.');
    }
    if (signup && [...password].length < 15) throw new RequestError(400, 'Choose a password of at least 15 characters.');
    const login = username.toLowerCase();
    limit('user:' + login, 10);
    if (activeHashes >= 2) throw new RequestError(429, 'The account service is busy. Try again shortly.');

    const progress = signup ? cleanProgress(body.progress ?? {}) : undefined;
    let account = lookup.get(login);
    const salt = signup || !account ? randomBytes(16).toString('hex') : account.salt;
    activeHashes++;
    let secret;
    try { secret = await hashPassword(password, salt, 64, passwordOptions); }
    finally { activeHashes--; }
    if (signup) {
      const inserted = db.prepare('INSERT INTO account(login, username, salt, secret, progress) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
        .run(login, username, salt, secret.toString('hex'), progress);
      if (!inserted.changes) throw new RequestError(409, 'That username is unavailable.');
      account = lookup.get(login);
    } else if (!account || !timingSafeEqual(secret, Buffer.from(account.secret, 'hex'))) {
      throw new RequestError(401, 'Username or password is incorrect.');
    }
    attempts.delete('user:' + login);
    beginSession(response, request, account.id);
    sendJSON(response, signup ? 201 : 200, snapshot(account));
  }

  async function api(request, response, path) {
    if (request.method !== 'GET' && request.headers.origin !== origin) {
      throw new RequestError(403, 'Open the account page from the game’s own address.');
    }
    if (request.method === 'POST' && ['/api/account/signup', '/api/account/login'].includes(path)) {
      return authenticate(request, response, path.endsWith('/signup'));
    }
    const token = sessionToken(request);
    const account = token ? sessionLookup.get(token, now()) : null;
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
      const serialized = cleanProgress(progress);
      const change = db.prepare('UPDATE account SET progress = ?, revision = revision + 1 WHERE id = ? AND revision = ?')
        .run(serialized, account.id, revision);
      const updated = db.prepare('SELECT username, progress, revision FROM account WHERE id = ?').get(account.id);
      return sendJSON(response, change.changes ? 200 : 409, snapshot(updated));
    }
    throw new RequestError(404, 'Not found.');
  }

  const game = readFileSync(resolve(gameRoot, 'index.html'), 'utf8').replace(
    '<script>(()=>{',
    '<script src="/account-client.js"></script><script type="module">await globalThis.takosAccount.initialize();(()=>{'
  );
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
  makeAccountServer({ origin, database, trustedProxy: process.env.EOT_TRUST_PROXY === '1' })
    .listen(port, host, () => console.log('Echoes of Takos account server listening on ' + origin));
}
