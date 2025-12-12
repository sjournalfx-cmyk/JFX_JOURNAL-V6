/**
 * React hooks for localStorage data
 * Replaces Firebase hooks (useDoc, useCollection, etc.)
 */

import { useState, useEffect, useMemo } from 'react';
import { Trade, Note, UserProfile, TableData, Diagram } from '@/lib/types';
import { tradesStorage, notesStorage, profileStorage, tablesStorage, diagramsStorage } from '@/lib/storage/local-storage-service';
import { getUserTrades } from '@/lib/storage/trading-storage-service';
import { getUserNotes } from '@/lib/storage/notes-storage-service';
import { getUserProfile } from '@/lib/storage/profile-storage-service';
import { getTables } from '@/lib/storage/table-storage-service';
import { getDiagrams } from '@/lib/storage/diagram-storage-service';
import { getUserNotifications } from '@/lib/storage/notification-storage-service';

// Hook for single document (like useDoc)
export function useLocalDoc<T>(
  queryRef: any,
  options?: { enabled?: boolean }
): { data: T | null; isLoading: boolean; error: Error | null } {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (options?.enabled === false) {
      setIsLoading(false);
      return;
    }

    if (!queryRef) {
      setData(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      let result: T | null = null;

      if (queryRef.type === 'trade-doc-ref') {
        result = tradesStorage.getById(queryRef.id) as T;
      } else if (queryRef.type === 'profile-doc-ref') {
        result = getUserProfile(queryRef.id) as T;
      }

      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [queryRef, options?.enabled]);

  return { data, isLoading, error };
}

// Hook for collection (like useCollection)
export function useLocalCollection<T>(
  queryRef: any,
  options?: { enabled?: boolean }
): { data: T[]; isLoading: boolean; error: Error | null } {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (options?.enabled === false) {
      setIsLoading(false);
      return;
    }

    if (!queryRef) {
      setData([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      let result: T[] = [];

      if (queryRef.type === 'trades-query') {
        if (!queryRef.userId) {
          console.warn('getUserTrades called without userId');
          result = [];
        } else {
          result = getUserTrades(queryRef.userId) as T[];
          // Sort by dateTime descending
          result.sort((a: any, b: any) => {
            const aTime = a.dateTime ? new Date(a.dateTime).getTime() : 0;
            const bTime = b.dateTime ? new Date(b.dateTime).getTime() : 0;
            return bTime - aTime;
          });
        }
      } else       if (queryRef.type === 'notes-query') {
        result = getUserNotes(queryRef.userId) as T[];
        // Sort by pinned first, then by date descending
        result.sort((a: any, b: any) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          const aDate = a.date ? new Date(a.date).getTime() : 0;
          const bDate = b.date ? new Date(b.date).getTime() : 0;
          return bDate - aDate;
        });
      } else if (queryRef.type === 'notifications-query') {
        result = getUserNotifications(queryRef.userId) as T[];
        // Sort by createdAt descending (newest first)
        result.sort((a: any, b: any) => {
          const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bDate - aDate;
        });
      }

      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, [queryRef, options?.enabled]);

  // Listen for storage changes
  useEffect(() => {
    if (!queryRef) return;

    const handleStorageChange = () => {
      try {
        let result: T[] = [];

        if (queryRef.type === 'trades-query') {
          if (!queryRef.userId) {
            result = [];
          } else {
            result = getUserTrades(queryRef.userId) as T[];
            result.sort((a: any, b: any) => {
              const aTime = a.dateTime ? new Date(a.dateTime).getTime() : 0;
              const bTime = b.dateTime ? new Date(b.dateTime).getTime() : 0;
              return bTime - aTime;
            });
          }
        } else if (queryRef.type === 'notes-query') {
          result = getUserNotes(queryRef.userId) as T[];
          result.sort((a: any, b: any) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            const aDate = a.date ? new Date(a.date).getTime() : 0;
            const bDate = b.date ? new Date(b.date).getTime() : 0;
            return bDate - aDate;
          });
        } else if (queryRef.type === 'notifications-query') {
          result = getUserNotifications(queryRef.userId) as T[];
          result.sort((a: any, b: any) => {
            const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return bDate - aDate;
          });
        }

        setData(result);
      } catch (err) {
        console.error('Error refreshing data:', err);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    // Also listen to custom events for same-tab updates
    window.addEventListener('localStorageUpdate', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('localStorageUpdate', handleStorageChange);
    };
  }, [queryRef]);

  return { data, isLoading, error };
}

// Helper to dispatch localStorage update event
export const dispatchStorageUpdate = () => {
  window.dispatchEvent(new Event('localStorageUpdate'));
};
