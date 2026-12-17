'use client'
import React, { useEffect } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { MovieWithShows } from '@/types/movie';
import BookingHall from '../Booking/BookingHall';
import Payment from '../Booking/Payment';
import DateSelection from '../Booking/DateSelection';
import { useBooking } from '@/context/bookingContext';

interface BookingWrapperProps {
  movie: MovieWithShows;
}

const BookingWrapper: React.FC<BookingWrapperProps> = ({ movie }) => {
  const { step, startBooking, ready } = useBooking();

  // Restore any saved selection for this film and open the step in the URL.
  useEffect(() => {
    startBooking(movie);
  }, [movie, startBooking]);

  // Each step starts at the top of the page.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0c0708] px-3 pb-12 pt-24 text-white sm:px-4 md:px-6 md:pt-28 lg:px-8">
      {/* The film's backdrop, fading into the page like the home hero. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[78vh] max-h-[760px]">
        {movie.backdropUrl && <Image src={movie.backdropUrl} alt="" fill priority sizes="100vw" className="object-cover object-[center_20%] opacity-55" />}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c0708]/60 via-[#0c0708]/75 to-[#0c0708]" />
      </div>
      {/* Wait for the saved selection to be restored before showing a step. */}
      {ready && (
        <motion.div key={step} className="relative" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          {step === 'DateBook' && <DateSelection movie={movie} />}
          {step === 'SeatBook' && <BookingHall movie={movie} />}
          {step === 'Payment' && <Payment movie={movie} />}
        </motion.div>
      )}
    </div>
  );
};

export default BookingWrapper;
