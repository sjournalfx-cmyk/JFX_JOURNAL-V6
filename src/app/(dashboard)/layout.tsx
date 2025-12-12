
'use client';

import React, { useMemo, useEffect, useState, useRef, Suspense } from 'react';
import Header from '@/components/layout/header';
import { useRouter, usePathname } from 'next/navigation';
import { ThemeType } from '@/lib/types';
import { updateUserProfile } from '@/lib/firebase/firestore-service';
import TutorialModal from '@/components/TutorialModal';
import { tutorials, Tutorial } from '@/lib/tutorials';
import Dock from '@/components/layout/Dock';
import { useIsMobile } from '@/hooks/use-mobile';
import { UserDataProvider, useUserDataStore } from '@/store/UserDataProvider';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase';
import { cn } from '@/lib/utils';
import ExpandableSidebar from '@/components/layout/expandable-sidebar';
import Spinner from '@/components/ui/spinner';
import { logout } from '@/lib/firebase/auth-service';
import ChartGrid from '@/components/ChartGrid'; // Re-import ChartGrid
import { InitialSetup } from '@/components/initial-setup';
import { addInitialAccountEvent } from '@/lib/firebase/firestore-service';

// --- Import all page components ---
import DashboardPage from './page';
import AnalyticsPage from './analytics/page';
import TradesPage from './trade-history/page';
import AiInsightsPage from './ai-insights/page';
import AnnotatePage from './annotate/page';
import CalculatorsPage from './calculators/page';
import CalendarPage from './calendar/page';
import DisciplinePage from './discipline/page';
import GoalsTargetsPage from './goals-targets/page';
import LogTradePage from './log-trade/page';
import NotesPage from './notes/page';
import TablesDiagramsPage from './tables-diagrams/page';
import ProfilePage from './profile/page'; // Import ProfilePage
import EaConnectPage from './ea-connect/page';

// --- Define View type and valid views ---
type View =
  | 'dashboard' | 'analytics' | 'trades' | 'charts' | 'ai-insights'
  | 'annotate' | 'calculators' | 'calendar' | 'discipline'
  | 'goals-targets' | 'log-trade' | 'notes' | 'tables-diagrams' | 'profile' | 'ea-connect' | string; // Add 'profile' and ea-connect

const validViews: View[] = [
  'dashboard', 'analytics', 'trades', 'charts', 'ai-insights',
  'annotate', 'calculators', 'calendar', 'discipline',
  'goals-targets', 'log-trade', 'notes', 'tables-diagrams', 'profile', 'ea-connect' // Add 'profile' and ea-connect
];

// --- Map URL segments to view names ---
const viewMap: Record<string, View> = {
  '/': 'dashboard',
  'trade-history': 'trades', // e.g. /trade-history -> trades
  'ai-insights': 'ai-insights',
  'analytics': 'analytics',
  'annotate': 'annotate',
  'calculators': 'calculators',
  'calendar': 'calendar',
  'charts': 'charts',
  'discipline': 'discipline',
  'goals-targets': 'goals-targets',
  'log-trade': 'log-trade',
  'notes': 'notes',
  'tables-diagrams': 'tables-diagrams',
  'profile': 'profile', // Add mapping for profile
  'ea-connect': 'ea-connect',
};

function getInitialView(pathname: string): View {
  if (pathname === '/') return 'dashboard';
  const segment = pathname.split('/')[1];
  return viewMap[segment] || 'dashboard';
}

interface DashboardLayoutProps {
  children: React.ReactNode;
}

function FullScreenLoader() {
  return (
    <div className="fixed inset-0 bg-background z-50 flex items-center justify-center">
      <Spinner />
    </div>
  );
}

