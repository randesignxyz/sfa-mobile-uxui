export function formatMapAddress(properties: Record<string, unknown>): string {
  const value = (key: string) =>
    typeof properties[key] === 'string' ? properties[key].trim() : '';
  const normalize = (part: string) =>
    part
      .replace(/^(?:Sangkat|Sk\.)\s+/i, 'Sk. ')
      .replace(/^(?:Khan|Kh\.)\s+/i, 'Kh. ');
  const street = value('street');
  const parts = [
    value('housenumber') ? `No ${value('housenumber')}` : '',
    street ? (/^\d+[A-Za-z]?$/.test(street) ? `Street ${street}` : street) : '',
    value('locality'),
    value('district'),
    value('county'),
    value('city'),
    value('state'),
  ]
    .map(normalize)
    .filter(Boolean);
  const unique = [
    ...new Map(parts.map((part) => [part.toLowerCase(), part])).values(),
  ];
  if (!unique.length && value('name')) unique.push(value('name'));
  if (!unique.length && value('country')) unique.push(value('country'));
  return unique.join(', ');
}
