import products from './products.json';
import { CustomerApiError, type LocalCustomer } from './customer-api';
import type { CustomerOrder } from '@/components/CustomerOrders';
import type { ProductItem } from '@/components/AddToCartScreen';

const storageKey = 'sfa-static-shop-review-v1';
type DemoState = {
  customer: LocalCustomer;
  orders: CustomerOrder[];
  signedOut?: boolean;
};
let memory: DemoState | undefined;
function sampleState(): DemoState {
  const customer: LocalCustomer = {
    id: 'static-review-customer',
    userId: 'DEMO001',
    name: 'Sokha',
    shopName: 'Sokha Mart',
    phone: '012345678',
    address: 'Street 2004, Phnom Penh',
    location: { lat: 11.5564, lng: 104.9282 },
    status: 'approved',
    rejectionReason: '',
  };
  const orders = ['pending', 'delivered', 'completed'].map((status, index) => {
    const product = products[index];
    return {
      id: `DEMO-${1003 - index}`,
      status,
      createdAt: new Date(Date.now() - index * 86400000).toISOString(),
      deliveryDate: new Date(Date.now() + (1 - index) * 86400000)
        .toISOString()
        .slice(0, 10),
      deliveryTime: '09:00',
      address: customer.address,
      deliveryLocation: customer.location,
      items: 10 + index * 5,
      total: product.price * (10 + index * 5),
      shopName: customer.shopName,
      lines: [
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          quantity: 10 + index * 5,
          price: product.price,
        },
      ],
    };
  });
  return { customer, orders };
}
function state(): DemoState {
  if (!memory) {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem(storageKey) || 'null',
      ) as DemoState | null;
      memory =
        saved?.customer && Array.isArray(saved.orders) ? saved : sampleState();
    } catch {
      memory = sampleState();
    }
  }
  return memory;
}
function save(value: DemoState) {
  memory = value;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    /* Demo still works in memory. */
  }
}
export async function staticCustomerRequest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' = 'GET',
  body?: unknown,
): Promise<T> {
  const demo = state();
  const input = (body || {}) as Record<string, any>;
  let result: unknown;
  if (path === 'logout' && method === 'POST') {
    save({ ...demo, signedOut: true });
    result = { ok: true };
  } else if ((path === 'login' || path === 'register') && method === 'POST') {
    const customer = {
      ...demo.customer,
      ...(path === 'register' ? input : { phone: input.phone }),
      status: 'approved' as const,
      id: demo.customer.id,
      userId: demo.customer.userId,
    };
    save({ ...demo, customer, signedOut: false });
    result = { customer };
  } else {
    if (demo.signedOut)
      throw new CustomerApiError('Sign in to explore the sample shop.', 401);
    if (path === 'me' && method === 'GET') result = { customer: demo.customer };
    else if (path === 'products' && method === 'GET')
      result = {
        products,
        topProductIds: products.slice(0, 5).map((p) => p.id),
      };
    else if (path === 'orders' && method === 'GET')
      result = { orders: demo.orders };
    else if (path === 'profile' && method === 'PATCH') {
      const customer = {
        ...demo.customer,
        name: input.name,
        shopName: input.shopName,
        phone: input.phone,
        address: input.address,
        location: input.location,
      };
      save({ ...demo, customer });
      result = { customer };
    } else if (path === 'orders' && method === 'POST') {
      const lines = (
        input.lines as { productId: number; unit: string; quantity: number }[]
      ).map((line) => {
        const product = (products as ProductItem[]).find(
          (p) => p.id === line.productId,
        );
        if (!product) throw new Error('Product not found.');
        const price =
          line.unit === product.unit
            ? product.price
            : line.unit === product.packUnit
              ? (product.packPrice ?? (product.price > 5 ? 4 : 2.5))
              : (product.alternatePrice ?? product.price);
        return { ...line, name: product.name, price };
      });
      const order: CustomerOrder = {
        id: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        status: 'pending',
        createdAt: new Date().toISOString(),
        address: input.address,
        deliveryDate: input.deliveryDate,
        deliveryTime: input.deliveryTime,
        deliveryLocation: input.deliveryLocation,
        notes: input.notes,
        shopName: demo.customer.shopName,
        lines,
        items: lines.reduce((sum, line) => sum + line.quantity, 0),
        total:
          Math.round(
            lines.reduce((sum, line) => sum + line.quantity * line.price, 0) *
              100,
          ) / 100,
      };
      save({ ...demo, orders: [order, ...demo.orders] });
      result = { order };
    } else throw new Error('This action is unavailable in the static review.');
  }
  return structuredClone(result) as T;
}
