
'use server';

/**
 * @fileOverview This file defines a Genkit flow to import trades from a screenshot.
 * The flow analyzes an image of a trading history (e.g., from MT4/5) and extracts the details
 * of each trade, returning them as a structured array.
 *
 * Exports:
 * - `importTradesFromImage`: The main function to trigger the trade import process.
 * - `ImportTradesFromImageInput`: The input type for the flow.
 * - `ImportTradesFromImageOutput`: The output type for the flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { checkAndDecrementCredit } from '@/lib/supabase/functions';

const ImportTradesFromImageInputSchema = z.object({
  image: z
    .string()
    .describe(
      "A screenshot of a trading history, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  userId: z.string().describe('The user ID.'),
});
export type ImportTradesFromImageInput = z.infer<typeof ImportTradesFromImageInputSchema>;

// We want to extract a subset of the full trade schema from the image.
const ExtractedTradeSchema = z.object({
  currencyPair: z.string(),
  direction: z.enum(['long', 'short']),
  positionSize: z.number(),
  entryPrice: z.number(),
  exitPrice: z.number(),
  pnl: z.number(),
  dateTime: z.string().describe("The closing date and time of the trade, in 'YYYY.MM.DD HH:MM:SS' format."),
});

const ImportTradesFromImageOutputSchema = z.object({
  trades: z.array(ExtractedTradeSchema),
});
export type ImportTradesFromImageOutput = z.infer<typeof ImportTradesFromImageOutputSchema>;

export async function importTradesFromImage(
  input: ImportTradesFromImageInput
): Promise<ImportTradesFromImageOutput> {
  return importTradesFlow(input);
}

const importTradesPrompt = ai.definePrompt({
  name: 'importTradesPrompt',
  input: { schema: ImportTradesFromImageInputSchema },
  output: { schema: ImportTradesFromImageOutputSchema },
  prompt: `You are an AI assistant designed to parse trading history screenshots from platforms like MetaTrader 4/5.
  Analyze the provided image and extract the details for each closed trade visible.

  The screenshot may contain various columns and irrelevant text. Focus only on extracting the following fields for each trade:
  - currencyPair: The symbol of the asset traded (e.g., USA100, USDJPYb.Z).
  - direction: "buy" should be mapped to "long", and "sell" should be mapped to "short".
  - positionSize: The lot size of the trade.
  - entryPrice: The price at which the trade was opened.
  - exitPrice: The price at which the trade was closed.
  - pnl: The profit or loss of the trade.
  - dateTime: The closing date and time of the trade.

  The date format in the image is typically 'YYYY.MM.DD'. Accurately parse this.
  Return the data as a JSON object containing a "trades" array. If no trades can be found, return an empty array.

  Image to analyze:
  {{media url=image}}
  `,
});

const importTradesFlow = ai.defineFlow(
  {
    name: 'importTradesFlow',
    inputSchema: ImportTradesFromImageInputSchema,
    outputSchema: ImportTradesFromImageOutputSchema,
  },
  async ({ userId, ...input }) => {
    if (!userId) {
      throw new Error("User not authenticated.");
    }
    const hasCredit = await checkAndDecrementCredit(userId, 'import_trades_from_image');
    if (!hasCredit) {
      throw new Error("You have reached your daily limit for AI features. Please try again tomorrow.");
    }
    const { output } = await importTradesPrompt({ userId, ...input });
    return output!;
  }
);
