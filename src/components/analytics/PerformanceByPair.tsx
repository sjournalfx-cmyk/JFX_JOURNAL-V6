'use client';

import { Bar, BarChart, ComposedChart, Line, Legend, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { CardContent } from '@/components/ui/card';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface PerformanceByPairProps {
  data: {
    symbol: string;
    profit: number;
    loss: number;
    net: number;
    count: number;
  }[];
  currency: string;
}

export function PerformanceByPair({ data, currency }: PerformanceByPairProps) {
  // We need to make losses positive for stacking correctly in a visual sense.
  const chartData = data.map(item => ({
    ...item,
    loss: -Math.abs(item.loss), // Ensure loss is negative for stacking below zero
  }));

  return (
    <CardContent className="h-full p-4">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          layout="horizontal"
          margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
          barCategoryGap={20}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <CustomXAxis
            dataKey="symbol"
            interval={0}
            tick={{ fontSize: 12 }}
          />
          <CustomYAxis
            yAxisId="left"
            tickFormatter={(value) => currency === 'ZAR' ? `R${Number(value) / 1000}k` : `$${Number(value) / 1000}k`}
          />
          <CustomYAxis
            yAxisId="right"
            orientation="right"
            dataKey="count"
            tickFormatter={(val) => val.toString()}
          />
          <Tooltip
            content={<ChartTooltip currency={currency} />}
            cursor={{ fill: 'hsl(var(--muted-foreground))', opacity: 0.1 }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
          <Bar yAxisId="left" dataKey="profit" name="Profit" fill="hsl(var(--success))" stackId="a" radius={[4, 4, 0, 0]} barSize={20} />
          <Bar yAxisId="left" dataKey="loss" name="Loss" fill="hsl(var(--destructive))" stackId="a" radius={[0, 0, 4, 4]} barSize={20} />
          <Line yAxisId="right" type="monotone" dataKey="count" name="Trades" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </CardContent>
  );
}
