const { test, expect } = require('@playwright/test');
const { registerAndLogin } = require('../../../fixtures/uiAuth');
const { CatalogPage } = require('../../../pages/CatalogPage');
const { ProductPage } = require('../../../pages/ProductPage');
const { CheckoutPage } = require('../../../pages/CheckoutPage');
const { captureEvidence } = require('../../../utils/evidence');

test('TC-06 checkout cannot proceed past billing address with required fields left empty', { tag: '@regression' }, async ({ page }) => {
  // Redefined twice from the assessment's literal "single click must not create an invoice"
  // framing (see automation-and-debugging.md Entry 8): a single click was found to already
  // succeed with valid data. A follow-up attempt tested a deliberately mismatched
  // city/state/country combination (server-side cross-validation, confirmed via direct API
  // call to 422) - but that validation's exact behavior turned out to depend on which real
  // ISO country code the UI's <select> actually submits, and did not reproduce consistently
  // through the live UI across repeated runs (automation-and-debugging.md Entry 11). Settled
  // on a required-field check instead: purely client-side, deterministic, and still a
  // genuine regression case (checkout must not be completable with incomplete billing data).
  const user = await registerAndLogin(page);

  const catalog = new CatalogPage(page);
  await catalog.goto();
  await catalog.openFirstProduct();
  const product = new ProductPage(page);
  await product.addToCart();

  const checkout = new CheckoutPage(page);
  await checkout.gotoCart();
  await checkout.proceedToAddressStep();
  await checkout.selectCountryLeavingRestOfAddressEmpty(user.address);

  await expect(checkout.proceed3).toBeDisabled();
  await captureEvidence(page, 'TC-06-proceed-disabled-incomplete-address');
});

test('TC-08 checkout is blocked when the cart is empty', { tag: '@regression' }, async ({ page }) => {
  await registerAndLogin(page);

  const checkout = new CheckoutPage(page);
  await checkout.gotoEmptyCartDirectly();

  // Confirmed live: with an empty cart the checkout stepper renders (Cart/Sign In/Billing/Payment
  // labels) but no cart rows and no "proceed-1" button are rendered at all - toBeHidden() passes
  // for both "not visible" and "not present in the DOM", which covers this case.
  await expect(checkout.proceed1).toBeHidden();
  await expect(checkout.cartTotal).toBeHidden();
  await captureEvidence(page, 'TC-08-empty-cart-checkout-blocked');
});
