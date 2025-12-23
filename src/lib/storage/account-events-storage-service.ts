/**
 * Account Events Storage Service - Supabase implementation
 */

import { AccountEvent } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export const addInitialAccountEvent = async (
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

  const { error } = await supabase
    .from('account_events')
    .insert([{ ...eventData, userId, timestamp: new Date().toISOString() }]);

  if (error) throw error;
};

export const getUserAccountEvents = async (userId: string): Promise<AccountEvent[]> => {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('account_events')
    .select('*')
    .eq('userId', userId)
    .order('timestamp', { ascending: false });

  if (error) {
    console.error('Error fetching account events:', error);
    return [];
  }

  return data as AccountEvent[];
};

