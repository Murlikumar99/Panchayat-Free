import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Prime Video: Panchayat - Season 5',
  description:
    'Facing a hostile work environment under the new leadership, Abhishek prepares to move on with his MBA plans, but first he must tie up loose ends in Phulera.',
  openGraph: {
    title: 'Watch Panchayat Season 5 — Prime Video',
    description:
      'Facing a hostile work environment under the new leadership, Abhishek prepares to move on with his MBA plans, but first he must tie up loose ends in Phulera.',
    type: 'video.tv_show',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Prime Video: Panchayat - Season 5',
    description:
      'Facing a hostile work environment under the new leadership, Abhishek prepares to move on with his MBA plans, but first he must tie up loose ends in Phulera.',
  },
};

export const viewport: Viewport = {
  themeColor: '#00050d',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#00050d] font-sans text-[#f2f5f9] antialiased selection:bg-[#1a98ff]/30 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
