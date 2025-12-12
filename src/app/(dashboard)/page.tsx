
'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import { getWeeklyPerformance, formatCurrency, formatPercentage } from '@/lib/trading-utils';
import { Trade, UserProfile } from '@/lib/types';
import TradingAchievements from '@/components/TradingAchievements';
import EconomicCalendarWidget from '@/components/EconomicCalendarWidget';
import {
  PieChartIcon,
  TriangleDownIcon,
  TriangleUpIcon,
  ShuffleIcon,
  BarChartIcon,
  MinusCircledIcon,
  PlusCircledIcon,
  PlayIcon,
  ReloadIcon,
  InfoCircledIcon,
  ChevronDownIcon,
  QuestionMarkCircledIcon
} from '@radix-ui/react-icons';
import { Lightbulb as LightBulbIcon } from 'lucide-react';
import { useFirebase, useDoc, useCollection, useMemoFirebase } from '@/firebase/provider';
import { getUserTradesQuery, getUserProfileDocRef } from '@/lib/firebase/firestore-service';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import NewsWidget from '@/components/NewsWidget';
import { ThemeType } from '@/components/ThemeSelector';
import { useUserStatsStore } from '@/store/user-stats';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import Tour, { TourHandle } from '@/components/tour/Tour';
import { dashboardTourSteps } from '@/lib/tour-steps';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import SessionClock from '@/components/SessionClock';

const StatCard = ({
  title,
  value,
  icon,
  subtext,
  valueColor,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  subtext?: string;
  valueColor?: string;
}) => (
  <Card className="p-4 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-primary/20">
    <div className="flex items-center justify-between text-muted-foreground mb-3 sm:mb-4">
      <span className="font-semibold text-sm sm:text-base">{title}</span>
      <div className="text-muted-foreground/60">{icon}</div>
    </div>
    <p className={`text-2xl sm:text-3xl md:text-4xl font-bold ${valueColor || 'text-foreground'}`}>{value}</p>
    {subtext && (
      <p className="text-xs sm:text-sm text-muted-foreground/80 mt-1 font-medium">{subtext}</p>
    )}
  </Card>
);

const DayPerformanceCard = ({
  day,
  pnl,
  trades,
}: {
  day: string;
  pnl: string;
  trades: number;
}) => (
  <Card className="p-4 sm:p-6 transition-all duration-200 hover:shadow-md hover:border-primary/20">
    <p className="font-semibold text-muted-foreground mb-2 text-sm sm:text-base">{day}</p>
    <p className={`text-2xl sm:text-3xl font-bold my-2 ${pnl.includes('-') ? 'text-destructive' : 'text-success'}`}>{pnl}</p>
    <p className="text-xs sm:text-sm text-muted-foreground/80 font-medium">{trades} {trades === 1 ? 'trade' : 'trades'}</p>
  </Card>
);

const generateKeyInsights = (metrics: any, trades: Trade[], profile: UserProfile | null, currency: string) => {
  const insights = [];
  const currencySymbol = profile?.defaultSymbol || '$';

  if (!metrics || !trades.length) {
    return ["Start trading to unlock personalized insights!"];
  }

  // Win Rate Insights
  if (metrics.winRate > 70) {
    insights.push(`🎯 Excellent win rate of ${formatPercentage(metrics.winRate)}! You're consistently profitable.`);
  } else if (metrics.winRate < 40) {
    insights.push(`⚠️ Win rate of ${formatPercentage(metrics.winRate)} needs improvement. Focus on trade quality over quantity.`);
  }

  // Profit Factor
  if (metrics.profitFactor > 2) {
    insights.push(`💰 Outstanding profit factor of ${metrics.profitFactor.toFixed(2)}! Your winners significantly outpace losses.`);
  } else if (metrics.profitFactor < 1) {
    insights.push(`⚠️ Profit factor below 1 (${metrics.profitFactor.toFixed(2)}). Focus on cutting losses and letting profits run.`);
  }

  // Drawdown Warning
  const drawdownPercent = metrics.maxDrawdown;
  if (drawdownPercent > 20) {
    insights.push(`🚨 High drawdown (${formatPercentage(drawdownPercent)}). Consider taking a break or reducing risk.`);
  }

  return insights.length > 0 ? insights : ["Keep trading consistently to unlock more detailed insights!"];
};

const dailyInsights = [
  "\"Big expectations lead to big frustrations.\" - Brett Steenbarger",
  "\"The market is a device for transferring money from the impatient to the patient.\" - Warren Buffett",
  "\"Risk comes from not knowing what you're doing.\" - Warren Buffett",
  "\"The goal of a successful trader is to make the best trades. Money is secondary.\" - Alexander Elder",
  "\"Trading is a waiting game. Wait for the right opportunity.\" - Jesse Lauriston Livermore",
];


