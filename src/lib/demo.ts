// The public demo account (also listed in the README). Safe to import on the client.
export const DEMO_EMAIL = 'test@gmail.com';
export const DEMO_PASSWORD = 'test123';
export const DEMO_NAME = 'Demo Visitor';

export const isDemoEmail = (email?: string | null) => email?.trim().toLowerCase() === DEMO_EMAIL;
