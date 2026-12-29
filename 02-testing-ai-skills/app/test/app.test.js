import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { loadUsers } from '../src/users.js';

const password = randomUUID();
const users = loadUsers({ HELPDESK_AGENT_PASSWORD: password });

let server;
let baseUrl;
let cookie;

const send = (method, path, { data, signedIn = true } = {}) => fetch(`${baseUrl}${path}`, {
  method,
  redirect: 'manual',
  headers: signedIn ? { cookie } : {},
  body: data && JSON.stringify(data),
});

before(async () => {
  server = createApp({ users, listDelayMs: 0 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const res = await send('POST', '/api/session', { data: { username: 'alice', password }, signedIn: false });
  cookie = res.headers.get('set-cookie').split(';')[0];
});

after(() => server.close());

describe('session', () => {
  test('rejects a wrong password', async () => {
    const res = await send('POST', '/api/session', { data: { username: 'alice', password: 'wrong' }, signedIn: false });
    assert.equal(res.status, 401);
  });

  test('sends a visitor to the sign-in page', async () => {
    const res = await send('GET', '/tickets', { signedIn: false });
    assert.equal(res.headers.get('location'), '/');
  });

  test('keeps the ticket API closed to visitors', async () => {
    const res = await send('GET', '/api/tickets', { signedIn: false });
    assert.equal(res.status, 401);
  });
});

describe('tickets', () => {
  test('creates a ticket that then appears in the list', async () => {
    const data = { title: 'Mouse is broken', priority: 'Low', category: 'Bug', description: '' };
    const created = await (await send('POST', '/api/tickets', { data })).json();
    const list = await (await send('GET', '/api/tickets')).json();
    assert.deepEqual(list.find(({ id }) => id === created.id), created);
  });

  test('answers 422 to an invalid ticket', async () => {
    const res = await send('POST', '/api/tickets', { data: { title: 'abc' } });
    assert.equal(res.status, 422);
  });

  test('escapes HTML in the ticket page', async () => {
    const data = { title: '<b>bold</b> title', priority: 'Low', category: 'Bug' };
    const { id } = await (await send('POST', '/api/tickets', { data })).json();
    const html = await (await send('GET', `/tickets/${id}`)).text();
    assert.ok(html.includes('&lt;b&gt;bold&lt;/b&gt; title'));
  });

  test('answers 404 to a ticket that does not exist', async () => {
    const res = await send('GET', '/tickets/9999');
    assert.equal(res.status, 404);
  });
});
