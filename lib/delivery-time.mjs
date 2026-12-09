/** Accept an exact time or a one-hour delivery window, including midnight. */
export function parseDeliveryTime(value) {
  if (typeof value !== 'string') return null;
  const match = /^((?:[01]\d|2[0-3]):[0-5]\d)(?:-((?:[01]\d|2[0-3]):[0-5]\d))?$/.exec(value);
  if (!match) return null;
  const [, start, end] = match;
  if (end) {
    const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    if ((minutes(end) - minutes(start) + 1440) % 1440 !== 60) return null;
  }
  return { start, end: end || null };
}

/** @param {string} value */
export function formatDeliveryTime(value) {
  const time = parseDeliveryTime(value);
  if (!time) return value;
  const format = (clock) => {
    const hour = Number(clock.slice(0, 2));
    const minute = clock.slice(3);
    return `${hour % 12 || 12}${minute === '00' ? '' : `:${minute}`} ${hour < 12 ? 'AM' : 'PM'}`;
  };
  if (!time.end) return format(time.start);
  const start = format(time.start);
  const end = format(time.end);
  return start.slice(-2) === end.slice(-2)
    ? `${start.slice(0, -3)}–${end}`
    : `${start} – ${end}`;
}

// Offer standard daytime delivery hours; existing orders retain their saved time.
const hours = Array.from({ length: 10 }, (_, index) => `${String(index + 8).padStart(2, '0')}:00`);
export const deliveryTimes = hours;
export const deliveryTimeSlots = hours.slice(0, -1).map((time, index) => `${time}-${hours[index + 1]}`);
