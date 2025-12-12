

import { Trade, UserProfile, PerformanceMetrics, ExitAnalysis } from './types';
import { Timestamp } from 'firebase/firestore';
import { startOfWeek, endOfWeek, eachWeekOfInterval, format, subWeeks } from 'date-fns';

export const commonCurrencyPairs = [
  "EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "USD/CAD", "NZD/USD",
  "EUR/GBP", "EUR/JPY", "EUR/CHF", "EUR/AUD", "EUR/CAD", "EUR/NZD",
  "GBP/JPY", "GBP/CHF", "GBP/AUD", "GBP/CAD", "GBP/NZD",
  "AUD/JPY", "AUD/CAD", "AUD/CHF", "AUD/NZD",
  "CAD/JPY", "CAD/CHF",
  "CHF/JPY",
  "NZD/JPY", "NZD/CAD", "NZD/CHF",
  "XAU/USD", "XAG/USD", "BTC/USD", "ETH/USD"
];

export function generateColorFromString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const c = (hash & 0x00FFFFFF)
        .toString(16)
        .toUpperCase();
    return "#" + "00000".substring(0, 6 - c.length) + c;
}

export function calculatePnL(trade: Trade): number {
  if (!trade) return 0;
  
  // Use explicit PnL if available
  if (trade.pnl !== undefined && trade.pnl !== null && typeof trade.pnl === 'number' && isFinite(trade.pnl)) {
    return trade.pnl;
  }
  
  // Calculate from trade details
  const { entryPrice, exitPrice, positionSize, direction } = trade;
  
  // Validate required fields
  if (entryPrice === undefined || exitPrice === undefined || positionSize === undefined || !direction) {
    return 0;
  }
  
  const entry = typeof entryPrice === 'number' ? entryPrice : parseFloat(String(entryPrice || 0));
  const exit = typeof exitPrice === 'number' ? exitPrice : parseFloat(String(exitPrice || 0));
  const size = typeof positionSize === 'number' ? positionSize : parseFloat(String(positionSize || 0));
  
  if (isNaN(entry) || isNaN(exit) || isNaN(size) || !isFinite(entry) || !isFinite(exit) || !isFinite(size)) {
    return 0;
  }
  
  const priceDiff = exit - entry;
  const signedDiff = direction.toLowerCase() === 'long' ? priceDiff : -priceDiff;
  const pnl = signedDiff * size;
  
  return isFinite(pnl) ? pnl : 0;
}

export function calculateRRRatio(trade: Trade): number | null {
  const { entryPrice, stopLoss, takeProfit, direction } = trade;

  if (!stopLoss || !takeProfit) return null;

  const risk = Math.abs(entryPrice - stopLoss);
  const reward = Math.abs(takeProfit - entryPrice);

  if (direction === 'short') {
    const actualRisk = stopLoss - entryPrice;
    const actualReward = entryPrice - takeProfit;
    return actualRisk > 0 && actualReward > 0 ? actualReward / actualRisk : null;
  }

  return risk > 0 && reward > 0 ? reward / risk : null;
}

export function calculateAvgRRRatio(trades: Trade[] | null): number {
    if (!trades) return 0;
    const tradesWithRR = trades.filter(t => t.stopLoss && t.takeProfit);
    if (tradesWithRR.length === 0) return 0;
    const totalRR = tradesWithRR.reduce((acc, t) => {
      const potentialRisk = Math.abs(t.entryPrice - t.stopLoss!);
      const potentialReward = Math.abs(t.takeProfit! - t.entryPrice);
      if (potentialRisk > 0) {
        return acc + (potentialReward / potentialRisk);
      }
      return acc;
    }, 0);
    return totalRR / tradesWithRR.length;
}

export function calculateWinRate(trades: Trade[]): number {
    if (trades.length === 0) return 0;
    const winningTrades = trades.filter(trade => trade.pnl > 0).length;
    return (winningTrades / trades.length) * 100;
}

