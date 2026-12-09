import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDeliveryTime, formatDeliveryTime } from '../lib/delivery-time.mjs';

test('delivery windows retain start and end times, including a midnight boundary', () => {
  assert.deepEqual(parseDeliveryTime('16:00-17:00'), { start: '16:00', end: '17:00' });
  assert.deepEqual(parseDeliveryTime('23:00-00:00'), { start: '23:00', end: '00:00' });
  assert.deepEqual(parseDeliveryTime('14:30'), { start: '14:30', end: null });
});

test('malformed, reversed and non-hour delivery windows are rejected', () => {
  for (const value of ['', null, 1600, '4 PM', '25:00', '16:60', '16:00-25:00', '16:00-15:00', '16:00-16:00', '16:00-18:00', '16:00-17:00-extra']) {
    assert.equal(parseDeliveryTime(value), null, String(value));
  }
});

test('order details display exact times and windows with the correct AM and PM', () => {
  assert.equal(formatDeliveryTime('16:00'), '4 PM');
  assert.equal(formatDeliveryTime('16:00-17:00'), '4–5 PM');
  assert.equal(formatDeliveryTime('11:00-12:00'), '11 AM – 12 PM');
  assert.equal(formatDeliveryTime('23:00-00:00'), '11 PM – 12 AM');
  assert.equal(formatDeliveryTime('14:30'), '2:30 PM');
  assert.equal(formatDeliveryTime('Legacy note'), 'Legacy note');
});
