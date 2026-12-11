import { randomInt } from 'node:crypto';
import * as userQueries from '@/database/user/queries';
import { sendOTP } from '@/lib/nodeMailer';
import prisma from '@/lib/prisma';

export async function verifyAdmin(email: string) {
  const admin = await userQueries.getUserByEmail(email);
  if (admin?.role !== 'ADMIN') return null;
  const otp = randomInt(100_000, 1_000_000);
  const stored = await userQueries.setPasswordResetCode(email, otp, Date.now());
  if (stored) await sendOTP(email, otp);
  return { email: admin.email };
}

export async function verifyOTP(email: string, otp: number) {
  if (!Number.isInteger(otp) || otp < 100_000 || otp > 999_999) return false;
  const result = await prisma.user.updateMany({
    where: { email, role: 'ADMIN', otp, otpExpiresAt: { gt: Date.now() } },
    data: { otp: null, otpExpiresAt: null },
  });
  return result.count === 1;
}
