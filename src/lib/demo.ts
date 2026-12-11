export const DEMO_EMAIL = 'test@gmail.com';
export const DEMO_DOMAIN = '@demo.bookyourseat.invalid';

export function isDemoAccount(email: string | null | undefined) {
  return email === DEMO_EMAIL || Boolean(email?.endsWith(DEMO_DOMAIN));
}
