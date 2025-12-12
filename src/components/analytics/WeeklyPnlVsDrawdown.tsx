'use client';

import React from 'react';
import { BarChart, Bar, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useUserDataStore } from '@/store/useUserDataStore';
import { Trade } from '@/lib/types';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface WeeklyData {
  name: string;
  pnl: number;
  drawdown: number;
  trades: Trade[];
}

interface WeeklyPnlVsDrawdownProps {
  data: WeeklyData[];
  onDataPointClick?: (trades: Trade[]) => void;
}

const WeeklyPnlVsDrawdown: React.FC<WeeklyPnlVsDrawdownProps> = ({ data, onDataPointClick }) => {
  const { profile } = useUserDataStore();
  const currency = profile?.currency || 'USD';

  const handleBarClick = (barData: any) => {
    if (barData && barData.activePayload && onDataPointClick) {
      const weekData = data.find(d => d.name === barData.activeLabel);
      if (weekData && weekData.trades) {
        onDataPointClick(weekData.trades);
      }
    }
  }

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart
        data={data}
        margin={{
          top: 20,
          right: 20,
          left: 20,
          bottom: 5,
        }}
        onClick={handleBarClick}
        barCategoryGap={20}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <CustomXAxis dataKey="name" />
        <CustomYAxis
          tickFormatter={(value) => currency === 'ZAR' ? `R${Number(value) / 1000}k` : `$${Number(value) / 1000}k`}
          width={60}
        />
        <Tooltip
          cursor={{ fill: 'hsl(var(--muted-foreground))', opacity: 0.1 }}
          content={({ active, payload, label }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload;
              return (
                <div className="rounded-lg border bg-background p-2 shadow-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Week
                      </span>
                      <span className="font-bold text-muted-foreground">
                        {label}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Trades
                      </span>
                      <span className="font-bold">
                        {data.trades ? data.trades.length : 0}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        PnL
                      </span>
                      <span className={`font-bold ${data.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {currency} {data.pnl.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Max Drawdown
                      </span>
                      <span className="font-bold text-rose-500">
                        {data.drawdown.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />
        <Legend
          verticalAlign="top"
          align="right"
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ paddingBottom: '20px' }}
        />
        <Bar dataKey="pnl" name="Weekly P&L" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} barSize={20} />
        <Bar dataKey="drawdown" name="Max Drawdown" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} barSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default WeeklyPnlVsDrawdown;
