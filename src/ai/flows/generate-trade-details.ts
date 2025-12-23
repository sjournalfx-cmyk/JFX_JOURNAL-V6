
'use server';

/**
 * @fileOverview This file defines a Genkit flow to pre-populate trade details using AI.
 *
 * The flow uses the currency pair and entry time to fetch likely trade values from open web data.
 * Exports:
 * - `generateTradeDetails`: The main function to trigger the trade details generation.
 * - `GenerateTradeDetailsInput`: The input type for the generateTradeDetails function.
 * - `GenerateTradeDetailsOutput`: The output type for the generateTradeDetails function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { checkAndDecrementCredit } from '@/lib/supabase/functions';

const GenerateTradeDetailsInputSchema = z.object({
  currencyPair: z.string().describe('The currency pair for the trade (e.g., EUR/USD).'),
  entryTime: z.string().describe('The entry time of the trade in ISO format (e.g., 2024-01-01T12:00:00Z).'),
  userId: z.string().describe('The user ID.'),
});
export type GenerateTradeDetailsInput = z.infer<typeof GenerateTradeDetailsInputSchema>;

const GenerateTradeDetailsOutputSchema = z.object({
  entryPrice: z.number().optional().describe('The likely entry price for the trade.'),
  exitPrice: z.number().optional().describe('The likely exit price for the trade.'),
  notes: z.string().optional().describe('Additional notes or observations about the trade.'),
});
export type GenerateTradeDetailsOutput = z.infer<typeof GenerateTradeDetailsOutputSchema>;

export async function generateTradeDetails(input: GenerateTradeDetailsInput): Promise<GenerateTradeDetailsOutput> {
  return generateTradeDetailsFlow(input);
}

const tradeDetailsPrompt = ai.definePrompt({
  name: 'tradeDetailsPrompt',
  input: { schema: GenerateTradeDetailsInputSchema },
  output: { schema: GenerateTradeDetailsOutputSchema },
  prompt: `You are an AI assistant that helps Forex traders by pre-populating trade details.
  Given the currency pair and entry time, analyze open web data to determine the likely entry price, exit price, and any relevant notes for the trade.

  Currency Pair: {{{currencyPair}}}
  Entry Time: {{{entryTime}}}

  Provide the information in JSON format. If specific data is not reliably available, leave the corresponding fields optional. Focus on providing accurate and realistic estimates based on market trends and available information.
  Output should include entryPrice, exitPrice, and notes.
  Remember to include the "notes" field which are observations about the trade. Do not be conversational.
  `,
});

const generateTradeDetailsFlow = ai.defineFlow(
  {
    name: 'generateTradeDetailsFlow',
    inputSchema: GenerateTradeDetailsInputSchema,
    outputSchema: GenerateTradeDetailsOutputSchema,
  },
  async ({ userId, ...input }) => {
    if (!userId) {
      throw new Error("User not authenticated.");
    }
    const hasCredit = await checkAndDecrementCredit(userId, 'generate_trade_details');
    if (!hasCredit) {
      throw new Error("You have reached your daily limit for AI features. Please try again tomorrow.");
    }
    const { output } = await tradeDetailsPrompt({ userId, ...input });
    return output!;
  }
);
