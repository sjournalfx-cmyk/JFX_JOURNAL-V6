
'use client';

import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trade } from '@/lib/types';
import { format } from 'date-fns';
import { calculatePnL, formatCurrency } from '@/lib/trading-utils';
import { Badge } from './ui/badge';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DayTradesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  trades: Trade[];
  day: number;
  month: number;
  year: number;
  currency: string;
}

export default function DayTradesDrawer({
  isOpen,
  onClose,
  trades,
  day,
  month,
  year,
  currency,
}: DayTradesDrawerProps) {
  const fullDate = new Date(year, month, day);

  return (
    <Drawer open={isOpen} onOpenChange={onClose}>
      <DrawerContent>
        <div className="mx-auto w-full max-w-2xl">
          <DrawerHeader>
            <DrawerTitle>Trades for {format(fullDate, 'MMMM do, yyyy')}</DrawerTitle>
            <DrawerDescription>
              A summary of all trades executed on this day.
            </DrawerDescription>
          </DrawerHeader>
          <div className="p-4 pb-0">
            <ScrollArea className="h-[60vh]">
              <div className="space-y-4 pr-4">
                {trades.map((trade) => {
                  const pnl = calculatePnL(trade);
                  const isWin = pnl > 0;
                  const tradeDate = trade.dateTime ? new Date(trade.dateTime) : new Date();

                  return (
                    <div
                      key={trade.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={cn(
                            'p-2 rounded-full',
                            isWin ? 'bg-success/20' : 'bg-destructive/20'
                          )}
                        >
                          {isWin ? (
                            <TrendingUp className="h-5 w-5 text-success" />
                          ) : (
                            <TrendingDown className="h-5 w-5 text-destructive" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{trade.currencyPair}</p>
                          <Badge variant={trade.direction === 'long' ? 'default' : 'secondary'}>
                            {trade.direction.toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={cn(
                            'font-bold text-lg',
                            isWin ? 'text-success' : 'text-destructive'
                          )}
                        >
                          {formatCurrency(pnl, currency)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(tradeDate, 'HH:mm')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
