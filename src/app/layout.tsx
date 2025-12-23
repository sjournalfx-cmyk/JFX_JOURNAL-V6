
import type { Metadata } from 'next';
import { SupabaseProvider } from '@/lib/supabase/provider';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Inter } from 'next/font/google';
import { cn } from '@/lib/utils';
import ErrorBoundary from '@/components/ErrorBoundary';
import { PostHogProvider } from '@/lib/posthog';
import { Dialog } from '@/components/ui/dialog';

export const metadata: Metadata = {
  title: 'JournalFX 2.0',
  description: 'A smart Forex trading journal.',
};

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
      </head>
      <body
        className={cn(
          'antialiased bg-background font-sans',
          inter.variable
        )}
      >
        <Dialog>
          <ErrorBoundary>
            <SupabaseProvider>
              <PostHogProvider>
                <main>{children}</main>
              </PostHogProvider>
              <Toaster />
            </SupabaseProvider>
          </ErrorBoundary>
        </Dialog>
      </body>
    </html>
  );
}
