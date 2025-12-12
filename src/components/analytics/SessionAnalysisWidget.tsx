'use client';

import React, { useMemo } from 'react';
import { CardContent } from '@/components/ui/card';
import { Trade } from '@/lib/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';
import { formatCurrency } from '@/lib/trading-utils';

interface SessionAnalysisWidgetProps {
    trades: Trade[];
    currency: string;
}

export const SessionAnalysisWidget: React.FC<SessionAnalysisWidgetProps> = ({ trades, currency }) => {
    const data = useMemo(() => {
        const sessions = {
            'Asian': { pnl: 0, wins: 0, total: 0 },
            'London': { pnl: 0, wins: 0, total: 0 },
            'New York': { pnl: 0, wins: 0, total: 0 },
            'Overlap (Lon/NY)': { pnl: 0, wins: 0, total: 0 },
        };

        trades.forEach(trade => {
            const date = new Date(trade.dateTime);
            const hour = date.getUTCHours();

            // Simple session logic (UTC)
            // Asian: 00:00 - 09:00
            // London: 07:00 - 16:00
            // New York: 12:00 - 21:00

            let sessionName = '';

            if (hour >= 12 && hour < 16) sessionName = 'Overlap (Lon/NY)';
            else if (hour >= 7 && hour < 16) sessionName = 'London';
            else if (hour >= 12 && hour < 21) sessionName = 'New York';
            else if (hour >= 0 && hour < 9) sessionName = 'Asian';
            else sessionName = 'Other'; // Late NY / Early Asian

            if (sessions[sessionName as keyof typeof sessions]) {
                const s = sessions[sessionName as keyof typeof sessions];
                s.pnl += trade.pnl || 0;
                s.total += 1;
                if ((trade.pnl || 0) > 0) s.wins += 1;
            }
        });

        return Object.entries(sessions).map(([name, stats]) => ({
            name,
            pnl: stats.pnl,
            winRate: stats.total > 0 ? (stats.wins / stats.total) * 100 : 0,
            trades: stats.total
        }));
    }, [trades]);

    return (
        <CardContent className="h-full p-4">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <CustomXAxis dataKey="name" />
                    <CustomYAxis yAxisId="left" tickFormatter={(val) => formatCurrency(val, currency, 0)} />
                    <CustomYAxis yAxisId="right" orientation="right" tickFormatter={(val) => `${val}%`} />
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="pnl" name="Net P&L" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={30} />
                    <Bar yAxisId="right" dataKey="winRate" name="Win Rate %" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
            </ResponsiveContainer>
        </CardContent>
    );
};
