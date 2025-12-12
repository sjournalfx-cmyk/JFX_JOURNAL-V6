
'use server';

/**
 * @fileOverview Fixes Mermaid diagram code from a text description and error message using GenAI.
 *
 * - fixMermaidDiagram - A function that generates fixed Mermaid diagram code.
 * - FixMermaidDiagramInput - The input type for the fixMermaidDiagram function.
 * - FixMermaidDiagramOutput - The return type for the fixMermaidDiagram function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndDecrementCredit } from '@/lib/firebase/functions';
import { getFirebaseServices } from '@/lib/firebase/config';

const FixMermaidDiagramInputSchema = z.object({
  invalidCode: z.string().describe('The invalid Mermaid diagram code that needs to be fixed.'),
  errorMessage: z.string().describe('The error message produced by the Mermaid parser.'),
  userId: z.string().describe('The user ID.'),
});
export type FixMermaidDiagramInput = z.infer<typeof FixMermaidDiagramInputSchema>;

const FixMermaidDiagramOutputSchema = z.object({
  fixedCode: z.string().describe('The corrected, valid Mermaid diagram code.'),
});
export type FixMermaidDiagramOutput = z.infer<typeof FixMermaidDiagramOutputSchema>;

export async function fixMermaidDiagram(input: FixMermaidDiagramInput): Promise<FixMermaidDiagramOutput> {
  return fixMermaidDiagramFlow(input);
}

const prompt = ai.definePrompt({
  name: 'fixMermaidDiagramPrompt',
  input: {schema: FixMermaidDiagramInputSchema},
  output: {schema: FixMermaidDiagramOutputSchema},
  prompt: `You are an expert at fixing broken Mermaid.js diagram syntax.
You will be given a piece of Mermaid code that has an error, and the error message from the parser.
Your task is to analyze the code and the error to produce a valid, corrected version of the Mermaid diagram code.

Respond ONLY with the valid, corrected Mermaid syntax code in the 'fixedCode' field.
Do not include any explanations, markdown code blocks, or anything else.

Invalid Code:
\'\'\'mermaid
{{{invalidCode}}}
\'\'\'

Error Message:
\'\'\'
{{{errorMessage}}}
\'\'\'

Based on the error, provide the corrected Mermaid code.
`,
});

export const fixMermaidDiagramFlow = ai.defineFlow(
  {
    name: 'fixMermaidDiagramFlow',
    inputSchema: FixMermaidDiagramInputSchema,
    outputSchema: FixMermaidDiagramOutputSchema,
  },
  async ({ userId, ...input }) => {
    const { db } = getFirebaseServices();
    if (!userId) {
      throw new Error("User not authenticated.");
    }
    const hasCredit = await checkAndDecrementCredit(db, userId);
    if (!hasCredit) {
      throw new Error("You have reached your daily limit for AI features. Please try again tomorrow.");
    }
    const {output} = await prompt({ userId, ...input });
    return output!;
  }
);
