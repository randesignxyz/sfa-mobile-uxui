import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCustomerTranslator } from '../lib/customer-language.ts';

test('English preserves default UI labels and customer data', () => {
  const t = createCustomerTranslator('en');
  assert.equal(t('Review Order'), 'Review Order');
  assert.equal(t('Vital 250 mL'), 'Vital 250 mL');
  assert.equal(
    t('Open profile for {name}', { name: 'Sok Dara' }),
    'Open profile for Sok Dara',
  );
});

test('Khmer translates UI labels while preserving names, prices and quantities', () => {
  const t = createCustomerTranslator('km');
  assert.equal(t('Cart'), 'កន្ត្រក');
  assert.match(t('Review Order'), /[\u1780-\u17ff]/);
  assert.match(t('Open profile for {name}', { name: 'Sok Dara' }), /Sok Dara/);
  const cart = t('View your cart, {count} items, total ${total}', {
    count: '100',
    total: '400.00',
  });
  assert.match(cart, /100/);
  assert.match(cart, /\$400\.00/);
  assert.doesNotMatch(cart, /\{\w+\}/);
});

test('untranslated product names and unknown messages keep their original text', () => {
  const t = createCustomerTranslator('km');
  assert.equal(t('Vital 250 mL'), 'Vital 250 mL');
  assert.equal(t('Unknown service message'), 'Unknown service message');
});