export function calculateGrossProfit(trades: Trade[]): number {
    return trades
        .filter(trade => trade.pnl > 0)
        .reduce((sum, trade) => sum + trade.pnl, 0);
}

export function calculateGrossLoss(trades: Trade[]): number {
    return trades
        .filter(trade => trade.pnl < 0)
        .reduce((sum, trade) => sum + trade.pnl, 0);
}


export function calculateProfitFactor(trades: Trade[]): number {
    const grossProfit = calculateGrossProfit(trades);
    const grossLoss = Math.abs(calculateGrossLoss(trades));
    if (grossLoss === 0) {
        return grossProfit > 0 ? Infinity : 0;
    }
    return grossProfit / grossLoss;
}

export function calculateMaxDrawdown(trades: Trade[], initialBalance: number): number {
  let peakEquity = initialBalance;
  let maxDrawdown = 0;
  let currentEquity = initialBalance;

  for (const trade of trades) {
    currentEquity += trade.pnl;
    if (currentEquity > peakEquity) {
      peakEquity = currentEquity;
    }
    const drawdown = peakEquity > 0 ? (peakEquity - currentEquity) / peakEquity : 0;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }
  return maxDrawdown * 100; // Return as a percentage
}

export function calculateSharpeRatio(pnl: number[], initialBalance: number = 10000): number {
    if (pnl.length < 2) return 0;
    const returns = pnl.map(p => p / initialBalance); // Assuming initial capital for return calc
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const stdDev = Math.sqrt(returns.map(r => Math.pow(r - avgReturn, 2)).reduce((sum, sq) => sum + sq, 0) / (returns.length -1));
    return stdDev > 0 ? avgReturn / stdDev : 0;
}

export function calculateSortinoRatio(pnl: number[], initialBalance: number = 10000): number {
    if (pnl.length < 2) return 0;
    const returns = pnl.map(p => p / initialBalance); // Assuming initial capital for return calc
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const negReturns = returns.filter(r => r < 0);
    if(negReturns.length === 0) return Infinity;
    const downsideDev = Math.sqrt(negReturns.map(r => Math.pow(r, 2)).reduce((sum, sq) => sum + sq, 0) / negReturns.length);
    return downsideDev > 0 ? avgReturn / downsideDev : 0;
}

