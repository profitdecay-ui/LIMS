
import React, { useState, useCallback } from 'react';
import Topbar from './topbar';
import Sidebar from './Sidebar';
import { cn } from '@/lib/utils';

interface MainLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export function MainLayout({ children, title }: MainLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  
  const handleMenuToggle = useCallback(() => {
    setMenuOpen(prev => !prev);
  }, []);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Show sidebar always on desktop, and when menuOpen is true on mobile */}
      <div className={`${menuOpen ? 'block fixed md:relative z-50' : 'hidden'} md:block`}>
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar onMenuToggle={handleMenuToggle} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
          {title && <h1 className="text-2xl font-bold mb-6">{title}</h1>}
          {children}
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
