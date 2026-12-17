import { Clapperboard, LayoutGrid, QrCode } from 'lucide-react';

interface HowItWorksProps {
  moviesShowing: number;
  showsToday: number;
  screens: number;
}

const STEPS = [
  { icon: Clapperboard, title: 'Pick a film and showtime', body: 'Standard, 3D or IMAX: each format plays in its own hall.' },
  { icon: LayoutGrid, title: 'Choose your seats', body: 'Live seat map, with the view from any seat in 3D.' },
  { icon: QrCode, title: 'Pay and get your ticket', body: 'eSewa or Khalti, then a QR ticket you can download.' },
];

/** The three steps of a booking, with a few live numbers from the catalogue. */
export default function HowItWorks({ moviesShowing, showsToday, screens }: HowItWorksProps) {
  const stats = [
    { value: moviesShowing, label: moviesShowing === 1 ? 'film showing' : 'films showing' },
    { value: showsToday, label: showsToday === 1 ? 'show left today' : 'shows left today' },
    { value: screens, label: screens === 1 ? 'hall' : 'halls: Standard, 3D, IMAX' },
  ];
  return (
    <div className="container mx-auto px-4 md:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
        <ol className="grid gap-6 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="relative">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/5 ring-1 ring-white/10">
                  <Icon className="h-5 w-5 text-primary" />
                </span>
                <span className="text-sm font-semibold text-white/40">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold text-white">{title}</h3>
              <p className="mt-1 text-sm text-white/60">{body}</p>
            </li>
          ))}
        </ol>
        <dl className="grid grid-cols-3 gap-4 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 lg:w-[380px]">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-3xl font-black tabular-nums text-white">{s.value}</dd>
              <dd className="mt-1 text-xs leading-snug text-white/55">{s.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
