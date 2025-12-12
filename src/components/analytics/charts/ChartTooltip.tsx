'use client';

import React from 'react';
import { formatCurrency } from '@/lib/trading-utils';

interface ChartTooltipProps {
    active?: boolean;
    payload?: any[];
    label?: string;
    currency?: string;
    hideLabel?: boolean;
    formatter?: (value: any, name: string, item: any) => React.ReactNode;
}

export const ChartTooltip: React.FC<ChartTooltipProps> = ({
    active,
    payload,
    label,
    currency = 'USD',
    hideLabel = false,
    formatter
}) => {
    if (active && payload && payload.length) {
        return (
            <div className="rounded-lg border bg-background p-3 shadow-xl min-w-[150px] animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95">
                {!hideLabel && label && <p className="text-sm font-bold text-foreground mb-2">{label}</p>}
                <div className="space-y-1.5">
                    {payload.map((item: any, index: number) => {
                        // Determine color: use item.color, item.fill, or fallback
                        const color = item.color || item.fill || 'hsl(var(--primary))';
                        // Determine name: use item.name or dataKey
                        const name = item.name || item.dataKey;
                        // Determine value
                        const value = item.value;

                        return (
                            <div key={index} className="flex justify-between items-center text-xs gap-4">
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                                    <span className="text-muted-foreground capitalize">{name}:</span>
                                </div>
                                <span className="font-medium text-foreground tabular-nums">
                                    {formatter ? formatter(value, name, item) : (
                                        typeof value === 'number'
                                            ? (name.toLowerCase().includes('pnl') || name.toLowerCase().includes('profit') || name.toLowerCase().includes('loss') || name.toLowerCase().includes('net') || name.toLowerCase().includes('drawdown') || name.toLowerCase().includes('equity')
                                                ? formatCurrency(value, currency)
                                                : value.toLocaleString())
                                            : value
                                    )}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }
    return null;
};
