/**
 * Notification Storage Service - localStorage implementation
 * Replaces Firebase notification-service.ts
 */

import { AppNotification } from '@/lib/types';
import { storage, generateId } from './local-storage-service';

const STORAGE_KEY = 'jfx_notifications';

const notificationsStorage = {
  getAll: (userId: string): AppNotification[] => {
    const all = storage.get<AppNotification[]>(STORAGE_KEY, []) || [];
    return all.filter(n => n.userId === userId);
  },

  getById: (userId: string, id: string): AppNotification | null => {
    const notifications = notificationsStorage.getAll(userId);
    return notifications.find(n => n.id === id) || null;
  },

  create: (userId: string, notificationData: Omit<AppNotification, 'id' | 'createdAt' | 'read' | 'userId'> & { message: string }): string => {
    const all = storage.get<AppNotification[]>(STORAGE_KEY, []) || [];
    const newNotification: AppNotification = {
      ...notificationData,
      id: generateId(),
      userId,
      createdAt: new Date().toISOString(),
      read: false,
    };
    all.push(newNotification);
    storage.set(STORAGE_KEY, all);
    return newNotification.id;
  },

  update: (userId: string, id: string, updates: Partial<AppNotification>): void => {
    const all = storage.get<AppNotification[]>(STORAGE_KEY, []) || [];
    const index = all.findIndex(n => n.id === id && n.userId === userId);
    if (index === -1) throw new Error(`Notification with id ${id} not found`);
    
    all[index] = {
      ...all[index],
      ...updates,
    };
    storage.set(STORAGE_KEY, all);
  },

  delete: (userId: string, id: string): void => {
    const all = storage.get<AppNotification[]>(STORAGE_KEY, []) || [];
    const filtered = all.filter(n => !(n.id === id && n.userId === userId));
    storage.set(STORAGE_KEY, filtered);
  },
};

export const createNotification = async (
  _firestore: any,
  userId: string,
  notification: Omit<AppNotification, 'id' | 'createdAt' | 'read' | 'userId' | 'description'> & { message: string }
): Promise<string> => {
  if (!userId) throw new Error('User ID is required to create a notification.');
  return notificationsStorage.create(userId, notification);
};

export const updateNotificationAsRead = async (
  _firestore: any,
  userId: string,
  notificationId: string,
): Promise<void> => {
  notificationsStorage.update(userId, notificationId, { read: true });
};

export const markAllNotificationsAsRead = async (
  _firestore: any,
  userId: string,
): Promise<void> => {
  const notifications = notificationsStorage.getAll(userId);
  const unread = notifications.filter(n => !n.read);
  unread.forEach(n => {
    notificationsStorage.update(userId, n.id, { read: true });
  });
};

export const getUserNotificationsQuery = (_firestore: any, userId: string) => {
  return {
    userId,
    type: 'notifications-query',
  };
};

export const deleteNotification = async (
  _firestore: any,
  userId: string,
  notificationId: string,
): Promise<void> => {
  notificationsStorage.delete(userId, notificationId);
};

export const getUserNotifications = (userId: string): AppNotification[] => {
  return notificationsStorage.getAll(userId);
};
