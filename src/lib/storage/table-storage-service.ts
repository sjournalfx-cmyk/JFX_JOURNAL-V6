/**
 * Table Storage Service - localStorage implementation
 * Replaces Firebase table-service.ts
 */

import { TableData } from '@/lib/types';
import { tablesStorage } from './local-storage-service';

export const getTables = async (_firestore: any, userId: string): Promise<TableData[]> => {
  return tablesStorage.getAll()
    .filter((table: TableData) => table.userId === userId)
    .sort((a: TableData, b: TableData) => {
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime; // Descending order
    });
};

export const createTable = async (
  _firestore: any,
  userId: string,
  tableData: Omit<TableData, 'id' | 'createdAt' | 'updatedAt' | 'userId'>
): Promise<string> => {
  return tablesStorage.create({
    ...tableData,
    userId,
  });
};

export const updateTable = async (
  _firestore: any,
  userId: string,
  tableId: string,
  tableData: Partial<TableData>
): Promise<void> => {
  tablesStorage.update(tableId, tableData);
};

export const deleteTable = async (
  _firestore: any,
  userId: string,
  tableId: string
): Promise<void> => {
  tablesStorage.delete(tableId);
};
