import { formatMapAddress } from '@/lib/format-address';

export const runtime = 'nodejs';
const cache = new Map<
  string,
  {
    result: { address: string; details: Record<string, string> };
    expires: number;
  }
>();
let queue = Promise.resolve();
let lastRequest = 0;

/** Low-volume local demo geocoder, independent of the approval API process. */
export async function POST(request: Request) {
  if (!['127.0.0.1', 'localhost'].includes(new URL(request.url).hostname))
    return Response.json(
      { error: 'Address lookup is configured for the local prototype only.' },
      { status: 403 },
    );
  let input: { lat?: unknown; lng?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 1024) throw new Error();
    input = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Invalid location.' }, { status: 400 });
  }
  const lat = input?.lat,
    lng = input?.lng;
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    return Response.json({ error: 'Invalid location.' }, { status: 400 });
  const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  const lookup = async () => {
    const found = cache.get(key);
    if (found && found.expires > Date.now()) return found.result;
    const delay = Math.max(0, lastRequest + 1100 - Date.now());
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    lastRequest = Date.now();
    const url = new URL('https://photon.komoot.io/reverse');
    url.search = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      limit: '1',
      lang: 'en',
      radius: '0.1',
    }).toString();
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'SFA-Local-Registration-Prototype/1.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Map service unavailable.');
    const data = (await response.json()) as {
      features?: { properties?: Record<string, unknown> }[];
    };
    const properties = data.features?.[0]?.properties || {};
    const address = formatMapAddress(properties);
    if (!address) throw new Error('No address found near this pin.');
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    const value = (name: string) =>
      typeof properties[name] === 'string' ? properties[name].trim() : '';
    const street = value('street');
    const result = {
      address,
      details: {
        province: value('state') || value('city'),
        district: value('county') || value('district'),
        commune: value('locality') || value('suburb'),
        village: value('village') || value('hamlet'),
        house: value('housenumber'),
        streetNo: /^\d+[A-Za-z]?$/.test(street) ? street : '',
        streetName: /^\d+[A-Za-z]?$/.test(street) ? '' : street,
      },
    };
    cache.set(key, { result, expires: Date.now() + 3600000 });
    return result;
  };
  const task = queue.then(lookup);
  queue = task.then(
    () => {},
    () => {},
  );
  try {
    return Response.json(await task, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json(
      { error: 'Could not find an address. Please enter it below.' },
      { status: 502 },
    );
  }
}
