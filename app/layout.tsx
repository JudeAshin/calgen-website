import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { PublicChrome } from './public-chrome';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://caligen.tech'),
  title: {
    default: 'Calgen — Talk to Real People, Any Time',
    template: '%s | Calgen',
  },
  description:
    'Calgen is a live social calling platform. Have real voice conversations with verified hosts, paying per minute with a coin wallet. Browse online hosts, buy coins, and start talking.',
  keywords: ['social calling', 'voice calls', 'verified hosts', 'coin wallet', 'Calgen'],
  openGraph: {
    type: 'website',
    title: 'Calgen — Talk to Real People, Any Time',
    description:
      'A live social calling platform where you can have real voice conversations with verified hosts, paying per minute using a coin wallet.',
    siteName: 'Calgen',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Calgen' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Calgen — Talk to Real People, Any Time',
    description:
      'A live social calling platform where you can have real voice conversations with verified hosts, paying per minute using a coin wallet.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground">
        <PublicChrome>{children}</PublicChrome>
      </body>
    </html>
  );
}