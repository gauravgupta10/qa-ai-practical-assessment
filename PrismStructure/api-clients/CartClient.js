class CartClient {
  constructor(request) {
    this.request = request;
  }

  create(token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return this.request.post('/carts', { headers });
  }

  addItem(cartId, productId, quantity, token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return this.request.post(`/carts/${cartId}`, {
      headers,
      data: { product_id: productId, quantity },
    });
  }

  updateQuantity(cartId, productId, quantity, token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return this.request.put(`/carts/${cartId}/product/quantity`, {
      headers,
      data: { product_id: productId, quantity },
    });
  }

  get(cartId, token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return this.request.get(`/carts/${cartId}`, { headers });
  }
}

module.exports = { CartClient };
