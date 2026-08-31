import Link from 'next/link';
import { redirect } from 'next/navigation';

import { LogoutButton } from '@/components/layout/LogoutButton';
import { getSession } from '@/lib/auth/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <nav className="flex items-center gap-5">
          <Link href="/dashboard" className="text-sm font-semibold tracking-tight">
            BotForge
          </Link>
          <Link href="/dashboard" className="text-sm text-muted hover:text-foreground">
            Bots
          </Link>
          <Link href="/catalog" className="text-sm text-muted hover:text-foreground">
            Catalog
          </Link>
        </nav>
        <div className="flex items-center gap-4 text-sm text-muted">
          <span>{session.email}</span>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
