'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  DashboardIcon,
  PlusCircledIcon,
  CounterClockwiseClockIcon,
  BarChartIcon,
  MixerHorizontalIcon,
  ChatBubbleIcon,
  ClipboardIcon,
  Pencil1Icon,
  StarIcon,
  ExitIcon,
  ChevronLeftIcon,
  GearIcon,
} from '@radix-ui/react-icons';
import { Shield as ShieldIcon, CreditCard, User, Bug, Table, LinkIcon, Calculator } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useSupabase } from '@/lib/supabase/provider';
import { useLocalDoc } from '@/hooks/use-local-storage-data';
import { Badge } from '../ui/badge';
import { getUserProfileDocRef } from '@/lib/storage/profile-storage-service';
import { UserProfile } from '@/lib/types';
import { logout } from '@/lib/supabase/auth-service';
import { useToast } from '@/hooks/use-toast';

type View = 'dashboard' | 'analytics' | 'journal' | 'plan' | 'trades' | 'charts' | 'profile' | string;

interface ExpandableSidebarProps {
  isExpanded: boolean;
  setIsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  pathname: string;
  currentView?: View; // Added for instant active indicator updates
  onNavigate: (view: View, path: string) => void;
}

interface MenuItem {
  id: string;
  href: string;
  icon: React.ElementType;
  label: string;
  plan?: string;
  view?: View;
}

