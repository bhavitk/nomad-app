import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

// FontAwesome configuration to prevent server/client hydration mismatch
import '@fortawesome/fontawesome-svg-core/styles.css';
import { config } from '@fortawesome/fontawesome-svg-core';
config.autoAddCss = false;

import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Providers from '@/components/Providers';
import { AuthProvider } from '@/context/AuthContext';

// CSS variable fonts — applied to <html> so vars are globally available
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jbmono',
});

export const metadata: Metadata = {
  title: 'Nomad Manager',
  description: 'Manage your Nomad jobs and observe Consul health beautifully.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased">
        <AuthProvider>
          <Providers>
            <Sidebar />
            <div className="pl-64 flex flex-col min-h-screen">
              <Header />
              <main className="flex-1 p-8">
                <div className="max-w-7xl mx-auto">
                  {children}
                </div>
              </main>
            </div>
          </Providers>
        </AuthProvider>
      </body>
    </html>
  );
}
