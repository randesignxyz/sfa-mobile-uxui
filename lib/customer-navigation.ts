export const CUSTOMER_NAVIGATION_ITEMS = [
  { id: 'shop', label: 'Home', description: 'Landing page and quick actions' },
  { id: 'cart', label: 'Orders', description: 'Browse products and place an order' },
  { id: 'orders', label: 'My Orders', description: 'Order history' },
] as const;

export type CustomerNavigationItem =
  (typeof CUSTOMER_NAVIGATION_ITEMS)[number]['id'];
export type CustomerNavigationVisibility = Record<
  CustomerNavigationItem,
  boolean
>;
export const DEFAULT_CUSTOMER_NAVIGATION: CustomerNavigationVisibility = {
  shop: true,
  cart: true,
  orders: true,
};

export function normalizeCustomerNavigation(
  value: unknown,
): CustomerNavigationVisibility {
  const saved =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    CUSTOMER_NAVIGATION_ITEMS.map(({ id }) => [
      id,
      typeof saved[id] === 'boolean'
        ? saved[id]
        : DEFAULT_CUSTOMER_NAVIGATION[id],
    ]),
  ) as CustomerNavigationVisibility;
}
