/**
 * LocalStorage Service
 * Replaces Firebase Firestore operations with localStorage
 */

// Storage keys
const STORAGE_KEYS = {
  TRADES: 'jfx_trades',
  NOTES: 'jfx_notes',
  PROFILE: 'jfx_profile',
  TABLES: 'jfx_tables',
  DIAGRAMS: 'jfx_diagrams',
  GOALS: 'jfx_goals',
  NOTIFICATIONS: 'jfx_notifications',
} as const;

import { Trade, Note, UserProfile, TableData, Diagram, AppNotification } from '@/lib/types';

// Generic localStorage helpers
export const storage = {
  get: <T>(key: string, defaultValue: T | null = null): T | null => {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error(`Error reading from localStorage key "${key}":`, error);
      return defaultValue;
    }
  },

  set: <T>(key: string, value: T): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
      // Dispatch event for same-tab updates
      window.dispatchEvent(new Event('localStorageUpdate'));
    } catch (error) {
      console.error(`Error writing to localStorage key "${key}":`, error);
      // Handle quota exceeded error
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please clear some data.');
      }
      throw error;
    }
  },

  remove: (key: string): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  },

  clear: (): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.clear();
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  },
};

// Generate unique ID
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Trades Service
export const tradesStorage = {
  getAll: (): Trade[] => {
    return storage.get<Trade[]>(STORAGE_KEYS.TRADES, []) || [];
  },

  getById: (id: string): Trade | null => {
    const trades = tradesStorage.getAll();
    return trades.find(t => t.id === id) || null;
  },

  create: (tradeData: Omit<Trade, 'id'>): string => {
    const trades = tradesStorage.getAll();
    const newTrade: Trade = {
      ...tradeData,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as Trade;
    trades.push(newTrade);
    storage.set(STORAGE_KEYS.TRADES, trades);
    return newTrade.id;
  },

  update: (id: string, updates: Partial<Trade>): void => {
    if (!id || typeof id !== 'string') {
      throw new Error('Valid trade ID is required for update.');
    }
    const trades = tradesStorage.getAll();
    const index = trades.findIndex(t => t.id === id);
    if (index === -1) {
      throw new Error(`Trade with id ${id} not found`);
    }

    trades[index] = {
      ...trades[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    try {
      storage.set(STORAGE_KEYS.TRADES, trades);
    } catch (error: any) {
      if (error.message?.includes('quota')) {
        throw new Error('Storage quota exceeded. Please delete some old trades or clear browser data.');
      }
      throw error;
    }
  },

  delete: (id: string): void => {
    if (!id || typeof id !== 'string') {
      throw new Error('Valid trade ID is required for deletion.');
    }
    const trades = tradesStorage.getAll();
    const filtered = trades.filter(t => t && t.id !== id);
    try {
      storage.set(STORAGE_KEYS.TRADES, filtered);
    } catch (error: any) {
      if (error.message?.includes('quota')) {
        throw new Error('Storage quota exceeded. Please delete some old trades or clear browser data.');
      }
      throw error;
    }
  },

  query: (predicate?: (trade: Trade) => boolean): Trade[] => {
    const trades = tradesStorage.getAll();
    if (!predicate) return trades;
    return trades.filter(predicate);
  },
};

// Notes Service
export const notesStorage = {
  getAll: (): Note[] => {
    return storage.get<Note[]>(STORAGE_KEYS.NOTES, []) || [];
  },

  getById: (id: string): Note | null => {
    const notes = notesStorage.getAll();
    return notes.find(n => n.id === id) || null;
  },

  create: (noteData: Omit<Note, 'id'>): string => {
    const notes = notesStorage.getAll();
    const newNote: Note = {
      ...noteData,
      id: generateId(),
      date: noteData.date || new Date().toISOString(),
    } as Note;
    notes.push(newNote);
    storage.set(STORAGE_KEYS.NOTES, notes);
    return newNote.id;
  },

  update: (id: string, updates: Partial<Note>): void => {
    const notes = notesStorage.getAll();
    const index = notes.findIndex(n => n.id === id);
    if (index === -1) throw new Error(`Note with id ${id} not found`);

    notes[index] = {
      ...notes[index],
      ...updates,
    };
    storage.set(STORAGE_KEYS.NOTES, notes);
  },

  delete: (id: string): void => {
    const notes = notesStorage.getAll();
    const filtered = notes.filter(n => n.id !== id);
    storage.set(STORAGE_KEYS.NOTES, filtered);
  },
};

// Profile Service
export const profileStorage = {
  get: (): UserProfile | null => {
    return storage.get<UserProfile>(STORAGE_KEYS.PROFILE, null);
  },

  set: (profileData: UserProfile): void => {
    storage.set(STORAGE_KEYS.PROFILE, {
      ...profileData,
      updatedAt: new Date().toISOString(),
    });
  },

  update: (updates: Partial<UserProfile>): void => {
    const current = profileStorage.get() || ({} as UserProfile);
    profileStorage.set({
      ...current,
      ...updates,
    } as UserProfile);
  },
};

// Tables Service
export const tablesStorage = {
  getAll: (): TableData[] => {
    return storage.get<TableData[]>(STORAGE_KEYS.TABLES, []) || [];
  },

  getById: (id: string): TableData | null => {
    const tables = tablesStorage.getAll();
    return tables.find(t => t.id === id) || null;
  },

  create: (tableData: Omit<TableData, 'id' | 'createdAt' | 'updatedAt'>): string => {
    const tables = tablesStorage.getAll();
    const newTable: TableData = {
      ...tableData,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as TableData;
    tables.push(newTable);
    storage.set(STORAGE_KEYS.TABLES, tables);
    return newTable.id;
  },

  update: (id: string, updates: Partial<TableData>): void => {
    const tables = tablesStorage.getAll();
    const index = tables.findIndex(t => t.id === id);
    if (index === -1) throw new Error(`Table with id ${id} not found`);

    tables[index] = {
      ...tables[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    storage.set(STORAGE_KEYS.TABLES, tables);
  },

  delete: (id: string): void => {
    const tables = tablesStorage.getAll();
    const filtered = tables.filter(t => t.id !== id);
    storage.set(STORAGE_KEYS.TABLES, filtered);
  },
};

// Diagrams Service
export const diagramsStorage = {
  getAll: (): Diagram[] => {
    return storage.get<Diagram[]>(STORAGE_KEYS.DIAGRAMS, []) || [];
  },

  getById: (id: string): Diagram | null => {
    const diagrams = diagramsStorage.getAll();
    return diagrams.find(d => d.id === id) || null;
  },

  create: (diagramData: Omit<Diagram, 'id' | 'createdAt' | 'updatedAt'>): Diagram => {
    const diagrams = diagramsStorage.getAll();
    const newDiagram: Diagram = {
      ...diagramData,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as Diagram;
    diagrams.push(newDiagram);
    storage.set(STORAGE_KEYS.DIAGRAMS, diagrams);
    return newDiagram;
  },

  update: (id: string, updates: Partial<Diagram>): void => {
    const diagrams = diagramsStorage.getAll();
    const index = diagrams.findIndex(d => d.id === id);
    if (index === -1) throw new Error(`Diagram with id ${id} not found`);

    diagrams[index] = {
      ...diagrams[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    storage.set(STORAGE_KEYS.DIAGRAMS, diagrams);
  },

  delete: (id: string): void => {
    const diagrams = diagramsStorage.getAll();
    const filtered = diagrams.filter(d => d.id !== id);
    storage.set(STORAGE_KEYS.DIAGRAMS, filtered);
  },
};
