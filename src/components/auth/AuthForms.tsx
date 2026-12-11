import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, FlaskConical } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { startDemo, verifyUser } from '@/app/auth/actions';

function nextPage() {
  const url = new URL(window.location.href);
  const callback = url.searchParams.get('callbackUrl');
  if (callback) {
    try {
      const target = new URL(callback, url.origin);
      if (target.origin === url.origin && !target.pathname.startsWith('/auth')) return target.pathname + target.search + target.hash;
    } catch {}
  }
  return '/home';
}

export function PasswordField({ label = 'Password', name = 'password', newPassword = false }: {
  label?: string;
  name?: string;
  newPassword?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-bold">{label}</label>
      <div className="relative">
        <input id={name} name={name} className="cinema-field pr-11" type={show ? 'text' : 'password'} autoComplete={newPassword ? 'new-password' : 'current-password'} minLength={newPassword ? 8 : undefined} maxLength={72} required />
        <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-3 text-muted hover:text-ink" aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}>
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export function SignInForm() {
  const [busy, setBusy] = useState<'login' | 'demo'>();
  const [error, setError] = useState('');

  async function submit(mode: 'login' | 'demo', form?: FormData) {
    setBusy(mode);
    setError('');
    try {
      const result = mode === 'demo'
        ? await startDemo()
        : await verifyUser({ email: String(form?.get('email')), password: String(form?.get('password')) });
      if (result.error) throw new Error(result.error);
      window.location.assign(nextPage());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Please try again.');
      setBusy(undefined);
    }
  }

  return (
    <div>
      <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); void submit('login', new FormData(event.currentTarget)); }}>
        <label className="grid gap-1.5 text-sm font-bold">Email <input className="cinema-field" type="email" name="email" autoComplete="email" required /></label>
        <PasswordField />
        <Link href="/auth/forgot-password" className="justify-self-end text-sm font-semibold text-primary hover:underline">Forgot password?</Link>
        <button className="cinema-button cinema-button-primary w-full" disabled={!!busy}>{busy === 'login' ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="mt-6 border-t border-line pt-5">
        <button type="button" id="demo-login" className="cinema-button cinema-button-outline w-full" disabled={!!busy} onClick={() => submit('demo')}>
          <FlaskConical size={17} /> {busy === 'demo' ? 'Opening the demo…' : 'Try the demo'}
        </button>
        <p className="mt-2 text-center text-xs leading-5 text-muted">Book sample tickets without a payment.</p>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-primary">{error}</p>}
    </div>
  );
}

export function SignupForm({ setLogin }: { setLogin: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (fields.password !== fields.confirmPassword) { setError('Passwords do not match.'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Account creation failed.');
      toast.success('Account created. You can now sign in.');
      setLogin();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Account creation failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <label className="grid gap-1.5 text-sm font-bold">Full name <input className="cinema-field" name="fullName" autoComplete="name" maxLength={100} required /></label>
      <label className="grid gap-1.5 text-sm font-bold">Email <input className="cinema-field" name="email" type="email" autoComplete="email" required /></label>
      <label className="grid gap-1.5 text-sm font-bold">Phone <input className="cinema-field" name="contactNumber" type="tel" autoComplete="tel" pattern="[+]?[0-9]{7,15}" required /></label>
      <PasswordField newPassword />
      <PasswordField label="Confirm password" name="confirmPassword" newPassword />
      {error && <p role="alert" className="text-sm text-primary">{error}</p>}
      <button className="cinema-button cinema-button-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
    </form>
  );
}
