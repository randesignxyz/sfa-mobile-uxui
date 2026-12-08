type OrderNumberSource = { id: string; createdAt?: string };

// Align the third demo order with the requested reference, 261111393297.
const firstOrderNumber = 261111393295;

/** Assign the requested demo reference series before applying UI filters. */
export function getOrderDisplayNumbers(orders: readonly OrderNumberSource[]) {
  const numbers = new Map<string, string>();
  let nextOrderNumber = firstOrderNumber;
  const datedOrders = orders.map((order) => ({
    ...order,
    timestamp: order.createdAt ? Date.parse(order.createdAt) : NaN,
  }));
  datedOrders.sort(
    (a, b) =>
      (Number.isFinite(a.timestamp) ? a.timestamp : Infinity) -
        (Number.isFinite(b.timestamp) ? b.timestamp : Infinity) ||
      a.id.localeCompare(b.id),
  );
  for (const order of datedOrders) {
    if (!Number.isFinite(order.timestamp)) {
      numbers.set(order.id, order.id);
      continue;
    }
    numbers.set(order.id, String(nextOrderNumber++));
  }
  return numbers;
}
