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

export type TextDiffSegment = {
  text: string;
  changed: boolean;
};

function mergeDiffSegments(segments: TextDiffSegment[]): TextDiffSegment[] {
  const merged: TextDiffSegment[] = [];
  for (const segment of segments) {
    if (!segment.text) continue;
    const last = merged[merged.length - 1];
    if (last && last.changed === segment.changed) {
      last.text += segment.text;
    } else {
      merged.push({ ...segment });
    }
  }
  return merged;
}

function normalizeAddressToken(token: string): string {
  const trimmed = token.trim();
  if (/^,\s*$/.test(token)) return ',';
  return trimmed
    .replace(/^#\s*(\S+)/, 'No $1')
    .replace(/^No\.?\s+/i, 'No ')
    .replace(/^St\.?\s+/i, 'Street ')
    .replace(/^Street\.?\s+/i, 'Street ')
    .replace(/\s+/g, ' ');
}

/** Diffs two address strings by comma-separated parts (or words when no commas exist). */
export function diffAddressText(
  oldText: string,
  newText: string,
): { oldSegments: TextDiffSegment[]; newSegments: TextDiffSegment[] } {
  if (oldText === newText) {
    return {
      oldSegments: oldText ? [{ text: oldText, changed: false }] : [],
      newSegments: newText ? [{ text: newText, changed: false }] : [],
    };
  }
  const wholeLabels = new Set(['', 'Not provided', 'Map pin selected']);
  if (wholeLabels.has(oldText) || wholeLabels.has(newText)) {
    return {
      oldSegments: oldText ? [{ text: oldText, changed: true }] : [],
      newSegments: newText ? [{ text: newText, changed: true }] : [],
    };
  }

  const splitPattern =
    oldText.includes(',') || newText.includes(',') ? /(,\s*)/ : /(\s+)/;
  const oldTokens = oldText.split(splitPattern).filter(Boolean);
  const newTokens = newText.split(splitPattern).filter(Boolean);
  const oldNorm = oldTokens.map(normalizeAddressToken);
  const newNorm = newTokens.map(normalizeAddressToken);

  const m = oldTokens.length;
  const n = newTokens.length;
  const dp = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0),
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        oldNorm[i] === newNorm[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const oldRaw: TextDiffSegment[] = [];
  const newRaw: TextDiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldNorm[i] === newNorm[j]) {
      oldRaw.push({ text: oldTokens[i], changed: false });
      newRaw.push({ text: newTokens[j], changed: false });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      oldRaw.push({ text: oldTokens[i], changed: true });
      i++;
    } else {
      newRaw.push({ text: newTokens[j], changed: true });
      j++;
    }
  }
  while (i < m) {
    oldRaw.push({ text: oldTokens[i++], changed: true });
  }
  while (j < n) {
    newRaw.push({ text: newTokens[j++], changed: true });
  }

  return {
    oldSegments: mergeDiffSegments(oldRaw),
    newSegments: mergeDiffSegments(newRaw),
  };
}
