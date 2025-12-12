
'use server';

/**
 * @fileOverview Generates Mermaid diagram code from a text description using GenAI.
 *
 * - generateMermaidDiagram - A function that generates Mermaid diagram code.
 * - GenerateMermaidDiagramInput - The input type for the generateMermaidDiagram function.
 * - GenerateMermaidDiagramOutput - The return type for the generateMermaidDiagram function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { checkAndDecrementCredit } from '@/lib/firebase/functions';
import { getFirebaseServices } from '@/lib/firebase/config';

const GenerateMermaidDiagramInputSchema = z.object({
  description: z.string().describe('The description of the diagram to generate.'),
  userId: z.string().describe('The user ID.'),
});
export type GenerateMermaidDiagramInput = z.infer<typeof GenerateMermaidDiagramInputSchema>;

const GenerateMermaidDiagramOutputSchema = z.object({
  diagram: z.string().describe('The generated Mermaid diagram code.'),
});
export type GenerateMermaidDiagramOutput = z.infer<typeof GenerateMermaidDiagramOutputSchema>;

export async function generateMermaidDiagram(input: GenerateMermaidDiagramInput): Promise<GenerateMermaidDiagramOutput> {
  return generateMermaidDiagramFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateMermaidDiagramPrompt',
  input: {schema: GenerateMermaidDiagramInputSchema},
  output: {schema: GenerateMermaidDiagramOutputSchema},
  prompt: `You are a diagram expert specializing in creating Mermaid syntax diagrams.
When given a request, respond ONLY with valid, complete Mermaid syntax code.
Do not include any explanations, markdown code blocks (i.e., do not wrap the code in \`\`\`mermaid ... \`\`\`), or any other text.
Ensure the diagram is clean, well-organized, and correctly formatted.
All nodes must have complete labels, all connections must be properly defined, and the syntax must be valid for Mermaid parsing.

Example of valid output:
graph TD
    A[Start Process] --> B{Decision Point}
    B -->|Yes| C[Execute Action]
    B -->|No| D[Alternative Path]
    C --> E[End Process]
    D --> E

Generate a complete, valid Mermaid diagram based on this description: {{{description}}}`,
});

export const generateMermaidDiagramFlow = ai.defineFlow(
  {
    name: 'generateMermaidDiagramFlow',
    inputSchema: GenerateMermaidDiagramInputSchema,
    outputSchema: GenerateMermaidDiagramOutputSchema,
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