export default function Home() {
  const { user, isLoading: userLoading } = useFirebase();
  const [theme, setTheme] = useState<ThemeType>('light');
  const { trades, metrics, setTrades, calculateMetrics } = useUserStatsStore();
  const [openAccordion, setOpenAccordion] = useState<string>('item-1');
  const tourRef = useRef<TourHandle>(null);


  const tradesQuery = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return getUserTradesQuery(null, user.uid);
  }, [user?.uid]);
  const { data: firebaseTrades, isLoading: loadingTrades } = useCollection<Trade>(tradesQuery);

  const profileDocRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return getUserProfileDocRef(null, user.uid);
  }, [user?.uid]);
  const { data: profile, isLoading: loadingProfile } = useDoc<UserProfile>(profileDocRef);

  useEffect(() => {
    if (firebaseTrades) {
      setTrades(firebaseTrades);
      calculateMetrics();
    }
  }, [firebaseTrades, setTrades, calculateMetrics]);

  useEffect(() => {
    const savedState = localStorage.getItem('keyMetricsAccordionState');
    if (savedState) {
        setOpenAccordion(savedState);
    }
  }, []);

  const handleAccordionChange = (value: string) => {
    setOpenAccordion(value);
    localStorage.setItem('keyMetricsAccordionState', value);
  };

  const handleTourStart = () => {
    tourRef.current?.start();
  };

  const isLoading = userLoading || loadingTrades || loadingProfile;

  const currency = profile?.currency || 'USD';

  const weeklyPerformance = useMemo(() => {
    if (!trades) return [];
    return getWeeklyPerformance(trades, currency);
  }, [trades, currency]);

  const keyMetrics = useMemo(() => {
    if (!metrics) {
      return Array(14).fill({}).map((_, i) => ({ title: `Metric ${i+1}`, value: 'N/A', icon: <BarChartIcon /> }));
    }

    const initialBalance = profile?.accountBalance || 10000;
    const currentBalance = initialBalance + metrics.totalPnL;

    return [
      { title: 'Total P/L', value: formatCurrency(metrics.totalPnL, currency), icon: <BarChartIcon />, valueColor: metrics.totalPnL >= 0 ? 'text-success' : 'text-destructive' },
      { title: 'Win Rate', value: formatPercentage(metrics.winRate), icon: <PieChartIcon />, valueColor: 'text-success' },
      { title: 'Total Trades', value: metrics.totalTrades.toString(), icon: <InfoCircledIcon /> },
      { title: 'Profit Factor', value: metrics.profitFactor === Infinity ? '∞' : metrics.profitFactor.toFixed(2), icon: <PieChartIcon />, subtext: metrics.profitFactor > 1 ? 'Profitable' : 'Not profitable' },
      { title: 'Max Drawdown', value: formatPercentage(metrics.maxDrawdown), icon: <TriangleDownIcon />, valueColor: 'text-destructive' },
      { title: 'Consecutive Wins', value: metrics.consecutiveWins.toString(), icon: <TriangleUpIcon />, valueColor: 'text-success' },
      { title: 'Consecutive Losses', value: metrics.consecutiveLosses.toString(), icon: <TriangleDownIcon />, valueColor: 'text-destructive' },
      { title: 'Avg. R:R Ratio', value: metrics.avgRRRatio.toFixed(2), icon: <ShuffleIcon /> },
      { title: 'Starting Balance', value: formatCurrency(initialBalance, currency), icon: <PlayIcon /> },
      { title: 'Current Balance', value: formatCurrency(currentBalance, currency), icon: <InfoCircledIcon /> },
      { title: 'Gross Profit', value: formatCurrency(metrics.grossProfit, currency), icon: <PlusCircledIcon />, valueColor: 'text-success' },
      { title: 'Gross Loss', value: formatCurrency(metrics.grossLoss, currency), icon: <MinusCircledIcon />, valueColor: 'text-destructive' },
      { title: 'Sharpe Ratio', value: metrics.sharpeRatio.toFixed(2), icon: <BarChartIcon />, subtext: 'Risk-adjusted return' },
      { title: 'Sortino Ratio', value: metrics.sortinoRatio.toFixed(2), icon: <BarChartIcon />, subtext: 'Downside risk-adjusted' },
    ];
  }, [metrics, profile, currency]);

  const keyInsights = useMemo(() => {
    if (!metrics || !trades || !profile) return [];
    return generateKeyInsights(metrics, trades, profile, currency);
  }, [metrics, trades, profile, currency]);

  const dailyInsight = useMemo(() => dailyInsights[Math.floor(Math.random() * dailyInsights.length)], []);

  useEffect(() => {
    const getCurrentTheme = () => {
      if (document.documentElement.classList.contains('dark')) return 'dark';
      if (document.documentElement.classList.contains('theme-solar-flare')) return 'solar-flare';
      if (document.documentElement.classList.contains('theme-ocean-deep')) return 'ocean-deep';
      return 'light';
    };
    setTheme(getCurrentTheme());
    const observer = new MutationObserver(() => setTheme(getCurrentTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Tour ref={tourRef} steps={dashboardTourSteps} tourFlag="hasCompletedDashboardTour" />
      {isLoading ? <ReloadIcon className="mx-auto my-12 h-10 w-10 animate-spin text-primary" /> : (
        <div className="space-y-6 md:space-y-10">
          <div className="flex justify-between items-center">
             <div>
             </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleTourStart}
                    className='h-10 w-10'
                  >
                    <QuestionMarkCircledIcon className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Show me around the dashboard</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Card className="p-6 md:p-8 flex items-center space-x-4 md:space-x-6 dashboard-welcome">
            <div className="bg-primary text-white p-3 md:p-4 rounded-xl shadow-lg">
              <LightBulbIcon className="h-5 w-5 md:h-6 md:w-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-primary text-lg md:text-xl">Daily Insight</h3>
              <p className="text-foreground/90 text-base md:text-lg leading-relaxed">
                {dailyInsight}
              </p>
            </div>
          </Card>
          
          {keyInsights.length > 0 && (
            <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
              <AccordionItem value="item-1" className="border-none">
                <Card className="border-amber-500/20 bg-amber-50/50 dark:bg-amber-950/20">
                    <AccordionTrigger className="w-full p-4 md:p-6 hover:no-underline">
                        <div className="flex items-center space-x-4">
                            <div className="bg-amber-500 text-white p-3 rounded-xl shadow-lg flex-shrink-0">
                            <TriangleUpIcon className="h-5 w-5 md:h-6 md:w-6" />
                            </div>
                            <div className="flex-1 text-left">
                            <h3 className="font-bold text-amber-600 dark:text-amber-400 text-lg md:text-xl">Key Insights & Warnings</h3>
                            <p className="text-muted-foreground text-sm">Personalized analysis based on your trading data</p>
                            </div>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="p-4 md:p-6 pt-0">
                        <div className="space-y-4">
                            {keyInsights.map((insight, index) => (
                            <Card key={index} className="p-4 bg-background">
                                <p className="text-foreground/90 leading-relaxed">{insight}</p>
                            </Card>
                            ))}
                        </div>
                    </AccordionContent>
                </Card>
              </AccordionItem>
            </Accordion>
          )}
          <SessionClock isDarkMode={theme === 'dark'} />
          <div className="md:hidden">
            <Carousel opts={{ loop: true }}>
              <CarouselContent>
                <CarouselItem>
                  <TradingAchievements trades={trades} profile={profile} isLoading={false} />
                </CarouselItem>
              </CarouselContent>
            </Carousel>
          </div>

          <div className="hidden md:block">
            <section className="mb-12">
              <TradingAchievements trades={trades} profile={profile} isLoading={false} />
            </section>
          </div>


          <section className="mb-8 key-metrics">
            <h3 className="text-xl sm:text-2xl font-semibold mb-4 sm:mb-6 text-foreground">
              This Week's Performance
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
              {weeklyPerformance.map((perf) => (
                <DayPerformanceCard
                  key={perf.day}
                  day={perf.day}
                  pnl={perf.pnl}
                  trades={perf.trades}
                />
              ))}
            </div>
          </section>

          <section>
            {/* Mobile View with Accordion */}
            <div className="md:hidden">
                 <Accordion type="single" collapsible value={openAccordion} onValueChange={handleAccordionChange}>
                    <AccordionItem value="item-1" className="border-b-0">
                        <AccordionTrigger className="hover:no-underline text-3xl font-bold text-foreground py-4">
                            Key Metrics
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="grid grid-cols-1 gap-6">
                                {keyMetrics.map((metric) => (
                                    <StatCard
                                        key={metric.title}
                                        title={metric.title}
                                        value={metric.value}
                                        icon={metric.icon}
                                        subtext={metric.subtext}
                                        valueColor={metric.valueColor}
                                    />
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
                <h3 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 text-foreground">
                    Key Metrics
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                    {keyMetrics.map((metric) => (
                        <StatCard
                            key={metric.title}
                            title={metric.title}
                            value={metric.value}
                            icon={metric.icon}
                            subtext={metric.subtext}
                            valueColor={metric.valueColor}
                        />
                    ))}
                </div>
            </div>
          </section>
          
          <div className="hidden md:block">
            <section className="mb-12">
              <h3 className="text-2xl font-semibold mb-6 text-foreground">
                Market Information
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                  <CardHeader><CardTitle>Economic Calendar</CardTitle></CardHeader>
                  <CardContent className="h-[550px]">
                    <EconomicCalendarWidget theme={theme} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Top Stories</CardTitle></CardHeader>
                  <CardContent>
                    <NewsWidget theme={theme} />
                  </CardContent>
                </Card>
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
