'use client';

import React, { useState, useMemo, useRef } from 'react';
import { Trade } from '@/lib/types';
import { calculatePnL, formatCurrency } from '@/lib/trading-utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { ChevronLeft, ChevronRight, Calendar, TrendingUp, TrendingDown, BarChart3, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, getDay, startOfWeek, endOfWeek, isToday } from 'date-fns';
import { useIsMobile } from '@/hooks/use-mobile';

interface TradeHistoryCalendarProps {
  trades: Trade[];
  currency: string;
  onTradeClick: (trade: Trade) => void;
}

interface DayData {
  date: Date;
  trades: Trade[];
  pnl: number;
  tradeCount: number;
}

export default function TradeHistoryCalendar({ trades, currency, onTradeClick }: TradeHistoryCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const isMobile = useIsMobile();
  
  // Swipe handling
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  // Get calendar days including padding days from prev/next months
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentMonth]);

  // Aggregate trades by date
  const dailyData = useMemo(() => {
    const data: Record<string, DayData> = {};
    
    calendarDays.forEach(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      data[dateStr] = {
        date: day,
        trades: [],
        pnl: 0,
        tradeCount: 0,
      };
    });

    trades.forEach(trade => {
      if (!trade.dateTime) return;
      const dateStr = format(new Date(trade.dateTime), 'yyyy-MM-dd');
      if (data[dateStr]) {
        data[dateStr].trades.push(trade);
        data[dateStr].pnl += calculatePnL(trade);
        data[dateStr].tradeCount += 1;
      }
    });

    return data;
  }, [trades, calendarDays]);

  // Month summary
  const monthSummary = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    
    const monthTrades = trades.filter(trade => {
      if (!trade.dateTime) return false;
      const tradeDate = new Date(trade.dateTime);
      return tradeDate >= monthStart && tradeDate <= monthEnd;
    });

    const totalPnl = monthTrades.reduce((sum, trade) => sum + calculatePnL(trade), 0);
    const wins = monthTrades.filter(trade => calculatePnL(trade) > 0).length;
    const losses = monthTrades.filter(trade => calculatePnL(trade) < 0).length;
    const winRate = monthTrades.length > 0 ? (wins / monthTrades.length) * 100 : 0;

    return {
      totalTrades: monthTrades.length,
      totalPnl,
      wins,
      losses,
      winRate,
    };
  }, [trades, currentMonth]);

  // Navigation handlers
  const goToPrevMonth = () => setCurrentMonth(prev => subMonths(prev, 1));
  const goToNextMonth = () => setCurrentMonth(prev => addMonths(prev, 1));
  const goToToday = () => setCurrentMonth(new Date());

  // Swipe handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 50;

    if (diff > threshold) {
      goToNextMonth();
    } else if (diff < -threshold) {
      goToPrevMonth();
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  // Get color class based on PnL
  const getPnlColorClass = (pnl: number, hasTradesForDay: boolean) => {
    if (!hasTradesForDay) return '';
    if (pnl > 0) return 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/40';
    if (pnl < 0) return 'bg-red-500/20 hover:bg-red-500/30 border-red-500/40';
    return 'bg-slate-500/20 hover:bg-slate-500/30 border-slate-500/40';
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <>
      {/* Day Details Sheet */}
      <Sheet open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <SheetContent className="w-full max-w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-xl">
              {selectedDay && format(selectedDay.date, 'EEEE, MMMM d, yyyy')}
            </SheetTitle>
            <SheetDescription>
              {selectedDay?.tradeCount || 0} trades • 
              <span className={cn(
                "ml-1 font-semibold",
                selectedDay && selectedDay.pnl > 0 && "text-emerald-500",
                selectedDay && selectedDay.pnl < 0 && "text-red-500"
              )}>
                {selectedDay && formatCurrency(selectedDay.pnl, currency)}
              </span>
            </SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 space-y-3">
            {selectedDay?.trades.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No trades on this day
              </div>
            ) : (
              selectedDay?.trades.map((trade) => {
                const pnl = calculatePnL(trade);
                const tradeDate = trade.dateTime ? new Date(trade.dateTime) : new Date();
                
                return (
                  <div
                    key={trade.id}
                    onClick={() => {
                      setSelectedDay(null);
                      onTradeClick(trade);
                    }}
                    className={cn(
                      "p-4 rounded-xl cursor-pointer transition-all duration-200",
                      "bg-gradient-to-br from-card via-card to-card/80",
                      "border border-border/50 hover:border-border",
                      "hover:shadow-md hover:scale-[1.01]",
                      pnl > 0 && "border-l-4 border-l-emerald-500",
                      pnl < 0 && "border-l-4 border-l-red-500",
                      pnl === 0 && "border-l-4 border-l-slate-400"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-foreground">{trade.currencyPair}</span>
                        <Badge
                          variant={trade.direction === 'long' ? 'default' : 'destructive'}
                          className={cn(
                            "ml-2 text-[10px] px-1.5 py-0 h-5",
                            trade.direction === 'long'
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-red-500/15 text-red-600 dark:text-red-400"
                          )}
                        >
                          {(trade.direction || 'long').toUpperCase()}
                        </Badge>
                        <div className="text-xs text-muted-foreground mt-1">
                          {format(tradeDate, 'h:mm a')}
                        </div>
                      </div>
                      <div className={cn(
                        "font-bold text-lg tabular-nums",
                        pnl > 0 && "text-emerald-600 dark:text-emerald-400",
                        pnl < 0 && "text-red-600 dark:text-red-400",
                        pnl === 0 && "text-muted-foreground"
                      )}>
                        {pnl >= 0 ? '+' : ''}{formatCurrency(pnl, currency)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </SheetContent>
      </Sheet>

      <div className="space-y-4">
        {/* Month Summary Card */}
        <Card className="bg-gradient-to-br from-card via-card to-card/90 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              {format(currentMonth, 'MMMM yyyy')} Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className="text-2xl font-bold">{monthSummary.totalTrades}</div>
                <div className="text-xs text-muted-foreground">Total Trades</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className={cn(
                  "text-2xl font-bold",
                  monthSummary.totalPnl > 0 && "text-emerald-500",
                  monthSummary.totalPnl < 0 && "text-red-500"
                )}>
                  {formatCurrency(monthSummary.totalPnl, currency)}
                </div>
                <div className="text-xs text-muted-foreground">Total P/L</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className="text-2xl font-bold text-emerald-500">{monthSummary.wins}</div>
                <div className="text-xs text-muted-foreground">Wins</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className="text-2xl font-bold text-red-500">{monthSummary.losses}</div>
                <div className="text-xs text-muted-foreground">Losses</div>
              </div>
            </div>
            {monthSummary.totalTrades > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">Win Rate</span>
                  <span className="text-sm font-semibold">{monthSummary.winRate.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${monthSummary.winRate}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Calendar Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={goToPrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={goToNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <h2 className="text-xl font-bold ml-2">{format(currentMonth, 'MMMM yyyy')}</h2>
          </div>
          <Button variant="outline" size="sm" onClick={goToToday}>
            <Calendar className="h-4 w-4 mr-2" />
            Today
          </Button>
        </div>

        {/* Calendar Grid */}
        <Card 
          className="overflow-hidden"
          onTouchStart={isMobile ? handleTouchStart : undefined}
          onTouchMove={isMobile ? handleTouchMove : undefined}
          onTouchEnd={isMobile ? handleTouchEnd : undefined}
        >
          <CardContent className="p-2 md:p-4">
            {/* Week day headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {weekDays.map(day => (
                <div 
                  key={day} 
                  className="text-center text-xs font-medium text-muted-foreground py-2"
                >
                  {isMobile ? day.charAt(0) : day}
                </div>
              ))}
            </div>

            {/* Calendar days */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayData = dailyData[dateStr];
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isCurrentDay = isToday(day);
                const hasTrades = dayData && dayData.tradeCount > 0;

                return (
                  <div
                    key={dateStr}
                    onClick={() => hasTrades && setSelectedDay(dayData)}
                    className={cn(
                      "relative min-h-[60px] md:min-h-[80px] p-1 md:p-2 rounded-lg border transition-all duration-200",
                      "flex flex-col",
                      !isCurrentMonth && "opacity-30",
                      isCurrentDay && "ring-2 ring-primary ring-offset-2 ring-offset-background",
                      hasTrades ? "cursor-pointer" : "cursor-default",
                      hasTrades ? getPnlColorClass(dayData.pnl, true) : "border-border/30 hover:border-border/50"
                    )}
                  >
                    {/* Day number */}
                    <div className={cn(
                      "text-xs md:text-sm font-medium",
                      isCurrentDay && "text-primary font-bold",
                      !isCurrentMonth && "text-muted-foreground"
                    )}>
                      {format(day, 'd')}
                    </div>

                    {/* Trade info */}
                    {hasTrades && (
                      <div className="flex-1 flex flex-col justify-end mt-1">
                        <div className={cn(
                          "text-xs md:text-sm font-bold tabular-nums",
                          dayData.pnl > 0 && "text-emerald-600 dark:text-emerald-400",
                          dayData.pnl < 0 && "text-red-600 dark:text-red-400",
                          dayData.pnl === 0 && "text-muted-foreground"
                        )}>
                          {isMobile 
                            ? (dayData.pnl >= 0 ? '+' : '') + dayData.pnl.toFixed(0)
                            : formatCurrency(dayData.pnl, currency)
                          }
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {dayData.tradeCount} {dayData.tradeCount === 1 ? 'trade' : 'trades'}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Mini calendars for adjacent months */}
        <div className="grid grid-cols-2 gap-4">
          <MiniCalendar 
            month={subMonths(currentMonth, 1)} 
            trades={trades} 
            currency={currency}
            onMonthClick={() => goToPrevMonth()}
          />
          <MiniCalendar 
            month={addMonths(currentMonth, 1)} 
            trades={trades} 
            currency={currency}
            onMonthClick={() => goToNextMonth()}
          />
        </div>
      </div>
    </>
  );
}

// Mini Calendar Component
interface MiniCalendarProps {
  month: Date;
  trades: Trade[];
  currency: string;
  onMonthClick: () => void;
}

function MiniCalendar({ month, trades, currency, onMonthClick }: MiniCalendarProps) {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  
  const monthTrades = trades.filter(trade => {
    if (!trade.dateTime) return false;
    const tradeDate = new Date(trade.dateTime);
    return tradeDate >= monthStart && tradeDate <= monthEnd;
  });

  const totalPnl = monthTrades.reduce((sum, trade) => sum + calculatePnL(trade), 0);

  return (
    <Card 
      className="cursor-pointer hover:border-primary/50 transition-colors"
      onClick={onMonthClick}
    >
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-muted-foreground">
              {format(month, 'MMMM yyyy')}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {monthTrades.length} trades
            </div>
          </div>
          <div className={cn(
            "text-lg font-bold",
            totalPnl > 0 && "text-emerald-500",
            totalPnl < 0 && "text-red-500",
            totalPnl === 0 && "text-muted-foreground"
          )}>
            {totalPnl > 0 ? <TrendingUp className="h-5 w-5" /> : totalPnl < 0 ? <TrendingDown className="h-5 w-5" /> : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
