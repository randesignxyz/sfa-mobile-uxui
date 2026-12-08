import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { getCurrentLocation } from '../lib/current-location.ts';

const fix = { coords: { latitude: 11.5, longitude: 104.9 } };
test('current location returns a fresh high accuracy fix', async () => {
  const geo = { getCurrentPosition(success, _failure, options) { assert.equal(options.enableHighAccuracy, true); assert.equal(options.maximumAge, 0); success(fix); } };
  assert.equal(await getCurrentLocation(geo), fix);
});
test('GPS failure falls back to network positioning', async () => {
  let calls = 0;
  const geo = { getCurrentPosition(success, failure, options) { calls++; if (options.enableHighAccuracy) failure({ code: 2 }); else success(fix); } };
  assert.equal(await getCurrentLocation(geo), fix); assert.equal(calls, 2);
});
test('permission denial is reported without repeated prompts', async () => {
  let calls = 0;
  const geo = { getCurrentPosition(_success, failure) { calls++; failure({ code: 1 }); } };
  await assert.rejects(getCurrentLocation(geo), error => error.code === 1); assert.equal(calls, 1);
});
test('stalled browser requests time out and can be retried', async () => {
  await assert.rejects(getCurrentLocation({ getCurrentPosition() {} }, 5), error => error.code === 3);
  assert.equal(await getCurrentLocation({ getCurrentPosition(success) { success(fix); } }), fix);
});
test('synchronous geolocation errors are handled', async () => {
  await assert.rejects(getCurrentLocation({ getCurrentPosition() { throw new Error('Blocked'); } }), /Blocked/);
});
test('map reconnect handshake recovers a missed ready event and recenters an existing pin', () => {
  const listeners = {}, messages = [], centers = [], pins = [];
  const origin = 'http://127.0.0.1:3000';
  const parent = { postMessage: message => messages.push(message) };
  const map = { setView(point, zoom) { centers.push({ point, zoom }); return this; }, on(type, listener) { listeners[type] = listener; return this; }, invalidateSize() {}, };
  const leaflet = {
    map: () => map, tileLayer: () => ({ addTo() {} }), divIcon: options => options,
    marker: point => { pins.push(point); return { addTo() { return this; }, on() { return this; }, setLatLng(next) { pins.push(next); }, }; },
  };
  const html = readFileSync(new URL('../public/location-picker.html', import.meta.url), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  runInNewContext(script, { parent, location: { origin, search: '' }, window: { L: leaflet, addEventListener: (type, callback) => { listeners[type] = callback; } }, L: leaflet, URLSearchParams });
  messages.length = 0;
  listeners.message({ source: parent, origin, data: { type: 'map-connect' } });
  assert.equal(messages[0].type, 'location-map-ready');
  const point = { lat: 11.55, lng: 104.92 };
  listeners.message({ source: parent, origin, data: { type: 'set-location', ...point } });
  listeners.message({ source: parent, origin, data: { type: 'set-location', ...point } });
  assert.equal(centers.at(-1).zoom, 16); assert.equal(pins.length, 2);
  assert.deepEqual(Array.from(centers.at(-1).point), [11.55, 104.92]);
  const count = centers.length;
  listeners.message({ source: parent, origin: 'https://example.com', data: { type: 'set-location', lat: 1, lng: 1 } });
  assert.equal(centers.length, count);
});
