/**
 * Diagram Storage Service - localStorage implementation
 * Replaces Firebase diagram-service.ts
 */

import { Diagram } from '@/lib/types';
import { diagramsStorage } from './local-storage-service';

export const getDiagramsCollection = () => {
  return {
    type: 'diagrams-collection',
  };
};

export const getDb = () => {
  return {
    type: 'db',
  };
};

export const getDiagrams = async (userId: string): Promise<Diagram[]> => {
  return diagramsStorage.getAll()
    .filter((diagram: Diagram) => diagram.userId === userId)
    .sort((a: Diagram, b: Diagram) => {
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime; // Descending order
    });
};

export const createDiagram = async (
  diagram: Omit<Diagram, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Diagram> => {
  return diagramsStorage.create(diagram);
};

export const updateDiagram = async (
  id: string,
  updates: Partial<Diagram>
): Promise<void> => {
  diagramsStorage.update(id, updates);
};

export const deleteDiagram = async (id: string): Promise<void> => {
  diagramsStorage.delete(id);
};
