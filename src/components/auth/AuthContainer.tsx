'use client'
import { useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { FilmArt } from '@/services/showServices';
import { SignInForm, SignupForm } from './AuthForms';
import AuthShell from './AuthShell';

const subscribe = () => () => {};

const MovieAuth = ({ films = [] }: { films?: FilmArt[] }) => {
  const [showPassword, setShowPassword] = useState(false);
  // /auth?mode=signup opens straight on the sign-up form; once the visitor
  // picks a tab themselves, their choice wins over the URL.
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => '');
  const [loginChoice, setLoginChoice] = useState<boolean | null>(null);
  const isLogin = loginChoice ?? new URLSearchParams(search).get('mode') !== 'signup';
  // Shared by both tabs so switching between them keeps what you typed.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const shared = { email, setEmail, password, setPassword };

  const tab = (active: boolean) =>
    `flex-1 rounded-full py-2.5 text-sm font-semibold transition ${active ? 'bg-white/10 text-white shadow-[0_1px_6px_#0006]' : 'text-white/55 hover:text-white'}`;

  return (
    <AuthShell films={films}>
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
      <p className="mt-2 text-white/60">
        {isLogin ? 'Sign in to pick your seats and see your tickets.' : 'Book faster and keep every ticket in one place.'}
      </p>

      <div role="tablist" aria-label="Account" className="mb-7 mt-7 flex gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
        <button role="tab" aria-selected={isLogin} className={tab(isLogin)} onClick={() => setLoginChoice(true)}>
          Sign in
        </button>
        <button role="tab" aria-selected={!isLogin} className={tab(!isLogin)} onClick={() => setLoginChoice(false)}>
          Create account
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={isLogin ? 'login' : 'signup'}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {isLogin ? (
            <SignInForm {...shared} showPassword={showPassword} setShowPassword={setShowPassword} />
          ) : (
            <SignupForm {...shared} setLogin={() => setLoginChoice(true)} showPassword={showPassword} setShowPassword={setShowPassword} />
          )}
        </motion.div>
      </AnimatePresence>
    </AuthShell>
  );
};

export default MovieAuth;
