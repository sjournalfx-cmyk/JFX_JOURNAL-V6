'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface WinRateChartProps {
  winRate: number;
  wins: number;
  losses: number;
  breakevens: number;
  totalTrades: number;
}

const WinRateChart: React.FC<WinRateChartProps> = ({ winRate, wins, losses, breakevens, totalTrades }) => {
  const data = [
    { name: 'Wins', value: wins, totalTrades: totalTrades },
    { name: 'Losses', value: losses, totalTrades: totalTrades },
    { name: 'Breakeven', value: breakevens, totalTrades: totalTrades },
  ].filter(item => item.value > 0); // Filter out zero-value items

  const COLORS = ['hsl(var(--success))', 'hsl(var(--destructive))', 'hsl(var(--muted-foreground))'];

  if (totalTrades === 0) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">No trades yet.</div>;
  }

  if (data.length === 0) {
    return <div className="flex items-center justify-center h-full text-muted-foreground">No wins, losses, or breakevens to display.</div>;
  }

  return (
    <div className="h-full w-full flex flex-col items-center justify-center relative">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="80%"
            fill="#8884d8"
            paddingAngle={data.length > 1 ? 5 : 0}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            content={<ChartTooltip hideLabel formatter={(value, name, item) => {
              const percentage = ((value / item.payload.totalTrades) * 100).toFixed(1);
              return `${value} (${percentage}%)`;
            }} />}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{
              fontSize: '12px',
              paddingTop: '10px',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
        <span className="text-3xl font-bold text-foreground">{winRate.toFixed(1)}%</span>
        <p className="text-xs text-muted-foreground">Win Rate</p>
      </div>
    </div>
  );
};

export default WinRateChart;
