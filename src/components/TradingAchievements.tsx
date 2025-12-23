
'use client';

import React, { useMemo, useEffect } from 'react';
import { Trade, UserProfile } from '@/lib/types';
import { calculatePnL, formatCurrency, calculateAvgRRRatio } from '@/lib/trading-utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, ShieldCheck, TrendingUp, Lock, Award, Flame, Star, Activity, Zap, ShieldAlert, Goal } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useSupabase } from '@/lib/supabase/provider';
import { createNotification } from '@/lib/storage/notification-storage-service';
import { updateUserProfile } from '@/lib/storage/profile-storage-service';

interface BadgeInfo {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  earned: boolean;
  points: number;
}

const AchievementCard = ({ title, value, isCurrency = false, currencyCode }: { title: string, value: string | number, isCurrency?: boolean, currencyCode?: string }) => (
  <Card className="bg-card text-center p-4 shadow-sm">
    <p className="text-2xl font-bold text-primary">{isCurrency ? formatCurrency(Number(value), currencyCode || 'USD') : value}</p>
    <p className="text-sm text-muted-foreground">{title}</p>
  </Card>
);

interface TradingAchievementsProps {
  trades: Trade[] | null;
  profile: UserProfile | null;
  isLoading: boolean;
}

export default function TradingAchievements({ trades, profile, isLoading }: TradingAchievementsProps) {
  const { user } = useSupabase();
  const currencyCode = profile?.currency || 'USD';

  const { totalTrades, winningTrades, winRate, totalProfit, avgRR, maxDrawdown } = useMemo(() => {
    if (!trades) {
      return { totalTrades: 0, winningTrades: 0, winRate: 0, totalProfit: 0, avgRR: 0, maxDrawdown: 0 };
    }
    const total = trades.length;
    const winners = trades.filter(t => calculatePnL(t) > 0).length;
    const rate = total > 0 ? (winners / total) * 100 : 0;
    const profit = trades.reduce((acc, t) => acc + calculatePnL(t), 0);
    const avgRRRatio = calculateAvgRRRatio(trades);
    let peak = profile?.accountBalance || 0;
    let maxDD = 0;
    let runningEquity = peak;

    trades.forEach(t => {
      const pnl = calculatePnL(t);
      runningEquity += pnl;
      if (runningEquity > peak) {
        peak = runningEquity;
      }
      const drawdown = peak > 0 ? (peak - runningEquity) / peak : 0;
      if (drawdown > maxDD) {
        maxDD = drawdown;
      }
    });
    return {
      totalTrades: total,
      winningTrades: winners,
      winRate: rate,
      totalProfit: profit,
      avgRR: avgRRRatio,
      maxDrawdown: maxDD,
    };
  }, [trades, profile]);

  const badges: BadgeInfo[] = useMemo(() => [
    {
      id: 'consistentWinner',
      name: 'Consistent Winner',
      description: '10 consecutive winning trades',
      icon: <Trophy className="h-6 w-6 text-yellow-400" />,
      earned: (() => {
        if (!trades) return false;
        let consecutiveWins = 0;
        for (const trade of trades) {
          if (calculatePnL(trade) > 0) {
            consecutiveWins++;
            if (consecutiveWins >= 10) return true;
          } else {
            consecutiveWins = 0;
          }
        }
        return false;
      })() || false,
      points: 50,
    },
    {
      id: 'riskManager',
      name: 'Risk Manager',
      description: 'Maintained risk below 2% for 50 trades',
      icon: <ShieldCheck className="h-6 w-6 text-blue-400" />,
      earned: !!(trades && trades.length >= 50 && trades.slice(-50).every(t => t.riskPercentage && t.riskPercentage < 2)),
      points: 100,
    },
    {
      id: 'momentumRider',
      name: 'Momentum Rider',
      description: 'Achieved a 5:1 R:R trade',
      icon: <TrendingUp className="h-6 w-6 text-purple-400" />,
      earned: !!(trades && trades.some(t => {
        if (!t.stopLoss || !t.takeProfit) return false;
        const potentialRisk = Math.abs(t.entryPrice - t.stopLoss);
        const potentialReward = Math.abs(t.takeProfit - t.entryPrice);
        return potentialRisk > 0 && (potentialReward / potentialRisk) >= 5;
      })),
      points: 75,
    },
    {
      id: 'seasonedTrader',
      name: 'Seasoned Trader',
      description: 'Log 500 total trades',
      icon: <Award className="h-6 w-6 text-indigo-400" />,
      earned: totalTrades >= 500,
      points: 200,
    },
    {
      id: 'thePhoenix',
      name: 'The Phoenix',
      description: 'Recover from a 5% drawdown',
      icon: <Flame className="h-6 w-6 text-orange-400" />,
      earned: maxDrawdown >= 0.05,
      points: 100,
    },
    {
      id: 'specialist',
      name: 'Specialist',
      description: '10 profitable trades on a single pair',
      icon: <Star className="h-6 w-6 text-pink-400" />,
      earned: (() => {
        if (!trades) return false;
        const pairs = trades.reduce((acc, t) => {
          if (calculatePnL(t) > 0) {
            acc[t.currencyPair] = (acc[t.currencyPair] || 0) + 1;
          }
          return acc;
        }, {} as Record<string, number>);
        return Object.values(pairs).some(count => count >= 10);
      })(),
      points: 50,
    },
    {
      id: 'theSniper',
      name: 'The Sniper',
      description: 'Achieve a 10:1 R:R trade',
      icon: <Zap className="h-6 w-6 text-teal-400" />,
      earned: !!(trades && trades.some(t => {
        if (!t.stopLoss || !t.takeProfit) return false;
        const potentialRisk = Math.abs(t.entryPrice - t.stopLoss);
        const potentialReward = Math.abs(t.takeProfit - t.entryPrice);
        return potentialRisk > 0 && (potentialReward / potentialRisk) >= 10;
      })),
      points: 150,
    },
    {
      id: 'marketMaster',
      name: 'Market Master',
      description: 'Trade during a high-impact news event',
      icon: <Activity className="h-6 w-6 text-red-400" />,
      earned: !!(trades && trades.some(t => t.isHighImpactNews)),
      points: 200,
    },
    {
      id: 'theMarathoner',
      name: 'The Marathoner',
      description: 'Hold a profitable trade for > 7 days',
      icon: <Goal className="h-6 w-6 text-green-400" />,
      earned: !!(trades && trades.some(t => t.holdingPeriodDays && t.holdingPeriodDays > 7 && calculatePnL(t) > 0)),
      points: 75,
    },
    {
      id: 'riskAverse',
      name: 'Risk Averse',
      description: '25 consecutive trades with < 1% risk',
      icon: <ShieldAlert className="h-6 w-6 text-gray-400" />,
      earned: (() => {
        if (!trades) return false;
        let consecutiveSafeTrades = 0;
        for (const trade of trades) {
          if (trade.riskPercentage && trade.riskPercentage < 1) {
            consecutiveSafeTrades++;
            if (consecutiveSafeTrades >= 25) return true;
          } else {
            consecutiveSafeTrades = 0;
          }
        }
        return false;
      })(),
      points: 125,
    }

  ], [trades, totalTrades, maxDrawdown]);

  const points = useMemo(() => {
    return badges.reduce((acc, badge) => badge.earned ? acc + badge.points : acc, 0);
  }, [badges]);

  useEffect(() => {
    if (!user || !profile || badges.length === 0) return;

    const earnedBadges = profile.achievements || {};
    const updatedAchievements = { ...earnedBadges };
    let changed = false;

    badges.forEach(badge => {
      if (badge.earned && !earnedBadges[badge.id]) {
        // New achievement unlocked
        changed = true;
        updatedAchievements[badge.id] = true;

        createNotification(null, user.id, {
          title: 'New Achievement Unlocked!',
          message: `You've earned the "${badge.name}" badge.`,
          type: 'success',
          category: 'motivational',
          icon: 'Award',
        });
      }
    });

    if (changed) {
      updateUserProfile(user.id, { achievements: updatedAchievements });
    }
  }, [badges, profile, user]);


  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trading Achievements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
            <div>
              <Skeleton className="h-6 w-32 mb-3" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(10)].map((_, i) => <Skeleton key={i} className="h-32" />)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!trades) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trading Achievements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">No trades found</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trading Achievements</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <AchievementCard title="Win Rate" value={`${winRate.toFixed(0)}%`} />
          <AchievementCard title="Total Trades" value={totalTrades || 0} />
          <AchievementCard title="Avg. R:R" value={`${avgRR.toFixed(1)}:1`} />
          <AchievementCard title="Total Profit" value={totalProfit ? totalProfit.toFixed(2) : '0.00'} isCurrency currencyCode={currencyCode} />
          <AchievementCard title="Total Points" value={points} />
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-3">Badges</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {badges.map(badge => (
              <Card key={badge.name} className={cn(
                "p-4 flex flex-col items-center justify-center text-center transition-all",
                badge.earned ? 'bg-card border-primary shadow-sm' : 'bg-muted/60'
              )}>
                <div className={cn("mb-2", !badge.earned && 'opacity-30')}>{badge.icon}</div>
                <h4 className={cn("font-semibold text-sm", !badge.earned && 'text-muted-foreground')}>{badge.name}</h4>
                <p className={cn("text-xs text-muted-foreground", !badge.earned && 'opacity-80')}>{badge.description}</p>
                {!badge.earned && <Lock className="w-4 h-4 absolute top-2 right-2 text-muted-foreground/50" />}
              </Card>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
