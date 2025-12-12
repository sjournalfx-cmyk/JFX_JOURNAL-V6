/**
 * Notes Storage Service - localStorage implementation
 * Replaces Firebase notes-service.ts
 */

import { Note } from '@/lib/types';
import { notesStorage, generateId } from './local-storage-service';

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
  return notesStorage.create({
    ...noteData,
    userId,
  });
}

export async function updateNote(
  _db: any,
  userId: string,
  noteId: string,
  noteData: Partial<Omit<Note, 'id'>>
): Promise<void> {
  notesStorage.update(noteId, noteData);
}

export async function deleteNote(
  _db: any,
  userId: string,
  noteId: string
): Promise<void> {
  notesStorage.delete(noteId);
}

export function getUserNotes(userId: string): Note[] {
  return notesStorage.getAll().filter((note: Note) => note.userId === userId);
}
