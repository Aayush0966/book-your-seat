import type { Metadata } from 'next';
import '@/app/globals.css';
import { SessionProvider } from 'next-auth/react';
import { Toaster } from 'react-hot-toast';
import { Analytics } from "@vercel/analytics/react"
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: 'Book Your Seat',
  description: 'Book your seat - Reserve your spot easily',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <link rel="manifest" href="/manifest.json" />
      <meta name="theme-color" content="#11100e" />
      <body
        className="antialiased"
        suppressHydrationWarning
      >
        <SessionProvider>
        <Toaster position="top-right" toastOptions={{ style: { background: "#25201c", color: "#f6f1eb" } }} />
        <Analytics />
        <ServiceWorkerRegistration />
        {children}
        </SessionProvider>
      </body>
    </html>
  );
}
