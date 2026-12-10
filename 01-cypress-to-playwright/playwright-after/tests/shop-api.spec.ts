import { test, expect } from '../fixtures/test';
import { apiSearch, type Product } from '../data/products';
import { API } from '../data/routes';
import { TEXTS } from '../data/texts';
import { customer } from '../data/users';

test.describe('Shop API', () => {
  test('rejects requests without a token', async ({ anonymousApi }) => {
    const res = await anonymousApi.get(API.me);

    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ message: TEXTS.api.unauthorized });
  });

  test('returns the logged-in customer', async ({ api }) => {
    const res = await api.get(API.me);

    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ email: customer.email });
  });

  test('searches products', async ({ anonymousApi }) => {
    const res = await anonymousApi.get(API.productSearch, { params: { q: apiSearch.term } });

    expect(res.status()).toBe(200);
    const { data } = (await res.json()) as { data: Product[] };
    expect(data.length).toBeGreaterThan(0);
    for (const product of data) {
      expect(product.name.toLowerCase()).toContain(apiSearch.term);
      expect(typeof product.price).toBe('number');
    }
  });

  test('returns validation errors', async ({ anonymousApi }) => {
    // Playwright never throws on 4xx/5xx, so there is no failOnStatusCode to remember.
    const res = await anonymousApi.post(API.messages, { data: {} });

    expect(res.status()).toBe(422);
    const errors = (await res.json()) as Record<string, string[]>;
    expect(Object.keys(errors).sort()).toEqual(['message', 'subject']);
  });
});
