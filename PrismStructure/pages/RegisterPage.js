class RegisterPage {
  constructor(page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/auth/register', { waitUntil: 'domcontentloaded' });
  }

  async register(user) {
    await this.page.fill('[data-test="first-name"]', user.first_name);
    await this.page.fill('[data-test="last-name"]', user.last_name);
    await this.page.fill('[data-test="dob"]', user.dob);
    await this.page.selectOption('[data-test="country"]', { label: user.address.country });
    await this.page.fill('[data-test="postal_code"]', user.address.postal_code);
    await this.page.fill('[data-test="house_number"]', '1');
    await this.page.fill('[data-test="street"]', user.address.street);
    await this.page.fill('[data-test="city"]', user.address.city);
    await this.page.fill('[data-test="state"]', user.address.state);
    await this.page.fill('[data-test="phone"]', user.phone);
    await this.page.fill('[data-test="email"]', user.email);
    await this.page.fill('[data-test="password"]', user.password);
    await this.page.click('[data-test="register-submit"]');
  }
}

module.exports = { RegisterPage };
