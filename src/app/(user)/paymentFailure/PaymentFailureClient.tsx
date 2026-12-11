import Link from 'next/link';

export default function PaymentFailureClient() {
  return (
    <main className="cinema-wrap grid min-h-[65vh] place-items-center py-10">
      <section className="cinema-panel w-full max-w-lg p-6 sm:p-8">
        <h1 className="display-type text-5xl">Payment incomplete</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Check your bookings for the latest status. If you were charged, contact support before trying again.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/profile" className="cinema-button cinema-button-primary">My bookings</Link>
          <Link href="/contact" className="cinema-button cinema-button-outline">Contact support</Link>
        </div>
      </section>
    </main>
  );
}
