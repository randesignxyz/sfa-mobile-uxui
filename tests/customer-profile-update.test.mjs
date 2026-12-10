import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SE_PROFILE_CORRECTIONS,
  buildProfileCorrections,
  diffAddressText,
  profileCorrectionLabel,
} from '../lib/customer-profile-update.ts';

const current = {
  phone: '012 345 678',
  ownerEnglish: 'Original Owner',
  ownerKhmer: '',
  address: 'Shipping site 2',
};

test('SE requests contain only selected, changed, permitted fields', () => {
  const proposed = {
    ...current,
    phone: ' 098 765 432 ',
    ownerEnglish: 'Other name',
    channel: 'Wholesale',
    name: 'Changed outlet',
  };
  const request = buildProfileCorrections(
    ['phone', 'channel', 'name'],
    current,
    proposed,
    null,
    null,
  );
  assert.deepEqual(request, {
    changes: { phone: '098 765 432' },
    previous: { phone: '012 345 678' },
  });
});

test('deselected, unchanged and reverted values are excluded', () => {
  assert.deepEqual(
    buildProfileCorrections(
      [],
      current,
      { ...current, phone: '098 765 432' },
      null,
      null,
    ).changes,
    {},
  );
  assert.deepEqual(
    buildProfileCorrections(
      ['phone'],
      current,
      { ...current, phone: ' 012 345 678 ' },
      null,
      null,
    ).changes,
    {},
  );
});

test('address corrections retain the chosen shipping address as the previous value', () => {
  const request = buildProfileCorrections(
    ['address'],
    current,
    { ...current, address: 'Corrected shipping site 2' },
    null,
    null,
  );
  assert.equal(request.previous.address, 'Shipping site 2');
  assert.equal(request.changes.address, 'Corrected shipping site 2');
});

test('location corrections include a complete valid pair and preserve zero coordinates', () => {
  const request = buildProfileCorrections(
    ['location'],
    current,
    current,
    { lat: 0, lng: 0 },
    { lat: 0, lng: 1 },
  );
  assert.deepEqual(request.changes, { latitude: '0', longitude: '1' });
  assert.deepEqual(request.previous, { latitude: '0', longitude: '0' });
  assert.deepEqual(
    buildProfileCorrections(['location'], current, current, null, {
      lat: 100,
      lng: 1,
    }).changes,
    {},
  );
  assert.deepEqual(
    buildProfileCorrections(['location'], current, current, null, null).changes,
    {},
  );
});

test('legacy pending master-data changes remain readable without being offered for new edits', () => {
  assert.equal(profileCorrectionLabel('channel'), 'Channel');
  assert.equal(profileCorrectionLabel('outletType'), 'Outlet type');
});

test('opening the full form does not send untouched empty fields or missing coordinates', () => {
  const original = { ...current, phone: '012 918769, 017 696838', ownerEnglish: '' };
  const request = buildProfileCorrections(
    SE_PROFILE_CORRECTIONS.map((field) => field.id),
    original,
    { ...original, ownerKhmer: 'ជា ឈិត' },
    null,
    null,
  );
  assert.deepEqual(request.changes, { ownerKhmer: 'ជា ឈិត' });
  assert.deepEqual(request.previous, { ownerKhmer: '' });
});

test('diffAddressText highlights only the changed address segment and strikes only the old segment', () => {
  const diff = diffAddressText(
    'No 50, Street 1966, Saen Sokh, Phnom Penh',
    'No 50, Street 1966, Saen Saaaan, Phnom Penh',
  );
  assert.deepEqual(diff.newSegments, [
    { text: 'No 50, Street 1966, ', changed: false },
    { text: 'Saen Saaaan', changed: true },
    { text: ', Phnom Penh', changed: false },
  ]);
  assert.deepEqual(diff.oldSegments, [
    { text: 'No 50, Street 1966, ', changed: false },
    { text: 'Saen Sokh', changed: true },
    { text: ', Phnom Penh', changed: false },
  ]);
});

test('diffAddressText treats #/No and St/Street formatting equivalents as unchanged', () => {
  const diff = diffAddressText(
    '#50, St 1966, Phnom Penh Thmei, Saensokh, Phnom Penh',
    'No 50, Street 1966, Phnom Penh Thmei, Saen Saaaan, Phnom Penh',
  );
  assert.deepEqual(diff.newSegments, [
    { text: 'No 50, Street 1966, Phnom Penh Thmei, ', changed: false },
    { text: 'Saen Saaaan', changed: true },
    { text: ', Phnom Penh', changed: false },
  ]);
  assert.deepEqual(diff.oldSegments, [
    { text: '#50, St 1966, Phnom Penh Thmei, ', changed: false },
    { text: 'Saensokh', changed: true },
    { text: ', Phnom Penh', changed: false },
  ]);
});

test('diffAddressText falls back to word-level diff when no commas are present', () => {
  const diff = diffAddressText('123 Main St', '125 Main St');
  assert.deepEqual(diff.newSegments, [
    { text: '125', changed: true },
    { text: ' Main St', changed: false },
  ]);
  assert.deepEqual(diff.oldSegments, [
    { text: '123', changed: true },
    { text: ' Main St', changed: false },
  ]);
});
