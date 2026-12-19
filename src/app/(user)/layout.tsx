
import type { Metadata } from 'next';
import '@/app/globals.css';
import Navigation from '@/components/Navigation';
import { TooltipProvider } from '@radix-ui/react-tooltip';
import Footer from '@/components/Footer';


// const roboto = Roboto({
//   variable: '--font-roboto',
//   weight: '500'
// });

export const metadata: Metadata = {
  title: 'Book Your Seat',
  description: 'Book your seat - Reserve your spot easily',
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // No SessionProvider here: the root layout already provides one, and a
  // second nested provider kept its own stale session state (nav stayed
  // "Sign in" after a soft-navigation login).
  return (
        <TooltipProvider>
        <Navigation />
        {children}
        <Footer />
        </TooltipProvider>
  );
}
