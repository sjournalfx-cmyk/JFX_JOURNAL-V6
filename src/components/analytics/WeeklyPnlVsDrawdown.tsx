'use client';

import React from 'react';
import { BarChart, Bar, ComposedChart, Area, Line, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Label } from 'recharts';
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
    <div className="w-full h-full flex flex-col">
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{
              top: 20,
              right: 20,
              left: 20,
              bottom: 20,
            }}
            onClick={handleBarClick}
            barCategoryGap={20}
          >
            <defs>
              <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <CustomXAxis dataKey="name">
              <Label value="Week" offset={0} position="insideBottom" style={{ fill: 'hsl(var(--muted-foreground))', fontSize: '12px' }} />
            </CustomXAxis>
            <CustomYAxis
              yAxisId="left"
              tickFormatter={(value) => currency === 'ZAR' ? `R${Number(value) / 1000}k` : `$${Number(value) / 1000}k`}
              width={60}
            >
              <Label value="PnL" angle={-90} position="insideLeft" style={{ fill: 'hsl(var(--muted-foreground))', fontSize: '12px' }} />
            </CustomYAxis>
            <CustomYAxis
              yAxisId="right"
              orientation="right"
              tickFormatter={(val) => `${val}%`}
              width={60}
            >
              <Label value="Drawdown %" angle={90} position="insideRight" style={{ fill: 'hsl(var(--muted-foreground))', fontSize: '12px' }} />
            </CustomYAxis>
            <Tooltip
              cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1, strokeDasharray: '4 4' }}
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
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="pnl"
              name="Weekly P&L"
              stroke="hsl(var(--success))"
              fill="url(#colorPnl)"
              strokeWidth={2}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="drawdown"
              name="Max Drawdown"
              stroke="hsl(var(--destructive))"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="text-center text-xs text-muted-foreground mt-2 flex items-center justify-center gap-4">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Profit</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span> Loss</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500 opacity-50"></span> Max Drawdown</span>
      </div>
    </div>
  );
};

export default WeeklyPnlVsDrawdown;
