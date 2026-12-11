import Link from 'next/link';
import { Ticket } from 'lucide-react';

export default function Brand() {
  return (
    <Link href="/home" className="inline-flex w-fit items-center gap-2 text-base sm:gap-2.5 sm:text-lg font-bold tracking-tight text-ink">
      <span className="grid size-8 -rotate-6 sm:size-9 place-items-center rounded-lg bg-primary text-black">
        <Ticket size={20} aria-hidden="true" />
      </span>
      BookYourSeat
    </Link>
  );
}