export function formatCurrency(amount: number | null | undefined, currency?: string | null, precision?: number): string {
  const finalCurrency = currency || 'USD';
  const finalAmount = amount || 0;
  const symbols: Record<string, string> = {
    USD: '$',
    ZAR: 'R',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    AUD: 'A$',
    CAD: 'C$',
    CHF: 'CHF',
  };
  const symbol = symbols[finalCurrency] || finalCurrency;
  
  const options = precision !== undefined 
    ? { minimumFractionDigits: precision, maximumFractionDigits: precision }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    
  // For values like 1k, 1m etc.
  if (Math.abs(finalAmount) >= 1000000) {
      return `${symbol}${(finalAmount / 1000000).toFixed(1)}m`;
  }
  if (Math.abs(finalAmount) >= 1000) {
    return `${symbol}${(finalAmount / 1000).toFixed(1)}k`;
  }
  
  const formattedAmount = new Intl.NumberFormat('en-US', options).format(finalAmount);
  return `${symbol}${formattedAmount}`;
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function calculateEquityCurve(trades: Trade[], profile?: UserProfile | null): Array<{ date: number; equity: number; drawdown: number }> {
  if (!trades || !Array.isArray(trades) || trades.length === 0) return [];

  // Filter out invalid trades and sort by date
  const validTrades = trades.filter(trade => trade && trade.dateTime);
  if (validTrades.length === 0) return [];

  const sortedTrades = validTrades.slice().sort((a, b) => {
    try {
      const aTime = a.dateTime instanceof Timestamp ? (a.dateTime as any).toMillis() : new Date(a.dateTime).getTime();
      const bTime = b.dateTime instanceof Timestamp ? (b.dateTime as any).toMillis() : new Date(b.dateTime).getTime();
      if (isNaN(aTime) || isNaN(bTime)) return 0;
      return aTime - bTime;
    } catch {
      return 0;
    }
  });

  const initialBalance = (profile?.accountBalance && typeof profile.accountBalance === 'number' && isFinite(profile.accountBalance)) 
    ? profile.accountBalance 
    : 10000;
  
  let runningEquity = initialBalance;
  let peak = runningEquity;
  const result = [];

  for (const trade of sortedTrades) {
    try {
      const pnl = calculatePnL(trade);
      if (!isFinite(pnl)) continue; // Skip trades with invalid PnL
      
      runningEquity += pnl;
      if (runningEquity > peak) peak = runningEquity;
      
      const drawdown = peak > 0 ? ((peak - runningEquity) / peak) * 100 : 0;
      
      let date: number;
      if (trade.dateTime instanceof Timestamp) {
        date = (trade.dateTime as any).toMillis();
      } else {
        const dateObj = new Date(trade.dateTime);
        date = isNaN(dateObj.getTime()) ? Date.now() : dateObj.getTime();
      }
      
      if (isFinite(runningEquity) && isFinite(drawdown)) {
        result.push({ date, equity: runningEquity, drawdown });
      }
    } catch (error) {
      console.error('Error processing trade in equity curve:', error);
      continue; // Skip problematic trades
    }
  }

  return result;
}

export function calculateDrawdownOverTime(trades: Trade[]): Array<{ date: number; drawdownPercent: number }> {
  const equityData = calculateEquityCurve(trades);
  return equityData.map(d => ({ date: d.date, drawdownPercent: d.drawdown }));
}

export function calculateSharpeOverTime(trades: Trade[]): Array<{ date: number; sharpe: number }> {
  if (!trades || !Array.isArray(trades) || trades.length === 0) return [];

  const validTrades = trades.filter(trade => trade && trade.dateTime);
  if (validTrades.length === 0) return [];

  const sortedTrades = validTrades.slice().sort((a, b) => {
    try {
      const aTime = a.dateTime instanceof Timestamp ? a.dateTime.toMillis() : new Date(a.dateTime).getTime();
      const bTime = b.dateTime instanceof Timestamp ? b.dateTime.toMillis() : new Date(b.dateTime).getTime();
      if (isNaN(aTime) || isNaN(bTime)) return 0;
      return aTime - bTime;
    } catch {
      return 0;
    }
  });

  const result = [];
  for (let i = 1; i <= sortedTrades.length; i++) {
    try {
      const subset = sortedTrades.slice(0, i);
      const pnls = subset.map(t => {
        const pnl = calculatePnL(t);
        return isFinite(pnl) ? pnl : 0;
      }).filter(pnl => pnl !== 0 || subset.length === 1); // Include at least one value
      
      if (pnls.length === 0) continue;
      
      const avgReturn = pnls.reduce((sum, pnl) => sum + pnl, 0) / pnls.length;
      const variance = pnls.length > 1 
        ? pnls.reduce((sum, pnl) => sum + Math.pow(pnl - avgReturn, 2), 0) / (pnls.length - 1) 
        : 0;
      const stdDev = Math.sqrt(variance);
      const sharpe = stdDev > 0 && isFinite(avgReturn / stdDev) ? avgReturn / stdDev : 0;
      
      const trade = sortedTrades[i - 1];
      let date: number;
      if (trade.dateTime instanceof Timestamp) {
        date = (trade.dateTime as any).toMillis();
      } else {
        const dateObj = new Date(trade.dateTime);
        date = isNaN(dateObj.getTime()) ? Date.now() : dateObj.getTime();
      }
      
      if (isFinite(sharpe)) {
        result.push({ date, sharpe });
      }
    } catch (error) {
      console.error('Error calculating Sharpe ratio:', error);
      continue;
    }
  }

  return result;
}

export function getWeeklyPerformance(trades: Trade[], currency: string = 'USD'): Array<{ day: string; pnl: string; trades: number }> {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const today = new Date();
  const currentDayOfWeek = today.getDay();

  const startOfWeek = new Date(today);
  const dayOffset = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
  startOfWeek.setDate(today.getDate() - dayOffset);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const weeklyTrades = trades.filter(trade => {
    const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime);
    return tradeDate >= startOfWeek && tradeDate <= endOfWeek;
  });

  return days.map((day, index) => {
    const dayIndex = index + 1; 

    const dayTrades = weeklyTrades.filter(trade => {
      const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime);
      const tradeDayOfWeek = tradeDate.getDay() === 0 ? 7 : tradeDate.getDay();
      return tradeDayOfWeek === dayIndex;
    });

    const totalPnL = dayTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const formattedPnl = formatCurrency(totalPnL, currency);

    return {
      day,
      pnl: formattedPnl,
      trades: dayTrades.length,
    };
  });
}

