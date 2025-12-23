/**
 * Table Storage Service - Supabase implementation
 */

import { TableData } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export const getTables = async (_firestore: any, userId: string): Promise<TableData[]> => {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('tables')
    .select('*')
    .eq('userId', userId)
    .order('updatedAt', { ascending: false });

  if (error) {
    console.error('Error fetching tables:', error);
    return [];
  }

  return data as TableData[];
};

export const createTable = async (
  _firestore: any,
  userId: string,
  tableData: Omit<TableData, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
): Promise<string> => {
  const { data, error } = await supabase
    .from('tables')
    .insert([{ ...tableData, userId }])
    .select()
    .single();

  if (error) throw error;
  return data.id;
};

export const updateTable = async (
  _firestore: any,
  userId: string,
  tableId: string,
  tableData: Partial<TableData>
): Promise<void> => {
  const { error } = await supabase
    .from('tables')
    .update({ ...tableData, updatedAt: new Date().toISOString() })
    .eq('id', tableId);

  if (error) throw error;
};

export const deleteTable = async (
  _firestore: any,
  userId: string,
  tableId: string
): Promise<void> => {
  const { error } = await supabase
    .from('tables')
    .delete()
    .eq('id', tableId);

  if (error) throw error;
};

