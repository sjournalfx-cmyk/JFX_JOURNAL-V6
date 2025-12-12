
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { calculatePerformanceMetrics, formatCurrency, formatPercentage, calculatePnL } from '@/lib/trading-utils';
import { Trade, UserProfile } from '@/lib/types';
import { CheckCircledIcon, ExclamationTriangleIcon, ArrowUpIcon, BarChartIcon, DotIcon } from '@radix-ui/react-icons';
import { Lightbulb as LightBulbIcon } from 'lucide-react';
import { Chart } from 'chart.js/auto';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import Mistakes from '@/components/Mistakes'; // Import the new component
import MistakeFrequencyHeatmap from './MistakeFrequencyHeatmap';
import { useIsMobile } from '@/hooks/use-mobile';

interface DisciplineDashboardProps {
  trades: Trade[] | null;
  profile: UserProfile | null;
  isLoading: boolean;
}

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-card rounded-lg animate-fade-in">
    <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
      <DotIcon className="w-12 h-12 text-muted-foreground" />
    </div>
    <h3 className="text-xl font-semibold text-foreground mb-2">No Trades Yet</h3>
    <p className="text-muted-foreground mb-6 max-w-md">
      Start building your trading discipline by logging your first trade. Track your performance and improve your strategies.
    </p>
    <div className="flex flex-col sm:flex-row gap-3">
      <a
        href="/log-trade"
        className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
      >
        <ArrowUpIcon className="w-4 h-4 mr-2" />
        Log Your First Trade
      </a>
      <a
        href="/analytics"
        className="inline-flex items-center px-4 py-2 border border-border rounded-md hover:bg-muted transition-colors"
      >
        <BarChartIcon className="w-4 h-4 mr-2" />
        View Analytics
      </a>
    </div>
  </div>
);

const LoadingSkeleton = () => (
  <div className="space-y-8 animate-fade-in">
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-24" />
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            <Skeleton className="w-48 h-48 rounded-full mb-4" />
            <Skeleton className="h-4 w-32 mb-2" />
            <Skeleton className="h-4 w-24" />
          </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-80 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-36" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-80 w-full" />
        </CardContent>
      </Card>
    </section>
  </div>
);

