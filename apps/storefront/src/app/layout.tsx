import type { Metadata, Viewport } from 'next';
import { Manrope, Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { CartProvider } from '@/context/CartContext';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#171717',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'LookTop | Everyday Luxury Essentials & Curated Lifestyle',
  description:
    'Discover curated premium watches, sunglasses, leather belts, structured purses, heavyweight hoodies, and sports shoes. India-wide delivery with cash on delivery and easy 7-day returns.',
  keywords: [
    'LookTop',
    'luxury fashion India',
    'watches',
    'sunglasses',
    'leather belts',
    'handbags',
    'hoodies',
    'sports shoes',
  ],
  metadataBase: new URL('https://looktop.in'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'LookTop | Everyday Luxury Essentials',
    description: 'Refined lifestyle essentials for everyday elegance.',
    url: 'https://looktop.in',
    siteName: 'LookTop',
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LookTop | Everyday Luxury Essentials',
    description: 'Refined lifestyle essentials for everyday elegance.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen flex flex-col bg-looktop-ivory text-looktop-black selection:bg-looktop-champagne selection:text-looktop-black">
        <CartProvider>
          <Header />
          <main className="flex-1 pb-20 md:pb-0">{children}</main>
          <Footer />
          <MobileBottomNav />
        </CartProvider>
      </body>
    </html>
  );
}
