import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getOrderDisplayNumbers } from '../lib/order-numbers.ts';

test('display numbers follow the requested sample series in creation order', () => {
  const orders = [
    { id: 'second', createdAt: '2026-12-04T10:00:00+07:00' },
    { id: 'first', createdAt: '2026-12-04T09:00:00+07:00' },
    { id: 'tomorrow', createdAt: '2026-12-04T17:00:00Z' },
  ];
  const numbers = getOrderDisplayNumbers(orders);
  assert.equal(numbers.get('first'), '261111393295');
  assert.equal(numbers.get('second'), '261111393296');
  assert.equal(numbers.get('tomorrow'), '261111393297');
  for (const number of numbers.values()) assert.match(number, /^\d{12}$/);
  assert.deepEqual(getOrderDisplayNumbers([...orders].reverse()), numbers);
  assert.equal(orders[0].id, 'second');
});

test('adding a later order preserves previous display numbers', () => {
  const previous = [{ id: 'old', createdAt: '2026-12-03T17:00:00Z' }];
  const next = getOrderDisplayNumbers([
    { id: 'new', createdAt: '2026-12-04T12:00:00Z' },
    ...previous,
  ]);
  assert.equal(next.get('old'), getOrderDisplayNumbers(previous).get('old'));
  assert.equal(next.get('new'), '261111393296');
});

test('orders without a usable creation date retain their existing reference', () => {
  const numbers = getOrderDisplayNumbers([
    { id: 'missing' },
    { id: 'invalid', createdAt: 'invalid' },
  ]);
  assert.equal(numbers.get('missing'), 'missing');
  assert.equal(numbers.get('invalid'), 'invalid');
});
