'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Info, Award } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface JfxScoreCardProps {
  value?: number;
}

const JfxScoreCard: React.FC<JfxScoreCardProps> = ({ value = 0 }) => {
  let colorClass = "text-muted-foreground";
  if (value >= 80) colorClass = "text-emerald-500";
  else if (value >= 50) colorClass = "text-yellow-500";
  else if (value > 0) colorClass = "text-rose-500";

  return (
    <Card className="h-full flex flex-col overflow-hidden relative">
      <div className={cn("absolute top-0 right-0 p-4 opacity-10", colorClass)}>
        <Award size={80} />
      </div>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 z-10">
        <CardTitle className="text-sm font-medium text-muted-foreground">JFX Score</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
            </TooltipTrigger>
            <TooltipContent>
              <p>A proprietary score measuring overall trading performance based on consistency, profitability, and risk management.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-center z-10">
        <div className="flex items-baseline gap-1">
          <span className={cn("text-3xl font-bold tracking-tight", colorClass)}>
            {value.toFixed(1)}
          </span>
          <span className="text-sm text-muted-foreground">/ 100</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Performance Rating</p>
      </CardContent>
    </Card>
  );
};

export default JfxScoreCard;
