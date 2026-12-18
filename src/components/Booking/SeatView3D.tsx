'use client';

import { useEffect, useRef, useState } from 'react';
import type { Hall, HallSeat } from '@/lib/hallGeometry';
import type { Pricing } from '@/types/movie';
import { createTheatre, type CameraMode, type Theatre } from '@/lib/theatreScene';

interface SeatView3DProps {
  hall: Hall;
  eye: HallSeat;
  mode: CameraMode;
  selected: Set<string>;
  booked: Set<string>;
  artUrl?: string;
  title: string;
  prices: Pricing | null;
  reducedMotion: boolean;
  lookToken: number;
  onPick: (seat: HallSeat) => void;
}

/** WebGL view of the hall. Loaded on demand so three.js stays out of the main bundle. */
export default function SeatView3D({ hall, eye, mode, selected, booked, artUrl, title, prices, reducedMotion, lookToken, onPick }: SeatView3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theatre = useRef<Theatre | null>(null);
  const pick = useRef(onPick);
  const motion = useRef(reducedMotion);
  const [tip, setTip] = useState<{ seat: HallSeat; x: number; y: number } | null>(null);
  const [failed, setFailed] = useState(false);

  // Keep the latest callbacks/flags for the theatre's event handlers.
  // Declared first so it runs before the effects below in the same commit.
  useEffect(() => {
    pick.current = onPick;
    motion.current = reducedMotion;
  });

  useEffect(() => {
    const canvas = canvasRef.current!;
    let t: Theatre;
    try {
      t = createTheatre(canvas, hall, {
        onPick: (seat) => pick.current(seat),
        onHover: (seat, x, y) => {
          const box = canvas.getBoundingClientRect();
          setTip(seat ? { seat, x: x - box.left, y: y - box.top } : null);
        },
      });
    } catch {
      // WebGL availability is only known once the scene is created after
      // mount, so this state genuinely comes from an external system.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    theatre.current = t;
    const observer = new ResizeObserver(() => t.resize());
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      t.dispose();
      theatre.current = null;
    };
  }, [hall]);

  useEffect(() => theatre.current?.setArt(artUrl, title), [artUrl, title, hall]);
  useEffect(() => theatre.current?.setSeats(selected, booked), [selected, booked, hall]);
  useEffect(() => theatre.current?.show(mode, eye, !motion.current), [mode, eye, hall]);
  useEffect(() => theatre.current?.resetLook(), [lookToken]);

  if (failed) {
    return (
      <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/60">
        3D view needs WebGL, which this browser has turned off. The seat map still works.
      </div>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
        aria-label={mode === 'seat' ? `View of the screen from seat ${eye.label}. Drag to look around.` : 'Overview of the hall. Click a seat to sit there.'}
      />
      {tip && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-lg bg-[#f9f6f7] px-2.5 py-1.5 text-xs font-semibold text-[#131217] shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          {tip.seat.label}
          {booked.has(tip.seat.id) ? ' · Taken' : ` · ${tip.seat.view.score} view${prices ? ` · Rs. ${prices[tip.seat.tier]}` : ''}`}
        </div>
      )}
    </>
  );
}
