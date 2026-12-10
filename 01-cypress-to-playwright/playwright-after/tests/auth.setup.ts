import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { test as setup, expect } from '@playwright/test';
import { API, API_URL, AUTH_FILE } from '../data/routes';
import { customer } from '../data/users';

// Runs once before the browser tests. Same idea as cy.session(), but the
// token is saved to a file and shared by every worker.
//
// request.storageState() would save only cookies here. The Toolshop keeps its JWT in
// localStorage, so the state file is written by hand. The JWT lives for 5 minutes.
setup('authenticate as customer', async ({ request, baseURL }) => {
  const res = await request.post(`${API_URL}${API.login}`, { data: customer });
  expect(res.status(), await res.text()).toBe(200);
  const { access_token } = (await res.json()) as { access_token: string };

  const state = {
    cookies: [],
    origins: [{ origin: baseURL, localStorage: [{ name: 'auth-token', value: access_token }] }],
  };
  await mkdir(dirname(AUTH_FILE), { recursive: true });
  await writeFile(AUTH_FILE, JSON.stringify(state));
});
