'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Info, Target } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface WinrateCardProps {
  winrate?: number;
  wins?: number;
  losses?: number;
  breakevens?: number;
}

const WinrateCard: React.FC<WinrateCardProps> = ({
  winrate = 0,
  wins = 0,
  losses = 0,
  breakevens = 0
}) => {
  return (
    <Card className="h-full flex flex-col overflow-hidden relative">
      <div className="absolute top-0 right-0 p-4 opacity-10 text-blue-500">
        <Target size={80} />
      </div>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 z-10">
        <CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Percentage of trades that were profitable.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-center z-10">
        <div className="text-3xl font-bold tracking-tight text-foreground">
          {winrate.toFixed(1)}%
        </div>
        <div className="flex items-center gap-3 text-xs mt-2 font-medium">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-muted-foreground">W:</span>
            <span className="text-foreground">{wins}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-rose-500" />
            <span className="text-muted-foreground">L:</span>
            <span className="text-foreground">{losses}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-gray-500" />
            <span className="text-muted-foreground">BE:</span>
            <span className="text-foreground">{breakevens}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default WinrateCard;
