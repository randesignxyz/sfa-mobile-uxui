import { topAreaProducts } from './area-sales.mjs';
import { addressDetailFields, addressRequestKeys, getAddressDetails } from '../../lib/shipping-address-details.mjs';
import { parseDeliveryTime } from '../../lib/delivery-time.mjs';
import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
} from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import additionalCustomers from '../../lib/demo/additional-customers.json' with { type: 'json' };
import seCustomers from '../../lib/demo/se-customers.json' with { type: 'json' };
import products from '../../lib/products.json' with { type: 'json' };

const sessionTTL = 6 * 60 * 60 * 1000;
export function normalizePhone(value) {
  if (typeof value !== 'string' || !/^[+\d\s()-]+$/.test(value))
    throw Object.assign(new Error('Enter a valid phone number.'), {
      status: 400,
    });
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('855'))
    digits = `0${digits.slice(3).replace(/^0/, '')}`;
  if (!/^0\d{8,9}$/.test(digits))
    throw Object.assign(
      new Error('Enter a Cambodian phone number, such as 012 345 678.'),
      { status: 400 },
    );
  return digits;
}
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const text = (value, max, label) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    fail(400, `Enter a valid ${label}.`);
  return value.trim();
};
function details(body) {
  const point = body.location;
  if (
    !point ||
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    Math.abs(point.lat) > 90 ||
    Math.abs(point.lng) > 180
  )
    fail(400, 'Select a valid map location.');
  return {
    name: text(body.name, 100, 'name'),
    shopName: text(body.shopName, 150, 'shop name'),
    phone: normalizePhone(body.phone),
    address: text(body.address, 500, 'address'),
    location: { lat: point.lat, lng: point.lng },
  };
}

