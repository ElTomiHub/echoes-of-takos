import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request as httpRequest } from 'node:http';
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { makeAccountServer } from '../server/accounts.mjs';

test('the account password toggle preserves the value and masks it on submission', async () => {
  const page = readFileSync(new URL('../server/account.html', import.meta.url), 'utf8');
  assert.match(page, /id="account-password" type="password" name="password" autocomplete="current-password"/);
  assert.match(page, /type="button" id="password-visibility" aria-controls="account-password" hidden/);
  const field = { type: 'password', value: 'test-only-long-passphrase' };
  const handlers = new Map();
  const element = name => ({
    addEventListener: (event, handler) => handlers.set(name + ':' + event, handler)
  });
  const form = { ...element('form'), elements: { username: { value: 'Trainer' }, password: field }, querySelectorAll: () => [] };
  const toggle = { ...element('toggle'), textContent: 'Show password', hidden: true };
  const error = {};
  const nodes = new Map([
    ['#account-console', {}], ['#account-form', form], ['#password-visibility', toggle],
    ['#signed-in', {}], ['#account-error', error], ['#retry-sync', element('sync')],
    ['#use-cloud', element('cloud')], ['#keep-device', element('device')], ['#logout', element('logout')]
  ]);
  const requests = [];
  const scope = {
    takosAccountConfig: { endpoint: '/api/account' },
    document: { querySelector: selector => nodes.get(selector), querySelectorAll: () => [], addEventListener() {} },
    window: { addEventListener() {} },
    fetch: async (path, options) => {
      requests.push(path);
      if (path === '/api/account') return { ok: true, status: 200, json: async () => ({ username: null }) };
      assert.equal(JSON.parse(options.body).password, 'test-only-long-passphrase');
      return { ok: false, status: 401, json: async () => ({ error: 'Username or password is incorrect.' }) };
    }
  };
  runInNewContext(readFileSync(new URL('../server/account-client.js', import.meta.url), 'utf8'), scope);
  await scope.takosAccount.initialize();
  assert.equal(toggle.hidden, false);
  const click = handlers.get('toggle:click');
  click();
  assert.equal(field.type, 'text');
  assert.equal(toggle.textContent, 'Hide password');
  click();
  assert.equal(field.type, 'password');
  assert.equal(toggle.textContent, 'Show password');
  assert.deepEqual(requests, ['/api/account']);
  click();
  await handlers.get('form:submit')({ preventDefault() {}, submitter: { value: 'login' } });
  assert.equal(field.type, 'password');
  assert.equal(field.value, 'test-only-long-passphrase');
  assert.equal(error.textContent, 'Username or password is incorrect.');
});

test('account client keeps guest progress separate and syncs the signed-in save', async () => {
  const save = 'pokemon-tacos-v1';
  const username = 'VaroomRider';
  const local = new Map([[save, '{"phase":"map","floor":1}']]);
  const pending = new Set();
  let cloud = { username, revision: 2, progress: { [save]: '{"phase":"map","floor":9}' } };
  const scope = {
    takosAccountConfig: { endpoint: '/api/account' },
    document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
    window: { addEventListener() {} },
    localStorage: { getItem: key => local.get(key) ?? null, setItem: (key, value) => local.set(key, value) },
    setTimeout: callback => (pending.add(callback), callback), clearTimeout: callback => pending.delete(callback),
    fetch: async (path, { body }) => {
      if (path === '/api/account/progress') {
        const update = JSON.parse(body);
        assert.equal(update.username, username);
        assert.equal(update.revision, cloud.revision);
        cloud = { username, revision: cloud.revision + 1, progress: update.progress };
      }
      return { ok: true, status: 200, json: async () => structuredClone(cloud) };
    }
  };
  const script = readFileSync(new URL('../server/account-client.js', import.meta.url), 'utf8');
  runInNewContext(script, scope);
  await scope.takosAccount.initialize();
  assert.equal(scope.takosAccount.storage.getItem(save), '{"phase":"map","floor":9}');
  scope.takosAccount.storage.setItem(save, '{"phase":"map","floor":10}');
  for (const callback of pending) await callback();
  assert.equal(cloud.progress[save], '{"phase":"map","floor":10}');
  assert.equal(local.get(save), '{"phase":"map","floor":1}');
});

