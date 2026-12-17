'use client';

import { KeyboardEvent, memo } from 'react';
import { cn } from '@/lib/utils';
import { AISLES_AFTER, SEATS_PER_ROW, type Hall, type HallSeat } from '@/lib/hallGeometry';
import type { Pricing } from '@/types/movie';

export const TIER_COLOR: Record<HallSeat['tier'], string> = {
  gold: '#e7b56f',
  platinum: '#94affb',
  silver: '#b9bacb',
};
export const TIER_NAME: Record<HallSeat['tier'], string> = { gold: 'Gold', platinum: 'Platinum', silver: 'Silver' };

/** Red → amber → green for a 0–100 view score. */
export const scoreColor = (score: number) => `hsl(${Math.round(Math.max(0, score - 20) * 1.6)} 78% ${score > 60 ? 62 : 58}%)`;

interface SeatMapProps {
  hall: Hall;
  selected: Set<string>;
  booked: Set<string>;
  eyeId: string;
  prices: Pricing | null;
  artUrl?: string;
  heat: boolean;
  onToggle: (seat: HallSeat) => void;
}

function SeatMap({ hall, selected, booked, eyeId, prices, artUrl, heat, onToggle }: SeatMapProps) {
  // Arrow keys move between free seats, like a spreadsheet.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    const move = moves[e.key];
    const from = (e.target as HTMLElement).dataset.seat?.split('-').map(Number);
    if (!move || !from) return;
    e.preventDefault();
    let [r, c] = from;
    for (;;) {
      r += move[0];
      c += move[1];
      if (r < 0 || r >= hall.rows || c < 0 || c >= SEATS_PER_ROW) return;
      const el = e.currentTarget.querySelector<HTMLButtonElement>(`[data-seat="${r}-${c}"]`);
      if (el && !el.disabled) return el.focus();
    }
  };

  return (
    <div
      className="flex w-full flex-col items-center overflow-x-hidden px-2 pb-6 pt-5 [container-type:inline-size] sm:px-6 lg:h-full lg:overflow-y-auto"
      // Seat size follows the width, and on desktop also the stage height, so every row fits.
      style={{ ['--seat' as string]: `min(6.2cqw, 40px, calc((100cqh - 150px) / ${hall.rows * 1.24}))` }}
    >
      {/* The screen, showing the film's own artwork. */}
      <div className="relative mb-2 w-[78%] max-w-[620px] [perspective:520px]">
        <div
          className="h-[clamp(26px,7cqw,58px)] w-full rounded-[3px] bg-[#3a2c30] bg-cover bg-center shadow-[0_0_60px_#ff7a4a40] [transform:rotateX(-32deg)]"
          style={artUrl ? { backgroundImage: `url(${artUrl.replace('/t/p/original/', '/t/p/w780/')})` } : undefined}
        />
        <div className="pointer-events-none absolute inset-x-[-12%] top-full h-24 bg-gradient-to-b from-[#ffae6918] to-transparent [clip-path:polygon(12%_0,88%_0,100%_100%,0_100%)]" />
      </div>
      <p className="mb-[clamp(14px,4cqw,30px)] text-[10px] font-medium tracking-[0.5em] text-[#e7cdc2]/80">SCREEN</p>

      <div role="grid" aria-label="Seats, screen at the top" className="flex flex-col gap-[calc(var(--seat)*0.22)]" onKeyDown={onKeyDown}>
        {Array.from({ length: hall.rows }, (_, r) => {
          const row = hall.seats.slice(r * SEATS_PER_ROW, (r + 1) * SEATS_PER_ROW);
          const letter = row[0].rowLetter;
          return (
            <div role="row" key={letter} className="flex items-start gap-[calc(var(--seat)*0.14)]">
              <span className="w-[calc(var(--seat)*0.8)] text-center text-[clamp(9px,calc(var(--seat)*0.32),12px)] font-medium leading-[var(--seat)] text-[#aaa6b4]">{letter}</span>
              {row.map((seat) => {
                const isBooked = booked.has(seat.id);
                const isSelected = selected.has(seat.id);
                const aisle = AISLES_AFTER.includes(seat.col);
                const fill = isBooked ? '#2c2b33' : isSelected ? '#ff4057' : heat ? scoreColor(seat.view.score) : TIER_COLOR[seat.tier];
                return (
                  <div key={seat.id} role="gridcell" className={cn('group relative', aisle && 'mr-[calc(var(--seat)*0.72)]')}>
                    <button
                      type="button"
                      data-seat={`${seat.row}-${seat.col}`}
                      disabled={isBooked}
                      onClick={() => onToggle(seat)}
                      aria-pressed={isSelected}
                      aria-label={`${seat.label}, ${TIER_NAME[seat.tier]}${isBooked ? ', taken' : `${prices ? `, Rs. ${prices[seat.tier]}` : ''}, view ${seat.view.score} of 100, ${seat.view.verdict}`}`}
                      // Rows bow towards the screen, the same curve the 3D hall uses.
                      style={{ background: fill, transform: `translateY(calc(${(seat.x * seat.x) / 30} * var(--seat)))` }}
                      className={cn(
                        'relative grid h-[var(--seat)] w-[var(--seat)] place-items-center rounded-b-[22%] rounded-t-[38%] text-[clamp(8px,calc(var(--seat)*0.3),12px)] font-semibold text-[#10101c] transition-[transform,filter,box-shadow] duration-200',
                        'shadow-[inset_0_1px_2px_#ffffff55,inset_0_-0.28em_0_#0005] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                        !isBooked && 'hover:brightness-110 active:scale-95',
                        isSelected && 'text-white shadow-[0_0_18px_#ff405780,inset_0_1px_2px_#ffffff55,inset_0_-0.28em_0_#0004]',
                        isBooked && 'cursor-not-allowed text-transparent',
                        seat.id === eyeId && !isSelected && 'outline outline-2 outline-offset-2 outline-white/70',
                      )}
                    >
                      {isBooked ? '' : isSelected ? seat.label : seat.col + 1}
                    </button>
                    {!isBooked && (
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#f9f6f7] px-2.5 py-1.5 text-center text-[11px] font-semibold leading-tight text-[#131217] shadow-lg group-hover:block group-has-[:focus-visible]:block">
                        {seat.label} · {TIER_NAME[seat.tier]}
                        {prices && ` · Rs. ${prices[seat.tier]}`}
                        <span className="block font-medium text-[#5d5a66]">
                          {seat.view.verdict} · {seat.view.score}/100
                        </span>
                      </span>
                    )}
                  </div>
                );
              })}
              <span className="w-[calc(var(--seat)*0.8)] text-center text-[clamp(9px,calc(var(--seat)*0.32),12px)] font-medium leading-[var(--seat)] text-[#aaa6b4]">{letter}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default memo(SeatMap);
