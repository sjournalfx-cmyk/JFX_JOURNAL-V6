import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import EquityChart from '@/components/analytics/EquityChart';
import DrawdownChart from '@/components/analytics/DrawdownChart';
import { LargestWinLoss } from '@/components/analytics/LargestWinLoss';
import { LongShortRatio } from '@/components/analytics/LongShortRatio';
import WinRateChart from '@/components/analytics/WinRateChart';
import NetReturnCard from '@/components/analytics/NetReturnCard';
import WinrateCard from '@/components/analytics/WinrateCard';
import AvgPnlCard from '@/components/analytics/AvgPnlCard';
import JfxScoreCard from '@/components/analytics/JfxScoreCard';
import SymbolPerformanceCard from '@/components/analytics/SymbolPerformance';
import ExitAnalysisChart from '@/components/analytics/ExitAnalysisChart';
import WinLossBySetupChart from '@/components/analytics/WinLossBySetupChart';
import WeeklyPnlVsDrawdown from '@/components/analytics/WeeklyPnlVsDrawdown';
import { PerformanceByPair } from '@/components/analytics/PerformanceByPair';
import { Trade } from '@/lib/types';
import TradingMistakesChart from '@/components/analytics/TradingMistakesChart';
import WinLossBySetupLineChart from '@/components/analytics/WinLossBySetupLineChart';
import { Button } from '@/components/ui/button';
import { BarChart2, LineChart } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DailyBiasWidget } from '@/components/DailyBiasWidget';
import { CalendarHeatmapWidget } from '@/components/analytics/CalendarHeatmapWidget';
import { SessionAnalysisWidget } from '@/components/analytics/SessionAnalysisWidget';

// Define a type for the widget configuration
export type AnalyticsWidgetConfig = {
  id: string;
  title: string;
  description: string;
  component: React.ComponentType<any>;
  defaultLayout: { w: number; h: number; x: number; y: number; minW?: number; maxW?: number; minH?: number; maxH?: number; };
};

