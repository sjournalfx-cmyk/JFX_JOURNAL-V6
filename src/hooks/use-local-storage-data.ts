/**
 * React hooks for Supabase data
 * Replaces Firebase hooks (useDoc, useCollection, etc.)
 */

import { useState, useEffect } from 'react';
import { Trade, Note, UserProfile, TableData, Diagram } from '@/lib/types';
import { getUserTrades, getTradeById } from '@/lib/storage/trading-storage-service';
import { getUserNotes } from '@/lib/storage/notes-storage-service';
import { getUserProfile } from '@/lib/storage/profile-storage-service';
import { getUserNotifications } from '@/lib/storage/notification-storage-service';
import { supabase } from '@/lib/supabase/client';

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

    const fetchData = async () => {
      setIsLoading(true);
      try {
        let result: T | null = null;

        if (queryRef.type === 'trade-doc-ref') {
          result = await getTradeById(queryRef.id) as T;
        } else if (queryRef.type === 'profile-doc-ref') {
          result = await getUserProfile(queryRef.id) as T;
        }

        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        setData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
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

    const fetchData = async () => {
      setIsLoading(true);
      try {
        let result: T[] = [];

        if (queryRef.type === 'trades-query') {
          if (!queryRef.userId) {
            console.warn('getUserTrades called without userId');
            result = [];
          } else {
            result = await getUserTrades(queryRef.userId) as T[];
          }
        } else if (queryRef.type === 'notes-query') {
          result = await getUserNotes(queryRef.userId) as T[];
        } else if (queryRef.type === 'notifications-query') {
          result = await getUserNotifications(queryRef.userId) as T[];
        }

        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        setData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

    // Real-time subscription
    if (queryRef.userId) {
      const table = queryRef.type === 'trades-query' ? 'trades' :
        queryRef.type === 'notes-query' ? 'notes' :
          queryRef.type === 'notifications-query' ? 'notifications' : null;

      if (table) {
        const subscription = supabase
          .channel(`${table}-changes-${queryRef.userId}`)
          .on('postgres_changes', { event: '*', schema: 'public', table, filter: `userId=eq.${queryRef.userId}` }, () => {
            fetchData();
          })
          .subscribe();

        return () => {
          supabase.removeChannel(subscription);
        };
      }
    }
  }, [queryRef, options?.enabled]);

  return { data, isLoading, error };
}

// Helper to dispatch storage update event (kept for compatibility, though Supabase handles real-time)
export const dispatchStorageUpdate = () => {
  window.dispatchEvent(new Event('localStorageUpdate'));
};

