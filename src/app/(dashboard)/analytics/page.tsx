
'use client';

import CustomizableAnalyticsDashboard from '@/components/analytics/CustomizableAnalyticsDashboard';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MixerHorizontalIcon } from '@radix-ui/react-icons';
import AnalyticsSkeleton from '@/components/analytics-skeleton';
import { timeframes } from '@/lib/firebase/firestore-service';
import { useAnalyticsData } from '@/hooks/use-analytics-data';
import { useUserStatsStore } from '@/store/user-stats';
import { useUserDataStore } from '@/store/useUserDataStore';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import { getWeeklyPnlAndDrawdown } from '@/lib/trading-utils';
import { useIsMobile } from '@/hooks/use-mobile';
import MobileAnalyticsDashboard from '@/components/analytics/MobileAnalyticsDashboard';
import { DailyBias } from '@/lib/types';
import { ExportAnalyticsButton } from '@/components/analytics/ExportAnalyticsButton';

export default function AnalyticsPage() {
  const { profile, isLoading: isUserLoading } = useUserDataStore();
  const {
    trades,
    currency,
    filteredTrades,
    uniqueStrategies,
    uniquePairs,
    isLoading: isAnalyticsLoading,
    filters,
    setters,
    error,
  } = useAnalyticsData();
  const { metrics } = useUserStatsStore();
  const isMobile = useIsMobile();
  const [dailyBias, setDailyBias] = useState<DailyBias[]>([]);

  const isLoading = isUserLoading || isAnalyticsLoading;

  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  const handleUpdateBias = (newBias: DailyBias) => {
    setDailyBias(prev => {
      const exists = prev.find(b => b.date === newBias.date);
      if (exists) {
        return prev.map(b => b.date === newBias.date ? newBias : b);
      }
      return [...prev, newBias];
    });
  };

  if (error) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <ExclamationTriangleIcon className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load analytics data. Please try again later.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const winningTrades = metrics?.totalTrades ? Math.round(metrics.totalTrades * (metrics.winRate / 100)) : 0;
  const losingTrades = metrics?.totalTrades ? metrics.totalTrades - winningTrades - (metrics.breakevenTrades || 0) : 0;
  const performanceByPairData = metrics?.performanceByPair || [];
  const winLossBySetupData = metrics?.winLossBySetup || [];
  const weeklyPnlData = getWeeklyPnlAndDrawdown(filteredTrades, profile?.accountBalance);

  const filteredUniqueStrategies = uniqueStrategies.filter((strategy): strategy is string => strategy !== undefined);

  const dashboardProps = {
    trades: trades || [],
    currency,
    filteredTrades,
    uniqueStrategies: filteredUniqueStrategies,
    uniquePairs,
    metrics,
    winningTrades,
    losingTrades,
    performanceByPairData,
    winLossBySetupData,
    weeklyPnlData,
    profile,
    dailyBias,
    onUpdateBias: handleUpdateBias,
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2">
              <MixerHorizontalIcon className="h-5 w-5" /> Filters
            </div>
            <ExportAnalyticsButton trades={filteredTrades} metrics={metrics} currency={currency} />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="timeframe">Timeframe</label>
              <Select value={filters.timeframeFilter} onValueChange={setters.setTimeframeFilter}>
                <SelectTrigger id="timeframe" className="hover:border-primary/50 transition-colors"><SelectValue placeholder="All Time" /></SelectTrigger>
                <SelectContent>
                  {Object.keys(timeframes).map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="currency-pair">Currency Pair</label>
              <Select value={filters.pairFilter} onValueChange={setters.setPairFilter}>
                <SelectTrigger id="currency-pair" className="hover:border-primary/50 transition-colors"><SelectValue placeholder="All Pairs" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Pairs</SelectItem>
                  {uniquePairs.map(pair => <SelectItem key={pair as string} value={pair as string}>{pair}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="strategy-filter">Strategy</label>
              <Select value={filters.strategyFilter} onValueChange={setters.setStrategyFilter}>
                <SelectTrigger id="strategy-filter" className="hover:border-primary/50 transition-colors"><SelectValue placeholder="All Strategies" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Strategies</SelectItem>
                  {filteredUniqueStrategies.map(strategy => <SelectItem key={strategy as string} value={strategy as string}>{strategy}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              className="col-span-1 hover:bg-accent transition-colors"
              onClick={() => {
                setters.setPairFilter('all');
                setters.setStrategyFilter('all');
                setters.setTimeframeFilter('ALL');
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {isMobile ? (
        <MobileAnalyticsDashboard {...dashboardProps} />
      ) : (
        <CustomizableAnalyticsDashboard {...dashboardProps} />
      )}
    </div>
  );
}