export default function ExpandableSidebar({ isExpanded, setIsExpanded, pathname, currentView, onNavigate }: ExpandableSidebarProps) {
  const { user: supabaseUser } = useSupabase();
  const user = supabaseUser ? { uid: supabaseUser.id, email: supabaseUser.email } : null;
  const { toast } = useToast();

  const profileDocRef = useMemo(() => user ? getUserProfileDocRef(user.uid) : null, [user]);
  const { data: profile } = useLocalDoc<UserProfile>(profileDocRef);

  const isAdmin = useMemo(() => user?.uid === process.env.NEXT_PUBLIC_ADMIN_UID, [user]);

  const menuItems: MenuItem[] = useMemo(() => [
    { id: 'dashboard', href: '/', icon: DashboardIcon, label: 'Overview', view: 'dashboard' },
    { id: 'log-trade', href: '/log-trade', icon: PlusCircledIcon, label: 'Log Trade', view: 'log-trade' },
    { id: 'trades', href: '/trade-history', icon: CounterClockwiseClockIcon, label: 'Trade History', view: 'trades' },
    { id: 'analytics', href: '/analytics', icon: BarChartIcon, label: 'Analytics', view: 'analytics' },
    { id: 'charts', href: '/charts', icon: MixerHorizontalIcon, label: 'Charts', plan: 'pro', view: 'charts' },
    { id: 'ai-insights', href: '/ai-insights', icon: ChatBubbleIcon, label: 'AI Insights', plan: 'premium', view: 'ai-insights' },
    { id: 'notes', href: '/notes', icon: ClipboardIcon, label: 'My Notes', view: 'notes' },
    { id: 'tables-diagrams', href: '/tables-diagrams', icon: Table, label: 'Tables', view: 'tables-diagrams' },
    { id: 'annotate', href: '/annotate', icon: Pencil1Icon, label: 'Annotate', view: 'annotate' },
    { id: 'discipline', href: '/discipline', icon: ShieldIcon, label: 'Discipline', plan: 'pro', view: 'discipline' },
    { id: 'goals-targets', href: '/goals-targets', icon: StarIcon, label: 'Goals & Targets', plan: 'pro', view: 'goals-targets' },
    { id: 'calculators', href: '/calculators', icon: Calculator, label: 'Calculators', view: 'calculators' },
    { id: 'ea-connect', href: '/ea-connect', icon: LinkIcon, label: 'EA Connect', view: 'ea-connect' },
  ], []);

  const accessibleMenuItems = useMemo(() => {
    // All users get access to all features (premium access)
    return menuItems;
  }, [menuItems]);

  const handleLogout = async () => {
    await logout();
    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
  };

  const getPlanBadgeVariant = (plan?: string): 'default' | 'secondary' | 'outline' | 'destructive' => {
    switch (plan) {
      case 'pro': return 'default';
      case 'premium': return 'destructive';
      default: return 'outline';
    }
  };

  const NavItem = ({ item }: { item: MenuItem }) => {
    // Use currentView for instant feedback, fallback to pathname for initial render
    const isActive = currentView
      ? (item.view === currentView || item.id === currentView)
      : (item.href === '/' ? pathname === '/' : (item.href ? pathname.startsWith(item.href) : false));

    const linkContent = (
      <div
        className={cn(
          'flex items-center text-sm font-medium py-2.5 rounded-lg group relative transition-colors duration-150',
          isExpanded ? 'px-3' : 'justify-center w-12 h-12',
          isActive
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:text-accent-foreground hover:bg-accent/50',
          !isActive && !isExpanded && 'hover:bg-muted'
        )}
      >
        <item.icon className={cn('h-5 w-5 flex-shrink-0', isExpanded ? 'mr-3' : '')} />
        {isExpanded && <span className="flex-1 text-left truncate">{item.label}</span>}
        {isExpanded && item.plan && (
          <Badge variant={getPlanBadgeVariant(item.plan)} className="ml-2 text-xs">
            {item.plan}
          </Badge>
        )}
      </div>
    );

    return (
      <li>
        <TooltipProvider delayDuration={100}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.view || item.id, item.href);
                }}
                className="block"
              >
                {linkContent}
              </Link>
            </TooltipTrigger>
            {!isExpanded && (
              <TooltipContent side="right">
                <p>{item.label}</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </li>
    );
  };

  return (
    <div
      className={cn(
        'fixed top-0 left-0 h-full bg-card text-card-foreground shadow-lg transition-all duration-300 ease-in-out z-40 flex flex-col border-r',
        isExpanded ? 'w-64' : 'w-20'
      )}
    >
      <div className={cn("flex items-center h-20 border-b", isExpanded ? 'px-6' : 'px-4 justify-center')}>
        {isExpanded ? (
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-primary">JFX</span>
          </Link>
        ) : (
          <Link href="/">
            <span className="text-xl font-bold text-primary">JFX</span>
          </Link>
        )}
      </div>

      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="absolute top-7 -right-4 bg-primary text-primary-foreground rounded-full h-8 w-8 flex items-center justify-center transition-all duration-300 hover:scale-110 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 z-50 shadow-md"
        aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
      >
        <ChevronLeftIcon className={cn("h-5 w-5 transition-transform duration-300 ease-in-out", !isExpanded && "rotate-180")} />
      </button>

      <ScrollArea className="flex-1 mt-4">
        <nav className="px-4">
          <ul className="space-y-1.5">
            {accessibleMenuItems.map((item) => <NavItem key={item.id} item={item} />)}
          </ul>
        </nav>
      </ScrollArea>

      <div className="border-t p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className={cn(
              "w-full flex items-center rounded-lg transition-colors duration-200 hover:bg-accent",
              isExpanded ? "p-2" : "justify-center p-1"
            )}>
              <Image
                alt="User avatar"
                className="rounded-full border-2 border-primary/50 object-cover"
                src={profile?.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.uid}`}
                width={isExpanded ? 40 : 36}
                height={isExpanded ? 40 : 36}
              />
              {isExpanded && (
                <div className="ml-3 text-left overflow-hidden">
                  <p className="text-sm font-semibold truncate">{profile?.displayName || 'User'}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="w-56 mb-2">
            <DropdownMenuLabel>
              <div className="flex items-center justify-between">
                <span>Current Plan</span>
                <Badge variant={getPlanBadgeVariant(profile?.plan || 'free')} className="capitalize">
                  {profile?.plan ? profile.plan.charAt(0).toUpperCase() + profile.plan.slice(1) : 'Free'}
                </Badge>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => onNavigate('profile', '/profile')} className="cursor-pointer">
              <User className="mr-2 h-4 w-4" />
              <span>Account</span>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/pricing">
                <CreditCard className="mr-2 h-4 w-4" />
                <span>Billing</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onNavigate('profile', '/profile')} className="cursor-pointer">
              <GearIcon className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </DropdownMenuItem>
            {isAdmin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin">
                    <ShieldIcon className="mr-2 h-4 w-4" />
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
              <ExitIcon className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}