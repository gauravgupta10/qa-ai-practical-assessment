class LoginPage {
  constructor(page) {
    this.page = page;
    this.emailInput = page.locator('[data-test="email"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.submitButton = page.locator('[data-test="login-submit"]');
    this.errorMessage = page.locator('[data-test="login-error"]');
  }

  async goto() {
    await this.page.goto('/auth/login', { waitUntil: 'domcontentloaded' });
  }

  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async isLoggedIn() {
    await this.page.waitForLoadState('domcontentloaded');
    const signInVisible = await this.page.locator('[data-test="nav-sign-in"]').isVisible().catch(() => false);
    return !signInVisible;
  }
}

module.exports = { LoginPage };
