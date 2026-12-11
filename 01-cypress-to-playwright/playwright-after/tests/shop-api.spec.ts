import { test, expect } from '../fixtures/test';
import { requiredFields } from '../data/contact';
import { apiSearch, type Product } from '../data/products';
import { API } from '../data/routes';
import { TEXTS } from '../data/texts';
import { customer } from '../data/users';

// The scenario of these tests is their fixture: anonymousApi has no token, api has the token of a customer.
test.describe('Shop API', () => {
  test.describe('without a token', () => {
    test('rejects requests without a token', async ({ anonymousApi }) => {
      const res = await anonymousApi.get(API.me);

      expect.soft(await res.text()).toContain(TEXTS.api.unauthorized);
      expect(res.status()).toBe(401);
    });

    test('searches products', async ({ anonymousApi }) => {
      const res = await anonymousApi.get(API.productSearch, { params: { q: apiSearch.term } });

      expect.soft(res.status()).toBe(200);
      const { data } = (await res.json()) as { data: Product[] };
      expect.soft(data).not.toHaveLength(0);
      expect.soft(data.filter(({ price }) => typeof price !== 'number')).toEqual([]);
      const unrelated = data.filter(({ name }) => !name.toLowerCase().includes(apiSearch.term));
      expect(unrelated).toEqual([]);
    });

    test('returns validation errors', async ({ anonymousApi }) => {
      // Playwright never throws on 4xx/5xx, so there is no failOnStatusCode to remember.
      const res = await anonymousApi.post(API.messages, { data: {} });

      expect.soft(res.status()).toBe(422);
      const errors = (await res.json()) as Record<string, string[]>;
      expect(Object.keys(errors).sort()).toEqual(requiredFields);
    });
  });

  test.describe('with the token of a customer', () => {
    test('returns the logged-in customer', async ({ api }) => {
      const res = await api.get(API.me);

      expect.soft(res.status()).toBe(200);
      expect(await res.json()).toMatchObject({ email: customer.email });
    });
  });
});
