export const SE_PROFILE_CORRECTIONS = [
  {
    id: 'phone',
    label: 'Phone number',
  },
  {
    id: 'ownerEnglish',
    label: 'Owner name (English)',
  },
  {
    id: 'ownerKhmer',
    label: 'Owner name (Khmer)',
  },
  {
    id: 'address',
    label: 'Shipping address',
  },
  {
    id: 'location',
    label: 'Map location',
  },
] as const;

export type CorrectionField = (typeof SE_PROFILE_CORRECTIONS)[number]['id'];
export type CorrectionValues = Record<
  Exclude<CorrectionField, 'location'>,
  string
>;
export type CorrectionLocation = { lat: number; lng: number } | null;
export type ProfileUpdateRequest = {
  id: string;
  customerId: string;
  createdAt: string;
  status: 'pending';
  changes: Record<string, string>;
  previous: Record<string, string>;
  reason: string;
  shippingAddressId?: string;
  shippingAddressLabel?: string;
};

export function buildProfileCorrections(
  selected: readonly CorrectionField[],
  current: CorrectionValues,
  proposed: CorrectionValues,
  currentLocation: CorrectionLocation,
  proposedLocation: CorrectionLocation,
) {
  const changes: Record<string, string> = {};
  const previous: Record<string, string> = {};
  // Only this explicit allowlist can enter a new SE request.
  for (const { id } of SE_PROFILE_CORRECTIONS) {
    if (!selected.includes(id) || id === 'location') continue;
    if (proposed[id].trim() === current[id].trim()) continue;
    changes[id] = proposed[id].trim();
    previous[id] = current[id];
  }
  if (
    selected.includes('location') &&
    proposedLocation &&
    Number.isFinite(proposedLocation.lat) &&
    Number.isFinite(proposedLocation.lng) &&
    Math.abs(proposedLocation.lat) <= 90 &&
    Math.abs(proposedLocation.lng) <= 180 &&
    (currentLocation?.lat !== proposedLocation.lat ||
      currentLocation?.lng !== proposedLocation.lng)
  ) {
    changes.latitude = String(proposedLocation.lat);
    changes.longitude = String(proposedLocation.lng);
    previous.latitude = currentLocation ? String(currentLocation.lat) : '';
    previous.longitude = currentLocation ? String(currentLocation.lng) : '';
  }
  return { changes, previous };
}

export function profileCorrectionLabel(key: string) {
  if (key.startsWith('addressPhoto:')) return 'Address photo';
  const addressLabels: Record<string, string> = { addressLabel: 'Address name', addressProvince: 'Province', addressDistrict: 'District', addressCommune: 'Commune', addressVillage: 'Village', addressHouse: 'Home number', addressStreetNo: 'Street number', addressStreetName: 'Street name' };
  if (addressLabels[key]) return addressLabels[key];
  const legacyLabels: Record<string, string> = {
    image: 'Profile photo',
    latitude: 'Latitude',
    longitude: 'Longitude',
    name: 'Outlet name',
    khmerName: 'Outlet name (Khmer)',
    channel: 'Channel',
    subChannel: 'Sub channel',
    outletType: 'Outlet type',
    region: 'Region',
    province: 'Province / city',
    area: 'Area / district',
    commune: 'Commune / sangkat',
  };
  return (
    SE_PROFILE_CORRECTIONS.find((field) => field.id === key)?.label ||
    legacyLabels[key] ||
    key
  );
}
