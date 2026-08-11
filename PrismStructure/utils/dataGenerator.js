function uniqueEmail(prefix = 'qa') {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 1000)}@toolshop-test.com`;
}

// The invoice endpoint cross-validates billing_city/billing_state against billing_country
// (confirmed live: a mismatched combo like city "Testville" + country "Germany" is rejected
// with a 422 "billing_country does not match the entered address" error). This reuses the
// assessment's own example payload address (Zoey Shore / Hesselbury / Florida / TG /
// 1234AA), confirmed live to pass that check, as the one canonical address used everywhere -
// registration, the UI checkout form, and the API invoice payload - so every flow exercises
// the same, known-good data instead of each inventing its own.
const CANONICAL_ADDRESS = {
  street: 'Zoey Shore',
  city: 'Hesselbury',
  state: 'Florida',
  countryLabel: 'Togo', // <select> option text, used by the UI forms
  countryCode: 'TG', // ISO code, used by the API payload
  postal_code: '1234AA',
};

function validUser(overrides = {}) {
  return {
    first_name: 'Jane',
    last_name: 'Doe',
    email: uniqueEmail(overrides.prefix || 'qa'),
    password: 'Qa@Test1234',
    phone: '0987654321',
    dob: '1990-05-15',
    address: {
      street: CANONICAL_ADDRESS.street,
      city: CANONICAL_ADDRESS.city,
      state: CANONICAL_ADDRESS.state,
      country: CANONICAL_ADDRESS.countryLabel,
      postal_code: CANONICAL_ADDRESS.postal_code,
    },
    ...overrides,
  };
}

function billingAddress() {
  return {
    billing_street: CANONICAL_ADDRESS.street,
    billing_city: CANONICAL_ADDRESS.city,
    billing_state: CANONICAL_ADDRESS.state,
    billing_country: CANONICAL_ADDRESS.countryCode,
    billing_postal_code: CANONICAL_ADDRESS.postal_code,
    payment_method: 'cash-on-delivery',
    payment_details: {},
  };
}

module.exports = { uniqueEmail, validUser, billingAddress };
