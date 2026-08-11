const { RegisterPage } = require('../pages/RegisterPage');
const { LoginPage } = require('../pages/LoginPage');
const { validUser } = require('../utils/dataGenerator');

async function registerAndLogin(page, overrides = {}) {
  const user = validUser({ prefix: 'ui', ...overrides });

  // Waiting for the actual register/login API responses rather than a fixed timeout: a race
  // was observed (during automation) where the next page.goto() fired before the login
  // response had written the auth token to localStorage, silently leaving the session logged
  // out for the rest of the test.
  const registerPage = new RegisterPage(page);
  await registerPage.goto();
  const registerResponsePromise = page.waitForResponse((r) => r.url().includes('/users/register'));
  await registerPage.register(user);
  await registerResponsePromise;
  // The app itself redirects to /auth/login after a successful registration - wait for that
  // in-flight navigation to settle instead of issuing our own goto("/auth/login"), which was
  // observed to collide with it ("Navigation ... interrupted by another navigation").
  await page.waitForURL(/\/auth\/login/);

  const loginPage = new LoginPage(page);
  const loginResponsePromise = page.waitForResponse((r) => r.url().includes('/users/login'));
  await loginPage.login(user.email, user.password);
  await loginResponsePromise;

  return user;
}

module.exports = { registerAndLogin };
