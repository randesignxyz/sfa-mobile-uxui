import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { randomUUID } from 'node:crypto';
import ts from 'typescript';

function fixture() {
  const files = new Map();
  const products = JSON.parse(readFileSync(new URL('../lib/products.json', import.meta.url), 'utf8'));
  const source = readFileSync(new URL('../lib/static-customer-shop.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const exports = {};
  class CustomerApiError extends Error { constructor(message, status) { super(message); this.status = status; } }
  runInNewContext(compiled, {
    exports, require: name => name === './products.json' ? products : { CustomerApiError },
    sessionStorage: { getItem: key => files.get(key), setItem: (key, value) => files.set(key, value) },
    structuredClone, crypto: { randomUUID }, Date,
    fetch: () => { throw new Error('Static review must never call the network.'); },
  });
  return { request: exports.staticCustomerRequest, products, files };
}
test('static review opens with approved sample account, products and orders without an API', async () => {
  const { request, products } = fixture();
  assert.equal((await request('me')).customer.status, 'approved');
  assert.equal((await request('products')).products.length, products.length);
  assert.equal((await request('orders')).orders.length, 3);
});
test('static checkout creates a browser-only order with the selected quantities and prices', async () => {
  const { request, products, files } = fixture();
  const product = products[0];
  const result = await request('orders', 'POST', { address: 'Review address', deliveryLocation: { lat: 11.5, lng: 104.9 }, deliveryDate: '2027-01-01', deliveryTime: '09:00', notes: 'Demo only', lines: [{ productId: product.id, unit: product.unit, quantity: 100 }] });
  assert.equal(result.order.total, product.price * 100);
  assert.equal(result.order.items, 100);
  assert.equal((await request('orders')).orders.length, 4);
  assert.ok(files.has('sfa-static-shop-review-v1'));
  assert.equal((await fixture().request('orders')).orders.length, 3);
});
test('static profile changes, sign out and sign in stay separate from connected mode', async () => {
  const { request } = fixture();
  const original = (await request('me')).customer;
  const updated = await request('profile', 'PATCH', { ...original, shopName: 'Review Shop' });
  assert.equal(updated.customer.shopName, 'Review Shop');
  await request('logout', 'POST', {});
  await assert.rejects(request('me'), error => error.status === 401);
  await request('login', 'POST', { phone: '099123456' });
  assert.equal((await request('me')).customer.phone, '099123456');
  assert.equal((await request('me')).customer.shopName, 'Review Shop');
});
