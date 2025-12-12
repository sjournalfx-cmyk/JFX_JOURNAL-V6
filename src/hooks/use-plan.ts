
import { useUserDataStore } from '@/store/useUserDataStore';

const FREE_PLAN_FEATURES = {
  maxTrades: 50,
  maxNotes: 10,
  maxGoals: 5,
  aiInsights: false,
  backtesting: false,
  analytics: ['winRate', 'pnl'],
  diagrams: false,
};

const PRO_PLAN_FEATURES = {
  maxTrades: Infinity,
  maxNotes: Infinity,
  maxGoals: Infinity,
  aiInsights: true,
  backtesting: true,
  analytics: ['winRate', 'pnl', 'drawdown', 'sharpeRatio'],
  diagrams: true,
};

const ALL_FEATURES = { ...PRO_PLAN_FEATURES };

export const usePlan = () => {
  const profile = useUserDataStore((state) => state.profile);

  // Force plan to 'pro' to enable all features
  const plan = 'pro';
  const features = PRO_PLAN_FEATURES; // Always use PRO_PLAN_FEATURES

  const hasAccess = (feature: keyof typeof ALL_FEATURES) => {
    return true; // All features are accessible with 'pro' plan
  };

  const getLimit = (feature: 'maxTrades' | 'maxNotes' | 'maxGoals') => {
    return features[feature];
  };

  return {
    plan,
    features,
    hasAccess,
    getLimit,
    isPro: true,
    isFree: false,
  };
};