function DashboardLayoutContent({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { user, isLoading: userLoading } = useFirebase();

  const [currentView, setCurrentView] = useState<View>(() => getInitialView(pathname));
  const [hasVisitedCharts, setHasVisitedCharts] = useState(false);
  const [isChartsEditorOpen, setIsChartsEditorOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showInitialSetup, setShowInitialSetup] = useState(false);
  const [isSubmittingSetup, setIsSubmittingSetup] = useState(false);
  const isNavigatingRef = React.useRef(false);
  const setupJustCompletedRef = useRef(false);

  const handleToggleFocusMode = () => setIsFocusMode(prev => !prev);

  // Sync view with pathname, but only when not actively navigating
  // This handles browser back/forward navigation and direct URL access
  useEffect(() => {
    if (!isNavigatingRef.current) {
      const view = getInitialView(pathname);
      setCurrentView(prevView => {
        // Only update if view actually changed to prevent unnecessary re-renders
        if (view !== prevView) {
          return view;
        }
        return prevView;
      });
      // Always track charts visit for state preservation (critical for draft saving)
      if (view === 'charts') {
        setHasVisitedCharts(true);
      }
    }
  }, [pathname]);

  const handleNavigate = async (view: View, path: string) => {
    // Prevent duplicate navigation
    if (isNavigatingRef.current || (currentView === view && pathname === path)) {
      return;
    }

    isNavigatingRef.current = true;

    // Update view immediately for instant UI feedback
    setCurrentView(view);

    // Track charts visit for state preservation (critical for draft saving)
    if (view === 'charts') {
      setHasVisitedCharts(true);
    }

    // Only push to router if the path is different
    if (pathname !== path) {
      try {
        await router.push(path);
        // Reset navigation flag after navigation completes
        setTimeout(() => {
          isNavigatingRef.current = false;
        }, 100);
      } catch (error) {
        console.error('Navigation error:', error);
        // Revert view on error
        const correctView = getInitialView(pathname);
        setCurrentView(correctView);
        isNavigatingRef.current = false;
      }
    } else {
      // Reset flag if path is the same
      isNavigatingRef.current = false;
    }
  };

  const [theme, setTheme] = useState<ThemeType>('light');
  const isMobile = useIsMobile();
  const { profile, notifications, trades, isLoading } = useUserDataStore();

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

  // Check if initial setup is needed
  useEffect(() => {
    // Don't reopen setup if we just completed it (wait for profile to update)
    if (setupJustCompletedRef.current) {
      // If profile has been updated with currency and balance, reset the flag
      if (profile?.currency && profile?.accountBalance !== undefined && profile?.accountBalance !== null) {
        setupJustCompletedRef.current = false;
        setShowInitialSetup(false);
      }
      return;
    }

    if (profile !== undefined && (!profile?.currency || profile?.accountBalance === undefined || profile?.accountBalance === null)) {
      setShowInitialSetup(true);
    } else {
      setShowInitialSetup(false);
    }
  }, [profile]);

  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  const { balance, currency } = useMemo(() => {
    const totalPnl = trades?.reduce((sum, trade) => sum + (trade.pnl || 0), 0) || 0;
    return {
      balance: (profile?.accountBalance || 0) + totalPnl,
      currency: profile?.currency || 'USD',
    };
  }, [trades, profile]);

  const applyTheme = (newTheme: ThemeType) => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light', 'theme-solar-flare', 'theme-ocean-deep', 'theme-high-contrast');
    if (newTheme === 'dark') root.classList.add('dark');
    else if (newTheme === 'solar-flare') root.classList.add('theme-solar-flare');
    else if (newTheme === 'ocean-deep') root.classList.add('theme-ocean-deep');
    else if (newTheme === 'high-contrast') root.classList.add('theme-high-contrast');
    else root.classList.add('light');
  };

  useEffect(() => {
    const savedTheme = profile?.preferences?.theme as ThemeType || 'light';
    setTheme(savedTheme);
    applyTheme(savedTheme);
    const savedFontSize = profile?.preferences?.fontSize;
    if (savedFontSize) document.documentElement.style.fontSize = `${savedFontSize}px`;
    else document.documentElement.style.fontSize = isMobile ? '12px' : '16px';
  }, [profile, isMobile]);

  const handleThemeChange = async (newTheme: ThemeType) => {
    if (!user || !profile) return;
    setTheme(newTheme);
    applyTheme(newTheme);
    try {
      await updateUserProfile(null, user.uid, {
        preferences: {
          ...(profile.preferences || {}),
          theme: newTheme,
        }
      });

      // Reload page on theme change except for charts page
      if (!pathname.includes('/charts')) {
        router.refresh();
      }
    } catch (error) {
      console.error('Error updating theme preference:', error);
      toast({ title: 'Error', description: 'Failed to save theme preference.', variant: 'destructive' });
    }
  };

  const handleShowTutorial = () => {
    const pageKey = pathname.substring(1).split('/')[0] || 'dashboard';
    const tutorial = tutorials[pageKey];
    if (tutorial) setActiveTutorial(tutorial);
    else toast({ title: "No tutorial available for this page.", variant: "default" });
  };

  const handleTutorialComplete = (tutorialId: string) => {
    const completedTutorials = JSON.parse(localStorage.getItem('completedTutorials') || '[]');
    if (!completedTutorials.includes(tutorialId)) {
      localStorage.setItem('completedTutorials', JSON.stringify([...completedTutorials, tutorialId]));
    }
  };

  const handleInitialSetupComplete = async (newBalance: number, newCurrency: string, newCountry: string, newFullName: string) => {
    if (!user) return;
    setIsSubmittingSetup(true);
    try {
      await addInitialAccountEvent(null, user.uid, newBalance, newCurrency, newCountry, newFullName);
      toast({ title: 'Success', description: 'Your account has been set up!' });
      // Set flag to prevent useEffect from reopening setup dialog
      setupJustCompletedRef.current = true;
      setShowInitialSetup(false);
    } catch (error: any) {
      console.error("Error completing initial setup:", error);
      const errorMessage = error?.message?.includes('offline')
        ? 'You appear to be offline. Please check your connection and try again.'
        : 'Could not set up your account. Please try again.';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive'
      });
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

  if (isLoading || userLoading) return <FullScreenLoader />;
  if (!user) return <FullScreenLoader />;

  // --- Create a map of views to components ---
  const viewComponents: Record<View, React.ReactNode> = {
    'dashboard': <DashboardPage />,
    'analytics': <AnalyticsPage />,
    'trades': <TradesPage />,
    'ai-insights': <AiInsightsPage />,
    'annotate': <AnnotatePage />,
    'calculators': <CalculatorsPage />,
    'calendar': <CalendarPage />,
    'discipline': <DisciplinePage />,
    'goals-targets': <GoalsTargetsPage />,
    'log-trade': <LogTradePage />,
    'notes': <NotesPage />,
    'tables-diagrams': <TablesDiagramsPage />,
    'profile': <ProfilePage />,
    'ea-connect': <EaConnectPage />,
    'charts': <div />, // ChartGrid is handled separately
  };

  return (
    <div className={cn('flex min-h-screen bg-background text-foreground', showInitialSetup && 'overflow-hidden')}>
      {showInitialSetup && (
        <InitialSetup
          onComplete={handleInitialSetupComplete}
          onSkip={handleInitialSetupSkip}
          isSubmitting={isSubmittingSetup}
        />
      )}
      {!isMobile && !isFocusMode && (
        <ExpandableSidebar
          isExpanded={isSidebarExpanded}
          setIsExpanded={setIsSidebarExpanded}
          pathname={pathname}
          currentView={currentView}
          onNavigate={handleNavigate}
        />
      )}
      <div className={cn('flex-1 flex flex-col transition-all duration-300 ease-out', !isMobile && !isFocusMode && (isSidebarExpanded ? 'lg:ml-64' : 'lg:ml-20'))}>
        {!isFocusMode && (
          <Header
            user={user} profile={profile} pathname={pathname} currentView={currentView} theme={theme}
            onThemeChange={handleThemeChange} balance={balance} currency={currency}
            unreadNotifications={unreadCount} onShowTutorial={handleShowTutorial}
            notifications={notifications || []}
            handleLogout={() => logout(useFirebase().auth)}
            hidePageTitle={isChartsEditorOpen}
          />
        )}
        <main className={cn('flex-1 p-4 sm:p-6 animate-fade-in relative', {
          'pb-24 sm:pb-6': !isFocusMode,
          'p-0 sm:p-0': isFocusMode
        })}>
          {/* --- Render all pages, but only display the active one --- */}
          {validViews.map(view => {
            // Special handling for charts to wrap ChartGrid with persistence styles
            if (view === 'charts') {
              return (
                <div key={view}
                  className={cn("absolute inset-0 transition-opacity", {
                    'opacity-100 z-10': currentView === 'charts',
                    'opacity-0 -z-10': currentView !== 'charts'
                  })}
                  style={{
                    height: isFocusMode ? '100vh' : '100%',
                    width: isFocusMode ? '100vw' : '100%',
                    position: isFocusMode ? 'fixed' : 'absolute',
                    top: isFocusMode ? 0 : 'auto',
                    left: isFocusMode ? 0 : 'auto',
                  }}
                >
                  {(currentView === 'charts' || hasVisitedCharts) && <ChartGrid
                    isDarkMode={theme === 'dark' || theme === 'ocean-deep' || theme === 'high-contrast'}
                    isFocusMode={isFocusMode}
                    onToggleFocus={handleToggleFocusMode}
                    isCustomizeLayoutOpen={isChartsEditorOpen}
                    onToggleCustomizeLayout={setIsChartsEditorOpen}
                  />}
                </div>
              );
            } else if (view === 'profile') { // Handle profile page rendering
              return (
                <div key={view} style={{ display: currentView === view ? 'block' : 'none', height: '100%', width: '100%' }}>
                  <ProfilePage />
                </div>
              )
            }
            return (
              <div key={view} style={{ display: currentView === view ? 'block' : 'none', height: '100%', width: '100%' }}>
                {viewComponents[view]}
              </div>
            );
          })}
        </main>
      </div>
      {isMobile && !isFocusMode && <Dock onNavigate={handleNavigate} />}
      {activeTutorial && (
        <TutorialModal
          isOpen={!!activeTutorial} onClose={() => setActiveTutorial(null)}
          tutorial={activeTutorial} onComplete={handleTutorialComplete}
        />
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <UserDataProvider>
        <DashboardLayoutContent>{children}</DashboardLayoutContent>
      </UserDataProvider>
    </Suspense>
  );
}