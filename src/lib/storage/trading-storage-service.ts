/**
 * Trading Storage Service - Supabase implementation
 */

import { Trade, tradeSchema } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export const createTrade = async (
  userId: string,
  tradeData: Omit<Trade, 'id' | 'userId'>
): Promise<string> => {
  if (!userId || typeof userId !== 'string') {
    throw new Error('Valid userId is required to create a trade.');
  }

  // Remove undefined values before validation
  const cleanedData = Object.fromEntries(
    Object.entries(tradeData).filter(([_, v]) => v !== undefined)
  );

  try {
    const validatedTrade = tradeSchema.parse({ ...cleanedData, userId });

    const { data, error } = await supabase
      .from('trades')
      .insert([validatedTrade])
      .select()
      .single();

    if (error) throw error;
    return data.id;
  } catch (error: any) {
    if (error?.issues) {
      const errorMessages = error.issues.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', ');
      throw new Error(`Validation failed: ${errorMessages}`);
    }
    throw error;
  }
};

export const updateTrade = async (
  tradeId: string,
  tradeData: Partial<Trade>
): Promise<void> => {
  if (!tradeId || typeof tradeId !== 'string') {
    throw new Error('Valid tradeId is required to update a trade.');
  }

  const cleanedData = Object.fromEntries(
    Object.entries(tradeData).filter(([_, v]) => v !== undefined)
  );

  try {
    if (cleanedData.currencyPair !== undefined || cleanedData.direction !== undefined) {
      tradeSchema.partial().parse(cleanedData);
    }

    const { error } = await supabase
      .from('trades')
      .update({ ...cleanedData, updatedAt: new Date().toISOString() })
      .eq('id', tradeId);

    if (error) throw error;
  } catch (error: any) {
    if (error?.issues) {
      const errorMessages = error.issues.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', ');
      throw new Error(`Validation failed: ${errorMessages}`);
    }
    throw error;
  }
};

export const deleteTrade = async (
  tradeId: string
): Promise<void> => {
  if (!tradeId || typeof tradeId !== 'string') {
    throw new Error('Valid tradeId is required to delete a trade.');
  }

  try {
    const { error } = await supabase
      .from('trades')
      .delete()
      .eq('id', tradeId);

    if (error) throw error;
  } catch (error: any) {
    throw new Error(`Failed to delete trade: ${error?.message || 'Unknown error'}`);
  }
};

export const getUserTradesQuery = (userId: string) => {
  return {
    userId,
    type: 'trades-query',
  };
};

export const getUserTradeDocRef = (tradeId: string) => {
  return {
    id: tradeId,
    type: 'trade-doc-ref',
  };
};

// Helper to get trades for a user
export const getUserTrades = async (userId: string): Promise<Trade[]> => {
  if (!userId) {
    return [];
  }

  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .eq('userId', userId)
    .order('dateTime', { ascending: false });

  if (error) {
    console.error('Error fetching trades:', error);
    return [];
  }

  return data as Trade[];
};

export const getTradeById = async (tradeId: string): Promise<Trade | null> => {
  if (!tradeId) return null;

  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .eq('id', tradeId)
    .single();

  if (error) {
    console.error('Error fetching trade:', error);
    return null;
  }

  return data as Trade;
};

