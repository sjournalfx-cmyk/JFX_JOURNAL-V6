
'use client';

import React, { useState } from 'react';
import { Button } from '../ui/button';
import { BellIcon, InfoCircledIcon } from '@radix-ui/react-icons';
import { User, CreditCard, Bug, LogOut, Shield, Sparkles } from 'lucide-react';
import { formatCurrency } from '@/lib/trading-utils';
import Link from 'next/link';
import ThemeSelector from '../ThemeSelector';
import { cn } from '@/lib/utils';
import { User as FirebaseUser } from 'firebase/auth';
import NotificationSheet from '../NotificationSheet';
import { AppNotification, UserProfile, ThemeType } from '@/lib/types';
import { pageTitles } from '@/lib/page-titles';
import { useIsMobile } from '@/hooks/use-mobile';
import { Badge } from '../ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel } from '../ui/dropdown-menu';
import Image from 'next/image';
import { GearIcon, ExitIcon } from '@radix-ui/react-icons';

interface HeaderProps {
     user: FirebaseUser | null;
     profile?: UserProfile | null;
     pathname: string;
     currentView?: string;
     theme: ThemeType;
     onThemeChange: (theme: ThemeType) => void;
     balance: number;
     currency: string;
     unreadNotifications?: number;
     onShowTutorial?: () => void;
     notifications: AppNotification[];
     handleLogout: () => void;
     hidePageTitle?: boolean;
}

export default function Header({ user, profile, pathname, currentView, theme, onThemeChange, balance, currency, unreadNotifications = 0, onShowTutorial, notifications, handleLogout, hidePageTitle }: HeaderProps) {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  // Use currentView if provided, otherwise fall back to pathname-based detection
  const pageKey = currentView || pathname.substring(1).split('/')[0] || '';
  // Map view names to page title keys
  const viewToPageKey: Record<string, string> = {
    'dashboard': '',
    'trades': 'trade-history',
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
    'profile': 'profile',
  };
  const finalPageKey = viewToPageKey[pageKey] || pageKey || '';
  const pageTitleInfo = pageTitles[finalPageKey] || pageTitles[''];
  
  const isMobile = useIsMobile();
  const isAdmin = user?.uid === process.env.NEXT_PUBLIC_ADMIN_UID;
  const isAnnotatePage = pathname.startsWith('/annotate') || currentView === 'annotate';

  const getPlanBadgeVariant = (plan?: string): 'default' | 'secondary' | 'outline' | 'destructive' => {
      switch (plan) {
        case 'pro': return 'default';
        case 'premium': return 'destructive';
        default: return 'outline';
      }
  }
  
  return (
    <header className={cn("sticky top-0 z-20 flex flex-col p-3 sm:p-4 bg-background/80 backdrop-blur-sm border-b border-border/40", { 'border-b': !isAnnotatePage, 'hidden': hidePageTitle })}>
        <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
              {!isAnnotatePage && !hidePageTitle && (
                <>
                  {isMobile && <Link href="/" className="text-lg sm:text-xl font-bold text-primary flex-shrink-0">JFX</Link>}
                  <h1 className="text-lg sm:text-xl font-semibold truncate">{pageTitleInfo.pageTitle}</h1>
                </>
              )}
            </div>
            {!isAnnotatePage && !hidePageTitle && (
              <div className="flex items-center space-x-2 sm:space-x-3">
                  {!isMobile ? (
                      <Badge variant="outline" className="text-sm font-semibold px-3 py-1.5 rounded-md border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors">
                          {formatCurrency(balance, currency)}
                      </Badge>
                  ) : (
                      <Badge variant="outline" className="text-xs font-semibold px-2 py-1 rounded-md border-primary/20 bg-primary/5">
                          {formatCurrency(balance, currency)}
                      </Badge>
                  )}
                  <ThemeSelector currentTheme={theme} onThemeChange={onThemeChange} profile={profile} />
                  
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="relative h-10 w-10 hover:bg-accent transition-colors" 
                    onClick={() => setIsNotificationsOpen(true)}
                    aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ''}`}
                  >
                    <BellIcon className={cn("transition-all", isMobile ? "h-6 w-6" : "h-5 w-5")} />
                    {unreadNotifications > 0 && (
                        <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
                        </span>
                    )}
                  </Button>
                  {!isMobile && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-accent transition-colors">
                          <Image
                            alt="User avatar"
                            className="rounded-full border-2 border-primary/50 object-cover"
                            src={profile?.photoURL || `https://api.dice-bear.com/7.x/bottts/svg?seed=${user?.uid}`}
                            width={36}
                            height={36}
                          />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>
                          <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium">{profile?.displayName || 'User'}</p>
                            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href="/profile" className="cursor-pointer">
                            <User className="mr-2 h-4 w-4" />
                            <span>Profile</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/pricing">
                            <CreditCard className="mr-2 h-4 w-4" />
                            <span>Billing</span>
                          </Link>
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                              <Link href="/admin">
                                <Shield className="mr-2 h-4 w-4" />
                                <span>Admin Portal</span>
                              </Link>
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href="/report-bug">
                            <Bug className="mr-2 h-4 w-4" />
                            <span>Report a Bug</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                          <LogOut className="mr-2 h-4 w-4" />
                          <span>Log out</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  {isMobile && (
                    <Link href="/profile" passHref>
                      <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-accent transition-colors">
                        <Image
                          alt="User avatar"
                          className="rounded-full border-2 border-primary/50 object-cover"
                          src={profile?.photoURL || `https://api.dice-bear.com/7.x/bottts/svg?seed=${user?.uid}`}
                          width={36}
                          height={36}
                        />
                      </Button>
                    </Link>
                  )}
                   <NotificationSheet
                    isOpen={isNotificationsOpen}
                    onClose={() => setIsNotificationsOpen(false)}
                    notifications={notifications}
                  />
              </div>
            )}
        </div>
        {!isAnnotatePage && !hidePageTitle && (
          <div className="mt-1 sm:mt-2">
              <p className="text-xs sm:text-sm text-muted-foreground">{pageTitleInfo.pageSubtitle}</p>
          </div>
        )}
    </header>
  );
}
