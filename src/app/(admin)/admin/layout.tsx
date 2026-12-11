
import type { Metadata } from 'next';
import '@/app/globals.css';


// const roboto = Roboto({
//   variable: '--font-roboto',
//   weight: '500'
// });

export const metadata: Metadata = {
  title: 'Admin',
  description: 'Admin',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
        <div className="dark min-h-screen bg-canvas text-ink">{children}</div>

  );
}
