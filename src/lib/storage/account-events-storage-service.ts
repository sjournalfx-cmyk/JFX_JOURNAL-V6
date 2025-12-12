/**
 * Account Events Storage Service - localStorage implementation
 * Replaces Firebase account events operations
 */

import { AccountEvent } from '@/lib/types';
import { storage, generateId } from './local-storage-service';

const STORAGE_KEY = 'jfx_account_events';

const accountEventsStorage = {
  getAll: (userId: string): AccountEvent[] => {
    const all = storage.get<AccountEvent[]>(STORAGE_KEY, []) || [];
    return all.filter(e => e.userId === userId);
  },

  getById: (userId: string, id: string): AccountEvent | null => {
    const events = accountEventsStorage.getAll(userId);
    return events.find(e => e.id === id) || null;
  },

  create: (userId: string, eventData: Omit<AccountEvent, 'id' | 'userId' | 'timestamp'>): string => {
    const all = storage.get<AccountEvent[]>(STORAGE_KEY, []) || [];
    const newEvent: AccountEvent = {
      ...eventData,
      id: generateId(),
      userId,
      timestamp: new Date().toISOString(),
    };
    all.push(newEvent);
    storage.set(STORAGE_KEY, all);
    return newEvent.id;
  },

  update: (userId: string, id: string, updates: Partial<AccountEvent>): void => {
    const all = storage.get<AccountEvent[]>(STORAGE_KEY, []) || [];
    const index = all.findIndex(e => e.id === id && e.userId === userId);
    if (index === -1) throw new Error(`Account event with id ${id} not found`);
    
    all[index] = {
      ...all[index],
      ...updates,
    };
    storage.set(STORAGE_KEY, all);
  },

  delete: (userId: string, id: string): void => {
    const all = storage.get<AccountEvent[]>(STORAGE_KEY, []) || [];
    const filtered = all.filter(e => !(e.id === id && e.userId === userId));
    storage.set(STORAGE_KEY, filtered);
  },
};

export const addInitialAccountEvent = async (
  _firestore: any,
  userId: string,
  balance: number,
  currency: string,
  country: string,
  fullName: string,
): Promise<void> => {
  const eventData: Omit<AccountEvent, 'id' | 'userId' | 'timestamp'> = {
    type: 'DEPOSIT',
    amount: balance,
    currency: currency,
    notes: 'Initial account funding.',
  };
  accountEventsStorage.create(userId, eventData);
};

export const getUserAccountEvents = (userId: string): AccountEvent[] => {
  return accountEventsStorage.getAll(userId);
};
