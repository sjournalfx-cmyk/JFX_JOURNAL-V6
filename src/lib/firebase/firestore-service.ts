// MIGRATED TO LOCALSTORAGE - This file now re-exports localStorage services
import { UserProfile, Trade, Note, AccountEvent, AnnotationData } from '@/lib/types';

// Re-export timeframes (not storage-related)
export const timeframes: Record<string, number> = {
    ALL: Infinity,
    '1D': 86400000,
    '7D': 604800000,
    '1M': 2592000000,
    '3M': 7776000000,
    '1Y': 31536000000,
};

// Re-export from storage services
export { getUserTradesQuery, getUserTradeDocRef } from '@/lib/storage/trading-storage-service';
export { getUserProfileDocRef, updateUserProfile, getUserProfile } from '@/lib/storage/profile-storage-service';
export { getUserNotesQuery, createNote, updateNote, deleteNote, getUserNotes } from '@/lib/storage/notes-storage-service';
export { addInitialAccountEvent, getUserAccountEvents } from '@/lib/storage/account-events-storage-service';
export { getUserAnnotationsQuery, saveAnnotation, updateAnnotation, deleteAnnotation, getUserAnnotations } from '@/lib/storage/annotations-storage-service';

// Import getUserNotes for helper functions
import { getUserNotes } from '@/lib/storage/notes-storage-service';

// Helper functions for notes
export const getRules = (userId: string): Note[] => {
  const notes = getUserNotes(userId);
  return notes.filter((note: Note) => note.type === 'rule');
};

export const getChecklists = (userId: string): Note[] => {
  const notes = getUserNotes(userId);
  return notes.filter((note: Note) => note.type === 'checklist');
};

export const pinNote = async (_firestore: any, userId: string, noteId: string): Promise<void> => {
  const { updateNote } = await import('@/lib/storage/notes-storage-service');
  await updateNote(_firestore, userId, noteId, { isPinned: true });
};

export const unpinNote = async (_firestore: any, userId: string, noteId: string): Promise<void> => {
  const { updateNote } = await import('@/lib/storage/notes-storage-service');
  await updateNote(_firestore, userId, noteId, { isPinned: false });
};

// Collaboration Session Functions - Store in localStorage
const COLLABORATION_SESSIONS_KEY = 'jfx_collaboration_sessions';

export const createCollaborationSession = async (
  _firestore: any,
  ownerId: string,
  initialCanvasData: any
): Promise<string> => {
  const sessions = JSON.parse(localStorage.getItem(COLLABORATION_SESSIONS_KEY) || '[]');
  const sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const session = {
    id: sessionId,
    ownerId,
    participants: [ownerId],
    canvasData: initialCanvasData,
    createdAt: new Date().toISOString(),
  };
  sessions.push(session);
  localStorage.setItem(COLLABORATION_SESSIONS_KEY, JSON.stringify(sessions));
  return sessionId;
};

export const getCollaborationSession = async (
  _firestore: any,
  sessionId: string,
  onUpdate: (data: any) => void
): Promise<() => void> => {
  const sessions = JSON.parse(localStorage.getItem(COLLABORATION_SESSIONS_KEY) || '[]');
  const session = sessions.find((s: any) => s.id === sessionId);
  if (session) {
    onUpdate(session);
  } else {
    console.error('Collaboration session not found.');
  }
  
  // Return unsubscribe function (no-op for localStorage)
  return () => {};
};

export const updateCollaborationSession = async (
  _firestore: any,
  sessionId: string,
  data: any
): Promise<void> => {
  const sessions = JSON.parse(localStorage.getItem(COLLABORATION_SESSIONS_KEY) || '[]');
  const index = sessions.findIndex((s: any) => s.id === sessionId);
  if (index !== -1) {
    sessions[index] = { ...sessions[index], ...data };
    localStorage.setItem(COLLABORATION_SESSIONS_KEY, JSON.stringify(sessions));
  }
};
