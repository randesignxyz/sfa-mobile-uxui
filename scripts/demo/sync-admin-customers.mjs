import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const mobilePath = new URL('../../lib/demo/se-customers.json', import.meta.url);
const adminPath = new URL('../../work/sfa-backend-uxui/src/data/customers.json', import.meta.url);
const imported = [...JSON.parse(readFileSync(mobilePath, 'utf8')), ...JSON.parse(readFileSync(new URL('../../lib/demo/additional-customers.json', import.meta.url), 'utf8'))];
const existing = JSON.parse(readFileSync(adminPath, 'utf8'));
const adminCustomers = imported.map((customer) => ({
  code: customer.code,
  shop: customer.name,
  shopKh: customer.khmerName,
  type: customer.type,
  status: customer.status || 'Active',
  contact: customer.contactEnglish,
  phone: customer.phone,
  channel: customer.channel,
  assignedPic: customer.salespersonName,
  territory: customer.region,
  source: customer.source,
  image: customer.image,
  photoIsDemo: customer.photoIsDemo,
  addresses: [...customer.billingAddresses, ...customer.shippingAddresses].map((address) => ({
    id: address.id,
    account: address.account || (customer.billingAddresses.includes(address) ? 'Billing' : 'Shipping'),
    label: address.label,
    province: address.province,
    latitude: address.coordinates?.lat ?? null,
    longitude: address.coordinates?.lng ?? null,
    fields: Object.fromEntries(Object.entries(address.sourceFields || { 'Customer Code': customer.code, 'Business Name': customer.name, 'Phone1': customer.phone, 'Owner Name': customer.ownerEnglish || '', 'Full address': address.address, 'Payment Term': customer.paymentTerm || '', 'Main Channel': customer.channel || '', 'Sub Channel': customer.subChannel || '', 'Outlet Type': customer.outletType || '' }).map(([key, value]) => [key, value ?? ''])),
  })),
}));
const importedCodes = new Set(adminCustomers.map((customer) => customer.code));
const preserved = existing.filter((customer) => !importedCodes.has(customer.code) && customer.source !== 'customer-import');
// Keep demo photos available on the standalone admin origin and in production builds.
const assetsPath = new URL('../../work/sfa-backend-uxui/public/assets/', import.meta.url);
mkdirSync(assetsPath, { recursive: true });
const photoAssets = new Set(adminCustomers.map((customer) => customer.image?.split('/').pop()).filter(Boolean));
for (const asset of [...photoAssets, 'customer-shop-credits.html', 'customer-shop-credits.json']) {
  copyFileSync(new URL(`../../public/assets/${asset}`, import.meta.url), new URL(asset, assetsPath));
}
writeFileSync(adminPath, JSON.stringify([...adminCustomers, ...preserved], null, 2) + '\n');
console.log(`Synced ${adminCustomers.length} imported customers; preserved ${preserved.length} existing demo customers in ${fileURLToPath(adminPath)}.`);
