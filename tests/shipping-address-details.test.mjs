import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAddressDetails, buildAddressDetailCorrections, composeShippingAddress } from '../lib/shipping-address-details.mjs';
test('address details preserve imported fields and exclude unchanged edits', () => {
  const address = { label: 'S01', province: 'Phnom Penh', area: 'Sen Sok', commune: 'Khmuonh', sourceFields: { 'House No': '12', 'Street No': '20', 'Village': 'Test village' } };
  const details = getAddressDetails(address);
  assert.equal(details.house, '12');
  assert.equal(details.district, 'Sen Sok');
  assert.deepEqual(buildAddressDetailCorrections(address, details).changes, {});
  const correction = buildAddressDetailCorrections(address, { ...details, label: 'New entrance' });
  assert.deepEqual(correction, { changes: { addressLabel: 'New entrance' }, previous: { addressLabel: 'S01' } });
});
test('composes readable addresses without empty or repeated location parts', () => {
  assert.equal(composeShippingAddress({ house: '12', streetNo: '20', streetName: '', village: '', commune: 'Ta Khmao', district: 'Ta Khmao', province: 'Kandal' }), 'No 12, Street 20, Ta Khmao, Kandal');
});
