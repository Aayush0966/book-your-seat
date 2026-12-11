import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="cinema-wrap flex min-h-[60vh] flex-col items-start justify-center gap-4 py-12">
      <h1 className="display-type text-6xl">Page not found</h1>
      <p className="text-muted">The page you requested is unavailable.</p>
      <Link href="/home" className="cinema-button cinema-button-primary">Browse movies</Link>
    </main>
  );
}
