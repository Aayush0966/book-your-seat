import { sendCode, updateNewPassword, verifyCode } from '@/services/userService';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const email = z.string().trim().email().max(255);
const code = z.string().regex(/^\d{6}$/);
const body = z.discriminatedUnion('step', [
  z.object({ step: z.literal('email'), data: z.object({ email }) }),
  z.object({ step: z.literal('code'), data: z.object({ email, code }) }),
  z.object({ step: z.literal('password'), data: z.object({ email, code, password: z.string().min(8).max(72) }) }),
]);

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the email, code or password and try again.' }, { status: 400 });

  try {
    const { step, data } = parsed.data;
    if (step === 'email') await sendCode(data.email);
    else if (step === 'code' && !await verifyCode(data.email, Number(data.code))) {
      return NextResponse.json({ error: 'The code is invalid or expired.' }, { status: 400 });
    } else if (step === 'password' && !await updateNewPassword(data.email, data.password, Number(data.code))) {
      return NextResponse.json({ error: 'The code is invalid or expired.' }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Password recovery is temporarily unavailable.' }, { status: 503 });
  }
}
