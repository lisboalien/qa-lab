import { BASE_URL } from './routes';

/**
 * The browser state of a signed-in customer. The Toolshop keeps its JWT in localStorage, not in a
 * cookie, so request.storageState() would not save it.
 */
export const signedInState = (token: string) => ({
  cookies: [],
  origins: [{ origin: BASE_URL, localStorage: [{ name: 'auth-token', value: token }] }],
});
