'use client';

import React from 'react';
import { XAxis, YAxis, XAxisProps, YAxisProps } from 'recharts';

export const CustomXAxis: React.FC<XAxisProps> = (props) => {
    return (
        <XAxis
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            dy={10}
            minTickGap={30}
            {...props}
        />
    );
};

export const CustomYAxis: React.FC<YAxisProps> = (props) => {
    return (
        <YAxis
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            dx={-10}
            {...props}
        />
    );
};
