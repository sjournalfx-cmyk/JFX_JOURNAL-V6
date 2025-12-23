'use client';

import React from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, Label } from 'recharts';
import { Trade } from '@/lib/types';

interface WinLossBySetupChartProps {
  data: Array<{
    name: string;
    wins: number;
    losses: number;
    trades: Trade[];
  }>;
  onDataPointClick?: (trades: Trade[]) => void;
}

const COLORS = [
  '#8884d8', '#83a6ed', '#8dd1e1', '#82ca9d', '#a4de6c',
  '#d0ed57', '#ffc658', '#ff8042', '#ffbb28', '#ff7300',
  '#e15759', '#f28e2c', '#4e79a7', '#76b7b2', '#59a14f',
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD'
];

const WinLossBySetupChart: React.FC<WinLossBySetupChartProps> = ({ data, onDataPointClick }) => {

  const handleScatterClick = (node: any) => {
    if (node && node.payload && onDataPointClick) {
      onDataPointClick(node.payload.trades);
    }
  };

  // Calculate win rate and total trades for each setup
  const chartData = data.map((d, index) => {
    const total = d.wins + d.losses;
    const winRate = total > 0 ? (d.wins / total) * 100 : 0;
    return {
      name: d.name,
      x: total,
      y: winRate,
      z: total, // Use total trades for bubble size
      wins: d.wins,
      losses: d.losses,
      trades: d.trades,
      fill: COLORS[index % COLORS.length]
    };
  });

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis type="number" dataKey="x" name="Total Trades" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false}>
          <Label value="Total Trades" offset={-10} position="insideBottom" style={{ fill: 'hsl(var(--muted-foreground))', fontSize: '12px' }} />
        </XAxis>
        <YAxis type="number" dataKey="y" name="Win Rate" unit="%" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false}>
          <Label value="Win Rate (%)" angle={-90} position="insideLeft" style={{ fill: 'hsl(var(--muted-foreground))', fontSize: '12px' }} />
        </YAxis>
        <ZAxis type="number" dataKey="z" range={[100, 500]} name="Volume" />
        <Tooltip
          cursor={{ strokeDasharray: '3 3' }}
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload;
              return (
                <div className="rounded-lg border bg-background p-3 shadow-md">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.fill }} />
                      <span className="font-bold text-sm">{data.name}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <span className="text-muted-foreground">Win Rate:</span>
                      <span className="font-medium">{data.y.toFixed(1)}%</span>

                      <span className="text-muted-foreground">Total Trades:</span>
                      <span className="font-medium">{data.x}</span>

                      <span className="text-muted-foreground">Wins:</span>
                      <span className="font-medium text-emerald-500">{data.wins}</span>

                      <span className="text-muted-foreground">Losses:</span>
                      <span className="font-medium text-rose-500">{data.losses}</span>
                    </div>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />
        <Scatter name="Setups" data={chartData} onClick={handleScatterClick}>
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
};

export default WinLossBySetupChart;
