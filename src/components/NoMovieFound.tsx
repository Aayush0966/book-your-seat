import Link from 'next/link';

export default function NoMovieFound() {
  return (
    <main className="cinema-wrap flex min-h-[60vh] flex-col items-start justify-center gap-4 py-12">
      <h1 className="display-type text-6xl">Film unavailable</h1>
      <p className="text-muted">This film isn’t in the current lineup.</p>
      <Link href="/home#movies" className="cinema-button cinema-button-primary">Browse movies</Link>
    </main>
  );
}
