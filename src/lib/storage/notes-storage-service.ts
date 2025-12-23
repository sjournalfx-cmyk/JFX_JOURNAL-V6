/**
 * Notes Storage Service - Supabase implementation
 */

import { Note } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export function getUserNotesQuery(_db: any, userId: string) {
  return {
    userId,
    type: 'notes-query',
  };
}

export async function createNote(
  _db: any,
  userId: string,
  noteData: Omit<Note, 'id'>
): Promise<string> {
  const { data, error } = await supabase
    .from('notes')
    .insert([{ ...noteData, userId }])
    .select()
    .single();

  if (error) throw error;
  return data.id;
}

export async function updateNote(
  _db: any,
  userId: string,
  noteId: string,
  noteData: Partial<Omit<Note, 'id'>>
): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .update({ ...noteData, updatedAt: new Date().toISOString() })
    .eq('id', noteId);

  if (error) throw error;
}

export async function deleteNote(
  _db: any,
  userId: string,
  noteId: string
): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', noteId);

  if (error) throw error;
}

export async function getUserNotes(userId: string): Promise<Note[]> {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('userId', userId)
    .order('updatedAt', { ascending: false });

  if (error) {
    console.error('Error fetching notes:', error);
    return [];
  }

  return data as Note[];
}

