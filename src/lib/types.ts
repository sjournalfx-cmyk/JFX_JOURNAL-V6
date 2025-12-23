import { z } from 'zod';


// Zod schemas
export const tradeSchema = z.object({
  currencyPair: z.string().min(1, 'Currency pair is required'),
  dateTime: z.union([z.date(), z.string()]).optional(), // Date object or ISO string
  date: z.string().optional(), // Added for compatibility with TradeHistoryPage
  time: z.string().optional(), // Added for compatibility with TradeHistoryPage
  tradingSession: z.string().optional(),
  direction: z.enum(['Long', 'Short']),
  entryPrice: z.number().optional(),
  exitPrice: z.number().optional(),
  stopLoss: z.number().optional(),
  takeProfit: z.number().optional(),
  outcome: z.enum(['win', 'loss', 'breakeven']).optional(),
  pnl: z.number().optional(),
  positionSize: z.number().optional(),
  tradingStrategy: z.string().optional(),
  mindset: z.string().optional(),
  adherence: z.enum(['exact', 'minor', 'major', 'none']).optional(),
  starRating: z.number().min(0).max(5).optional(),
  detailedNotes: z.string().optional(),
  entryComment: z.string().optional(),
  exitComment: z.string().optional(),
  deviationExplanation: z.string().optional(),
  tradingMistake: z.string().optional(),
  tags: z.array(z.string()).optional(),
  linkedRules: z.array(z.string()).optional(),
  voiceMemoUrl: z.string().nullable().optional(),
  beforeScreenshotUrl: z.string().nullable().optional(),
  afterScreenshotUrl: z.string().nullable().optional(),
  mediaUrls: z.array(z.string()).optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  updatedAt: z.union([z.date(), z.string()]).optional(),
  entryTimestamp: z.union([z.date(), z.string()]).optional(),
  exitTimestamp: z.union([z.date(), z.string()]).optional(),
  userId: z.string().optional(),
});

export type Trade = z.infer<typeof tradeSchema> & { id: string };

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  username?: string;
  country?: string;
  currency?: string;
  accountBalance?: number;
  defaultSymbol?: string;
  tradingPlan?: string;
  riskManagementStrategy?: string;
  hasCompletedOnboarding?: boolean;
  hasCompletedAnalyticsTour?: boolean;
  hasCompletedDashboardTour?: boolean;
  hasCompletedJournalTour?: boolean;
  hasCompletedBacktestingTour?: boolean;
  hasCompletedSettingsTour?: boolean;
  analyticsLayout?: Record<string, any>;
  achievements?: UserAchievements;
  lastLogin?: string | Date;
  plan?: 'free' | 'pro' | 'premium';
  preferences?: {
    theme?: ThemeType;
    fontSize?: number;
  };
  [key: string]: string | number | boolean | undefined | null | object;
}

export type ThemeType = 'light' | 'dark' | 'solar-flare' | 'ocean-deep' | 'high-contrast';



