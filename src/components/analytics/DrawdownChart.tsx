'use client';

import React, { useMemo } from 'react';
import { AreaChart, Area, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { calculateDrawdownOverTime } from '@/lib/trading-utils';
import { Trade } from '@/lib/types';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';
import { format } from 'date-fns';

interface DrawdownChartProps {
  trades: Trade[];
  onDataPointClick?: (trade: Trade) => void;
}

const DrawdownChart: React.FC<DrawdownChartProps> = ({ trades, onDataPointClick }) => {
  const data = useMemo(() => {
    if (!trades) return [];
    return calculateDrawdownOverTime(trades);
  }, [trades]);

  return (
    <div className="w-full h-full min-h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorDrawdown" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <CustomXAxis
            dataKey="date"
            tickFormatter={(str) => format(new Date(str), 'MMM d')}
          />
          <CustomYAxis
            tickFormatter={(val) => `${val.toFixed(1)}%`}
          />
          <Tooltip
            content={<ChartTooltip label="Drawdown" formatter={(val) => `${Number(val).toFixed(2)}%`} />}
            cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          <Area
            type="monotone"
            dataKey="drawdownPercent"
            stroke="hsl(var(--destructive))"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorDrawdown)"
            name="Drawdown"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DrawdownChart;
