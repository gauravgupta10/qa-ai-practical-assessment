class AuthClient {
  constructor(request) {
    this.request = request;
  }

  register(userPayload) {
    return this.request.post('/users/register', { data: userPayload });
  }

  login(email, password) {
    return this.request.post('/users/login', { data: { email, password } });
  }

  me(token) {
    return this.request.get('/users/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

module.exports = { AuthClient };
