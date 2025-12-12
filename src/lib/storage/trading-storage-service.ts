/**
 * Trading Storage Service - localStorage implementation
 * Replaces Firebase trading-service.ts
 */

import { Trade, tradeSchema } from '@/lib/types';
import { tradesStorage, generateId } from './local-storage-service';

export const createTrade = async (
  _firestore: any,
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
    const tradeId = tradesStorage.create(validatedTrade);

    // Dispatch storage update event to notify listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('localStorageUpdate'));
    }

    return tradeId;
  } catch (error: any) {
    if (error?.issues) {
      // Zod validation error
      const errorMessages = error.issues.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', ');
      throw new Error(`Validation failed: ${errorMessages}`);
    }
    throw error;
  }
};

export const updateTrade = async (
  _firestore: any,
  tradeId: string,
  tradeData: Partial<Trade>
): Promise<void> => {
  if (!tradeId || typeof tradeId !== 'string') {
    throw new Error('Valid tradeId is required to update a trade.');
  }

  // Remove undefined values before updating
  const cleanedData = Object.fromEntries(
    Object.entries(tradeData).filter(([_, v]) => v !== undefined)
  );

  try {
    // Validate partial data if provided
    if (cleanedData.currencyPair !== undefined || cleanedData.direction !== undefined) {
      tradeSchema.partial().parse(cleanedData);
    }

    tradesStorage.update(tradeId, cleanedData);

    // Dispatch storage update event to notify listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('localStorageUpdate'));
    }
  } catch (error: any) {
    if (error?.issues) {
      // Zod validation error
      const errorMessages = error.issues.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', ');
      throw new Error(`Validation failed: ${errorMessages}`);
    }
    throw error;
  }
};

export const deleteTrade = async (
  _firestore: any,
  tradeId: string
): Promise<void> => {
  if (!tradeId || typeof tradeId !== 'string') {
    throw new Error('Valid tradeId is required to delete a trade.');
  }

  try {
    tradesStorage.delete(tradeId);

    // Dispatch storage update event to notify listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('localStorageUpdate'));
    }
  } catch (error: any) {
    throw new Error(`Failed to delete trade: ${error?.message || 'Unknown error'}`);
  }
};

export const getUserTradesQuery = (_firestore: any, userId: string) => {
  // Return a query-like object that can be used with hooks
  return {
    userId,
    type: 'trades-query',
  };
};

export const getUserTradeDocRef = (_firestore: any, tradeId: string) => {
  return {
    id: tradeId,
    type: 'trade-doc-ref',
  };
};

// Helper to get trades for a user
export const getUserTrades = (userId: string): Trade[] => {
  if (!userId) {
    return [];
  }
  return tradesStorage.query((trade: Trade) => trade.userId === userId);
};

export const getTradeById = (tradeId: string): Trade | null => {
  if (!tradeId) return null;
  return tradesStorage.getById(tradeId);
};
