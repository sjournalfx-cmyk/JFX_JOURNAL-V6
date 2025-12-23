
'use server';

import { ai } from '../genkit';
import { checkAndDecrementCredit } from '../../lib/supabase/functions';
import { z } from 'genkit';

const CoachingSessionInputSchema = z.object({
  userId: z.string().describe('The user ID'),
  metrics: z.any().describe('Performance metrics'),
  recentTrades: z.array(z.any()).describe('Recent trades'),
  userProfile: z.any().describe('User profile'),
  focusArea: z.string().optional().describe('Focus area for coaching'),
});

const CoachingSessionOutputSchema = z.object({
  sessionTitle: z.string().describe('Title of the coaching session'),
  keyInsights: z.array(z.string()).describe('Key insights from analysis'),
  actionItems: z.array(z.string()).describe('Actionable items'),
  recommendedTutorials: z.array(z.string()).describe('Recommended tutorials'),
  nextSessionFocus: z.string().describe('Next focus area'),
  progressMetrics: z.record(z.number()).describe('Progress metrics'),
});

export type CoachingSessionInput = z.infer<typeof CoachingSessionInputSchema>;
export type CoachingSessionOutput = z.infer<typeof CoachingSessionOutputSchema>;

const prompt = ai.definePrompt({
  name: 'generateCoachingSessionPrompt',
  input: { schema: CoachingSessionInputSchema },
  output: { schema: CoachingSessionOutputSchema },
  prompt: `
You are an expert trading coach. Based on the following trading performance data, generate a personalized coaching session.

User Profile:
- Account Balance: {{{userProfile.accountBalance}}} {{{userProfile.currency}}}
- Focus Area: {{{focusArea}}}

Performance Metrics:
- Total Trades: {{{metrics.totalTrades}}}
- Total P/L: {{{metrics.totalPnL}}}
- Win Rate: {{{metrics.winRate}}}%
- Profit Factor: {{{metrics.profitFactor}}}
- Max Drawdown: {{{metrics.maxDrawdown}}}
- Sharpe Ratio: {{{metrics.sharpeRatio}}}
- Sortino Ratio: {{{metrics.sortinoRatio}}}
- Tilt Score: {{{metrics.tiltScore}}}
- Consecutive Wins: {{{metrics.consecutiveWins}}}
- Consecutive Losses: {{{metrics.consecutiveLosses}}}
- Average RR Ratio: {{{metrics.avgRRRatio}}}

Behavioral Analysis:
- Mindset Distribution: {{jsonStringify metrics.mindsetDistribution}}
- Adherence Distribution: {{jsonStringify metrics.adherenceDistribution}}
- Revenge Trading Count: {{{metrics.revengeTradingCount}}}
- FOMO Cost: {{{metrics.fomoCost}}}%
- Plan Adherence Benefit: {{{metrics.planAdherenceBenefit}}}%

Recent Trades: {{#if recentTrades.length}} {{#each recentTrades}} {{{this.currencyPair}}}: {{{this.pnl}}} ({{{this.mindset}}}, {{{this.adherence}}}) {{/each}} {{else}} None {{/if}}

Generate a coaching session with:
1. A compelling session title
2. 2-4 key insights about their performance
3. 3-5 actionable items they can implement
4. 2-3 recommended tutorial topics
5. Next session focus area
6. Progress metrics with numerical values

Focus on {{{focusArea}}} and be encouraging yet realistic.
`
});


export const generateCoachingSession = ai.defineFlow(
  {
    name: 'generateCoachingSession',
    inputSchema: CoachingSessionInputSchema,
    outputSchema: CoachingSessionOutputSchema,
  },
  async (input: CoachingSessionInput): Promise<CoachingSessionOutput> => {
    if (!input.userId) {
      throw new Error('User not authenticated');
    }

    // Check and decrement AI credits
    const hasCredits = await checkAndDecrementCredit(input.userId, 'generate_coaching_session');
    if (!hasCredits) {
      throw new Error('You have reached your daily limit for AI insights. Please try again tomorrow.');
    }

    const { output } = await prompt(input);
    return output!;
  }
);
