import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { NextAuthProvider } from '@/components/providers/NextAuthProvider';
import { AuthProvider } from '@/context/AuthContext';
import { MarketplaceProvider } from '@/context/MarketplaceContext';
import { AuthModal } from '@/components/common/AuthModal';
import { ToastContainer } from '@/components/common/ToastContainer';
import { TawkToWidget } from '@/components/common/TawkToWidget';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
  adjustFontFallback: false,
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'sans-serif'],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: 'HotelStay — Exceptional Luxury Stays & Multi-Tenant Hospitality',
  description: 'Curated international collection of verified luxury boutique hotels, private cliffside villas, and heritage estates.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} h-full`}>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-[#FAF8F5] text-[#141413] antialiased selection:bg-[#C5A880]/30">
        <NextAuthProvider>
          <AuthProvider>
            <MarketplaceProvider>
              {children}
              <AuthModal />
              <ToastContainer />
              <TawkToWidget />
            </MarketplaceProvider>
          </AuthProvider>
        </NextAuthProvider>
      </body>
    </html>
  );
}
