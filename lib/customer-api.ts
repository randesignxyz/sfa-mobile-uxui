import type { CustomerLocation } from '@/components/CustomerLocationPicker';
import type { ProductItem } from '@/components/AddToCartScreen';

export type LocalCustomer = {
  id: string;
  userId: string;
  name: string;
  shopName: string;
  phone: string;
  address: string;
  location: CustomerLocation;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string;
};
export class CustomerApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function customerRequest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' = 'GET',
  body?: unknown,
  scope: 'customer' | 'se' = 'customer',
): Promise<T> {
  const hostname = window.location.hostname;
  if (!['127.0.0.1', 'localhost'].includes(hostname))
    throw new CustomerApiError(
      'Open this local prototype at http://127.0.0.1:3000 and start npm run dev:api.',
      503,
    );
  let response: Response;
  try {
    response = await fetch(`http://${hostname}:8787/api/${scope}/${path}`, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      ...(method !== 'GET' && body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new CustomerApiError(
      'Cannot reach the local service. Start npm run dev:api, then try again.',
      503,
    );
  }
  const data = (await response.json()) as { error?: string };
  if (!response.ok)
    throw new CustomerApiError(
      data.error || 'The request could not be completed.',
      response.status,
    );
  return data as T;
}

/** Prefer updated seed photos when an API record still holds a generic demo placeholder. */
export function mergeSyncedCustomer<
  T extends { image?: string; photoIsDemo?: boolean },
>(fallback: T, updated?: T): T {
  if (!updated) return fallback;
  if (updated.photoIsDemo && fallback.photoIsDemo === false && fallback.image) {
    return {
      ...updated,
      image: fallback.image,
      photoIsDemo: false,
    };
  }
  return updated;
}
export async function loadApprovedProducts() {
  return customerRequest<{ products: ProductItem[]; topProductIds: number[] }>(
    'products',
  );
}
