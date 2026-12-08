import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topAreaProducts } from '../../scripts/local-prototype/area-sales.mjs';
const now = Date.parse('2026-12-06T00:00:00Z');
const location = { lat: 11.55, lng: 104.92 };
const order = (patch = {}) => ({ createdAt: new Date(now).toISOString(), deliveryLocation: location, lines: [{ productId: 1, quantity: 2, price: 3 }], ...patch });
test('ranks nearby sales by combined value across units without returning customer data', () => {
  assert.deepEqual(topAreaProducts([order(), order({ lines: [{ productId: 2, quantity: 1, price: 8 }, { productId: 1, quantity: 1, price: 5 }] })], location, now), [1, 2]);
});
test('excludes distant, cancelled, rejected, old and undated orders', () => {
  const orders = [order({ deliveryLocation: { lat: 12, lng: 104 } }), order({ status: 'cancelled' }), order({ status: 'rejected' }), order({ createdAt: '2026-10-01' }), order({ createdAt: undefined })];
  assert.deepEqual(topAreaProducts(orders, location, now), []);
  assert.deepEqual(topAreaProducts([order()], null, now), []);
});
