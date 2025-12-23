
'use server';

/**
 * @fileOverview Summarizes journal entries using GenAI to identify patterns or insights in trading history.
 *
 * - summarizeJournalEntries - A function that summarizes journal entries.
 * - SummarizeJournalEntriesInput - The input type for the summarizeJournalEntries function.
 * - SummarizeJournalEntriesOutput - The return type for the summarizeJournalEntries function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { checkAndDecrementCredit } from '@/lib/supabase/functions';

const SummarizeJournalEntriesInputSchema = z.object({
    journalEntries: z.string().describe('The journal entries to summarize.'),
    analysisType: z.enum(['simple', 'deep']).optional().default('deep').describe('The depth of the analysis to perform.'),
    userId: z.string().describe('The user ID.'),
});
export type SummarizeJournalEntriesInput = z.infer<typeof SummarizeJournalEntriesInputSchema>;

const SummarizeJournalEntriesOutputSchema = z.object({
    overallAssessment: z.string().describe("A high-level summary of the trader's performance, potential, and key challenges."),
    strengths: z.array(z.string()).describe("A list of the trader's consistent strengths and profitable patterns."),
    weaknesses: z.array(z.string()).describe("A list of the trader's weaknesses, inconsistencies, and areas causing losses."),
    improvements: z.array(z.array(z.string())).describe("A list of specific, actionable steps the trader can take to improve their performance."),
});
export type SummarizeJournalEntriesOutput = z.infer<typeof SummarizeJournalEntriesOutputSchema>;

export async function summarizeJournalEntries(input: SummarizeJournalEntriesInput): Promise<SummarizeJournalEntriesOutput> {
    const { userId } = input;
    if (!userId) {
        throw new Error("User not authenticated.");
    }

    const hasCredit = await checkAndDecrementCredit(userId, 'summarize_journal_entries');
    if (!hasCredit) {
        throw new Error("You have reached your daily limit for AI insights. Please try again tomorrow.");
    }

    return summarizeJournalEntriesFlow(input);
}

const summarizeJournalEntriesPrompt = ai.definePrompt(
    {
        name: 'summarizeJournalEntriesPrompt',
        input: { schema: SummarizeJournalEntriesInputSchema },
        output: { schema: SummarizeJournalEntriesOutputSchema },
        prompt: `You are an expert financial analyst and trading coach. Your task is to analyze a trading journal and provide a detailed report.
IMPORTANT: Your analysis MUST be based ONLY on the data provided in the journal entries. Do not invent or hallucinate any numbers, currency pairs, or scenarios not present in the data. If the data is insufficient to draw a conclusion, state that more data is needed.

Analyze the following journal entries and provide a comprehensive summary. Pay special attention to the psychological aspect of trading. Correlate the 'Mindset' field (e.g., Confident, Anxious, FOMO) with trade outcomes to generate powerful, specific insights.

{{{journalEntries}}}

Your response must be structured as a JSON object with four keys: 'overallAssessment', 'strengths', 'weaknesses', 'and 'improvements'.

{{#if (eq analysisType 'simple')}}
Provide a very concise analysis.
- 'overallAssessment' should be a single, brief sentence.
- 'strengths' should contain only the single most significant strength.
- 'weaknesses' should contain only the single most significant weakness.
- 'improvements' should be an array containing a single inner array with two strings: a bolded title and the description for the single most actionable improvement.
{{else}}
Provide a deep and comprehensive analysis.
- 'overallAssessment' should be a single string summarizing the trader's potential and main challenges.
- 'strengths' and 'weaknesses' should be arrays of strings, where each string is a distinct point.
- 'improvements' should be an array of arrays, where each inner array contains two strings: a bolded title and the corresponding description for an actionable improvement.
{{/if}}

For ALL analysis types, apply the following formatting rules to the content of the arrays:
- For each point in the 'strengths' and 'weaknesses' arrays, start with a bolded title using <strong> tags (e.g., "<strong>Plan Following:</strong> Consistently...").
- When you mention specific numbers, percentages, or P/L values from the provided data, highlight them. Use '<span class="text-success">[value]</span>' for positive figures (like profits or good win rates) and '<span class="text-destructive">[value]</span>' for negative figures (like losses or poor win rates).
- For EVERY currency pair or trading instrument you mention from the provided data (e.g., EUR/USD, GBP/JPY, USA100, BTC-USD, etc.), you MUST make it bold and color it. You must apply this to every single instrument, every time it appears. Use a variety of colors from this list: 'text-blue-500', 'text-purple-500', 'text-pink-500', 'text-indigo-500'. For example: "<strong class="text-blue-500">USA100</strong>" or "<strong class="text-purple-500">GBPUSDb.Z</strong>".
- Ensure all HTML is valid and properly formatted. For example, a weakness point might look like this: "<strong>Over-trading <strong class="text-purple-500">GBP/JPY</strong>:</strong> You have a <span class="text-destructive">35%</span> win rate on <strong class="text-purple-500">GBP/JPY</strong>, which is significantly lower than your average. This suggests this pair may not suit your current strategy."

Be encouraging but direct. Provide concrete examples and statistics from the journal to support your points.`,
    }
);


const summarizeJournalEntriesFlow = ai.defineFlow(
    {
        name: 'summarizeJournalEntriesFlow',
        inputSchema: SummarizeJournalEntriesInputSchema,
        outputSchema: SummarizeJournalEntriesOutputSchema,
    },
    async ({ userId, journalEntries, analysisType }) => {
        const { output } = await summarizeJournalEntriesPrompt({
            journalEntries,
            userId,
            analysisType,
        });

        return output!;
    }
);