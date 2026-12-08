import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createPrototypeServer } from '../../scripts/local-prototype/server.mjs';

const input = {
  name: 'Local Test Customer',
  shopName: 'Local Test Shop',
  phone: '012 345 678',
  address: 'Test street, Phnom Penh',
  location: { lat: 11.5564, lng: 104.9282 },
};
async function fixture(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'sfa-approval-'));
  const server = createPrototypeServer({
    dataDir,
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    rmSync(dataDir, { recursive: true, force: true });
  });
  const request = async (
    path,
    method = 'GET',
    body,
    cookie,
    origin = path.startsWith('/api/admin/')
      ? 'http://127.0.0.1:8771'
      : 'http://127.0.0.1:3000',
  ) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        Origin: origin,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      ...(method !== 'GET' && body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
    });
    return {
      status: response.status,
      data: await response.json(),
      cookie: response.headers.get('set-cookie')?.split(';')[0],
      headers: response.headers,
    };
  };
  const admin = async () =>
    (await request('/api/admin/login', 'POST', {})).cookie;
  return { request, admin, dataDir };
}

test('registration is pending, untrusted approval is ignored, and pending accounts cannot access products or orders', async (t) => {
  const { request } = await fixture(t);
  const result = await request('/api/customer/register', 'POST', {
    ...input,
    status: 'approved',
    id: 'forged',
    userId: 'AR999999',
  });
  assert.equal(result.status, 201);
  assert.equal(result.data.customer.status, 'pending');
  assert.equal(result.data.customer.userId, 'AR000001');
  assert.equal(result.data.customer.shopName, input.shopName);
  assert.notEqual(result.data.customer.id, 'forged');
  assert.match(result.headers.get('set-cookie'), /HttpOnly/);
  assert.equal(
    (await request('/api/customer/products', 'GET', undefined, result.cookie))
      .status,
    403,
  );
  assert.equal(
    (
      await request(
        '/api/customer/orders',
        'POST',
        { lines: [] },
        result.cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (await request('/api/customer/me', 'GET', undefined, result.cookie)).data
      .customer.name,
    input.name,
  );
});

test('only an authenticated admin can review; approval unlocks an existing customer session', async (t) => {
  const { request, admin } = await fixture(t);
  const customer = await request('/api/customer/register', 'POST', input);
  const path = `/api/admin/registrations/${customer.data.customer.id}/review`;
  assert.equal((await request('/api/admin/registrations')).status, 401);
  assert.equal(
    (
      await request(
        '/api/admin/login',
        'POST',
        {},
        undefined,
        'http://127.0.0.1:3000',
      )
    ).status,
    403,
  );
  assert.equal(
    (await request(path, 'POST', { status: 'approved' }, customer.cookie))
      .status,
    401,
  );
  const cookie = await admin();
  assert.equal(
    (await request(path, 'POST', { status: 'approved' }, cookie)).status,
    200,
  );
  const catalog = await request(
    '/api/customer/products',
    'GET',
    undefined,
    customer.cookie,
  );
  assert.equal(catalog.status, 200);
  assert.equal(catalog.data.products.length, 32);
  assert.equal(
    (await request('/api/customer/me', 'GET', undefined, customer.cookie)).data
      .customer.status,
    'approved',
  );
  assert.equal(
    (
      await request(
        path,
        'POST',
        { status: 'rejected', reason: 'Stale review' },
        cookie,
      )
    ).status,
    409,
  );
});

test('rejection requires a reason and remains visible after logging in again', async (t) => {
  const { request, admin } = await fixture(t);
  const result = await request('/api/customer/register', 'POST', input);
  const path = `/api/admin/registrations/${result.data.customer.id}/review`;
  const cookie = await admin();
  assert.equal(
    (await request(path, 'POST', { status: 'rejected', reason: '   ' }, cookie))
      .status,
    400,
  );
  assert.equal(
    (
      await request(
        path,
        'POST',
        { status: 'rejected', reason: 'Please correct your location.' },
        cookie,
      )
    ).status,
    200,
  );
  const login = await request('/api/customer/login', 'POST', {
    phone: '+855 12 345 678',
  });
  assert.equal(login.data.customer.status, 'rejected');
  assert.equal(
    login.data.customer.rejectionReason,
    'Please correct your location.',
  );
  assert.equal(
    (await request('/api/customer/products', 'GET', undefined, login.cookie))
      .status,
    403,
  );
});

test('registration validates phone, name, map coordinates, and normalized duplicate numbers', async (t) => {
  const { request } = await fixture(t);
  for (const invalid of [
    { ...input, name: ' ' },
    { ...input, shopName: ' ' },
    { ...input, shopName: undefined },
    { ...input, phone: '123' },
    { ...input, location: { lat: 91, lng: 100 } },
    { ...input, location: null },
  ])
    assert.equal(
      (await request('/api/customer/register', 'POST', invalid)).status,
      400,
    );
  const pair = await Promise.all([
    request('/api/customer/register', 'POST', input),
    request('/api/customer/register', 'POST', {
      ...input,
      phone: '+85512345678',
    }),
  ]);
  assert.deepEqual(
    pair.map((r) => r.status).sort((a, b) => a - b),
    [201, 409],
  );
});

test('orders use server prices, persist, and support case, pack, and piece quantities', async (t) => {
  const { request, admin } = await fixture(t);
  const customer = await request('/api/customer/register', 'POST', input);
  await request(
    `/api/admin/registrations/${customer.data.customer.id}/review`,
    'POST',
    { status: 'approved' },
    await admin(),
  );
  const result = await request(
    '/api/customer/orders',
    'POST',
    {
      address: input.address,
      deliveryDate: '2099-12-31',
      deliveryTime: '10:30',
      notes: 'Call before delivery.',
      total: 0,
      lines: [
        { productId: 23, unit: 'Case', quantity: 2 },
        { productId: 23, unit: 'Pack', quantity: 3 },
        { productId: 23, unit: 'Pcs', quantity: 4 },
      ],
    },
    customer.cookie,
  );
  assert.equal(result.status, 201);
  assert.equal(result.data.order.total, 43);
  assert.equal(result.data.order.items, 9);
  assert.equal(result.data.order.deliveryDate, '2099-12-31');
  assert.equal(result.data.order.deliveryTime, '10:30');
  assert.equal(result.data.order.notes, 'Call before delivery.');
  assert.deepEqual(result.data.order.deliveryLocation, input.location);
  const list = await request(
    '/api/customer/orders',
    'GET',
    undefined,
    customer.cookie,
  );
  assert.equal(list.data.orders[0].id, result.data.order.id);
  assert.equal(
    (
      await request(
        '/api/customer/orders',
        'POST',
        {
          address: input.address,
          deliveryDate: '2099-12-31',
          deliveryTime: '10:30',
          lines: [{ productId: 23, unit: 'Case', quantity: -1 }],
        },
        customer.cookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await request(
        '/api/customer/orders',
        'POST',
        {
          address: input.address,
          deliveryDate: '2099-12-31',
          deliveryTime: '10:30',
          lines: [{ productId: 23, unit: 'Unknown', quantity: 1 }],
        },
        customer.cookie,
      )
    ).status,
    400,
  );
});

test('approved profile changes persist and cannot self-approve or change identity', async (t) => {
  const { request, admin, dataDir } = await fixture(t);
  const account = await request('/api/customer/register', 'POST', input);
  await request(
    `/api/admin/registrations/${account.data.customer.id}/review`,
    'POST',
    { status: 'approved' },
    await admin(),
  );
  const update = await request(
    '/api/customer/profile',
    'PATCH',
    { ...input, name: 'Updated Customer', status: 'rejected', id: 'forged' },
    account.cookie,
  );
  assert.equal(update.data.customer.name, 'Updated Customer');
  assert.equal(update.data.customer.status, 'approved');
  assert.equal(update.data.customer.id, account.data.customer.id);
  // Load a second instance from the same saved data to verify restart persistence.
  const server = createPrototypeServer({
    dataDir,
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const result = await fetch(
      `http://127.0.0.1:${server.address().port}/api/customer/login`,
      {
        method: 'POST',
        headers: {
          Origin: 'http://127.0.0.1:3000',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone: input.phone }),
      },
    );
    const data = await result.json();
    assert.equal(data.customer.name, 'Updated Customer');
    assert.equal(data.customer.status, 'approved');
    assert.equal(data.customer.userId, 'AR000001');
    const nextResponse = await fetch(
      `http://127.0.0.1:${server.address().port}/api/customer/register`,
      {
        method: 'POST',
        headers: {
          Origin: 'http://127.0.0.1:3000',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...input, phone: '012345679' }),
      },
    );
    assert.equal(nextResponse.status, 201);
    assert.equal((await nextResponse.json()).customer.userId, 'AR000002');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('logout invalidates the session and foreign origins cannot read or mutate registrations', async (t) => {
  const { request } = await fixture(t);
  const account = await request('/api/customer/register', 'POST', input);
  assert.equal(
    (await request('/api/customer/logout', 'POST', {}, account.cookie)).status,
    200,
  );
  assert.equal(
    (await request('/api/customer/me', 'GET', undefined, account.cookie))
      .status,
    401,
  );
  const foreign = await request(
    '/api/customer/login',
    'POST',
    { phone: input.phone },
    undefined,
    'https://example.org',
  );
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);
});

test('existing registrations receive stable AR IDs without changing approval status', (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'sfa-id-migration-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const file = join(dataDir, 'registrations.json');
  writeFileSync(
    file,
    JSON.stringify({
      customers: [
        { ...input, id: 'legacy-1', status: 'pending' },
        { ...input, id: 'legacy-2', status: 'approved' },
      ],
      orders: [],
    }),
  );
  createPrototypeServer({ dataDir });
  const migrated = JSON.parse(readFileSync(file, 'utf8'));
  assert.deepEqual(
    migrated.customers.map((customer) => customer.userId),
    ['AR000001', 'AR000002'],
  );
  assert.deepEqual(
    migrated.customers.map((customer) => customer.status),
    ['pending', 'approved'],
  );
  assert.equal(migrated.nextUserNumber, 3);
  createPrototypeServer({ dataDir });
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), migrated);
});

test('delivery schedule validates dates, times, location and notes', async (t) => {
  const { request, admin } = await fixture(t);
  const result = await request('/api/customer/register', 'POST', input);
  await request(
    `/api/admin/registrations/${result.data.customer.id}/review`,
    'POST',
    { status: 'approved' },
    await admin(),
  );
  const delivery = {
    address: 'House 1, Street 598, Phnom Penh',
    deliveryDate: '2099-12-31',
    deliveryTime: '14:30',
    notes: 'Please call on arrival.',
    deliveryLocation: { lat: 11.6, lng: 104.8 },
    lines: [{ productId: 6, unit: 'Case', quantity: 1 }],
  };
  for (const invalid of [
    { deliveryDate: '' },
    { deliveryDate: '2099-02-30' },
    { deliveryDate: '2000-01-01' },
    { deliveryTime: '25:00' },
    { deliveryTime: '' },
    { notes: 'a'.repeat(1001) },
    { deliveryLocation: { lat: 100, lng: 104 } },
  ]) {
    assert.equal(
      (
        await request(
          '/api/customer/orders',
          'POST',
          { ...delivery, ...invalid },
          result.cookie,
        )
      ).status,
      400,
    );
  }
  const placed = await request(
    '/api/customer/orders',
    'POST',
    delivery,
    result.cookie,
  );
  assert.equal(placed.status, 201);
  const saved = (
    await request('/api/customer/orders', 'GET', undefined, result.cookie)
  ).data.orders[0];
  assert.equal(saved.deliveryDate, delivery.deliveryDate);
  assert.equal(saved.deliveryTime, delivery.deliveryTime);
  assert.equal(saved.notes, delivery.notes);
  assert.deepEqual(saved.deliveryLocation, delivery.deliveryLocation);
});
