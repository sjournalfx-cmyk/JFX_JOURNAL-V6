
'use client';

import React from 'react';
import Breadcrumbs from '@/components/layout/breadcrumbs';

export default function WelcomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="p-6 border-b flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">
          Journal<span className="text-primary">FX</span>
        </h1>
      </header>
      <div className="px-6 sm:px-8 lg:px-10 py-4 border-b">
        <Breadcrumbs />
      </div>
      <main className="flex-1 flex items-center justify-center p-4">
        {children}
      </main>
    </div>
  );
}
