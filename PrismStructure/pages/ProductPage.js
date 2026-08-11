class ProductPage {
  constructor(page) {
    this.page = page;
    this.productName = page.locator('[data-test="product-name"]');
    this.addToCartButton = page.locator('[data-test="add-to-cart"]');
    this.increaseQuantityButton = page.locator('[data-test="increase-quantity"]');
    this.quantityInput = page.locator('[data-test="quantity"]');
  }

  async addToCart(quantity = 1) {
    for (let i = 1; i < quantity; i += 1) {
      await this.increaseQuantityButton.click();
    }
    // Wait for the underlying "add item" API call to actually complete rather than a fixed
    // timeout: a fixed wait was observed (during live exploration) to sometimes race the
    // click against Angular's event binding, leaving the cart empty at checkout.
    const addItemResponse = this.page.waitForResponse(
      (resp) => /\/carts\//.test(resp.url()) && resp.request().method() === 'POST'
    );
    await this.addToCartButton.click();
    await addItemResponse;
  }
}

module.exports = { ProductPage };
