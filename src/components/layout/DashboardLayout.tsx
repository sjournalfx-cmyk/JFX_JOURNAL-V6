
'use client';

import React, { useMemo, useEffect, useState, useRef } from 'react';
import Header from '@/components/layout/header';
import { useRouter, usePathname } from 'next/navigation';
import { ReloadIcon } from '@radix-ui/react-icons';
import { UserProfile, Trade, AccountEvent, AppNotification } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { InitialSetup } from '@/components/initial-setup';
import { logout } from '@/lib/firebase/auth-service';
import { auth } from '@/lib/firebase/config';
import { addInitialAccountEvent } from '@/lib/firebase/firestore-service';
import { getUserProfileDocRef, getUserTradesQuery, updateUserProfile } from '@/lib/firebase/trading-service';
import { getUserNotificationsQuery } from '@/lib/firebase/notification-service';
import { useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase/provider';
import ExpandableSidebar from '@/components/layout/expandable-sidebar';
import { cn } from '@/lib/utils';
import { ThemeType } from '@/components/ThemeSelector';
// Removed Firestore import - now using localStorage
import TutorialModal from '@/components/TutorialModal';
import { tutorials, Tutorial } from '@/lib/tutorials';
import Dock from './Dock';
import { useIsMobile } from '@/hooks/use-mobile';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

function FullScreenLoader() {
  return (
    <div className="fixed inset-0 bg-background z-50 flex items-center justify-center">
      <ReloadIcon className="h-12 w-12 animate-spin text-primary" />
    </div>
  );
}

function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { user, isLoading: userLoading } = useFirebase();

  const [showInitialSetup, setShowInitialSetup] = useState(false);
  const [isSubmittingSetup, setIsSubmittingSetup] = useState(false);
  const [theme, setTheme] = useState<ThemeType>('light');
  const isMobile = useIsMobile();
  const setupJustCompletedRef = useRef(false);
  
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      return JSON.parse(localStorage.getItem('sidebar-expanded') || 'true');
    } catch { return true; }
  });

  const [activeTutorial, setActiveTutorial] = useState<Tutorial | null>(null);

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', JSON.stringify(isSidebarExpanded));
  }, [isSidebarExpanded]);

  useEffect(() => {
    if (!userLoading && !user) router.push('/auth');
  }, [user, userLoading, router]);

  const profileDocRef = useMemoFirebase(() => user && firestore ? getUserProfileDocRef(firestore, user.uid) : null, [firestore, user]);
  const { data: profile, isLoading: profileLoading } = useDoc<UserProfile>(profileDocRef);

  const tradesQuery = useMemoFirebase(() => user && firestore ? getUserTradesQuery(firestore, user.uid) : null, [firestore, user]);
  const { data: trades, isLoading: tradesLoading } = useCollection<Trade>(tradesQuery);

  const notificationsQuery = useMemoFirebase(() => user ? getUserNotificationsQuery(null, user.uid) : null, [user]);
  const { data: notifications } = useCollection<AppNotification>(notificationsQuery);

  const unreadCount = useMemo(() => notifications?.filter(n => !n.read).length || 0, [notifications]);

  useEffect(() => {
    // Don't reopen setup if we just completed it (wait for profile to update)
    if (setupJustCompletedRef.current) {
      // If profile has been updated with currency, reset the flag
      if (profile?.currency) {
        setupJustCompletedRef.current = false;
        setShowInitialSetup(false);
      }
      return;
    }
    
    if (profile !== undefined && !profile?.currency) {
      setShowInitialSetup(true);
    } else {
      setShowInitialSetup(false);
    }
  }, [profile]);


  const { balance, currency, defaultSymbol } = useMemo(() => {
    const totalPnl = trades?.reduce((sum, trade) => sum + (trade.pnl || 0), 0) || 0;
    return {
        balance: (profile?.accountBalance || 0) + totalPnl,
        currency: profile?.currency || 'USD',
        defaultSymbol: profile?.defaultSymbol || '$',
    };
  }, [trades, profile]);

  const handleInitialSetupComplete = async (newBalance: number, newCurrency: string, newCountry: string, newFullName: string) => {
    if (!user) return;
    setIsSubmittingSetup(true);
    try {
        await addInitialAccountEvent(null, user.uid, newBalance, newCurrency, newCountry, newFullName);
        toast({ title: 'Success', description: 'Your account has been set up!' });
        // Set flag to prevent useEffect from reopening setup dialog
        setupJustCompletedRef.current = true;
        setShowInitialSetup(false);
    } catch (error) {
        console.error("Error completing initial setup:", error);
        toast({ title: 'Error', description: 'Could not set up your account.', variant: 'destructive' });
        // Reset flag on error so setup can be reopened if needed
        setupJustCompletedRef.current = false;
    } finally {
        setIsSubmittingSetup(false);
    }
  };

  const handleInitialSetupSkip = () => {
    // Set flag to prevent useEffect from reopening setup dialog
    setupJustCompletedRef.current = true;
    setShowInitialSetup(false);
  };
  
  const handleLogout = async () => {
    if (!auth) {
      console.error("Firebase Auth is not initialized.");
      toast({ title: 'Error', description: 'Could not log out. Firebase Auth not initialized.', variant: 'destructive' });
      return;
    }
    await logout(auth);
    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
  };

  const applyTheme = (newTheme: ThemeType) => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light', 'theme-solar-flare', 'theme-ocean-deep', 'theme-high-contrast');

    if (newTheme === 'dark') {
      root.classList.add('dark');
    } else if (newTheme === 'solar-flare') {
      root.classList.add('theme-solar-flare');
    } else if (newTheme === 'ocean-deep') {
      root.classList.add('theme-ocean-deep');
    } else if (newTheme === 'high-contrast') {
      root.classList.add('theme-high-contrast');
    } else {
      root.classList.add('light');
    }
  };

  useEffect(() => {
    const savedTheme = profile?.preferences?.theme as ThemeType || 'light';
    setTheme(savedTheme);
    applyTheme(savedTheme);
  }, [profile]);

  const handleThemeChange = async (newTheme: ThemeType) => {
    if (!user) return;

    setTheme(newTheme);
    applyTheme(newTheme);

    try {
      await updateUserProfile(null, user.uid, {
        preferences: {
          ...(profile?.preferences ?? {
            tradeAlerts: false,
            weeklySummary: false,
            aiInsights: false,
            darkMode: false,
          }),
          theme: newTheme,
        },
      });
      
      // Reload page on theme change except for charts page
      if (!pathname.includes('/charts')) {
        router.refresh();
      }
    } catch (error) {
      console.error('Error updating theme preference:', error);
      toast({
        title: 'Error',
        description: 'Failed to save theme preference.',
        variant: 'destructive',
      });
    }
  };

  const handleShowTutorial = () => {
    const pageKey = pathname.substring(1).split('/')[0] || 'dashboard';
    const tutorial = tutorials[pageKey];
    if (tutorial) {
        setActiveTutorial(tutorial);
    } else {
        toast({ title: "No tutorial available for this page.", variant: "default" });
    }
  };
  
  const handleTutorialComplete = (tutorialId: string) => {
    const completedTutorials = JSON.parse(localStorage.getItem('completedTutorials') || '[]');
    if (!completedTutorials.includes(tutorialId)) {
        localStorage.setItem('completedTutorials', JSON.stringify([...completedTutorials, tutorialId]));
    }
  };

  if (userLoading || profileLoading || tradesLoading) {
    return <FullScreenLoader />;
  }

  if (!user) return null;
  
  return (
    <div className={cn('flex min-h-screen bg-background text-foreground', showInitialSetup && 'overflow-hidden')}>
      {showInitialSetup &&
        <InitialSetup
          onComplete={handleInitialSetupComplete}
          onSkip={handleInitialSetupSkip}
          isSubmitting={isSubmittingSetup}
        />
      }
      {!isMobile && (
        <ExpandableSidebar
          isExpanded={isSidebarExpanded}
          setIsExpanded={setIsSidebarExpanded}
          pathname={pathname}
        />
      )}
      <div className={cn('flex-1 flex flex-col transition-all duration-300 ease-out', !isMobile && (isSidebarExpanded ? 'lg:ml-64' : 'lg:ml-20'))}>
        <Header
            user={user}
            profile={profile}
            pathname={pathname}
            theme={theme}
            onThemeChange={handleThemeChange}
            balance={balance}
            currency={currency}
            unreadNotifications={unreadCount}
            onShowTutorial={handleShowTutorial}
            notifications={notifications || []}
            handleLogout={handleLogout}
        />
        <main key={pathname} className={cn('flex-1 p-4 sm:p-6 lg:p-10 animate-fade-in', showInitialSetup && 'blur-sm', 'pb-24 sm:pb-6')}>
          {children}
        </main>
      </div>
      {isMobile && <Dock />}
      {activeTutorial && (
        <TutorialModal
          isOpen={!!activeTutorial}
          onClose={() => setActiveTutorial(null)}
          tutorial={activeTutorial}
          onComplete={handleTutorialComplete}
        />
      )}
    </div>
  );
}

export default React.memo(DashboardLayout);