test('username accounts sync saves across devices and protect concurrent revisions', async t => {
  const origin = 'http://127.0.0.1';
  const directory = mkdtempSync(join(tmpdir(), 'takos-accounts-'));
  const database = join(directory, 'accounts.sqlite');
  let server, root;
  async function start() {
    server = makeAccountServer({ origin, database });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    root = origin + ':' + server.address().port;
  }
  const stop = () => new Promise(resolve => server.close(resolve));
  await start();
  t.after(async () => {
    if (server.listening) await stop();
    for (const file of [database, database + '-shm', database + '-wal']) rmSync(file, { force: true });
    rmdirSync(directory);
  });
  const save = 'pokemon-tacos-v1';
  const decks = 'spire-of-tacos-named-decks';
  const history = 'takos-run-history-v1';
  const username = 'VaroomRider';
  const password = 'test-only-long-passphrase-01';
  const exported = {
    [save]: JSON.stringify({ phase: 'map', floor: 4, dex: { runs: 1 } }),
    [decks]: JSON.stringify({ varoom: [{ name: 'Vroum', deck: ['pokeBall', 'fullThrottle'] }] })
  };
  function send(path, options = {}) {
    return new Promise((resolve, reject) => {
      const req = httpRequest(root + path, {
        method: options.method ?? 'GET',
        headers: {
          Host: '127.0.0.1', Origin: options.origin ?? origin,
          ...(options.cookie ? { Cookie: options.cookie } : {}),
          ...(options.body ? { 'Content-Type': 'application/json' } : {})
        }
      }, response => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', chunk => { body += chunk; });
        response.on('end', () => resolve({ status: response.statusCode, cookie: response.headers['set-cookie']?.[0], body }));
        response.on('error', reject);
      });
      req.on('error', reject);
      req.end(options.body ? JSON.stringify(options.body) : undefined);
    });
  }
  async function request(path = '', options = {}) {
    const response = await send('/api/account' + path, options);
    return { ...response, data: JSON.parse(response.body) };
  }
  const post = (path, body, cookie) => request(path, { method: 'POST', body, cookie });
  const put = (cookie, revision, progress, owner = username) =>
    request('/progress', { method: 'PUT', cookie, body: { username: owner, revision, progress } });
  const sessionCookie = response => response.cookie.split(';')[0];

  const page = await send('/');
  assert.equal(page.status, 200);
  assert.match(page.body, /await globalThis\.takosAccount\?\.initialize/);
  assert.deepEqual((await request()).data, { username: null });
  const first = await post('/signup', { username, password, progress: exported });
  assert.equal(first.status, 201);
  assert.match(first.cookie, /HttpOnly; SameSite=Strict/);
  assert.deepEqual(first.data, { username, revision: 0, progress: exported });
  const deviceOne = sessionCookie(first);
  assert.equal((await post('/signup', { username: username.toLowerCase(), password })).status, 409);
  assert.equal((await post('/login', { username, password: 'wrong password' })).status, 401);
  const second = await post('/login', { username: username.toLowerCase(), password });
  const deviceTwo = sessionCookie(second);
  assert.notEqual(deviceOne, deviceTwo);
  assert.deepEqual(second.data.progress, exported);
  const victory = {
    ...exported,
    [save]: JSON.stringify({ phase: 'victory', floor: 50, dex: { runs: 1, wins: 1 } }),
    [history]: JSON.stringify([{ id: 'run-1', starter: 'varoom', outcome: 'victory', floor: 50 }])
  };
  assert.equal((await put(deviceOne, 0, victory)).status, 200);
  const collision = await put(deviceTwo, 0, exported);
  assert.equal(collision.status, 409);
  assert.deepEqual(collision.data, { username, revision: 1, progress: victory });
  assert.deepEqual((await request('', { cookie: deviceTwo })).data.progress, victory);
  assert.equal((await put(deviceTwo, 1, {}, 'DifferentPlayer')).status, 403);
  assert.equal((await put(deviceTwo, 1, { unrelated: '{}' })).status, 400);
  assert.equal((await put(undefined, 1, {})).status, 401);
  assert.equal((await request('/progress', { method: 'PUT', origin: 'https://another.example',
    cookie: deviceTwo, body: { username, revision: 1, progress: exported } })).status, 403);
  const separate = await post('/signup', { username: 'OtherRider', password });
  assert.deepEqual(separate.data.progress, {});
  assert.equal((await put(sessionCookie(separate), 1, victory)).status, 403);
  await post('/logout', undefined, deviceOne);
  assert.deepEqual((await request('', { cookie: deviceOne })).data, { username: null });
  await stop();
  await start();
  assert.deepEqual((await request('', { cookie: deviceTwo })).data.progress, victory);
});
