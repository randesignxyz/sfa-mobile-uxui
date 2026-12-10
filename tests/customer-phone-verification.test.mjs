import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasVerifiedPhone, rememberVerifiedPhone, phoneVerificationKey } from '../lib/customer-phone-verification.mjs';
test('first-time verification is remembered per phone and normalized across formats', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(hasVerifiedPhone('012 345 678', storage), false);
  rememberVerifiedPhone('012 345 678', storage);
  assert.equal(hasVerifiedPhone('+855 12 345 678', storage), true);
  assert.equal(hasVerifiedPhone('099 123 456', storage), false);
  assert.equal(phoneVerificationKey('+855 12 345 678'), phoneVerificationKey('012345678'));
});
test('unavailable browser storage keeps verification required without breaking sign-in', () => {
  const storage = { getItem() { throw new Error('Unavailable'); }, setItem() { throw new Error('Unavailable'); } };
  assert.doesNotThrow(() => rememberVerifiedPhone('012345678', storage));
  assert.equal(hasVerifiedPhone('012345678', storage), false);
});
