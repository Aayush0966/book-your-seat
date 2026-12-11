'use client';

import Image from 'next/image';
import { useEffect } from 'react';
import type { MovieWithShows } from '@/types/movie';
import BookingHall from '../Booking/BookingHall';
import Payment from '../Booking/Payment';
import DateSelection from '../Booking/DateSelection';
import { BookingProvider, useBooking } from '@/context/bookingContext';
import { runsOnDay, showTimeOnDay, startOfShowDay } from '@/lib/showSchedule';
import { screenPrices } from '@/lib/seating';

function BookingFlow({ movie, initialShowId, initialDay }: { movie: MovieWithShows; initialShowId?: number; initialDay?: number }) {
  const { step, setStep, setSelectedDate, setSelectedShow } = useBooking();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (!initialShowId || initialDay === undefined || initialDay !== startOfShowDay(initialDay) || movie.status !== 'ACTIVE') return;
    const show = movie.shows.find((item) => item.id === initialShowId);
    if (!show?.screen || !screenPrices(show.pricing, show.screenId) || !runsOnDay(show, initialDay)) return;
    const showTime = showTimeOnDay(show.showTime, initialDay);
    if (showTime <= Date.now() / 1000) return;
    setSelectedDate(new Date(initialDay * 1000));
    setSelectedShow({ ...show, showTime });
    setStep('SeatBook');
  }, [initialDay, initialShowId, movie, setSelectedDate, setSelectedShow, setStep]);

  return (
    <main className="relative isolate min-h-[70vh] overflow-hidden bg-canvas">
      {step === 'DateBook' && movie.backdropUrl && (
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[470px] opacity-30">
          <Image src={movie.backdropUrl} alt="" fill sizes="100vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/75 to-canvas/35" />
        </div>
      )}
      <div key={step} className="cinema-enter">
        {step === 'DateBook' && <DateSelection movie={movie} />}
        {step === 'SeatBook' && <BookingHall movie={movie} />}
        {step === 'Payment' && <Payment movie={movie} />}
      </div>
    </main>
  );
}

export default function BookingWrapper(props: { movie: MovieWithShows; initialShowId?: number; initialDay?: number }) {
  return <BookingProvider key={props.movie.id}><BookingFlow {...props} /></BookingProvider>;
}
