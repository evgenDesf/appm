import './globals.css';
import type { ReactNode } from 'react';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <div className="container py-4">
          <header className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-semibold">Desert-Fantasy</h1>
            <nav className="flex gap-2">
              <a className="btn" href="/">Витрина</a>
              <a className="btn" href="/cart">Корзина</a>
              <a className="btn" href="/account">Личный кабинет</a>
            </nav>
          </header>
          {children}
          <footer className="mt-16 text-sm text-white/60">© 2025 Desert-Fantasy</footer>
        </div>
      </body>
    </html>
  );
}
