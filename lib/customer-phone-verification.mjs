// Prototype UI state only. Production verification must be enforced by an SMS backend.
export const previewVerificationCode = '123456';
export function phoneVerificationKey(phone) {
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('855')) digits = `0${digits.slice(3).replace(/^0/, '')}`;
  return `sfa-phone-verified-v1:${digits}`;
}
export function hasVerifiedPhone(phone, storage) {
  try { return storage.getItem(phoneVerificationKey(phone)) === 'verified'; }
  catch { return false; }
}
export function rememberVerifiedPhone(phone, storage) {
  try { storage.setItem(phoneVerificationKey(phone), 'verified'); } catch { /* Verification still works without storage. */ }
}

export function phoneVerificationStorage() {
  try { return window.localStorage; } catch { return null; }
}
