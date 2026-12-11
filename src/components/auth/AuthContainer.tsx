'use client';

import { useState } from 'react';
import { SignInForm, SignupForm } from './AuthForms';
import Brand from '@/components/Brand';
import Image from 'next/image';

export default function AuthContainer() {
  const [login, setLogin] = useState(true);
  return (
    <main className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_1fr]">
      <div className="relative hidden min-h-full overflow-hidden border-r border-line lg:block">
        <Image src="/images/cinema.webp" alt="" fill sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-canvas/90 via-canvas/25 to-canvas/15" />
      </div>
      <div className="mx-auto flex min-h-full w-full max-w-[540px] flex-col px-5 py-6 sm:px-10 sm:py-9">
        <Brand />
        <div key={String(login)} className="cinema-enter my-auto py-10">
          <h1 className="display-type mb-3 text-6xl leading-none">{login ? 'Sign in' : 'Create an account'}</h1>
          <p className="mb-7 text-sm text-muted">
            {login ? 'New to BookYourSeat?' : 'Already have an account?'}{' '}
            <button type="button" className="font-bold text-primary hover:underline" onClick={() => setLogin(!login)}>{login ? 'Create an account' : 'Sign in'}</button>
          </p>
          {login ? <SignInForm /> : <SignupForm setLogin={() => setLogin(true)} />}
        </div>
      </div>
    </main>
  );
}
