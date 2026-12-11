'use server';

import { verifyAdmin, verifyOTP } from '@/services/adminServices';
import { generateAdminToken, setAdminTokenCookie, clearAdminTokenCookie } from '@/lib/adminAuth';
import { getUserByEmail } from '@/database/user/queries';

export async function checkUser(email: string) {
  return verifyAdmin(email);
}

export async function authenticateOTP(email: string, otp: number) {
  if (!await verifyOTP(email, otp)) return null;
  const user = await getUserByEmail(email);
  if (user?.role !== 'ADMIN') return null;
  await setAdminTokenCookie(generateAdminToken(user.id, user.email, user.role));
  return { id: user.id };
}

export async function logOutAdmin() {
  await clearAdminTokenCookie();
  return true;
}
