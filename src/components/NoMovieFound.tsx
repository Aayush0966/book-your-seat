import Link from 'next/link';
import { Film } from 'lucide-react';

const NoMovieFound = () => {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#0c0708] px-4 pb-16 pt-28 text-center text-white">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-white/5 ring-1 ring-white/10">
        <Film className="h-7 w-7 text-primary" />
      </span>
      <h1 className="mt-6 text-3xl font-black tracking-tight md:text-4xl">Movie not found</h1>
      <p className="mt-3 max-w-md leading-relaxed text-white/70">
        This film isn&apos;t in our listings. It may have finished its run, or the link is wrong.
      </p>
      <Link
        href="/home#movies"
        className="mt-8 inline-flex items-center rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-dark-primary"
      >
        Browse what&apos;s on
      </Link>
    </div>
  );
};

export default NoMovieFound;
