const { expect } = require('@playwright/test');

class CheckoutPage {
  constructor(page) {
    this.page = page;
    this.cartTotal = page.locator('[data-test="cart-total"]');
    this.productQuantityInput = page.locator('[data-test="product-quantity"]');
    this.proceed1 = page.locator('[data-test="proceed-1"]');
    this.proceed2 = page.locator('[data-test="proceed-2"]');
    this.proceed3 = page.locator('[data-test="proceed-3"]');
    this.paymentMethodSelect = page.locator('[data-test="payment-method"]');
    this.finishButton = page.locator('[data-test="finish"]');
    this.paymentSuccessMessage = page.locator('[data-test="payment-success-message"]');
  }

  async gotoCart() {
    // Using an in-app link click rather than page.goto('/checkout'): this is an Angular SPA
    // and a hard navigation was observed (during live exploration) to drop the in-memory cart
    // state, landing on an empty cart instead of the one just built up. Call this after
    // adding at least one item so "nav-cart" is actually rendered - see
    // gotoEmptyCartDirectly() for the intentionally-empty-cart case.
    await this.page.click('[data-test="nav-cart"]');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async gotoEmptyCartDirectly() {
    // For the empty-cart edge case there is no cart state to preserve, and "nav-cart" isn't
    // rendered at all when the cart has zero items, so a direct hard navigation is the only
    // way in - confirmed live to correctly land on the empty checkout stepper.
    await this.page.goto('/checkout', { waitUntil: 'domcontentloaded' });
  }

  async updateQuantity(quantity) {
    await this.productQuantityInput.fill(String(quantity));
    await this.productQuantityInput.blur();
  }

  async proceedToAddressStep() {
    await this.proceed1.click();
    await this.proceed2.click();
  }

  async fillBillingAddress(address) {
    await this.page.locator('[data-test="country"]').selectOption({ label: address.country });
    // Filling postal_code triggers an async GET /postcode-lookup call whose response handler
    // was observed (via direct network capture) to reset "house_number" back to empty - even
    // though the response body echoes back the value that was just typed. Waiting for that
    // response before filling the rest of the fields (house_number included) avoids the
    // lookup handler clobbering what we just typed.
    // Given its own short timeout rather than inheriting the test's default: if the lookup
    // never fires at all (observed on some runs - the request itself appears debounced), this
    // must not sit waiting until the overall test timeout, which was seen to tear down the
    // browser context mid-fill and fail with an unrelated "Target page ... has been closed".
    const postcodeLookupResponse = this.page
      .waitForResponse((r) => r.url().includes('/postcode-lookup'), { timeout: 5_000 })
      .catch(() => {});
    await this.page.locator('[data-test="postal_code"]').fill(address.postal_code);
    await postcodeLookupResponse;
    await this.page.locator('[data-test="house_number"]').fill('1');
    await this.page.locator('[data-test="street"]').fill(address.street);
    await this.page.locator('[data-test="city"]').fill(address.city);
    await this.page.locator('[data-test="state"]').fill(address.state);
    // Blur the last field so the form's change/blur validators re-evaluate before we check
    // "proceed-3" - Angular reactive forms here only recompute validity on (change)/(blur),
    // not on every keystroke from Playwright's fill().
    await this.page.locator('[data-test="state"]').blur();
    // Client-side validation here only checks the fields are non-empty, not that
    // city/state/country are a real, consistent combination - a mismatched but
    // non-empty address still enables "proceed-3" (confirmed live; the actual
    // cross-field check happens server-side on the POST /invoices call).
    await expect(this.proceed3).toBeEnabled({ timeout: 20_000 });
    await this.proceed3.click();
  }

  /**
   * Selects a country but leaves the rest of the billing address form untouched. Two other
   * approaches were tried and abandoned (see automation-and-debugging.md Entry 11): filling a
   * field then clearing it doesn't work because the form was observed to silently restore the
   * previously-typed value on blur, and postal_code + a known-good country triggers a postcode
   * lookup that auto-fills city/street/state regardless of what was (or wasn't) typed. Leaving
   * every other field genuinely untouched from the start is the one variant confirmed live to
   * reliably keep the form incomplete.
   */
  async selectCountryLeavingRestOfAddressEmpty(address) {
    await this.page.locator('[data-test="country"]').selectOption({ label: address.country });
  }

  async selectPaymentMethod(label = 'Cash on Delivery') {
    await expect(this.paymentMethodSelect).toBeVisible();
    await this.paymentMethodSelect.selectOption({ label });
    // Angular's reactive form needs a beat to process the (change) event and enable "finish" -
    // clicking immediately was observed to sometimes fire before the form registered the
    // selection, silently no-opping the click.
    await expect(this.finishButton).toBeEnabled({ timeout: 10_000 });
  }

  /**
   * The assessment brief states Confirm must be pressed twice to generate an invoice.
   * Direct network-level verification during automation (capturing the POST /invoices call
   * and its response) showed that with valid, cross-field-consistent billing address data a
   * click on "finish" already creates the invoice (201) - but also that
   * "[data-test=payment-success-message]" can become visible even when the click never sent
   * a POST /invoices at all (see automation-and-debugging.md Entry 8/10) - it is not a
   * reliable signal on its own. This method waits for the actual POST /invoices response
   * instead, clicking a second time if the first click didn't produce one, and returns that
   * response so the caller can assert on real status/body rather than a DOM message.
   */
  async confirmOrder() {
    const waitForInvoicePost = () =>
      this.page
        .waitForResponse((r) => /\/invoices$/.test(r.url()) && r.request().method() === 'POST', { timeout: 8_000 })
        .catch(() => null);

    let invoiceResponsePromise = waitForInvoicePost();
    await this.finishButton.click();
    let response = await invoiceResponsePromise;

    if (!response) {
      invoiceResponsePromise = waitForInvoicePost();
      await this.finishButton.click();
      response = await invoiceResponsePromise;
    }

    return response;
  }

  async isOrderConfirmed() {
    return this.paymentSuccessMessage.isVisible().catch(() => false);
  }
}

module.exports = { CheckoutPage };
