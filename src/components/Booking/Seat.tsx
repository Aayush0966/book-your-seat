import { Check, X } from 'lucide-react';
import type { SeatType } from '@/types/movie';

export const seatColors = {
  silver: 'border-[#777573] bg-[#2e2d2b] text-[#dedbd8]',
  gold: 'border-[#926b42] bg-[#3c2e21] text-[#f1c291]',
  platinum: 'border-[#787592] bg-[#302d40] text-[#d8d2ee]',
  selected: 'border-primary bg-primary text-black',
  unavailable: 'border-line bg-canvas text-muted/50',
};

export default function Seat({ seat, category, booked, selected, onSelect }: {
  seat: string;
  category: SeatType;
  booked: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const label = seat.split('/')[1];
  return (
    <button
      type="button"
      disabled={booked}
      aria-pressed={selected}
      aria-label={`Seat ${label}, ${category}${booked ? ', unavailable' : ''}`}
      title={`Seat ${label} · ${category}`}
      onClick={onSelect}
      className={`grid h-8 w-full place-items-center rounded-t-lg rounded-b-md border border-b-[3px] text-[10px] font-bold transition-colors enabled:hover:border-primary sm:h-10 sm:text-xs ${seatColors[booked ? 'unavailable' : selected ? 'selected' : category]}`}
    >
      {booked ? <X size={13} /> : selected ? <Check size={15} /> : label.split('-')[1]}
    </button>
  );
}
