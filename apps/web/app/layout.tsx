import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Link from 'next/link';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Segment Context Service',
  description: 'Real-time user event tracking and AI persona generation',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <nav className="border-b bg-background sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">

            
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground text-xs font-bold">S</span>
              </div>
              <span className="font-semibold text-base hidden sm:block">
                SegmentContext
              </span>
              <span className="font-semibold text-base sm:hidden">SC</span>
            </Link>

            
            <div className="flex items-center gap-1">
              <Link
                href="/dashboard"
                className="px-3 py-1.5 rounded-md text-sm font-medium
                           text-muted-foreground hover:text-foreground
                           hover:bg-muted transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/personas"
                className="px-3 py-1.5 rounded-md text-sm font-medium
                           text-muted-foreground hover:text-foreground
                           hover:bg-muted transition-colors"
              >
                Personas
              </Link>
            </div>

          </div>
        </nav>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
      </body>
    </html>
  );
}