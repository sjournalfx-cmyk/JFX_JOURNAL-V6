'use client';

import React from 'react';
import { BarChart, Bar, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { CustomXAxis, CustomYAxis } from '@/components/analytics/charts/ChartAxes';
import { ChartTooltip } from '@/components/analytics/charts/ChartTooltip';

interface TradingMistakesChartProps {
  data: Array<{
    name: string;
    occurrences: number;
  }>;
}

const TradingMistakesChart: React.FC<TradingMistakesChartProps> = ({ data }) => {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        barCategoryGap={10}
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
        <CustomXAxis type="number" allowDecimals={false} />
        <CustomYAxis
          type="category"
          dataKey="name"
          width={100}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(var(--muted-foreground))', opacity: 0.1 }} />
        <Bar dataKey="occurrences" fill="hsl(var(--primary))" barSize={20} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default TradingMistakesChart;
