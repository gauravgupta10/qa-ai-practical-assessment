class InvoiceClient {
  constructor(request) {
    this.request = request;
  }

  create(invoicePayload, token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return this.request.post('/invoices', { headers, data: invoicePayload });
  }

  list(token, page) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const params = page ? { page } : {};
    return this.request.get('/invoices', { headers, params });
  }
}

module.exports = { InvoiceClient };
