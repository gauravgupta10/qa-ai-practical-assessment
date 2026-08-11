const { test, expect } = require('@playwright/test');
const { RegisterPage } = require('../../../pages/RegisterPage');
const { LoginPage } = require('../../../pages/LoginPage');
const { validUser } = require('../../../utils/dataGenerator');
const { captureEvidence } = require('../../../utils/evidence');

test('TC-03 login fails with an incorrect password', { tag: '@regression' }, async ({ page }) => {
  const user = validUser({ prefix: 'ui-neg' });

  const registerPage = new RegisterPage(page);
  await registerPage.goto();
  await registerPage.register(user);
  // The app redirects to /auth/login on its own after a successful registration.
  await expect(page).toHaveURL(/\/auth\/login/);

  const loginPage = new LoginPage(page);
  await loginPage.login(user.email, 'WrongPass123!');

  await expect(page).toHaveURL(/\/auth\/login/);
  expect(await loginPage.isLoggedIn()).toBe(false);
  await captureEvidence(page, 'TC-03-login-rejected-wrong-password');
});
