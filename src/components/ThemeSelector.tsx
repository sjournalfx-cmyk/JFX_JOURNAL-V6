
'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MixerHorizontalIcon, SunIcon, MoonIcon, LightningBoltIcon, ActivityLogIcon as WaveIcon, Half2Icon } from '@radix-ui/react-icons';
import { cn } from '@/lib/utils';
import { UserProfile, ThemeType } from '@/lib/types';
import { Lock } from 'lucide-react';



interface ThemeSelectorProps {
  currentTheme: ThemeType;
  onThemeChange: (theme: ThemeType) => void;
  className?: string;
  profile?: UserProfile | null;
}

const themes: { id: ThemeType; name: string; icon: any; description: string; requiredPlan: 'free' | 'pro' | 'premium' }[] = [
  {
    id: 'light',
    name: 'Light',
    icon: SunIcon,
    description: 'Clean and bright',
    requiredPlan: 'free',
  },
  {
    id: 'dark',
    name: 'Dark',
    icon: MoonIcon,
    description: 'Easy on the eyes',
    requiredPlan: 'pro',
  },
  {
    id: 'solar-flare',
    name: 'Solar Flare',
    icon: LightningBoltIcon,
    description: 'Warm and energetic',
    requiredPlan: 'premium',
  },
  {
    id: 'ocean-deep',
    name: 'Ocean Deep',
    icon: WaveIcon,
    description: 'Cool and mysterious',
    requiredPlan: 'premium',
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    icon: Half2Icon,
    description: 'Maximum readability',
    requiredPlan: 'premium',
  },
];

export default function ThemeSelector({ currentTheme, onThemeChange, className, profile }: ThemeSelectorProps) {
  const CurrentIcon = themes.find(t => t.id === currentTheme)?.icon || MixerHorizontalIcon;
  const userPlan = 'premium'; // Unlock all themes

  const planHierarchy = {
    free: 0,
    pro: 1,
    premium: 2,
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("relative animate-fade-in", className)}
        >
          <CurrentIcon className="h-5 w-5" />
          <span className="sr-only">Change theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 animate-scale-in">
        <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
          Choose Theme
        </div>
        {themes.map((theme) => {
          const Icon = theme.icon;
          const isAllowed = planHierarchy[userPlan] >= planHierarchy[theme.requiredPlan];
          
          return (
            <DropdownMenuItem
              key={theme.id}
              onClick={() => isAllowed && onThemeChange(theme.id)}
              disabled={!isAllowed}
              className={cn(
                "flex items-center justify-between gap-3 p-3 cursor-pointer",
                currentTheme === theme.id && "bg-accent",
                !isAllowed && "opacity-60 cursor-not-allowed"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                <div className="flex flex-col">
                  <span className="font-medium">{theme.name}</span>
                  <span className="text-xs text-muted-foreground">{theme.description}</span>
                </div>
              </div>
              {!isAllowed ? (
                <Lock className="h-4 w-4 text-muted-foreground" />
              ) : currentTheme === theme.id && (
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
