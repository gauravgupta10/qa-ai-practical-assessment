class CatalogPage {
  constructor(page) {
    this.page = page;
    this.searchInput = page.locator('[data-test="search-query"]');
    this.searchSubmit = page.locator('[data-test="search-submit"]');
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
  }

  async firstProductHref() {
    const link = this.page.locator('a[data-test^="product-"]').first();
    return link.getAttribute('href');
  }

  async openFirstProduct() {
    const href = await this.firstProductHref();
    await this.page.goto(href, { waitUntil: 'domcontentloaded' });
  }

  async search(term) {
    await this.searchInput.fill(term);
    await this.searchSubmit.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  productCards() {
    return this.page.locator('[data-test="product-name"]');
  }
}

module.exports = { CatalogPage };
