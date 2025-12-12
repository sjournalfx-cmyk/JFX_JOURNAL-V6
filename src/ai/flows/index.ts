// Server action wrapper functions for Mermaid diagram generation
'use server';

import { generateMermaidDiagramFlow as _generateMermaidDiagramFlow } from './generate-mermaid-diagram';
import { fixMermaidDiagramFlow as _fixMermaidDiagramFlow } from './fix-mermaid-diagram';

/**
 * Client-friendly wrapper for generating Mermaid diagrams
 * @param description - The description of the diagram to generate
 * @param userId - The user ID (required)
 * @returns The generated Mermaid diagram code
 */
export async function generateMermaidDiagramFlow(
  description: string,
  userId: string
): Promise<string> {
  const result = await _generateMermaidDiagramFlow({ description, userId });
  return result.diagram;
}

/**
 * Client-friendly wrapper for fixing Mermaid diagrams
 * @param params - Object containing code and instruction
 * @param params.code - The Mermaid diagram code to fix
 * @param params.instruction - The instruction for fixing (optional)
 * @param userId - The user ID (required)
 * @returns The fixed Mermaid diagram code
 */
export async function fixMermaidDiagramFlow(
  params: { code: string; instruction?: string },
  userId: string
): Promise<string> {
  // For fix flow, we use the instruction as errorMessage placeholder
  // In a real scenario, you might want to parse the actual error
  const result = await _fixMermaidDiagramFlow({
    invalidCode: params.code,
    errorMessage: params.instruction || 'Please fix any syntax errors and optimize the layout.',
    userId,
  });
  return result.fixedCode;
}
