'use client';

import React from 'react';
import { BarChart, Bar, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Trade } from '@/lib/types';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface WinLossBySetupChartProps {
  data: Array<{
    name: string;
    wins: number;
    losses: number;
    trades: Trade[];
  }>;
  onDataPointClick?: (trades: Trade[]) => void;
}

const WinLossBySetupChart: React.FC<WinLossBySetupChartProps> = ({ data, onDataPointClick }) => {

  const handleBarClick = (barData: any) => {
    if (barData && barData.activeLabel && onDataPointClick) {
      const setupData = data.find(d => d.name === barData.activeLabel);
      if (setupData && setupData.trades) {
        onDataPointClick(setupData.trades);
      }
    }
  }

  // Calculate win rate for each setup
  const chartData = data.map(d => ({
    ...d,
    winRate: d.wins + d.losses > 0 ? (d.wins / (d.wins + d.losses)) * 100 : 0,
    total: d.wins + d.losses
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }} onClick={handleBarClick} barCategoryGap={20}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <CustomXAxis dataKey="name" />
        <CustomYAxis allowDecimals={false} />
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
                        Setup
                      </span>
                      <span className="font-bold text-muted-foreground">
                        {label}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Win Rate
                      </span>
                      <span className="font-bold">
                        {data.winRate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Wins
                      </span>
                      <span className="font-bold text-emerald-500">
                        {data.wins}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Losses
                      </span>
                      <span className="font-bold text-rose-500">
                        {data.losses}
                      </span>
                    </div>
                    <div className="flex flex-col col-span-2">
                      <span className="text-[0.70rem] uppercase text-muted-foreground">
                        Total Trades
                      </span>
                      <span className="font-bold">
                        {data.total}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />

        <Bar dataKey="wins" name="Wins" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} barSize={20} />
        <Bar dataKey="losses" name="Losses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} barSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default WinLossBySetupChart;
