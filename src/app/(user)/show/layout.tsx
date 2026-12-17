
import type { Metadata } from 'next';
import '@/app/globals.css';
import { BookingProvider } from '@/context/bookingContext';


// const roboto = Roboto({
//   variable: '--font-roboto',
//   weight: '500'
// });

export const metadata: Metadata = {
  title: 'Book tickets - Book Your Seat',
  description: 'Pick a showtime, choose your seats and pay.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
        <BookingProvider>
          <div className="min-h-screen bg-[#0c0708]">{children}</div>
        </BookingProvider>
  );
}
