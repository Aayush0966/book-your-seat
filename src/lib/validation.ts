// Shared client-side checks, so forms show our own inline messages instead of
// relying on the browser's native tooltips.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Digits, spaces, dashes, brackets and a leading + only; 7–15 digits in total. */
export const isValidPhone = (raw: string) => {
  const v = raw.trim();
  if (!/^\+?[\d\s()-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};
