/**
 * Diagram Storage Service - Supabase implementation
 */

import { Diagram } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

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
  if (!userId) return [];

  const { data, error } = await supabase
    .from('diagrams')
    .select('*')
    .eq('userId', userId)
    .order('updatedAt', { ascending: false });

  if (error) {
    console.error('Error fetching diagrams:', error);
    return [];
  }

  return data as Diagram[];
};

export const createDiagram = async (
  diagram: Omit<Diagram, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Diagram> => {
  const { data, error } = await supabase
    .from('diagrams')
    .insert([diagram])
    .select()
    .single();

  if (error) throw error;
  return data as Diagram;
};

export const updateDiagram = async (
  id: string,
  updates: Partial<Diagram>
): Promise<void> => {
  const { error } = await supabase
    .from('diagrams')
    .update({ ...updates, updatedAt: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
};

export const deleteDiagram = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('diagrams')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

