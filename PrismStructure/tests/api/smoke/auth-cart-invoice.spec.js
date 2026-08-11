const { test, expect } = require('@playwright/test');
const { AuthClient } = require('../../../api-clients/AuthClient');
const { ProductClient } = require('../../../api-clients/ProductClient');
const { CartClient } = require('../../../api-clients/CartClient');
const { InvoiceClient } = require('../../../api-clients/InvoiceClient');
const { validUser, billingAddress } = require('../../../utils/dataGenerator');

test.describe('Auth, cart, and invoice lifecycle', () => {
  test('API-01 register, login, and retrieve current user with the bearer token', { tag: '@smoke' }, async ({ request }) => {
    const auth = new AuthClient(request);
    const user = validUser({ prefix: 'api' });

    const registerResp = await auth.register(user);
    expect(registerResp.status()).toBe(201);

    const loginResp = await auth.login(user.email, user.password);
    expect(loginResp.status()).toBe(200);
    const { access_token: token } = await loginResp.json();
    expect(token).toBeTruthy();

    const meResp = await auth.me(token);
    expect(meResp.status()).toBe(200);
    const me = await meResp.json();
    expect(me.email).toBe(user.email);
  });

  test('API-02 create a cart and add a product to it', { tag: '@smoke' }, async ({ request }) => {
    const auth = new AuthClient(request);
    const user = validUser({ prefix: 'api' });
    await auth.register(user);
    const loginResp = await auth.login(user.email, user.password);
    const { access_token: token } = await loginResp.json();

    const products = new ProductClient(request);
    const productsResp = await products.list();
    expect(productsResp.status()).toBe(200);
    const { data: productList } = await productsResp.json();
    expect(productList.length).toBeGreaterThan(0);
    const product = productList[0];

    const carts = new CartClient(request);
    const cartResp = await carts.create(token);
    expect(cartResp.status()).toBe(201);
    const { id: cartId } = await cartResp.json();

    const addResp = await carts.addItem(cartId, product.id, 2, token);
    expect(addResp.status()).toBe(200);

    const getResp = await carts.get(cartId, token);
    expect(getResp.status()).toBe(200);
  });

  test('API-03 generate an invoice via Cash on Delivery and see it in the invoice list', { tag: '@smoke' }, async ({ request }) => {
    const auth = new AuthClient(request);
    const user = validUser({ prefix: 'api' });
    await auth.register(user);
    const loginResp = await auth.login(user.email, user.password);
    const { access_token: token } = await loginResp.json();

    const products = new ProductClient(request);
    const { data: productList } = await (await products.list()).json();
    const product = productList[0];

    const carts = new CartClient(request);
    const { id: cartId } = await (await carts.create(token)).json();
    await carts.addItem(cartId, product.id, 1, token);

    const invoices = new InvoiceClient(request);
    const invoiceResp = await invoices.create({ ...billingAddress(), cart_id: cartId }, token);
    expect(invoiceResp.status()).toBeLessThan(300);
    const invoiceBody = await invoiceResp.json();
    expect(invoiceBody).toBeTruthy();

    const listResp = await invoices.list(token);
    expect(listResp.status()).toBe(200);
    const listBody = await listResp.json();
    expect(listBody.total).toBeGreaterThan(0);
  });
});
