
'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useFirebase, useMemoFirebase, useDoc } from '@/firebase';
import { calculatePnL, formatCurrency } from '@/lib/trading-utils';
import { Trade, UserProfile } from '@/lib/types';
import { InfoCircledIcon, ChevronLeftIcon, ChevronRightIcon, ReloadIcon } from '@radix-ui/react-icons';
import { Timestamp, FirestoreDataConverter, DocumentData } from 'firebase/firestore';
import { getUserProfileDocRef } from '@/lib/firebase/firestore-service';
import { getUserTrades } from '@/lib/storage/trading-storage-service';
import DayTradesDrawer from '@/components/DayTradesDrawer';
import MonthSummaryDrawer from '@/components/MonthSummaryDrawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

interface DayData {
  day: number;
  pnl?: number;
  tradesCount?: number;
  trades: Trade[];
  isToday?: boolean;
}

export default function Calendar() {
  const { firestore, user } = useFirebase();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<{ day: number, trades: Trade[] } | null>(null);
  const [showMonthSummary, setShowMonthSummary] = useState(false);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const isMobile = useIsMobile();

  const [trades, setTrades] = useState<Trade[]>([]);
  const [loadingTrades, setLoadingTrades] = useState(true);

  useEffect(() => {
    const fetchTrades = () => {
      if (!user?.uid) {
        setTrades([]);
        setLoadingTrades(false);
        return;
      }
      const fetchedTrades = getUserTrades(user.uid);
      setTrades(fetchedTrades);
      setLoadingTrades(false);
    };

    fetchTrades();

    const handleStorageUpdate = () => fetchTrades();
    window.addEventListener('localStorageUpdate', handleStorageUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    // Poll for updates
    const interval = setInterval(fetchTrades, 2000);

    return () => {
      window.removeEventListener('localStorageUpdate', handleStorageUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
      clearInterval(interval);
    };
  }, [user?.uid]);

  const profileDocRef = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return getUserProfileDocRef(firestore, user.uid);
  }, [firestore, user?.uid]);
  const { data: profile, isLoading: loadingProfile } = useDoc<UserProfile>(profileDocRef);

  const currency = profile?.currency || 'USD';
  const isLoading = loadingTrades || loadingProfile;

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  // Calculate calendar data for current month
  const calendarData = useMemo(() => {
    if (!trades) return [];

    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);

    const firstDayOfGrid = new Date(firstDayOfMonth);
    firstDayOfGrid.setDate(firstDayOfGrid.getDate() - firstDayOfMonth.getDay());

    const calendarDays: (DayData | null)[] = [];

    for (let i = 0; i < 42; i++) {
      const day = new Date(firstDayOfGrid);
      day.setDate(day.getDate() + i);

      if (day.getMonth() !== currentMonth) {
        calendarDays.push(null);
        continue;
      }

      const dayTrades = trades.filter(trade => {
        if (!trade || !trade.dateTime) return false;
        try {
          const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime);
          if (isNaN(tradeDate.getTime())) return false;
          return tradeDate.getFullYear() === day.getFullYear() &&
            tradeDate.getMonth() === day.getMonth() &&
            tradeDate.getDate() === day.getDate();
        } catch {
          return false;
        }
      });

      const totalPnL = dayTrades.reduce((sum, trade) => {
        try {
          return sum + (calculatePnL(trade) || 0);
        } catch {
          return sum;
        }
      }, 0);
      const isToday = day.toDateString() === new Date().toDateString();

      calendarDays.push({
        day: day.getDate(),
        pnl: dayTrades.length > 0 ? totalPnL : undefined,
        tradesCount: dayTrades.length > 0 ? dayTrades.length : undefined,
        trades: dayTrades,
        isToday,
      });
    }

    return calendarDays;
  }, [trades, currentMonth, currentYear]);

  const monthlyTrades = useMemo(() => {
    if (!trades || !Array.isArray(trades)) return [];
    return trades.filter(trade => {
      if (!trade || !trade.dateTime) return false;
      try {
        const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime);
        if (isNaN(tradeDate.getTime())) return false;
        return tradeDate.getMonth() === currentMonth && tradeDate.getFullYear() === currentYear;
      } catch {
        return false;
      }
    });
  }, [trades, currentMonth, currentYear]);

  // Generate mini calendar data for adjacent months
  const getMiniCalendarData = (monthOffset: number) => {
    const targetDate = new Date(currentYear, currentMonth + monthOffset, 1);
    const targetMonth = targetDate.getMonth();
    const targetYear = targetDate.getFullYear();

    if (!trades) return [];

    const firstDayOfMonth = new Date(targetYear, targetMonth, 1).getDay();
    const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();

    const monthTrades = trades.filter(trade => {
      const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime || 0);
      return tradeDate.getMonth() === targetMonth && tradeDate.getFullYear() === targetYear;
    });

    const miniDays: (number | 'profit' | 'loss' | 'empty')[] = Array(firstDayOfMonth).fill('empty');

    for (let day = 1; day <= daysInMonth; day++) {
      const dayTrades = monthTrades.filter(trade => {
        const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime || 0);
        return tradeDate.getDate() === day;
      });

      if (dayTrades.length === 0) {
        miniDays.push(day);
      } else {
        const totalPnL = dayTrades.reduce((sum, trade) => sum + calculatePnL(trade), 0);
        miniDays.push(totalPnL >= 0 ? 'profit' : 'loss');
      }
    }
    return miniDays;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
    setShowMonthSummary(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = e.targetTouches[0].clientX;
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  }

  const handleTouchEnd = () => {
    if (!isMobile) return;
    const swipeDistance = touchStartX.current - touchEndX.current;
    if (Math.abs(swipeDistance) > 50) { // Minimum swipe distance
      if (swipeDistance > 0) {
        navigateMonth('next'); // Swipe left
      } else {
        navigateMonth('prev'); // Swipe right
      }
    }
    touchStartX.current = 0;
    touchEndX.current = 0;
  }

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const renderCalendarDay = (dayData: DayData | null, index: number) => {
    const isSunday = index % 7 === 0;
    const isSaturday = index % 7 === 6;

    if (!dayData) {
      return (
        <div key={index} className="border border-border rounded-lg min-h-[140px] bg-background"></div>
      );
    }

    const isProfit = dayData.pnl !== undefined && dayData.pnl >= 0;
    const isLoss = dayData.pnl !== undefined && dayData.pnl < 0;
    const hasTrades = dayData.tradesCount && dayData.tradesCount > 0;
    const isSelected = selectedDay?.day === dayData.day;

    // Format P&L for display (similar to TradeZella)
    const formatPnL = (pnl: number) => {
      const absPnl = Math.abs(pnl);
      if (absPnl >= 1000) {
        return `${pnl >= 0 ? '+' : '-'}$${(absPnl / 1000).toFixed(absPnl >= 10000 ? 0 : 1)}K`;
      }
      return `${pnl >= 0 ? '+' : '-'}$${absPnl.toFixed(0)}`;
    };

    return (
      <div
        key={index}
        className={cn(
          `rounded-lg p-3 flex flex-col min-h-[140px] relative transition-all`,
          // TradeZella style: green for profit, red for loss, white for no trades
          hasTrades
            ? (isProfit
              ? 'bg-teal-500/20 border-2 border-teal-500/30'
              : 'bg-red-500/20 border-2 border-red-500/30')
            : 'bg-background border border-border',
          // Selected day: grey background with purple border (TradeZella style)
          isSelected && hasTrades ? 'bg-gray-500/30 border-4 border-purple-500 shadow-lg' : '',
          // Today indicator
          dayData.isToday && !isSelected ? 'ring-2 ring-primary ring-offset-2' : '',
          dayData.tradesCount && dayData.tradesCount > 0 ? 'cursor-pointer hover:scale-[1.02] hover:shadow-md' : '',
          isMobile && isSunday && 'rounded-l-none',
          isMobile && isSaturday && 'rounded-r-none'
        )}
        onClick={() => hasTrades && setSelectedDay({ day: dayData.day, trades: dayData.trades })}
      >
        {/* Date number in top-left */}
        <span className={cn(
          `text-sm font-bold mb-2`,
          dayData.isToday ? 'text-primary' : hasTrades ? 'text-foreground' : 'text-muted-foreground'
        )}>
          {dayData.day}
        </span>

        {/* P&L and trade count (centered, similar to TradeZella) */}
        {hasTrades && dayData.pnl !== undefined && (
          <div className="flex-1 flex flex-col justify-center items-center gap-1">
            <p className={cn(
              `font-bold text-sm leading-tight`,
              isProfit ? 'text-teal-600 dark:text-teal-400' : 'text-red-600 dark:text-red-400'
            )}>
              {formatPnL(dayData.pnl)}
            </p>
            <p className="text-[10px] font-medium text-muted-foreground">
              {dayData.tradesCount} {dayData.tradesCount === 1 ? 'trade' : 'trades'}
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderMiniCalendarDay = (day: number | 'empty' | 'profit' | 'loss', index: number, monthOffset: number) => {
    if (day === 'empty') {
      return (
        <div key={index} className="w-full h-6"></div>
      );
    }

    const targetDate = new Date(currentYear, currentMonth + monthOffset, 1);
    const firstDayOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1).getDay();
    const dayOfMonth = index - firstDayOfMonth + 1;

    // TradeZella mini calendar style: rounded corners, color-coded
    let className = "w-full h-6 flex items-center justify-center rounded-md text-xs font-medium transition-all ";
    let content: React.ReactNode = dayOfMonth;

    if (day === 'profit') {
      // TradeZella green/teal for profit
      className += "bg-teal-500/30 text-teal-700 dark:text-teal-300";
    } else if (day === 'loss') {
      // TradeZella red/pink for loss
      className += "bg-red-500/30 text-red-700 dark:text-red-300";
    } else {
      // White/light grey for no trades
      className += "bg-background text-muted-foreground";
    }

    // Only show valid day numbers
    if (dayOfMonth < 1 || dayOfMonth > 31) {
      return <div key={index} className="w-full h-6"></div>;
    }

    return (
      <div key={index} className={className}>
        {content}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <ReloadIcon className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const gridTemplateColumns = isMobile ? "0.3fr repeat(5, 1fr) 0.3fr" : "repeat(7, 1fr)";

  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-semibold text-foreground">
            {monthNames[currentMonth]} {currentYear}
          </h1>
          {!isMobile && (
            <>
              <Button variant="outline" size="icon" onClick={() => navigateMonth('prev')}>
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => navigateMonth('next')}>
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={goToToday}>
            Today
          </Button>
        </div>
        <Button variant="ghost" size="icon">
          <InfoCircledIcon className="h-5 w-5 text-muted-foreground" />
        </Button>
      </div>

      <div
        className="bg-card px-0 sm:px-6 py-6 rounded-lg shadow-sm mb-8"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Weekday headers - TradeZella style */}
        <div className="grid grid-cols-7 text-center mb-4" style={{ gridTemplateColumns }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-xs font-bold text-muted-foreground py-2 uppercase">{day}</div>
          ))}
        </div>
        {/* Calendar grid - TradeZella style with gap */}
        <div className="grid grid-cols-7 gap-2" style={{ gridTemplateColumns }}>
          {calendarData.map((dayData, index) => renderCalendarDay(dayData, index))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => {
          const monthOffset = i + 1;
          const targetDate = new Date(currentYear, currentMonth + monthOffset, 1);
          const monthName = monthNames[targetDate.getMonth()];
          const year = targetDate.getFullYear();

          return (
            <div key={i} className="bg-card p-4 rounded-xl border border-border shadow-sm">
              <h3 className="font-bold text-foreground mb-3 text-center text-sm">
                {monthName} {year}
              </h3>
              {/* Weekday headers for mini calendar */}
              <div className="grid grid-cols-7 gap-1 text-xs text-center mb-1" style={{ gridTemplateColumns }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                  <div key={`${day}-${index}`} className="text-muted-foreground w-full h-5 flex items-center justify-center text-[10px] font-semibold">{day}</div>
                ))}
              </div>
              {/* Mini calendar days - TradeZella style */}
              <div className="grid grid-cols-7 gap-1 text-xs text-center" style={{ gridTemplateColumns }}>
                {getMiniCalendarData(monthOffset).map((day, index) => renderMiniCalendarDay(day, index, monthOffset))}
              </div>
            </div>
          )
        })}
      </div>

      {selectedDay && (
        <DayTradesDrawer
          isOpen={!!selectedDay}
          onClose={() => setSelectedDay(null)}
          trades={selectedDay.trades}
          day={selectedDay.day}
          month={currentMonth}
          year={currentYear}
          currency={currency}
        />
      )}

      <MonthSummaryDrawer
        isOpen={showMonthSummary}
        onClose={() => setShowMonthSummary(false)}
        trades={monthlyTrades}
        month={currentMonth}
        year={currentYear}
        currency={currency}
      />

    </>
  );
}
