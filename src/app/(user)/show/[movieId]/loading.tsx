import { Loader2 } from 'lucide-react';

export default function Loading() {
  return (
    <div role="status" className="cinema-wrap flex min-h-[55vh] items-center justify-center gap-3 text-sm text-muted">
      <Loader2 size={20} className="animate-spin text-primary" /> Loading showtimes…
    </div>
  );
}
