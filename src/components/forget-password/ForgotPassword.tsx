'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Brand from '@/components/Brand';
import { PasswordField } from '@/components/auth/AuthForms';

const titles = { email: 'Reset password', code: 'Verify your email', password: 'Create a new password' };

export default function ForgotPassword({ data }: { data: { code: string | null; email: string | null } }) {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code' | 'password'>(data.email && data.code ? 'code' : 'email');
  const [email, setEmail] = useState(data.email ?? '');
  const [code, setCode] = useState(data.code ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = fields.get('password');
    setError('');
    if (step === 'password' && password !== fields.get('confirmPassword')) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step, data: { email, code, password } }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Please try again.');
      if (step === 'email') setStep('code');
      else if (step === 'code') setStep('password');
      else router.replace('/auth');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="cinema-wrap min-h-screen py-7 sm:py-9">
      <Brand />
      <section className="cinema-panel mx-auto mt-10 max-w-lg p-5 sm:mt-16 sm:p-8">
        <Link href="/auth" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={17} /> Back to sign in</Link>
        <h1 className="display-type mb-4 mt-5 text-5xl">{titles[step]}</h1>
        <form className="grid gap-4" onSubmit={submit}>
          {step === 'email' && <label className="grid gap-1.5 text-sm font-bold">Email <input required className="cinema-field" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>}
          {step === 'code' && (
            <>
              <p className="text-sm text-muted">If the account exists, a verification code will arrive by email.</p>
              <label className="grid gap-1.5 text-sm font-bold">Verification code <input required className="cinema-field" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} /></label>
            </>
          )}
          {step === 'password' && <><PasswordField newPassword /><PasswordField newPassword label="Confirm password" name="confirmPassword" /></>}
          {error && <p role="alert" className="text-sm text-primary">{error}</p>}
          <button className="cinema-button cinema-button-primary" disabled={busy}>{busy ? 'Please wait…' : step === 'email' ? 'Send code' : step === 'code' ? 'Verify code' : 'Save password'}</button>
          {step !== 'email' && <button type="button" className="justify-self-start text-sm text-muted hover:text-ink" disabled={busy} onClick={() => { setStep('email'); setCode(''); setError(''); }}>Use a different email or send a new code</button>}
        </form>
      </section>
    </main>
  );
}
