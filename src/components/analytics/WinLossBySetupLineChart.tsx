'use client';

import React, { useMemo } from 'react';
import { LineChart, Line, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Trade } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { generateColorFromString, formatCurrency } from '@/lib/trading-utils';
import { useUserDataStore } from '@/store/useUserDataStore';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface WinLossBySetupLineChartProps {
  filteredTrades: Trade[];
}

const WinLossBySetupLineChart: React.FC<WinLossBySetupLineChartProps> = ({ filteredTrades }) => {
  const { profile } = useUserDataStore();
  const currency = profile?.currency || 'USD';

  const { data, strategies } = useMemo(() => {
    if (!filteredTrades || filteredTrades.length === 0) {
      return { data: [], strategies: [] };
    }

    const sortedTrades = [...filteredTrades].sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

    const strategies = Array.from(new Set(sortedTrades.map(t => t.tradingStrategy || 'Unspecified')));
    const pnlByDay: Record<string, Record<string, number>> = {};

    sortedTrades.forEach(trade => {
      const day = format(new Date(trade.dateTime), 'yyyy-MM-dd');
      const strategy = trade.tradingStrategy || 'Unspecified';
      if (!pnlByDay[day]) {
        pnlByDay[day] = {};
        strategies.forEach(s => pnlByDay[day][s] = 0);
      }
      pnlByDay[day][strategy] += trade.pnl || 0;
    });

    const cumulativePnl: Record<string, number> = {};
    strategies.forEach(s => cumulativePnl[s] = 0);

    const chartData = Object.keys(pnlByDay).sort().map(day => {
      const entry: { date: string, [key: string]: any } = { date: format(parseISO(day), 'MMM d') };
      strategies.forEach(strategy => {
        cumulativePnl[strategy] += (pnlByDay[day][strategy] || 0);
        entry[strategy] = cumulativePnl[strategy];
      });
      return entry;
    });

    return { data: chartData, strategies };

  }, [filteredTrades]);

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <p>No data available for this chart.</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <CustomXAxis dataKey="date" />
        <CustomYAxis tickFormatter={(value) => formatCurrency(value, currency, 0)} />
        <Tooltip content={<ChartTooltip currency={currency} />} />
        <Legend iconType="circle" iconSize={8} />
        {strategies.map((strategy) => (
          <Line
            key={strategy}
            type="monotone"
            dataKey={strategy}
            stroke={generateColorFromString(strategy)}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default WinLossBySetupLineChart;
