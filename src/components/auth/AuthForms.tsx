'use client'
import { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User, Phone, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import axios, { AxiosError } from 'axios';
import Link from 'next/link';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { CredentialsType } from '@/types/auth';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/lib/demo';
import { Field, primaryButton } from './AuthShell';
import { EMAIL_RE, isValidPhone } from '@/lib/validation';

/** Email and password are shared by both tabs, so switching keeps what you typed. */
export interface SharedCredentials {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
}

interface AuthProps extends SharedCredentials {
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  setLogin?: () => void;
}

type Errors = Record<string, string | undefined>;
const focusFirst = (form: HTMLFormElement, errors: Errors) => {
  const first = Object.keys(errors).find((k) => errors[k]);
  if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
};
const emailError = (v: string) => (!v.trim() ? 'Enter your email.' : !EMAIL_RE.test(v.trim()) ? 'That email address doesn’t look right.' : undefined);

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

const SignInForm = ({ showPassword, setShowPassword, email, setEmail, password, setPassword }: AuthProps) => {
  const [loading, setLoading] = useState<false | 'form' | 'demo'>(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');

  const router = useRouter();
  const { update: updateSession } = useSession();

  const signInWith = async (credentials: CredentialsType, mode: 'form' | 'demo') => {
    setLoading(mode);
    setFormError('');
    // Client-side sign-in on purpose: the old server action forced Next to
    // re-render this route while we hard-navigated away, and that race could
    // flash the built-in "This page couldn't load" error screen for a second
    // before the navigation landed. signIn() here is a plain fetch, then a
    // soft navigation with the session already in context.
    let response;
    try {
      response = await signIn('credentials', { ...credentials, redirect: false });
    } catch {
      response = null;
    }
    if (!response || response.error) {
      setLoading(false);
      const message = mode === 'demo' ? 'The demo account is unavailable right now. Please try again in a moment.' : 'Invalid credentials.';
      setFormError(message);
      toast.error(message);
      return;
    }
    toast.success(mode === 'demo' ? 'Signed in to the demo account' : 'Signed in successfully!');
    await updateSession();
    // Keep the loading state until the next page takes over.
    router.replace(afterSignIn());
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found: Errors = { email: emailError(email), password: password ? undefined : 'Enter your password.' };
    setErrors(found);
    if (found.email || found.password) return focusFirst(e.currentTarget, found);
    await signInWith({ email: email.trim(), password } as unknown as CredentialsType, 'form');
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

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Field
          label="Email"
          icon={Mail}
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors({ ...errors, email: undefined });
          }}
          error={errors.email}
        />
        <div>
          <Field
            label="Password"
            icon={Lock}
            type={showPassword ? 'text' : 'password'}
            name="password"
            placeholder="Your password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors({ ...errors, password: undefined });
            }}
            error={errors.password}
            trailing={<Reveal shown={showPassword} toggle={() => setShowPassword(!showPassword)} />}
          />
          <div className="mt-2 text-right">
            <Link href="/auth/forgot-password" className="text-[13px] font-medium text-primary transition hover:text-[#ff7a6b]">
              Forgot password?
            </Link>
          </div>
        </div>
        {formError && (
          <p role="alert" className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-[#ffb3aa]">
            {formError}
          </p>
        )}
        <button type="submit" className={primaryButton} disabled={!!loading}>
          {loading === 'form' ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          {loading === 'form' ? 'Signing in…' : 'Sign in'}
          {loading !== 'form' && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};

const SignupForm = ({ setLogin, showPassword, setShowPassword, email, setEmail, password, setPassword }: AuthProps) => {
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const check = () => ({
    fullName: fullName.trim() ? undefined : 'Enter your name.',
    email: emailError(email),
    contactNumber: !phone.trim() ? 'Enter your phone number.' : isValidPhone(phone) ? undefined : 'Use digits only, e.g. 98XXXXXXXX.',
    password: password.length >= 8 ? undefined : 'Use at least 8 characters.',
    confirmPassword: !confirm ? 'Type your password again.' : confirm !== password ? "Passwords don't match." : undefined,
    terms: agreed ? undefined : 'Please accept the terms to continue.',
  });

  // After the first submit, errors update as you fix them.
  const errors: Errors = submitted ? check() : {};

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    const found = check();
    if (Object.values(found).some(Boolean)) return focusFirst(e.currentTarget, found);
    setLoading(true);
    setFormError('');
    try {
      const response = await axios.post('/api/auth', {
        email: email.trim(),
        fullName: fullName.trim(),
        password,
        contactNumber: parseInt(phone.replace(/\D/g, ''), 10),
      });
      if (response.status !== 201) {
        setFormError('Something went wrong. Please try again.');
        return;
      }
      toast.success('Account created. Sign in to continue.');
      setLogin?.();
    } catch (error) {
      const message = ((error as AxiosError)?.response?.data as { error?: string })?.error;
      setFormError(message || 'Could not create the account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      <Field label="Full name" icon={User} type="text" name="fullName" placeholder="Your name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} error={errors.fullName} />
      <Field label="Email" icon={Mail} type="email" name="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <Field
        label="Phone number"
        icon={Phone}
        type="tel"
        name="contactNumber"
        placeholder="98XXXXXXXX"
        inputMode="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={errors.contactNumber}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          name="password"
          placeholder="8+ characters"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          trailing={<Reveal shown={showPassword} toggle={() => setShowPassword(!showPassword)} />}
        />
        <Field
          label="Confirm"
          icon={Lock}
          type={confirmVisible ? 'text' : 'password'}
          name="confirmPassword"
          placeholder="Again"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirmPassword}
          trailing={<Reveal shown={confirmVisible} toggle={() => setConfirmVisible(!confirmVisible)} />}
        />
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-3 pt-1 text-[13px] text-white/60">
          <input
            type="checkbox"
            name="terms"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            aria-invalid={errors.terms ? true : undefined}
            aria-describedby={errors.terms ? 'terms-error' : undefined}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#e74c3c]"
          />
          <span>
            I agree to the{' '}
            <Link href="/terms" target="_blank" className="font-medium text-primary underline-offset-2 hover:underline">
              terms of use
            </Link>{' '}
            and{' '}
            <Link href="/privacy" target="_blank" className="font-medium text-primary underline-offset-2 hover:underline">
              privacy policy
            </Link>
            .
          </span>
        </label>
        {errors.terms && (
          <p id="terms-error" className="mt-1.5 pl-7 text-xs text-[#ff8a7d]">
            {errors.terms}
          </p>
        )}
      </div>
      {formError && (
        <p role="alert" className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-[#ffb3aa]">
          {formError}
        </p>
      )}
      <button type="submit" className={primaryButton} disabled={loading}>
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
        {loading ? 'Creating your account…' : 'Create account'}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>
    </form>
  );
};

export { SignInForm, SignupForm };
