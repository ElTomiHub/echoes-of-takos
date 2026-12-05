import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request as httpRequest } from 'node:http';
import { makeAccountServer } from '../server/accounts.mjs';
import { makeCloudAccountHandler } from '../server/supabase-account.mjs';
import { createRecoveryMailer, recoveryAccepted } from '../server/account-recovery.mjs';
import { digest, newToken } from '../server/account-validation.mjs';

test('password recovery requires possession of the link and preserves the save', async t => {
  const origin = 'http://127.0.0.1';
  const mail = [];
  const server = makeAccountServer({ origin, database: ':memory:', sendRecovery: message => mail.push(message) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const send = (path = '', body, cookie, method = body ? 'POST' : 'GET') => new Promise((resolve, reject) => {
    const req = httpRequest({ hostname: '127.0.0.1', port: server.address().port, method, path: '/api/account' + path,
      headers: { Host: '127.0.0.1', Origin: origin, ...cookie && { Cookie: cookie },
        ...body && { 'Content-Type': 'application/json' } } }, res => {
      let content = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { content += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(content),
        cookie: res.headers['set-cookie']?.[0]?.split(';')[0] }));
    });
    req.on('error', reject);
    req.end(body ? JSON.stringify(body) : undefined);
  });

  const username = 'SlakingFan', password = 'a long usable passphrase', nextPassword = 'a different lengthy passphrase';
  const email = 'trainer@example.test';
  const progress = { 'pokemon-tacos-v1': '{"floor":12}' };
  const first = await send('/signup', { username, password, progress, recoveryEmail: email.toUpperCase() });
  assert.equal(first.status, 201);
  assert.equal(first.body.recoveryEmail, email);
  assert.equal(mail.length, 0);
  assert.deepEqual((await send()).body, { username: null });
  const second = await send('/login', { username, password });
  assert.ok(second.cookie);

  const unknown = await send('/password-recovery', { username, recoveryEmail: 'wrong@example.test' });
  assert.equal(unknown.status, 202);
  assert.deepEqual(unknown.body, { message: recoveryAccepted });
  assert.equal(mail.length, 0);
  const known = await send('/password-recovery', { username, recoveryEmail: email });
  assert.deepEqual(known.body, unknown.body);
  await send('/password-recovery', { username, recoveryEmail: email });
  assert.equal(mail.length, 1);
  assert.equal(mail[0].email, email);
  const link = new URL(mail[0].link);
  assert.equal(link.pathname, '/server/account.html');
  assert.equal(link.search, '');
  const token = link.hash.slice('#reset='.length);
  assert.equal((await send('/password-reset', { token: newToken(), password: nextPassword })).status, 400);
  const resets = await Promise.all([1, 2].map(() => send('/password-reset', { token, password: nextPassword })));
  assert.deepEqual(resets.map(x => x.status).sort(), [200, 400]);
  for (const cookie of [first.cookie, second.cookie]) assert.equal((await send('', undefined, cookie)).body.username, null);
  assert.equal((await send('/login', { username, password })).status, 401);
  const reopened = await send('/login', { username, password: nextPassword });
  assert.deepEqual(reopened.body.progress, progress);
  assert.equal((await send('/recovery-email', { recoveryEmail: 'mistyped', password: nextPassword }, reopened.cookie, 'PUT')).status, 400);
  assert.equal((await send('/recovery-email', { recoveryEmail: 'next@example.test', password }, reopened.cookie, 'PUT')).status, 401);
  const updated = await send('/recovery-email', { recoveryEmail: 'next@example.test', password: nextPassword }, reopened.cookie, 'PUT');
  assert.deepEqual(updated.body, { recoveryEmail: 'next@example.test' });
});

test('the cloud account API stores email at signup and sends only a matching reset request', async () => {
  const origin = 'https://game.example.test';
  const destinations = [], pending = [];
  const email = 'trainer@example.test';
  let account, issued;
  const fetcher = async (url, options) => {
    const { pathname, searchParams } = new URL(url);
    const data = JSON.parse(options.body ?? 'null');
    if (pathname.endsWith('/rpc/takos_allow_auth')) return Response.json(true);
    if (pathname.endsWith('/takos_accounts') && options.method === 'POST') {
      assert.match(searchParams.get('select'), /recovery_email/);
      account = { ...data, id: 'test-account', revision: 0, credential_version: 0 };
      return Response.json([account]);
    }
    if (pathname.endsWith('/takos_sessions') && options.method === 'POST') {
      assert.equal(data.credential_version, 0);
      return Response.json([]);
    }
    if (pathname.endsWith('/rpc/takos_issue_password_reset')) {
      if (data.login_name !== account.login || data.recovery_address !== account.recovery_email) return Response.json(false);
      issued = data.token_hash;
      return Response.json(true);
    }
    assert.fail('Unexpected storage request: ' + pathname);
  };
  const handler = makeCloudAccountHandler({ origin, supabaseUrl: 'https://db.example.test', serviceKey: 'test-key',
    fetcher, sendRecovery: message => destinations.push(message), defer: task => pending.push(task) });
  const send = (path, body) => handler(new Request('https://edge.example.test/takos-account/' + path, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }));
  const signup = await send('signup', { username: 'Tester', password: 'test passphrase is long', recoveryEmail: email });
  assert.equal(signup.status, 201);
  assert.equal((await signup.json()).recoveryEmail, email);
  assert.equal(destinations.length, 0);
  const rejected = await send('password-recovery', { username: 'Tester', recoveryEmail: 'wrong@example.test' });
  const valid = await send('password-recovery', { username: 'Tester', recoveryEmail: email });
  assert.deepEqual(await valid.json(), await rejected.json());
  await Promise.all(pending);
  assert.equal(destinations.length, 1);
  const { link } = destinations[0];
  assert.equal(new URL(link).origin, origin);
  assert.equal(issued, digest(new URL(link).hash.slice('#reset='.length)));
});

test('the mail adapter requires a sender and uses the configured address for delivery', async () => {
  assert.equal(createRecoveryMailer({ apiKey: 'test' }), undefined);
  const send = createRecoveryMailer({ apiKey: 'test', from: 'game@example.test', fetcher: async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.headers.Authorization, 'Bearer test');
    const mail = JSON.parse(options.body);
    assert.equal(mail.from, 'game@example.test');
    assert.deepEqual(mail.to, ['trainer@example.test']);
    assert.match(mail.text, /#reset=example/);
    return Response.json({ id: 'test-id' });
  } });
  await send({ email: 'trainer@example.test', link: 'https://game.example.test/account#reset=example' });
});
