'use client'
import { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User, Phone, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import axios, { AxiosError } from 'axios';
import Link from 'next/link';
import { verifyUser } from '@/app/auth/actions';
import { CredentialsType } from '@/types/auth';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/lib/demo';
import { Field, primaryButton } from './AuthShell';

interface AuthProps {
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  setLogin?: () => void;
}

// Where to go after signing in: the page that sent you here, if it is on this site.
const afterSignIn = () => {
  try {
    const raw = new URLSearchParams(window.location.search).get('callbackUrl');
    if (raw) {
      const url = new URL(raw, window.location.origin);
      if (url.origin === window.location.origin && !url.pathname.startsWith('/auth')) {
        return url.pathname + url.search + url.hash;
      }
    }
  } catch {
    // fall through to home
  }
  return '/home';
};

const Reveal = ({ shown, toggle }: { shown: boolean; toggle: () => void }) => (
  <button
    type="button"
    onClick={toggle}
    className="grid h-9 w-9 place-items-center rounded-lg text-white/40 transition hover:bg-white/5 hover:text-white"
    aria-label={shown ? 'Hide password' : 'Show password'}
  >
    {shown ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
  </button>
);

const SignInForm = ({ showPassword, setShowPassword }: AuthProps) => {
  const [loading, setLoading] = useState<false | 'form' | 'demo'>(false);

  const signInWith = async (credentials: CredentialsType, mode: 'form' | 'demo') => {
    setLoading(mode);
    const response = await verifyUser(credentials);
    if (response?.error) {
      setLoading(false);
      toast.error(mode === 'demo' ? 'The demo account is unavailable right now. Please try again in a moment.' : response.error);
      return;
    }
    toast.success(mode === 'demo' ? 'Signed in to the demo account' : 'Signed in successfully!');
    // Full page load so the new session is picked up everywhere.
    window.location.href = afterSignIn();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await signInWith({ email: formData.get('email'), password: formData.get('password') } as unknown as CredentialsType, 'form');
  };

  return (
    <div className="space-y-6">
      {/* The quickest way in for visitors trying the site. */}
      <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-primary/5 to-transparent p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/20 text-primary">
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">Just looking around?</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-white/60">
              Use the demo account to book a real seat. eSewa and Khalti run in test mode, so no money moves.
            </p>
          </div>
        </div>
        <button
          type="button"
          id="demo-login"
          disabled={!!loading}
          onClick={() => signInWith({ email: DEMO_EMAIL, password: DEMO_PASSWORD } as CredentialsType, 'demo')}
          className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
        >
          {loading === 'demo' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {loading === 'demo' ? 'Opening the demo…' : 'Continue with the demo account'}
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-white/35">
        <span className="h-px flex-1 bg-white/10" />
        or sign in with email
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field label="Email" icon={Mail} type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        <div>
          <Field
            label="Password"
            icon={Lock}
            type={showPassword ? 'text' : 'password'}
            name="password"
            placeholder="Your password"
            autoComplete="current-password"
            required
            trailing={<Reveal shown={showPassword} toggle={() => setShowPassword(!showPassword)} />}
          />
          <div className="mt-2 text-right">
            <Link href="/auth/forgot-password" className="text-[13px] font-medium text-primary transition hover:text-[#ff7a6b]">
              Forgot password?
            </Link>
          </div>
        </div>
        <button type="submit" className={primaryButton} disabled={!!loading}>
          {loading === 'form' ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          {loading === 'form' ? 'Signing in…' : 'Sign in'}
          {loading !== 'form' && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};

const SignupForm = ({ setLogin, showPassword, setShowPassword }: AuthProps) => {
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mismatch, setMismatch] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const password = formData.get('password');
    if (password !== formData.get('confirmPassword')) {
      setMismatch(true);
      return;
    }
    setMismatch(false);
    setLoading(true);
    try {
      const response = await axios.post('/api/auth', {
        email: formData.get('email'),
        fullName: formData.get('fullName'),
        password,
        contactNumber: parseInt(String(formData.get('contactNumber')).replace(/\D/g, ''), 10),
      });
      if (response.status !== 201) {
        toast.error('Something went wrong');
        return;
      }
      toast.success('Account created. Sign in to continue.');
      setLogin?.();
    } catch (error) {
      const message = ((error as AxiosError)?.response?.data as { error?: string })?.error;
      toast.error(message || 'Could not create the account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <Field label="Full name" icon={User} type="text" name="fullName" placeholder="Aayush Sharma" autoComplete="name" required />
      <Field label="Email" icon={Mail} type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
      <Field
        label="Phone number"
        icon={Phone}
        type="tel"
        name="contactNumber"
        placeholder="98XXXXXXXX"
        inputMode="numeric"
        pattern="[0-9 +-]{7,15}"
        autoComplete="tel"
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          name="password"
          placeholder="8+ characters"
          minLength={8}
          autoComplete="new-password"
          required
          trailing={<Reveal shown={showPassword} toggle={() => setShowPassword(!showPassword)} />}
        />
        <Field
          label="Confirm"
          icon={Lock}
          type={confirmVisible ? 'text' : 'password'}
          name="confirmPassword"
          placeholder="Again"
          autoComplete="new-password"
          required
          error={mismatch ? "Passwords don't match" : undefined}
          onChange={() => mismatch && setMismatch(false)}
          trailing={<Reveal shown={confirmVisible} toggle={() => setConfirmVisible(!confirmVisible)} />}
        />
      </div>
      <label className="flex cursor-pointer items-start gap-3 pt-1 text-[13px] text-white/60">
        <input type="checkbox" required className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#e74c3c]" />
        I agree to the terms of use and to receive booking emails.
      </label>
      <button type="submit" className={primaryButton} disabled={loading}>
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
        {loading ? 'Creating your account…' : 'Create account'}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>
    </form>
  );
};

export { SignInForm, SignupForm };
