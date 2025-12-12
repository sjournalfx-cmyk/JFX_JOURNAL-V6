
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Trade, UserProfile } from '@/lib/types';
import { Timestamp } from 'firebase/firestore';
import { getUserTradesQuery, getUserProfileDocRef, timeframes } from '@/lib/firebase/firestore-service';
import { useFirebase } from '@/firebase';
import { useUserStatsStore } from '@/store/user-stats';
import { useUserDataStore } from '@/store/useUserDataStore';

export const useAnalyticsData = () => {
  const { profile, trades: allTrades, isLoading: dataLoading, error } = useUserDataStore();
  const [strategyFilter, setStrategyFilter] = useState<string>('all');
  const [pairFilter, setPairFilter] = useState<string>('all');
  const [timeframeFilter, setTimeframeFilter] = useState<string>('ALL');
  const { setTrades, calculateMetrics } = useUserStatsStore();

  const currency = profile?.currency || 'USD';

  const filteredTrades = useMemo(() => {
    if (!allTrades || !Array.isArray(allTrades)) return [];
    const now = new Date();
    return allTrades.filter((trade: Trade) => {
        if (!trade) return false;
        const matchesStrategy = strategyFilter === 'all' || trade.tradingStrategy === strategyFilter;
        const matchesPair = pairFilter === 'all' || trade.currencyPair === pairFilter;
        
        // Safe date parsing
        let tradeTime = 0;
        try {
          if (trade.dateTime) {
            if (trade.dateTime instanceof Timestamp) {
              tradeTime = trade.dateTime.toMillis();
            } else {
              const date = new Date(trade.dateTime);
              tradeTime = isNaN(date.getTime()) ? 0 : date.getTime();
            }
          }
        } catch {
          tradeTime = 0;
        }
        
        const matchesTimeframe = timeframeFilter === 'ALL' || (tradeTime > 0 && (now.getTime() - tradeTime) <= (timeframes[timeframeFilter] || 0));
        return matchesStrategy && matchesPair && matchesTimeframe;
    });
  }, [allTrades, strategyFilter, pairFilter, timeframeFilter]);

  useEffect(() => {
    if (profile) {
      setTrades(filteredTrades);
      calculateMetrics(profile.accountBalance);
    }
  }, [filteredTrades, setTrades, calculateMetrics, profile]);
  
  const uniqueStrategies = useMemo(() => {
    if (!allTrades || !Array.isArray(allTrades)) return [];
    return Array.from(new Set(
      allTrades
        .filter((t: Trade) => t && t.tradingStrategy)
        .map((t: Trade) => t.tradingStrategy)
        .filter(Boolean)
    ));
  }, [allTrades]);
  
  const uniquePairs = useMemo(() => {
    if (!allTrades || !Array.isArray(allTrades)) return [];
    return Array.from(new Set(
      allTrades
        .filter((t: Trade) => t && t.currencyPair)
        .map((t: Trade) => t.currencyPair)
        .filter(Boolean)
    ));
  }, [allTrades]);

  return {
    trades: allTrades,
    currency,
    filteredTrades,
    uniqueStrategies,
    uniquePairs,
    isLoading: dataLoading,
    error,
    filters: {
      strategyFilter,
      pairFilter,
      timeframeFilter,
    },
    setters: {
      setStrategyFilter,
      setPairFilter,
      setTimeframeFilter,
    },
  };
};
