
'use client';

import React, { useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trade, UserProfile } from '@/lib/types';
import { cn } from '@/lib/utils';
import { calculatePnL } from '@/lib/trading-utils';
import Tiltmeter from './Tiltmeter';

interface MistakesProps {
  trades: Trade[];
  profile: UserProfile | null;
}

const Mistakes: React.FC<MistakesProps> = ({ trades, profile }) => {

  const sortedTrades = useMemo(() => {
    if (!trades) return [];
    return [...trades].sort((a, b) => {
      const timeA = a.dateTime ? new Date(a.dateTime).getTime() : 0;
      const timeB = b.dateTime ? new Date(b.dateTime).getTime() : 0;
      return timeB - timeA;
    });
  }, [trades]);

  const getReturnPercentage = (trade: Trade) => {
    const pnl = calculatePnL(trade);
    const startingBalance = profile?.accountBalance || 10000; // Use a fallback if profile is not available
    if (startingBalance !== 0) {
      const returnPct = (pnl / startingBalance) * 100;
      return isNaN(returnPct) ? '0.00' : returnPct.toFixed(2);
    }
    return '0.00';
  };

  const getCommentColor = (comment?: string) => {
    if (!comment) return 'text-foreground';
    const lowerCaseComment = comment.toLowerCase();
    const positiveKeywords = ['perfect', 'all rules', 'patient', 'good entry'];
    const negativeKeywords = ['scared', 'greedy', 'too late', 'too early', 'fomo', 'mistake'];

    if (positiveKeywords.some(kw => lowerCaseComment.includes(kw))) {
      return 'text-success';
    }
    if (negativeKeywords.some(kw => lowerCaseComment.includes(kw))) {
      return 'text-destructive';
    }
    return 'text-foreground';
  };

  const maxAbsPnl = Math.max(...sortedTrades.map(t => Math.abs(calculatePnL(t))), 0);

  return (
    <div className="lg:col-span-3 bg-card p-6 rounded-lg shadow-sm">
      <h3 className="text-xl font-semibold mb-4 text-foreground">
        Trade Execution Analysis
      </h3>
      <div className="grid grid-cols-1 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[120px]">Tiltmeter</TableHead>
              <TableHead>Entry Comment</TableHead>
              <TableHead>Exit Comment</TableHead>
              <TableHead className="text-right">Return (%)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTrades.map((trade) => {
              const pnl = calculatePnL(trade);
              const isWin = pnl > 0;
              const isLoss = pnl < 0;

              const entryComment = trade.entryComment || 'All Rules';
              const exitComment = trade.exitComment || 'All Rules';

              return (
                <TableRow
                  key={trade.id}
                  className={cn(
                    isWin && 'bg-success/5',
                    isLoss && 'bg-destructive/5'
                  )}
                >
                  <TableCell>
                    <Tiltmeter pnl={pnl} maxPnl={maxAbsPnl} />
                  </TableCell>
                  <TableCell className={cn("font-medium", getCommentColor(entryComment))}>
                    {entryComment}
                  </TableCell>
                  <TableCell className={cn("font-medium", getCommentColor(exitComment))}>
                    {exitComment}
                  </TableCell>
                  <TableCell className={cn("text-right font-medium", isWin ? 'text-success' : isLoss ? 'text-destructive' : 'text-muted-foreground')}>
                    {pnl === 0 ? '0.00%' : `${getReturnPercentage(trade)}%`}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default Mistakes;
