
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
  return (
        <TooltipProvider>
        <div className="flex min-h-screen flex-col">
          <Navigation />
          <div className="flex-1">{children}</div>
          <Footer />
        </div>
        </TooltipProvider>
  );
}
