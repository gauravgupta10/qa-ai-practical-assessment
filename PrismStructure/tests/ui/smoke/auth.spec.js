const { test, expect } = require('@playwright/test');
const { RegisterPage } = require('../../../pages/RegisterPage');
const { LoginPage } = require('../../../pages/LoginPage');
const { validUser } = require('../../../utils/dataGenerator');
const { captureEvidence } = require('../../../utils/evidence');

test('TC-01/TC-02 register a new user and log in with those credentials', { tag: '@smoke' }, async ({ page }) => {
  const user = validUser({ prefix: 'ui' });

  const registerPage = new RegisterPage(page);
  await registerPage.goto();
  await registerPage.register(user);
  // The app redirects to /auth/login on its own after a successful registration - wait for
  // that instead of issuing a second goto(), which was observed to collide with it.
  await expect(page).toHaveURL(/\/auth\/login/);

  const loginPage = new LoginPage(page);
  await loginPage.login(user.email, user.password);
  await expect(page).toHaveURL(/\/account/);
  expect(await loginPage.isLoggedIn()).toBe(true);
  await captureEvidence(page, 'TC-01-02-registered-and-logged-in');
});
