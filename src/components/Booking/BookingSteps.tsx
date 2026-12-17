import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEPS = ['Showtime', 'Seats', 'Payment'] as const;

/** Showtime → Seats → Payment. Finished steps can be clicked to go back. */
export default function BookingSteps({ current, onStep }: { current: 0 | 1 | 2; onStep?: (index: number) => void }) {
  return (
    <nav aria-label="Booking steps" className="mb-6 flex items-center gap-2 text-[13px] text-[#8f8d9a] sm:gap-3">
      {STEPS.map((name, i) => {
        const done = i < current;
        const now = i === current;
        const badge = (
          <span
            className={cn(
              'grid h-6 w-6 place-items-center rounded-full text-xs',
              done ? 'bg-primary/15 text-[#ff7a6b]' : now ? 'bg-primary text-white' : 'bg-white/[0.08]',
            )}
          >
            {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </span>
        );
        return (
          <span key={name} className="flex items-center gap-2 sm:gap-3">
            {i > 0 && <i className="h-px w-5 bg-white/15 sm:w-12" />}
            {done && onStep ? (
              <button onClick={() => onStep(i)} className="flex items-center gap-2 rounded-full py-1 pr-1 transition hover:text-white">
                {badge}
                {name}
              </button>
            ) : (
              <span className={cn('flex items-center gap-2', now && 'text-white')} aria-current={now ? 'step' : undefined}>
                {badge}
                {name}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
