import { test, expect } from '../fixtures/test';
import { serverError, tooShortMessage, validMessage } from '../data/contact';
import emptyProducts from '../data/empty-products.json';
import { cartItem, search } from '../data/products';
import { API, API_URL } from '../data/routes';
import { TEXTS } from '../data/texts';

const messagesUrl = `${API_URL}${API.messages}`;
const productsUrl = `${API_URL}${API.products}`;
const cartsUrl = `${API_URL}${API.carts}/`;

test.describe('Shop', () => {
  test('sends a contact message', async ({ page, contactPage }) => {
    // The API cannot delete a message, so every run leaves one on the site.
    await contactPage.goto();
    await contactPage.fillForm(validMessage);

    // Start waiting BEFORE the click, or the response can be missed.
    const sendResponse = page.waitForResponse(
      (res) => res.url() === messagesUrl && res.request().method() === 'POST'
    );
    await contactPage.send();
    const response = await sendResponse;

    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON()).toMatchObject({ message: validMessage.message });
    await expect(contactPage.banner(TEXTS.contact.sent)).toBeVisible();
  });

  test('validates the contact form', async ({ page, contactPage }) => {
    const sent: string[] = [];
    page.on('request', (req) => {
      if (req.url() === messagesUrl) sent.push(req.method());
    });
    await contactPage.goto();

    await contactPage.fillForm(tooShortMessage);
    await contactPage.send();

    await expect(contactPage.subjectError).toHaveText(TEXTS.contact.subjectRequired);
    await expect(contactPage.messageError).toHaveText(TEXTS.contact.messageTooShort);
    expect(sent).toEqual([]);
  });

  test('shows an error when the server fails', async ({ page, contactPage }) => {
    await page.route(messagesUrl, (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 500, json: serverError }) : route.fallback()
    );
    await contactPage.goto();

    await contactPage.fillForm(validMessage);
    await contactPage.send();

    await expect(contactPage.banner(serverError.message)).toBeVisible();
    await expect(contactPage.banner(TEXTS.contact.sent)).toBeHidden();
  });

  test('searches for a product by name', async ({ productsPage }) => {
    await productsPage.goto();
    await productsPage.search(search.term);

    // The whole list: the old products stay on screen for a moment, and the result is one of them.
    await expect(productsPage.productNames).toHaveText([search.result]);
  });

  test('adds a product to the cart', async ({ page, productsPage, productPage, navBar, deleteCartsAfterTest }) => {
    deleteCartsAfterTest();
    await productsPage.goto();
    await productsPage.openProduct(cartItem.name);
    await productPage.increaseQuantityTo(cartItem.quantity);

    const addResponse = page.waitForResponse(
      (res) => res.url().startsWith(cartsUrl) && res.request().method() === 'POST'
    );
    await productPage.addToCart();
    const response = await addResponse;

    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON()).toMatchObject({ quantity: cartItem.quantity });
    await expect(productPage.toast).toContainText(TEXTS.products.addedToCart);
    await expect(navBar.cartQuantity).toHaveText(String(cartItem.quantity));
  });

  test('shows the empty state', async ({ page, productsPage }) => {
    // The app lists products with the HTTP QUERY method, not GET.
    await page.route(productsUrl, (route) =>
      route.request().method() === 'QUERY' ? route.fulfill({ json: emptyProducts }) : route.fallback()
    );
    await productsPage.goto();

    await expect(productsPage.emptyState).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(0);
  });
});
