// MIGRATED TO LOCALSTORAGE - This file now re-exports localStorage services
import {
  createTrade as createTradeStorage,
  updateTrade as updateTradeStorage,
  deleteTrade as deleteTradeStorage,
  getUserTradesQuery as getUserTradesQueryStorage,
  getUserTradeDocRef as getUserTradeDocRefStorage,
  getUserTrades as getUserTradesStorage,
} from '@/lib/storage/trading-storage-service';
import {
  Trade,
  UserProfile,
  Note,
  tradeSchema,
  noteSchema,
  feedbackSchema,
  Feedback,
} from '@/lib/types';

// Re-export localStorage services
export const getUserTradesQuery = getUserTradesQueryStorage;
export const getUserTradeDocRef = getUserTradeDocRefStorage;
export const createTrade = createTradeStorage;
export const updateTrade = updateTradeStorage;
export const deleteTrade = deleteTradeStorage;

// Profile operations - re-export from profile storage service
export { getUserProfileDocRef, updateUserProfile, updateUserProfileAvatar } from '@/lib/storage/profile-storage-service';

// Notes operations - re-export from notes storage service
import { getUserNotesQuery as getUserNotesQueryStorage } from '@/lib/storage/notes-storage-service';
export const getUserNotesQuery = getUserNotesQueryStorage;

// Note CRUD - re-export from notes storage service
export { createNote, updateNote, deleteNote } from '@/lib/storage/notes-storage-service';

// Feedback - store in localStorage (optional, can be removed if not needed)
export const createFeedback = async (
  _firestore: any,
  feedbackData: Omit<Feedback, 'id' | 'createdAt'>
): Promise<void> => {
  const validatedFeedback = feedbackSchema.parse(feedbackData);
  // Store feedback in localStorage if needed
  const feedbacks = JSON.parse(localStorage.getItem('jfx_feedback') || '[]');
  feedbacks.push({
    ...validatedFeedback,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    createdAt: new Date().toISOString(),
  });
  localStorage.setItem('jfx_feedback', JSON.stringify(feedbacks));
};
