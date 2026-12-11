import { RefreshCw } from 'lucide-react';
import { useShow } from '@/context/showContext';

export default function Settings() {
  const { isRefetching, refetchAll } = useShow();
  return (
    <section className="max-w-xl">
      <h1 className="display-type mb-5 text-5xl">Settings</h1>
      <div className="cinema-panel p-5 sm:p-7">
        <h2 className="display-type text-3xl">Dashboard data</h2>
        <p className="mb-4 mt-2 text-sm text-muted">Reload the current movies, showtimes, bookings and users from the database.</p>
        <button className="cinema-button cinema-button-primary" type="button" disabled={isRefetching} onClick={() => void refetchAll()}>
          <RefreshCw size={16} className={isRefetching ? 'animate-spin' : ''} /> {isRefetching ? 'Refreshing…' : 'Refresh dashboard'}
        </button>
      </div>
    </section>
  );
}
