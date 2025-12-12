'use client';

import React, { useMemo } from 'react';
import { CardContent } from '@/components/ui/card';
import { Trade } from '@/lib/types';
import { format, eachDayOfInterval, subYears, isSameDay, getDay, startOfWeek, endOfWeek, startOfYear, endOfYear } from 'date-fns';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatCurrency } from '@/lib/trading-utils';
import { cn } from '@/lib/utils';

interface CalendarHeatmapWidgetProps {
    trades: Trade[];
    currency: string;
}

export const CalendarHeatmapWidget: React.FC<CalendarHeatmapWidgetProps> = ({ trades, currency }) => {
    const today = new Date();
    const startDate = subYears(today, 1); // Show last 1 year

    // Generate all days for the heatmap
    const days = useMemo(() => {
        return eachDayOfInterval({ start: startDate, end: today });
    }, [startDate, today]);

    // Aggregate data by date
    const dailyData = useMemo(() => {
        const data: Record<string, { pnl: number; count: number }> = {};
        trades.forEach(trade => {
            const dateStr = format(new Date(trade.dateTime), 'yyyy-MM-dd');
            if (!data[dateStr]) {
                data[dateStr] = { pnl: 0, count: 0 };
            }
            data[dateStr].pnl += trade.pnl || 0;
            data[dateStr].count += 1;
        });
        return data;
    }, [trades]);

    // Helper to get color based on PnL
    const getColor = (pnl: number, count: number) => {
        if (count === 0) return 'bg-muted/40'; // No trades
        if (pnl > 0) {
            if (pnl > 1000) return 'bg-emerald-600';
            if (pnl > 500) return 'bg-emerald-500';
            if (pnl > 100) return 'bg-emerald-400';
            return 'bg-emerald-300';
        } else if (pnl < 0) {
            if (pnl < -1000) return 'bg-rose-600';
            if (pnl < -500) return 'bg-rose-500';
            if (pnl < -100) return 'bg-rose-400';
            return 'bg-rose-300';
        }
        return 'bg-gray-400'; // Breakeven
    };

    // Group days by week for the grid layout
    const weeks = useMemo(() => {
        const weeksArray: Date[][] = [];
        let currentWeek: Date[] = [];

        days.forEach((day) => {
            if (getDay(day) === 0 && currentWeek.length > 0) {
                weeksArray.push(currentWeek);
                currentWeek = [];
            }
            currentWeek.push(day);
        });
        if (currentWeek.length > 0) {
            weeksArray.push(currentWeek);
        }
        return weeksArray;
    }, [days]);

    return (
        <CardContent className="p-6 h-full overflow-x-auto">
            <div className="flex flex-col h-full min-w-[800px]">
                <div className="flex text-xs text-muted-foreground mb-2 ml-8 gap-[38px]">
                    {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
                        <span key={m}>{m}</span>
                    ))}
                </div>
                <div className="flex gap-1">
                    <div className="flex flex-col gap-1 text-[10px] text-muted-foreground mr-2 h-[100px] justify-between py-1">
                        <span>Mon</span>
                        <span>Wed</span>
                        <span>Fri</span>
                    </div>
                    <div className="flex gap-1 flex-1">
                        {weeks.map((week, weekIndex) => (
                            <div key={weekIndex} className="flex flex-col gap-1">
                                {week.map((day, dayIndex) => {
                                    const dateStr = format(day, 'yyyy-MM-dd');
                                    const data = dailyData[dateStr] || { pnl: 0, count: 0 };
                                    return (
                                        <TooltipProvider key={dateStr}>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <div
                                                        className={cn(
                                                            "w-3 h-3 rounded-sm transition-colors hover:ring-1 hover:ring-ring hover:ring-offset-1",
                                                            getColor(data.pnl, data.count)
                                                        )}
                                                    />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <div className="text-xs">
                                                        <p className="font-bold">{format(day, 'MMM d, yyyy')}</p>
                                                        <p>{data.count} trades</p>
                                                        <p className={data.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                                                            {formatCurrency(data.pnl, currency)}
                                                        </p>
                                                    </div>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Less</span>
                    <div className="flex gap-1">
                        <div className="w-3 h-3 rounded-sm bg-muted/40" />
                        <div className="w-3 h-3 rounded-sm bg-emerald-300" />
                        <div className="w-3 h-3 rounded-sm bg-emerald-500" />
                        <div className="w-3 h-3 rounded-sm bg-emerald-600" />
                    </div>
                    <span>More (Profit)</span>
                    <div className="flex gap-1 ml-4">
                        <div className="w-3 h-3 rounded-sm bg-rose-300" />
                        <div className="w-3 h-3 rounded-sm bg-rose-500" />
                        <div className="w-3 h-3 rounded-sm bg-rose-600" />
                    </div>
                    <span>More (Loss)</span>
                </div>
            </div>
        </CardContent>
    );
};
