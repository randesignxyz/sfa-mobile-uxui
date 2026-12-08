// Rank by sales value so cases, packs, and individual units remain comparable.
export function topAreaProducts(orders, location, now = Date.now()) {
  if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng)) return [];
  const totals = new Map();
  const radians = (value) => value * Math.PI / 180;
  for (const order of orders) {
    const status = (order.status || 'pending').toLowerCase();
    if (['cancelled', 'canceled', 'rejected'].includes(status)) continue;
    const created = Date.parse(order.createdAt);
    if (!Number.isFinite(created) || created > now || now - created > 30 * 86400000) continue;
    const point = order.deliveryLocation;
    if (!Number.isFinite(point?.lat) || !Number.isFinite(point?.lng)) continue;
    const a = Math.sin(radians(point.lat - location.lat) / 2) ** 2 +
      Math.cos(radians(location.lat)) * Math.cos(radians(point.lat)) *
      Math.sin(radians(point.lng - location.lng) / 2) ** 2;
    if (6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a))) > 10) continue;
    for (const line of order.lines || []) {
      const value = line.quantity * line.price;
      if (Number.isFinite(value) && value > 0)
        totals.set(line.productId, (totals.get(line.productId) || 0) + value);
    }
  }
  return [...totals].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([productId]) => productId);
}
