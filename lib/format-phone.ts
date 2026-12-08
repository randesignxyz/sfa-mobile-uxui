/** Space Cambodian phone numbers while preserving other international numbers. */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  const international = value.trimStart().startsWith('+');
  if (!digits) return international ? '+' : '';
  const group = (number: string, first: number) =>
    [
      number.slice(0, first),
      number.slice(first, first + 3),
      number.slice(first + 3),
    ]
      .filter(Boolean)
      .join(' ');
  if (international && digits.startsWith('855')) {
    const national = digits.slice(3).replace(/^0/, '');
    return `+855${national ? ` ${group(national, 2)}` : ''}`;
  }
  return `${international ? '+' : ''}${group(digits, 3)}`;
}
