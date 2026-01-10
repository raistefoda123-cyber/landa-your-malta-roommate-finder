import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { BetaBanner } from './BetaBanner';
import { Footer } from './Footer';

interface LayoutProps {
  children: ReactNode;
  showFooter?: boolean;
}

export function Layout({ children, showFooter = true }: LayoutProps) {
  const location = useLocation();
  const isMessagesRoute =
    location.pathname === '/messages' || location.pathname.startsWith('/messages/');
  // Hide footer on chat routes to keep the composer visible.
  const shouldShowFooter = showFooter && !isMessagesRoute;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <Header />
      <BetaBanner />
      <main className="flex-1 min-h-0">
        {children}
      </main>
      {shouldShowFooter && <Footer />}
    </div>
  );
}