export default function DisciplineDashboard({ trades, profile, isLoading }: DisciplineDashboardProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState('score');
  const mindsetChartRef = useRef<HTMLCanvasElement>(null);
  const adherenceChartRef = useRef<HTMLCanvasElement>(null);
  const radarChartRef = useRef<HTMLCanvasElement>(null);
  const isMobile = useIsMobile();

  const currency = profile?.currency || 'USD';

  const disciplineMetrics = React.useMemo(() => {
    if (!trades) return null;
    return calculatePerformanceMetrics(trades);
  }, [trades]);

  const mindsetData = React.useMemo(() => {
    if (!trades || !Array.isArray(trades)) {
      return { 
        labels: ['Confident', 'Neutral', 'Hesitant', 'Anxious', 'FOMO'], 
        data: [
          { net: 0, profit: 0, loss: 0 }, 
          { net: 0, profit: 0, loss: 0 }, 
          { net: 0, profit: 0, loss: 0 }, 
          { net: 0, profit: 0, loss: 0 }, 
          { net: 0, profit: 0, loss: 0 }
        ] 
      };
    }
    
    const mindsets = ['confident', 'neutral', 'hesitant', 'anxious', 'fomo'];
    const labels = ['Confident', 'Neutral', 'Hesitant', 'Anxious', 'FOMO'];
    const data = mindsets.map(mindset => {
      const filtered = trades.filter(t => t && t.mindset === mindset);
      const pnls = filtered.map(t => {
        try {
          return calculatePnL(t);
        } catch {
          return 0;
        }
      }).filter(pnl => isFinite(pnl));
      
      const profit = pnls.filter(p => p > 0).reduce((sum, p) => sum + p, 0);
      const loss = Math.abs(pnls.filter(p => p < 0).reduce((sum, p) => sum + p, 0));
      const net = profit - loss;
      return { 
        net: isFinite(net) ? net : 0, 
        profit: isFinite(profit) ? profit : 0, 
        loss: isFinite(loss) ? loss : 0 
      };
    });
    return { labels, data };
  }, [trades]);

  const adherenceData = React.useMemo(() => {
    if (!trades) return { labels: ['Followed Plan', 'Minor Deviation', 'Major Deviation', 'No Plan'], data: [{ net: 0, profit: 0, loss: 0 }, { net: 0, profit: 0, loss: 0 }, { net: 0, profit: 0, loss: 0 }, { net: 0, profit: 0, loss: 0 }] };
    const adherences = ['exact', 'minor', 'major', 'none'];
    const labels = ['Followed Plan', 'Minor Deviation', 'Major Deviation', 'No Plan'];
    const data = adherences.map(adherence => {
      const filtered = trades.filter(t => t.adherence === adherence);
      const pnls = filtered.map(t => t.pnl || 0);
      const profit = pnls.filter(p => p > 0).reduce((sum, p) => sum + p, 0);
      const loss = Math.abs(pnls.filter(p => p < 0).reduce((sum, p) => sum + p, 0));
      const net = profit - loss;
      return { net, profit, loss };
    });
    return { labels, data };
  }, [trades]);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && disciplineMetrics && trades && trades.length > 0) {
      const initializeCharts = async () => {
        
        // Mindset Bar Chart
        if (mindsetChartRef.current) {
          const existingChart = Chart.getChart(mindsetChartRef.current);
          if (existingChart) {
            existingChart.destroy();
          }
          new Chart(mindsetChartRef.current, {
            type: 'bar',
            data: {
              labels: mindsetData.labels,
              datasets: [{
                label: 'Total P/L',
                data: mindsetData.data.map(d => d.net),
                backgroundColor: [
                  'rgba(52, 211, 153, 0.6)', // green-dark
                  'rgba(156, 163, 175, 0.6)', // subtext-dark
                  'rgba(251, 191, 36, 0.6)', // yellow
                  'rgba(251, 146, 60, 0.6)', // orange
                  'rgba(248, 113, 113, 0.6)'  // red-dark
                ],
                borderColor: [
                  '#34D399',
                  '#9CA3AF',
                  '#FBBF24',
                  '#FB923C',
                  '#F87171'
                ],
                borderWidth: 1
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: false
                },
                tooltip: {
                  callbacks: {
                    label: function(context) {
                      const item = mindsetData.data[context.dataIndex];
                      return `Profit: ${formatCurrency(item.profit, currency)} Loss: ${formatCurrency(item.loss, currency)}`;
                    }
                  }
                }
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    color: darkMode ? '#9CA3AF' : '#6B7280'
                  },
                  grid: {
                    color: darkMode ? '#374151' : '#E5E7EB'
                  }
                },
                x: {
                  ticks: {
                    color: darkMode ? '#9CA3AF' : '#6B7280'
                  },
                   grid: {
                      display: false
                  }
                }
              }
            }
          });
        }

        // Adherence Bar Chart
        if (adherenceChartRef.current) {
          const existingChart = Chart.getChart(adherenceChartRef.current);
          if (existingChart) {
            existingChart.destroy();
          }
          new Chart(adherenceChartRef.current, {
            type: 'bar',
            data: {
              labels: adherenceData.labels,
              datasets: [{
                label: 'Total P/L',
                data: adherenceData.data.map(d => d.net),
                backgroundColor: [
                  'rgba(52, 211, 153, 0.6)', // green-dark
                  'rgba(99, 102, 241, 0.6)', // primary
                  'rgba(251, 146, 60, 0.6)', // orange
                  'rgba(248, 113, 113, 0.6)'  // red-dark
                ],
                borderColor: [
                  '#34D399',
                  '#6366F1',
                  '#FB923C',
                  '#F87171'
                ],
                borderWidth: 1
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: false
                },
                tooltip: {
                  callbacks: {
                    label: function(context) {
                      const item = adherenceData.data[context.dataIndex];
                      return `Profit: ${formatCurrency(item.profit, currency)} Loss: ${formatCurrency(item.loss, currency)}`;
                    }
                  }
                }
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    color: darkMode ? '#9CA3AF' : '#6B7280'
                  },
                  grid: {
                    color: darkMode ? '#374151' : '#E5E7EB'
                  }
                },
                x: {
                  ticks: {
                    color: darkMode ? '#9CA3AF' : '#6B7280'
                  },
                   grid: {
                      display: false
                  }
                }
              }
            }
          });
        }

        if (radarChartRef.current) {
          const existingChart = Chart.getChart(radarChartRef.current);
          if (existingChart) {
            existingChart.destroy();
          }
          new Chart(radarChartRef.current, {
            type: 'radar',
            data: {
              labels: mindsetData.labels,
              datasets: [{
                label: 'Net P/L by Mindset',
                data: mindsetData.data.map(d => d.net),
                fill: true,
                backgroundColor: 'rgba(99, 102, 241, 0.2)',
                borderColor: 'rgb(99, 102, 241)',
                pointBackgroundColor: 'rgb(99, 102, 241)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgb(99, 102, 241)'
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              elements: {
                line: {
                  borderWidth: 3
                }
              },
              scales: {
                r: {
                  angleLines: {
                    color: darkMode ? '#374151' : '#E5E7EB'
                  },
                  grid: {
                    color: darkMode ? '#374151' : '#E5E7EB'
                  },
                  pointLabels: {
                    color: darkMode ? '#9CA3AF' : '#6B7280',
                    font: {
                      size: 12
                    }
                  },
                  ticks: {
                    backdropColor: darkMode ? '#0F172A' : '#F9FAFB',
                    color: darkMode ? '#9CA3AF' : '#6B7280',
                  }
                }
              },
              plugins: {
                legend: {
                  display: false
                }
              }
            }
          });
        }

      };

      initializeCharts();
    }
  }, [darkMode, disciplineMetrics, trades, currency, adherenceData, mindsetData, view]);

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (!trades || trades.length === 0) {
    return <EmptyState />;
  }

  const tiltScore = disciplineMetrics?.tiltScore || 0;
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (tiltScore / 100) * circumference;

  const getTiltDescription = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Improvement';
  };

  const getTiltMessage = (score: number) => {
    if (score >= 80) return 'Your discipline score is strong. Keep up the good work and stay consistent with your plan.';
    if (score >= 60) return 'Your discipline is developing well. Focus on maintaining consistency in your trading approach.';
    if (score >= 40) return 'There\'s room for improvement in your discipline. Consider reviewing your trading plan adherence.';
    return 'Discipline is crucial for trading success. Focus on following your plan and managing emotions.';
  };

  const hasInsights = (disciplineMetrics?.revengeTradingCount && disciplineMetrics.revengeTradingCount > 0) ||
                      (disciplineMetrics?.fomoCost && disciplineMetrics.fomoCost > 0) ||
                      (disciplineMetrics?.planAdherenceBenefit && disciplineMetrics.planAdherenceBenefit > 0);

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-card p-6 rounded-lg shadow-sm flex flex-col items-center justify-center">
            <div className='flex items-center justify-between w-full'>
                <h3 className="text-xl font-semibold text-foreground">
                  {view === 'score' ? 'Tilt Score' : 'Performance Radar'}
                </h3>
                <div className="flex items-center space-x-2 sm:space-x-3">
                    <Label htmlFor="view-switch" className="text-base sm:text-sm text-muted-foreground mr-2">
                        {view === 'score' ? 'Score' : 'Radar'}
                    </Label>
                    <Switch
                        id="view-switch"
                        checked={view === 'radar'}
                        onCheckedChange={(checked) => setView(checked ? 'radar' : 'score')}
                        className="sm:scale-100 scale-125 origin-right"
                    />
                </div>
            </div>
            {view === 'score' ? (
                <>
                    <div className="relative w-48 h-48 my-4">
                        <svg className="w-full h-full" viewBox="0 0 100 100">
                        <circle className="text-muted/20" cx="50" cy="50" fill="transparent" r="45" stroke="currentColor" strokeWidth="10"></circle>
                        <circle className="text-primary progress-ring-circle" cx="50" cy="50" fill="transparent" r="45" stroke="currentColor" strokeDasharray="282.74" strokeDashoffset={strokeDashoffset} strokeWidth="10"></circle>
                        </svg>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                        <p className="text-4xl font-bold text-primary">{tiltScore.toFixed(0)}<span className="text-2xl text-muted-foreground">/100</span></p>
                        <p className="text-sm text-muted-foreground">{getTiltDescription(tiltScore)}</p>
                        </div>
                    </div>
                    <p className="text-center text-muted-foreground">{getTiltMessage(tiltScore)}</p>
                </>
            ) : (
                <div className="w-full h-64 mt-4">
                    <canvas ref={radarChartRef}></canvas>
                </div>
            )}
        </div>
        <div className="lg:col-span-2 bg-card p-6 rounded-lg shadow-sm">
          <h3 className="text-xl font-semibold mb-4 text-foreground">Key Insights &amp; Warnings</h3>
          <div className="space-y-4">
            {disciplineMetrics?.revengeTradingCount && disciplineMetrics.revengeTradingCount > 0 ? (
              <div className="flex items-start p-4 rounded-lg bg-destructive/10 border-l-4 border-destructive">
                <ExclamationTriangleIcon className="text-destructive mr-4 w-5 h-5" />
                <div>
                  <h4 className="font-semibold text-foreground">Revenge Trading Pattern Detected</h4>
                  <p className="text-sm text-muted-foreground">You have a tendency to enter larger trades immediately after a loss. This pattern has cost you an average of <span className="font-bold text-destructive">{formatCurrency(-Math.abs(disciplineMetrics.revengeTradingCount), currency)} per revenge trade</span>. Consider taking a break after a losing trade.</p>
                </div>
              </div>
            ) : null}
            {disciplineMetrics?.fomoCost && disciplineMetrics.fomoCost > 0 ? (
              <div className="flex items-start p-4 rounded-lg bg-yellow-400/10 border-l-4 border-yellow-400">
                <LightBulbIcon className="text-yellow-500 mr-4 w-5 h-5" />
                <div>
                  <h4 className="font-semibold text-foreground">Cost of FOMO</h4>
                  <p className="text-sm text-muted-foreground">Trades marked with &apos;FOMO&apos; mindset underperform by <span className="font-bold text-yellow-600">{formatPercentage(disciplineMetrics.fomoCost)}</span> compared to trades where you felt &apos;Confident&apos;. Sticking to your setup criteria is crucial.</p>
                </div>
              </div>
            ) : null}
            {disciplineMetrics?.planAdherenceBenefit && disciplineMetrics.planAdherenceBenefit > 0 ? (
              <div className="flex items-start p-4 rounded-lg bg-success/10 border-l-4 border-success">
                <CheckCircledIcon className="text-success mr-4 w-5 h-5" />
                <div>
                  <h4 className="font-semibold text-foreground">Plan Adherence Pays Off</h4>
                  <p className="text-sm text-muted-foreground">When you follow your plan exactly, your win rate increases by <span className="font-bold text-success">{formatPercentage(disciplineMetrics.planAdherenceBenefit)}</span>. Your discipline is directly correlated with profitability.</p>
                </div>
              </div>
            ) : null}
            {!hasInsights && (
              <div className="flex items-start p-4 rounded-lg bg-primary/10 border-l-4 border-primary">
                <CheckCircledIcon className="text-primary mr-4 w-5 h-5" />
                <div>
                  <h4 className="font-semibold text-foreground">Great Discipline!</h4>
                  <p className="text-sm text-muted-foreground">Our analysis did not find significant discipline issues like revenge trading or FOMO. Keep up the consistent and planned trading. Continue to monitor your habits to maintain this high standard.</p>
                </div>
              </div>
             )}
          </div>
        </div>
      </section>
      <section>
        {!isMobile && trades && trades.length > 0 && <MistakeFrequencyHeatmap trades={trades} />}
      </section>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-card p-6 rounded-lg shadow-sm">
          <h3 className="text-xl font-semibold mb-4 text-foreground">P/L by Mindset</h3>
          <div className="h-80">
            <canvas ref={mindsetChartRef}></canvas>
          </div>
        </div>
        <div className="bg-card p-6 rounded-lg shadow-sm">
          <h3 className="text-xl font-semibold mb-4 text-foreground">P/L by Plan Adherence</h3>
          <div className="h-80">
            <canvas ref={adherenceChartRef}></canvas>
          </div>
        </div>
      </section>
       <section className="grid grid-cols-1 gap-8">
        {trades && trades.length > 0 && <Mistakes trades={trades} profile={profile} />}
      </section>
    </div>
  );
}