export function getWeeklyPnlAndDrawdown(trades: Trade[], initialBalance: number | undefined) {
    if (!trades || trades.length === 0 || initialBalance === undefined) return [];
  
    const now = new Date();
    const last12Weeks = eachWeekOfInterval(
      {
        start: subWeeks(now, 11),
        end: now,
      },
      { weekStartsOn: 1 } // Monday
    );
  
    return last12Weeks.map(weekStart => {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  
      const weeklyTrades = trades.filter(trade => {
        const tradeDate = trade.dateTime instanceof Timestamp ? trade.dateTime.toDate() : new Date(trade.dateTime);
        return tradeDate >= weekStart && tradeDate <= weekEnd;
      });
  
      const pnl = weeklyTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const drawdown = calculateMaxDrawdown(weeklyTrades, initialBalance + pnl); // Pass running balance
  
      return {
        name: format(weekStart, 'MMM d'),
        pnl: pnl,
        drawdown: -drawdown, // Make drawdown a negative value for the chart
        trades: weeklyTrades,
      };
    });
}
export function getDefaultPerformanceMetrics(): PerformanceMetrics {
  return {
    totalTrades: 0, totalPnL: 0, winRate: 0, profitFactor: 0, maxDrawdown: 0,
    consecutiveWins: 0, consecutiveLosses: 0, avgRRRatio: 0, grossProfit: 0,
    grossLoss: 0, sharpeRatio: 0, sortinoRatio: 0, tiltScore: 0,
    mindsetDistribution: {}, adherenceDistribution: {}, revengeTradingCount: 0,
    fomoCost: 0, planAdherenceBenefit: 0, adherenceRatio: 0, mindsetRatio: 0,
    largestWin: 0, largestLoss: 0, longShortRatio: { longRatio: 0, shortRatio: 0, longTrades: 0, shortTrades: 0 },
    exitAnalysis: { hitSl: 0, hitTp: 0, manualClose: 0, breakeven: 0, total: 0 },
    winLossBySetup: [],
    mistakeFrequency: [],
    performanceByPair: [],
    longAnalysis: { winRate: 0, pnl: 0, wins: 0, losses: 0, avgTrade: 0, avgWin: 0, avgLoss: 0 },
    shortAnalysis: { winRate: 0, pnl: 0, wins: 0, losses: 0, avgTrade: 0, avgWin: 0, avgLoss: 0 },
    netReturn: 0, breakevenTrades: 0, avgPnlPercentage: 0, avgWinPercentage: 0, avgLossPercentage: 0, jfxScore: 0,
    bestSymbolSum: ['N/A', { pnl: 0 }], worstSymbolSum: ['N/A', { pnl: 0 }],
    bestSymbolAvg: ['N/A', { avg: 0 }], worstSymbolAvg: ['N/A', { avg: 0 }],
    numberOfSymbols: 0,
  };
}


