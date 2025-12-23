'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/trading-utils';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface SymbolPerformanceProps {
  title: string;
  symbol: string;
  value: number;
  currency: string;
  tooltipText: string;
}

const SymbolPerformanceCard: React.FC<SymbolPerformanceProps> = ({ title, symbol, value, currency, tooltipText }) => {
  const isPositive = value >= 0;

  return (
    <Card className="h-full flex flex-col min-h-[120px]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</CardTitle>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-muted-foreground hover:text-foreground transition-colors" />
            </TooltipTrigger>
            <TooltipContent>
              <p>{tooltipText}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-end">
        <div className="text-xl font-bold text-foreground mb-1">{symbol || 'N/A'}</div>
        <p className={cn(
          "text-sm font-medium",
          isPositive ? "text-emerald-500" : "text-rose-500"
        )}>
          {value > 0 ? '+' : ''}{formatCurrency(value, currency)}
        </p>
      </CardContent>
    </Card>
  );
};

export default SymbolPerformanceCard;
