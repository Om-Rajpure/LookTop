import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Manrope, Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';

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
    'Discover curated premium watches, sunglasses, bags & purses, heavyweight hoodies, leather belts, and insulated bottles. India-wide delivery with cash on delivery and easy 7-day returns.',
  keywords: [
    'LookTop',
    'luxury fashion India',
    'watches',
    'sunglasses',
    'bags & purses',
    'hoodies',
    'leather belts',
    'bottles',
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

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'G-8ZVD4S9MVT';
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-K39VL64C';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen flex flex-col bg-black text-white selection:bg-looktop-orange selection:text-white">
        <Script
          id="gtm-loader"
          src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
          strategy="beforeInteractive"
        />
        <Script
          id="ga4-loader"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="beforeInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
        <WishlistProvider>
          <CartProvider>
            <Header />
            <main className="flex-1 pb-20 md:pb-0">{children}</main>
            <Footer />
            <MobileBottomNav />
          </CartProvider>
        </WishlistProvider>
      </body>
    </html>
  );
}