export function preprocessTrades(trades: Trade[]): Trade[] {
  return trades.map(trade => ({
    ...trade,
    pnl: calculatePnL(trade),
  }));
}

export function calculatePerformanceMetrics(trades: Trade[], initialBalance?: number): PerformanceMetrics {
  if (!trades || trades.length === 0) {
    return getDefaultPerformanceMetrics();
  }
  const processedTrades = preprocessTrades(trades);
  const startBalance = initialBalance ?? 10000;
  const totalTrades = processedTrades.length;
  const pnl = processedTrades.map(t => t.pnl || 0);
  const totalPnL = pnl.reduce((a, b) => a + b, 0);
  
  const winningTrades = processedTrades.filter(t => (t.pnl || 0) > 0);
  const losingTrades = processedTrades.filter(t => (t.pnl || 0) < 0);
  const breakevenTrades = processedTrades.filter(t => (t.pnl || 0) === 0).length;

  const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades) * 100 : 0;
  const profitFactor = calculateProfitFactor(processedTrades);
  const maxDrawdown = calculateMaxDrawdown(processedTrades, startBalance);
  const avgRRRatio = calculateAvgRRRatio(processedTrades);
  const sharpeRatio = calculateSharpeRatio(pnl, startBalance);
  const sortinoRatio = calculateSortinoRatio(pnl, startBalance);
  const grossProfit = winningTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);
  const grossLoss = Math.abs(losingTrades.reduce((acc, t) => acc + (t.pnl || 0), 0));
  
  const netReturn = startBalance > 0 ? (totalPnL / startBalance) * 100 : 0;
  const avgPnl = totalTrades > 0 ? totalPnL / totalTrades : 0;
  const avgPnlPercentage = startBalance > 0 ? (avgPnl / startBalance) * 100 : 0;
  
  const avgWin = winningTrades.length > 0 ? grossProfit / winningTrades.length : 0;
  const avgLoss = losingTrades.length > 0 ? grossLoss / losingTrades.length : 0;
  
  const avgWinPercentage = startBalance > 0 ? (avgWin / startBalance) * 100 : 0;
  const avgLossPercentage = startBalance > 0 ? (avgLoss / startBalance) * 100 : 0;

  let consecutiveWins = 0;
  let consecutiveLosses = 0;
  let currentWins = 0;
  let currentLosses = 0;

  for (const trade of processedTrades) {
    const pnl = trade.pnl || 0;
    if (pnl > 0) {
      currentWins++;
      currentLosses = 0;
      consecutiveWins = Math.max(consecutiveWins, currentWins);
    } else if (pnl < 0) {
      currentLosses++;
      currentWins = 0;
      consecutiveLosses = Math.max(consecutiveLosses, currentLosses);
    }
  }

  const mindsetDistribution: Record<string, number> = {};
  processedTrades.forEach(trade => {
    const mindset = trade.mindset || 'neutral';
    mindsetDistribution[mindset] = (mindsetDistribution[mindset] || 0) + 1;
  });

  const adherenceDistribution: Record<string, number> = {};
  processedTrades.forEach(trade => {
    const adherence = trade.adherence || 'none';
    adherenceDistribution[adherence] = (adherenceDistribution[adherence] || 0) + 1;
  });

  let revengeTradingCount = 0;
  for (let i = 1; i < processedTrades.length; i++) {
    const prevTrade = processedTrades[i - 1];
    const currentTrade = processedTrades[i];
    if ((prevTrade.pnl || 0) < 0 && (currentTrade.pnl || 0) < 0 &&
        Math.abs(currentTrade.positionSize || 0) > Math.abs(prevTrade.positionSize || 0)) {
      revengeTradingCount++;
    }
  }

  const confidentTrades = processedTrades.filter(t => t.mindset === 'confident');
  const fomoTrades = processedTrades.filter(t => t.mindset === 'fomo');
  const confidentAvg = confidentTrades.length > 0 ? confidentTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / confidentTrades.length : 0;
  const fomoAvg = fomoTrades.length > 0 ? fomoTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / fomoTrades.length : 0;
  const fomoCost = fomoAvg < confidentAvg ? (confidentAvg - fomoAvg) / confidentAvg * 100 : 0;

  const exactAdherenceTrades = processedTrades.filter(t => t.adherence === 'exact');
  const otherAdherenceTrades = processedTrades.filter(t => t.adherence !== 'exact');
  const exactAvg = exactAdherenceTrades.length > 0 ? exactAdherenceTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / exactAdherenceTrades.length : 0;
  const otherAvg = otherAdherenceTrades.length > 0 ? otherAdherenceTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / otherAdherenceTrades.length : 0;
  const planAdherenceBenefit = exactAvg > otherAvg ? (exactAvg - otherAvg) / otherAvg * 100 : 0;

  const adherenceRatio = totalTrades > 0 ? exactAdherenceTrades.length / totalTrades : 0;
  const mindsetRatio = totalTrades > 0 ? confidentTrades.length / totalTrades : 0;

  const largestWin = Math.max(...pnl.filter(p => p > 0), 0);
  const largestLoss = Math.min(...pnl.filter(p => p < 0), 0);

  const longTrades = processedTrades.filter(t => t.direction === 'long');
  const shortTrades = processedTrades.filter(t => t.direction === 'short');

  const getAnalysis = (dirTrades: Trade[]) => {
    if (dirTrades.length === 0) return { winRate: 0, pnl: 0, wins: 0, losses: 0, avgTrade: 0, avgWin: 0, avgLoss: 0 };
    const wins = dirTrades.filter(t => (t.pnl || 0) > 0);
    const losses = dirTrades.filter(t => (t.pnl || 0) < 0);
    const totalPnl = dirTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    return {
        winRate: (wins.length / dirTrades.length) * 100,
        pnl: totalPnl,
        wins: wins.length,
        losses: losses.length,
        avgTrade: totalPnl / dirTrades.length,
        avgWin: wins.length > 0 ? wins.reduce((sum, t) => sum + (t.pnl || 0), 0) / wins.length : 0,
        avgLoss: losses.length > 0 ? losses.reduce((sum, t) => sum + (t.pnl || 0), 0) / losses.length : 0,
    };
  };

  const longAnalysis = getAnalysis(longTrades);
  const shortAnalysis = getAnalysis(shortTrades);

  const longShortRatio = {
    longRatio: totalTrades > 0 ? (longTrades.length / totalTrades) * 100 : 0,
    shortRatio: totalTrades > 0 ? (shortTrades.length / totalTrades) * 100 : 0,
    longTrades: longTrades.length,
    shortTrades: shortTrades.length
  };

  const pairPerformance: Record<string, { profit: number; loss: number; net: number; count: number }> = {};
  processedTrades.forEach(trade => {
    const pair = trade.currencyPair || 'Unknown';
    if (!pairPerformance[pair]) {
      pairPerformance[pair] = { profit: 0, loss: 0, net: 0, count: 0 };
    }
    const pnl = trade.pnl || 0;
    if (pnl > 0) {
      pairPerformance[pair].profit += pnl;
    } else {
      pairPerformance[pair].loss += pnl;
    }
    pairPerformance[pair].net += pnl;
    pairPerformance[pair].count++;
  });

  const performanceByPair = Object.entries(pairPerformance).map(([symbol, data]) => ({
    symbol,
    ...data
  }));
  
  const symbolStats = Object.entries(pairPerformance).map(([symbol, data]) => ({
      symbol,
      pnl: data.net,
      avg: data.net / data.count,
  }));

  const bestSymbolSum = symbolStats.reduce((best, current) => (current.pnl > best.pnl ? current : best), {symbol: 'N/A', pnl: -Infinity});
  const worstSymbolSum = symbolStats.reduce((worst, current) => (current.pnl < worst.pnl ? current : worst), {symbol: 'N/A', pnl: Infinity});
  const bestSymbolAvg = symbolStats.reduce((best, current) => (current.avg > best.avg ? current : best), {symbol: 'N/A', avg: -Infinity});
  const worstSymbolAvg = symbolStats.reduce((worst, current) => (current.avg < worst.avg ? current : worst), {symbol: 'N/A', avg: Infinity});

  const tiltScore = Math.min(100, Math.max(0, (winRate + adherenceRatio * 100 + mindsetRatio * 100) / 3));

  // JFX Score (EW Score)
  const jfxScore = (winRate * 0.4) + (profitFactor * 10) + (avgRRRatio * 5) - (maxDrawdown * 0.5);

  const exitAnalysis: ExitAnalysis = processedTrades.reduce((acc, trade) => {
    if (trade.outcome === 'breakeven') {
      acc.breakeven++;
    } else if (trade.exitPrice === trade.stopLoss) {
      acc.hitSl++;
    } else if (trade.exitPrice === trade.takeProfit) {
      acc.hitTp++;
    } else {
      acc.manualClose++;
    }
    acc.total++;
    return acc;
  }, { hitSl: 0, hitTp: 0, manualClose: 0, breakeven: 0, total: 0 });

  const winLossBySetup: Record<string, { wins: number; losses: number; trades: Trade[] }> = {};
  processedTrades.forEach(trade => {
    const setup = trade.tradingStrategy || 'Unspecified';
    if (!winLossBySetup[setup]) {
      winLossBySetup[setup] = { wins: 0, losses: 0, trades: [] };
    }
    const pnl = trade.pnl || 0;
    if (pnl > 0) {
      winLossBySetup[setup].wins++;
    } else if (pnl < 0) {
      winLossBySetup[setup].losses++;
    }
    winLossBySetup[setup].trades.push(trade);
  });
  
  const mistakeFrequency: Record<string, number> = {};
  processedTrades.forEach(trade => {
    if (trade.tradingMistake) {
        mistakeFrequency[trade.tradingMistake] = (mistakeFrequency[trade.tradingMistake] || 0) + 1;
    }
  });

  return {
    totalTrades, totalPnL, winRate, profitFactor, maxDrawdown, consecutiveWins, consecutiveLosses,
    avgRRRatio, grossProfit, grossLoss, sharpeRatio, sortinoRatio, tiltScore, mindsetDistribution,
    adherenceDistribution, revengeTradingCount, fomoCost, planAdherenceBenefit, adherenceRatio,
    mindsetRatio, largestWin, largestLoss, longShortRatio, performanceByPair, longAnalysis,
    shortAnalysis, exitAnalysis,
    winLossBySetup: Object.entries(winLossBySetup).map(([name, data]) => ({ name, ...data })),
    mistakeFrequency: Object.entries(mistakeFrequency).map(([name, occurrences]) => ({ name, occurrences })),
    bestSymbolSum: [bestSymbolSum.symbol, { pnl: bestSymbolSum.pnl }],
    worstSymbolSum: [worstSymbolSum.symbol, { pnl: worstSymbolSum.pnl }],
    bestSymbolAvg: [bestSymbolAvg.symbol, { avg: bestSymbolAvg.avg }],
    worstSymbolAvg: [worstSymbolAvg.symbol, { avg: worstSymbolAvg.avg }],
    numberOfSymbols: Object.keys(pairPerformance).length,
    netReturn, breakevenTrades, avgPnlPercentage, avgWinPercentage, avgLossPercentage,
    jfxScore: Math.max(0, jfxScore), // Ensure score is not negative
  };
}
