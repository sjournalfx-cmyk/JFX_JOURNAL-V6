'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ExitAnalysis } from '@/lib/types';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface ExitAnalysisChartProps {
  data: ExitAnalysis;
}

const COLORS = {
  hitTp: 'hsl(var(--success))',
  hitSl: 'hsl(var(--destructive))',
  manualClose: 'hsl(var(--primary))',
  breakeven: 'hsl(var(--muted-foreground))',
};

const ExitAnalysisChart: React.FC<ExitAnalysisChartProps> = ({ data }) => {
  const chartData = [
    { name: 'Hit TP', value: data.hitTp, fill: COLORS.hitTp },
    { name: 'Hit SL', value: data.hitSl, fill: COLORS.hitSl },
    { name: 'Manual Close', value: data.manualClose, fill: COLORS.manualClose },
    { name: 'Breakeven', value: data.breakeven, fill: COLORS.breakeven },
  ].filter(d => d.value > 0);

  const totalExits = chartData.reduce((sum, entry) => sum + entry.value, 0);

  if (totalExits === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
        <p className="text-muted-foreground">No exit data available.</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center relative min-h-[300px] h-full">
      <div className="w-full h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={<ChartTooltip hideLabel formatter={(value, name, item) => {
                const percentage = totalExits > 0 ? (value / totalExits) * 100 : 0;
                return `${value} (${percentage.toFixed(1)}%)`;
              }} />}
            />
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                const RADIAN = Math.PI / 180;
                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                const y = cy + radius * Math.sin(-midAngle * RADIAN);

                return (
                  <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight="bold">
                    {`${(percent * 100).toFixed(0)}%`}
                  </text>
                );
              }}
              outerRadius={100}
              innerRadius={60}
              fill="#8884d8"
              dataKey="value"
              stroke="hsl(var(--card))"
              strokeWidth={4}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
        <span className="text-3xl font-bold text-foreground">{totalExits}</span>
        <p className="text-xs text-muted-foreground">Total Trades</p>
      </div>
    </div>
  );
};

export default ExitAnalysisChart;