export interface Note {
  id: string;
  title: string;
  content: string;
  date: string; // ISO string
  tags: string[];
  color: 'yellow' | 'blue' | 'green' | 'purple' | 'rose' | 'gray';
  isPinned?: boolean;
  type?: 'rule' | 'checklist' | 'note' | 'observation';
  isActive?: boolean;
  linkedRules?: string[];
  userId?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface TableData {
  id: string;
  userId: string;
  name: string;
  columns: { id: string; label: string }[];
  rows: { id: number; cells: { [key: string]: string } }[];
  columnWidths: { [key: string]: number };
  cellColors: { [key: string]: string };
  nextRowId: number;
  nextColId: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface Diagram {
  id: string;
  userId: string;
  name: string;
  code: string;
  category: string;
  description?: string;
  isFavorite?: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface UserAchievements {
  [badgeName: string]: boolean;
}

export interface AccountEvent {
  id: string;
  userId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'BONUS' | 'DIVIDEND' | 'OTHER';
  amount: number;
  currency: string;
  timestamp: string | Date;
  notes?: string;
}

export interface AnnotationData {
  id: string;
  userId: string;
  tradeId?: string;
  name?: string;
  type?: 'arrow' | 'line' | 'rectangle' | 'text' | 'fibonacci' | 'trendline';
  data?: any;
  shapes?: any[];
  images?: any[];
  freehandLines?: any[];
  arrows?: any[];
  lines?: any[];
  texts?: any[];
  positions?: any[];
  stagePos?: any;
  scale?: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface DirectionalAnalysis {
  winRate: number;
  pnl: number;
  wins: number;
  losses: number;
  avgTrade: number;
  avgWin: number;
  avgLoss: number;
}

export interface ExitAnalysis {
  hitSl: number;
  hitTp: number;
  manualClose: number;
  breakeven: number;
  total: number;
}

export interface PerformanceMetrics {
  totalTrades: number;
  totalPnL: number;
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  consecutiveWins: number;
  consecutiveLosses: number;
  avgRRRatio: number;
  grossProfit: number;
  grossLoss: number;
  sharpeRatio: number;
  sortinoRatio: number;
  tiltScore: number;
  mindsetDistribution: Record<string, number>;
  adherenceDistribution: Record<string, number>;
  revengeTradingCount: number;
  fomoCost: number;
  planAdherenceBenefit: number;
  adherenceRatio: number;
  mindsetRatio: number;
  largestWin: number;
  largestLoss: number;
  longShortRatio: {
    longRatio: number;
    shortRatio: number;
    longTrades: number;
    shortTrades: number;
  };
  performanceByPair: Array<{
    symbol: string;
    profit: number;
    loss: number;
    net: number;
  }>;
  longAnalysis: DirectionalAnalysis;
  shortAnalysis: DirectionalAnalysis;
  exitAnalysis: ExitAnalysis;
  winLossBySetup: Array<{
    name: string;
    wins: number;
    losses: number;
    trades: Trade[];
  }>;
  mistakeFrequency: Array<{ name: string; occurrences: number }>;
  bestSymbolSum?: [string, { pnl: number }];
  worstSymbolSum?: [string, { pnl: number }];
  bestSymbolAvg?: [string, { avg: number }];
  worstSymbolAvg?: [string, { avg: number }];
  numberOfSymbols?: number;
  netReturn?: number;
  breakevenTrades?: number;
  avgPnlPercentage?: number;
  avgWinPercentage?: number;
  avgLossPercentage?: number;
  jfxScore?: number;
  [key: string]: string | number | boolean | undefined | null | object;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  category?: 'motivational' | 'coaching' | 'discipline' | 'system' | 'goal';
  icon?: string;
  read: boolean;
  createdAt: string | Date;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  status: 'draft' | 'published';
  publishDate: string | Date;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface Feedback {
  id: string;
  userId: string;
  userEmail: string;
  title: string;
  description: string;
  type: 'bug' | 'suggestion' | 'other';
  status: 'pending' | 'resolved' | 'ignored';
  createdAt: string | Date;
}

export interface FeatureUsage {
  id: string;
  userId: string;
  feature: string;
  timestamp: string | Date;
}

export interface DailyBias {
  date: string; // YYYY-MM-DD
  bias: 'Bullish' | 'Bearish' | 'Neutral';
  notes?: string;
  actualOutcome?: 'Aligned' | 'Against' | 'Mixed';
}


export const noteSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  type: z.enum(['rule', 'checklist', 'note', 'observation']),
  isActive: z.boolean(),
  tags: z.array(z.string()).optional(),
  linkedRules: z.array(z.string()).optional(),
});

export const userProfileSchema = z.object({
  accountBalance: z.number().min(0),
  currency: z.string().min(1, 'Currency is required'),
  country: z.string().min(1, 'Country is required'),
  lastLogin: z.union([z.date(), z.string()]).optional(),
});

export const accountEventSchema = z.object({
  type: z.enum(['DEPOSIT', 'WITHDRAWAL', 'BONUS', 'DIVIDEND', 'OTHER']),
  amount: z.number(),
  currency: z.string().min(1, 'Currency is required'),
  notes: z.string().optional(),
});

export const announcementSchema = z.object({
  title: z.string().min(1, "Title is required."),
  content: z.string().min(1, "Content is required."),
  status: z.enum(['draft', 'published']),
  publishDate: z.date(),
});

export const feedbackSchema = z.object({
  userId: z.string(),
  userEmail: z.string().email(),
  type: z.enum(['bug', 'suggestion', 'other']),
  title: z.string().min(5, "Title must be at least 5 characters.").max(100, "Title must be at most 100 characters."),
  description: z.string().min(20, "Description must be at least 20 characters.").max(1000, "Description must be at most 1000 characters."),
  status: z.enum(['pending', 'resolved', 'ignored']),
});

export type AnnouncementType = z.infer<typeof announcementSchema>;
export type FeedbackType = z.infer<typeof feedbackSchema>;

export type GoalType = 'Financial' | 'Process' | 'Skill' | 'Risk' | 'Milestone';
export type MetricType = 'currency' | 'percentage' | 'count' | 'boolean';

export interface GoalMilestone {
  id: string;
  title: string;
  targetValue: number;
  isAchieved: boolean;
  dateAchieved?: string;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  type: GoalType;
  metric: MetricType;
  targetValue: number;
  startValue: number;
  startDate: string;
  endDate: string;
  autoTrackRule?: {
    type: 'pnl' | 'win_rate' | 'trade_count' | 'drawdown';
    filterTag?: string; // e.g., "Strategy A"
  };
  manualProgress?: number; // For manual goals
  milestones: GoalMilestone[];
  status: 'active' | 'completed' | 'failed' | 'paused';
  createdAt: string;
}
