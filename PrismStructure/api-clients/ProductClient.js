class ProductClient {
  constructor(request) {
    this.request = request;
  }

  list(params = {}) {
    return this.request.get('/products', { params });
  }
}

module.exports = { ProductClient };
