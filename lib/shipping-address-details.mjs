export const addressDetailFields = {
  label: { request: 'addressLabel', property: 'label', source: 'Billing/Shipping Address', title: 'Address name' },
  province: { request: 'addressProvince', property: 'province', source: 'Province', title: 'Province' },
  district: { request: 'addressDistrict', property: 'area', source: 'District', title: 'District' },
  commune: { request: 'addressCommune', property: 'commune', source: 'Commune', title: 'Commune' },
  village: { request: 'addressVillage', property: 'village', source: 'Village', title: 'Village' },
  house: { request: 'addressHouse', property: 'house', source: 'House No', title: 'Home number' },
  streetNo: { request: 'addressStreetNo', property: 'streetNo', source: 'Street No', title: 'Street number' },
  streetName: { request: 'addressStreetName', property: 'streetName', source: 'Street Name', title: 'Street name' },
};
export const addressRequestKeys = Object.values(addressDetailFields).map(field => field.request);
export function getAddressDetails(address) {
  return Object.fromEntries(Object.entries(addressDetailFields).map(([key, field]) => [key, String(address?.[field.property] ?? address?.sourceFields?.[field.source] ?? '')]));
}
export function buildAddressDetailCorrections(address, details) {
  const current = getAddressDetails(address), changes = {}, previous = {};
  for (const [key, field] of Object.entries(addressDetailFields)) {
    if (typeof details?.[key] === 'string' && details[key].trim() !== current[key].trim()) {
      changes[field.request] = details[key].trim(); previous[field.request] = current[key];
    }
  }
  return { changes, previous };
}
export function composeShippingAddress(details) {
  const values = [details.house ? `No ${details.house}` : '', details.streetNo ? `Street ${details.streetNo}` : '', details.streetName, details.village, details.commune, details.district, details.province].filter(Boolean);
  return [...new Map(values.map(value => [value.trim().toLowerCase(), value.trim()])).values()].join(', ');
}
