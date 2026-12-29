import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import * as pages from './pages.js';
import { createTicketStore, validateTicket } from './tickets.js';

const PUBLIC_DIR = new URL('../public/', import.meta.url);
const CONTENT_TYPES = { css: 'text/css', js: 'text/javascript' };
const MAX_BODY_BYTES = 100_000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sendJson = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};
const sendHtml = (res, status, html) => {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
};
const redirect = (res, location) => {
  res.writeHead(303, { Location: location });
  res.end();
};

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY_BYTES) throw new HttpError(413, 'The request is too large');
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'The request body must be JSON');
  }
}

const sessionId = (req) => /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];

/** listDelayMs simulates a slow backend, so the loading state can be seen. */
export function createApp({ users, listDelayMs = 400 }) {
  const store = createTicketStore();
  const sessions = new Map();

  const signIn = async (req, res) => {
    const { username, password } = (await readJson(req)) ?? {};
    const user = users.get(username);
    if (!user || user.password !== password) throw new HttpError(401, 'Invalid username or password');
    const sid = randomUUID();
    sessions.set(sid, user);
    res.setHeader('Set-Cookie', `sid=${sid}; Path=/; HttpOnly; SameSite=Lax`);
    sendJson(res, 200, { name: user.name });
  };

  const signOut = (req, res) => {
    sessions.delete(sessionId(req));
    res.writeHead(204, { 'Set-Cookie': 'sid=; Path=/; Max-Age=0' });
    res.end();
  };

  const sendAsset = async (res, name) => {
    const body = await readFile(new URL(name, PUBLIC_DIR)).catch(() => {
      throw new HttpError(404, 'Not found');
    });
    res.writeHead(200, { 'Content-Type': CONTENT_TYPES[name.split('.').pop()] });
    res.end(body);
  };

  const handleApi = async (req, res, pathname, user) => {
    const route = `${req.method} ${pathname}`;
    if (route === 'POST /api/session') return signIn(req, res);
    if (route === 'DELETE /api/session') return signOut(req, res);
    if (!user) throw new HttpError(401, 'Sign in to continue');

    if (route === 'GET /api/tickets') {
      await delay(listDelayMs);
      return sendJson(res, 200, store.list());
    }
    if (route === 'POST /api/tickets') {
      const input = await readJson(req);
      const errors = validateTicket(input);
      if (Object.keys(errors).length) return sendJson(res, 422, { errors });
      return sendJson(res, 201, store.create(input));
    }
    throw new HttpError(404, 'Not found');
  };

  const handlePage = (req, res, pathname, user) => {
    if (pathname === '/') return user ? redirect(res, '/tickets') : sendHtml(res, 200, pages.signInPage());
    if (!user) return redirect(res, '/');
    if (pathname === '/tickets') return sendHtml(res, 200, pages.ticketsPage(user));
    if (pathname === '/tickets/new') return sendHtml(res, 200, pages.newTicketPage(user));

    const ticket = store.get(Number(/^\/tickets\/(\d+)$/.exec(pathname)?.[1]));
    if (ticket) return sendHtml(res, 200, pages.ticketPage(user, ticket));
    return sendHtml(res, 404, pages.notFoundPage(user));
  };

  return createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      const user = sessions.get(sessionId(req));
      const asset = /^\/public\/([\w-]+\.(?:css|js))$/.exec(pathname)?.[1];
      if (asset) await sendAsset(res, asset);
      else if (pathname.startsWith('/api/')) await handleApi(req, res, pathname, user);
      else handlePage(req, res, pathname, user);
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error);
      sendJson(res, error.status ?? 500, { error: error.status ? error.message : 'Something went wrong' });
    }
  });
}