const WinLossBySetupComponent = ({ winLossBySetupData, filteredTrades }: any) => {
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');

  return (
    <CardContent className="h-full p-4 flex flex-col">
      <div className="flex justify-end mb-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setChartType(chartType === 'bar' ? 'line' : 'bar')}
              >
                {chartType === 'bar' ? <LineChart className="h-4 w-4" /> : <BarChart2 className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Switch to {chartType === 'bar' ? 'Line Chart (Cumulative P/L)' : 'Bar Chart (Wins/Losses)'}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <div className="flex-grow">
        {chartType === 'bar' ? (
          <WinLossBySetupChart data={winLossBySetupData} />
        ) : (
          <WinLossBySetupLineChart filteredTrades={filteredTrades} />
        )}
      </div>
    </CardContent>
  );
};

// Registry of all available analytics widgets
export const ANALYTICS_WIDGET_MAP: { [key: string]: AnalyticsWidgetConfig } = {
  'performance-overview': {
    id: 'performance-overview',
    title: 'Performance Overview',
    description: 'Your key performance indicators at a glance.',
    component: ({ metrics, trades, currency }) => (
      <CardContent className="p-4 h-full flex-1 overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 h-full">
          <NetReturnCard value={metrics?.netReturn} trades={trades || []} />
          <WinrateCard winrate={metrics?.winRate} wins={metrics?.winningTrades} breakevens={metrics?.breakevenTrades} losses={metrics?.losingTrades} />
          <AvgPnlCard avgPnlPercentage={metrics?.avgPnlPercentage} avgWinPercentage={metrics?.avgWinPercentage} avgLossPercentage={metrics?.avgLossPercentage} />
          <JfxScoreCard value={metrics?.jfxScore} />
        </div>
      </CardContent>
    ),
    defaultLayout: { w: 12, h: 4, x: 0, y: 0, minW: 6, minH: 4, maxH: 4 },
  },
  'equity-curve': {
    id: 'equity-curve',
    title: 'Equity Curve',
    description: 'Visual representation of your account balance over time.',
    component: ({ filteredTrades, profile, currency, NoDataMessage }) => (
      <CardContent className="h-full w-full p-4 flex-1 overflow-hidden">
        {filteredTrades.length > 0 ? (
          <div className="h-full w-full">
            <EquityChart trades={filteredTrades} profile={profile} currency={currency} />
          </div>
        ) : (
          <NoDataMessage />
        )}
      </CardContent>
    ),
    defaultLayout: { w: 8, h: 10, x: 0, y: 4, minW: 4, minH: 6 },
  },
  'drawdown-chart': {
    id: 'drawdown-chart',
    title: 'Drawdown Over Time',
    description: 'The peak-to-trough decline of your account equity.',
    component: ({ filteredTrades, NoDataMessage }) => (
      <CardContent className="p-4 h-full flex-1 overflow-hidden">
        {filteredTrades.length > 0 ? (
          <div className="h-full w-full">
            <DrawdownChart trades={filteredTrades} />
          </div>
        ) : (
          <NoDataMessage />
        )}
      </CardContent>
    ),
    defaultLayout: { w: 4, h: 10, x: 8, y: 4, minW: 3, minH: 6 },
  },
  'weekly-pnl-drawdown': {
    id: 'weekly-pnl-drawdown',
    title: 'Weekly PnL vs Drawdown',
    description: 'Analyze your weekly profit and loss against drawdown.',
    component: ({ weeklyPnlData }) => <WeeklyPnlVsDrawdown data={weeklyPnlData} />,
    defaultLayout: { w: 12, h: 10, x: 0, y: 14, minW: 6, minH: 8 },
  },
  'win-loss-by-setup': {
    id: 'win-loss-by-setup',
    title: 'Win/Loss by Setup',
    description: 'Breakdown of wins and losses vs cumulative P/L by trading setup.',
    component: WinLossBySetupComponent,
    defaultLayout: { w: 12, h: 10, x: 0, y: 24, minW: 6, minH: 8 },
  },
  'symbol-performance-cards': {
    id: 'symbol-performance-cards',
    title: 'Symbol Performance',
    description: 'Performance metrics for individual trading symbols.',
    component: ({ metrics, currency }) => (
      <CardContent className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <SymbolPerformanceCard title="Best Symbol Sum" symbol={metrics?.bestSymbolSum?.[0] || 'N/A'} value={metrics?.bestSymbolSum?.[1].pnl || 0} currency={currency} tooltipText="The symbol with the highest total profit." />
          <SymbolPerformanceCard title="Worst Symbol Sum" symbol={metrics?.worstSymbolSum?.[0] || 'N/A'} value={metrics?.worstSymbolSum?.[1].pnl || 0} currency={currency} tooltipText="The symbol with the biggest total loss." />
          <SymbolPerformanceCard title="Best Symbol Avg" symbol={metrics?.bestSymbolAvg?.[0] || 'N/A'} value={metrics?.bestSymbolAvg?.[1].avg || 0} currency={currency} tooltipText="The symbol with the highest average profit per trade." />
          <SymbolPerformanceCard title="Worst Symbol Avg" symbol={metrics?.worstSymbolAvg?.[0] || 'N/A'} value={metrics?.worstSymbolAvg?.[1].avg || 0} currency={currency} tooltipText="The symbol with the biggest average loss per trade." />
        </div>
      </CardContent>
    ),
    defaultLayout: { w: 12, h: 4, x: 0, y: 44, minW: 6, minH: 4, maxH: 4 },
  },
  'performance-by-pair': {
    id: 'performance-by-pair',
    title: 'Performance by Pair',
    description: 'Detailed performance breakdown by currency pair.',
    component: ({ performanceByPairData, currency }) => <PerformanceByPair data={performanceByPairData} currency={currency} />,
    defaultLayout: { w: 12, h: 10, x: 0, y: 48, minW: 8, minH: 6 },
  },
  'win-rate-chart': {
    id: 'win-rate-chart',
    title: 'Win Rate',
    description: 'Your overall win rate and breakdown of wins, losses, and breakevens.',
    component: ({ metrics }) => (
      <CardContent className="h-full flex items-center justify-center p-4">
        <WinRateChart
          winRate={metrics?.winRate || 0}
          wins={metrics?.winningTrades}
          losses={metrics?.losingTrades}
          breakevens={metrics?.breakevenTrades || 0}
          totalTrades={metrics?.totalTrades || 0}
        />
      </CardContent>
    ),
    defaultLayout: { w: 4, h: 10, x: 8, y: 0, minW: 3, minH: 8 },
  },
  'largest-win-loss': {
    id: 'largest-win-loss',
    title: 'Largest Win vs Largest Loss',
    description: 'Comparison of your largest winning and losing trades.',
    component: ({ metrics, currency }) => (
      <CardContent className="p-4">
        <LargestWinLoss largestWin={metrics?.largestWin || 0} largestLoss={metrics?.largestLoss || 0} currency={currency} />
      </CardContent>
    ),
    defaultLayout: { w: 4, h: 5, x: 8, y: 10, minW: 3, minH: 5, maxH: 5 },
  },
  'long-short-ratio': {
    id: 'long-short-ratio',
    title: 'Long / Short Ratio',
    description: 'Distribution of your long and short trades.',
    component: ({ metrics }) => (
      <CardContent className="p-4">
        <LongShortRatio longRatio={metrics?.longShortRatio?.longRatio || 0} shortRatio={metrics?.longShortRatio?.shortRatio || 0} longTrades={metrics?.longShortRatio?.longTrades || 0} shortTrades={metrics?.longShortRatio?.shortTrades || 0} />
      </CardContent>
    ),
    defaultLayout: { w: 4, h: 5, x: 8, y: 15, minW: 3, minH: 5, maxH: 5 },
  },
  'exit-analysis': {
    id: 'exit-analysis',
    title: 'Exit Analysis',
    description: 'Breakdown of how your trades are exited (SL, TP, manual, breakeven).',
    component: ({ metrics, NoDataMessage }) => (
      <CardContent className="h-full p-4">
        {metrics?.exitAnalysis && metrics.exitAnalysis.total > 0 ? <ExitAnalysisChart data={metrics.exitAnalysis} /> : <NoDataMessage />}
      </CardContent>
    ),
    defaultLayout: { w: 4, h: 10, x: 8, y: 25, minW: 3, minH: 8 },
  },
  'trading-mistakes': {
    id: 'trading-mistakes',
    title: 'Trading Mistakes Frequency',
    description: 'Frequency of different trading mistakes made.',
    component: ({ metrics }) => (
      <CardContent className="h-full p-4">
        <TradingMistakesChart data={metrics?.mistakeFrequency || []} />
      </CardContent>
    ),
    defaultLayout: { w: 12, h: 10, x: 0, y: 58, minW: 6, minH: 8 },
  },
  'daily-bias-heatmap': {
    id: 'daily-bias-heatmap',
    title: 'Daily Bias Heatmap',
    description: 'Track your daily directional bias for the last 7 days.',
    component: DailyBiasWidget,
    defaultLayout: { w: 6, h: 6, x: 0, y: 68, minW: 4, minH: 6 },
  },
  'calendar-heatmap': {
    id: 'calendar-heatmap',
    title: 'Profitability Heatmap',
    description: 'Visualize your daily trading performance over the last year.',
    component: ({ trades, currency }: any) => <CalendarHeatmapWidget trades={trades} currency={currency} />,
    defaultLayout: { w: 12, h: 8, x: 0, y: 74, minW: 6, minH: 6 },
  },
  'session-analysis': {
    id: 'session-analysis',
    title: 'Session Analysis',
    description: 'Breakdown of performance by trading session (UTC based).',
    component: ({ trades, currency }: any) => <SessionAnalysisWidget trades={trades} currency={currency} />,
    defaultLayout: { w: 6, h: 8, x: 0, y: 82, minW: 4, minH: 6 },
  },
};