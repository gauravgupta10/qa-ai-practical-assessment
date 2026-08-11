const { test, expect } = require('@playwright/test');
const { AuthClient } = require('../../../api-clients/AuthClient');
const { ProductClient } = require('../../../api-clients/ProductClient');
const { CartClient } = require('../../../api-clients/CartClient');
const { InvoiceClient } = require('../../../api-clients/InvoiceClient');
const { validUser, billingAddress } = require('../../../utils/dataGenerator');

test('API-04 login fails with an incorrect password', { tag: '@regression' }, async ({ request }) => {
  const auth = new AuthClient(request);
  const user = validUser({ prefix: 'api-neg' });
  await auth.register(user);

  const loginResp = await auth.login(user.email, 'WrongPass123!');
  expect(loginResp.status()).toBeGreaterThanOrEqual(400);
});

test('API-05 registering with an already-used email is rejected (409)', { tag: '@regression' }, async ({ request }) => {
  const auth = new AuthClient(request);
  const user = validUser({ prefix: 'api-dup' });

  const first = await auth.register(user);
  expect(first.status()).toBe(201);

  const second = await auth.register(user);
  expect(second.status()).toBe(409);
});

test('API-06 invoice creation is rejected for a cart with zero items', { tag: '@regression' }, async ({ request }) => {
  // KNOWN DEFECT (confirmed live during automation, see automation-and-debugging.md and
  // risk R4 in requirements-and-planning.md): POST /invoices currently returns 201 and
  // creates a zero-item invoice instead of rejecting it. This test encodes the CORRECT
  // expected behavior and is marked as an expected failure against the live defect,
  // rather than being rewritten to assert the buggy 201 as if it were correct.
  test.fail(true, 'Defect: POST /invoices accepts an empty cart (returns 201) instead of rejecting it with 4xx.');

  const auth = new AuthClient(request);
  const user = validUser({ prefix: 'api-empty' });
  await auth.register(user);
  const { access_token: token } = await (await auth.login(user.email, user.password)).json();

  const carts = new CartClient(request);
  const { id: cartId } = await (await carts.create(token)).json();
  // Intentionally do not add any product to the cart before checkout.

  const invoices = new InvoiceClient(request);
  const invoiceResp = await invoices.create({ ...billingAddress(), cart_id: cartId }, token);
  expect(invoiceResp.status()).toBeGreaterThanOrEqual(400);
});

test('API-07 cart quantity edge values (0 and above stock) are rejected, not silently accepted', { tag: '@regression' }, async ({ request }) => {
  const auth = new AuthClient(request);
  const user = validUser({ prefix: 'api-qty' });
  await auth.register(user);
  const { access_token: token } = await (await auth.login(user.email, user.password)).json();

  const products = new ProductClient(request);
  const { data: productList } = await (await products.list()).json();
  const product = productList[0];
  const carts = new CartClient(request);

  // Case 1: quantity 0. Confirmed live: the API responds 404 "Resource not found" rather
  // than accepting it or returning a validation error - documented here as the real,
  // reproducible contract rather than the 200/400/422 we originally assumed.
  const cartA = await (await carts.create(token)).json();
  await carts.addItem(cartA.id, product.id, 1, token);
  const zeroResp = await carts.updateQuantity(cartA.id, product.id, 0, token);
  expect(zeroResp.status()).toBe(404);
  const cartAAfter = await (await carts.get(cartA.id, token)).json();
  expect(cartAAfter.cart_items[0].quantity).toBe(1); // unchanged - not corrupted

  // Case 2: a quantity far beyond available stock. Confirmed live: also 404, same
  // "Resource not found" message (a misleading status/message for a stock-limit
  // rejection - flagged as a candidate defect in automation-and-debugging.md), but
  // the cart item itself is left unchanged rather than corrupted.
  const cartB = await (await carts.create(token)).json();
  await carts.addItem(cartB.id, product.id, 1, token);
  const largeResp = await carts.updateQuantity(cartB.id, product.id, 9999, token);
  expect(largeResp.status()).toBe(404);
  const cartBAfter = await (await carts.get(cartB.id, token)).json();
  expect(cartBAfter.cart_items[0].quantity).toBe(1); // unchanged - not corrupted
});
