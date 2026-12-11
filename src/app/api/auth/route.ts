import { handleCreateAccount } from '@/services/userService';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const signup = z.object({
  fullName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  contactNumber: z.string().regex(/^\+?\d{7,15}$/).or(z.number().int().min(1_000_000).max(999_999_999_999_999)).transform(Number),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  const details = signup.safeParse(await request.json().catch(() => null));
  if (!details.success) return NextResponse.json({ error: 'Enter a valid name, email, phone number and a password with at least eight characters.' }, { status: 400 });
  try {
    const result = await handleCreateAccount({ ...details.data, contactNumber: Number(details.data.contactNumber) });
    if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ message: 'Account created.' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Account creation is temporarily unavailable.' }, { status: 500 });
  }
}
