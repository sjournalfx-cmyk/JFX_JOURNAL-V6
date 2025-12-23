/**
 * Notification Storage Service - Supabase implementation
 */

import { AppNotification } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export const createNotification = async (
  _firestore: any,
  userId: string,
  notification: Omit<AppNotification, 'id' | 'createdAt' | 'read' | 'userId'> & { message: string }
): Promise<string> => {
  if (!userId) throw new Error('User ID is required to create a notification.');

  const { data, error } = await supabase
    .from('notifications')
    .insert([{ ...notification, userId, read: false }])
    .select()
    .single();

  if (error) throw error;
  return data.id;
};

export const updateNotificationAsRead = async (
  _firestore: any,
  userId: string,
  notificationId: string,
): Promise<void> => {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId)
    .eq('userId', userId);

  if (error) throw error;
};

export const markAllNotificationsAsRead = async (
  _firestore: any,
  userId: string,
): Promise<void> => {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('userId', userId)
    .eq('read', false);

  if (error) throw error;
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
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)
    .eq('userId', userId);

  if (error) throw error;
};

export const getUserNotifications = async (userId: string): Promise<AppNotification[]> => {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('userId', userId)
    .order('createdAt', { ascending: false });

  if (error) {
    console.error('Error fetching notifications:', error.message || error);
    return [];
  }

  return data as AppNotification[];
};

