import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PosProvider } from '@/context/PosContext';
import { WelcomeSplash } from '@/components/WelcomeSplash';

export const metadata: Metadata = {
  title: 'Atomic Burgers — Mobile POS',
  description: 'Minimal dark-mode mobile POS & food ordering experience for Atomic Burgers.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#111113',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh antialiased bg-[#09090B] text-[#F6F4EF] flex justify-center">
        <PosProvider>
          <div className="w-full max-w-[430px] min-h-dvh bg-[#111113] border-x border-[#222228] flex flex-col relative shadow-2xl">
            <WelcomeSplash />
            {children}
          </div>
        </PosProvider>
      </body>
    </html>
  );
}
