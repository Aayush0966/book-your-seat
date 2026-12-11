import type { Metadata } from 'next';
import '@/app/globals.css';
import { Toaster } from 'react-hot-toast';

// const roboto = Roboto({
//   variable: '--font-roboto',
//   weight: '500'
// });

export const metadata: Metadata = {
  title: 'Sign in | BookYourSeat',
  description: 'Sign in or try a demo cinema booking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      {children}
    </>
  );
}
