import { test } from 'node:test';
import assert from 'node:assert/strict';
import customers from '../../lib/demo/se-customers.json' with { type: 'json' };

test('import groups 50 source address records into 31 customers without losing billing/shipping records', () => {
  assert.equal(customers.length, 31);
  assert.equal(new Set(customers.map((c) => c.code)).size, 31);
  assert.equal(customers.flatMap((c) => c.shippingAddresses).length, 33);
  assert.equal(customers.flatMap((c) => c.billingAddresses).length, 17);
  const addresses = customers.flatMap((c) => [...c.shippingAddresses, ...c.billingAddresses]);
  assert.equal(new Set(addresses.map((a) => a.id)).size, 50);
  for (const c of customers) {
    assert.ok(c.name && c.code && c.phone);
    assert.ok(c.province && c.region && c.province !== c.region);
    assert.ok(['Direct', 'Indirect'].includes(c.type));
    assert.equal(c.shippingAddresses.filter((a) => a.isDefault).length, 1);
    for (const a of [...c.shippingAddresses, ...c.billingAddresses]) {
      const raw = a.sourceFields;
      assert.equal(Object.keys(raw).length, 50);
      assert.equal(raw['Customer Code'], c.code);
      assert.equal(raw.Account, a.account);
      assert.equal(raw.Province, a.province);
      assert.equal(raw.District, a.area);
      assert.equal(raw.Commune, a.commune);
      assert.deepEqual(raw['Mapping Coordinate'].split(',').map(Number), [a.coordinates.lat, a.coordinates.lng]);
    }
  }
});

test('customers with several shipping sites retain independently filterable coordinates', () => {
  const customer = customers.find((c) => c.code === 'C000129');
  assert.equal(customer.shippingAddresses.length, 3);
  assert.equal(customer.billingAddresses.length, 1);
  assert.ok(new Set(customer.shippingAddresses.map((a) => a.coordinates.lng)).size > 1);
});

test('web admin mirrors all imported customer and address data', async () => {
  const { default: admin } = await import('../../work/sfa-backend-uxui/src/data/customers.json', { with: { type: 'json' } });
  for (const customer of customers) {
    const row = admin.find((entry) => entry.code === customer.code);
    assert.ok(row);
    assert.equal(row.shop, customer.name);
    assert.equal(row.type, customer.type);
    assert.equal(row.territory, customer.region);
    const addresses = [...customer.billingAddresses, ...customer.shippingAddresses];
    assert.equal(row.addresses.length, addresses.length);
    for (const address of addresses) {
      const imported = row.addresses.find((entry) => entry.id === address.id);
      assert.ok(imported);
      assert.equal(imported.latitude, address.coordinates.lat);
      assert.equal(imported.longitude, address.coordinates.lng);
      for (const [key, value] of Object.entries(address.sourceFields)) assert.equal(imported.fields[key], value ?? '');
    }
  }
});
