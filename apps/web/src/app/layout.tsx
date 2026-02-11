import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Healthcare - Gestão de Pacientes',
  description: 'CRUD de pacientes e consultas',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">
        <nav className="border-b bg-white shadow-sm">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-6">
            <Link href="/" className="text-xl font-semibold text-primary-600">
              Healthcare
            </Link>
            <Link href="/patients" className="text-slate-600 hover:text-slate-900">
              Pacientes
            </Link>
          </div>
        </nav>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
