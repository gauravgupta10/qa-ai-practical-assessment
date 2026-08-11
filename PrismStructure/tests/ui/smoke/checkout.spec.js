const { test, expect } = require('@playwright/test');
const { registerAndLogin } = require('../../../fixtures/uiAuth');
const { CatalogPage } = require('../../../pages/CatalogPage');
const { ProductPage } = require('../../../pages/ProductPage');
const { CheckoutPage } = require('../../../pages/CheckoutPage');
const { InvoicesPage } = require('../../../pages/InvoicesPage');
const { captureEvidence } = require('../../../utils/evidence');

test.describe('Cash on Delivery checkout', () => {
  test('TC-04 add multiple items to cart and update quantity', { tag: '@smoke' }, async ({ page }) => {
    await registerAndLogin(page);

    const catalog = new CatalogPage(page);
    await catalog.goto();
    await catalog.openFirstProduct();
    const product = new ProductPage(page);
    await product.addToCart();

    const checkout = new CheckoutPage(page);
    await checkout.gotoCart();
    await expect(checkout.productQuantityInput).toBeVisible();
    await checkout.updateQuantity(3);
    await expect(checkout.productQuantityInput).toHaveValue('3');
    await captureEvidence(page, 'TC-04-cart-quantity-updated');
  });

  test('TC-05/TC-07 COD checkout with a valid address creates an invoice visible under My Invoices', { tag: '@smoke' }, async ({ page }) => {
    const user = await registerAndLogin(page);

    const catalog = new CatalogPage(page);
    await catalog.goto();
    await catalog.openFirstProduct();
    const product = new ProductPage(page);
    await product.addToCart();

    const checkout = new CheckoutPage(page);
    await checkout.gotoCart();
    await checkout.proceedToAddressStep();
    await checkout.fillBillingAddress(user.address);
    await checkout.selectPaymentMethod('Cash on Delivery');

    const invoiceResponse = await checkout.confirmOrder();
    expect(invoiceResponse, 'expected a POST /invoices call to have fired').toBeTruthy();
    expect(invoiceResponse.status()).toBeLessThan(300);
    await captureEvidence(page, 'TC-05-checkout-confirmed');

    const invoices = new InvoicesPage(page);
    // The invoice was observed (during automation) to sometimes not be queryable in the very
    // first GET /invoices response right after checkout - poll with reloads instead of a
    // single fixed wait.
    await expect(async () => {
      await invoices.goto();
      await expect(invoices.invoiceRows.first()).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
    await captureEvidence(page, 'TC-07-invoice-visible-in-my-invoices');
  });
});
