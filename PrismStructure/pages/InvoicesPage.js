class InvoicesPage {
  constructor(page) {
    this.page = page;
    this.pageTitle = page.locator('[data-test="page-title"]');
    this.invoiceRows = page.locator('table tbody tr');
  }

  async goto() {
    await this.page.goto('/account/invoices', { waitUntil: 'domcontentloaded' });
  }
}

module.exports = { InvoicesPage };
