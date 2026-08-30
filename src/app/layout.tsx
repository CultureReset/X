import type { Metadata } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'BotForge',
  description: 'Build and run your own autonomous AI bots.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