export function createPrototypeServer({
  dataDir = resolve('.local-data'),
} = {}) {
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const databasePath = resolve(dataDir, 'registrations.json');
  let database = existsSync(databasePath)
    ? JSON.parse(readFileSync(databasePath, 'utf8'))
    : { customers: [], orders: [] };
  database.masterCustomers ||= structuredClone(seCustomers);
  for (const seed of seCustomers) {
    if (seed.photoIsDemo === false && seed.image) {
      const existing = database.masterCustomers.find((c) => c.id === seed.id);
      if (existing && existing.photoIsDemo !== false) {
        existing.image = seed.image;
        existing.photoIsDemo = false;
      }
    }
  }
  for (const account of additionalCustomers) {
    const existing = database.masterCustomers.find(c => c.id === account.id);
    if (!existing) database.masterCustomers.push(structuredClone(account));
    else if (account.code === 'C000051' && !existing.referenceProfileDetailsLoaded) {
      const merged = { ...account, ...existing, referenceProfileDetailsLoaded: true };
      for (const [key, value] of Object.entries(account)) if (existing[key] === undefined || existing[key] === '') merged[key] = structuredClone(value);
      merged.shippingAddresses = (existing.shippingAddresses || account.shippingAddresses).map(address => {
        const supplied = account.shippingAddresses.find(a => a.id === address.id);
        return supplied ? { ...supplied, ...address, label: address.label === 'Shipping address' ? supplied.label : address.label, address: address.address || supplied.address } : address;
      });
      if (!existing.billingAddresses?.length) merged.billingAddresses = structuredClone(account.billingAddresses);
      database.masterCustomers = database.masterCustomers.map(c => c.id === account.id ? merged : c);
    }
  }
  database.profileUpdates ||= [];
  const sessions = new Map();
  const attempts = new Map();
  const save = (next) => {
    writeFileSync(`${databasePath}.tmp`, JSON.stringify(next, null, 2), {
      mode: 0o600,
    });
    renameSync(`${databasePath}.tmp`, databasePath);
    database = next;
  };
  // Assign public IDs to legacy registrations and persist the next number.
  let nextUserNumber = Math.max(
    1,
    Number.isSafeInteger(database.nextUserNumber) ? database.nextUserNumber : 1,
  );
  for (const account of database.customers) {
    if (/^AR[0-9]{6,}$/.test(account.userId || '')) {
      const number = Number(account.userId.slice(2));
      if (Number.isSafeInteger(number))
        nextUserNumber = Math.max(nextUserNumber, number + 1);
    }
  }
  const usedIds = new Set();
  const migratedCustomers = database.customers.map((account) => {
    if (
      /^AR[0-9]{6,}$/.test(account.userId || '') &&
      Number(account.userId.slice(2)) > 0 &&
      !usedIds.has(account.userId)
    ) {
      usedIds.add(account.userId);
      return account;
    }
    const userId = `AR${String(nextUserNumber++).padStart(6, '0')}`;
    usedIds.add(userId);
    return { ...account, userId };
  });
  if (
    database.nextUserNumber !== nextUserNumber ||
    migratedCustomers.some(
      (account, index) => account !== database.customers[index],
    )
  ) {
    save({ ...database, customers: migratedCustomers, nextUserNumber });
  }
  const session = (req, role) => {
    const cookieName = role === 'admin' ? 'sfa_admin' : 'sfa_customer';
    const token = (req.headers.cookie || '')
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${cookieName}=`))
      ?.slice(cookieName.length + 1);
    const value = sessions.get(token);
    if (!value || value.role !== role || value.expires <= Date.now()) {
      if (token) sessions.delete(token);
      fail(401, 'Please log in again.');
    }
    return value;
  };
  const customer = (req, approved = false) => {
    const auth = session(req, 'customer');
    const account = database.customers.find((c) => c.id === auth.customerId);
    if (!account) fail(401, 'Please log in again.');
    if (approved && account.status !== 'approved')
      fail(403, 'Your account must be approved before you can shop.');
    return account;
  };
  const setSession = (res, role, customerId) => {
    for (const [key, value] of sessions)
      if (value.expires <= Date.now()) sessions.delete(key);
    if (sessions.size > 5000) sessions.delete(sessions.keys().next().value);
    const token = randomBytes(32).toString('hex');
    sessions.set(token, { role, customerId, expires: Date.now() + sessionTTL });
    res.setHeader(
      'Set-Cookie',
      `sfa_${role}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionTTL / 1000}`,
    );
  };
  const logout = (req, res, role) => {
    const name = `sfa_${role}`;
    const token = (req.headers.cookie || '')
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${name}=`))
      ?.slice(name.length + 1);
    sessions.delete(token);
    res.setHeader(
      'Set-Cookie',
      `${name}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`,
    );
  };
  const rateLimit = (req, label, max) => {
    const now = Date.now();
    for (const [key, value] of attempts)
      if (value.until < now) attempts.delete(key);
    const key = `${req.socket.remoteAddress}:${label}`;
    const value = attempts.get(key) ?? { count: 0, until: now + 60000 };
    value.count++;
    attempts.set(key, value);
    if (value.count > max)
      fail(429, 'Too many attempts. Please try again in a minute.');
  };
  return createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const reply = (status, data) => {
      res.statusCode = status;
      res.end(JSON.stringify(data));
    };
    try {
      const host = new URL(`http://${req.headers.host}`).hostname;
      if (!['127.0.0.1', 'localhost'].includes(host))
        fail(403, 'This service is available locally only.');
      const origin = req.headers.origin;
      const allowed = [
        'http://127.0.0.1:3000',
        'http://localhost:3000',
        'http://127.0.0.1:8770',
        'http://127.0.0.1:8771',
        'http://localhost:8771',
        'http://localhost:8770',
      ];
      if (origin && !allowed.includes(origin))
        fail(403, 'Origin is not allowed.');
      if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
      }
      if (req.method === 'OPTIONS') {
        res.setHeader(
          'Access-Control-Allow-Methods',
          'GET, POST, PATCH, OPTIONS',
        );
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        return reply(204, null);
      }
      const path = new URL(req.url, 'http://127.0.0.1').pathname;
      let body = {};
      if (['POST', 'PATCH'].includes(req.method)) {
        if (!origin) fail(403, 'A local app origin is required.');
        if (!req.headers['content-type']?.startsWith('application/json'))
          fail(415, 'JSON is required.');
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (Buffer.byteLength(raw) > (path === '/api/se/profile-updates' ? 2097152 : 16384))
            fail(413, 'Request is too large.');
        }
        try {
          body = JSON.parse(raw);
        } catch {
          fail(400, 'Invalid JSON.');
        }
        if (!body || typeof body !== 'object' || Array.isArray(body))
          fail(400, 'Invalid request.');
      }
      if (path === '/health' && req.method === 'GET')
        return reply(200, { ok: true, mode: 'local-prototype' });
      if (path.startsWith('/api/se/')) {
        if (!['http://127.0.0.1:3000', 'http://localhost:3000'].includes(origin))
          fail(403, 'Open the local mobile app to submit an update.');
        // The SE demo has no login; this route is restricted to the local mobile origin.
        if (path === '/api/se/customers' && req.method === 'GET')
          return reply(200, { customers: database.masterCustomers });
        if (path === '/api/se/profile-updates' && req.method === 'GET')
          return reply(200, { requests: database.profileUpdates });
        if (path === '/api/se/profile-updates' && req.method === 'POST') {
          const account = database.masterCustomers.find(c => c.id === body.customerId);
          if (!account) fail(404, 'Customer not found.');
          const reason = text(body.reason, 1000, 'reason');
          const changes = {}, previous = {};
          const photoAddress = key => [...(account.billingAddresses || []), ...(account.shippingAddresses || [])].find(a => a.id === key.slice('addressPhoto:'.length));
          const allowed = ['image', 'phone', 'ownerEnglish', 'ownerKhmer', 'address', 'latitude', 'longitude', ...addressRequestKeys];
          if (!body.changes || typeof body.changes !== 'object' || Array.isArray(body.changes) || Object.keys(body.changes).some(k => !allowed.includes(k) && !(k.startsWith('addressPhoto:') && photoAddress(k))))
            fail(400, 'Invalid correction fields.');
          const editsAddress = ['address', 'latitude', 'longitude', ...addressRequestKeys].some(k => k in body.changes);
          const address = account.shippingAddresses?.find(a => a.id === body.shippingAddressId);
          if (editsAddress && account.shippingAddresses?.length && !address)
            fail(400, 'Choose a valid shipping address.');
          const point = address ? address.coordinates : account.coordinates;
          const addressDetails = getAddressDetails(address);
          for (const [key, value] of Object.entries(body.changes)) {
            if (typeof value !== 'string' || value.length > ((key === 'image' || key.startsWith('addressPhoto:')) ? 250000 : key === 'address' ? 500 : 150)) fail(400, 'Invalid correction value.');
            let next = value.trim();
            const detail = Object.entries(addressDetailFields).find(([, field]) => field.request === key);
            const old = detail ? addressDetails[detail[0]] : key.startsWith('addressPhoto:') ? (photoAddress(key)?.image || '') : key === 'address' ? (address?.address ?? account.address ?? '')
              : key === 'latitude' ? (point ? String(point.lat) : '')
              : key === 'longitude' ? (point ? String(point.lng) : '') : (account[key] || '');
            if ((key === 'image' || key.startsWith('addressPhoto:')) && !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(next)) fail(400, 'Choose a valid profile photo.');
            if (key === 'phone') next = normalizePhone(next);
            if (key === 'address' && !next) fail(400, 'Select an address on the map.');
            if (next !== old) { changes[key] = next; previous[key] = old; }
          }
          if ('latitude' in body.changes || 'longitude' in body.changes) {
            const lat = Number(body.changes.latitude), lng = Number(body.changes.longitude);
            if (!body.changes.latitude?.trim() || !body.changes.longitude?.trim() || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
              fail(400, 'Select a valid map pin.');
            if (lat !== point?.lat || lng !== point?.lng) {
              changes.latitude = String(lat); changes.longitude = String(lng);
              previous.latitude = point ? String(point.lat) : ''; previous.longitude = point ? String(point.lng) : '';
            }
          }
          if (!Object.keys(changes).length) fail(400, 'Make a correction before submitting.');
          const shippingFields = new Set(['address', 'latitude', 'longitude', ...addressRequestKeys]);
          const overlaps = database.profileUpdates.some(r => r.customerId === account.id && r.status === 'pending' &&
            Object.keys(changes).some(key => Object.keys(r.changes).some(existing =>
              shippingFields.has(key) && shippingFields.has(existing)
                ? r.shippingAddressId === address?.id
                : key === existing)));
          if (overlaps) fail(409, 'An update for this field is already pending. You can still request changes to other fields.');

          const request = { id: randomUUID(), customerId: account.id, customerCode: account.code,
            customerName: account.name, shippingAddressId: address?.id, shippingAddressLabel: address?.label || account.address,
            changes, previous, reason, status: 'pending', createdAt: new Date().toISOString() };
          save({ ...database, profileUpdates: [request, ...database.profileUpdates] });
          return reply(201, { request });
        }
      }
      if (path === '/api/customer/register' && req.method === 'POST') {
        rateLimit(req, 'register', 10);
        const input = details(body);
        if (database.customers.some((c) => c.phone === input.phone))
          fail(
            409,
            'This phone number is already registered. Please log in to check its status.',
          );
        const account = {
          ...input,
          id: randomUUID(),
          userId: `AR${String(database.nextUserNumber).padStart(6, '0')}`,
          status: 'pending',
          createdAt: new Date().toISOString(),
          reviewedAt: null,
          rejectionReason: '',
          history: [],
        };
        save({
          ...database,
          customers: [...database.customers, account],
          nextUserNumber: database.nextUserNumber + 1,
        });
        setSession(res, 'customer', account.id);
        return reply(201, { customer: account });
      }
      if (path === '/api/customer/login' && req.method === 'POST') {
        rateLimit(req, 'login', 30);
        const phone = normalizePhone(body.phone);
        const account = database.customers.find((c) => c.phone === phone);
        if (!account)
          fail(404, 'No account found for this number. Please register first.');
        setSession(res, 'customer', account.id);
        return reply(200, { customer: account });
      }
      if (path === '/api/customer/logout' && req.method === 'POST') {
        logout(req, res, 'customer');
        return reply(200, { ok: true });
      }
      if (path === '/api/customer/me' && req.method === 'GET')
        return reply(200, { customer: customer(req) });
      if (path === '/api/customer/products' && req.method === 'GET') {
        const account = customer(req, true);
        const topProductIds = topAreaProducts(database.orders, account.location)
          .filter((id) => products.some((product) => product.id === id)).slice(0, 5);
        return reply(200, { products, topProductIds });
      }
      if (path === '/api/customer/profile' && req.method === 'PATCH') {
        const account = customer(req, true),
          input = details(body);
        if (
          database.customers.some(
            (c) => c.id !== account.id && c.phone === input.phone,
          )
        )
          fail(409, 'This phone number is already registered.');
        const updated = { ...account, ...input };
        save({
          ...database,
          customers: database.customers.map((c) =>
            c.id === account.id ? updated : c,
          ),
        });
        return reply(200, { customer: updated });
      }
      if (path === '/api/customer/orders' && req.method === 'GET') {
        const account = customer(req, true);
        return reply(200, {
          orders: database.orders.filter((o) => o.customerId === account.id),
        });
      }
      if (path === '/api/customer/orders' && req.method === 'POST') {
        const account = customer(req, true);
        if (
          !Array.isArray(body.lines) ||
          !body.lines.length ||
          body.lines.length > 100
        )
          fail(400, 'Add products before placing an order.');
        const deliveryDate = text(body.deliveryDate, 10, 'delivery date');
        const deliveryTime = text(body.deliveryTime, 11, 'delivery time');
        const time = parseDeliveryTime(deliveryTime);
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate) ||
          !time
        )
          fail(400, 'Choose a valid delivery date and time.');
        const scheduled = new Date(`${deliveryDate}T${time.start}:00+07:00`);
        if (
          !Number.isFinite(scheduled.getTime()) ||
          new Date(`${deliveryDate}T12:00:00Z`).toISOString().slice(0, 10) !==
            deliveryDate
        )
          fail(400, 'Choose a valid delivery date.');
        if (scheduled.getTime() < Date.now() - 60000)
          fail(400, 'Delivery date and time must be in the future.');
        if (
          body.notes !== undefined &&
          (typeof body.notes !== 'string' || body.notes.length > 1000)
        )
          fail(400, 'Notes must be 1000 characters or fewer.');
        const point = body.deliveryLocation ?? account.location;
        if (
          !point ||
          !Number.isFinite(point.lat) ||
          !Number.isFinite(point.lng) ||
          Math.abs(point.lat) > 90 ||
          Math.abs(point.lng) > 180
        )
          fail(400, 'Select a valid delivery location.');
        const seen = new Set();
        const lines = body.lines.map((line) => {
          const product = products.find((p) => p.id === line.productId);
          if (
            !product ||
            !Number.isInteger(line.quantity) ||
            line.quantity < 1 ||
            line.quantity > 10000
          )
            fail(400, 'Invalid product quantity.');
          const key = `${product.id}:${line.unit}`;
          if (seen.has(key)) fail(400, 'Duplicate product unit.');
          seen.add(key);
          let price;
          if (line.unit === product.unit) price = product.price;
          else if (product.packUnit && line.unit === product.packUnit)
            price = product.packPrice ?? (product.price > 5 ? 4 : 2.5);
          else if (product.alternateUnit && line.unit === product.alternateUnit)
            price = product.alternatePrice ?? product.price;
          else fail(400, 'Invalid product unit.');
          return {
            productId: product.id,
            name: product.name,
            unit: line.unit,
            quantity: line.quantity,
            price,
          };
        });
        const order = {
          id: `LOCAL-${randomUUID().slice(0, 8).toUpperCase()}`,
          customerId: account.id,
          createdAt: new Date().toISOString(),
          address: text(body.address, 500, 'delivery address'),
          deliveryDate,
          deliveryTime,
          deliveryLocation: { lat: point.lat, lng: point.lng },
          notes: (body.notes || '').trim(),
          items: lines.reduce((n, l) => n + l.quantity, 0),
          total:
            Math.round(
              lines.reduce((n, l) => n + l.quantity * l.price, 0) * 100,
            ) / 100,
          lines,
        };
        save({ ...database, orders: [order, ...database.orders] });
        return reply(201, { order });
      }
      if (
        path.startsWith('/api/admin/') &&
        !['http://127.0.0.1:8771', 'http://localhost:8771'].includes(origin)
      )
        fail(
          403,
          'Open App Registrations in the connected local admin on port 8771.',
        );
      if (path === '/api/admin/login' && req.method === 'POST') {
        rateLimit(req, 'admin-login', 10);
        setSession(res, 'admin');
        return reply(200, { ok: true });
      }
      if (path === '/api/admin/logout' && req.method === 'POST') {
        logout(req, res, 'admin');
        return reply(200, { ok: true });
      }
      if (path.startsWith('/api/admin/')) {
        session(req, 'admin');
        if (path === '/api/admin/master-customers' && req.method === 'GET')
          return reply(200, { customers: database.masterCustomers });
        if (path === '/api/admin/profile-updates' && req.method === 'GET')
          return reply(200, { requests: database.profileUpdates });
        const updateMatch = path.match(/^\/api\/admin\/profile-updates\/([\w-]+)\/review$/);
        if (updateMatch && req.method === 'POST') {
          const request = database.profileUpdates.find(r => r.id === updateMatch[1]);
          if (!request) fail(404, 'Update request not found.');
          if (request.status !== 'pending') fail(409, 'This request has already been reviewed. Reload the list.');
          if (!['approved', 'rejected'].includes(body.status)) fail(400, 'Choose approve or reject.');
          const reason = body.status === 'rejected' ? text(body.reason, 500, 'rejection reason') : '';
          const appliedChanges = { ...request.changes };
          if (body.location !== undefined) {
            if (body.status !== 'approved' || !('latitude' in request.changes)) fail(400, 'Pin adjustments require approval of a location request.');
            const point = body.location;
            if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng) || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180)
              fail(400, 'Select a valid map pin.');
            appliedChanges.latitude = String(point.lat);
            appliedChanges.longitude = String(point.lng);
            if ('address' in appliedChanges) appliedChanges.address = `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`;
          }
          let account = database.masterCustomers.find(c => c.id === request.customerId);
          if (!account) fail(404, 'Customer not found.');
          if (body.status === 'approved') {
            const address = account.shippingAddresses?.find(a => a.id === request.shippingAddressId);
            if (request.shippingAddressId && !address) fail(409, 'Shipping address no longer exists.');
            for (const [key, old] of Object.entries(request.previous)) {
              const point = address ? address.coordinates : account.coordinates;
              const photo = key.startsWith('addressPhoto:') ? [...(account.billingAddresses || []), ...(account.shippingAddresses || [])].find(a => a.id === key.slice('addressPhoto:'.length)) : null;
              if (key.startsWith('addressPhoto:') && !photo) fail(409, 'Address no longer exists.');
              const detail = Object.entries(addressDetailFields).find(([, field]) => field.request === key);
              const current = detail ? getAddressDetails(address)[detail[0]] : key.startsWith('addressPhoto:') ? (photo.image || '') : key === 'address' ? (address?.address ?? account.address ?? '')
                : key === 'latitude' ? (point ? String(point.lat) : '')
                : key === 'longitude' ? (point ? String(point.lng) : '') : (account[key] || '');
              if (current !== old) fail(409, 'Customer details changed since submission. Verify the latest details before applying.');
            }
            const changes = appliedChanges;
            account = structuredClone(account);
            for (const key of ['image', 'phone', 'ownerEnglish', 'ownerKhmer']) if (key in changes) account[key] = changes[key];
            if ('image' in changes) account.photoIsDemo = false;
            for (const [key, image] of Object.entries(changes)) {
              if (key.startsWith('addressPhoto:')) {
                const photo = [...(account.billingAddresses || []), ...(account.shippingAddresses || [])].find(a => a.id === key.slice('addressPhoto:'.length));
                if (!photo) fail(409, 'Address no longer exists.');
                photo.image = image;
                if (account.selectedShippingAddress?.id === photo.id) account.selectedShippingAddress = { ...photo };
              }
            }
            const target = account.shippingAddresses?.find(a => a.id === request.shippingAddressId);
            if (target) {
              for (const field of Object.values(addressDetailFields)) {
                if (field.request in changes) { target[field.property] = changes[field.request]; target.sourceFields = { ...target.sourceFields, [field.source]: changes[field.request] }; }
              }
              if ('address' in changes) target.address = changes.address;
              if ('latitude' in changes) target.coordinates = { lat: Number(changes.latitude), lng: Number(changes.longitude) };
              if (account.selectedShippingAddress?.id === target.id) account.selectedShippingAddress = { ...target };
            }
            if (!target || target.id === (account.shippingAddresses?.find(a => a.isDefault) || account.shippingAddresses?.[0])?.id) {
              if ('address' in changes) account.address = changes.address;
              for (const [key, property] of [['addressProvince', 'province'], ['addressDistrict', 'area'], ['addressCommune', 'commune']]) if (key in changes) account[property] = changes[key];
              if ('latitude' in changes) account.coordinates = { lat: Number(changes.latitude), lng: Number(changes.longitude) };
            }
          }
          const reviewed = { ...request, ...(body.status === 'approved' ? { appliedChanges, adminAdjustedLocation: body.location !== undefined } : {}), status: body.status, reviewedAt: new Date().toISOString(), reviewedBy: 'Local admin', reviewReason: reason };
          save({ ...database, masterCustomers: database.masterCustomers.map(c => c.id === account.id ? account : c),
            profileUpdates: database.profileUpdates.map(r => r.id === request.id ? reviewed : r) });
          return reply(200, { request: reviewed, customer: account });
        }
        if (path === '/api/admin/registrations' && req.method === 'GET')
          return reply(200, { customers: [...database.customers].reverse() });
        const match = path.match(
          /^\/api\/admin\/registrations\/([\w-]+)\/review$/,
        );
        if (match && req.method === 'POST') {
          const account = database.customers.find((c) => c.id === match[1]);
          if (!account) fail(404, 'Registration not found.');
          if (!['approved', 'rejected'].includes(body.status))
            fail(400, 'Choose approve or reject.');
          if (account.status !== 'pending')
            fail(
              409,
              'This registration has already been reviewed. Reload the list.',
            );
          const reason =
            body.status === 'rejected'
              ? text(body.reason, 500, 'rejection reason')
              : '';
          const at = new Date().toISOString();
          const updated = {
            ...account,
            status: body.status,
            rejectionReason: reason,
            reviewedAt: at,
            history: [
              ...account.history,
              { status: body.status, reason, at, actor: 'Local admin' },
            ],
          };
          save({
            ...database,
            customers: database.customers.map((c) =>
              c.id === account.id ? updated : c,
            ),
          });
          return reply(200, { customer: updated });
        }
      }
      fail(404, 'Endpoint not found.');
    } catch (error) {
      reply(error.status ?? 500, {
        error: error.status
          ? error.message
          : 'The local service could not complete this request.',
      });
    }
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const server = createPrototypeServer();
  server.listen(8787, '127.0.0.1', () => {
    console.log('Local approval API: http://127.0.0.1:8787');
    console.log(
      'Admin review opens directly from App Registrations on port 8771.',
    );
    console.log(
      'Local prototype only: customer login uses a phone number without SMS verification.',
    );
  });
}
