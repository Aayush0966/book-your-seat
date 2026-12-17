'use client'
import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Loader2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { verifyUser } from '@/app/auth/actions';
import { CredentialsType } from '@/types/auth';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/lib/demo';

const DEMO = { email: DEMO_EMAIL, password: DEMO_PASSWORD };

/** Shown to signed-out visitors: one click into a working demo account. */
export default function DemoBanner() {
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(false);

  // The home page is cached, so the signed-in check lives here instead of
  // on the server. Hide while the session is unknown to avoid a flash.
  if (status === 'loading' || session?.user) return null;

  const start = async () => {
    setLoading(true);
    const res = await verifyUser(DEMO as unknown as CredentialsType);
    if (res?.error) {
      setLoading(false);
      toast.error('The demo account is unavailable right now. Try signing up instead.');
      return;
    }
    toast.success('Signed in to the demo account');
    window.location.reload();
  };

  return (
    <div className="container mx-auto px-4 md:px-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/20 text-primary">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-white">Take the full booking flow for a spin</p>
            <p className="mt-0.5 text-sm text-white/65">
              Browse freely. To pick seats and pay, use the demo account; eSewa and Khalti run in test mode, so no real money moves.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={start}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-70"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? 'Signing in…' : 'Use the demo account'}
        </button>
      </div>
    </div>
  );
}
