
'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Trade } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

interface MistakeFrequencyHeatmapProps {
  trades: Trade[];
}

const MistakeFrequencyHeatmap: React.FC<MistakeFrequencyHeatmapProps> = ({ trades }) => {
  // --- DATA PROCESSING ---
  const heatmapData = React.useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const hours = Array.from({ length: 24 }, (_, i) => i);

    const grid = days.map(() => hours.map(() => 0));
    const totals = {
      days: Array(7).fill(0),
      hours: Array(24).fill(0),
      all: 0
    };

    const adherenceScores: { [key: string]: number } = {
      'minor': 1,
      'major': 2,
      'none': 3
    };

    trades.forEach(trade => {
      if (!trade.dateTime) return;
      const dateTime = new Date(trade.dateTime);
      if (isNaN(dateTime.getTime())) return;

      const day = dateTime.getDay();
      const hour = dateTime.getHours();

      const score = trade.adherence ? adherenceScores[trade.adherence] : 0;
      if (score) {
        grid[day][hour] += score;
        totals.days[day] += score;
        totals.hours[hour] += score;
        totals.all += score;
      }
    });

    return { grid, totals, days, hours };
  }, [trades]);

  // --- RENDERING ---
  const { grid, totals, days, hours } = heatmapData;
  const maxScore = Math.max(...grid.flat(), 1);

  const getCellColor = (value: number) => {
    if (value === 0) return 'bg-muted/20';
    const intensity = Math.min(1, value / (maxScore * 0.8 || 1));
    if (intensity < 0.25) return 'bg-blue-400/50';
    if (intensity < 0.5) return 'bg-blue-500/70';
    if (intensity < 0.75) return 'bg-blue-600';
    return 'bg-blue-700';
  };

  const CellWithTooltip = ({ value, colorClass, tooltipContent }: { value: number; colorClass: string; tooltipContent: string }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              'w-12 h-12 rounded-md flex items-center justify-center text-xs font-medium text-white transition-colors',
              colorClass
            )}
          >
            {value > 0 ? value : ''}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltipContent}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Mistake Frequency Heatmap</CardTitle>
            <CardDescription>Visualizing when you deviate from your plan.</CardDescription>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">This heatmap scores mistakes based on plan adherence: Minor Deviation (1pt), Major Deviation (2pts), No Plan (3pts). A higher score indicates a more significant deviation.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto pb-4">
          <div className="grid gap-1" style={{ gridTemplateColumns: `auto repeat(24, minmax(0, 1fr)) auto` }}>
            {/* Header */}
            <div />
            {hours.map(hour => <div key={hour} className="text-center text-xs text-muted-foreground w-12">{String(hour).padStart(2, '0')}</div>)}
            <div className="text-center text-xs text-muted-foreground font-bold w-12">All</div>

            {/* Rows */}
            {days.map((day, dayIndex) => (
              <React.Fragment key={day}>
                <div className="text-center text-xs text-muted-foreground font-bold flex items-center justify-center">{day}</div>
                {grid[dayIndex].map((value, hourIndex) => (
                  <CellWithTooltip
                    key={`${dayIndex}-${hourIndex}`}
                    value={value}
                    colorClass={getCellColor(value)}
                    tooltipContent={`Score: ${value}`}
                  />
                ))}
                <CellWithTooltip
                  value={totals.days[dayIndex]}
                  colorClass={totals.days[dayIndex] > 0 ? 'bg-purple-600' : 'bg-muted/20'}
                  tooltipContent={`Daily Total: ${totals.days[dayIndex]}`}
                />
              </React.Fragment>
            ))}

            {/* Footer */}
            <div className="text-center text-xs text-muted-foreground font-bold flex items-center justify-center">All</div>
            {hours.map((hour, hourIndex) => (
              <CellWithTooltip
                key={`total-${hourIndex}`}
                value={totals.hours[hourIndex]}
                colorClass={totals.hours[hourIndex] > 0 ? 'bg-purple-600' : 'bg-muted/20'}
                tooltipContent={`Hourly Total: ${totals.hours[hourIndex]}`}
              />
            ))}
            <CellWithTooltip
              value={totals.all}
              colorClass={totals.all > 0 ? 'bg-green-600' : 'bg-muted/20'}
              tooltipContent={`Grand Total: ${totals.all}`}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MistakeFrequencyHeatmap;
