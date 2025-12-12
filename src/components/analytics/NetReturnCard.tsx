'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trade } from '@/lib/types';
import { Info, TrendingUp, TrendingDown } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface NetReturnCardProps {
  value?: number;
  trades: Trade[];
}

const NetReturnCard: React.FC<NetReturnCardProps> = ({ value = 0 }) => {
  const isPositive = value >= 0;

  return (
    <Card className="h-full flex flex-col overflow-hidden relative">
      <div className={cn(
        "absolute top-0 right-0 p-4 opacity-10",
        isPositive ? "text-emerald-500" : "text-rose-500"
      )}>
        {isPositive ? <TrendingUp size={80} /> : <TrendingDown size={80} />}
      </div>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 z-10">
        <CardTitle className="text-sm font-medium text-muted-foreground">Net Return</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
            </TooltipTrigger>
            <TooltipContent>
              <p>The total percentage gain or loss on your initial account balance.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-center z-10">
        <div className="flex items-baseline gap-1">
          <span className={cn(
            "text-3xl font-bold tracking-tight",
            isPositive ? "text-emerald-500" : "text-rose-500"
          )}>
            {value > 0 ? '+' : ''}{value.toFixed(2)}%
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Total account growth</p>
      </CardContent>
    </Card>
  );
};

export default NetReturnCard;
